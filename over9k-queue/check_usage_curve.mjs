// Drive the Queue panel's "Usage by role" ranges and cost curve with stand-ins for its host and
// made-up reports. Uses only Node built-ins: node check_usage_curve.mjs <main.js>
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Buffer } from "node:buffer";

process.env.TZ = "UTC"; // the panel writes times in local time

const moduleURL = (text) => `data:text/javascript;base64,${Buffer.from(text).toString("base64")}`;
const stubs = moduleURL(`
export const asked = []; // the aq commands run: { args, answer(data), fail(text) }
export function el(kind) {
  const node = { kind, kids: [], calls: {} };
  const p = new Proxy(node, { get(t, k) {
    if (k in t || typeof k === "symbol" || k === "then") return t[k];
    return (...a) => {
      if (k === "child") t.kids.push(a[0]); else if (k === "children") t.kids.push(...a[0]);
      else if (k === "when") return a[0] ? a[1](p) : p; else t.calls[k] = a.length ? a[0] : true;
      return p;
    };
  } });
  return p;
}
export class View {}
export const div = () => el("div"), svg = () => el("svg"), v_flex = () => el("v_flex"), h_flex = () => el("h_flex");
export const Input = { new: () => el("input") };
export const InputState = { new: () => ({ value: () => "", set_value() {}, on() {}, focus() {}, set_masked() {} }) };
export const ScrollHandle = { new: () => ({ scroll_to_item() {} }) };
export const Checkbox = { new: (id) => el("checkbox").id(id) };
export const PathBuilder = { stroke: (width) => ({ width, parts: [],
  move_to(x, y) { this.parts.push([[x, y]]); return this; },
  line_to(x, y) { this.parts.at(-1).push([x, y]); return this; },
  build() { return this; } }) };
globalThis.window = { paint_path: (path, color) => { const node = el("paint"); node.calls.path = path; node.calls.color = color; return node; } };
export const theme = () => new Proxy({}, { get: (_t, k) => String(k) });
export const appHome = () => "/h", readTextFile = async () => "", writeTextFile = async () => {}, watchFolder = () => ({});
export const run = () => {}, notify = () => {}, hc = async () => null, layout = () => null, checking = () => false;
export const exec = (_program, argv) => new Promise((done) => asked.push({
  args: argv.slice(argv.lastIndexOf("sh") + 1),
  answer: (data) => done({ code: 0, stdout: JSON.stringify(data) }),
  fail: (text) => done({ code: 1, stdout: "", stderr: text }),
}));
export const home = () => "/h", spaces = () => [], panes = () => [], terminals = () => [], focused = () => null, shared = () => null, fix = (x) => x;
export const TextView = {}, props = () => null, setShared = () => {}, openOverlay = () => "o", closeOverlay = () => {};
`);
const stubbed = (path) => readFileSync(path, "utf8").replace(/from "(gpui-kit|gpui-base|herdr|\.\/paths\.js)"/g, `from "${stubs}"`);
const noteViewer = moduleURL(stubbed(process.argv[2].replace(/main\.js$/, "note-viewer.js")));
const source = stubbed(process.argv[2]).replace('"./note-viewer.js"', `"${noteViewer}"`);
const { asked, InputState, ScrollHandle } = await import(stubs);
const { default: Queue } = await import(moduleURL(source));

const all = (node) => node && typeof node === "object" ? [node, ...node.kids.flatMap(all)] : [];
const words = (node) => typeof node === "string" ? node : node?.kids.map(words).filter(Boolean).join(" ") || "";
const byId = (tree, id) => all(tree).find((node) => node.calls.id === id);
const settle = () => new Promise((done) => setImmediate(done));
const cx = { spawn: (fn) => fn(cx), notify() {}, stop_propagation() {} };

const project = { notes: "/n", path: "/work/p", running: true };
const queue = () => ({ queue: true, data: { cli: 3, project, tasks: [] }, checkedAt: Date.now() });
const view = Object.assign(Object.create(Queue.prototype), {
  mode: "here", here: "/p", session: null, view: "list", open: null, projects: { "/p": queue(), "/q": queue() },
  graphs: {}, graphOpen: {}, search: InputState.new(), errors: {}, busy: new Set(), picked: new Set(),
  doneOpen: false, disk: {}, machines: [], clean: {}, openKinds: new Set(), openWorkers: new Map(), grants: new Map(), ask: null,
  scroll: ScrollHandle.new(), reason: InputState.new(), maxHoursInput: InputState.new(),
  inbox: {}, inboxSeq: 0, inboxScroll: ScrollHandle.new(), pickedMessages: { folder: "/p", ids: new Set(), acted: new Set(), gone: 0 },
  roleOpen: false, roleRange: "all", roleChart: false, roleScroll: ScrollHandle.new(), roleUsage: null, roleSeq: 0,
});
const render = () => view.render(cx);
const click = async (id) => { byId(render(), id).calls.on_click({}, cx); await settle(); };

// A report: `roles` is { name: [cost, unpriced models] }, `points` [start, end, { role: cost }, total, unpriced].
const report = (roles, hours, points, extra = {}) => ({
  roles: Object.entries(roles).map(([role, [cost, unpriced = []]]) => ({
    role, sessions: 1, output: 10, cost, unpriced, cost_percent: 50, model_costs: cost == null ? { x: null } : { m: cost },
    vendors: cost ? [{ agent: "claude", cost, vendor_percent: 100 }] : [], usage: { m: { input: 1, output: 10 } },
  })),
  total: { cost: Object.values(roles).reduce((a, [c]) => a + (c ?? 0), 0), model_costs: { m: 1 }, unpriced: Object.values(roles).flatMap(([, u]) => u ?? []) },
  cost_curve: {
    interval_hours: hours,
    points: points.map(([start, end, costs, total, unpriced = []]) => ({ start: `${start}:00+00:00`, end: `${end}:00+00:00`, roles: costs, total, unpriced })),
    undated: { roles: {}, total: 0, unpriced: [] },
  },
  cache_write_cost_may_be_low: false, ...extra,
});
const lines = () => byId(render(), "role-chart").kids.filter((node) => node.kind === "paint");
// The values a line draws, read back from the heights: the chart is 84 px, 2 px free above and below.
const drawn = (line, max) => line.calls.path.parts.map((part) => part.map(([, y]) => Math.round((82 - y) / 80 * max * 100) / 100));
const tips = () => all(byId(render(), "role-chart")).filter((node) => String(node.calls.id).startsWith("role-at-")).map((node) => node.calls.tooltip);
const legend = () => byId(render(), "role-legend").kids.map(words);

const allTime = report({ impl: [3.5], review: [1.0, ["x"]] }, 48, [
  ["2026-11-01T05:00", "2026-11-03T00:00", { impl: 0.5, review: 0 }, 0.5],
  ["2026-11-03T00:00", "2026-11-05T00:00", { impl: 0, review: 0 }, 0],
  ["2026-11-05T00:00", "2026-11-07T00:00", { impl: 3, review: null }, 3, ["review"]],
  ["2026-11-07T00:00", "2026-11-08T09:30", { impl: 0, review: 1 }, 1, ["review"]],
], { cache_write_cost_may_be_low: true });
allTime.cost_curve.undated = { roles: { impl: 0, review: 0.25 }, total: 0.25, unpriced: [] };

// Opening reads all time, with one request and no --since. The curve is off.
await click("role-head");
assert.equal(asked.length, 1);
assert.deepEqual(asked[0].args, ["report", "token-usage", "--by-role", "--json"]);
assert.match(words(render()), /Loading…/);
asked[0].answer(allTime);
await settle();
assert.equal(byId(render(), "role-chart"), undefined);
assert.match(words(byId(render(), "role-row-impl")), /\$3\.50/);
assert.match(words(render()), /Costs are at list price/);
assert.match(words(render()), /Cache-write cost may be too low/);

// The switch draws the curve from the answer it has: one line a role and a heavier total.
await click("role-chart-toggle");
assert.equal(asked.length, 1);
assert.deepEqual(lines().map((l) => [l.calls.color, l.calls.path.width]), [["ansi4", 1.25], ["ansi2", 1.25], ["foreground", 2.5]]);
assert.deepEqual(drawn(lines()[0], 3), [[0.5, 0, 3, 0]]);
assert.deepEqual(drawn(lines()[1], 3), [[0, 0], [1, 1]]); // broken where it has no price, the last value alone
assert.deepEqual(drawn(lines()[2], 3), [[0.5, 0, 3, 1]]);
assert.match(words(byId(render(), "role-curve-scale")), /Cost per 2 UTC days, local time.*top \$3\.00/);
assert.match(words(byId(render(), "role-curve-ends")), /11-01 05:00.*11-08 09:30/);
assert.match(words(byId(render(), "role-curve")), /The first and last intervals are partial/);
assert.equal(tips().length, 4);
assert.equal(tips()[0], "11-01 05:00 to 11-03 00:00 (partial)\nimpl: $0.50\nreview: $0.00\nTotal: $0.50");
assert.equal(tips()[2], "11-05 00:00 to 11-07 00:00\nimpl: $3.00\nreview: no price\nTotal: $3.00 (partly priced)");
assert.deepEqual(legend(), ["impl $3.50", "review $1.00 (partly priced)", "Total $4.50 (partly priced)"]);
assert.match(words(byId(render(), "role-curve")), /Not in the curve \(no recorded hour\): \$0\.25 · review \$0\.25/);
// Heading and ranges stay above the scrolling list, which holds the chart first and keeps its height.
const body = byId(render(), "role-body");
assert.equal(body.calls.max_h, 260);
assert.ok(body.calls.overflow_y_scrollbar);
assert.deepEqual(body.kids.map((node) => node.calls.id), ["role-curve", "role-impl", "role-review"]);
assert.ok(byId(render(), "role-ranges").calls.flex_wrap);
assert.equal(byId(body, "role-ranges"), undefined);
assert.ok(byId(render(), "role-legend").calls.flex_wrap);
assert.ok(byId(render(), "role-impl-m"));

// A change of range is one request with its --since; the curve stays on.
await click("role-range-24h");
assert.equal(asked.length, 2);
assert.deepEqual(asked[1].args, ["report", "token-usage", "--by-role", "--json", "--since", "24h"]);
assert.match(words(render()), /Loading…/);
asked[1].answer(report({ impl: [2], design: [1] }, 1, [
  ["2026-12-14T09:00", "2026-12-14T10:00", { impl: 0, design: 1 }, 1],
  ["2026-12-14T10:00", "2026-12-14T11:00", { impl: 0, design: 0 }, 0],
  ["2026-12-14T11:00", "2026-12-14T11:30", { impl: 2, design: 0 }, 2],
]));
await settle();
assert.match(words(byId(render(), "role-curve-scale")), /Cost per hour/);
assert.match(words(byId(render(), "role-curve")), /The last interval is partial/);
assert.deepEqual(drawn(lines()[2], 2), [[1, 0, 2]]);
assert.deepEqual(legend(), ["impl $2.00", "design $1.00", "Total $3.00"]);
await click("role-range-24h"); // the range it is on: no request
assert.equal(asked.length, 2);

// Last week: daily; a role that has nothing there loses its line, its amount and its row.
await click("role-range-7d");
assert.deepEqual(asked[2].args.slice(-2), ["--since", "7d"]);
const week = report({ impl: [5] }, 24, [
  ["2026-12-08T09:00", "2026-12-09T00:00", { impl: 5 }, 5],
]);
asked[2].answer(week);
await settle();
assert.match(words(byId(render(), "role-curve-scale")), /Cost per UTC day/);
assert.equal(lines().length, 2);
assert.deepEqual(lines()[0].calls.path.parts, [[["20%", 2], ["80%", 2]]]); // one point is a short flat piece
assert.deepEqual(legend(), ["impl $5.00", "Total $5.00"]);
assert.equal(byId(render(), "role-design"), undefined);

await click("role-chart-toggle");
assert.equal(byId(render(), "role-curve"), undefined);
assert.ok(byId(render(), "role-impl"));
await click("role-chart-toggle");
assert.ok(byId(render(), "role-chart"));
assert.equal(view.roleRange, "7d");
assert.equal(asked.length, 3);

// A slow answer for an older range does not replace the newer one.
await click("role-range-24h");
await click("role-range-all");
asked[4].answer(week);
await settle();
asked[3].answer(report({ exp: [9] }, 1, []));
await settle();
assert.deepEqual(legend(), ["impl $5.00", "Total $5.00"]);
// Nor one of the project that was left.
await click("role-range-7d");
view.here = "/q";
asked[5].answer(week);
await settle();
assert.match(words(render()), /Loading…/);
assert.equal(byId(render(), "role-legend"), undefined);
view.here = "/p";

// What an answer can lack. `load` asks again with the range it is on.
const answer = async (data) => {
  view.loadRoleUsage(cx);
  asked.at(-1).answer(data);
  await settle();
};
const old = report({ impl: [2] }, 24, []);
delete old.cost_curve;
await answer(old);
assert.match(words(byId(render(), "role-curve")), /Cost curve unavailable: update aq/);
assert.match(words(byId(render(), "role-row-impl")), /\$2\.00/);
await answer(report({}, null, []));
assert.match(words(render()), /No sessions/);
assert.equal(byId(render(), "role-curve"), undefined);
await answer(report({ impl: [1] }, null, []));
assert.match(words(byId(render(), "role-curve")), /No dated usage to plot/);
assert.deepEqual(legend(), ["impl $1.00", "Total $1.00"]);
await answer(report({ impl: [0] }, 1, [["2026-12-14T09:00", "2026-12-14T10:00", { impl: 0 }, 0], ["2026-12-14T10:00", "2026-12-14T11:00", { impl: 0 }, 0]]));
assert.deepEqual(drawn(lines()[0], 1), [[0, 0]]);
assert.match(words(byId(render(), "role-curve-scale")), /top \$0\.00/);
await answer(report({ impl: [null, ["x"]] }, 1, [["2026-12-14T09:00", "2026-12-14T10:00", { impl: null }, null, ["impl"]]]));
assert.equal(lines().length, 0); // no price is never a line at zero
assert.equal(tips()[0].split("\n")[1], "impl: no price");
assert.equal(legend()[0], "impl no price");
// A model without tokens costs 0 with or without a price: it does not make a row partly priced.
const idle = report({ impl: [0, ["x"]] }, 1, [["2026-12-14T09:00", "2026-12-14T10:00", { impl: null }, null, ["impl"]]]);
const none = { model_costs: { "<synthetic>": 0, x: null }, usage: { "<synthetic>": { output: 0 }, x: { output: 5 } } };
Object.assign(idle.roles[0], none);
Object.assign(idle.total, none);
await answer(idle);
assert.deepEqual(legend(), ["impl no price", "Total no price"]);
view.loadRoleUsage(cx);
asked.at(-1).fail("aq: boom");
await settle();
assert.match(words(render()), /boom/);

const before = asked.length;
render();
assert.equal(asked.length, before); // drawing asks nothing
console.log("Usage curve fixtures passed");
