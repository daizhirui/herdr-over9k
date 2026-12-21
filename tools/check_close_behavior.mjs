#!/usr/bin/env node
// Checks the close_behavior=park rule of Over9k's close planner (close-plan.js)
// and its confirm dialog (over9k-close/main.js) against a small fake Herdr host:
// every shipped copy is imported as it is checked out, with "herdr", "gpui-kit"
// and "gpui-base" answered by the fakes below. No GUI, Queue data or aq process.
//   node tools/check_close_behavior.mjs
// Prints each case that differs, then "N/M cases as wanted" and "ALL OK" (exit 0).
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const PLANS = [
  "over9k/mods/over9k-close", "over9k/mods/over9k-tabs", "over9k/mods/over9k-menu", "over9k/mods/over9k",
  "over9k-sidebar/mods/over9k-close", "over9k-sidebar/mods/over9k-menu", "over9k-sidebar/mods/over9k",
].map((d) => join(ROOT, d, "close-plan.js"));
const DIALOGS = ["over9k/mods/over9k-close", "over9k-sidebar/mods/over9k-close"].map((d) => join(ROOT, d, "main.js"));
const CLOSE_ASK = ["over9k/mods/over9k-tabs", "over9k/mods/over9k-menu", "over9k/mods/over9k",
  "over9k-sidebar/mods/over9k-menu", "over9k-sidebar/mods/over9k"].map((d) => join(ROOT, d, "main.js"));

// The fakes read the host of the case being run.
const host = () => globalThis.__closeHost;
const FAKES = {
  herdr: `const h = () => globalThis.__closeHost;
    export const spaces = () => h().spaces(), panes = () => h().panes(), agents = () => h().agents();
    export const terminals = () => h().terminals(), shared = (k) => h().shared(k), run = (n, a) => h().run(n, a);
    export const props = () => h().props, closeOverlay = (id) => h().log.push({ name: "overlay.close", args: { id } });
    export const theme = () => new Proxy({}, { get: () => "#000" });`,
  "gpui-kit": `export class View {}
    const el = () => { const h = globalThis.__closeHost; let id = null;
      const me = new Proxy({}, { get: (_t, k) => (...a) => {
        if (k === "id") id = a[0];
        if (k === "on_click") h.handlers[id] = a[0];
        if (k === "on_key_down") h.handlers.key = a[0];
        return me; } });
      return me; };
    export const div = el;`,
  "gpui-base": `export { div as v_flex, div as h_flex } from "gpui-kit";`,
};
registerHooks({
  resolve: (spec, ctx, next) => (spec in FAKES ? { url: `fake:${spec}`, shortCircuit: true } : next(spec, ctx)),
  load: (url, ctx, next) => (url.startsWith("fake:") ? { format: "module", source: FAKES[url.slice(5)], shortCircuit: true } : next(url, ctx)),
});

const short = () => randomBytes(4).toString("hex");
const at = (machine, id) => (machine ? `${machine}/${id}` : id);

// A Herdr host: spaces of tabs of panes, each pane showing a core terminal.
// Commands change it roughly as Herdr does: a closed pane ends its terminal,
// a park takes the pane away and keeps the terminal, an empty tab or space goes.
class Host {
  constructor() {
    Object.assign(this, { sp: [], ps: [], ts: [], log: [], opts: {}, props: null, parkFails: null, handlers: {} });
  }
  space(machine = null, name = "work") {
    const s = { id: at(machine, `s-${short()}`), name, named: true, machine, tabs: [] };
    this.sp.push(s);
    return s.id;
  }
  tab(space, name = "tab") {
    const t = { id: at(this.sp.find((s) => s.id === space).machine, `t-${short()}`), name, named: true };
    this.sp.find((s) => s.id === space).tabs.push(t);
    return t.id;
  }
  // A terminal in a new pane of tab: { labels, state, status, address } (address: reuse one's short ID).
  term(tab, { labels = {}, state = "live", status = null, address = null, pane = null, name = "worker" } = {}) {
    const machine = this.sp.find((s) => s.tabs.some((t) => t.id === tab)).machine;
    const t = { address: address ?? at(machine, `k-${short()}`), state, labels, status };
    this.ts.push(t);
    const p = { pane: pane ?? at(machine, `p-${short()}`), terminal: t.address, tab, name, title: name };
    this.ps.push(p);
    return p;
  }
  modPane(tab) {
    const p = { pane: `m-${short()}`, terminal: null, mod: "over9k-preview", tab };
    this.ps.push(p);
    return p;
  }
  // Shows a running terminal again in a new tab of space (the user's terminal.keep).
  keep(address, space) {
    const tab = this.tab(space, "shown again");
    this.ps.push({ pane: at(this.sp.find((s) => s.id === space).machine, `p-${short()}`), terminal: address, tab, name: "renamed again" });
    return tab;
  }
  spaces() { return structuredClone(this.sp); }
  panes() { return structuredClone(this.ps); }
  terminals() { return structuredClone(this.ts); }
  agents() {
    return this.ps.flatMap((p) => {
      const t = this.ts.find((k) => k.address === p.terminal);
      return t?.status ? [{ pane: p.pane, address: t.address, status: t.status }] : [];
    });
  }
  shared(k) { return k === "sidebar.options" ? this.opts : null; }
  end(panes) {
    for (const p of panes) { const t = this.ts.find((k) => k.address === p.terminal); if (t) t.state = "exited"; }
    this.ps = this.ps.filter((p) => !panes.includes(p));
    this.tidy();
  }
  tidy() {
    for (const s of this.sp) s.tabs = s.tabs.filter((t) => this.ps.some((p) => p.tab === t.id));
    this.sp = this.sp.filter((s) => s.tabs.length);
  }
  run(name, args) {
    this.log.push({ name, args });
    if (name === "terminal.park") {
      if (this.parkFails === "throw") throw new Error("park failed");
      if (this.parkFails === "quiet") return null;
      this.ps = this.ps.filter((p) => p.terminal !== args.terminal);
      this.tidy();
    } else if (name === "pane.close") this.end(this.ps.filter((p) => p.pane === args.pane));
    else if (name === "tab.close") this.end(this.ps.filter((p) => p.tab === args.id));
    else if (name === "space.close") {
      const tabs = this.sp.find((s) => s.id === args.id)?.tabs.map((t) => t.id) ?? [];
      this.end(this.ps.filter((p) => tabs.includes(p.tab)));
    } else if (name === "terminal.kill") this.end(this.ps.filter((p) => p.terminal === args.terminal));
    return null;
  }
  commands() { return this.log.filter((c) => c.name !== "overlay.close"); }
}

// What no plan may do: close a pane, tab or space that shows a live parked
// terminal, or park one other than once.
function unsafe(h, plan) {
  const keep = new Set(h.ts.filter((k) => k.state === "live" && k.labels.close_behavior === "park").map((k) => k.address));
  const guarded = (panes) => panes.some((p) => keep.has(p.terminal));
  const bad = [];
  for (const { name, args } of plan.commands) {
    const tabs = name === "space.close" ? h.sp.find((s) => s.id === args.id)?.tabs.map((t) => t.id) ?? [] : name === "tab.close" ? [args.id] : [];
    if (guarded(h.ps.filter((p) => tabs.includes(p.tab) || (name === "pane.close" && p.pane === args.pane)))) bad.push(`${name} ${JSON.stringify(args)}`);
  }
  const parks = plan.commands.filter((c) => c.name === "terminal.park").map((c) => c.args.terminal);
  if (new Set(parks).size !== parks.length) bad.push(`parked twice: ${parks}`);
  if (plan.ends.some((a) => keep.has(a))) bad.push("a parked terminal is counted as ending");
  return bad;
}

const rows = [];
const check = (what, got, want) => rows.push([what, JSON.stringify(got), JSON.stringify(want)]);
const names = (plan) => plan.commands.map((c) => `${c.name} ${c.args.terminal ?? c.args.id ?? c.args.pane}`);
const counts = (p) => ({ terminals: p.terminals, agents: p.agents, working: p.working, parked: p.parked });

async function planner(file) {
  const tag = file.slice(ROOT.length + 1);
  const { plan, apply, asks } = await import(pathToFileURL(file).href);
  const use = (h) => { globalThis.__closeHost = h; return h; };
  const PARK = { close_behavior: "park" };

  // A1: a renamed parked terminal in its space's last tab: parked once, also after it is shown again.
  {
    const h = use(new Host()), s = h.space(), t = h.tab(s, "renamed tab");
    const x = h.term(t, { labels: PARK, status: "idle", name: "renamed pane" });
    for (const [how, picked] of [["tab", { tabs: [t] }], ["pane", { panes: [x.pane] }], ["space", { spaces: [s] }]]) {
      const p = plan(picked);
      check(`${tag}: last-tab parked terminal by ${how}`, [names(p), counts(p), asks(p), unsafe(h, p)],
        [[`terminal.park ${x.terminal}`], { terminals: 0, agents: 0, working: 0, parked: 1 }, false, []]);
    }
    apply(plan({ tabs: [t] }));
    const s2 = h.space(), t2 = h.keep(x.terminal, s2);
    const again = plan({ tabs: [t2] });
    check(`${tag}: shown again and closed again parks once more`, [names(again), h.ts.find((k) => k.address === x.terminal).state, unsafe(h, again)],
      [[`terminal.park ${x.terminal}`], "live", []]);
  }
  // A1: a same-named unmarked terminal, terminate, an unknown value and a finished parked one close as before.
  for (const [how, opts] of [["unmarked", {}], ["terminate", { labels: { close_behavior: "terminate" } }], ["unknown value", { labels: { close_behavior: "hide" } }],
    ["finished", { labels: PARK, state: "exited" }]]) {
    const h = use(new Host()), s = h.space(), t = h.tab(s, "renamed tab");
    h.term(t, { ...opts, name: "renamed pane" });
    const p = plan({ tabs: [t] });
    check(`${tag}: ${how} terminal in the last tab closes its space`, [names(p), p.terminals, p.parked], [[`space.close ${s}`], how === "finished" ? 0 : 1, 0]);
  }
  // Only what still runs is counted as ending: a finished terminal and a finished agent close and count nothing.
  {
    const h = use(new Host()), s = h.space(), t = h.tab(s);
    h.term(h.tab(s));
    const live = h.term(t, { status: "working" }), done = h.term(t, { state: "exited" }), doneAgent = h.term(t, { state: "exited", status: "working" });
    const p = plan({ tabs: [t] });
    check(`${tag}: finished terminals in a closed tab are not counted`, [names(p), counts(p), p.ends, asks(p)],
      [[`tab.close ${t}`], { terminals: 0, agents: 1, working: 1, parked: 0 }, [live.terminal], true]);
    const q = plan({ panes: [done.pane, doneAgent.pane] });
    check(`${tag}: closing only finished terminals ends nothing and does not ask`, [names(q), counts(q), q.ends, asks(q)],
      [[`pane.close ${done.pane}`, `pane.close ${doneAgent.pane}`], { terminals: 0, agents: 0, working: 0, parked: 0 }, [], false]);
  }
  // A2: a mixed tab of three: the parked one parks first, the others close one by one, no tab.close.
  {
    const h = use(new Host()), s = h.space(), t = h.tab(s), other = h.tab(s);
    h.term(other);
    const a = h.term(t, { labels: PARK, status: "working" }), b = h.term(t), c = h.term(t, { status: "working" }), m = h.modPane(t);
    const p = plan({ tabs: [t] });
    check(`${tag}: mixed tab`, [names(p), counts(p), asks(p), unsafe(h, p)],
      [[`terminal.park ${a.terminal}`, `pane.close ${b.pane}`, `pane.close ${c.pane}`, `pane.close ${m.pane}`],
        { terminals: 1, agents: 1, working: 1, parked: 1 }, true, []]);
    const q = plan({ panes: [b.pane, c.pane] });
    check(`${tag}: picking the others of a mixed tab closes them as panes`, names(q), [`pane.close ${b.pane}`, `pane.close ${c.pane}`]);
  }
  // A2: several spaces, one of them mixed, with duplicate references.
  {
    const h = use(new Host()), s1 = h.space(), s2 = h.space(), t11 = h.tab(s1), t12 = h.tab(s1), t21 = h.tab(s2), t22 = h.tab(s2);
    h.term(t11); h.term(t12, { status: "idle" }); h.term(t21);
    const k = h.term(t22, { labels: PARK }), plain = h.term(t22);
    const p = plan({ spaces: [s1, s2, s2], panes: [k.pane, k.pane, plain.pane] });
    check(`${tag}: two spaces, one mixed, duplicates`, [names(p), counts(p), p.spaces, unsafe(h, p)],
      [[`terminal.park ${k.terminal}`, `space.close ${s1}`, `tab.close ${t21}`, `pane.close ${plain.pane}`],
        { terminals: 3, agents: 1, working: 0, parked: 1 }, 1, []]);
    h.opts = { askIdle: true };
    check(`${tag}: an idle agent that ends asks with askIdle`, asks(p), true);
    h.opts = {};
    const only = plan({ tabs: [t12] });
    check(`${tag}: an idle agent that ends asks only with askIdle`, asks(only), false);
  }
  // A2: an idle parked agent never asks, even with askIdle on.
  {
    const h = use(new Host()), s = h.space(), t = h.tab(s);
    h.term(t, { labels: PARK, status: "idle" });
    h.term(h.tab(s));
    h.opts = { askIdle: true };
    check(`${tag}: a parked idle agent does not ask`, asks(plan({ tabs: [t] })), false);
  }
  // A2: the same short IDs on two machines: only the exact address parks.
  for (const remoteParks of [false, true]) {
    const h = use(new Host()), ls = h.space(), rs = h.space("box"), lt = h.tab(ls), rt = h.tab(rs);
    const id = `k-${short()}`, pid = `p-${short()}`;
    const local = h.term(lt, { address: id, pane: pid, labels: remoteParks ? {} : PARK });
    const remote = h.term(rt, { address: `box/${id}`, pane: `box/${pid}`, labels: remoteParks ? PARK : {} });
    const p = plan({ panes: [local.pane, remote.pane] });
    check(`${tag}: same short ID, ${remoteParks ? "remote" : "local"} one parks`, [names(p), unsafe(h, p)],
      remoteParks ? [[`terminal.park box/${id}`, `space.close ${ls}`], []] : [[`terminal.park ${id}`, `space.close ${rs}`], []]);
  }
  // A2: a park that fails, thrown or quiet: the rest still runs, nothing closes around it.
  for (const how of ["throw", "quiet"]) {
    const h = use(new Host()), s = h.space(), t = h.tab(s);
    const k = h.term(t, { labels: PARK, status: "working" }), plain = h.term(t);
    h.parkFails = how;
    apply(plan({ spaces: [s] }));
    check(`${tag}: park fails (${how})`, [names({ commands: h.commands() }), h.ts.find((x) => x.address === k.terminal).state, h.ps.some((p) => p.pane === k.pane)],
      [[`terminal.park ${k.terminal}`, `pane.close ${plain.pane}`], "live", true]);
  }
  // A2/A3: ordinary terminals with no labels at all close as they always did.
  {
    const h = use(new Host()), s = h.space(), t1 = h.tab(s), t2 = h.tab(s);
    const a = h.term(t1), b = h.term(t1), c = h.term(t2);
    check(`${tag}: ordinary panes coalesce into a tab`, names(plan({ panes: [a.pane, b.pane] })), [`tab.close ${t1}`]);
    check(`${tag}: ordinary tabs coalesce into a space`, names(plan({ tabs: [t1, t2] })), [`space.close ${s}`]);
    check(`${tag}: one ordinary pane of two`, [names(plan({ panes: [b.pane] })), plan({ panes: [b.pane] }).label], [[`pane.close ${b.pane}`], "this CLI"]);
    check(`${tag}: one ordinary pane alone in its tab`, names(plan({ panes: [c.pane] })), [`tab.close ${t2}`]);
    h.run("terminal.kill", { terminal: a.terminal });
    check(`${tag}: explicit terminal.kill still ends a terminal`, h.ts.find((k) => k.address === a.terminal).state, "exited");
  }
}

async function dialog(file) {
  const tag = file.slice(ROOT.length + 1);
  const { default: CloseConfirm } = await import(pathToFileURL(file).href);
  const PARK = { close_behavior: "park" };
  const cx = { focus_handle: () => ({ focus() {} }), notify() {}, stop_propagation() {} };
  const open = (h, picked) => {
    globalThis.__closeHost = h;
    h.props = { ...picked, overlay: "ov" };
    const d = new CloseConfirm();
    d.init(null, cx);
    d.render(cx);
    return d;
  };
  const enter = (h, d) => { h.handlers.key({ key: "enter" }, cx); d.render(cx); };

  // Cancel: nothing runs, also after a replacement arrives.
  {
    const h = new Host(), s = h.space(), t = h.tab(s);
    h.term(t, { status: "working" });
    open(h, { tabs: [t] });
    h.term(t);
    h.handlers.key({ key: "escape" }, cx);
    check(`${tag}: cancel runs nothing`, h.commands(), []);
  }
  // A delayed confirmation whose tab got a new terminal asks again, then closes it.
  {
    const h = new Host(), s = h.space(), t = h.tab(s);
    h.term(h.tab(s));
    const old = h.term(t, { status: "working" });
    const d = open(h, { tabs: [t] });
    const fresh = h.term(t);
    enter(h, d);
    check(`${tag}: a stale confirmation closes nothing`, h.commands(), []);
    check(`${tag}: and shows what would end now`, d.plan.ends, [old.terminal, fresh.terminal]);
    h.handlers.yes(null, cx);
    check(`${tag}: a second confirmation closes the confirmed tab`, names({ commands: h.commands() }), [`tab.close ${t}`]);
  }
  // A pane ID that now shows another terminal is not closed on the old confirmation.
  {
    const h = new Host(), s = h.space(), t = h.tab(s);
    h.term(h.tab(s));
    const x = h.term(t, { status: "working" });
    const d = open(h, { panes: [x.pane] });
    h.ts.push({ address: `k-${short()}`, state: "live", labels: {}, status: null });
    h.ps.find((p) => p.pane === x.pane).terminal = h.ts.at(-1).address;
    enter(h, d);
    check(`${tag}: a pane whose terminal was replaced is not closed`, h.commands(), []);
  }
  // A terminal that was labelled park since the dialog opened is parked, not closed.
  {
    const h = new Host(), s = h.space(), t = h.tab(s);
    h.term(h.tab(s));
    const x = h.term(t, { status: "working" }), y = h.term(t);
    const d = open(h, { tabs: [t] });
    check(`${tag}: the dialog counts what ends`, [d.plan.terminals, d.plan.agents, d.plan.working], [1, 1, 1]);
    h.ts.find((k) => k.address === x.terminal).labels = PARK;
    enter(h, d);
    check(`${tag}: parked since asked: parked, the rest closes`, names({ commands: h.commands() }), [`terminal.park ${x.terminal}`, `pane.close ${y.pane}`]);
  }
}

// A3: the copies are the same.
const text = (f) => readFileSync(f, "utf8");
check("every close-plan.js copy is the same as over9k-close's", PLANS.filter((f) => text(f) !== text(PLANS[0])).map((f) => f.slice(ROOT.length + 1)), []);
check("the sidebar's over9k-close is the layout's", text(DIALOGS[1]) === text(DIALOGS[0]), true);
const closeAsk = (f) => text(f).match(/function closeAsk\(picked\) \{[\s\S]*?\n\}/)?.[0];
check("every closeAsk runs its plan with apply", CLOSE_ASK.map((f) => /if \(!asks\(p\)\) apply\(p\);/.test(closeAsk(f) ?? "")), CLOSE_ASK.map(() => true));

// A copy that throws is a case that differs, and the other copies still run.
for (const [run, files] of [[planner, PLANS], [dialog, DIALOGS]])
  for (const f of files) await run(f).catch((e) => check(`${f.slice(ROOT.length + 1)}: runs`, String(e), "no error"));

const bad = rows.filter(([, got, want]) => got !== want);
for (const [what, got, want] of bad) console.log(`MISMATCH ${what}: want ${want}, got ${got}`);
console.log(`${rows.length - bad.length}/${rows.length} cases as wanted`);
if (bad.length) process.exit(1);
console.log("ALL OK");
