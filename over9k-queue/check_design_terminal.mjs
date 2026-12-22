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
// A second agent pane in alpha's folder.
const other = { ...alpha, pane: "pane-other", terminal: "t12" };
const session = (code, agent, selected = false) => ({ code, agent, registered: "2026-12-14T05:00:00+00:00", selected });
// Codes as a queue might give them: nothing may rest on a particular one.
const start = 10 + Math.floor(Math.random() * 80);
const [first, second] = [`D${start}`, `D${start + 1}`];
const sole = [session(first, "claude")];
let grant = { file: "/fixture/grant", expires: Infinity };
const ok = (stdout = "") => ({ code: 0, stdout });
const never = new Promise(() => {});
const readRequests = [];
const commands = [];
const unexpectedExec = [];
let selected = alpha;
let inPanel = false; // the keyboard is in the panel: no pane is focused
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
    InputState: { new: () => ({ on() {}, set_masked() {}, set_value() {}, focus() {}, value: () => "" }) },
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
    focused: () => (inPanel ? {} : { ...selected, cwd: selected.folder }),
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

function replyStatus(read, destination, candidates = sole) {
  read.reply.resolve(ok(JSON.stringify({
    cli: 3,
    project: { path: read.folder, key: read.folder, design_terminal: destination, design_candidates: candidates },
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

function press(project) {
  const button = header("set-design-terminal");
  assert.ok(button.items.includes(`set_design_terminal · ${project.terminal}`));
  button.mouseDown({}, cx);
  button.click({}, cx);
}

function sent(project, code) {
  assert.equal(panel.busy.size, 1);
  assert.deepEqual(commands.at(-1).cliArgs, ["queue", "design-terminal", project.terminal, "--session", code]);
  assert.equal(commands.at(-1).folder, project.folder);
  return { ...commands.at(-1), completed: tasks.at(-1) };
}

function clickRegister(project) {
  press(project);
  return sent(project, first);
}

const words = (node) => (typeof node === "string" ? node : [...(node?.items ?? [])].map(words).join(" "));
const choose = (code) => header(`design-candidate-${code}`).click({}, cx);

// The next status read of the shown project, with these registered sessions.
async function read(project, destination, candidates) {
  const loaded = panel.load(cx);
  replyStatus(await nextRead(project), destination, candidates);
  await loaded;
}

// Answers a command with success and the reload that follows it.
async function finish(command, project) {
  command.reply.resolve(ok());
  await command.completed;
  replyStatus(await nextRead(project), project.terminal);
  await until(() => readRequests.length === 0 && panel.busy.size === 0);
}

await test("design registration reloads the originating project across selection changes", async () => {
  panel.init({}, cx);
  let reloads = 0;
  const reload = panel.reload.bind(panel);
  panel.reload = () => { reloads++; reload(); };
  panel.grants.set("", grant);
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

await test("no session, a sole one and several are told, paired and offered", async () => {
  await select(alpha, alpha.terminal);
  const before = commands.length;

  // none: the header says how to register, and nothing is sent
  await read(alpha, alpha.initialDestination, []);
  press(alpha);
  assert.match(words(header("header-error")), /No design session is registered.*\/role design/);
  assert.equal(commands.length, before);
  assert.match(words(header("design-pairing")), /not paired/);

  // several: each with its code, agent and time; only the chosen one is sent
  const several = [session(first, "claude"), session(second, "codex")];
  await read(alpha, alpha.initialDestination, several);
  press(alpha);
  assert.equal(commands.length, before);
  for (const [code, agent] of [[first, "claude"], [second, "codex"]]) {
    assert.match(words(header(`design-candidate-${code}`)), new RegExp(`${code} · ${agent} · registered \\d\\d-\\d\\d`));
  }
  choose(second);
  await finish(sent(alpha, second), alpha);
  assert.equal(header("design-candidates"), undefined);

  // another pane is focused while they are offered: nothing is sent, also after the focus comes back
  await read(alpha, alpha.initialDestination, several);
  press(alpha);
  selected = other;
  panel.findHere(cx);
  selected = alpha;
  choose(first);
  assert.equal(commands.length, before + 1);
  assert.match(words(header("header-error")), /target changed/);

  // the project changes while they are offered: the offer goes
  press(alpha);
  await select(beta, beta.initialDestination);
  assert.equal(header("design-candidates"), undefined);
  await select(alpha, alpha.initialDestination);
  assert.equal(header("design-candidates"), undefined);

  // the paired selection shows its code and agent
  await read(alpha, alpha.terminal, [session(first, "claude"), session(second, "codex", true)]);
  assert.match(words(header("design-pairing")), new RegExp(`paired: ${second} codex`));
  assert.equal(commands.length, before + 1);
});

await test("an expired grant applies no stale choice, and a refusal claims no success", async () => {
  await select(beta, beta.initialDestination);
  await select(alpha, alpha.initialDestination);
  const before = commands.length;

  // the grant has expired: the password box comes first, and a pane focused meanwhile drops the choice
  panel.grants.clear();
  press(alpha);
  assert.equal(commands.length, before);
  const { run } = panel.ask;
  selected = other;
  panel.findHere(cx);
  panel.closePassword();
  panel.grants.set("", grant);
  run(cx);
  assert.equal(commands.length, before);
  selected = alpha;
  panel.findHere(cx);

  press(alpha);
  const refused = sent(alpha, first);
  refused.reply.resolve({ code: 2, stderr: "aq: aq queue design-terminal needs an admin grant: run `aq admin`" });
  replyStatus(await nextRead(alpha), alpha.initialDestination);
  await refused.completed;
  assert.match(words(header("header-error")), /needs an admin grant/);
  assert.ok(hasDestination(alpha, alpha.initialDestination));
  assert.equal(panel.grants.size, 0); // the next click asks for the password again
  assert.deepEqual(unexpectedExec, []);
});

await test("a pane focused while the password box is open drops the click, also when its own is focused again", async () => {
  await select(beta, beta.initialDestination);
  await select(alpha, alpha.initialDestination);
  const both = [session(first, "claude"), session(second, "codex")];
  const focus = (pane, panelHasKeyboard = false) => {
    selected = pane;
    inPanel = panelHasKeyboard;
    panel.findHere(cx);
  };
  // the click waits for the password, the focus goes through `visit`, then the password is accepted
  const clickAndWait = (visit, choice) => {
    panel.grants.clear();
    press(alpha);
    if (choice) choose(choice);
    const { run } = panel.ask;
    for (const step of visit) focus(...step);
    panel.closePassword();
    panel.grants.set("", grant);
    run(cx);
  };

  for (const [candidates, choice] of [[sole, null], [both, second]]) {
    await read(alpha, alpha.initialDestination, candidates);
    for (const visit of [[[other], [alpha]], [[other], [alpha, true]]]) {
      const before = commands.length;
      clickAndWait(visit, choice);
      assert.equal(commands.length, before);
      assert.match(words(header("header-error")), /target changed/);
      focus(alpha);
    }
    // the keyboard alone moves to the panel: the click stands
    clickAndWait([[alpha, true]], choice);
    await finish(sent(alpha, choice ?? first), alpha);
    focus(alpha);
  }
  assert.deepEqual(unexpectedExec, []);
});
