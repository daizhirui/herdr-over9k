// Drive the Queue panel's note links and the note reader (queue_panel.zh 2.3.1) with a fake host:
// the real main.js, note-viewer.js and paths.js, the bundled layout, made-up projects and files.
// Run with Node 22.15+: node check_note_viewer.mjs <main.js of over9k-queue>
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

function element(markdown = null) {
  const node = { key: null, items: [], calls: {}, highlights: [], markdown, click: null, mouseDown: null, keyDown: null };
  const view = new Proxy(node, {
    get(target, prop) {
      if (prop in target || typeof prop === "symbol" || prop === "then") return target[prop];
      return (...args) => {
        if (prop === "id") node.key = args[0];
        else if (prop === "child") node.items.push(args[0]);
        else if (prop === "children") node.items.push(...args[0]);
        else if (prop === "when") { if (args[0]) args[1](view); }
        else if (prop === "on_click") node.click = args[0];
        else if (prop === "on_mouse_down") node.mouseDown = args[1];
        else if (prop === "on_key_down") node.keyDown = args[0];
        else if (prop === "highlight_range") node.highlights.push(args);
        else node.calls[prop] = args.length ? args[0] : true;
        return view;
      };
    },
  });
  return view;
}
const all = (node) => (node && typeof node === "object" ? [node, ...node.items.flatMap(all)] : []);
const words = (node) => (typeof node === "string" ? node : node?.items.map(words).filter(Boolean).join(" ") || "");
const settle = async () => { for (let i = 0; i < 10; i++) await new Promise(setImmediate); };

// The two projects, both with a t1. alpha's daemon is here; beta's is on "box", and the paths
// its aq gives are mapped to this computer's copy of the notes.
const KINDS = ["card", "result", "review", "verify", "verification", "analysis"];
const LABELS = { card: "Card", result: "Result", review: "Review", verify: "Finding check", verification: "Acceptance", analysis: "Analysis" };
const FOLDER_OF = { card: "tasks", result: "results", review: "review", verify: "review", verification: "results", analysis: "results" };
const SUFFIX = { verify: ".verify", verification: ".verification", analysis: ".analysis" };
const notePath = (root, kind, id = "t1", round = 0) => `${root}/${FOLDER_OF[kind]}/${id}${SUFFIX[kind] ?? ""}${round ? `.r${round}` : ""}.md`;
const alpha = { folder: "/work/alpha", name: "alpha", local: "/Users/me/My Notes é/alpha", remote: "/Users/me/My Notes é/alpha" };
const beta = { folder: "/work/beta", name: "beta", local: "/Users/me/My Notes é/beta 笔记", remote: "/srv/notes/beta" };
const projects = [alpha, beta];

const body = (project, kind) => [
  "---", `id: t1`, "---", `# ${project.name} ${kind}`, "", "needle one in [[vault link|alias]] > [!note]", "<!-- hidden comment -->",
  "```js", `const code = "needle two";`, "```", "", "| Item | Evidence |", "| --- | --- |",
  ...Array.from({ length: 60 }, (_, i) => `| A${i + 1} | **row** ${i + 1} of ${project.name} ${kind} |`),
  "| A99 | final Needle row |", "    indented * end_of_file *",
].join("\n");

const files = new Map();
for (const p of projects) {
  files.set(`${p.folder}/.aq/00-queue.user.toml`, "x");
  for (const kind of KINDS) files.set(notePath(p.local, kind), body(p, kind));
}
files.set(`${alpha.folder}/.aq/merged.json`, JSON.stringify({ aq_notes: alpha.local }));
files.set(`${beta.folder}/.aq/merged.json`, JSON.stringify({
  aq_notes: beta.local, daemon_machine: "box", machines: { box: { herdr: "box", repo: "/srv/beta" } },
}));

// The round of the numbered copy aq links for a kind of t1, when the live file has been rotated away (decision 396).
const roundsOf = { [alpha.folder]: {}, [beta.folder]: {} };
const taskFiles = (p, kinds, id = "t1") => Object.fromEntries(kinds.map((kind) => [kind, notePath(p.remote, kind, id, roundsOf[p.folder]?.[kind])]));
const kindsOf = { [alpha.folder]: KINDS, [beta.folder]: KINDS };
// The summary has no rows: they come from `task ls`, as aq gives them (decision 368).
const status = (p) => ({ cli: 3, project: { path: p.folder, notes: p.remote, running: true } });
const taskRows = (p) => ({
  tasks: [
    { id: "t1", title: `${p.name} first`, role: "impl", status: "approved", fails: 0, files: taskFiles(p, kindsOf[p.folder]) },
    { id: "t2", title: `${p.name} conflicted`, role: "impl", status: "verified", fails: 0, files: {}, merge_conflict: true, resolved_by: "t1" },
    { id: "t3", title: `${p.name} bare`, role: "impl", status: "approved", fails: 0, files: {} },
  ],
});

const host = { files, denied: new Set(), manual: false, rendering: false, pending: [], reads: [], watches: [], execs: [], ran: [], overlays: [], closed: [],
  openCodes: [], shared: { "projects.pinned": projects.map((p) => p.folder) }, props: {} };
const bundled = JSON.parse(readFileSync(new URL("../over9k/layouts/over9k.json", import.meta.url), "utf8"));
const find = (node, id) => (node.id === id ? node : (node.children ?? []).map((c) => find(c, id)).find(Boolean));
let tree = structuredClone(bundled);
const window = { tab: "tab-1", tabs: ["tab-1", "tab-2"], panes: [], terminals: [], focus: null };
const useWindow = (paneIds, focus) => {
  window.tab = "tab-1";
  window.panes = paneIds.map((pane, i) => ({ pane, tab: "tab-1", terminal: `t${i + 1}`, cwd: alpha.folder, mod: pane === "chat" ? "over9k-chat" : null }));
  window.terminals = window.panes.map((p) => ({ address: p.terminal, state: "live", cwd: p.cwd }));
  window.focus = focus;
};
const onPane = (pane) => ({ space: "space", tab: "tab-1", pane, terminal: window.panes.find((p) => p.pane === pane).terminal, cwd: alpha.folder });
const noFocus = () => ({ space: "space", tab: window.tab, pane: null, terminal: null, cwd: null });
useWindow(["p1", "p2", "p3"], null);
window.focus = onPane("p2");

const ok = (stdout = "") => ({ code: 0, stdout });
const never = () => new Promise(() => {});
const modules = {
  "gpui-kit": { View: class {}, div: () => element(), svg: () => element() },
  "gpui-base": {
    v_flex: () => element(), h_flex: () => element(),
    TextView: { markdown: (id, markdown) => { const view = element(markdown); view.id(id); return view; } },
    InputState: { new: () => {
      let value = "";
      const listeners = {};
      return { on: (name, fn) => { listeners[name] = fn; }, emit: (name, cx) => listeners[name]({}, cx),
        value: () => value, set_value: (v) => { value = v; }, focus() {}, set_masked() {} };
    } },
    Input: { new: () => element() },
    Checkbox: { new: (id) => element().id(id) },
    // Herdr refuses a new handle while a view renders.
    ScrollHandle: { new: () => {
      assert.ok(!host.rendering, "ScrollHandle.new() during render");
      return { y: 0, items: [], offset() { return { x: 0, y: this.y }; }, scroll_to_item(i) { this.items.push(i); } };
    } },
  },
  herdr: {
    theme: () => new Proxy({}, { get: (_t, k) => String(k) }),
    appHome: () => "/Users/me/.config/herdr-app",
    checking: () => false,
    readTextFile: async (path) => {
      host.reads.push(path);
      const answer = () => {
        if (host.denied.has(path)) throw new Error(`${path}: Permission denied (os error 13)`);
        return host.files.has(path) ? host.files.get(path) : null;
      };
      if (!host.manual || path.includes("/.aq/")) return answer();
      const reply = Promise.withResolvers();
      host.pending.push({ path, ...reply });
      return reply.promise;
    },
    writeTextFile: async () => assert.fail("The reader never writes"),
    watchFolder: (dir) => {
      const reply = Promise.withResolvers();
      const watch = { dir, done: false, changed: (paths) => { watch.done = true; reply.resolve(paths); } };
      host.watches.push(watch);
      return Object.assign(reply.promise, { cancel() { watch.done = true; reply.resolve([]); } });
    },
    exec: async (command, args, options = {}) => {
      host.execs.push([command, args]);
      if (command === "sh") return ok(args[3]);
      if (command === "open" || command === "xdg-open") return { code: host.openCodes.shift() ?? 0 };
      const folder = args[0].startsWith("AQ_PROJECT=") ? args[0].slice("AQ_PROJECT=".length) : "";
      const project = options.on === "box" ? beta : projects.find((p) => p.folder === folder);
      const cli = args.slice(args.indexOf("-c") + 3);
      if (cli[0] === "status") return ok(JSON.stringify(status(project)));
      if (cli[0] === "task" && cli[1] === "ls") return ok(JSON.stringify(taskRows(project)));
      if (cli[0] === "task-set" && cli[1] === "ls") return ok(JSON.stringify({ sets: [] }));
      if (cli[0] === "task-set" && cli[1] === "graph") {
        return ok(JSON.stringify({ rows: [{ id: "t1", title: `${project.name} first`, status: "approved", col: 0, lanes_in: [], lanes_out: [] }] }));
      }
      throw new Error(`Unexpected fake host command: ${command} ${args.join(" ")}`);
    },
    hc: async () => ok(JSON.stringify({ machines: [{ name: "box", state: "disconnected" }] })),
    home: () => "/Users/me",
    pickFolder() {}, notify() {},
    layout: () => structuredClone(tree),
    run: (name, args) => {
      host.ran.push([name, args]);
      if (name === "layout.show") find(tree, args.id).hidden = false;
      if (name === "layout.hide") find(tree, args.id).hidden = true;
      if (name === "layout.resize") find(tree, args.id).size = { weight: args.weight };
    },
    props: () => host.props,
    shared: (key) => structuredClone(host.shared[key]),
    setShared: (key, value) => { host.shared[key] = structuredClone(value); },
    openOverlay: (spec) => { host.overlays.push(spec); return `overlay-${host.overlays.length}`; },
    closeOverlay: (id) => { host.closed.push(id); },
    focused: () => window.focus,
    panes: () => window.panes,
    terminals: () => window.terminals,
    spaces: () => [{ id: "space", active: true, folder: beta.folder, tabs: window.tabs.map((id) => ({ id, active: id === window.tab })) }],
  },
};

const hostKey = Symbol.for("over9k.checkNoteViewer.host");
globalThis[hostKey] = modules;
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: () => null, setItem() {} } });
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (Object.hasOwn(modules, specifier)) return { url: `mock-host:${specifier}`, shortCircuit: true };
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (!url.startsWith("mock-host:")) return nextLoad(url, context);
    const name = url.slice("mock-host:".length);
    const source = `export const { ${Object.keys(modules[name]).join(", ")} } = globalThis[Symbol.for(${JSON.stringify(Symbol.keyFor(hostKey))})][${JSON.stringify(name)}];`;
    return { format: "module", shortCircuit: true, source };
  },
});
assert.equal(process.argv.length, 3, "Pass the Queue panel's main.js path");
const { default: Queue } = await import(pathToFileURL(resolve(process.argv[2])).href);
hooks.deregister();

// One copy of the mod: its own timers, and its view with the props it was made with.
function copy(props = {}) {
  const timers = [], later = [], focused = [];
  const cx = {
    timer: { every: (ms, fn) => timers.push({ ms, fn }), after: (ms, fn) => (ms === 50 ? fn(cx) : later.push({ ms, fn })) },
    sleep: never, notify() {}, stop_propagation() {},
    spawn: (fn) => { fn(cx); },
    focus_handle: () => ({ focus: () => focused.push(true), release() {} }),
  };
  host.props = props;
  const view = new Queue();
  view.init({}, cx);
  host.props = {};
  const render = () => {
    host.rendering = true;
    try {
      return view.render(cx);
    } finally {
      host.rendering = false;
    }
  };
  const byId = (id) => all(render()).find((node) => node.key === id);
  const click = async (id) => {
    const node = byId(id);
    assert.ok(node?.click, `no button ${id}`);
    node.mouseDown?.({}, cx);
    node.click({}, cx);
    await tick();
  };
  // With no `ms`, the reader's sync; with one, the delayed calls of that length that are set.
  const tick = async (ms) => {
    const due = ms === undefined ? timers.filter((timer) => timer.ms === 100) : later.splice(0).filter((timer) => timer.ms === ms);
    for (const timer of due) timer.fn(cx);
    await settle();
  };
  // The host closing this copy: it releases what it holds, and its timers stop.
  const close = () => { view.close(); timers.length = 0; later.length = 0; };
  return { view, cx, focused, render, byId, click, tick, close };
}

const panel = copy();
await settle();
panel.view.findHere(panel.cx);
await settle();
panel.view.setMode("all");
await panel.view.load(panel.cx);
await settle();

let reader = copy({ view: "reader" });
const openRow = async (p, id = "t1") => { if (panel.view.open !== `${p.folder}|${id}`) await panel.click(`head-${p.folder}|${id}`); };
const linkOf = (p, kind, id = "t1") => `file-${p.folder}|${id}-${kind}`;
// Click a link in the panel; the reader takes the request on its next tick.
const openFrom = async (p, kind) => {
  await openRow(p);
  await panel.click(linkOf(p, kind));
  await reader.tick();
};
const note = () => host.shared["over9k-queue.note"];
const scrollArea = () => all(reader.render()).find((node) => String(node.key).startsWith("note-scroll-"));
const handle = () => scrollArea().calls.track_scroll;
const texts = () => all(reader.render()).filter((node) => node.markdown !== null);
const shownText = () => texts().map((node) => node.markdown).join("\n");
const state = () => all(reader.render()).find((node) => ["note-loading", "note-empty", "note-error"].includes(node.key));
const selectedTab = () => all(reader.render()).filter((node) => String(node.key).startsWith("note-tab-") && node.calls.bg).map((node) => node.key.slice("note-tab-".length));
const assertShows = (p, kind, round = 0) => {
  const title = words(reader.byId("note-title"));
  for (const part of [p.name, "t1", `${p.name} first`]) assert.ok(title.includes(part), `${part} in ${title}`);
  assert.deepEqual(selectedTab(), [kind]);
  assert.ok(scrollArea().key.includes(notePath(p.local, kind, "t1", round)), scrollArea().key);
  assert.ok(shownText().includes(`# ${p.name} ${kind}`), `${p.name} ${kind}`);
};
const openWatches = () => host.watches.filter((w) => !w.done && w.dir.includes("My Notes"));

// The panel's own folder watches are of the notes too: count the reader's from here on.
const panelWatches = new Set(host.watches);
const readerWatches = () => openWatches().filter((w) => !panelWatches.has(w));

// A1: every link opens the clicked note of its own project; missing notes have no link.
for (const p of projects) {
  for (const kind of KINDS) {
    host.reads.length = 0;
    await openFrom(p, kind);
    assertShows(p, kind);
    assert.ok(host.reads.includes(notePath(p.local, kind)), "the mapped path is read");
    assert.equal(all(reader.render()).filter((node) => String(node.key).startsWith("note-tab-")).length, KINDS.length);
    assert.equal(words(reader.byId(`note-tab-${kind}`)), LABELS[kind]);
  }
  await openRow(p, "t3");
  assert.equal(all(panel.render()).filter((node) => String(node.key).startsWith(`file-${p.folder}|t3-`)).length, 0);
  await openRow(p, "t2");
  await panel.click(`resolver-${p.folder}|t2`);
  await reader.tick();
  assertShows(p, "card");
}
kindsOf[alpha.folder] = ["card"];
await panel.view.load(panel.cx);
await openRow(alpha);
assert.equal(panel.byId(linkOf(alpha, "result")), undefined);
assert.ok(panel.byId(linkOf(alpha, "card")));
kindsOf[alpha.folder] = KINDS;
await panel.view.load(panel.cx);
// The graph's detail links open the same way.
panel.view.setView("graph", panel.cx);
await settle();
for (const p of projects) {
  await panel.click(`graph-${p.folder}|t1`);
  await panel.click(linkOf(p, "review"));
  await reader.tick();
  assertShows(p, "review");
  await panel.click(`graph-${p.folder}|t1`);
}
panel.view.setView("list", panel.cx);

// A2: placement, the Queue list's position, and where the keyboard goes back to.
const workMain = structuredClone(find(bundled, "work-main"));
const panelNode = structuredClone(find(bundled, "panel"));
const listHandle = () => all(panel.render()).find((node) => node.key === "queue-scroll").calls.track_scroll;
const assertOpenLayout = () => {
  const row = find(tree, "work-body").children;
  assert.deepEqual(row.map((node) => node.id), ["work-main", "note-reader", "panel"]); // no split inside work-main
  assert.equal(find(tree, "note-reader").hidden, false);
  assert.deepEqual(find(tree, "work-main").size, { weight: 1 });
  assert.deepEqual(find(tree, "note-reader").size, { weight: 1 });
  assert.deepEqual(find(tree, "work-main").children, workMain.children);
  assert.deepEqual(find(tree, "panel").size, panelNode.size);
};
const dismiss = {
  Close: async () => { await reader.click("note-close"); },
  Escape: async () => {
    let stopped = false;
    reader.byId("note-reader").keyDown({ key: "escape" }, { ...reader.cx, stop_propagation: () => { stopped = true; } });
    assert.ok(stopped);
    await settle();
  },
};
await dismiss.Close();
assert.equal(find(tree, "note-reader").hidden, true);
const cases = [
  { name: "one pane", panes: ["p1"], from: "p1", back: ["pane.focus", { pane: "p1" }] },
  { name: "several panes", panes: ["p1", "p2", "p3"], from: "p2", back: ["pane.focus", { pane: "p2" }] },
  { name: "a Chat pane", panes: ["p1", "chat"], from: "chat", back: ["pane.focus", { pane: "chat" }] },
  { name: "a layout's terminal block", panes: ["p1"], focus: { space: "space", tab: "tab-1", pane: null, terminal: "t1", cwd: alpha.folder }, back: ["pane.focus", { terminal: "t1" }] },
  { name: "the source pane closed", panes: ["p1", "p2"], from: "p2", gone: () => { window.panes.splice(1, 1); window.terminals.splice(1, 1); }, back: null },
  { name: "another tab shown", panes: ["p1"], from: "p1", gone: () => { window.tab = "tab-2"; }, back: null },
];
let offset = 0;
for (const how of ["Close", "Escape"]) {
  for (const c of cases) {
    useWindow(c.panes, null);
    window.focus = c.focus ?? onPane(c.from);
    const panesBefore = structuredClone(window.panes);
    host.ran.length = 0;
    host.shared["over9k-queue.note"] = { ...note(), open: false };
    listHandle().y = offset += 37;
    await openRow(alpha);
    reader.focused.length = 0;
    panel.byId(linkOf(alpha, "card")).mouseDown({}, panel.cx); // the press, then the click takes the keyboard
    window.focus = noFocus();
    await panel.click(linkOf(alpha, "card"));
    await reader.tick();
    assert.ok(reader.focused.length, "the reader takes the keyboard");
    await openFrom(alpha, "result"); // a second click reuses the reader
    assert.equal(listHandle().y, offset, c.name);
    assert.equal(host.ran.filter(([name]) => name === "layout.show").length, 1, c.name);
    assertOpenLayout();
    assert.deepEqual(window.panes, panesBefore);
    const here = panel.view.here;
    window.focus = noFocus();
    panel.view.findHere(panel.cx); // the space's folder is beta's: reading keeps alpha
    await settle();
    assert.equal(panel.view.here, here, c.name);
    c.gone?.();
    host.ran.length = 0;
    await dismiss[how]();
    assert.equal(find(tree, "note-reader").hidden, true);
    assert.equal(note().open, false);
    assert.equal(listHandle().y, offset, c.name);
    assert.deepEqual(host.ran.filter(([name]) => !name.startsWith("layout.")), c.back ? [c.back] : [], `${how}: ${c.name}`);
  }
}
assert.equal(host.overlays.length, 0);
assert.equal(readerWatches().length, 0);

// A3: each file of each project keeps its own reading position; then search and the whole file.
useWindow(["p1"], null);
window.focus = onPane("p1");
const visits = [[alpha, "card"], [beta, "card"], [alpha, "verification"], [beta, "verification"]];
for (const [i, [p, kind]] of visits.entries()) {
  await openFrom(p, kind);
  assert.equal(handle().y, 0);
  handle().y = 100 * (i + 1);
}
const offsets = [];
for (const [i, [p, kind]] of visits.entries()) {
  await openFrom(p, i % 2 ? "card" : "verification");
  await reader.click(`note-tab-${kind}`);
  assertShows(p, kind);
  assert.equal(shownText(), body(p, kind).replace("---\nid: t1\n---", "~~~~yaml\nid: t1\n~~~~"));
  offsets.push(handle().y);
}
assert.deepEqual(offsets, [100, 200, 300, 400]);
const rendered = texts();
assert.equal(rendered.length, 1); // one view: a selection can run across the whole note
assert.equal(rendered[0].calls.selectable, true);
assert.equal(rendered[0].calls.raw_html, false);
for (const part of ["[[vault link|alias]]", "<!-- hidden comment -->", "```js", "| A99 | final Needle row |", "end_of_file"]) {
  assert.ok(rendered[0].markdown.includes(part), part);
}
assert.ok(scrollArea().calls.overflow_y_scrollbar);

const lines = body(beta, "verification").split("\n");
const hits = lines.flatMap((line, i) => (/needle/i.test(line) ? [i] : []));
assert.equal(hits.length, 3);
const search = reader.view.reader.query;
search.set_value("needle");
search.emit("change", reader.cx);
assert.equal(words(reader.byId("note-count")), "1/3");
assert.equal(scrollArea().items.length, lines.length); // a child a line, to the last one
assert.deepEqual(handle().items, [hits[0]]);
await reader.click("note-next");
await reader.click("note-next");
assert.equal(words(reader.byId("note-count")), "3/3");
reader.render();
assert.equal(handle().items.at(-1), hits[2]);
const marked = scrollArea().items[hits[2]].items[0];
assert.equal(marked.calls.selectable, true);
const literal = (markdown) => markdown.replaceAll("&#32;", " ").replaceAll("&#9;", "\t").replace(/\\(.)/g, "$1");
assert.equal(literal(marked.markdown), lines[hits[2]]);
const [[start, end, color]] = marked.highlights;
assert.equal(marked.markdown.slice(start, end), "Needle");
assert.equal(color, "ansi3aa");
assert.equal(literal(scrollArea().items.at(-1).items[0].markdown), "    indented * end_of_file *");
await reader.click("note-next"); // from the last to the first
assert.equal(words(reader.byId("note-count")), "1/3");
await reader.click("note-previous");
assert.equal(words(reader.byId("note-count")), "3/3");
search.set_value("row** 60");
search.emit("change", reader.cx);
const bold = scrollArea().items.flatMap((item) => item.items).find((node) => node.highlights.length);
assert.equal(literal(bold.markdown.slice(...bold.highlights[0].slice(0, 2))), "row** 60");
search.set_value("not in the note");
search.emit("change", reader.cx);
assert.equal(words(reader.byId("note-count")), "no match");
search.set_value("");
search.emit("change", reader.cx);
assert.equal(handle().y, 400); // the rendered view is where it was
await reader.click("note-source");
assert.equal(scrollArea().items.length, lines.length);
assert.equal(words(reader.byId("note-source")), "Rendered");
await reader.click("note-source");
assert.equal(handle().y, 400);

// A file keeps its position and its match across tabs; a new one goes to its first match.
await openFrom(alpha, "card");
search.set_value("needle");
search.emit("change", reader.cx);
await reader.click("note-next");
reader.render();
const searched = handle();
searched.y = 250;
const scrolls = searched.items.length;
await openFrom(alpha, "analysis");
reader.render();
assert.deepEqual(handle().items, [hits[0]]);
handle().y = 90;
// Back through a tab and through a link, each drawn once while the file is still loading.
const backToCard = async (go) => {
  host.manual = true;
  await go();
  reader.render();
  await reader.tick();
  reader.render();
  const [read] = host.pending.splice(0);
  read.resolve(host.files.get(read.path));
  host.manual = false;
  await settle();
};
const assertAtSecond = () => {
  assert.equal(words(reader.byId("note-count")), "2/3");
  assert.equal(handle(), searched);
  assert.deepEqual([handle().y, handle().items.length], [250, scrolls]);
  assert.equal(scrollArea().items[hits[1]].items[0].highlights[0][2], "ansi3aa");
};
await backToCard(() => reader.click("note-tab-card"));
assertAtSecond();
await reader.click("note-next"); // on to the third, not the one just left
assert.equal(words(reader.byId("note-count")), "3/3");
reader.render();
assert.equal(handle().items.at(-1), hits[2]);
await reader.click("note-previous");
reader.render();
handle().y = 250;
const moved = handle().items.length;
await reader.click("note-tab-analysis");
reader.render();
assert.deepEqual([handle().y, handle().items.length], [90, 1]);
await backToCard(() => panel.click(linkOf(alpha, "card")));
assert.equal(words(reader.byId("note-count")), "2/3");
assert.deepEqual([handle().y, handle().items.length], [250, moved]);
// Close and open again: the same match.
await reader.click("note-close");
await openFrom(alpha, "card");
assert.equal(words(reader.byId("note-count")), "2/3");
assert.equal(handle().items.length, moved);
// Another search typed on another file starts at the first match here too, and the view goes there.
await reader.click("note-tab-analysis");
search.set_value("row");
search.emit("change", reader.cx);
await reader.click("note-tab-card");
reader.render();
assert.match(words(reader.byId("note-count")), /^1\//);
assert.equal(handle().items.length, moved + 1);
search.set_value("");
search.emit("change", reader.cx);
await reader.click("note-tab-analysis"); // the next section opens the card anew

// A4: only the latest selection and read count; failures are told apart and show no old text.
const answer = async (read, text) => { read.resolve(text); await settle(); };
const taken = () => host.pending.splice(0);
host.manual = true;
await openFrom(alpha, "card");
const [first] = taken();
assert.equal(state().key, "note-loading");
assert.equal(texts().length, 0);
await openFrom(beta, "card");
const [second] = taken();
await answer(second, "# beta now");
await answer(first, "# alpha late");
assert.equal(shownText(), "# beta now");
await openRow(alpha);
await panel.click(linkOf(alpha, "result")); // drawn before the reader takes it
assert.equal(state().key, "note-loading");
assert.equal(texts().length, 0);
await reader.tick();
await answer(taken()[0], "# alpha result");
assert.equal(shownText(), "# alpha result");
await reader.tick(2000);
readerWatches().at(-1).changed([notePath(alpha.local, "result")]);
await settle();
const [older, newer] = taken();
await answer(newer, "newer");
await answer(older, "older");
assert.equal(shownText(), "newer");
// A read slower than the poll is not made stale by it, at first and on a refresh.
const slow = async (start, text) => {
  await start();
  await reader.tick(2000);
  await reader.tick(2000);
  const reads = taken();
  assert.equal(reads.length, 1);
  await answer(reads[0], text);
  assert.equal(shownText(), text);
};
await slow(() => openFrom(beta, "review"), "a slow first read");
await slow(() => reader.tick(2000), "a slow refresh");
host.manual = false;
await openFrom(alpha, "result");

const path = notePath(alpha.local, "result");
const change = async () => { readerWatches().at(-1).changed([path]); await settle(); };
assert.equal(readerWatches().length, 1);
assert.equal(readerWatches()[0].dir, `${alpha.local}/results`);
host.files.set(path, "replaced at the same path");
await change();
assert.equal(shownText(), "replaced at the same path");
assert.equal(readerWatches().length, 1); // watched again after the change
host.files.set(path, "");
await change();
assert.equal(state().key, "note-empty");
host.files.set(path, "before the failures");
await change();
for (const [fail, mend, cause] of [
  [() => host.files.delete(path), () => host.files.set(path, "back again"), /missing/],
  [() => host.denied.add(path), () => host.denied.delete(path), /Access denied/],
]) {
  host.manual = true;
  await reader.tick(2000);
  const [late] = taken();
  host.manual = false;
  fail();
  await change();
  assert.equal(state().key, "note-error");
  assert.match(words(state()), cause);
  assert.ok(words(state()).includes(path));
  assert.equal(texts().length, 0);
  await answer(late, "a late success");
  assert.match(words(state()), cause);
  mend();
  await reader.tick(2000);
  assert.equal(shownText(), host.files.get(path));
}
host.files.set(path, "current text");
await reader.tick(2000);
assert.equal(shownText(), "current text");
assert.ok(!words(reader.render()).includes("Access denied"));
// The tabs follow the panel's loads; the selected file keeps its tab after aq drops it.
kindsOf[alpha.folder] = ["card", "review"];
await panel.view.load(panel.cx);
await reader.tick();
assert.deepEqual(all(reader.render()).filter((node) => String(node.key).startsWith("note-tab-")).map((node) => node.key),
  ["note-tab-card", "note-tab-review", "note-tab-result"]);
const stale = reader.byId("note-tab-review");
kindsOf[alpha.folder] = ["card"];
await panel.view.load(panel.cx);
stale.click({}, reader.cx);
await settle();
assert.equal(note().kind, "result");
assert.equal(shownText(), "current text");
kindsOf[alpha.folder] = KINDS;
await panel.view.load(panel.cx);
// Close releases the watch, and a late answer does not bring the reader back.
host.manual = true;
await reader.tick(2000);
const [afterClose] = taken();
await dismiss.Close();
assert.equal(readerWatches().length, 0);
host.ran.length = 0;
await answer(afterClose, "too late");
await reader.tick();
assert.equal(note().open, false);
assert.equal(texts().length, 0);
assert.match(words(reader.render()), /No note is open/);
assert.deepEqual(host.ran, []);
host.manual = false;

// A5: reading starts no other program and writes nothing; the button opens the file shown.
assert.equal(host.execs.filter(([command]) => command === "open" || command === "xdg-open").length, 0);
await openFrom(beta, "review");
const shown = notePath(beta.local, "review");
const url = `obsidian://open?path=${encodeURIComponent(shown)}`;
assert.ok(url.includes("%20") && url.includes("%C3%A9"));
const opened = async () => {
  host.execs.length = 0;
  await reader.click("note-obsidian");
  return host.execs.filter(([command]) => command === "open" || command === "xdg-open");
};
assert.deepEqual(await opened(), [["open", [url]]]);
host.openCodes = [1, 1];
assert.deepEqual(await opened(), [["open", [url]], ["xdg-open", [url]], ["open", [shown]]]);
assert.equal(host.ran.filter(([name]) => name.startsWith("terminal.") || name === "pane.close" || name === "pane.split").length, 0);
await dismiss.Close();

// A rework moves the live review and result to numbered copies, and the next round writes a new live file. The
// links keep the selected kind throughout: the row button, the open tab, its content and the Obsidian target.
const roundOf = (p) => roundsOf[p.folder];
// What each rewritten file says, so a reader that shows an older body is caught.
const marks = new Map();
const putRound = (p, kind, round, from = 0) => {
  const written = notePath(p.local, kind, "t1", round);
  const mark = `round ${round || "live"} of ${p.name} ${kind}`;
  host.files.delete(notePath(p.local, kind, "t1", from));
  host.files.set(written, `${body(p, kind)}\n${mark}`);
  marks.set(written, mark);
  roundOf(p)[kind] = round || undefined;
};
const settleAt = async () => { await panel.view.load(panel.cx); await reader.tick(); await reader.tick(2000); };
const assertLinks = async (p, kind, round) => {
  const shownPath = notePath(p.local, kind, "t1", round);
  assertShows(p, kind, round);
  // A file written by this section shows its own mark; the first live file has none and must show no mark.
  if (marks.has(shownPath)) assert.ok(shownText().includes(marks.get(shownPath)), `${marks.get(shownPath)} in ${shownText().slice(-80)}`);
  else assert.ok(!shownText().includes("round "), shownText().slice(-80));
  await openRow(p);
  const row = panel.byId(linkOf(p, kind));
  assert.ok(row, `the ${kind} button of ${p.name} stays`);
  host.execs.length = 0;
  await reader.click("note-obsidian");
  assert.deepEqual(host.execs.filter(([command]) => command === "open"), [["open", [`obsidian://open?path=${encodeURIComponent(shownPath)}`]]]);
};
await openFrom(alpha, "review");
await assertLinks(alpha, "review", 0);
await openFrom(beta, "review");
const betaShown = shownText();
await openFrom(alpha, "review");
putRound(alpha, "review", 2);
putRound(alpha, "result", 2);
await settleAt();
await assertLinks(alpha, "review", 2); // the open tab follows the live file to its numbered copy
await panel.click(linkOf(alpha, "review")); // the row button opens the same copy
await reader.tick();
assertShows(alpha, "review", 2);
putRound(alpha, "result", 3, 2); // a result of another round
await settleAt();
await reader.click("note-tab-result");
await assertLinks(alpha, "result", 3);
await reader.click("note-tab-review");
await assertLinks(alpha, "review", 2);
await openFrom(beta, "review"); // the other project is not touched by alpha's rounds
assert.equal(shownText(), betaShown);
assertShows(beta, "review");
await openFrom(alpha, "review");
putRound(alpha, "result", 0, 3); // the next round writes the result first: Review stays on its numbered copy
await settleAt();
await assertLinks(alpha, "review", 2);
await panel.click(linkOf(alpha, "result"));
await reader.tick();
await assertLinks(alpha, "result", 0);
await reader.click("note-tab-review");
await assertLinks(alpha, "review", 2);
putRound(alpha, "review", 0, 2); // then it writes the review: its live path returns
await settleAt();
await assertLinks(alpha, "review", 0);
await reader.click("note-tab-result");
await assertLinks(alpha, "result", 0);
await reader.click("note-tab-review");
await assertLinks(alpha, "review", 0);
await openFrom(beta, "review");
assert.equal(shownText(), betaShown);
await dismiss.Close();

// A file's two handles are made when it is selected. Each view of each file of each project keeps
// its own over tabs, the Source switch and refreshes, and the Queue list keeps its offset.
const refresh = async (p, kind) => {
  const path = notePath(p.local, kind);
  host.files.set(path, `${host.files.get(path)}\nrefreshed`);
  await reader.tick(2000);
  assert.ok(shownText().includes("refreshed"), path);
};
const assertAt = (kept, y) => {
  assert.equal(handle(), kept);
  assert.equal(handle().y, y);
};
listHandle().y = 512;
const scrolled = [];
for (const [i, [p, kind]] of [[alpha, "review"], [beta, "review"], [alpha, "verify"], [beta, "verify"]].entries()) {
  await openFrom(p, kind);
  reader.render();
  const renderedView = handle();
  renderedView.y = 10 + i;
  await reader.click("note-source");
  const linesView = handle();
  linesView.y = 20 + i;
  await reader.click("note-source");
  assertAt(renderedView, 10 + i);
  scrolled.push({ p, kind, renderedView, linesView, i });
}
assert.equal(new Set(scrolled.flatMap((x) => [x.renderedView, x.linesView])).size, 2 * scrolled.length);
for (const { p, kind, renderedView, linesView, i } of scrolled) {
  await openFrom(p, kind === "review" ? "verify" : "review");
  await reader.click(`note-tab-${kind}`);
  assertShows(p, kind);
  await refresh(p, kind);
  assertAt(renderedView, 10 + i);
  await reader.click("note-source");
  await refresh(p, kind);
  assertAt(linesView, 20 + i);
  await reader.click("note-source");
  assertAt(renderedView, 10 + i);
}
assert.equal(listHandle().y, 512);

// A search that was on screen comes back at its match. One left while its file was loading was
// never on screen, so it goes to the first match, although the lines handle was there.
const [alphaReview, , , betaVerify] = scrolled;
await openFrom(alpha, "review");
search.set_value("needle");
search.emit("change", reader.cx);
reader.render();
await reader.click("note-next");
reader.render();
assertAt(alphaReview.linesView, 20);
assert.equal(handle().items.at(-1), hits[1]);
const alphaScrolls = handle().items.length;
const betaScrolls = betaVerify.linesView.items.length;
host.manual = true;
await openFrom(beta, "verify");
assert.equal(state().key, "note-loading");
assert.equal(texts().length, 0);
await openFrom(alpha, "review");
const [leftRead, returnRead] = taken();
await answer(leftRead, "a stale reply");
assert.equal(state().key, "note-loading");
assert.equal(texts().length, 0);
await answer(returnRead, host.files.get(returnRead.path));
host.manual = false;
const assertAlphaAtMatch = () => {
  assert.equal(words(reader.byId("note-count")), "2/3");
  assertAt(alphaReview.linesView, 20);
  assert.equal(handle().items.length, alphaScrolls);
};
assertAlphaAtMatch();
await refresh(alpha, "review");
assertAlphaAtMatch();
await reader.click("note-source");
assertAlphaAtMatch();
await reader.click("note-source");
await openFrom(beta, "verify");
assert.equal(words(reader.byId("note-count")), "1/3");
assertAt(betaVerify.linesView, 23);
assert.deepEqual(handle().items.slice(betaScrolls), [hits[0]]);
// Source and the arrows pressed while a file loads do not lose the match it was left at.
await openFrom(alpha, "review");
reader.render();
host.manual = true;
await openFrom(beta, "verify");
await openFrom(alpha, "review");
await reader.click("note-source");
await reader.click("note-source");
await openFrom(beta, "verify");
host.manual = false;
for (const read of taken()) await answer(read, host.files.get(read.path));
await openFrom(alpha, "review");
assertAlphaAtMatch();
search.set_value("");
search.emit("change", reader.cx);

// A new copy takes the open request in init. Its first read is slow and empty, then fails.
await openFrom(beta, "verify");
reader.close();
const firstPath = notePath(beta.local, "verify");
host.manual = true;
reader = copy({ view: "reader" });
assert.equal(state().key, "note-loading");
const [firstRead] = taken();
await answer(firstRead, "");
assert.equal(state().key, "note-empty");
host.manual = false;
host.denied.add(firstPath);
await reader.tick(2000);
assert.equal(state().key, "note-error");
assert.match(words(state()), /Access denied/);
host.denied.delete(firstPath);
await reader.tick(2000);
// The two front matter delimiters show as a code fence.
assert.equal(shownText(), body(beta, "verify").replace("---\n", "~~~~yaml\n").replace("\n---", "\n~~~~") + "\nrefreshed\nrefreshed");
assert.ok(handle());
await dismiss.Close();

// A layout without a reader block: the reader is a window of its own; the layout is not touched.
const noReader = (node) => ({ ...node, ...(node.children ? { children: node.children.filter((c) => c.id !== "note-reader").map(noReader) } : {}) });
tree = noReader(structuredClone(bundled));
const before = structuredClone(tree);
reader.close();
useWindow(["p1", "p2"], null);
window.focus = onPane("p2");
host.ran.length = 0;
const windowReader = () => {
  const spec = host.overlays.at(-1);
  assert.equal(spec.mod, "over9k-queue");
  assert.equal(spec.kind, "window");
  assert.equal(spec.props.view, "reader");
  return copy({ ...spec.props, overlay: `overlay-${host.overlays.length}` });
};
await openRow(alpha);
await panel.click(linkOf(alpha, "card"));
assert.equal(host.overlays.length, 1);
reader = windowReader();
await settle();
assertShows(alpha, "card");
await openFrom(beta, "analysis");
assert.equal(host.overlays.length, 1);
assertShows(beta, "analysis");
await dismiss.Escape();
assert.deepEqual(host.closed, ["overlay-1"]);
assert.deepEqual(host.ran, [["pane.focus", { pane: "p2" }]]);
reader.close();
await openFrom(alpha, "result");
assert.equal(host.overlays.length, 2);
reader = windowReader();
await settle();
reader.close(); // a layout switch closes the window
assert.equal(note().open, false);
assert.equal(readerWatches().length, 0);
await openFrom(alpha, "result");
assert.equal(host.overlays.length, 3);
assert.deepEqual(tree, before);
assert.equal(host.ran.filter(([name]) => name.startsWith("layout.")).length, 0);
console.log("Note viewer fixtures passed");
process.exit(0); // the panel's watch loop still waits
