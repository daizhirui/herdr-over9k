// What closing the picked spaces, tabs and terminals (ids) takes, as the
// fewest commands: a tab whose terminals are all picked closes as a tab, a space
// whose tabs all go closes as a space. A live terminal whose launcher labelled it
// close_behavior=park is parked instead (terminal.park: its pane goes, it keeps
// running), once, and no tab or space around it closes. Any other value, or none,
// or a terminal that has ended, closes as before. The same file is copied into
// each mod that closes things (mods can't import from each other); over9k-close's
// is the original.
import { spaces, panes, agents, terminals, shared, run } from "herdr";

export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// Whether closing what a plan holds asks first (over9k-close): a whole space, an
// agent still working, or, with Options › Agent rows › "Ask before closing an
// idle agent" on, any agent at all. Terminals alone close at once, as in Herdr.
// Only what ends counts: a parked terminal keeps running.
export const asks = (p) => Boolean(p.spaces || p.working || (p.agents && shared("sidebar.options")?.askIdle));

// The exact addresses of the live terminals that closing their view parks.
function parkedOnClose() {
  return new Set(terminals().filter((k) => k.state === "live" && k.labels?.close_behavior === "park").map((k) => k.address));
}

// The exact addresses of the terminals Herdr says have ended: closing their pane ends nothing.
function ended() {
  return new Set(terminals().filter((k) => k.state && k.state !== "live").map((k) => k.address));
}

// { commands, spaces, spaceNames, terminals, agents, working, parked, ends, label }:
// terminals and agents, the ones that end; working, the agents among them still
// working (or waiting on you); parked, the terminals parked; ends, the addresses
// that end; label names the one thing picked (a space, a tab, or "this
// agent"/"this CLI"), else null.
export function plan(p) {
  const sp = spaces(), all = panes(), ps = all.filter((x) => x.terminal), keep = parkedOnClose(), gone = ended();
  const ag = new Set(agents().map((a) => a.pane));
  const busy = new Set(agents().filter((a) => a.status === "working" || a.status === "blocked").map((a) => a.pane));
  const tabOf = new Map(), spaceOf = new Map();
  for (const s of sp) for (const t of s.tabs ?? []) { tabOf.set(t.id, t); spaceOf.set(t.id, s); }
  const spaceById = new Map(sp.map((s) => [s.id, s]));
  const inTab = (tab) => ps.filter((x) => x.tab === tab);
  const guarded = (tab) => inTab(tab).some((x) => keep.has(x.terminal));
  const S = new Set((p.spaces ?? []).filter((id) => spaceById.has(id))), T = new Set(), P = new Set(), M = new Set();
  for (const id of p.tabs ?? []) if (tabOf.has(id) && !S.has(spaceOf.get(id).id)) T.add(id);
  for (const id of p.panes ?? []) {
    const x = ps.find((q) => q.pane === id);
    if (x && !T.has(x.tab) && !S.has(spaceOf.get(x.tab)?.id)) P.add(id);
  }
  // Parked terminals first: a picked space or tab that holds one opens into its
  // tabs or its panes (a tab's mod panes too), and the parked ones leave the picks.
  for (const id of [...S])
    if ((spaceById.get(id).tabs ?? []).some((t) => guarded(t.id))) { S.delete(id); spaceById.get(id).tabs.forEach((t) => T.add(t.id)); }
  for (const id of [...T])
    if (guarded(id)) {
      T.delete(id);
      inTab(id).forEach((x) => P.add(x.pane));
      all.filter((x) => x.tab === id && !x.terminal).forEach((x) => M.add(x.pane));
    }
  const park = new Set(ps.filter((x) => P.has(x.pane) && keep.has(x.terminal)).map((x) => x.terminal));
  for (const x of ps) if (keep.has(x.terminal)) P.delete(x.pane);
  // Every terminal of a tab picked: the tab goes. Every tab of a space: the space.
  for (const tab of new Set(ps.filter((x) => P.has(x.pane)).map((x) => x.tab)))
    if (inTab(tab).every((x) => P.has(x.pane))) {
      T.add(tab);
      inTab(tab).forEach((x) => P.delete(x.pane));
    }
  for (const s of new Set([...T].map((id) => spaceOf.get(id))))
    if ((s.tabs ?? []).every((t) => T.has(t.id))) { S.add(s.id); s.tabs.forEach((t) => T.delete(t.id)); }
  // What ends: the closed panes' terminals that still run (one Herdr does not list counts as running).
  const ending = ps.filter((x) => (P.has(x.pane) || T.has(x.tab) || S.has(spaceOf.get(x.tab)?.id)) && !gone.has(x.terminal));
  const ends = [...new Set(ending.map((x) => x.terminal))];
  const agentCount = new Set(ending.filter((x) => ag.has(x.pane)).map((x) => x.terminal)).size;
  const named = (s) => spaceById.get(s)?.name;
  const one = (list, rest) => (list ?? []).length === 1 && rest.every((r) => !(r ?? []).length);
  const lone = P.size ? ps.find((x) => x.pane === [...P][0]) : ps.find((x) => park.has(x.terminal));
  const label = S.size === 1 && !T.size && !P.size && !park.size ? named([...S][0])
    : !S.size && T.size === 1 && !P.size && !park.size ? tabOf.get([...T][0])?.name
    : one(p.spaces, [p.tabs, p.panes]) && spaceById.has(p.spaces[0]) ? named(p.spaces[0])
    : one(p.tabs, [p.spaces, p.panes]) && tabOf.has(p.tabs[0]) ? tabOf.get(p.tabs[0]).name
    : !S.size && !T.size && P.size + park.size === 1 && lone ? (ag.has(lone.pane) ? "this agent" : "this CLI")
    : null;
  return {
    commands: [
      ...[...park].map((terminal) => ({ name: "terminal.park", args: { terminal } })),
      ...[...S].map((id) => ({ name: "space.close", args: { id, confirmed: true } })),
      ...[...T].map((id) => ({ name: "tab.close", args: { id, confirmed: true } })),
      ...[...P].map((pane) => ({ name: "pane.close", args: { pane } })),
      ...[...M].map((pane) => ({ name: "pane.close", args: { pane } })),
    ],
    spaces: S.size, spaceNames: [...S].map(named), terminals: ends.length - agentCount, agents: agentCount,
    working: new Set(ending.filter((x) => busy.has(x.pane)).map((x) => x.terminal)).size, parked: park.size, ends, label,
  };
}

// Runs a plan's commands in order. One that fails leaves the rest to run: no
// command of a plan closes a parked terminal's pane, tab or space.
export function apply(p) {
  for (const c of p.commands) {
    try {
      run(c.name, c.args);
    } catch {}
  }
}

// Whether a plan made again when a confirmation comes ends only what was asked
// about. Else the picks now reach a terminal nobody confirmed.
export const confirmedBy = (fresh, asked) => fresh.ends.every((a) => asked.ends.includes(a));
