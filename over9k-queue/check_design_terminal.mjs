// Run with Node 22.15+ using the panel path as the sole argument.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

function element() {
  const node = { key: null, items: [], click: null, mouseDown: null };
  const view = new Proxy(node, {
    get(target, prop) {
      if (prop in target) return target[prop];
      return (...args) => {
        if (prop === "id") node.key = args[0];
        if (prop === "child") node.items.push(args[0]);
        if (prop === "children") node.items.push(...args[0]);
        if (prop === "when" && args[0]) args[1](view);
        if (prop === "on_click") node.click = args[0];
        if (prop === "on_mouse_down") node.mouseDown = args[1];
        return view;
      };
    },
  });
  return view;
}

function* elements(node) {
  yield node;
  if (node?.items) for (const child of node.items) yield* elements(child);
}

const fixture = Object.fromEntries(["alpha", "beta"].map((name, index) => [name, {
  folder: `/fixture/${name}`,
  pane: `pane-${name}`,
  tab: `tab-${name}`,
  terminal: `t${index + 10}`,
  initialDestination: `t${index + 20}`,
}]));
const { alpha, beta } = fixture;
const ok = (stdout = "") => ({ code: 0, stdout });
const never = new Promise(() => {});
const readRequests = [];
const commands = [];
const unexpectedExec = [];
let selected = alpha;
let changed = Promise.withResolvers();

function signal() {
  const previous = changed;
  changed = Promise.withResolvers();
  previous.resolve();
}

async function until(read) {
  for (;;) {
    const value = read();
    if (value) return value;
    await changed.promise;
  }
}

const tasks = [];
const cx = {
  timer: { every() {}, after() {} },
  sleep: () => never,
  notify: signal,
  stop_propagation() {},
  spawn(fn) { tasks.push(fn(cx)); },
};

const host = {
  "gpui-kit": { View: class {}, div: element, svg: element },
  "gpui-base": {
    v_flex: element, h_flex: element,
    InputState: { new: () => ({ on() {}, set_masked() {}, set_value() {}, value: () => "" }) },
    Input: { new: element }, ScrollHandle: { new: () => ({ scroll_to_item() {} }) }, TextView: {},
    Checkbox: { new: (id) => element().id(id) },
  },
  herdr: {
    appHome: () => "/fixture",
    theme: () => ({}),
    checking: () => false,
    exec: async (command, args) => {
      if (command === "sh") return ok(args[3]);
      if (command === "env") {
        const folder = args[0].slice("AQ_PROJECT=".length);
        const cliArgs = args.slice(args.indexOf("-c") + 3);
        if (cliArgs[0] === "disk_watch") return ok("{}");
        if (cliArgs[0] === "status") {
          const reply = Promise.withResolvers();
          readRequests.push({ folder, reply });
          signal();
          return reply.promise;
        }
        if (cliArgs[1] === "design-terminal") {
          const reply = Promise.withResolvers();
          commands.push({ folder, cliArgs, reply });
          return reply.promise;
        }
      }
      unexpectedExec.push([command, args]);
      throw new Error("Unexpected fake host command");
    },
    hc: async () => ok('{"machines":[]}'),
    readTextFile: async () => "{}",
    writeTextFile: async () => assert.fail("Registration must use the command path"),
    watchFolder: () => Object.assign(never, { cancel() {} }),
    run() {}, notify() {}, layout() {}, pickFolder() {},
    props() {}, setShared() {}, openOverlay() {}, closeOverlay() {},
    home: () => "/fixture",
    shared: () => undefined,
    focused: () => ({ ...selected, cwd: selected.folder }),
    panes: () => [{ ...selected, cwd: selected.folder }],
    terminals: () => [{ address: selected.terminal, state: "live", cwd: selected.folder }],
    spaces: () => [{ active: true, folder: selected.folder, tabs: [{ active: true, id: selected.tab }] }],
  },
};

// Load the real panel and its relative imports. Only the three host modules are replaced.
const hostKey = Symbol.for("over9k.checkDesignTerminal.host");
globalThis[hostKey] = host;
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: { getItem: () => null, setItem() {} },
});
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (Object.hasOwn(host, specifier)) return { url: `mock-host:${specifier}`, shortCircuit: true };
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (!url.startsWith("mock-host:")) return nextLoad(url, context);
    const name = url.slice("mock-host:".length);
    const exports = Object.keys(host[name]).join(", ");
    return {
      format: "module",
      shortCircuit: true,
      source: `export const { ${exports} } = globalThis[Symbol.for(${JSON.stringify(Symbol.keyFor(hostKey))})][${JSON.stringify(name)}];`,
    };
  },
});
assert.equal(process.argv.length, 3, "Pass the Queue panel's main.js path");
const { default: Queue } = await import(pathToFileURL(resolve(process.argv[2])).href);
hooks.deregister();
delete globalThis[hostKey];

const panel = new Queue();
const render = () => [...elements(panel.render(cx))];
const header = (key) => render().find((node) => node?.key === key);

async function nextRead(project) {
  const read = await until(() => readRequests.shift());
  assert.equal(read.folder, project.folder);
  return read;
}

function replyStatus(read, destination) {
  read.reply.resolve(ok(JSON.stringify({
    cli: 3,
    project: { path: read.folder, design_terminal: destination },
    tasks: [],
    messages: { waiting: [], sent: 0 },
  })));
}

function hasDestination(project, destination) {
  return panel.here === project.folder && render().includes(`registered: ${destination}`);
}

async function select(project, destination) {
  selected = project;
  panel.findHere(cx);
  replyStatus(await nextRead(project), destination);
  await until(() => hasDestination(project, destination));
}

function clickRegister(project) {
  const button = header("set-design-terminal");
  assert.ok(button.items.includes(`set_design_terminal · ${project.terminal}`));
  button.mouseDown({}, cx);
  button.click({}, cx);
  assert.equal(panel.busy.size, 1);
  assert.deepEqual(commands.at(-1).cliArgs, ["queue", "design-terminal", project.terminal]);
  assert.equal(commands.at(-1).folder, project.folder);
  return { ...commands.at(-1), completed: tasks.at(-1) };
}

await test("design registration reloads the originating project across selection changes", async () => {
  panel.init({}, cx);
  let reloads = 0;
  const reload = panel.reload.bind(panel);
  panel.reload = () => { reloads++; reload(); };
  panel.grants.set("", { file: "/fixture/grant", expires: Infinity });
  replyStatus(await nextRead(alpha), alpha.initialDestination);
  await until(() => hasDestination(alpha, alpha.initialDestination));

  const success = clickRegister(alpha);
  await select(beta, beta.initialDestination);
  await select(alpha, alpha.initialDestination);

  // A normal read is already in flight when the command reply requests another.
  panel.reload();
  const beforeWrite = await nextRead(alpha);
  success.reply.resolve(ok());
  await success.completed;
  assert.equal(panel.busy.size, 0);
  assert.equal(commands.length, 1);
  replyStatus(beforeWrite, alpha.initialDestination);
  replyStatus(await nextRead(alpha), alpha.terminal);
  await until(() => hasDestination(alpha, alpha.terminal));

  const away = clickRegister(alpha);
  await select(beta, beta.initialDestination);
  const reloadsInBeta = reloads;
  away.reply.resolve(ok());
  await away.completed;
  assert.equal(panel.busy.size, 0);
  assert.equal(reloads, reloadsInBeta);
  assert.ok(hasDestination(beta, beta.initialDestination));
  assert.equal(readRequests.length, 0);

  await select(alpha, alpha.terminal);
  const failure = clickRegister(alpha);
  await select(beta, beta.initialDestination);
  await select(alpha, alpha.terminal);
  failure.reply.resolve({ code: 1, stderr: "stale registration error" });
  await failure.completed;
  assert.equal(panel.busy.size, 0);
  assert.equal(header("header-error"), undefined);
  assert.ok(hasDestination(alpha, alpha.terminal));

  // A direct status read can overlap the watch loop's read for the new project.
  const lateLoad = panel.load(cx);
  const lateRead = await nextRead(alpha);
  await select(beta, beta.initialDestination);
  replyStatus(lateRead, alpha.initialDestination);
  await lateLoad;
  assert.ok(hasDestination(beta, beta.initialDestination));
  assert.equal(header("header-error"), undefined);
  assert.equal(commands.length, 3);
  assert.equal(readRequests.length, 0);
  assert.deepEqual(unexpectedExec, []);
});
