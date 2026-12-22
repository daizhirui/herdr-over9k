// The agent queue (`aq`) of your projects: the right panel's "Queue" (a child of
// the panel-body stack, id "queue"; over9k-tabs and over9k-pane have its button).
// Design note: queue_panel.zh (2.1–2.4).
// The panel is only a face for `aq`: every change of state is an `aq` command
// (task approve, task reject, task ready, queue ensure), run with AQ_PROJECT set to the project; it never
// writes a task file. `aq` and `disk_watch` are found on the PATH of the user's shell,
// here and on other machines (decision 182). What it shows comes from the summary
// `aq status --json`, the unfinished rows `aq task ls --json` and `aq task-set ls --json`
// (decision 368), the agents `aq agent ls --json` and `disk_watch check --json`
// (never from text meant for people), read again whenever the notes vault's
// tasks/, results/ or review/ change (watchFolder), and every 30s (5s while a launch or a choice of the user is open).
// On demand (decision 369), only while it shows: the completed rows (`aq task ls --done --json`,
// while Done is open), the texts of the waiting messages (`aq messages inbox --json`), the answered
// questions (`aq status --answered --json`) and the row of a completed task picked in the graph
// (`aq task info <id> --json`). Folding Done or showing another project drops the rows, and an
// answer asked before that is dropped. Done says how many are completed also while folded.
// Two tabs: the project you're in (the first of its worktree, its repo's main checkout and
// the repo's other worktrees that has `.aq/00-queue.user.toml`), and All (the sidebar's pinned projects that have one,
// and the one you're in; each row names its project). In a space on another computer, the one you're
// in is the project whose set or task has its slot there, with that set opened; none: the last one
// stays, under "Session on <machine>: showing <project>". The config's values are read
// from `.aq/merged.json`, which aq writes (decision 189); while a project has
// no merged.json, the panel says its queue has not been started and runs no aq for it.
// Groups: Needs you, Blocked (with its reason), Ready, one per task set, Set review,
// In progress, Drafts, Done (folded; a complete probe reads `self-checked` there). A row: id, title, role
// and state, failures; a click opens it: the plan changes, the task's files (read in the
// note reader of note-viewer.js, queue_panel.zh 2.3.1), a label for each of its agents (the
// card reviewer of a task in a card review too, `set_review_terminal`), its FAIL-<id> tab and
// the buttons its state allows. A command that fails shows its error output under the row.
// A row, opened or not, marks a held task (`held`, why in the tooltip) and an archived one
// (`archived`, in the graph too: its rows say which are).
// Task sets (design agent_workflow.zh 2.23, decisions 221, 235): a set of `sets` of `aq status --json`
// with more than one card is a group and its cards show only there. A one-card set shows in its card's opened row. A set with `stages` (queue_panel.zh 2.3
// item 8): line 1 `<id> · kind · machine · slot folder · branch · n cards` and its state; the stages as
// a strip of steps (grey not reached, blue running, green passed, red failed with why in the tooltip,
// faint and struck through skipped; ×n when it ran more than once); what it waits for; and its cards
// without role, machine or merge test. From an aq without `stages`: its id, state, machine, slot, branch,
// a label for each agent and what it waits for.
// Workers (decision 308): no agent's facts show by themselves. A stage with a worker, or a role label
// where there is no stage for it, is a pill in two parts: its name opens the details below (terminal,
// state, round, kept, coding agent, model, effort, launch time, earlier launches), ↗ shows the agent that runs now
// (`aq agent show`, decision 410). The open details also have Park for one with a tab. What can be done comes from the
// daemon (`aq agent ls --json`); where Show cannot work the ↗ is dim and says why. A launch whose answer is not
// confirmed (`launching` of the status) shows as Launching at its stage, before there is a terminal, and never
// changes the state of the stage or of the set. Ready: drafts design marked `ready` that are in no set;
// while `auto_ready` is off its head says that they wait for it. An aq without `sets`: no such groups.
// What else aq knows (queue_panel.zh 2.3 item 7), each only when the field is there: a task's
// `merge_test` on its row, the last test of each integration branch and the slots that are not set up
// among the notices; `ready`, `held`, `commits`, `workdir`, `run_gpus` and `retry_note` in
// the opened row; `last_tick` on the header's first line and `auto_impl_since` on its auto_impl line.
// Why: an opened task shows `reason` of `aq status --json` above its buttons, in every state that
// has one. A blocked task shows it under its row, opened or not (`blocked_reason` with an aq whose
// status has no `reason`).
// The panel's top, from the top (queue_panel.zh 2.3 item 1):
// 1. "Queue", the project you're in, its id prefix (`id_prefix`, when it has one), whether its daemon
//    runs and whether it was stopped (`stopped`), its last tick (red when it failed).
// 2. The counts of the groups, ready cards apart from the other drafts, the tokens used and the lowest free space.
// 3. Its switches, in the order of the work: auto_ready, auto_impl, auto_decide, auto_merge and
//    merge_test (turning auto_impl or auto_decide on takes a second click; off takes one), each an
//    `aq queue set`. A switch says its name only: it is green when on and muted when off, and its tooltip and
//    its accessible state say which. merge_test is greyed out while the config has no test command;
//    auto_ready and merge_test are hidden with an aq that has no such field.
//    Under them, while a card waits for a task set, one line says how long the next set still waits for
//    more cards (`project.next_set`, decision 276), counting down on the panel's own redraws.
// 4. auto_impl's details, always: the max-hours box, so the limit can be set before auto_impl is on;
//    while it is on also since when and, with a limit, when it ends (`auto_impl_since` plus the limit);
//    why it stopped itself.
// 5. The auto_messages switch (`aq queue set auto_messages on|off`), beside it the ask_user switch (whether the
//    design maintenance workers may register questions, decision 362; hidden with an aq that has no such field),
//    and the inbox of design
//    (decision 213), one line, always: how many messages wait (`messages.waiting` of
//    `aq status --json`), the count of each kind (a click on a kind shows its texts under the line),
//    then Send all (`aq messages inbox --send`) and Dismiss all (`aq messages inbox --dismiss`), greyed out while none
//    wait. One click each. The open texts are in a box that scrolls by itself, each with a checkbox, and under it are
//    Select all shown, Clear, and Send selected and Dismiss selected (the same commands with `--id`, decision 366). The
//    selection is of this project alone and never grows by itself; a line says when messages left it because they were
//    sent, dismissed or delivered in another way.
//    Under it is the user's own inbox (decision 494; hidden with an aq that has none): how many automatic merges are
//    unread (`messages.unread_merges`). A click opens the list (`aq messages inbox --user --json`), with History the read
//    ones too (`--all`). Opening it marks nothing: Mark as read (`--mark-read <id>`) and Mark all as read
//    (`--mark-all-read <id>`, the newest one shown) do.
//    The confirms, the password box and a command's error output stand each under the line it belongs
//    to. Then the queue's goal: its text, its state (with why it is paused), how often design is
//    reminded and when it last was, or "not set". Its buttons, as on the web page: Set with none;
//    Edit, Resume (while paused) and Cancel goal (a second click confirms) with one. Set and Edit open
//    a form for the text and the interval in minutes (1 to 1440). They run `aq queue goal`.
// 6. What workers asked the user (decisions 301 and 302: `questions` of `aq status --json`), in one box: each question
//    with its state, role and task, message and the terminal to answer in. Address goes to that terminal and runs
//    `aq messages ask-user --address <id>`, which marks it and nothing else; only the worker resolves it. Resolved ones
//    show on a click. Then the notices, in one box, the most urgent first; more than one fold into one line that a click
//    opens (kept while the panel runs). A panel of another version than aq (decision 196: `cli` of a
//    shown project's `aq status --json` is not CLI, and the box says which side is out of date; no
//    `cli`: aq is; the buttons stay usable), a jammed queue (decision 194: `jam` is not null; for how
//    many minutes, with a line per root: the task, its state, how many tasks it holds up and how to
//    release it), slots that are not set up, machines without
//    `terminal_muxer` (decision 409: `project.config_warnings`), design notes that are not watched (decision 289:
//    `project.design_notes_warning` is not null), merge tests that run without the unittest wrapper (decision 397:
//    `project.unittest_wrapper_warning` is not null), the active design maintenance run (`design_maintenance`:
//    whether it works, waits for your answer, is stuck or recovers, its scope, next step, terminals and
//    open questions) and the last merge test of each integration branch.
// 7. The tabs, and in the graph its search.
//    Above the tabs, in every view, is the active debt scan (decisions 435 to 437: `debt_scan` of `aq status --json`):
//    its phase, time, cost, settings and worker, with Cancel (a second click confirms), and Resume when it is interrupted.
// Debt (decisions 435 to 437; hidden with an aq that has no `debt_scan`): a third view next to List and Graph, with the
// number of open items (`aq debt ls --json`). It shows the totals, the last scan, the items by source or the paid ones,
// and per opened item its scores, Score (`aq debt score`), Pay (`aq debt pay`, a second click confirms) and what each scan
// found of it (`aq debt info <id> --json`). Report and History read `aq debt scan --report <id> --json` and
// `aq debt scan --history --json`. Scan opens a form: the scope, the coding agent, the model and the effort. Next asks aq
// what a start would do (`--preview --json`), which starts nothing; Start sends that same plan (`--confirm`). A change in
// the form drops the plan, and Cancel only closes the form.
// Footer: whether `aq queue run` serves the project (Start: `aq queue ensure --start`); free space
// per machine and volume (this one's `disk_watch check --json`, each worker
// machine's through `exec(…, { on })`, machines from `hc machine ls`); open, the
// agent folders' sizes (`--usage`, runs du: read only while the footer is open);
// `disk_watch run` per machine (Start: `disk_watch ensure`); and Clean temp files
// (lists what `disk_watch clean` would delete, then a second click deletes it
// with `--yes`).
// Revert (decision 145): an opened merged task, or verified exp task, has it. It runs
// `aq task revert <id> --list --json` and shows the list of what would be taken back; Confirm then
// runs `aq task revert <id> --yes`.
// Mark ready (decision 439): an opened draft that is not ready and in no task set has it. It runs `aq task ready <id>`,
// design's command, so it needs no admin grant. aq's warnings show in the opened row.
// User-only buttons (approve, reject, merge, drop, revert, the auto_ready / auto_impl / auto_decide / auto_merge /
// merge_test / max-hours / auto_messages / ask_user switches, Send, Dismiss, Start, Show, Park, Resume, Replace, and the goal's: saving Set or Edit, Resume and
// Cancel goal, and the debt's: Next, Start, Resume, Cancel, Score and Pay) need an admin grant (decisions 66–72): with none that is still
// valid, the panel first asks for the aq password in a box in the header (shown
// as dots; closed after 60s with no input, and the command is not run). The password
// goes to `aq admin --issue-token --password-file <file>` through a 0600 file in a
// private temp folder (aq deletes it after reading); the token lands in this
// process's own token file (`--token-file`), which the panel never reads: later
// commands run with AQ_ADMIN_TOKEN_FILE=<path>. Neither is ever an argument.
// The grant lasts 30 minutes; the next click after that asks again.
// The notes folder of such a daemon, on this computer, is `aq_notes` of merged.json (decision 216;
// a full path, `~` is this computer's home), or `vault` and `notes` with a config that has no `aq_notes`.
// A daemon on another computer (decisions 180, 201): a project whose merged.json has, in
// the `machines` entry that `daemon_machine` names, a `herdr` naming a machine of
// `hc machine ls` and a `repo`, runs every `aq` there, in that repo. Its grant is that machine's: the password file (copied
// with `hc file write --on`, from stdin) and the token file are in a private temp
// folder there, deleted when the grant expires or the panel closes. The notes paths
// aq gives are that machine's; this computer's vault copy is watched and opened.
// Usage by role (decision 140): a folded block above the footer; open, it reads
// `aq report token-usage --by-role --json` for the chosen range (All time, Last 24 hours with `--since 24h`,
// Last week with `--since 7d`). "Show cost curve" adds a line chart of each role's cost and their
// total over that range (decisions 280 and 281), from the same answer. It has a row per role with
// its share of the queue's cost at list price and its cost, the share of each vendor in its tooltip
// (decision 239), and its tokens per model (input, cache write, cache read, output). With an aq that gives no `cost_percent`, the share is of the output tokens and
// no cost shows. Read only.
// Task graph (decision 155): a List | Graph switch next to the tabs. Graph runs `aq task-set graph --json`
// (with `--all` while the "All tasks" switch is on) per shown project and draws each row's
// `col`, `lanes_in` and `lanes_out` as cells of thin divs (nodes, vertical lines, elbows where a
// lane merges in or forks out). A row is a node (decision 246): a card in no set, with its id, state,
// title and links, or a task set, a box with its id, kind, state and links on the first line and one
// line for each card. The links say what each line down is (`→ ts001: depends, 2 shared files`); a
// target that is not drawn is marked `(not shown)`. States have decision 149's colours. The daemon
// makes the nodes and routes the lines; the panel only draws what it is given.
// Search (decision 217): a field above the graph. A text matches a task's id (t238, 238), its task
// set (ts144) or a part of its title, without upper and lower case. The rows that match are
// marked (a set when one of its cards matches, the card too) and the view moves to the first;
// Enter goes to the next, after the last to the first.
// No match: a line says so, and names the All tasks switch while it is off.

import { View, div, svg } from "gpui-kit";
// For the cost curve's PathBuilder: read from the namespace, a host without it still loads the panel.
import * as kit from "gpui-kit";
import { v_flex, h_flex, InputState, Input, ScrollHandle, Checkbox } from "gpui-base";
import { theme, appHome, readTextFile, writeTextFile, watchFolder, run, notify, hc, layout, checking, props } from "herdr";
// Folders in one form on Windows (paths.js; over9k's, copied).
import { exec, home, spaces, panes, terminals, focused, shared, fix } from "./paths.js";
import { NoteReader, FILE_LABELS, focusSource, openNoteState, showNote, refreshNoteTabs } from "./note-viewer.js";

const CONFIG = ".aq/00-queue.user.toml"; // a project with a queue has this; never parsed here
// `sh -c` script: the project of folder $1, a queue's if it has one ($2 is CONFIG). The first
// with $2 of: the root of $1's worktree, the main checkout, the repo's other worktrees; with
// none, the main checkout; outside a git repo, $1.
const HERE = 't=$(git -C "$1" rev-parse --show-toplevel 2>/dev/null); '
  + 'g=$(git -C "$1" rev-parse --path-format=absolute --git-common-dir 2>/dev/null); '
  + 'case "$g" in */.git) m=${g%/.git} ;; *) m=$t ;; esac; '
  + 'if [ -z "$m" ]; then echo "$1"; exit; fi; '
  + '{ printf "%s\\n" "$t" "$m"; git -C "$1" worktree list --porcelain 2>/dev/null | sed -n "s/^worktree //p"; } | '
  + '{ while IFS= read -r d; do if [ -n "$d" ] && [ -f "$d/$2" ]; then printf "%s\\n" "$d"; exit; fi; done; printf "%s\\n" "$m"; }';
const MERGED = ".aq/merged.json"; // the merged config, written by aq once the queue has started
// `sh -c` script that runs `name` through the user's shell (exec and `hc exec`
// start programs without one), so ~/.zshenv's PATH and CLAUDE_CODE_TMPDIR apply.
// The args follow as separate argv entries ("$@"), never joined into the string.
const viaShell = (name) => `exec "\${SHELL:-/bin/sh}" -c '${name} "$@"' ${name} "$@"`;
const AQ = viaShell("aq");
const DISK_WATCH = viaShell("disk_watch");
const CLI = 6; // the version of aq's commands this panel is written for (`cli` of `aq status --json`, decision 196)
const DESIGN_TERMINAL = "design-terminal";
const USAGE_TIMEOUT = 300000; // `--usage` runs du over the agent folders
const PASSWORD_TIMEOUT = 60000; // the password box closes after this long with no input (decision 70)
// The ranges of the usage by role: key, button, and the `--since` of the report (null: all time).
const ROLE_RANGES = [["all", "All time", null], ["24h", "Last 24 hours", "24h"], ["7d", "Last week", "7d"]];
// The theme colour of each role's line in the cost curve; another role takes one of EXTRA_COLORS by its name.
const ROLE_COLORS = {
  design: "ansi5", "task-set-reviewer": "ansi6", impl: "ansi4", exp: "ansi3", review: "ansi2",
  "review-verifier": "ansi13", "impl-verifier": "ansi12", "exp-verifier": "ansi7", analysis: "ansi1",
};
const EXTRA_COLORS = ["ansi9", "ansi10", "ansi11", "ansi14"];
const CHART_H = 84; // the height of the cost curve
const CARDS_SINCE = "7d"; // the days of the cards-per-day chart (decision 193)
// The parts of a day's bar, from the bottom up: aq report cards-per-day' field, the label, and the task
// state whose colour it takes.
const CARD_PARTS = [
  ["created", "Created", "draft"], ["dispatched", "Dispatched", "proposed"],
  ["merged", "Merged", "merged"], ["failed_or_dropped", "Failed or dropped", "failed"],
];
const GRANT_MS = 30 * 60000; // an admin grant lasts 30 minutes (decision 68)
const GRANT_MARGIN = 10000; // the panel stops trusting a grant this early
// This panel process's own name for `aq admin --issue-token --client`.
const CLIENT = `panel-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;

// The projects whose daemon is on another computer (load() fills this in):
// folder -> { on: the machine's name in Herdr, path: the project's folder there }.
const routes = new Map();
const machineOf = (folder) => routes.get(folder)?.on ?? ""; // "" is this computer
const aqAt = (route, folder, env, args, opts) => (route
  ? exec("env", [`AQ_PROJECT=${route.path}`, ...env, "sh", "-c", AQ, "sh", ...args], { ...opts, on: route.on, cwd: route.path })
  : exec("env", [`AQ_PROJECT=${folder}`, ...env, "sh", "-c", AQ, "sh", ...args], { cwd: folder, ...opts }));
// `aq <args>` for a project, with AQ_PROJECT naming it (exec has no env option),
// on the computer of its daemon.
const aq = (folder, args, opts = {}) => aqAt(routes.get(folder), folder, [], args, opts);
// A command only the user may run: `aq <args>` with this process's token file on
// that computer (AQ_ADMIN_TOKEN_FILE holds a path, not a secret).
const aqUser = (folder, file, args, opts = {}) => aqAt(routes.get(folder), folder, [`AQ_ADMIN_TOKEN_FILE=${file}`], args, opts);
// The `machines` entry of the daemon's computer in a merged.json (decision 201).
const daemonEntry = (config) => (typeof config?.daemon_machine === "string" ? config.machines?.[config.daemon_machine] : null);
const expandHome = (path, dir) => (path === "~" || path.startsWith("~/") ? dir + path.slice(1) : path);
// A path `aq` gave from the daemon's computer, as this computer has it: what is
// under `remote` (aq's project.notes) is under `local` (this computer's notes).
function localNotesPath(path, remote, local) {
  if (typeof path !== "string" || !remote || !local) return path;
  const from = remote.replace(/\/+$/, "");
  return path === from || path.startsWith(`${from}/`) ? local + path.slice(from.length) : path;
}
// This computer's notes folder, from a merged.json and this computer's home: `aq_notes`
// (decision 216), else `vault` and `notes`. null: the config names none.
function notesFolder(config, dir) {
  const full = (path) => fix(expandHome(String(path), dir)).replace(/\/+$/, "");
  if (config?.aq_notes) return full(config.aq_notes);
  if (!config?.vault || !config?.notes) return null;
  return `${full(config.vault)}/${String(config.notes).replace(/^\/+|\/+$/g, "")}`;
}
// `disk_watch <args>`: this computer's with AQ_PROJECT naming the project, or a
// worker machine's (on: that machine).
const diskWatch = (folder, machine, args, opts = {}) => (machine
  ? exec("sh", ["-c", DISK_WATCH, "sh", ...args], { on: machine, ...opts })
  : exec("env", [`AQ_PROJECT=${folder}`, "sh", "-c", DISK_WATCH, "sh", ...args], { cwd: folder, ...opts }));

const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };
const errText = (r, fallback) => ((r?.stderr ?? "").trim() || (r?.stdout ?? "").trim() || fallback);
// The warning lines `aq task ready` printed (`warning: <id>: ...`), one text; "" with none.
const warningText = (r) => (r?.stdout ?? "").split("\n").filter((line) => line.startsWith("warning:")).join("\n");
const DEBT_SCORES = ["impact", "risk", "effort"];
const DEBT_FILTERS = [["all", "All"], ["code", "Code"], ["design", "Design"], ["paid", "Paid"]];
const DEBT_PHASES = ["measure", "revalidate", "investigate", "verify", "prioritize"];
const DEBT_OUTCOMES = ["new", "confirmed", "resolved", "uncertain"];
const capital = (word) => word.charAt(0).toUpperCase() + word.slice(1);
const debtScope = (scope) => scope || "Entire repository";
const debtCost = (scan) => (scan.cost == null ? "no usage recorded yet"
  : `${fmtCost(scan.cost)}${scan.unpriced?.length ? ` (without ${scan.unpriced.join(", ")})` : ""}`);
// The phase, with a count only when the worker gave one.
const debtPhase = (scan) => `${capital(scan.phase)}${scan.total != null ? ` ${scan.done}/${scan.total}` : ""}`;
const debtSettings = (scan) => [scan.agent, scan.model, scan.effort].filter(Boolean).join(" · ");
const debtScores = (item) => `Impact ${item.impact} · Risk ${item.risk} · Effort ${item.effort} · Priority ${item.priority}`;
const debtCounts = (scan) => `${DEBT_OUTCOMES.map((k) => `${capital(k)} ${scan.counts[k]}`).join(" · ")} · Priority ${scan.before} → ${scan.after}`;
const debtEvidence = (e) => (e.gone ? `${e.path} is gone` : `${e.path}:${e.line}  ${e.text.trim()}`);
// The settings of `aq debt scan`: one word each, so a value cannot be read as an option.
const debtScanArgs = (wanted) => ["debt", "scan", ...["agent", "model", "effort"].filter((k) => wanted[k]).map((k) => `--${k}=${wanted[k]}`)];
const debtPathArgs = (wanted) => (wanted.path ? ["--", wanted.path] : []);
// What `aq queue running` said: true or false; undefined for an answer that says neither (a failed or timed-out check,
// an `aq` without the command).
const runningOf = (r) => {
  const said = (r?.stdout ?? "").trim();
  return r?.code === 0 && said === "running" ? true : r?.code === 1 && said === "not running" ? false : undefined;
};

// Where each state shows. A verified impl task waits for Merge only when the
// project doesn't merge on its own (auto_merge off); exp tasks end at verified,
// review and analysis tasks at reviewed (decision 222), and so does a probe (decision 442).
const GROUPS = [
  ["need", "Needs you"], ["blocked", "Blocked"], ["setreview", "Set review"], ["active", "In progress"], ["draft", "Drafts"], ["done", "Done"],
];
// A verified task whose merge conflicted waits for you even with auto_merge on,
// until a resolve card exists (resolved_by, or a task that resolves it and
// isn't over yet): then design has written it and the task stays where it was.
const isOver = (task) => task.status === "merged" || task.status === "dropped" || task.status === "reverted";
// What merge_conflict stands for, as `aq status` says it: a merge test that failed has no conflict files.
const mergeFailureText = (task) => (task.merge_failure === "tests" ? "merge test failed" : "merge conflict");
// Decision 156: the Done group lists the newest first: ids compared by their number (t9 < t10), not as text.
const idNum = (task) => Number(String(task.id ?? "").replace(/\D+/g, "")) || 0;
function groupOf(task, project, tasks = []) {
  const s = task.status;
  if (task.set_review_state) return "setreview"; // a plan-review round is running (decision 146)
  if (s === "proposed" || s === "proposed-drop" || s === "failed") return "need";
  if (s === "blocked") return "blocked"; // decision 154: its own group, each row shows blocked_reason
  if (s === "verified" && task.role !== "exp" && task.merge_conflict && !task.resolved_by
    && !tasks.some((x) => x.resolves === task.id && !isOver(x))) return "need";
  if (s === "verified") return task.role === "exp" ? "done" : project?.auto_merge && !task.merge_error ? "active" : "need";
  if (s === "reviewed" && ["review", "analysis", "probe"].includes(task.role)) return "done";
  if (s === "draft" || s === "rejected") return "draft";
  if (s === "merged" || s === "dropped" || s === "reverted") return "done";
  return "active"; // approved, running, submitted, reviewed, rework
}
// Decision 323: a draft that design marked ready reads `ready`, wherever its status is shown. The status stays `draft`.
// Decision 442: a probe at `reviewed` is complete and nobody reviewed it, so it reads `self-checked`.
const isSelfChecked = (status, role) => status === "reviewed" && role === "probe";
const statusLabel = (status, ready, role) => status === "draft" && ready === true ? "ready"
  : isSelfChecked(status, role) ? "self-checked" : status;
const readyOf = (tasks, id) => tasks?.find((x) => x.id === id)?.ready;
// Decision 235: a card design marked ready (`aq task ready`) that is in no task set yet.
const isReady = (task) => task.ready === true && !task.set_id && task.status === "draft";
// The groups the header counts: a card marked ready counts apart from the other drafts, in a task set or not.
const COUNT_GROUPS = [...GROUPS.filter(([k]) => k !== "done"), ["ready", "Ready"]];
function countGroupOf(task, project, tasks) {
  const group = groupOf(task, project, tasks);
  return group === "draft" && statusLabel(task.status, task.ready) === "ready" ? "ready" : group;
}
// The task set of the `sets` of `aq task-set ls --json` the task is a card of, or null.
const setOf = (data, task) => data?.sets?.find((s) => s.id === task.set_id && s.cards?.includes(task.id)) ?? null;
// The rows of the lists with those asked on demand; a row of the lists is the newer one.
function withRows(tasks, asked) {
  if (!asked?.length) return tasks ?? [];
  const seen = new Set((tasks ?? []).map((x) => x.id));
  return [...(tasks ?? []), ...asked.filter((x) => !seen.has(x.id) && seen.add(x.id))];
}
// Where the list's rows go, from [[folder, data]] (`aq status --json` with `tasks` and `sets`): a set with more than one card takes
// its cards, a ready card goes to
// Ready, any other to the group of its state. { groups: {key: rows}, ready: rows, sets: [{ folder, set, rows }] }
function layoutRows(shown) {
  const groups = Object.fromEntries(GROUPS.map(([k]) => [k, []]));
  const ready = [], sets = [];
  for (const [folder, data] of shown) {
    const tasks = data?.tasks ?? [];
    const row = (task) => ({ task, folder, project: data.project, tasks });
    const taken = new Set();
    for (const set of data?.sets ?? []) {
      if (!(set.cards?.length > 1)) continue;
      const cards = set.cards.map((id) => tasks.find((x) => x.id === id)).filter(Boolean);
      if (!cards.length) continue;
      for (const card of cards) taken.add(card.id);
      sets.push({ folder, set, rows: cards.map((card) => ({ ...row(card), inSet: true, staged: Boolean(set.stages) })) });
    }
    for (const task of tasks) {
      if (taken.has(task.id)) continue;
      (isReady(task) ? ready : groups[groupOf(task, data.project, tasks)]).push(row(task));
    }
  }
  return { groups, ready, sets };
}
// Worker details (decision 308). A role of a set is named by the status field of its session in `agents`: the fields
// are the keys of `SESSION_NAMES`. A stage of the strip stands for one role. A launch names the role by its launch role;
// the set's worker is launched with the set's kind as its role.
const SESSION_NAMES = { task_set_reviewer: "card reviewer", worker: "worker", reviewer: "code reviewer",
  review_verifier: "review-verifier", impl_verifier: "impl-verifier", analyst: "analyst" };
const STAGE_WORKERS = { "card review": "task_set_reviewer", impl: "worker", runs: "worker", agent: "worker",
  "code review": "reviewer", "review verify": "review_verifier", "impl verify": "impl_verifier", check: "impl_verifier" };
const LAUNCH_ROLES = { task_set_reviewer: "task-set-reviewer", reviewer: "review", review_verifier: "review-verifier",
  impl_verifier: "impl-verifier" };
// The verifier of an exp set is an `exp-verifier` (decision 519). It has the place of an impl-verifier, and a round from
// before that role was one: so the name is the role it was launched in, never one worked out from the set.
const VERIFIERS = ["impl-verifier", "exp-verifier"];
const slotRole = (role) => (VERIFIERS.includes(role) ? LAUNCH_ROLES.impl_verifier : role);
const roleLabel = (field, role) => (field === "impl_verifier" && VERIFIERS.includes(role) ? role : SESSION_NAMES[field]);
const launchOrder = (a, b) => (Date.parse(a.time) || 0) - (Date.parse(b.time) || 0) || (a.round || 0) - (b.round || 0);
// A session's agent, model and effort are those of the newest launch at its terminal, whoever launched it. The set's own
// newest launch there started the session only when the three agree: else the terminal was taken again since, and that
// launch is history. A session without the fields (an older `aq`) agrees with any.
const startedSession = (launch, session) =>
  ["coding_agent", "model", "effort"].every((k) => session[k] === undefined || (launch[k] || "") === (session[k] || ""));
// The agent of a session as the daemon describes it: its record in `aq agent ls`, which says what can be done about it,
// else the few facts in the session. null: aq has no record of it.
function agentAt(session, data) {
  const { agent_id: id, terminal, state, display, uncertain } = session;
  const found = (data?.agents ?? []).find((a) => (id === undefined ? a.terminal === terminal : a.id === id));
  return found ?? (id ? { id, state, display, uncertain } : null);
}
// What is known of a role: its session now, the launch that started that session and the other launches. null: the role
// has had no worker. `agent` is the daemon's record and `launch` a launch whose answer is not confirmed. When that launch
// is for another agent, the role is that agent's and the session is only the last one confirmed (`previous`).
// `identity` changes when another agent takes the role: it is the agent's id, else the facts of the session.
function workerOf(field, session, launches, data, launch = null) {
  let agent = session ? agentAt(session, data) : null, previous = null;
  if (launch && launch.agent_id !== agent?.id) {
    [previous, session] = [session, null];
    agent = data?.agents?.find((a) => a.id === launch.agent_id) ?? { id: launch.agent_id, state: "pending" };
  }
  const sorted = [...launches].sort(launchOrder);
  const last = session && sorted.filter((l) => l.terminal === session.terminal).pop();
  const current = last && startedSession(last, session) ? last : null;
  const earlier = sorted.filter((l) => l !== current);
  if (!session && !earlier.length && !launch) return null;
  const identity = agent ? `agent:${agent.id}` : session
    ? [session.terminal, current?.time, session.coding_agent, session.model, session.effort].join("|") : "";
  const name = roleLabel(field, launch?.role ?? (session ? session.role || current?.role : earlier[earlier.length - 1]?.role));
  return { field, name, session, current, earlier, identity, agent, launch, previous };
}
// The field of the role a launch is for, in a set or a task whose worker is launched as `own`.
const launchField = (launch, own) => (launch.role === own ? "worker"
  : Object.keys(LAUNCH_ROLES).find((k) => LAUNCH_ROLES[k] === slotRole(launch.role)) ?? "analyst");
// The launches not confirmed yet whose agent works for the set: one of an impl set is for the set, and the worker of
// another kind may be for its card.
const setLaunches = (set, data) => (data?.launching ?? []).filter((l) => l.target === set.id
  || (set.kind !== "impl" && !set.done && set.cards?.includes(l.target) && l.role !== "analysis"));
function setWorker(set, field, data) {
  const role = field === "worker" ? set.kind : LAUNCH_ROLES[field];
  // a review set's worker is launched as `review`: those launches are not a code reviewer's
  const launches = field !== "worker" && role === set.kind ? [] : (set.launches ?? []).filter((l) => slotRole(l.role) === role);
  const asked = field !== "worker" && role === set.kind ? null : setLaunches(set, data).filter((l) => slotRole(l.role) === role).pop();
  return workerOf(field, set.agents?.find((a) => a.agent === field), launches, data, asked);
}
// The roles no stage of the strip stands for: every role of a set from an aq without `stages`.
function unstagedWorkers(set, data) {
  const staged = new Set((set.stages ?? []).map((s) => STAGE_WORKERS[s.name]));
  return Object.keys(SESSION_NAMES).filter((field) => !staged.has(field)).map((field) => setWorker(set, field, data)).filter(Boolean);
}
// The roles of a card's own agents that its task set does not already give access to.
function taskWorkers(task, set, data) {
  const sessions = AGENT_FIELDS.filter((field) => task[field])
    .map((field) => ({ ...task.agents?.find((a) => a.agent === field), agent: field, terminal: task[field] }));
  if (task.set_review_terminal) sessions.unshift({ agent: "task_set_reviewer", terminal: task.set_review_terminal });
  const inSet = (a) => set?.agents?.some((b) => b.agent === a.agent && b.terminal === a.terminal);
  const taken = set ? setLaunches(set, data) : [];
  const asked = new Map((data?.launching ?? []).filter((l) => l.target === task.id && !taken.includes(l)).map((l) => [launchField(l, task.role), l]));
  const own = sessions.filter((a) => !inSet(a));
  return [...new Set([...own.map((a) => a.agent), ...asked.keys()])]
    .map((field) => workerOf(field, own.find((a) => a.agent === field), [], data, asked.get(field)));
}
// The state of a worker in words. A launch that is not confirmed is Launching, whatever was confirmed before it.
const LAUNCH_REASONS = { first: "first launch", replace: "Replace", switch: "the impl level changed", restart: "a new worker for earlier work", resume: "Resume" };
const launchLine = (l) => `Launching: ${LAUNCH_REASONS[l.reason] ?? l.reason}, since ${fmtTime(l.since)}, not confirmed yet`;
const workerState = ({ agent }) => (agent?.state === "running" && agent.display
  ? `running, ${agent.display === "tab" ? "in a tab" : "in the background"}` : agent?.state);
// What a pill adds to its label for an agent that is not simply at work.
const workerMark = (worker) => (!worker ? "" : worker.launch ? " · Launching" : !worker.session ? ""
  : worker.agent?.uncertain ? " · not confirmed" : worker.agent?.state === "paused" ? " · paused" : "");
const setStateText = (state) => (state === "launching" ? "Launching" : state);
const known = (value) => (value == null || value === "" ? "unknown" : value);
const keptWords = (kept) => (kept === true ? "yes" : kept === false ? "no" : "unknown");
const agentLines = (a) => [`Coding agent: ${known(a.coding_agent)}`, `Model: ${known(a.model)}`, `Effort: ${known(a.effort)}`];
function testProgress(progress) {
  const parts = [progress.completed != null && progress.total != null && `${progress.completed}/${progress.total} cases`,
    progress.percent != null && `${Math.round(progress.percent)}%`,
    progress.elapsed_seconds != null && `${Math.round(progress.elapsed_seconds)}s elapsed`,
    progress.remaining_seconds != null && `${Math.round(progress.remaining_seconds)}s remaining`];
  return v_flex().text_size(10.5)
    .child(div().whitespace_normal().child(parts.filter(Boolean).join(" · ")))
    .when(Boolean(progress.current), (el) => el.child(div().truncate().tooltip(progress.current).child(progress.current)));
}
const stageText = (s) => (s.round > 1 ? `${s.name} ×${s.round}` : s.name);
// Line 1 of a set with stages: [name, text], those that are there; the slot as its folder's name.
function setParts(set) {
  const slot = set.slot ? set.slot.replace(/\/+$/, "").split("/").pop() : "";
  return [["id", set.id], ["kind", set.kind], ["machine", set.machine], ["slot", slot], ["branch", set.branch],
    ["cards", `${set.cards.length} cards`]].filter(([, text]) => text);
}
// The queue's goal as the header says it, from `project.goal`: { text, state, every }; null without one.
function goalLine(goal, now = new Date()) {
  if (!goal) return null;
  return {
    text: goal.goal,
    state: goal.pause_reason ? `${goal.state} (${goal.pause_reason})` : goal.state,
    every: `every ${goal.interval_min} min · last reminded ${fmtClock(goal.last_kick, now) || "never"}`,
  };
}
// A commit as `aq status` gives it, short.
const shortId = (commit) => String(commit ?? "").slice(0, 8);
// An ISO time as this computer's MM-DD HH:MM; anything else as it is; "" for none.
function fmtTime(time) {
  if (!time) return "";
  const d = new Date(time), two = (n) => String(n).padStart(2, "0");
  if (Number.isNaN(d.getTime())) return String(time);
  return `${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
}
// Who holds a task set, when and why, as `aq status` says it.
const heldLine = (held) => [held.by && `by ${held.by}`, held.at && `at ${fmtTime(held.at)}`].filter(Boolean).join(" ")
  + (held.reason ? `: ${held.reason}` : "");
// A time of the header's lines: HH:MM today, else as fmtTime; "" for none.
function fmtClock(time, now = new Date()) {
  const text = fmtTime(time), d = new Date(time);
  return text && !Number.isNaN(d.getTime()) && d.toDateString() === now.toDateString() ? text.slice(-5) : text;
}
// The header's auto_impl line, from `project` of `aq status --json`: whether it is on, since when,
// when it ends (`auto_impl_since` plus `auto_impl_max_hours`; "" with no limit) and why it stopped.
function autoImplLine(project, now = new Date()) {
  const on = Boolean(project?.auto_impl), from = Date.parse(project?.auto_impl_since ?? ""), hours = Number(project?.auto_impl_max_hours);
  const stopped = project?.auto_impl_stopped ?? null;
  return {
    on,
    since: on ? fmtClock(project.auto_impl_since, now) : "",
    ends: on && Number.isFinite(from) && hours > 0 ? fmtClock(from + hours * 3600000, now) : "",
    stopped: stopped == null ? null : typeof stopped === "string" ? stopped : (stopped.reason ?? JSON.stringify(stopped)),
  };
}
// Seconds as "12m 34s", with the hours when there are any.
const fmtDuration = (s) => `${s >= 3600 ? `${Math.floor(s / 3600)}h ` : ""}${Math.floor(s / 60) % 60}m ${s % 60}s`;
// The header's line of the next task set (decision 276), from `project.next_set` of a status read at `readAt`:
// { text, time, tip }, or null with no card waiting, a stopped daemon or an aq that gives none.
function nextSetLine(project, readAt, now = Date.now()) {
  const next = project?.next_set;
  if (!next || project.running === false) return null;
  const tip = "The set can form sooner if a limit is reached or no unfinished draft remains.";
  if (next.state === "timed") {
    const left = Math.ceil(next.seconds - (now - readAt) / 1000);
    if (left > 0) return { text: "Next task set in", time: fmtDuration(left), tip };
  }
  if (next.state === "timed" || next.state === "due") return { text: "Next task set on next tick", tip };
  if (next.state === "paused") return { text: "Task set formation paused · auto_ready off" };
  if (next.state === "no_candidate") return { text: "Ready cards waiting · no eligible set" };
  return null;
}
// How urgent a notice is, the smallest first: another version than aq, a jammed queue, a failed
// merge test, slots that are not set up, then the other merge tests (running, waiting, passed).
const NOTICE_RANK = { cli: 0, jam: 1, "test-failed": 2, config: 3, setup: 3, design: 4, "test-running": 5, "test-waiting": 6, "test-passed": 7 };
// A merge test's state: a task's `merge_test` ("waiting", "testing", "passed" or "<branch> fails its
// tests") or the `state` of a branch's ("waiting", "running", "passed", "failed").
const testState = (s) => (s === "testing" || s === "running" ? "running" : s === "passed" ? "passed"
  : s === "failed" || /\bfails\b/.test(s) ? "failed" : "waiting");
// What an opened task shows of the facts of `aq status --json`: [label, value], those that are there.
function taskFacts(task) {
  const held = task.held ? [task.held.by && `by ${task.held.by}`, fmtTime(task.held.at), task.held.reason].filter(Boolean).join(" · ") || "yes" : null;
  return [
    ["Ready", task.ready ? "yes" : null],
    ["Held", held],
    ["Merge test", task.merge_test],
    ["Commits", task.commits?.map(shortId).join(", ")],
    ["Workdir", task.workdir],
    ["GPUs", task.run_gpus?.join(", ")],
    ["Retry note", task.retry_note],
    ["Report", isSelfChecked(task.status, task.role) ? "checked by its own worker, not verified independently" : null],
  ].filter(([, value]) => value);
}
// Decision 146: a task of a task set shows as <set_id>-<task_id>; commands still take the task id.
const shownId = (task) => (task.set_id ? `${task.set_id}-${task.id}` : task.id);
// Decision 213: the messages that wait for the user to send them to design, by kind in the order aq gives
// them: { count, sent, kinds: [[kind, how many, messages]] }. The status counts them by kind; `texts` are the
// waiting ones of `aq messages inbox --json`, null while they are not read. An aq without the summary has the
// messages themselves in its status. null: this aq's status has no `messages`.
function messagesOf(data, texts = null) {
  const waiting = data?.messages?.waiting;
  if (!waiting || typeof waiting !== "object") return null;
  const listed = Array.isArray(waiting) ? waiting : null;
  const kinds = new Map(listed ? [] : Object.entries(waiting).map(([kind, n]) => [kind, [n, texts ? [] : null]]));
  for (const m of listed ?? texts ?? []) {
    const kind = String(m?.kind ?? "?");
    if (!listed && !kinds.has(kind)) continue;
    if (!kinds.has(kind)) kinds.set(kind, [0, []]);
    const found = kinds.get(kind);
    if (listed) found[0]++;
    found[1].push(m);
  }
  const rows = [...kinds].map(([kind, [n, list]]) => [kind, n, list]);
  return { count: rows.reduce((sum, [, n]) => sum + n, 0), sent: data.messages.sent ?? 0, kinds: rows };
}
// The `aq queue goal` command that sets the goal: `text`, reminding design every `minutes`. A text that starts with "-"
// goes after "--", so that aq does not take it for an option.
function goalArgs(text, minutes) {
  return text.startsWith("-") ? ["queue", "goal", "--interval", String(minutes), "--", text]
    : ["queue", "goal", text, "--interval", String(minutes)];
}
// The aq command of "send" or "dismiss": of the messages `ids`, or of every waiting one with null.
const messageArgs = (action, ids) => ["messages", "inbox", `--${action}`, ...(ids ?? []).flatMap((id) => ["--id", String(id)])];
// The aq command that marks the merge notice `id` read, or with `all` every one up to it (decision 494).
const markReadArgs = (id, all) => ["messages", "inbox", "--user", all ? "--mark-all-read" : "--mark-read", String(id)];
// The selected messages (decision 366): ids of the queue in `folder` alone. `acted`: the ones the user's own command that runs
// is about. `gone`: how many left the selection without the user.
const noPick = (folder) => ({ folder, ids: new Set(), acted: new Set(), gone: 0 });
// The project and task set of a space on another computer (queue_panel.zh 2.2 item 4): `machine` as
// Herdr names it, `folder` there, from [[project, { data, herdr }]] (`herdr`: the config's machine
// name -> Herdr's). The slots of the live sets first, then the tasks' workdirs; the slot itself and
// any folder below it match. { project, set: its id or null }, or null.
function sessionMatch(projects, machine, folder) {
  const inside = (slot) => {
    const root = String(slot ?? "").replace(/\/+$/, "");
    return root !== "" && (folder === root || folder.startsWith(`${root}/`));
  };
  const there = (p, name) => Boolean(name) && (p.herdr?.[name] ?? name) === machine;
  for (const [project, p] of projects) {
    const set = p.data?.sets?.find((x) => there(p, x.machine) && inside(x.slot));
    if (set) return { project, set: set.id };
  }
  for (const [project, p] of projects) {
    const task = p.data?.tasks?.find((x) => there(p, x.run_machine || p.data.project?.local_machine) && inside(x.workdir));
    if (task) return { project, set: task.set_id ?? null };
  }
  return null;
}
// Why a task is in its state: `reason` of `aq status --json`; an aq whose status has none still
// gives a blocked task's `blocked_reason`. null: nothing to show.
function reasonOf(task) {
  const mergeStop = task.status === "verified" && task.role === "impl" && !task.merge_conflict && task.merge_error;
  const text = mergeStop || task.reason || (task.status === "blocked" ? task.blocked_reason : null);
  return typeof text === "string" && text.trim() ? text : null;
}
// Decision 217: the keys ("folder|id") of the graph rows the search text matches, in the order the
// graph shows them: by id (t238), number (238), task set (ts144), the row's label, or a part of the title.
// A row is a task set with its cards or a card in no set (decision 246); a set matches when a card of it does.
function searchMatches(folders, graphs, text) {
  const q = String(text ?? "").trim().toLowerCase();
  if (!q) return [];
  const low = (x) => String(x ?? "").toLowerCase();
  const hit = (g) => [low(g.id), low(g.set_id), low(g.label)].includes(q)
    || (/^\d+$/.test(q) && /^t\d+$/.test(low(g.id)) && Number(low(g.id).slice(1)) === Number(q))
    || low(g.title).includes(q);
  const found = (g) => hit(g) || (g.cards ?? []).some(hit);
  return folders.flatMap((f) => (graphs[f]?.data?.rows ?? []).filter(found).map((g) => `${f}|${g.id}`));
}
// The cards of the graph's rows: those of the sets, and the rows that are a card.
// A probe's cards get their role, which the graph's rows do not have, from the kind of the set.
const graphCards = (rows) => rows.flatMap((g) => (g.cards
  ? g.cards.map((c) => ({ ...c, ...(g.kind === "probe" && { role: "probe" }), set_id: g.id, label: c.id })) : [g]));
// What the lines down from a graph row are: "→ ts001: depends, 2 shared files", a target not drawn as "(not shown)".
function linkTexts(g) {
  const hidden = g.hidden ?? [], links = (g.links ?? []).filter((l) => l.label);
  const rest = hidden.filter((x) => !links.some((l) => l.to === x));
  const said = links.map((l) => `→ ${l.to}${hidden.includes(l.to) ? " (not shown)" : ""}: ${l.label}`);
  return rest.length ? [...said, `dep ${rest.join(", ")} (not shown)`] : said;
}
// The match after `at`, the first again after the last; null without matches.
const nextMatch = (matches, at) => (matches.length ? matches[(matches.indexOf(at) + 1) % matches.length] : null);
// Decision 167: the machine a row names, only when the project has several (`project.machines`, from
// `aq status --json`, empty with one machine). A task that has not started (draft, proposed, approved)
// shows the machine its card pins, with a 📌; any other shows where it ran (`run_machine`, empty: this
// machine, by its name in `machines`). null: nothing to show.
const NOT_STARTED = new Set(["draft", "proposed", "approved"]);
function machineLabel(task, project) {
  if (!Array.isArray(project?.machines) || project.machines.length < 2) return null;
  if (NOT_STARTED.has(task.status)) return task.machine ? `📌 ${task.machine}` : null;
  return task.run_machine || project.local_machine || null;
}
// The agent working on it now: the field its state fills last.
const AGENT_FIELDS = ["worker", "reviewer", "review_verifier", "impl_verifier", "analyst"];
function agentOf(task) {
  const by = { running: ["worker"], rework: ["worker"], submitted: ["review_verifier", "reviewer"], reviewed: ["impl_verifier"], verified: ["analyst"] }[task.status] ?? [];
  for (const k of by) if (task[k]) return { ...task.agents?.find((a) => a.agent === k), field: k, terminal: task[k] };
  return null;
}
// The card that resolves a merge conflict: resolved_by first, else a task of
// the same project whose resolves is this id (not a dropped one).
function resolverOf(task, tasks) {
  if (task.resolved_by) return tasks.find((x) => x.id === task.resolved_by) ?? { id: task.resolved_by };
  return tasks.find((x) => x.resolves === task.id && x.status !== "dropped") ?? null;
}
const FAIL = "FAIL-"; // aq names a failed worker's tab FAIL-<id>

function findNode(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return null;
}

// Sizes under 1 GiB show in MiB, larger ones in GiB.
const fmtSize = (bytes) => (bytes < 2 ** 30
  ? `${(bytes / 2 ** 20).toFixed(1)} MiB`
  : `${(bytes / 2 ** 30).toFixed(bytes >= 10 * 2 ** 30 ? 0 : 1)} GiB`);
// Token counts in k / M. A usage is { model: { input, cache_write, cache_read, output, thinking } }, or null.
const fmtTok = (n) => (n < 1000 ? String(n) : n < 1e6 ? `${(n / 1e3).toFixed(n < 1e4 ? 1 : 0)}k` : `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0)}M`);
const usageSum = (usage) => {
  const sum = { input: 0, cache_write: 0, cache_read: 0, output: 0, thinking: 0 };
  for (const m of Object.values(usage ?? {})) for (const k of Object.keys(sum)) sum[k] += Number(m?.[k]) || 0;
  return sum;
};
const usageLine = (u) => `input ${fmtTok(u.input)} · cache write ${fmtTok(u.cache_write)} · cache read ${fmtTok(u.cache_read)} · output ${fmtTok(u.output)}`;
// A role's models that used any tokens (aq lists a model with all zeros too).
const modelRows = (usage) => Object.entries(usage ?? {}).filter(([, u]) => ["input", "cache_write", "cache_read", "output"].some((k) => Number(u?.[k]) > 0));
// A cost in dollars, as the web page writes it.
const fmtCost = (n) => { const v = Number(n) || 0; return v > 0 && v < 0.005 ? "<$0.01" : `$${v.toFixed(2)}`; };
const fmtShare = (p) => `${(Number(p) || 0).toFixed(1)}%`;
// The rows of the usage by role, from `aq report token-usage --by-role --json`: `percent` is the role's
// share of the cost at list price, `cost` its cost, and `tip` has each vendor's share of it and
// the models without a price. An aq without `cost_percent` gives the share of the output tokens,
// no cost (null) and no tip.
const roleRows = (data) => (data?.roles ?? []).map((r) => {
  const priced = r.cost_percent != null;
  const vendors = (priced && r.vendors) || [], unpriced = (priced && r.unpriced) || [];
  return {
    role: r.role,
    name: `${r.role}${r.sessions > 1 ? ` ×${r.sessions}` : ""}`,
    output: `output ${fmtTok(Number(r.output) || 0)}`,
    cost: !priced ? null : unpriced.length && !vendors.length ? "no price" : fmtCost(r.cost),
    percent: fmtShare(priced ? r.cost_percent : r.output_percent),
    tip: [
      ...(vendors.length ? ["Share of each vendor in this role's cost, at list price:"] : []),
      ...vendors.map((v) => `${v.agent}: ${fmtShare(v.vendor_percent)} · ${fmtCost(v.cost)}`),
      ...unpriced.map((m) => `${m}: no price`),
    ].join("\n"),
    models: modelRows(r.usage).map(([m, u]) => {
      const tokens = usageLine(usageSum({ [m]: u })), none = unpriced.includes(m) ? " · no price" : "";
      return { model: m, line: `${m}${none} · ${tokens}`, tip: `${m}${none}: ${tokens} · thinking ${fmtTok(Number(u.thinking) || 0)}` };
    }),
  };
});
// The cost curve (decisions 280 and 281), from `cost_curve` of the same report.
const roleColor = (role) => ROLE_COLORS[role] ?? EXTRA_COLORS[[...role].reduce((a, c) => a + c.charCodeAt(0), 0) % EXTRA_COLORS.length];
// A cost with what is known of it: null has no price, `partial` says only a part has one.
const fmtAmount = (cost, partial) => (cost == null ? "no price" : `${fmtCost(cost)}${partial ? " (partly priced)" : ""}`);
const pad2 = (n) => String(n).padStart(2, "0");
const fmtAt = (iso) => { const d = new Date(iso); return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
// What the curve shows: `lines` (one a role, then the total; a value for each interval, null where
// there is no price), `tips` (the words of each interval), `legend` (the amounts of the whole
// range) and the labels. Null when the report has no curve (an older aq).
const curveView = (data) => {
  const curve = data?.cost_curve;
  if (!Array.isArray(curve?.points)) return null;
  const points = curve.points, hours = curve.interval_hours ?? 1;
  const roles = (data.roles ?? []).map((r) => r.role);
  const at = (p, role) => (p.roles?.[role] === undefined ? 0 : p.roles[role]);
  const short = (p) => new Date(p.end) - new Date(p.start) < hours * 3600000;
  const partly = (p, role) => Boolean(p.unpriced?.includes(role));
  const lines = [
    ...roles.map((role) => ({ name: role, color: roleColor(role), width: 1.25, values: points.map((p) => at(p, role)) })),
    { name: "Total", color: "foreground", width: 2.5, values: points.map((p) => p.total) },
  ];
  const tips = points.map((p) => [
    `${fmtAt(p.start)} to ${fmtAt(p.end)}${short(p) ? " (partial)" : ""}`,
    ...roles.map((role) => `${role}: ${fmtAmount(at(p, role), partly(p, role))}`),
    `Total: ${fmtAmount(p.total, Boolean(p.unpriced?.length))}`,
  ].join("\n"));
  // The amounts of the range are the report's own: they have the undated usage too. A model that
  // used no tokens costs 0 also without a price, so it does not say that the row has one.
  const spent = (use) => !use || Object.values(use).some((n) => Number(n) > 0);
  const amount = (row) => {
    const unpriced = row?.unpriced ?? [];
    const priced = Object.entries(row?.model_costs ?? {}).some(([model, cost]) => cost != null && spent(row.usage?.[model]));
    return fmtAmount(unpriced.length && !priced ? null : row?.cost, Boolean(unpriced.length));
  };
  const legend = [
    ...(data.roles ?? []).map((r) => ({ name: r.role, color: roleColor(r.role), amount: amount(r) })),
    { name: "Total", color: "foreground", amount: amount(data.total) },
  ];
  const undated = curve.undated, hasUndated = Boolean(undated) && (undated.total !== 0 || undated.unpriced?.length > 0);
  const shares = hasUndated ? roles.filter((role) => at(undated, role) !== 0).map((role) => `${role} ${fmtAmount(at(undated, role), partly(undated, role))}`) : [];
  const firstShort = points.length > 0 && short(points[0]), lastShort = points.length > 1 && short(points.at(-1));
  return {
    lines, tips, legend,
    max: Math.max(0, ...lines.flatMap((l) => l.values).filter((v) => v != null)),
    scale: `Cost per ${hours === 1 ? "hour" : hours === 24 ? "UTC day" : `${hours / 24} UTC days`}, local time`,
    from: points[0] ? fmtAt(points[0].start) : "", to: points.length ? fmtAt(points.at(-1).end) : "",
    partial: firstShort && lastShort ? "The first and last intervals are partial"
      : firstShort ? "The first interval is partial" : lastShort ? "The last interval is partial" : "",
    undated: hasUndated
      ? `Not in the curve (no recorded hour): ${fmtAmount(undated.total, Boolean(undated.unpriced?.length))}${shares.length ? ` · ${shares.join(", ")}` : ""}`
      : "",
  };
};
// The path of one line, x in percent of the chart. Null values break it, so what has no price is
// never drawn as 0; a value alone between breaks is a short flat piece. Null when there is none.
const linePath = (values, max, width) => {
  const runs = [[]];
  values.forEach((v, i) => { if (v == null) runs.push([]); else runs.at(-1).push([i, v]); });
  if (!runs.some((run) => run.length)) return null;
  const x = (slot) => `${(slot / values.length) * 100}%`;
  const y = (v) => CHART_H - 2 - (max > 0 ? (v / max) * (CHART_H - 4) : 0);
  const path = kit.PathBuilder.stroke(width);
  for (const run of runs) {
    if (run.length === 1) {
      const [[i, v]] = run;
      path.move_to(x(i + 0.2), y(v)).line_to(x(i + 0.8), y(v));
    } else run.forEach(([i, v], n) => (n ? path.line_to(x(i + 0.5), y(v)) : path.move_to(x(i + 0.5), y(v))));
  }
  return path.build();
};
const LEVEL_RANK = { ok: 0, warn: 1, critical: 2 };

export default class Queue extends View {
  init(_props, cx) {
    // The layout's `note-reader` block, or the reader's window: this copy only shows notes.
    if (props()?.view === "reader") {
      this.reader = new NoteReader();
      this.reader.init(cx);
      return;
    }
    try { this.mode = localStorage.getItem("queue.mode") === "all" ? "all" : "here"; } catch { this.mode = "here"; }
    this.here = null; // the project you're in (a main checkout or a worktree), or null
    this.hereFrom = null;
    this.hereLookup = null; // the pending local folder lookup
    this.hereVersion = 0; // changes when a different project takes the header
    this.designPress = null; // source of the current set_design_terminal click
    // The design sessions offered by that click: { folder, source, version, queue, moved }, or null.
    this.designChoice = null;
    this.session = null; // the active space on another computer: { machine, matched: a slot has its folder }
    this.openedFor = null; // "machine|project|set" of the set last opened for such a space
    this.scrollTo = null; // that set, for the next frame to scroll to: { list: key, graph: key }
    this.projects = {}; // folder -> { queue: bool, unstarted: bool (no MERGED yet), data: aq status --json, herdr, error }
    try { const view = localStorage.getItem("queue.view"); this.view = ["graph", "debt"].includes(view) ? view : "list"; } catch { this.view = "list"; }
    try { this.graphAll = localStorage.getItem("queue.graphAll") === "1"; } catch { this.graphAll = false; }
    this.graphs = {}; // folder -> { all, data: aq task-set graph --json } or { all, error }
    this.graphSeq = 0; // a newer read makes an older one's answer stale
    this.loadSeq = 0; // the number of the last status read started
    this.loadedSeq = 0; // the number of the read shown: the answer of an older one is dropped
    this.open = null; // "folder|id" of the opened row
    this.lastFocus = null; // the terminal or Chat pane last focused (focusSource)
    this.noteWindow = null; // the note reader's window, in a layout without a reader block
    this.scroll = ScrollHandle.new(); // the list's or the graph's scroll area
    this.search = InputState.new({ placeholder: "Search id or title" }); // the graph's search (decision 217)
    this.searchAt = null; // "folder|id" of the match the view is at
    this.searchScroll = null; // the match the next frame scrolls to
    this.search.on("change", (_e, cx) => { this.searchTo(this.searchFound()[0] ?? null); cx.notify(); });
    this.search.on("submit", (_e, cx) => { this.searchTo(nextMatch(this.searchFound(), this.searchAt)); cx.notify(); });
    this.graphOpen = {}; // folder -> id of the task selected in that project's graph (decision 169)
    this.doneOpen = false;
    this.done = {}; // folder -> { rows } of `aq task ls --done --json`, or { error }; only while Done is open
    this.doneSeq = 0; // folding, another project or a newer read makes an older one's answer stale
    this.info = {}; // folder -> { id: row } of `aq task info`: the completed task picked in its graph
    this.inbox = {}; // folder -> the waiting messages with their texts, while a kind of them is open
    this.inboxSeq = 0; // a newer read of them makes an older one's answer stale
    this.pickedMessages = noPick(null); // the selected ones
    this.designScroll = ScrollHandle.new(); // where the offered design sessions are scrolled to
    this.inboxScroll = ScrollHandle.new(); // where their box is scrolled to
    this.mergesOpen = false; // the user's inbox shows its merge notices (decision 494)
    this.mergesHistory = false; // with the read ones
    this.merges = {}; // folder -> { rows, error } of `aq messages inbox --user --json`; only while the inbox is open
    this.mergesSeq = 0; // folding, another project or a newer read makes an older one's answer stale
    this.mergesScroll = ScrollHandle.new(); // where their box is scrolled to
    this.answered = {}; // folder -> the answered questions of the last day, while they show
    this.errors = {}; // "folder|id" -> a failed command's error output
    this.warnings = {}; // "folder|id" -> the warnings of a Mark ready that aq accepted (decision 439)
    this.busy = new Set(); // "folder|id" while its command runs
    this.reason = InputState.new({ placeholder: "Reason (optional)" });
    this.disk = {}; // machine ("" for this one) -> disk_watch check --json, or { error }
    this.machines = []; // worker machines (hc machine ls)
    this.footerOpen = false;
    this.roleOpen = false; // the usage-by-role block is open
    this.roleRange = "all"; // its range (ROLE_RANGES)
    this.roleChart = false; // its "Show cost curve" switch
    this.roleScroll = ScrollHandle.new();
    this.roleUsage = null; // aq report token-usage --by-role --json: { folder, range, data } or { folder, range, error }
    this.roleSeq = 0; // a newer read makes an older one's answer stale
    this.cardsOpen = false; // the cards-per-day block is open
    this.cardStats = null; // aq report cards-per-day --json: { folder, days } or { folder, error }
    this.cardSeq = 0; // a newer read makes an older one's answer stale
    this.clean = {}; // machine -> { list, armed } after the first Clean click
    this.footerMsg = null;
    this.autoImplArmed = false; // the first click on auto_impl off -> on; the second switches
    this.autoDecideArmed = false; // the same for auto_decide
    this.headerMsg = null; // a header command's error output
    this.headerAt = "switch"; // the header line it is under: "switch", "hours", "messages" or "goal"
    this.noticesOpen = false; // more than one notice: unfolded
    this.answeredOpen = false; // the resolved questions show
    this.openKinds = new Set(); // `${folder}|${kind}`: the kinds of waiting message whose texts show
    this.openWorkers = new Map(); // `folder|owner|role` -> the identity of the session its open details are for
    this.openLevels = new Set(); // `folder|set` (and `folder|set|shared`): the impl level details that show (decision 433)
    this.grants = new Map(); // machine ("" for this one) -> { file, expires, folder, route }: this process's token file there (aq's grants are not per project)
    this.remoteDirs = new Map(); // private temp folders on other machines: dir -> { on, deleteAt }
    this.herdrMachines = null; // every name `hc machine ls` lists (this computer is not one), once read
    this.remoteHomes = {}; // machine -> its home folder, for a daemon's repo under ~
    this.tmp = null; // a private temp folder (mktemp -d, 0700) here, for the password file and this computer's token file
    this.ask = null; // the open password box: { folder, run, id, busy, at: the header line it is under, or null }
    this.askSeq = 0;
    this.revertPlan = null; // a Revert's list, waiting for Confirm: { key, folder, id, plan }
    this.mergeAsked = null; // a set's Merge, waiting for Confirm: "folder|id|cards"
    this.passwordMsg = null; // aq's error output, under the password box
    this.password = InputState.new({ placeholder: "aq password" });
    this.password.set_masked(true); // drawn as dots
    // The event's cx is not valid after an await: run the whole password flow in a spawned one.
    this.password.on("submit", (_e, cx) => cx.spawn(async (cx) => this.submitPassword(cx)));
    this.password.on("change", () => { if (this.ask) this.ask.typed = Date.now(); });
    this.goalForm = null; // the open form of the queue's goal: { folder }
    this.goalArmed = false; // Cancel goal asks for a second click
    this.goalText = InputState.new({ placeholder: "Goal" });
    this.goalInterval = InputState.new({ placeholder: "30" });
    this.goalText.on("submit", (_e, cx) => this.saveGoal(cx));
    this.goalInterval.on("submit", (_e, cx) => this.saveGoal(cx));
    this.maxHoursInput = InputState.new({ placeholder: "off" });
    this.maxHoursInput.on("submit", (_e, cx) => this.submitMaxHours(cx));
    this.maxHoursSynced = ""; // the project's value the input last took
    this.debts = {}; // folder -> { list: aq debt ls --json, scans: aq debt scan --history --json, error }
    this.debtSeq = 0; // a newer read makes an older one's answer stale
    this.debtFilter = "all"; // one of DEBT_FILTERS
    this.debtHistory = false; // the ended scans show in place of the items
    this.debtPick = null; // what is open in the Debt view: { folder, kind: "item" or "scan", id }
    this.debtDetail = null; // its answer: { data } or { error }
    this.debtScore = null; // the scores being edited: { folder, id, impact, risk, effort }
    this.debtArmed = null; // the Pay or Cancel that asks for a second click: "<action>|<folder>|<id>"
    // The open scan form: { folder, whole, agent, effort, plan: what aq said a start would do, wanted: for which settings }
    this.debtForm = null;
    this.debtPath = InputState.new({ placeholder: "src/app" });
    this.debtModel = InputState.new({ placeholder: "the agent's default" });
    for (const input of [this.debtPath, this.debtModel]) {
      input.on("change", (_e, cx) => { this.dropDebtPlan(); cx.notify(); });
      input.on("submit", (_e, cx) => this.previewDebtScan(cx));
    }
    this.runningBusy = false; // refreshRunning's check is in flight
    this.kick = null; // wakes the watch loop when the watched folders change
    this.findHere(cx);
    cx.timer.every(1000, (cx) => this.findHere(cx));
    cx.timer.every(5000, (cx) => cx.spawn(async (cx) => this.refreshRunning(cx)));
    cx.timer.every(5000, () => this.sweepRemoteDirs());
    cx.timer.every(60000, (cx) => cx.spawn(async (cx) => this.loadDisk(cx, false)));
    cx.spawn(async (cx) => { await this.loadMachines(); await this.loadDisk(cx, false); });
    // Refresh whenever a task, result or review file changes (and every 30s; every 5s while a launch or a choice of the
    // user is open, which another client may settle with no file changed).
    cx.spawn(async (cx) => {
      for (;;) {
        const kicked = new Promise((ok) => { this.kick = ok; });
        await this.load(cx);
        if (checking()) return;
        const dirs = this.notesDirs();
        const watches = dirs.flatMap((n) => ["tasks", "results", "review"].map((d) => watchFolder(`${n}/${d}`)));
        // A folder that isn't there yet can't be watched: the others (and the 30s) still are.
        await Promise.race([...watches.map((w) => w.catch(() => new Promise(() => {}))), kicked, cx.sleep(this.waitsForAgent() ? 5000 : 30000)]);
        for (const w of watches) w.cancel();
      }
    });
  }

  // The project you're in: the focused terminal's folder (else the shown
  // space's), as the folder HERE gives for it: the worktree of its repo that has a
  // queue, else the main checkout. A space on another computer: findThere.
  findHere(cx) {
    const f = focused(), s = spaces().find((x) => x.active);
    this.lastFocus = focusSource(f) ?? this.lastFocus;
    // Another pane was focused while the design sessions were offered, or while a click waited for the password: that
    // click no longer applies, also when its pane is focused again.
    for (const press of [this.designChoice, this.ask?.design]) {
      if (press && (f?.pane || f?.terminal) && !this.sameDesignSource(this.designSource(f), press.source)) press.moved = true;
    }
    // The keyboard in the note reader is no terminal's: keep the project of the one it came from.
    const note = openNoteState();
    if (note && !focusSource(f) && s?.tabs.some((tab) => tab.active && tab.id === note.prior?.tab)) return;
    const held = this.ask?.design?.source ?? this.designPress?.source ?? this.designChoice?.source;
    const cwd = this.designSource(f)?.cwd ||
      (!f?.pane && !f?.terminal && s?.tabs.some((tab) => tab.active && tab.id === held?.tab) ? held.cwd : f?.cwd);
    if (s?.machine) return this.findThere(s.machine, (cwd || s.folder || "").replace(/\/+$/, ""), cx);
    if (this.session) { this.session = null; this.openedFor = null; this.scrollTo = null; this.hereFrom = null; cx.notify(); }
    const from = (cwd || s?.folder || home()).replace(/\/+$/, "");
    if (from === this.hereFrom) { if (this.here) cx.notify(); return; } // redraw: the "Ns ago" grows
    this.hereFrom = from;
    const lookup = {};
    this.hereLookup = lookup;
    cx.notify();
    cx.spawn(async (cx) => {
      const r = await exec("sh", ["-c", HERE, "sh", from, CONFIG]).catch(() => null);
      if (this.hereLookup !== lookup) return;
      this.hereLookup = null;
      const here = fix((r?.stdout ?? "").trim() || from).replace(/\/+$/, "") || null;
      this.setHere(here === home() ? null : here, cx);
      cx.notify();
    });
  }

  // The project you're in changes. The last one is kept (also over a restart) for findThere.
  setHere(here, cx) {
    if (here === this.here) return;
    if (this.ask?.design) this.closePassword();
    this.designChoice = null;
    this.autoImplArmed = false;
    this.autoDecideArmed = false;
    this.goalArmed = false;
    this.goalForm = null;
    this.closeDebtForm();
    this.debtPick = this.debtDetail = this.debtScore = this.debtArmed = null;
    this.headerMsg = null;
    this.here = here;
    this.hereVersion++;
    this.pickedMessages = noPick(here);
    this.inboxScroll.scroll_to_item(0);
    this.dropMerges();
    this.dropDone();
    if (here) try { localStorage.setItem("queue.here", here); } catch {}
    this.reload();
    cx.notify();
  }

  // A space on another computer: the project whose slot there has the folder, with that set opened;
  // none: the project shown last stays. Run every second, as the sets are read after the panel
  // starts and change; a set is opened once, so what you do in the panel afterwards stays.
  findThere(machine, folder, cx) {
    this.hereFrom = null; // a local folder's lookup that still runs is dropped
    this.hereLookup = null;
    const match = sessionMatch(Object.entries(this.projects), machine, folder);
    this.session = { machine, matched: Boolean(match) };
    if (match) {
      this.setHere(match.project, cx);
      const key = `${machine}|${match.project}|${match.set}`;
      if (key !== this.openedFor) { this.openedFor = key; this.openSet(match.project, match.set); }
    } else if (!this.here) {
      let last = null;
      try { last = localStorage.getItem("queue.here"); } catch {}
      if (last) this.setHere(last, cx);
    }
    cx.notify();
  }

  // Chat leaves its backing terminal in the tab and publishes its address in shared state.
  designSource(focus) {
    if (!focus) return null;
    const { pane, tab } = focus;
    const all = panes();
    const source = pane ? all.find((p) => p.pane === pane && p.tab === tab) : null;
    if (pane && !source) return null;
    const chat = source?.mod === "over9k-chat";
    const address = chat ? shared("over9k-chat.panes")?.[pane] : focus.shown || focus.terminal;
    const cwd = chat ? all.find((p) => p.tab === tab && p.terminal === address)?.cwd : focus.cwd;
    return address && cwd ? { pane, tab, address, cwd: cwd.replace(/\/+$/, "") } : null;
  }

  designTarget(source, folder) {
    if (!source || !folder || folder !== this.here) return null;
    const space = spaces().find((s) => s.active);
    if (!space?.tabs.some((tab) => tab.active && tab.id === source.tab)) return null;
    const terminal = terminals().find((t) => t.address === source.address);
    if (terminal?.state !== "live") return null;
    const all = panes(), pane = all.find((p) => p.pane === source.pane && p.tab === source.tab);
    if (source.pane && !pane) return null;
    if (pane?.mod === "over9k-chat" && shared("over9k-chat.panes")?.[pane.pane] !== source.address) return null;
    const backing = all.find((p) => p.tab === source.tab && p.terminal === source.address);
    if (pane?.mod === "over9k-chat" && !backing) return null;
    const cwd = backing?.cwd || terminal.cwd;
    if (!cwd || cwd.replace(/\/+$/, "") !== source.cwd) return null;
    if (space.machine) {
      if (!source.address.startsWith(`${space.machine}/`) ||
          sessionMatch(Object.entries(this.projects), space.machine, source.cwd)?.project !== folder) return null;
    } else if (source.address.includes("/") || this.session || this.hereLookup || this.hereFrom !== source.cwd) return null;
    return source;
  }

  sameDesignSource(a, b) {
    return a?.pane === b.pane && a?.tab === b.tab && a?.address === b.address && a?.cwd === b.cwd;
  }

  designSupported(folder) {
    return Object.hasOwn(this.projects[folder]?.data?.project ?? {}, "design_terminal");
  }

  // The design sessions registered in the project's queue, the newest first; null with an aq that pairs none.
  designCandidates(folder) {
    const list = this.projects[folder]?.data?.project?.design_candidates;
    return Array.isArray(list) ? [...list].reverse() : null;
  }

  // A click on set_design_terminal: a sole session is paired at once, several are offered, and with none the header
  // says how to register one. An aq that pairs none gets the address alone.
  pressDesignTerminal(folder, source, cx) {
    const candidates = this.designCandidates(folder);
    this.designChoice = null;
    if (candidates && candidates.length !== 1) {
      this.headerMsg = null;
      if (candidates.length) {
        this.designChoice = { folder, source, version: this.hereVersion, queue: this.queueId(folder), moved: false };
      } else {
        this.headerMsg = "No design session is registered in this queue. Load the design role (/role design) in the pane's agent, then click set_design_terminal again.";
        this.headerAt = "messages";
      }
      return cx.notify();
    }
    const press = { folder, source, version: this.hereVersion, queue: this.queueId(folder), moved: false };
    this.registerDesignTerminal(press, candidates?.[0].code ?? null, cx);
  }

  chooseDesignSession(code, cx) {
    const choice = this.designChoice;
    if (!choice) return;
    this.designChoice = null;
    this.registerDesignTerminal(choice, code, cx);
  }

  // `aq queue design-terminal` for the click `press`, with the session `code` unless it is null. The project, its queue,
  // the pane and the session are checked again when the command is sent, also after the password.
  registerDesignTerminal(press, code, cx) {
    const { folder, source, version, queue } = press;
    const key = `${folder}|${DESIGN_TERMINAL}`;
    this.guard(folder, (cx) => {
      if (version !== this.hereVersion || this.busy.has(key)) return;
      const focus = focused();
      if (press.moved || this.queueId(folder) !== queue || !this.designSupported(folder) ||
          ((focus?.pane || focus?.terminal) && !this.sameDesignSource(this.designSource(focus), source)) ||
          !this.designTarget(source, folder) ||
          (code !== null && !this.designCandidates(folder)?.some((c) => c.code === code))) {
        this.headerMsg = "The design terminal target changed. Select its pane and try again.";
        this.headerAt = "messages";
        return cx.notify();
      }
      const session = code === null ? [] : ["--session", code];
      this.runOption(folder, ["queue", DESIGN_TERMINAL, source.address, ...session], cx, "messages", key);
    }, cx, "messages");
    if (this.ask?.folder === folder && this.ask.at === "messages") this.ask.design = press;
  }

  // A set with more than one card shows with its cards: scroll to it. A set of one card has no
  // group: its card's row opens. In the graph its first card is selected.
  openSet(folder, id) {
    const set = this.projects[folder]?.data?.sets?.find((x) => x.id === id);
    const card = set?.cards?.[0];
    if (!card) return;
    const one = set.cards.length === 1;
    if (one) { this.open = `${folder}|${card}`; this.revertPlan = null; this.mergeAsked = null; }
    this.graphOpen = { ...this.graphOpen, [folder]: card };
    this.scrollTo = { list: `${folder}|${one ? card : set.id}`, graph: `${folder}|${card}` };
  }

  reload() { this.kick?.(); }

  // Whether `aq queue run` is running, checked on its own every 5s (stopping it
  // changes no file, so the 30s load would show it stale). Writes the value the
  // footer reads and when it was checked; a failed or timed-out check changes nothing.
  async refreshRunning(cx) {
    const folder = this.here;
    if (!folder || checking() || this.runningBusy || !this.projects[folder]?.data?.project) return;
    this.runningBusy = true;
    try {
      const r = await aq(folder, ["queue", "running"], { timeout: 20000 }).catch(() => null);
      const running = runningOf(r);
      const p = this.projects[folder]; // load() may have replaced it
      if (this.here !== folder || !p?.data?.project || typeof running !== "boolean") return;
      p.data.project.running = running;
      if (!running) delete p.data.project.next_set; // a stopped daemon forms no set: the next read says it anew
      p.checkedAt = Date.now();
      cx.notify();
    } finally {
      this.runningBusy = false;
    }
  }

  // The projects read: the one you're in and the sidebar's pinned ones.
  folders() {
    const pinned = (shared("projects.pinned") ?? []).map((f) => f.replace(/\/+$/, ""));
    return [...new Set([this.here, ...pinned].filter(Boolean))];
  }
  notesDirs() {
    return [...new Set(Object.values(this.projects).map((p) => p.data?.project?.notes).filter(Boolean))];
  }

  waitsForAgent() {
    return this.shownFolders().some((f) => this.projects[f]?.data?.launching?.length || this.projects[f]?.data?.recoveries?.length);
  }

  async load(cx) {
    const seq = ++this.loadSeq, version = this.hereVersion;
    const next = {};
    const folders = this.folders();
    const read = (path) => readTextFile(path).catch(() => null);
    const found = await Promise.all(folders.map(async (folder) => (await read(`${folder}/${CONFIG}`)) != null));
    const texts = await Promise.all(folders.map((folder, i) => (found[i] ? read(`${folder}/${MERGED}`) : null)));
    const configs = texts.map((text) => (text == null ? null : parse(text)));
    if (configs.some((c) => daemonEntry(c)?.herdr)) await this.loadHerdrMachines();
    await Promise.all(folders.map(async (folder, i) => {
      // With no merged.json the daemon's computer is not known either: no aq is run.
      if (texts[i] == null) { routes.delete(folder); next[folder] = { queue: false, unstarted: found[i] }; return; }
      try { await this.setRoute(folder, configs[i]); } catch (e) { next[folder] = { queue: true, error: String(e?.message ?? e) }; return; }
      const read = async (args) => {
        const r = await aq(folder, args).catch((e) => ({ code: -1, stderr: String(e) }));
        return { data: r?.code === 0 ? parse(r.stdout) : null, failed: r };
      };
      let { data, failed } = await read(["status", "--json"]);
      // The summary has no rows (decision 368). An aq from before it lists them in its status and has no `ls`.
      if (data && !data.tasks) {
        const [tasks, sets, agents] = await Promise.all([read(["task", "ls", "--json"]), read(["task-set", "ls", "--json"]),
          read(["agent", "ls", "--json"])]);
        // Without the agents the rest still shows: only what can be done about them is missing.
        if (tasks.data && sets.data) data = { ...data, tasks: tasks.data.tasks, sets: sets.data.sets, agents: agents.data?.agents ?? [],
          agentsError: agents.data ? null : errText(agents.failed, "aq agent ls failed") };
        else { failed = tasks.data ? sets.failed : tasks.failed; data = null; }
      }
      const paths = data && routes.has(folder) ? this.localizeNotes(data, configs[i]) : null;
      const herdr = Object.fromEntries(Object.entries(configs[i]?.machines ?? {}).filter(([, m]) => m?.herdr).map(([name, m]) => [name, m.herdr]));
      // readAt: what the times left in this status count from; checkedAt moves with each check of the daemon.
      next[folder] = data ? { queue: true, data, herdr, paths, readAt: Date.now(), checkedAt: Date.now() } : { queue: true, error: errText(failed, "aq status failed") };
    }));
    if (version !== this.hereVersion || seq < this.loadedSeq) return;
    this.loadedSeq = seq; // not the last started: reads that overlap each other would then never show
    this.projects = next;
    refreshNoteTabs(next);
    this.pruneWorkers();
    this.syncMaxHours();
    cx.notify();
    if (this.roleOpen) cx.spawn(async (cx) => this.loadRoleUsage(cx));
    if (this.cardsOpen) cx.spawn(async (cx) => this.loadCardStats(cx));
    if (this.doneOpen) cx.spawn(async (cx) => this.loadDone(cx));
    if (this.openKinds.size || this.pickedMessages.ids.size) cx.spawn(async (cx) => this.loadInbox(cx));
    if (this.mergesOpen) cx.spawn(async (cx) => this.loadMerges(cx));
    if (this.answeredOpen) cx.spawn(async (cx) => this.loadAnswered(cx));
    if (this.debtFolders().length) cx.spawn(async (cx) => this.loadDebt(cx));
    if (this.view === "graph") await this.loadGraph(cx);
  }

  // --- on demand (decision 369): an answer is kept under its folder, so it cannot show under another project ---
  // `aq <args>` of a project as JSON, or { error }.
  async readJson(folder, args) {
    const r = await aq(folder, args, { timeout: 30000 }).catch((e) => ({ code: -1, stderr: String(e) }));
    const data = r?.code === 0 ? parse(r.stdout) : null;
    return data ? { data } : { error: errText(r, `aq ${args.slice(0, 2).join(" ")} failed`) };
  }
  // The rows and files of a project on another computer, with this computer's paths.
  localRows(folder, tasks) {
    const paths = this.projects[folder]?.paths;
    if (paths) this.localizeFiles(tasks, ...paths);
    return tasks;
  }
  // Whether this folder's aq gives the summary: it has no completed rows and the lists' `done` count.
  summed(folder) { return this.projects[folder]?.data?.done !== undefined; }

  dropDone() {
    this.doneSeq++;
    this.done = {};
  }
  toggleDone(cx) {
    this.doneOpen = !this.doneOpen;
    if (!this.doneOpen) this.dropDone();
    else cx.spawn(async (cx) => this.loadDone(cx));
    cx.notify();
  }
  async loadDone(cx) {
    if (!this.doneOpen || this.view !== "list" || checking()) return;
    const seq = ++this.doneSeq;
    const folders = this.shownFolders().filter((f) => this.summed(f));
    const got = await Promise.all(folders.map(async (folder) => {
      const { data, error } = await this.readJson(folder, ["task", "ls", "--done", "--json"]);
      return [folder, data ? { rows: this.localRows(folder, data.tasks ?? []) } : { error }];
    }));
    if (seq !== this.doneSeq) return;
    // a read that failed leaves the rows of before
    this.done = Object.fromEntries(got.map(([f, x]) => [f, x.error && this.done[f]?.rows ? this.done[f] : x]));
    this.pruneWorkers();
    cx.notify();
  }
  async loadInbox(cx) {
    const folder = this.here, data = this.projects[folder]?.data;
    if (checking() || !data || Array.isArray(data.messages?.waiting)) return;
    const isPicking = this.pickedMessages.folder === folder && this.pickedMessages.ids.size > 0;
    if (!isPicking && ![...this.openKinds].some((key) => key.startsWith(`${folder}|`))) return;
    const seq = ++this.inboxSeq;
    const got = await this.readJson(folder, ["messages", "inbox", "--json"]);
    if (!got.data || seq !== this.inboxSeq) return;
    this.inbox[folder] = got.data.filter((m) => m.waiting);
    this.dropGoneMessages(folder);
    cx.notify();
  }
  // Takes the messages that wait no more out of the selection. It never adds one.
  dropGoneMessages(folder) {
    const picked = this.pickedMessages;
    if (picked.folder !== folder) return;
    const waiting = new Set(this.inbox[folder].map((m) => m.id));
    for (const id of [...picked.ids]) {
      if (waiting.has(id)) continue;
      picked.ids.delete(id);
      if (!picked.acted.has(id)) picked.gone++;
    }
  }
  // The user selects the messages `ids`, or with `on` false takes them out.
  pickMessages(ids, on, cx) {
    this.pickedMessages.gone = 0;
    for (const id of ids) this.pickedMessages.ids[on ? "add" : "delete"](id);
    cx.notify();
  }
  // Send or Dismiss, of the messages `ids` or of all with null. One at a time in a project: its buttons are off until the
  // messages are read again.
  actOnMessages(folder, action, ids, cx) {
    const key = `${folder}|messages`;
    if (this.busy.has(key) || ids?.length === 0) return;
    this.guard(folder, (cx) => {
      if (this.busy.has(key)) return;
      const picked = this.pickedMessages;
      picked.gone = 0;
      picked.acted = new Set(ids ?? picked.ids);
      this.headerMsg = null;
      this.busy.add(key);
      cx.spawn(async (cx) => {
        try {
          const args = messageArgs(action, ids);
          const r = await aqUser(folder, this.grantOf(folder).file, args, { timeout: 60000 }).catch((e) => ({ code: -1, stderr: String(e) }));
          if (r?.code !== 0) {
            picked.acted = new Set();
            if (this.here === folder) { this.headerMsg = errText(r, `aq messages inbox --${action} failed`); this.headerAt = "messages"; }
          }
          await this.load(cx);
          await this.loadInbox(cx);
        } finally {
          this.busy.delete(key);
          cx.notify();
        }
      });
      cx.notify();
    }, cx, "messages");
  }
  // --- the user's inbox (decision 494) ---
  dropMerges() {
    this.mergesSeq++;
    this.merges = {};
    this.mergesScroll.scroll_to_item(0);
  }
  // The inbox is opened or folded, or its history is shown or not: what was read before that is of another list.
  showMerges(open, history, cx) {
    this.mergesOpen = open;
    this.mergesHistory = history;
    this.dropMerges();
    cx.spawn(async (cx) => this.loadMerges(cx));
    cx.notify();
  }
  async loadMerges(cx) {
    const folder = this.here;
    if (!this.mergesOpen || checking() || this.projects[folder]?.data?.messages?.unread_merges === undefined) return;
    const seq = ++this.mergesSeq;
    const { data, error } = await this.readJson(folder, ["messages", "inbox", "--user", ...(this.mergesHistory ? ["--all"] : []), "--json"]);
    if (seq !== this.mergesSeq) return;
    this.merges[folder] = data ? { rows: data } : { rows: this.merges[folder]?.rows, error }; // a read that failed leaves the rows of before
    cx.notify();
  }
  // Marks the notice `id` read, or with `all` every one up to it. One at a time in a project: its buttons are off until the
  // notices are read again.
  markMergesRead(folder, id, all, cx) {
    const key = `${folder}|merges`;
    this.guard(folder, (cx) => {
      if (this.busy.has(key)) return;
      this.headerMsg = null;
      this.busy.add(key);
      cx.spawn(async (cx) => {
        try {
          const r = await aqUser(folder, this.grantOf(folder).file, markReadArgs(id, all), { timeout: 60000 }).catch((e) => ({ code: -1, stderr: String(e) }));
          if (r?.code !== 0 && this.here === folder) { this.headerMsg = errText(r, "aq messages inbox --user failed"); this.headerAt = "messages"; }
          await this.load(cx);
          await this.loadMerges(cx);
        } finally {
          this.busy.delete(key);
          cx.notify();
        }
      });
      cx.notify();
    }, cx, "messages");
  }
  async loadAnswered(cx) {
    if (!this.answeredOpen || checking()) return;
    const folders = this.shownFolders().filter((f) => this.projects[f]?.data?.questions?.answered > 0);
    await Promise.all(folders.map(async (folder) => {
      const got = await this.readJson(folder, ["status", "--answered", "--json"]);
      if (got.data) this.answered[folder] = (got.data.questions?.items ?? []).filter((q) => q.recent);
    }));
    cx.notify();
  }
  // The row of the task picked in a graph, when it is a completed one no list has: it has the notes and the workers.
  async loadInfo(folder, cx) {
    const id = this.graphOpen[folder];
    if (this.view !== "graph" || id == null || checking() || !this.summed(folder)) return;
    if (this.projects[folder].data.tasks.some((x) => x.id === id)) return;
    const card = graphCards(this.graphs[folder]?.data?.rows ?? []).find((x) => x.id === id);
    if (!card || card.cards || card.archived) return;
    const got = await this.readJson(folder, ["task", "info", id, "--json"]);
    if (!got.data?.task || this.graphOpen[folder] !== id) return;
    this.info[folder] = { [id]: this.localRows(folder, [got.data.task])[0] };
    this.pruneWorkers();
    cx.notify();
  }
  // Every row the panel has of a project: the unfinished ones, then those asked on demand.
  rowsOf(folder) {
    const asked = [...(this.done?.[folder]?.rows ?? []), ...Object.values(this.info?.[folder] ?? {})];
    return withRows(this.projects[folder]?.data?.tasks, asked);
  }

  // Decisions 180, 201: where this project's `aq` runs. A `herdr` that
  // `hc machine ls` does not list is this computer (or unknown): aq runs here.
  async loadHerdrMachines() {
    const r = await hc(["machine", "ls", "--json"]).catch(() => null);
    const list = r?.code === 0 ? parse(r.stdout)?.machines : null;
    if (Array.isArray(list)) this.herdrMachines = new Set(list.map((m) => m.name).filter(Boolean)); // else: the last list read
  }
  async setRoute(folder, config) {
    const entry = daemonEntry(config), on = entry?.herdr, path = entry?.repo;
    if (typeof on !== "string" || typeof path !== "string" || !on || !path || !this.herdrMachines?.has(on)) { routes.delete(folder); return; }
    if (!path.startsWith("~")) { routes.set(folder, { on, path }); return; }
    // No shell opens up the ~ there: ask that machine for its home.
    if (!this.remoteHomes[on]) {
      routes.set(folder, { on, path }); // still that machine's project if it can't be reached now
      const r = await exec("printenv", ["HOME"], { on });
      const dir = (r?.stdout ?? "").trim();
      if (r?.code !== 0 || !dir) throw new Error(errText(r, `no home folder from ${on}`));
      this.remoteHomes[on] = dir;
    }
    routes.set(folder, { on, path: expandHome(path, this.remoteHomes[on]) });
  }
  // aq's notes folder and task files are paths on the daemon's computer. From here
  // on they are this computer's, for watchFolder (notesDirs) and the Obsidian links.
  // Returns [theirs, ours], with which the rows read later are localized; null when there is nothing to do.
  localizeNotes(data, config) {
    const remote = data.project?.notes;
    const local = notesFolder(config, home());
    if (!remote || !local) return null;
    data.project.notes = localNotesPath(remote, remote, local);
    this.localizeFiles(data.tasks ?? [], remote, local);
    return [remote, local];
  }
  localizeFiles(tasks, remote, local) {
    for (const task of tasks) {
      if (task.files) task.files = Object.fromEntries(Object.entries(task.files).map(([k, path]) => [k, localNotesPath(path, remote, local)]));
    }
  }

  // Open details are dropped as soon as a read says their session is gone or replaced, drawn or not (decision 308): a
  // later session that looks the same then stays closed. A read that failed says nothing.
  pruneWorkers() {
    for (const [folder, { data }] of Object.entries(this.projects)) {
      if (!data) continue;
      const now = new Map();
      const add = (owner, workers) => workers.filter(Boolean).forEach((w) => now.set(`${folder}|${owner}|${w.field}`, w.identity));
      for (const set of data.sets ?? []) add(set.id, Object.keys(SESSION_NAMES).map((field) => setWorker(set, field, data)));
      for (const task of this.rowsOf(folder)) add(task.id, taskWorkers(task, setOf(data, task), data));
      for (const [slot, identity] of this.openWorkers) {
        if (slot.startsWith(`${folder}|`) && now.get(slot) !== identity) this.openWorkers.delete(slot);
      }
    }
  }

  // The projects the panel shows: the one you're in, or (All) every one with a queue.
  shownFolders() {
    if (this.mode === "here" && this.here) return [this.here];
    return Object.keys(this.projects).filter((f) => this.projects[f].queue);
  }

  // The task graph of each shown project: `aq task-set graph --json` (--all with the switch on).
  // Run on every load while Graph is shown, and on the switches.
  async loadGraph(cx) {
    if (checking()) return;
    const seq = ++this.graphSeq, all = this.graphAll;
    const folders = this.shownFolders().filter((f) => this.projects[f]?.queue);
    const got = await Promise.all(folders.map(async (folder) => {
      const r = await aq(folder, ["task-set", "graph", "--json", ...(all ? ["--all"] : [])], { timeout: 30000 }).catch((e) => ({ code: -1, stderr: String(e) }));
      const data = r?.code === 0 ? parse(r.stdout) : null;
      return [folder, Array.isArray(data?.rows) ? { all, data } : { all, error: errText(r, "aq task-set graph failed") }];
    }));
    if (seq !== this.graphSeq) return;
    this.graphs = Object.fromEntries(got);
    cx.notify();
    for (const folder of folders) await this.loadInfo(folder, cx);
  }

  // The search's matches in the graphs as last read: a refresh keeps the text and reads them again.
  searchFound() { return searchMatches(this.shownFolders(), this.graphs, this.search.value()); }
  searchTo(key) {
    this.searchAt = key;
    this.searchScroll = key;
  }

  setView(view, cx) {
    this.view = view;
    try { localStorage.setItem("queue.view", view); } catch {}
    if (view === "debt") { this.dropDone(); cx.spawn(async (cx) => this.loadDebt(cx)); }
    else if (view === "graph") { this.dropDone(); cx.spawn(async (cx) => this.loadGraph(cx)); }
    else if (this.doneOpen) cx.spawn(async (cx) => this.loadDone(cx));
  }
  setGraphAll(on, cx) {
    this.graphAll = on;
    try { localStorage.setItem("queue.graphAll", on ? "1" : "0"); } catch {}
    this.graphs = {};
    cx.spawn(async (cx) => this.loadGraph(cx));
  }

  // --- the tech debt and its scans (decisions 435 to 437) ---
  // The shown projects whose aq has debt scans.
  debtFolders() {
    return this.shownFolders().filter((f) => this.projects[f]?.data && this.projects[f].data.debt_scan !== undefined);
  }
  // The items of each shown project, for the number on the tab. The scans and what is open are read in the Debt view only.
  async loadDebt(cx) {
    if (checking()) return;
    const seq = ++this.debtSeq, inView = this.view === "debt";
    const got = await Promise.all(this.debtFolders().map(async (folder) => {
      const [list, scans] = await Promise.all([this.readJson(folder, ["debt", "ls", "--json"]),
        inView ? this.readJson(folder, ["debt", "scan", "--history", "--json"]) : {}]);
      const before = this.debts[folder]; // a failed read keeps what shows, with its error
      return [folder, { list: list.data ?? before?.list, scans: scans.data ?? before?.scans ?? null, error: list.error ?? scans.error ?? null }];
    }));
    if (seq !== this.debtSeq) return;
    this.debts = Object.fromEntries(got);
    cx.notify();
    if (inView) await this.loadDebtDetail(cx);
  }
  async loadDebtDetail(cx) {
    const pick = this.debtPick;
    if (!pick) return;
    const isScan = pick.kind === "scan";
    const { data, error } = await this.readJson(pick.folder,
      isScan ? ["debt", "scan", "--report", pick.id, "--json"] : ["debt", "info", pick.id, "--json"]);
    if (pick !== this.debtPick) return;
    this.debtDetail = { error, data: isScan ? data?.scan : data };
    cx.notify();
  }
  isDebtPick(folder, kind, id) {
    return this.debtPick?.folder === folder && this.debtPick.kind === kind && this.debtPick.id === id;
  }
  // Opens an item or the report of a scan. The open one is closed.
  pickDebt(folder, kind, id, cx) {
    this.debtPick = this.isDebtPick(folder, kind, id) ? null : { folder, kind, id };
    this.debtDetail = this.debtScore = this.debtArmed = null;
    if (this.debtPick) cx.spawn(async (cx) => this.loadDebtDetail(cx));
    cx.notify();
  }
  // One user-only command of the debt. `wanted` says, after the password too, whether it is still wanted; `done` gets the
  // answer. An error shows in the project's Debt view. A click while the same command runs sends nothing.
  runDebt(folder, name, args, cx, { wanted = () => true, done = () => {} } = {}) {
    const key = `${folder}|debt-${name}`, errorKey = `${folder}|debt`;
    if (this.busy.has(key)) return;
    this.guard(folder, (cx) => {
      if (this.busy.has(key) || !wanted()) return;
      this.busy.add(key);
      delete this.errors[errorKey];
      const tokenFile = this.grantOf(folder).file;
      cx.spawn(async (cx) => {
        const r = await aqUser(folder, tokenFile, args, { timeout: 120000 }).catch((e) => ({ code: -1, stderr: String(e) }));
        this.busy.delete(key);
        if (r?.code === 0) done(r);
        else {
          this.errors[errorKey] = errText(r, `aq debt ${args[1]} failed`);
          // aq no longer takes the grant: the next click asks for the password again
          if (/needs an admin grant/.test(r?.stderr ?? "")) this.grants.delete(machineOf(folder));
        }
        cx.notify();
        await this.load(cx);
      });
      cx.notify();
    }, cx, "debt");
  }
  // The first click only asks.
  confirmDebt(key, send, cx) {
    if (this.debtArmed !== key) { this.debtArmed = key; return cx.notify(); }
    this.debtArmed = null;
    send();
  }
  payDebt(folder, id, cx) {
    this.confirmDebt(`pay|${folder}|${id}`, () => this.runDebt(folder, "pay", ["debt", "pay", id], cx), cx);
  }
  saveDebtScore(item, cx) {
    const draft = this.debtScore, wanted = () => this.debtScore === draft;
    this.runDebt(draft.folder, "score", ["debt", "score", item.category, item.place, ...DEBT_SCORES.map((k) => String(draft[k]))], cx,
      { wanted, done: () => { if (wanted()) this.debtScore = null; } });
  }
  // Resume and Cancel name the scan they were clicked for: aq refuses them when another one is active by then.
  resumeDebtScan(folder, id, cx) { this.runDebt(folder, "resume", ["debt", "scan", "--resume", id], cx); }
  cancelDebtScan(folder, id, cx) {
    this.confirmDebt(`cancel|${folder}|${id}`, () => this.runDebt(folder, "cancel", ["debt", "scan", "--cancel", id], cx), cx);
  }
  // Shows the debt worker: through aq when it offers that for the agent (decision 410), else its pane here.
  showDebtWorker(folder, terminal, cx) {
    const agent = this.projects[folder]?.data?.agents?.find((a) => a.terminal === terminal && a.state === "running");
    if (agent?.terminal_actions?.some((c) => c.choice === "show" && c.available)) this.chooseAgent(folder, "show", agent.id, cx);
    else this.goTerminal(terminal);
  }

  // The scan form starts with the agent a scan would take, and with its model and effort. `path` "" is the repository.
  openDebtForm(folder, path, cx) {
    const agents = this.debts[folder]?.scans?.agents ?? [];
    this.debtForm = { folder, whole: !path, plan: null, wanted: null };
    this.debtPath.set_value(path);
    this.setDebtAgent(agents.find((a) => a.chosen) ?? agents[0], cx);
  }
  // Another agent brings its own model and effort.
  setDebtAgent(agent, cx) {
    this.debtModel.set_value(agent?.model ?? "");
    this.setDebtForm({ agent: agent?.agent ?? "", effort: agent?.effort ?? "" }, cx);
  }
  setDebtForm(fields, cx) {
    Object.assign(this.debtForm, fields);
    this.dropDebtPlan();
    cx.notify();
  }
  dropDebtPlan() { if (this.debtForm) this.debtForm.plan = this.debtForm.wanted = null; }
  // Closes the form, and the password box when it is open for the debt: nothing of a closed form is sent.
  closeDebtForm() {
    if (this.debtForm && this.ask?.at === "debt") this.closePassword();
    this.debtForm = null;
  }
  debtWanted() {
    const { whole, agent, effort } = this.debtForm;
    return { path: whole ? "" : this.debtPath.value().trim(), agent, effort, model: this.debtModel.value().trim() };
  }
  // Next: what a start would do. It starts nothing. The answer counts only for the settings it was asked for.
  previewDebtScan(cx) {
    const form = this.debtForm;
    if (!form) return;
    const asked = this.debtWanted(), errorKey = `${form.folder}|debt`;
    if (!form.whole && !asked.path) {
      this.errors[errorKey] = "Name the directory to scan, from the top of the repository.";
      return cx.notify();
    }
    const wanted = () => this.debtForm === form && JSON.stringify(this.debtWanted()) === JSON.stringify(asked);
    const done = (r) => {
      const plan = parse(r.stdout)?.confirm;
      if (!plan) this.errors[errorKey] = "aq gave no plan for the scan";
      else if (wanted()) Object.assign(form, { plan, wanted: asked });
    };
    this.runDebt(form.folder, "scan", [...debtScanArgs(asked), "--preview", "--json", ...debtPathArgs(asked)], cx, { wanted, done });
  }
  // Start: exactly the plan that shows.
  startDebtScan(cx) {
    const form = this.debtForm, plan = form?.plan;
    if (!plan) return;
    const args = [...debtScanArgs(form.wanted), `--confirm=${JSON.stringify(plan)}`, "--json", ...debtPathArgs(form.wanted)];
    this.runDebt(form.folder, "scan", args, cx,
      { wanted: () => this.debtForm === form && form.plan === plan, done: () => { if (this.debtForm === form) this.debtForm = null; } });
  }

  // The max-hours box shows the project's value; it takes a new one only when
  // the project's changed, so a half-typed number stays.
  syncMaxHours() {
    const v = this.projects[this.here]?.data?.project?.auto_impl_max_hours;
    const text = v == null ? "" : String(v);
    if (text === this.maxHoursSynced) return;
    this.maxHoursSynced = text;
    this.maxHoursInput.set_value(text);
  }

  async loadMachines() {
    const r = await hc(["machine", "ls", "--json"]).catch(() => null);
    const list = r?.code === 0 ? parse(r.stdout)?.machines ?? [] : [];
    this.machines = list.filter((m) => m.name && !m.temporary && m.state === "connected").map((m) => m.name);
  }

  // Free space here and on each worker machine; with usage, the agent folders' sizes too.
  async loadDisk(cx, usage) {
    const folder = this.queueFolder();
    if (!folder || checking()) return;
    const args = ["check", "--json", ...(usage ? ["--usage"] : [])];
    const timeout = usage ? USAGE_TIMEOUT : 30000;
    await Promise.all(["", ...this.machines].map(async (m) => {
      // check exits 1 (warn) or 2 (critical) with its JSON all the same.
      const r = await diskWatch(folder, m || null, args, { timeout }).catch((e) => ({ code: -1, stderr: String(e) }));
      const data = parse(r?.stdout ?? "");
      const keepUsage = !usage ? this.disk[m]?.usage : undefined;
      this.disk[m] = data ? { ...data, ...(keepUsage ? { usage: keepUsage } : {}) } : { error: errText(r, "disk_watch check failed") };
    }));
    cx.notify();
  }

  // The usage by role of the project (aq report token-usage --by-role --json, with the `--since` of the
  // range). Run on open, on a change of range, and with each load while open.
  async loadRoleUsage(cx) {
    const folder = this.queueFolder();
    if (!folder || checking()) return;
    const range = this.roleRange;
    const since = ROLE_RANGES.find(([key]) => key === range)[2];
    const seq = ++this.roleSeq;
    const r = await aq(folder, ["report", "token-usage", "--by-role", "--json", ...(since ? ["--since", since] : [])], { timeout: 60000 }).catch((e) => ({ code: -1, stderr: String(e) }));
    if (seq !== this.roleSeq || folder !== this.queueFolder()) return;
    const data = r?.code === 0 ? parse(r.stdout) : null;
    this.roleUsage = data ? { folder, range, data } : { folder, range, error: errText(r, "aq report token-usage failed") };
    cx.notify();
  }

  setRoleRange(range, cx) {
    if (range === this.roleRange) return;
    this.roleRange = range;
    this.roleUsage = null;
    this.roleScroll.scroll_to_item(0);
    cx.spawn(async (cx) => this.loadRoleUsage(cx));
  }

  // The project's cards per day over the last 7 days (aq report cards-per-day --json --since 7d).
  // Run on open, and with each load while open.
  async loadCardStats(cx) {
    const folder = this.queueFolder();
    if (!folder || checking()) return;
    const seq = ++this.cardSeq;
    const r = await aq(folder, ["report", "cards-per-day", "--json", "--since", CARDS_SINCE], { timeout: 60000 }).catch((e) => ({ code: -1, stderr: String(e) }));
    if (seq !== this.cardSeq) return;
    const days = r?.code === 0 ? parse(r.stdout)?.days : null;
    this.cardStats = Array.isArray(days) ? { folder, days } : { folder, error: errText(r, "aq report cards-per-day failed") };
    cx.notify();
  }

  // The project disk_watch, the cards per day and the usage by role are read for: the one you're in, else any with a queue.
  queueFolder() {
    if (this.here && this.projects[this.here]?.queue) return this.here;
    return Object.keys(this.projects).find((f) => this.projects[f].queue) ?? null;
  }

  setMode(mode) {
    this.mode = mode;
    try { localStorage.setItem("queue.mode", mode); } catch {}
    this.dropDone();
    // the load reads the graph, or the completed rows, of the projects now shown
    if (this.view !== "list" || this.doneOpen) this.reload();
  }

  // The admin grant: a user-only button runs at once while this process holds a
  // grant for the project that has not expired, else the password box opens first
  // and the button's action runs after the password is accepted.
  grantOf(folder) {
    const g = this.grants.get(machineOf(folder));
    return g && Date.now() < g.expires ? g : null;
  }
  guard(folder, run, cx, at = null) {
    if (this.grantOf(folder)) return run(cx);
    this.closePassword();
    const id = ++this.askSeq;
    this.ask = { folder, run, id, at, busy: false, typed: Date.now() };
    this.passwordMsg = null;
    this.password.set_value("");
    this.password.focus();
    cx.timer.after(50, () => { if (this.ask?.id === id) this.password.focus(); }); // the box is drawn after this frame
    // No input for a minute: close the box, clear what was typed, run nothing.
    // Typing moves the deadline (`typed`).
    const check = (cx) => {
      if (this.ask?.id !== id || this.ask.busy) return;
      const left = this.ask.typed + PASSWORD_TIMEOUT - Date.now();
      if (left > 0) { cx.timer.after(left, check); return; }
      this.closePassword();
      cx.notify();
    };
    cx.timer.after(PASSWORD_TIMEOUT, check);
    cx.notify();
  }
  closePassword() {
    this.ask = null;
    this.passwordMsg = null;
    this.password.set_value("");
  }
  // A private folder (0700) for the password file and the token files.
  async tmpDir() {
    if (this.tmp) return this.tmp;
    const r = await exec("mktemp", ["-d"]);
    const dir = (r?.stdout ?? "").trim();
    if (r?.code !== 0 || !dir) throw new Error(errText(r, "mktemp failed"));
    return (this.tmp = dir);
  }
  // Enter in the password box: the password goes to aq through a file, never an
  // argument; aq reads and deletes it, and writes this process's token file.
  async submitPassword(cx) {
    const ask = this.ask;
    if (!ask || ask.busy) return;
    const text = this.password.value();
    if (text === "") return;
    ask.busy = true;
    this.passwordMsg = null;
    this.password.set_value("");
    cx.notify();
    const { folder } = ask;
    const route = routes.get(folder) ?? null, machine = route?.on ?? "";
    let pwFile = null, remoteDir = null, err = null;
    try {
      const dir = await this.tmpDir();
      pwFile = `${dir}/pw-${ask.id}`;
      let aqPwFile = pwFile, tokenFile;
      if (route) {
        remoteDir = await this.remoteTmpDir(route.on);
        aqPwFile = `${remoteDir}/pw`;
        tokenFile = `${remoteDir}/token`;
      } else {
        tokenFile = this.grants.get("")?.file ?? `${dir}/token`;
      }
      await writeTextFile(pwFile, `${text}\n`, null);
      if (route) await this.sendPassword(route.on, pwFile, aqPwFile);
      const r = await aqAt(route, folder, [], ["admin", "--issue-token", "--to", "panel", "--client", CLIENT, "--token-file", tokenFile, "--password-file", aqPwFile], { timeout: 30000 })
        .catch((e) => ({ code: -1, stderr: String(e) }));
      if (r?.code === 0) {
        const expires = Date.now() + GRANT_MS - GRANT_MARGIN;
        this.grants.set(machine, { file: tokenFile, expires, folder, route });
        // The folder there goes once the token in it has expired.
        const made = this.remoteDirs.get(remoteDir);
        if (made) made.deleteAt = expires + GRANT_MARGIN;
      } else err = errText(r, "aq admin failed");
    } catch (e) {
      err = String(e?.message ?? e);
    }
    // aq deletes the password file it reads; these are for a failed run, and the copy here.
    if (pwFile) exec("rm", ["-f", pwFile]).catch(() => null);
    if (remoteDir) {
      if (err) this.removeRemoteDir(remoteDir);
      else exec("rm", ["-f", `${remoteDir}/pw`], { on: route.on }).catch(() => null);
    }
    if (this.ask?.id !== ask.id) return; // closed meanwhile
    if (err) {
      ask.busy = false; // the box stays, with aq's error under it
      this.passwordMsg = err;
      this.password.focus();
      return cx.notify();
    }
    this.closePassword();
    ask.run(cx);
    cx.notify();
  }
  // A private folder (0700) on the daemon's computer, for one grant's password and token files.
  async remoteTmpDir(on) {
    const r = await exec("mktemp", ["-d"], { on });
    const dir = (r?.stdout ?? "").trim();
    if (r?.code !== 0 || !dir.startsWith("/") || dir.includes("\n")) throw new Error(errText(r, `mktemp on ${on} failed`));
    this.remoteDirs.set(dir, { on, deleteAt: Infinity });
    return dir;
  }
  // Copies the password file to the daemon's computer: made 0600 there first, then
  // filled by `hc file write --on`, which reads it from stdin. Only paths are arguments.
  async sendPassword(on, from, to) {
    let r = await exec("sh", ["-c", 'umask 077 && : > "$1" && chmod 600 "$1"', "sh", to], { on });
    if (r?.code !== 0) throw new Error(errText(r, `chmod on ${on} failed`));
    r = await exec("sh", ["-c", 'hc file write --on "$1" "$2" < "$3"', "sh", on, to, from]);
    if (r?.code !== 0) throw new Error(errText(r, `hc file write --on ${on} failed`));
  }
  // Deletes a temp folder this process made on another machine. If that machine
  // can't be reached, it stays listed and the next sweep tries again.
  async removeRemoteDir(dir) {
    const made = this.remoteDirs.get(dir);
    if (!made || made.removing) return;
    made.removing = true;
    const r = await exec("rm", ["-rf", "--", dir], { on: made.on, timeout: 5000 }).catch(() => null);
    if (r?.code === 0) this.remoteDirs.delete(dir);
    else { made.removing = false; made.deleteAt = Date.now() + 60000; }
  }
  sweepRemoteDirs() {
    for (const [dir, made] of this.remoteDirs) if (Date.now() >= made.deleteAt) this.removeRemoteDir(dir);
  }
  // The panel closing: end each grant where it was issued (aq deletes the token
  // file) and delete the temp folders on other machines; an expired grant is
  // cleaned by aq itself.
  async close() {
    if (this.reader) return this.reader.release();
    const grants = [...this.grants.values()];
    this.grants.clear();
    await Promise.all(grants.map((g) => aqAt(g.route, g.folder, [], ["admin", "--end-token", "--token-file", g.file], { timeout: 5000 }).catch(() => null)));
    await Promise.all([...this.remoteDirs.keys()].map((dir) => this.removeRemoteDir(dir)));
  }

  // A button's command: busy while it runs; its error output under the row.
  act(folder, id, args, cx) {
    this.guard(folder, (cx) => this.runAct(folder, id, args, cx), cx);
  }
  runAct(folder, id, args, cx) {
    const key = `${folder}|${id}`;
    this.busy.add(key);
    delete this.errors[key];
    if (args[1] === "revert") this.revertPlan = null;
    try {
      const tokenFile = this.grantOf(folder).file;
      cx.spawn(async (cx) => {
        const r = await aqUser(folder, tokenFile, args, { timeout: 120000 }).catch((e) => ({ code: -1, stderr: String(e) }));
        this.busy.delete(key);
        if (r?.code !== 0) this.errors[key] = errText(r, `aq ${args.slice(0, 2).join(" ")} failed`);
        else if (args[1] === "reject") this.reason.set_value("");
        await this.load(cx);
      });
    } catch (e) {
      // The command did not start: not stuck on Running…, the error shows under the row.
      this.busy.delete(key);
      this.errors[key] = String(e?.message ?? e);
    }
    cx.notify();
  }

  // The four things the user does about an agent (decision 410): `aq agent show|park <agent id>` and
  // `aq agent resume|replace <recovery id>`. A click is for the queue and the id it was made on. After the password the
  // panel reads the queue again, and the choice is sent only when aq still offers it: else the header says why nothing
  // was sent. Its button stays off until the queue was read after the answer, so nothing is sent twice, and what shows is
  // what aq says then.
  chooseAgent(folder, choice, id, cx) {
    const key = `${folder}|${id}`, queue = this.queueId(folder), asked = !this.grantOf(folder);
    if (this.busy.has(key)) return;
    if (this.headerAt === null) this.headerMsg = null;
    this.guard(folder, (cx) => {
      if (this.busy.has(key)) return;
      this.busy.add(key);
      delete this.errors[key];
      cx.notify();
      cx.spawn(async (cx) => {
        try {
          if (asked) await this.load(cx);
          const why = this.queueId(folder) !== queue ? "this project has another queue now" : this.whyNoChoice(folder, choice, id);
          if (why) {
            this.headerMsg = `Nothing was sent (${choice} ${id}): ${why}`;
            this.headerAt = null;
            return;
          }
          const grant = this.grantOf(folder);
          if (!grant) throw new Error("the admin grant has expired: try again");
          const r = await aqUser(folder, grant.file, ["agent", choice, id], { timeout: 120000 });
          if (r?.code !== 0) this.errors[key] = errText(r, `aq agent ${choice} failed`);
          await this.load(cx);
        } catch (e) {
          this.errors[key] = String(e?.message ?? e);
        } finally {
          this.busy.delete(key);
          cx.notify();
        }
      });
    }, cx);
  }
  // Which queue a folder has: the computer of its daemon and the queue's own key.
  queueId(folder) {
    return `${machineOf(folder)}|${this.projects[folder]?.data?.project?.key ?? ""}`;
  }
  // Why the panel does not send the choice now, by the last read; null when aq offers it.
  whyNoChoice(folder, choice, id) {
    const data = this.projects[folder]?.data;
    if (!data) return "the queue could not be read";
    if (choice === "show" || choice === "park") {
      const agent = data.agents?.find((a) => a.id === id);
      if (!agent) return data.agentsError || "it is not a current agent any more";
      const info = agent.terminal_actions?.find((c) => c.choice === choice);
      return info?.available ? null : info?.reason ?? "aq does not offer it";
    }
    const recovery = data.recoveries?.find((r) => r.id === id);
    if (!recovery) return "it waits for no choice any more";
    if (recovery.state !== "pending") return "a choice is being carried out already";
    const info = recovery.choices.find((c) => c.choice === (choice === "replace" ? "new" : choice));
    return info?.available === false ? info.reason : null;
  }

  // Mark ready (decision 439): `aq task ready <id>` in the queue of the row. It is design's command, not a user-only
  // one: no admin grant. aq checks the card and may put it into a task set at once. Its error, or its warnings, show
  // under the row, and the panel reads aq again either way. A click while it runs sends nothing.
  markReady(folder, id, cx) {
    const key = `${folder}|${id}`;
    if (this.busy.has(key)) return;
    this.busy.add(key);
    delete this.errors[key];
    delete this.warnings[key];
    cx.spawn(async (cx) => {
      const r = await aq(folder, ["task", "ready", id], { timeout: 120000 }).catch((e) => ({ code: -1, stderr: String(e) }));
      this.busy.delete(key);
      if (r?.code !== 0) this.errors[key] = errText(r, "aq task ready failed");
      else if (warningText(r)) this.warnings[key] = warningText(r);
      await this.load(cx);
    });
    cx.notify();
  }

  // Revert, first half: `aq task revert <id> --list --json` (never asks, changes nothing);
  // its list shows under the row, and Confirm runs the second half (`--yes`).
  revertList(folder, id, cx) {
    this.guard(folder, (cx) => this.runRevertList(folder, id, cx), cx);
  }
  runRevertList(folder, id, cx) {
    const key = `${folder}|${id}`;
    this.busy.add(key);
    delete this.errors[key];
    this.revertPlan = null;
    try {
      const tokenFile = this.grantOf(folder).file;
      cx.spawn(async (cx) => {
        const r = await aqUser(folder, tokenFile, ["task", "revert", id, "--list", "--json"], { timeout: 60000 }).catch((e) => ({ code: -1, stderr: String(e) }));
        this.busy.delete(key);
        const plan = r?.code === 0 ? parse(r.stdout)?.plan : null;
        if (Array.isArray(plan)) this.revertPlan = { key, folder, id, plan };
        else this.errors[key] = errText(r, "aq task revert --list failed");
        cx.notify();
      });
    } catch (e) {
      this.busy.delete(key);
      this.errors[key] = String(e?.message ?? e);
    }
    cx.notify();
  }

  // `aq queue set <key> <value>` from the header; `at` is the header line it came from, which the password box and the error output show under. The project is read again at once, not at
  // the next 30s.
  setOption(folder, args, cx, at = "switch") {
    this.guard(folder, (cx) => this.runOption(folder, args, cx, at), cx, at);
  }
  runOption(folder, args, cx, at = "switch", key = null) {
    this.autoImplArmed = false;
    this.autoDecideArmed = false;
    this.goalArmed = false;
    this.headerMsg = null;
    const tokenFile = this.grantOf(folder).file;
    const version = this.hereVersion;
    if (key) this.busy.add(key);
    cx.spawn(async (cx) => {
      const r = await aqUser(folder, tokenFile, args, { timeout: 60000 }).catch((e) => ({ code: -1, stderr: String(e) }));
      if (key) {
        this.busy.delete(key);
        // aq no longer takes the grant: the next click asks for the password again
        if (r?.code !== 0 && /needs an admin grant/.test(r?.stderr ?? "")) this.grants.delete(machineOf(folder));
        if (r?.code === 0 && this.here === folder) this.reload();
        if (r?.code === 0 || version !== this.hereVersion) return cx.notify();
      }
      if (r?.code !== 0) {
        this.headerMsg = errText(r, `aq ${args.slice(0, 2).join(" ")} failed`); this.headerAt = at;
      }
      await this.load(cx);
    });
    cx.notify();
  }

  // auto_impl / auto_decide: off -> on takes two clicks (the first only asks); back takes one.
  toggleAutoImpl(folder, on, cx) {
    if (on) return this.setOption(folder, ["queue", "set", "auto_impl", "off"], cx);
    if (!this.autoImplArmed) { this.autoImplArmed = true; this.autoDecideArmed = false; this.headerMsg = null; return cx.notify(); }
    this.setOption(folder, ["queue", "set", "auto_impl", "on"], cx);
  }
  toggleAutoDecide(folder, on, cx) {
    if (on) return this.setOption(folder, ["queue", "set", "auto_decide", "off"], cx);
    if (!this.autoDecideArmed) { this.autoDecideArmed = true; this.autoImplArmed = false; this.headerMsg = null; return cx.notify(); }
    this.setOption(folder, ["queue", "set", "auto_decide", "on"], cx);
  }

  // auto_ready, auto_merge and merge_test take one click either way.
  toggle(folder, key, on, cx) {
    this.setOption(folder, ["queue", "set", key, on ? "off" : "on"], cx);
  }

  // The goal's form, filled with `goal` (Edit) or empty with 30 minutes (Set).
  openGoalForm(folder, goal, cx) {
    this.goalForm = { folder };
    this.goalArmed = false;
    this.headerMsg = null;
    this.goalText.set_value(goal?.goal ?? "");
    this.goalInterval.set_value(String(goal?.interval_min ?? 30));
    this.goalText.focus();
    cx.timer.after(50, () => this.goalText.focus()); // the form is drawn after this frame
    cx.notify();
  }
  closeGoalForm(cx) {
    this.goalForm = null;
    this.headerMsg = null;
    cx.notify();
  }
  // Save of the goal's form: nothing without a text, and an interval out of range runs nothing.
  saveGoal(cx) {
    const folder = this.goalForm?.folder, text = this.goalText.value().trim(), minutes = this.goalInterval.value().trim();
    if (!folder || !text) return;
    if (!/^\d+$/.test(minutes) || Number(minutes) < 1 || Number(minutes) > 1440) {
      this.headerMsg = "the interval must be a whole number of minutes from 1 to 1440";
      this.headerAt = "goal";
      return cx.notify();
    }
    this.goalForm = null;
    this.headerMsg = null;
    this.setOption(folder, goalArgs(text, Number(minutes)), cx, "goal");
    cx.notify();
  }
  // Cancel goal: the first click only asks.
  cancelGoal(folder, cx) {
    if (!this.goalArmed) { this.goalArmed = true; this.headerMsg = null; return cx.notify(); }
    this.goalArmed = false;
    this.setOption(folder, ["queue", "goal", "--cancel"], cx, "goal");
  }

  // Enter in the max-hours box: a positive number sets the limit, empty clears it.
  submitMaxHours(cx) {
    const folder = this.here, text = this.maxHoursInput.value().trim();
    if (!folder || !this.projects[folder]?.queue) return;
    if (text === "") return this.setOption(folder, ["queue", "set", "auto_impl_max_hours", "off"], cx, "hours");
    const n = Number(text);
    if (!Number.isFinite(n) || n <= 0) { this.headerMsg = "auto_impl total time must be a positive number of hours (empty to clear)"; this.headerAt = "hours"; return cx.notify(); }
    this.setOption(folder, ["queue", "set", "auto_impl_max_hours", String(n)], cx, "hours");
  }

  startQueue(folder, cx) {
    this.guard(folder, (cx) => this.runStart(folder, cx), cx);
  }
  runStart(folder, cx) {
    const tokenFile = this.grantOf(folder).file;
    cx.spawn(async (cx) => {
      const r = await aqUser(folder, tokenFile, ["queue", "ensure", "--start"]).catch((e) => ({ code: -1, stderr: String(e) }));
      this.footerMsg = r?.code === 0 ? null : errText(r, "aq queue ensure failed");
      await this.load(cx);
    });
  }

  startDiskWatch(m, cx) {
    const folder = this.queueFolder();
    cx.spawn(async (cx) => {
      const r = await diskWatch(folder, m || null, ["ensure"]).catch((e) => ({ code: -1, stderr: String(e) }));
      this.footerMsg = r?.code === 0 ? null : errText(r, "disk_watch ensure failed");
      await this.loadDisk(cx, false);
    });
  }

  // Clean temp files: the first click lists them (`clean --json`, deletes
  // nothing), the second deletes them (`clean --yes`).
  cleanTemp(m, cx) {
    const folder = this.queueFolder(), c = this.clean[m];
    cx.spawn(async (cx) => {
      if (!c?.armed) {
        const r = await diskWatch(folder, m || null, ["clean", "--json"], { timeout: USAGE_TIMEOUT }).catch((e) => ({ code: -1, stderr: String(e) }));
        const list = r?.code === 0 ? parse(r.stdout) : null;
        if (!list) this.footerMsg = errText(r, "disk_watch clean --json failed");
        else this.clean[m] = { list, armed: list.length > 0 };
      } else {
        const r = await diskWatch(folder, m || null, ["clean", "--yes"], { timeout: USAGE_TIMEOUT }).catch((e) => ({ code: -1, stderr: String(e) }));
        delete this.clean[m];
        if (r?.code !== 0) this.footerMsg = errText(r, "disk_watch clean failed");
        else notify({ title: "Temp files cleaned", body: (r.stdout ?? "").trim().split("\n").pop() ?? "", level: "info" });
        await this.loadDisk(cx, this.footerOpen);
      }
      cx.notify();
    });
  }

  // One of a task's notes in the note reader (`kind`: its key in `task.files`).
  openNote(folder, task, kind, cx) {
    this.noteWindow = showNote({ folder, project: this.name(folder), task, label: shownId(task), kind,
      focus: focusSource(focused()), lastFocus: this.lastFocus }, this.noteWindow);
    cx.notify();
  }

  // The terminal of a worker that asks the user, or the failed worker's FAIL-<id> tab.
  // pane.focus alone stays in the shown space and tab: go to the pane's space
  // and tab first (as over9k's goTo); a terminal with no pane here: agent.focus.
  goTerminal(terminal) {
    const p = panes().find((x) => x.terminal === terminal);
    if (!p) return run("agent.focus", { terminal });
    const s = spaces().find((x) => (x.tabs ?? []).some((tb) => tb.id === p.tab));
    if (s && !s.active) run("space.select", { id: s.id });
    run("tab.select", { id: p.tab });
    run("pane.focus", { pane: p.pane });
  }
  // Whether the details of a role are open: not once the session they were opened for is gone or replaced.
  isOpenWorker(slot, worker) {
    const open = this.openWorkers.get(slot);
    if (open !== undefined && open !== worker.identity) this.openWorkers.delete(slot);
    return open === worker.identity;
  }
  // Address (decision 302): go to the asking agent's terminal and mark the question. It answers nothing and needs no
  // admin grant; only the worker resolves it.
  addressQuestion(folder, question, cx) {
    this.goTerminal(question.terminal);
    const key = `${folder}|question-${question.id}`;
    if (question.state !== "pending" || this.busy.has(key)) return;
    this.busy.add(key);
    delete this.errors[key];
    cx.spawn(async (cx) => {
      const r = await aq(folder, ["messages", "ask-user", "--address", question.id], { timeout: 30000 }).catch((e) => ({ code: -1, stderr: String(e) }));
      this.busy.delete(key);
      if (r?.code !== 0) this.errors[key] = errText(r, "aq messages ask-user failed");
      await this.load(cx);
    });
  }
  failTab(id) {
    for (const s of spaces()) {
      const tab = (s.tabs ?? []).find((x) => x.name === `${FAIL}${id}`);
      if (tab) return { space: s, tab };
    }
    return null;
  }
  goTab({ space, tab }) {
    if (!space.active) run("space.select", { id: space.id });
    run("tab.select", { id: tab.id });
  }

  name(folder) { return (shared("projects.names") ?? {})[folder] || folder.split("/").pop(); }

  render(cx) {
    if (this.reader) return this.reader.render(cx);
    const t = theme();
    const hereP = this.here ? this.projects[this.here] : null;
    const showHere = this.mode === "here" && Boolean(this.here);
    // All: pinned projects with a queue, and the one you're in.
    const shownFolders = this.shownFolders();
    // The unfinished rows and, while Done is open, the completed ones.
    const listData = (f) => {
      const data = this.projects[f]?.data, completed = this.doneOpen ? this.done?.[f]?.rows : null;
      return data && completed?.length ? { ...data, tasks: withRows(data.tasks, completed) } : data; // no data: the read failed
    };
    const rows = shownFolders.flatMap((f) => (listData(f)?.tasks ?? []).map((task, _i, all) => ({ task, folder: f, project: this.projects[f].data.project, tasks: all })));
    const { groups, ready, sets } = layoutRows(shownFolders.map((f) => [f, listData(f)]));
    const errorsShown = shownFolders.filter((f) => this.projects[f]?.error);
    // The header's switches: the project you're in, when it has a queue.
    const headP = hereP?.data?.project ?? null;
    const totalU = headP?.usage_total ? usageSum(headP.usage_total) : null;

    // The lowest free space over every machine and volume.
    const vols = Object.values(this.disk).flatMap((d) => d.volumes ?? []);
    const worst = vols.reduce((a, v) => (a == null || v.free_gib < a.free_gib ? v : a), null);
    const levelColor = (lv) => (lv === "critical" ? t.ansi1 : lv === "warn" ? t.ansi3 : t.ansi2);
    // Decision 149: the colours of the state diagram. [colour, style]: "fill" is a coloured
    // background with the theme's background as text; "border" is a coloured border and text;
    // no style is plain coloured text.
    const statusColor = (s) => ({ draft: [t.muted], dropped: [t.muted], proposed: [t.ansi3], "proposed-drop": [t.ansi3], blocked: [t.ansi3], approved: [t.ansi4, "border"], running: [t.ansi4, "fill"], submitted: [t.ansi4, "fill"], reviewed: [t.ansi4, "fill"], rework: [t.ansi1, "border"], failed: [t.ansi1, "fill"], rejected: [t.ansi1, "fill"], verified: [t.ansi2, "border"], merged: [t.ansi2, "fill"], reverted: [t.ansi5],
      // the states of a task set that are no status of a task (the graph's set rows)
      open: [t.ansi4, "border"], started: [t.ansi4, "fill"], ended: [t.ansi2, "border"], launching: [t.ansi4, "border"] }[s] ?? [t.muted]);

    const badge = (text, color, style) => {
      const c = color ?? t.muted;
      const el = div().px(5).py(1).flex_none().rounded(4).border_1().text_size(10).child(text);
      if (style === "fill") return el.bg(c).border_color(c).text_color(t.background);
      return el.border_color(style === "border" ? c : t.border).text_color(c);
    };
    const tab = (key, label, on, fn) => div().id(`tab-${key}`).h(20).px(7).flex_none().flex().items_center().rounded(5).cursor_pointer()
      .text_color(on ? t.foreground : t.muted).when(on, (el) => el.bg(t.raised))
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .on_click((_e, cx) => { fn(cx); cx.notify(); }).child(label);
    const button = (id, label, fn, color) => div().id(id).h(22).px(8).flex_none().flex().items_center().rounded(5).cursor_pointer()
      .border_1().border_color(color ?? t.border).text_size(11.5).text_color(color ?? t.foreground)
      .hover((s) => s.bg(t.hover)).on_click((_e, cx) => { cx.stop_propagation(); fn(cx); cx.notify(); }).child(label);
    const link = (id, label, fn) => div().id(id).px(5).py(1).rounded(4).cursor_pointer().text_size(11.5).text_color(t.accent)
      .hover((s) => s.bg(t.hover)).on_click((_e, cx) => { cx.stop_propagation(); fn(cx); }).child(label);
    // A link to a note: the press is seen before the click takes the keyboard off the terminal.
    const noteLink = (id, label, folder, task, kind) => link(id, label, (cx) => this.openNote(folder, task, kind, cx))
      .on_mouse_down("left", () => { this.lastFocus = focusSource(focused()) ?? this.lastFocus; });
    // An on/off switch of the header: green when on, muted when off (ansi3 while it asks for a second click). It says its
    // name only (decision 367); a screen reader gets the state from `checked`, the pointer from the tooltip. `greyed`: why
    // it cannot be turned.
    const toggle = (id, key, on, fn, { armed, greyed } = {}) => {
      const color = greyed ? t.dim : armed ? t.ansi3 : on ? t.ansi2 : t.muted;
      const control = Checkbox.new(id).role("switch").checked(on).disabled(Boolean(greyed)).accessibility_label(key)
        .h(22).px(8).flex_none().flex().items_center().rounded(5).border_1().border_color(greyed ? t.border : color).text_size(11.5).text_color(color)
        .when(!greyed, (el) => el.cursor_pointer().hover((s) => s.bg(t.hover)).focus((s) => s.bg(t.raised)).on_change((_on, cx) => { fn(cx); cx.notify(); }))
        .child(key);
      return div().id(`${id}-state`).flex_none().tooltip(`${key} is ${on ? "on" : "off"}${greyed ? `: ${greyed}` : ""}`).child(control);
    };
    const dot = () => div().flex_none().size(6).rounded(3).bg(t.ansi2); // at work now
    const testColor = (state) => ({ running: t.ansi4, passed: t.ansi2, failed: t.ansi1 }[state] ?? t.muted);
    // An owner is `folder|task or set`.
    const folderOf = (owner) => owner.slice(0, owner.lastIndexOf("|")), dataOf = (owner) => this.projects[folderOf(owner)]?.data;
    // A pill: a stage of a set, or the label of a role. With a worker its name opens and closes the details and ↗ shows
    // the agent that runs now; the two are apart, so neither does the other's work. A dim ↗ says why it cannot.
    const pill = (id, text, look, tip, slot, worker) => {
      const open = Boolean(worker) && this.isOpenWorker(slot, worker);
      const name = div().id(worker ? `toggle-${slot}` : id).px(5).py(1).child(`${text}${workerMark(worker)}`).when(Boolean(tip), (el) => el.tooltip(tip));
      const whole = look(h_flex().flex_none().items_center().rounded(4).border_1().text_size(10));
      if (!worker) return whole.child(name);
      const show = terminalAction(slot, worker, "show");
      const go = () => {
        const el = div().id(`go-${slot}`).px(4).py(1).border_l(1).border_color(t.border).tooltip(show.why ?? show.label).child(show.busy ? "…" : "↗");
        return show.why ? el.opacity(0.4) : el.cursor_pointer().hover((s) => s.opacity(0.75))
          .on_click((_e, cx) => { cx.stop_propagation(); show.send(cx); });
      };
      return whole
        .child(name.cursor_pointer().when(open, (el) => el.font_semibold()).hover((s) => s.opacity(0.75)).on_click((_e, cx) => {
          cx.stop_propagation();
          if (open) this.openWorkers.delete(slot); else this.openWorkers.set(slot, worker.identity);
          cx.notify();
        }))
        .when(Boolean(show), (el) => el.child(go()));
    };
    // Show or Park of the agent that runs now, as the daemon offers it: { label, busy, why (not now), send }. null: the
    // role has no running agent, only history, an ended one or one that is launched.
    const terminalAction = (slot, { name, agent, session, launch }, choice) => {
      if (!session || launch || agent?.state !== "running") return null;
      const folder = folderOf(folderOf(slot)), data = this.projects[folder]?.data;
      const info = agent.terminal_actions?.find((c) => c.choice === choice), busy = this.busy.has(`${folder}|${agent.id}`);
      const why = busy ? "Running…" : info?.available ? null : info?.reason || data?.agentsError || "aq does not offer it now";
      return { busy, why, label: `${choice === "show" ? "Show" : "Park"} ${name} ${agent.id} (${session.terminal})`,
        send: (cx) => this.chooseAgent(folder, choice, agent.id, cx) };
    };
    const workerDetails = (slot, worker) => {
      const { name, session, current, earlier, agent, launch, previous } = worker;
      const line = (text) => div().whitespace_normal().child(text);
      const state = workerState(worker), round = launch?.round ?? agent?.round ?? current?.round, tasks = launch?.tasks ?? agent?.tasks;
      const show = terminalAction(slot, worker, "show"), park = terminalAction(slot, worker, "park");
      const facts = [
        ...(launch ? [launchLine(launch)] : []),
        ...(session && state ? [launch ? `Last confirmed: ${state}` : `State: ${state}`] : []),
        ...(agent?.uncertain ? [`Not confirmed: ${agent.uncertain}`] : []),
        ...(agent?.closing ? [`Ending: ${agent.closing}${agent.close_error ? ` (not closed: ${agent.close_error})` : ""}`] : []),
        ...(previous ? [`Last confirmed worker: terminal ${previous.terminal}${previous.state ? `, ${previous.state}` : ""}`] : []),
        ...(tasks?.length ? [`Work: ${tasks.join(", ")}`] : []),
      ];
      const now = (session
        ? [`Terminal: ${session.terminal}`, ...(round != null ? [`Round: ${round}`] : []), `Kept: ${keptWords(session.kept)}`,
          ...agentLines(session), ...(current ? [`Launched: ${fmtTime(current.time)}`] : []), ...facts]
        : launch ? ["Terminal: none confirmed yet", `Round: ${round}`, ...facts] : ["No worker now"]).map(line);
      return v_flex().id(`worker-${slot}`).pl(8).gap(1).border_l(2).border_color(t.border).text_size(10.5)
        .line_height("15px").text_color(t.muted)
        .child(div().font_semibold().child(name))
        .children(now)
        .when(Boolean(show?.why) && !show.busy, (el) => el.child(line(`Show is not available: ${show?.why}`)))
        .when(Boolean(park) && agent.display !== "background" && (!park?.why || park.busy), (el) => el.child(h_flex().py(2)
          .child(park.busy ? div().child("Running…") : button(`park-${slot}`, "Park", (cx) => park.send(cx)))))
        .children(earlier.map((l, i) => v_flex().id(`launch-${slot}-${i}`).pt(2)
          .child(div().text_color(t.dim).child(`Earlier launch · round ${l.round}`))
          .children([`Terminal: ${l.terminal}`, ...agentLines(l), `Launched: ${fmtTime(l.time)}`].map(line))));
    };
    // The open details, and what a failed Show or Park of a current agent said, whether its details are open or not.
    const detailsOf = (owner, workers) => workers.filter(Boolean).flatMap((w) => {
      const slot = `${owner}|${w.field}`, failed = w.session && !w.launch && w.agent && this.errors[`${folderOf(owner)}|${w.agent.id}`];
      return [...(this.isOpenWorker(slot, w) ? [workerDetails(slot, w)] : []),
        ...(failed ? [div().id(`agent-error-${slot}`).text_size(10.5).text_color(t.ansi1).whitespace_normal().child(failed)] : [])];
    });
    // The labels that stand for a stage strip, and the details that are open below them.
    const rolePills = (owner, workers) => (workers.length ? [h_flex().flex_wrap().gap(3).items_center()
      .children(workers.map((w) => pill(null, w.name, (el) => el.border_color(t.border).text_color(t.accent),
        null, `${owner}|${w.field}`, w))), ...detailsOf(owner, workers)] : []);

    // Where a task set is: its slot, branch, agents and what it waits for.
    const setBody = (set, owner) => v_flex().gap(1).text_size(10.5).line_height("15px").text_color(t.dim)
      .when(Boolean(set.slot), (el) => el.child(div().whitespace_normal().child(`slot ${set.slot}`)))
      .when(Boolean(set.branch), (el) => el.child(div().whitespace_normal().child(`branch ${set.branch}`)))
      .children(rolePills(owner, unstagedWorkers(set, dataOf(owner))))
      .when(Boolean(set.waits), (el) => el.child(div().text_color(t.ansi3).whitespace_normal().child(`waits for: ${set.waits}`)))
      .children(levelBody(set, owner))
      .children(recoveriesAt(folderOf(owner), set.id));
    const setColor = (s) => ({ "merge conflict": [t.ansi1], "merge test failed": [t.ansi1], "review failed": [t.ansi1], waiting: [t.ansi3], proposed: [t.ansi3], "proposed-drop": [t.ansi3], passed: [t.muted], approved: [t.ansi4, "border"], launching: [t.ansi4, "border"], verified: [t.ansi2, "border"] }[s] ?? [t.ansi4]);
    // A step of a set's strip: filled while running, passed or failed; grey when not reached.
    const step = (owner, set, s) => {
      const color = { running: t.ansi4, passed: t.ansi2, failed: t.ansi1 }[s.state];
      const look = (el) => {
        if (color) return el.bg(color).border_color(color).text_color(t.background);
        const grey = el.border_color(t.border).text_color(t.muted);
        return s.state === "skipped" ? grey.opacity(0.5).line_through() : grey;
      };
      const worker = STAGE_WORKERS[s.name] && setWorker(set, STAGE_WORKERS[s.name], dataOf(owner));
      return pill(`stage-${owner}-${s.name}`, stageText(s), look, s.reason, worker && `${owner}|${worker.field}`, worker);
    };
    // A set with stages: line 1 (with what `after` adds to it), the strip, the open details and what it waits for.
    // A held set's mark: who, when and why on hover.
    const heldMark = (set, key) => div().id(`set-held-${key}`).flex_none().tooltip(heldLine(set.held)).child(badge("held", t.ansi3));
    // The impl levels of an impl set (decision 433): Suggested and Selected side by side, also before the first launch
    // and with the details folded. A click opens the details. A flat config entry shows its model, never a guessed level.
    const levelName = (l) => (!l ? "-" : l.level ? l.level.toUpperCase() : `${l.model} ${l.effort || ""}`.trim());
    const levelMark = (set, key) => {
      const lv = set?.impl_levels;
      if (!lv) return [];
      const open = this.openLevels.has(key);
      return [div().id(`set-levels-${key}`).flex_none().cursor_pointer().hover((s) => s.opacity(0.75))
        .when(Boolean(lv.selected_error), (el) => el.tooltip(lv.selected_error))
        .on_click((_e, cx) => { cx.stop_propagation(); if (open) this.openLevels.delete(key); else this.openLevels.add(key); cx.notify(); })
        .child(badge(`Suggested ${(lv.suggested || "-").toUpperCase()} · Selected ${levelName(lv.selected)}`, lv.selected_error ? t.ansi1 : t.accent))];
    };
    const scopeText = (sc) => `${sc.cards} cards · F ${sc.files} · S ${sc.shared} · T ${sc.tests} · A ${sc.acceptance}`;
    // The details: the worker now and the next launch, the last report with its reasons, missing inputs and shared
    // paths (each with its cards), the scope of each impl round, the live work, and the user's select and clear.
    const levelBody = (set, key) => {
      const lv = set?.impl_levels;
      if (!lv || !this.openLevels.has(key)) return [];
      const folder = key.slice(0, key.lastIndexOf("|")), tuple = (l) => l && `${l.agent} ${l.model} ${l.effort || ""}`.trim();
      const line = (label, text) => (text ? [h_flex().gap(6).items_start().child(div().flex_none().w(72).text_color(t.dim).child(label))
        .child(div().flex_1().min_w(0).whitespace_normal().child(String(text)))] : []);
      const report = lv.report || {}, shared = Object.entries(report.shared_paths || {}), live = lv.live, sharedKey = `${key}|shared`;
      const busy = this.busy.has(`${folder}|${set.id}`), err = this.errors[`${folder}|${set.id}`];
      const model = (args) => (cx) => this.act(folder, set.id, ["task-set", "model", set.id, ...args, "--expect", lv.version], cx);
      const failure = live?.failure;
      return [v_flex().id(`levels-${key}`).pl(8).gap(1).border_l(2).border_color(t.border).text_size(10.5).line_height("15px").text_color(t.muted)
        .children(line("Current", lv.current && `${tuple(lv.current)} · round ${lv.current.round}`))
        .children(line("Next launch", lv.next_launch ? `${tuple(lv.next_launch)} · ${levelName(lv.next_launch)} · ${lv.next_launch.source}` : lv.selected_error))
        .children(line("Apply", lv.apply))
        .children(line("Scope", report.revision && scopeText(report)))
        .children(line("Why", report.suggestion && (report.suggestion.reasons || []).join(" · ")))
        .children(Object.entries(report.missing || {}).flatMap(([card, what]) => line("Missing", `${card}: ${what.join(", ")}`)))
        .when(shared.length > 0, (el) => el.child(link(`levels-shared-${key}`, `${this.openLevels.has(sharedKey) ? "▾" : "▸"} Shared paths (${shared.length})`, (cx) => {
          if (this.openLevels.has(sharedKey)) this.openLevels.delete(sharedKey); else this.openLevels.add(sharedKey);
          cx.notify();
        })))
        .children(this.openLevels.has(sharedKey) ? shared.map(([path, cards], i) => div().id(`levels-path-${key}-${i}`).pl(8).whitespace_normal().child(`${path}: ${cards.join(", ")}`)) : [])
        .children((lv.rounds || []).flatMap((r) => line(`Round ${r.round}`, `${scopeText(r)} (${fmtTime(r.at)})`)))
        .children(line("Running", live && `${fmtTime(live.first_round?.start)} → ${live.first_round?.end ? fmtTime(live.first_round.end) : "…"} · rounds done ${live.rounds_done}`))
        .children(line("Returns", live && Object.entries(live.returns || {}).filter(([, n]) => n > 0).map(([c, n]) => `${c} ${n}`).join(", ")))
        .children(line("Last failure", failure && `${failure.cause}: ${failure.reason}${failure.cards?.length ? ` (${failure.cards.join(", ")})` : ""} · ${failure.evidence || "no evidence recorded"}`))
        .when(!set.done, (el) => el.child(h_flex().id(`levels-controls-${key}`).flex_wrap().gap(3).pt(2).children(busy ? [div().text_color(t.dim).child("Running…")]
          : [...["l1", "l2", "l3", "l4"].map((l) => button(`level-${l}-${key}`, l.toUpperCase(), model(["--level", l]), lv.selection?.level === l ? t.accent : null)),
            ...(lv.selection?.level ? [button(`level-clear-${key}`, "Clear", model(["--clear"]), t.ansi3)] : [])])))
        .when(Boolean(err), (el) => el.child(div().text_color(t.ansi1).whitespace_normal().child(err)))];
    };
    const stagedSet = (set, key, owner, after) => v_flex().gap(3)
      .child(h_flex().id(`set-line-${key}`).flex_wrap().gap(4).items_center().text_size(11).text_color(t.muted)
        .children(setParts(set).flatMap(([name, text], i) => {
          const part = name === "id" ? div().font_semibold().text_color(t.foreground).child(text)
            : name === "slot" ? div().id(`set-slot-${key}`).tooltip(set.slot).child(text) : div().child(text);
          return i ? [div().text_color(t.dim).child("·"), part] : [part];
        }))
        .child(badge(setStateText(set.state), ...setColor(set.state)))
        .when(Boolean(set.held), (el) => el.child(heldMark(set, key)))
        .children(levelMark(set, owner))
        .children(after))
      .child(h_flex().id(`set-stages-${key}`).flex_wrap().gap(3).items_center().children(set.stages.map((s) => step(owner, set, s))))
      .children(set.stages.filter((s) => s.progress).map((s) => testProgress(s.progress)))
      .children(detailsOf(owner, set.stages.map((s) => STAGE_WORKERS[s.name] && setWorker(set, STAGE_WORKERS[s.name], dataOf(owner)))))
      .children(rolePills(owner, unstagedWorkers(set, dataOf(owner))))
      .when(Boolean(set.waits), (el) => el.child(div().text_size(10.5).text_color(t.ansi3).whitespace_normal().child(`waits for: ${set.waits}`)))
      .children(levelBody(set, owner))
      .children(recoveriesAt(folderOf(owner), set.id));

    // A row's marks: held, with why in the tooltip, and archived.
    const marksOf = (task, key) => [
      ...(task.held ? [div().id(`held-${key}`).flex_none().when(Boolean(task.held.reason), (el) => el.tooltip(task.held.reason))
        .child(badge("held", t.ansi3))] : []),
      ...(task.archived ? [badge("archived")] : []),
    ];

    // The buttons a state allows (only on the opened row).
    const buttons = ({ task, folder, project }) => {
      const id = task.id, busy = this.busy.has(`${folder}|${id}`);
      if (busy) return [div().text_size(11.5).text_color(t.dim).child("Running…")];
      // A verified impl task has not merged: only its task set's merge can put code on the integration branch.
      if (task.status === "merged" || (task.status === "verified" && task.role === "exp")) {
        if (this.revertPlan?.key === `${folder}|${id}`) return [
          button(`revert-yes-${id}`, "Confirm revert", (cx) => this.act(folder, id, ["task", "revert", id, "--yes"], cx), t.ansi1),
          button(`revert-no-${id}`, "Cancel", () => { this.revertPlan = null; }),
        ];
        return [button(`revert-${id}`, "Revert", (cx) => this.revertList(folder, id, cx), t.ansi1)];
      }
      // A draft design has not marked ready and no task set has (decision 439). A held one too: it stays held.
      if (task.status === "draft" && task.ready !== true && !task.set_id) return [
        button(`ready-${folder}|${id}`, "Mark ready", (cx) => this.markReady(folder, id, cx), t.accent),
      ];
      if (task.status === "proposed") return [
        button(`approve-${id}`, "Approve", (cx) => this.act(folder, id, ["task", "approve", id, "--expect", "proposed"], cx), t.accent),
        Input.new(this.reason).flex_1().min_w(80).h(22).px(6).rounded(5).bg(t.raised).text_size(11.5).text_color(t.foreground),
        button(`reject-${id}`, "Reject", (cx) => { const why = this.reason.value().trim(); this.act(folder, id, ["task", "reject", id, ...(why ? [why] : [])], cx); }),
      ];
      if (task.status === "proposed-drop") return [
        button(`drop-${id}`, "Drop", (cx) => this.act(folder, id, ["task", "approve", id, "--expect", "proposed-drop"], cx), t.ansi1),
        button(`undrop-${id}`, "Keep the task", (cx) => this.act(folder, id, ["task", "reject", id], cx)),
      ];
      if (task.status === "verified" && task.role === "impl" && (!project?.auto_merge || task.merge_error) && !task.merge_conflict) {
        const merge = (cx) => this.act(folder, id, ["task", "approve", id, "--expect", "verified"], cx);
        const data = this.projects[folder]?.data, set = setOf(data, task);
        if (!set) return [button(`merge-${id}`, "Merge", merge, t.accent)];
        // The whole set merges (decision 377): offered once every card of it is verified, and confirmed by name. A set
        // whose cards change asks again.
        // a card with no row is a completed one, unless the status is an older aq's: that lists every card
        const gone = new Set((data.tasks ?? []).filter(isOver).map((x) => x.id));
        const listed = new Set((data.tasks ?? []).map((x) => x.id));
        const cards = set.cards.filter((card) => !gone.has(card) && (data.done === undefined || listed.has(card)));
        if ((data.tasks ?? []).some((x) => cards.includes(x.id) && x.status !== "verified")) return [];
        const asked = `${folder}|${id}|${cards.join(",")}`;
        if (this.mergeAsked !== asked) return [button(`merge-${id}`, "Merge", () => { this.mergeAsked = asked; }, t.accent)];
        return [
          div().text_size(11.5).text_color(t.muted).whitespace_normal()
            .child(`Merge merges the whole task set ${set.id}: ${cards.join(", ")}`),
          button(`merge-yes-${id}`, "Confirm merge", (cx) => { this.mergeAsked = null; merge(cx); }, t.accent),
          button(`merge-no-${id}`, "Cancel", () => { this.mergeAsked = null; }),
        ];
      }
      return [];
    };

    // What an opened task shows (the list's expanded row, and the graph's selected task, decision 169):
    // plan changes, usage, the facts aq has, its task set (unless the list shows it under that set's
    // head), conflicts, links, agent / fail jumps, the revert plan and the state's buttons.
    const detail = (r, key) => {
      const { task, tasks } = r;
      const fail = task.status === "failed" ? this.failTab(task.id) : null;
      const acts = buttons(r);
      const why = task.status === "blocked" ? null : reasonOf(task); // a blocked task's shows under its head
      const files = Object.entries(task.files ?? {});
      const conflict = Boolean(task.merge_conflict) && !isOver(task);
      const conflictFiles = Array.isArray(task.conflict_files) ? task.conflict_files : [];
      const resolver = conflict ? resolverOf(task, tasks) : null;
      const facts = taskFacts(task);
      if (task.waiting?.length) facts.push(["Waits for", task.waiting.join(", ")]);
      if (task.resolves) facts.push(["Resolves", task.resolves]);
      if (task.set_review_round) facts.push(["Card review",
        [`round ${task.set_review_round}`, task.set_review_state].filter(Boolean).join(" · ")]);

      const set = setOf(this.projects[r.folder]?.data, task);
      const setOwner = set && `${r.folder}|${set.id}`;

      return v_flex().px(10).pb(8).gap(6)
          .when(Boolean(task.plan_delta), (el) => el.child(div().px(8).py(6).rounded(6).bg(t.background).text_size(11.5).line_height("16px")
            .text_color(t.muted).whitespace_normal().child(task.plan_delta)))
          .when(Boolean(task.usage), (el) => el.child(div().id(`usage-${key}`).text_size(11).text_color(t.dim)
            .tooltip(Object.entries(task.usage).map(([m, u]) => `${m}: ${usageLine(usageSum({ [m]: u }))}`).join("\n")).child(`Usage · ${usageLine(usageSum(task.usage))}`)))
          .when(facts.length > 0, (el) => el.child(v_flex().gap(1).text_size(11).line_height("15px")
            .children(facts.map(([label, value]) => h_flex().gap(6).items_start()
              .child(div().flex_none().w(68).text_color(t.dim).child(label))
              .child(div().flex_1().min_w(0).whitespace_normal().text_color(label === "Held" ? t.ansi3 : t.muted).child(value))))))
          .children(recoveriesAt(r.folder, task.id))
          .when(Boolean(set) && !r.inSet, (el) => el.child(set.stages ? stagedSet(set, key, setOwner, []) : v_flex().gap(1)
            .child(div().text_size(11).text_color(t.muted).child(["Task set", set.id, "·", setStateText(set.state), set.machine ? `· ${set.machine}` : ""].join(" ").trim()))
            .child(setBody(set, setOwner))))
          .when(conflict && conflictFiles.length > 0, (el) => el.child(v_flex().gap(1).text_size(11).text_color(t.ansi1)
            .child(div().child("Conflicting files"))
            .children(conflictFiles.map((f, i) => div().id(`cf-${key}-${i}`).pl(8).truncate().text_color(t.muted).child(String(f))))))
          .when(Boolean(resolver), (el) => el.child(h_flex().flex_wrap().gap(4).items_center().text_size(11.5).text_color(t.muted)
            .child(div().child("Resolve card"))
            .child(resolver?.files?.card
              ? noteLink(`resolver-${key}`, `${resolver.id}${resolver.status ? ` (${statusLabel(resolver.status, resolver.ready)})` : ""}`, r.folder, resolver, "card")
              : div().text_color(t.foreground).child(`${resolver.id}${resolver.status ? ` (${statusLabel(resolver.status, resolver.ready)})` : ""}`))))
          .when(files.length > 0, (el) => el.child(h_flex().flex_wrap().gap(2)
            .children(files.map(([k]) => noteLink(`file-${key}-${k}`, FILE_LABELS[k] ?? k, r.folder, task, k)))))
          .children(rolePills(`${r.folder}|${task.id}`, taskWorkers(task, set, this.projects[r.folder]?.data)))
          .when(Boolean(fail), (el) => el.child(h_flex().flex_wrap().gap(2)
            .child(link(`fail-${key}`, `Go to ${FAIL}${task.id}`, () => this.goTab(fail)))))
          .when(this.revertPlan?.key === key, (el) => el.child(v_flex().gap(1).px(8).py(5).rounded(6).bg(t.ansi1 + "1f").text_size(11.5).line_height("16px").text_color(t.ansi1)
            .child(div().child("Revert takes back:"))
            .children(this.revertPlan.plan.map((st, i) => div().id(`rv-${key}-${i}`).pl(8).whitespace_normal()
              .child(`${st.how} ${st.id} (${statusLabel(st.status, readyOf(tasks, st.id))})${st.reason ? `: ${st.reason}` : ""}${st.how === "skip" && st.note ? ` [${st.note}]` : ""}`)))))
          .when(Boolean(why), (el) => el.child(div().id(`reason-${key}`).text_size(11.5).line_height("16px")
            .text_color(t.ansi3).whitespace_normal().child(why)))
          .when(acts.length > 0, (el) => el.child(h_flex().gap(6).items_center().children(acts)))
          .when(Boolean(this.warnings[key]), (el) => el.child(div().id(`warnings-${key}`).text_size(11.5).line_height("16px")
            .text_color(t.ansi3).whitespace_normal().child(this.warnings[key])));
    };

    // The search's matches. When the one the view is at is gone (another project, a refresh) or the
    // graph has only now been read, the view goes to the first.
    const query = this.search.value().trim();
    const matches = this.view === "graph" ? this.searchFound() : [];
    if (this.view === "graph" && !matches.includes(this.searchAt)) this.searchTo(matches[0] ?? null);

    // The list's rows and set heads that can be scrolled to: element -> "folder|id".
    const marks = new Map();
    const marked = (el, key) => { marks.set(el, key); return el; };
    // The set of a row whose set has this one card: the row stands for the set, so its head shows the set's levels.
    const oneCardSet = (folder, task) => {
      const set = setOf(this.projects[folder]?.data, task);
      return set && set.cards.length < 2 ? set : null;
    };
    const row = (r) => {
      const { task, folder, project: proj } = r, machine = machineLabel(task, proj), key = `${folder}|${task.id}`, opened = this.open === key;
      const agent = agentOf(task), fail = task.status === "failed" ? this.failTab(task.id) : null;
      const repo = task.repo && task.repo.replace(/\/+$/, "") !== (routes.get(folder)?.path ?? folder).replace(/\/+$/, "") ? task.repo.split("/").pop() : null;
      const err = this.errors[key];
      const conflict = Boolean(task.merge_conflict) && !isOver(task);
      return marked(v_flex().id(`row-${key}`).rounded(8).when(opened, (el) => el.bg(t.raised))
        .child(h_flex().id(`head-${key}`).min_h(28).px(8).gap(7).items_center().rounded(8).cursor_pointer()
          .hover((s) => s.bg(t.hover))
          .on_click((_e, cx) => { this.open = opened ? null : key; this.revertPlan = null; this.mergeAsked = null; cx.notify(); })
          .child(div().flex_none().text_size(11.5).text_color(t.dim).child(shownId(task)))
          .child(div().flex_1().min_w(0).truncate().text_size(12.5).child(task.title || task.id))
          .when(!r.staged && Boolean(task.set_review_state) && task.set_review_round != null, (el) => el.child(div().flex_none().text_size(10.5).text_color(t.dim).child(`round ${task.set_review_round}`)))
          .when(task.fails > 0, (el) => el.child(div().flex_none().text_size(10.5).text_color(t.ansi1).child(`×${task.fails}`)))
          .when((Boolean(agent) && !opened) || (!r.staged && testState(task.merge_test) === "running"), (el) => el.child(dot()))
          .when(!r.staged, (el) => el.child(badge(`${task.expedited ? "↑" : ""}${task.role ?? "?"}`)))
          .when(Boolean(r.staged && task.expedited), (el) => el.child(badge("↑")))
          .when(!r.staged && Boolean(machine), (el) => el.child(badge(machine)))
          .child(badge(statusLabel(task.status, task.ready, task.role) ?? "?", ...statusColor(task.status)))
          .children(marksOf(task, key))
          .children(!r.inSet && oneCardSet(folder, task) ? levelMark(oneCardSet(folder, task), `${folder}|${task.set_id}`) : [])
          .when((this.projects[folder]?.data?.recoveries ?? []).some((x) => x.ident === task.id || (!r.inSet && x.ident === task.set_id)), (el) => el.child(badge("worker ended", t.ansi3)))
          // The row of a set of one card has the set's Launching, by the set's own state, and each agent that is launched
          // by its role: a card reviewer starts before the set does, and a direct run has no agent.
          .when(!r.inSet && oneCardSet(folder, task)?.state === "launching", (el) => el.child(div().id(`set-launching-${key}`).flex_none()
            .tooltip(`Task set ${task.set_id}`).child(badge("Launching", ...setColor("launching")))))
          .children((this.projects[folder]?.data?.launching ?? []).filter((x) => x.target === task.id || (!r.inSet && x.target === task.set_id))
            .map((x) => badge(`${roleLabel(launchField(x, task.role), x.role)} · Launching`, t.ansi4)))
          .when(conflict, (el) => el.child(badge(mergeFailureText(task), t.ansi1)))
          .when(!r.staged && Boolean(task.merge_test), (el) => el.child(badge(`test: ${task.merge_test}`, testColor(testState(task.merge_test)))))
          .when(Boolean(repo), (el) => el.child(div().flex_none().max_w(80).truncate().text_size(10.5).text_color(t.dim).child(repo)))
          .when(this.mode === "all", (el) => el.child(div().flex_none().max_w(90).truncate().text_size(10.5).text_color(t.muted).when(Boolean(r.project?.path), (name) => name.tooltip(r.project.path)).child(this.name(folder)))))
        .when(task.status === "blocked", (el) => el.child(div().id(`why-${key}`).px(8).pb(5).pl(30).text_size(11.5).line_height("16px")
          .text_color(reasonOf(task) ? t.ansi3 : t.dim).whitespace_normal().child(reasonOf(task) || "no reason given")))
        .when(!r.staged && Boolean(task.merge_test_progress), (el) => el.child(testProgress(task.merge_test_progress)))
        .when(opened, (el) => el.child(detail(r, key)))
        // A command that failed: its error output, under the row.
        .when(Boolean(err), (el) => el.child(div().mx(8).mb(6).px(8).py(5).rounded(6).bg(t.ansi1 + "1f").text_size(11.5)
          .line_height("16px").text_color(t.ansi1).whitespace_normal().child(err))), key);
    };

    // How many tasks are completed: the summary's count, or the rows of an aq that lists them in its status.
    const doneCount = shownFolders.reduce((n, f) => n + (this.summed(f) ? this.projects[f].data.done
      : groups.done.filter((r) => r.folder === f).length), 0);
    // Under the open Done head: the projects whose completed rows are still read, or could not be.
    const doneState = () => shownFolders.filter((f) => this.summed(f) && this.projects[f].data.done > 0).flatMap((f) => {
      const got = this.done?.[f];
      if (got?.rows) return [];
      return [div().id(`done-state-${f}`).px(8).py(4).text_size(11.5).whitespace_normal().text_color(got ? t.ansi1 : t.dim)
        .child(`${this.mode === "all" ? `${this.name(f)}: ` : ""}${got ? got.error : "Loading…"}`)];
    });
    const section = (k, label) => {
      const list = k === "done" ? [...groups[k]].sort((a, b) => idNum(b.task) - idNum(a.task)) : groups[k], folded = k === "done" && !this.doneOpen;
      const count = k === "done" ? doneCount : list.length;
      if (!count && !list.length) return [];
      const head = h_flex().id(`sec-${k}`).h(26).mt(6).px(8).gap(7).items_center().text_size(11).text_color(t.dim)
        .when(k === "done", (el) => el.rounded(7).cursor_pointer().hover((s) => s.bg(t.hover)).on_click((_e, cx) => this.toggleDone(cx))
          .child(svg(`mods/workspace-chrome/chevron-${folded ? "right" : "down"}.svg`).size(11).flex_none()))
        .child(div().child(label)).child(div().text_color(t.muted).child(String(count)));
      return [head, ...(folded ? [] : [...(k === "done" ? doneState() : []), ...list.map(row)])];
    };

    // Ready: the cards design marked finished that no set has yet, before the sets (decision 235).
    const readyBlock = () => {
      if (!ready.length) return [];
      const off = [...new Set(ready.filter((r) => r.project?.auto_ready === false).map((r) => r.folder))];
      const head = h_flex().id("sec-ready").flex_wrap().min_h(26).mt(6).px(8).gap(7).items_center().text_size(11).text_color(t.dim)
        .child(div().child("Ready")).child(div().text_color(t.muted).child(String(ready.length)))
        .when(off.length > 0, (el) => el.child(div().text_color(t.ansi3)
          .child(`waits for auto_ready (off)${this.mode === "all" ? ` in ${off.map((f) => this.name(f)).join(", ")}` : ""}`)));
      return [head, ...ready.map(row)];
    };
    // A task set with more than one card: its head, then its cards, each with its own state.
    const setBlock = ({ folder, set, rows: cards }) => {
      const key = `${folder}|${set.id}`;
      const project = () => div().flex_none().max_w(90).truncate().text_size(10.5).text_color(t.muted).child(this.name(folder));
      const head = set.stages ? v_flex().id(`set-${key}`).mt(6).px(8).py(3).child(stagedSet(set, key, key, this.mode === "all" ? [project()] : [])) : v_flex().id(`set-${key}`).mt(6).px(8).py(3).gap(2)
        .child(h_flex().gap(7).items_center().text_size(11)
          .child(div().flex_none().font_semibold().text_color(t.foreground).child(set.id))
          .child(badge(setStateText(set.state), ...setColor(set.state)))
          .when(Boolean(set.held), (el) => el.child(heldMark(set, key)))
          .children(levelMark(set, key))
          .when(Boolean(set.machine), (el) => el.child(badge(set.machine)))
          .child(div().flex_1().min_w(0).text_color(t.dim).child(`${set.cards.length} cards`))
          .when(this.mode === "all", (el) => el.child(project())))
        .child(setBody(set, key));
      return [marked(head, key), v_flex().id(`set-cards-${key}`).pl(10).children(cards.map(row))];
    };
    // The list: the state groups, with Ready and the task sets after the ones that need you.
    const listKids = () => GROUPS.flatMap(([k, label]) => (k === "setreview"
      ? [...readyBlock(), ...sets.flatMap(setBlock), ...section(k, label)]
      : section(k, label)));

    // Cards per day (decision 193): a folded block above the usage by role; open, it reads
// `aq report cards-per-day --json --since 7d`: a stacked bar per day (created, dispatched, merged, failed or
// dropped, in decision 149's colours) with a legend; a bar's tooltip has each part's count.
// Read only.
// Task graph (decision 155). A row is a strip of cells, one per column; a cell is two thin
    // lines' worth of divs: the top half is `lanes_in[c]` (a line from above), the bottom half
    // `lanes_out[c]` (a line below), and a horizontal bar at mid-height joins the node's column
    // to each column that merges in (a `lanes_in` lane ending at this node) or forks out (a
    // `lanes_out` lane that starts here).
    const ROW = 24, LINE = 2, MAX_CELL = 14, MIN_CELL = 8, LANES_WIDTH = 176; // the strip of lanes shrinks its cells to fit LANES_WIDTH
    const LANE_COLORS = [t.ansi4, t.ansi5, t.ansi2, t.ansi3, t.ansi6, t.ansi1];
    const laneColor = (c) => LANE_COLORS[c % LANE_COLORS.length];
    // A row of the graph (decision 246): a card in no set, or a task set as a box that lists its cards. The lines
    // that go on below a set's first line go past its cards.
    const graphRow = (folder, g, cols) => {
      const CELL = Math.max(MIN_CELL, Math.min(MAX_CELL, Math.floor(LANES_WIDTH / cols))), NODE = Math.min(9, CELL - 1);
      const n = g.col ?? 0, lin = g.lanes_in ?? [], lout = g.lanes_out ?? [];
      const merges = [], forks = [];
      for (let c = 0; c < cols; c++) {
        if (c === n) continue;
        if (lin[c] != null && lin[c] === g.id) merges.push(c);
        else if (lin[c] == null && lout[c] != null) forks.push(c);
      }
      const ends = [...merges, ...forks];
      const lo = Math.min(n, ...ends), hi = Math.max(n, ...ends);
      const mid = ROW / 2, x0 = (CELL - LINE) / 2;
      const [nodeColor, nodeStyle] = statusColor(g.status);
      const cells = [];
      for (let c = 0; c < cols; c++) {
        const color = laneColor(c);
        let cell = div().relative().flex_none().w(CELL).h(ROW);
        if (lin[c] != null) cell = cell.child(div().absolute().left(x0).top(0).w(LINE).h(mid + LINE / 2).bg(color)); // from above
        if (lout[c] != null) cell = cell.child(div().absolute().left(x0).top(mid - LINE / 2).w(LINE).h(mid + LINE / 2).bg(color)); // below
        // The bar between the node's column and the lane at its far end, in that lane's colour:
        // a half cell lies left of the node's centre when it is at or left of it.
        if (lo !== hi && c > lo && c <= hi) cell = cell.child(div().absolute().left(0).top(mid - LINE / 2).w(CELL / 2 + LINE / 2).h(LINE).bg(c <= n ? laneColor(lo) : laneColor(hi)));
        if (lo !== hi && c >= lo && c < hi) cell = cell.child(div().absolute().left(CELL / 2 - LINE / 2).top(mid - LINE / 2).w(CELL / 2 + LINE / 2).h(LINE).bg(c < n ? laneColor(lo) : laneColor(hi)));
        if (c === n) {
          const dot = div().absolute().left((CELL - NODE) / 2).top((ROW - NODE) / 2).size(NODE).rounded(NODE / 2).border_1().border_color(nodeColor);
          cell = cell.child(nodeStyle === "fill" ? dot.bg(nodeColor) : dot.bg(t.background));
        }
        cells.push(cell);
      }
      // The lines that go past a set's cards.
      const past = () => h_flex().flex_none().h(ROW).children(Array.from({ length: cols }, (_, c) => {
        const cell = div().relative().flex_none().w(CELL).h(ROW);
        return lout[c] == null ? cell : cell.child(div().absolute().left(x0).top(0).w(LINE).h(ROW).bg(laneColor(c)));
      }));
      const found = matches.includes(`${folder}|${g.id}`), at = this.searchAt === `${folder}|${g.id}`;
      const select = (id, cx) => {
        this.graphOpen = { ...this.graphOpen, [folder]: this.graphOpen[folder] === id ? null : id };
        this.revertPlan = null;
        cx.spawn(async (cx) => this.loadInfo(folder, cx));
        cx.notify();
      };
      const marked = (el, on) => el.when(on, (x) => x.bg(t.accent + (at ? "40" : "1f")));
      const links = linkTexts(g);
      const said = (el) => el.when(links.length > 0, (x) => x.child(div().id(`graph-links-${folder}|${g.id}`).flex_none().max_w(280).truncate()
        .text_size(10.5).text_color(t.dim).tooltip(links.join("\n")).child(links.join("; "))));
      const title = (id, text) => div().id(`graph-title-${folder}|${id}`).flex_1().min_w(0).truncate().text_size(12.5).tooltip(text).child(text);
      const archived = (card) => (el) => el.when(Boolean(card.archived), (x) => x.child(badge("archived")));
      if (!g.cards) {
        const picked = this.graphOpen[folder] === g.id;
        return said(archived(g)(marked(h_flex().id(`graph-${folder}|${g.id}`).h(ROW).w_full().flex_none().items_center().gap(6).rounded(6).cursor_pointer()
          .when(picked, (el) => el.bg(t.raised)), found)
          .hover((s) => s.bg(t.hover))
          .on_click((_e, cx) => select(g.id, cx))
          .child(h_flex().flex_none().h(ROW).children(cells))
          .child(div().flex_none().text_size(11.5).text_color(t.dim).child(g.label ?? g.id))
          .child(badge(statusLabel(g.status, readyOf(this.projects[folder]?.data?.tasks, g.id)) ?? "?", ...statusColor(g.status))))
          .child(title(g.id, g.title || g.id)));
      }
      // The set's box: its sides are drawn line by line, beside the lanes.
      const box = (el) => el.flex_1().min_w(0).h(ROW).items_center().gap(6).px(6).border_l(1).border_r(1).border_color(t.muted);
      const head = said(marked(box(h_flex()).border_t(1), found)
        .child(div().flex_none().text_size(11.5).child(g.label ?? g.id))
        .child(div().flex_none().text_size(10.5).text_color(t.dim).child(g.kind ?? ""))
        .child(badge(g.status ?? "?", ...statusColor(g.status)))
        .child(div().flex_1()));
      const lines = g.cards.map((c, k) => {
        const cardFound = searchMatches([folder], { [folder]: { data: { rows: [c] } } }, query).length > 0;
        const line = archived(c)(box(h_flex()).id(`graph-card-${folder}|${c.id}`).cursor_pointer()
          .when(this.graphOpen[folder] === c.id, (el) => el.bg(t.raised))
          .when(k === g.cards.length - 1, (el) => el.border_b(1))
          .when(cardFound, (el) => el.bg(t.accent + "1f"))
          .hover((s) => s.bg(t.hover))
          .on_click((_e, cx) => select(c.id, cx))
          .child(div().flex_none().text_size(11.5).text_color(t.dim).child(c.id))
          .child(badge(statusLabel(c.status, readyOf(this.projects[folder]?.data?.tasks, c.id), g.kind) ?? "?", ...statusColor(c.status))))
          .child(title(c.id, c.title || c.id));
        return h_flex().w_full().flex_none().gap(6).child(past()).child(line);
      });
      return v_flex().id(`graph-${folder}|${g.id}`).w_full().flex_none().pb(4)
        .child(h_flex().w_full().flex_none().gap(6).child(h_flex().flex_none().h(ROW).children(cells)).child(head))
        .children(lines);
    };
    // The graph's children of the scroll area. Each row is one of them (scroll_to_item reaches
    // only direct children); `at` gets each row's index, by "folder|id".
    const graphBlocks = (at) => {
      const blocks = [];
      for (const f of shownFolders) {
        const gr = this.graphs[f], rows2 = gr?.data?.rows ?? [];
        const cols = Math.max(1, ...rows2.map((g) => Math.max((g.col ?? 0) + 1, ...[g.lanes_in, g.lanes_out].map((l) => (l ?? []).reduce((a, x, c) => (x != null ? c + 1 : a), 0)))));
        if (shownFolders.length > 1) blocks.push(div().mt(6).px(8).h(26).flex().items_center().text_size(11).text_color(t.dim)
          .when(Boolean(this.projects[f]?.data?.project?.path), (name) => name.tooltip(this.projects[f].data.project.path)).child(this.name(f)));
        if (gr?.error) blocks.push(div().mx(8).my(4).px(8).py(5).rounded(6).bg(t.ansi1 + "1f").text_size(11.5).text_color(t.ansi1).whitespace_normal().child(gr.error));
        else if (!gr) blocks.push(div().px(8).py(6).text_size(11.5).text_color(t.dim).child("Loading…"));
        else if (!rows2.length) blocks.push(div().px(8).py(6).text_size(12).text_color(t.dim).child("No tasks"));
        else {
          // The selected task's detail sits above the graph (decision 169): the list's opened-row content.
          const sel = this.graphOpen[f], g = sel == null ? null : graphCards(rows2).find((x) => x.id === sel);
          if (g) {
            const tasks = this.rowsOf(f), key = `${f}|${g.id}`;
            const task = tasks.find((x) => x.id === g.id) ?? g;
            const err = this.errors[key];
            blocks.push(v_flex().id(`graph-detail-${key}`).mx(8).mt(4).rounded(8).bg(t.raised)
              .child(h_flex().min_h(28).px(8).gap(7).items_center()
                .child(div().flex_none().text_size(11.5).text_color(t.dim).child(g.label ?? g.id))
                .child(div().flex_1().min_w(0).truncate().text_size(12.5).child(g.title || g.id))
                .child(badge(statusLabel(g.status, readyOf(tasks, g.id), g.role) ?? "?", ...statusColor(g.status)))
                .children(marksOf(task, `graph|${key}`))
                .when(Boolean(task.merge_test), (el) => el.child(badge(`test: ${task.merge_test}`, testColor(testState(task.merge_test))))))
              .when(task.status === "blocked", (el) => el.child(div().px(8).pb(5).pl(30).text_size(11.5).line_height("16px")
                .text_color(reasonOf(task) ? t.ansi3 : t.dim).whitespace_normal().child(reasonOf(task) || "no reason given")))
              .child(detail({ task, folder: f, tasks, project: this.projects[f]?.data?.project }, key))
              .when(Boolean(err), (el) => el.child(div().mx(8).mb(6).px(8).py(5).rounded(6).bg(t.ansi1 + "1f").text_size(11.5)
                .line_height("16px").text_color(t.ansi1).whitespace_normal().child(err))));
          }
          blocks.push(div().h(4).flex_none());
          rows2.forEach((x) => {
            // a set's block is also where each of its cards is
            for (const id of [x.id, ...(x.cards ?? []).map((c) => c.id)]) at.set(`${f}|${id}`, blocks.length);
            blocks.push(div().px(8).flex_none().child(graphRow(f, x, cols)));
          });
        }
      }
      return blocks;
    };

    // Footer: the queue process, disk space per machine, agent folders, cleanup.
    const footer = () => {
      const qf = this.queueFolder();
      const proj = showHere ? hereP?.data?.project : null;
      const machineRow = (m) => {
        const d = this.disk[m] ?? {}, c = this.clean[m];
        return v_flex().gap(2).pt(4)
          .child(h_flex().gap(6).items_center()
            .child(div().flex_1().min_w(0).truncate().text_size(11.5).text_color(t.foreground).child(m || "This computer"))
            .when(d.running === false, (el) => el.child(button(`dw-start-${m}`, "Start disk_watch", (cx) => this.startDiskWatch(m, cx))))
            .when(d.running === true, (el) => el.child(div().text_size(10.5).text_color(t.dim).child("disk_watch running")))
            .child(button(`clean-${m}`, c?.armed ? `Delete ${c.list.length} (${fmtSize(c.list.reduce((a, x) => a + x.bytes, 0))})` : "Clean temp files", (cx) => this.cleanTemp(m, cx), c?.armed ? t.ansi1 : null)))
          .when(Boolean(d.error), (el) => el.child(div().text_size(11).text_color(t.ansi1).whitespace_normal().child(d.error)))
          .children((d.volumes ?? []).map((v, i) => h_flex().id(`vol-${m}-${i}`).gap(6).text_size(11)
            .child(div().size(6).flex_none().rounded(3).bg(levelColor(v.level)))
            .child(div().flex_1().min_w(0).truncate().text_color(t.muted).child(v.path))
            .child(div().flex_none().text_color(levelColor(v.level)).child(`${v.free_gib} GiB free`))))
          .when(Boolean(d.usage), (el) => el.children(d.usage.map((u, i) => h_flex().id(`use-${m}-${i}`).gap(6).pl(12).text_size(11).text_color(t.dim)
            .child(div().flex_1().min_w(0).truncate().child(u.path)).child(div().flex_none().child(fmtSize(u.bytes))))))
          .when(Boolean(c?.armed), (el) => el.child(v_flex().pl(12).text_size(10.5).text_color(t.dim)
            .children(c.list.slice(0, 8).map((x, i) => h_flex().id(`cl-${m}-${i}`).gap(6).child(div().flex_1().min_w(0).truncate().child(x.path)).child(div().flex_none().child(fmtSize(x.bytes)))))
            .when(c.list.length > 8, (el) => el.child(div().child(`and ${c.list.length - 8} more`)))))
          .when(c && !c.armed, (el) => el.child(div().pl(12).text_size(10.5).text_color(t.dim).child("Nothing old enough to clean")));
      };
      return v_flex().flex_none().px(10).py(6).gap(4).border_t(1).border_color(t.border)
        .child(h_flex().id("footer-head").gap(6).items_center().cursor_pointer()
          .on_click((_e, cx) => {
            this.footerOpen = !this.footerOpen;
            if (this.footerOpen) cx.spawn(async (cx) => { await this.loadMachines(); await this.loadDisk(cx, true); });
            cx.notify();
          })
          .child(svg(`mods/workspace-chrome/chevron-${this.footerOpen ? "down" : "right"}.svg`).size(11).flex_none().text_color(t.dim))
          .child(div().flex_1().text_size(11.5).text_color(t.muted).child(proj ? `aq queue run is ${proj.running ? "running" : "not running"}${hereP.checkedAt ? ` · checked ${Math.max(0, Math.floor((Date.now() - hereP.checkedAt) / 1000))}s ago` : ""}` : "Queue and disks"))
          .when(Boolean(proj) && !proj.running, (el) => el.child(button("aq-ensure", "Start", (cx) => this.startQueue(this.here, cx), t.accent))))
        .when(Boolean(this.footerMsg), (el) => el.child(div().text_size(11).text_color(t.ansi1).whitespace_normal().child(this.footerMsg)))
        .when(this.footerOpen && Boolean(qf), (el) => el.child(v_flex().id("footer-body").max_h(260).overflow_y_scrollbar()
          .children(["", ...this.machines].map(machineRow))));
    };

    // Cards per day: a stacked bar per day, the tallest day's bar at full height.
    const cardsBlock = () => {
      const open = this.cardsOpen;
      // Another project's answer is not shown while this one's is read.
      const cs = this.cardStats?.folder === this.queueFolder() ? this.cardStats : null;
      const days = cs?.days ?? [];
      const BAR = 84;
      const count = (day, k) => Math.max(0, Number(day[k]) || 0);
      const total = (day) => CARD_PARTS.reduce((a, [k]) => a + count(day, k), 0);
      const max = Math.max(1, ...days.map(total));
      const bar = (day) => {
        const date = String(day.date ?? ""), sum = total(day);
        return v_flex().id(`cards-day-${date}`).flex_1().min_w(0).items_center().gap(2).rounded(5)
          .hover((s) => s.bg(t.hover))
          .tooltip([date, ...CARD_PARTS.map(([k, label]) => `${label}: ${count(day, k)}`), `Total: ${sum}`].join("\n"))
          .child(div().text_size(10).text_color(t.muted).child(String(sum)))
          .child(v_flex().w(22).h(BAR).justify_end()
            // Top to bottom, so the first part is at the bottom; a part that isn't zero stays visible.
            .children(CARD_PARTS.filter(([k]) => count(day, k) > 0).reverse()
              .map(([k, , state]) => div().w(22).flex_none().h(Math.max(2, Math.round(count(day, k) / max * BAR))).bg(statusColor(state)[0]))))
          .child(div().text_size(10).text_color(t.dim).child(date.slice(5)));
      };
      return v_flex().flex_none().px(10).py(6).gap(4).border_t(1).border_color(t.border)
        .child(h_flex().id("cards-head").gap(6).items_center().cursor_pointer()
          .on_click((_e, cx) => {
            this.cardsOpen = !this.cardsOpen;
            if (this.cardsOpen) cx.spawn(async (cx) => this.loadCardStats(cx));
            cx.notify();
          })
          .child(svg(`mods/workspace-chrome/chevron-${open ? "down" : "right"}.svg`).size(11).flex_none().text_color(t.dim))
          .child(div().flex_1().text_size(11.5).text_color(t.muted).child("Cards per day"))
          .when(open && !showHere && Boolean(this.queueFolder()), (el) => el.child(div().flex_none().max_w(120).truncate().text_size(10.5).text_color(t.dim).child(this.name(this.queueFolder())))))
        .when(open && Boolean(cs?.error), (el) => el.child(div().text_size(11).text_color(t.ansi1).whitespace_normal().child(cs.error)))
        .when(open && !cs, (el) => el.child(div().text_size(11).text_color(t.dim).child("Loading…")))
        .when(open && days.length > 0, (el) => el
          .child(h_flex().gap(2).items_end().children(days.map(bar)))
          .child(h_flex().flex_wrap().gap(8).items_center().justify_center()
            .children(CARD_PARTS.map(([k, label, state]) => h_flex().id(`cards-legend-${k}`).gap(4).items_center()
              .child(div().size(8).flex_none().rounded(2).bg(statusColor(state)[0]))
              .child(div().text_size(10).text_color(t.dim).child(label))))));
    };

    // The cost curve of the usage by role: a line a role and a heavier one for the total, on one
    // scale, an interval's costs in the tooltip of its column, the range's amounts in the legend.
    const curveBlock = (data) => {
      const view = curveView(data);
      const note = () => div().flex_none().text_size(10).text_color(t.dim).whitespace_normal();
      const box = v_flex().id("role-curve").flex_none().gap(3);
      if (!view) return box.child(note().child("Cost curve unavailable: update aq"));
      const paint = (line) => {
        const path = linePath(line.values, view.max, line.width);
        return path ? [window.paint_path(path, t[line.color]).absolute().top_0().left_0().size_full()] : [];
      };
      return box
        .when(view.tips.length === 0, (el) => el.child(note().child("No dated usage to plot")))
        .when(view.tips.length > 0, (el) => el
          .child(h_flex().id("role-curve-scale").justify_between().gap(6).child(note().child(view.scale)).child(note().child(`top ${fmtCost(view.max)}`)))
          .child(div().id("role-chart").relative().w_full().h(CHART_H).flex_none().border_b(1).border_color(t.border)
            .children(view.lines.flatMap(paint))
            .child(h_flex().absolute().top_0().left_0().size_full().children(view.tips.map((tip, i) => div().id(`role-at-${i}`)
              .flex_1().min_w(0).h_full().hover((s) => s.bg(t.foreground + "14")).tooltip(tip)))))
          .child(h_flex().id("role-curve-ends").justify_between().gap(6).child(note().child(view.from)).child(note().child(view.to)))
          .when(Boolean(view.partial), (el2) => el2.child(note().child(view.partial))))
        .child(h_flex().id("role-legend").flex_wrap().gap(8).items_center().children(view.legend.map((entry) => h_flex().id(`role-legend-${entry.name}`).gap(4).items_center()
          .child(div().w(10).h(entry.name === "Total" ? 4 : 2).flex_none().bg(t[entry.color]))
          .child(div().text_size(10).text_color(t.muted).child(`${entry.name} ${entry.amount}`)))))
        .when(Boolean(view.undated), (el) => el.child(note().child(view.undated)));
    };

    // Usage by role: a row per role (share of the queue's cost, and its cost), its models under it.
    const roleBlock = () => {
      // Another project's answer is not shown while this one's is read.
      const ru = this.roleUsage?.folder === this.queueFolder() ? this.roleUsage : null;
      const data = ru?.data, roles = roleRows(data);
      const open = this.roleOpen;
      return v_flex().flex_initial().min_h(0).px(10).py(6).gap(4).border_t(1).border_color(t.border)
        .child(h_flex().id("role-head").flex_none().gap(6).items_center().cursor_pointer()
          .on_click((_e, cx) => {
            this.roleOpen = !this.roleOpen;
            if (this.roleOpen) cx.spawn(async (cx) => this.loadRoleUsage(cx));
            cx.notify();
          })
          .child(svg(`mods/workspace-chrome/chevron-${open ? "down" : "right"}.svg`).size(11).flex_none().text_color(t.dim))
          .child(div().flex_1().text_size(11.5).text_color(t.muted).child("Usage by role")))
        .when(open, (el) => el.child(h_flex().id("role-ranges").flex_none().flex_wrap().gap(4)
          .children(ROLE_RANGES.map(([key, label]) => button(`role-range-${key}`, label, (cx) => this.setRoleRange(key, cx), this.roleRange === key ? t.accent : null)))
          .child(button("role-chart-toggle", "Show cost curve", () => {
            this.roleChart = !this.roleChart;
            this.roleScroll.scroll_to_item(0);
          }, this.roleChart ? t.accent : null))))
        .when(open && Boolean(ru?.error), (el) => el.child(div().text_size(11).text_color(t.ansi1).whitespace_normal().child(ru.error)))
        .when(open && !ru, (el) => el.child(div().text_size(11).text_color(t.dim).child("Loading…")))
        .when(open && Boolean(data) && roles.length === 0, (el) => el.child(div().text_size(11).text_color(t.dim).child("No sessions")))
        // Only the viewport shrinks. Its children keep their full height and overflow it.
        .when(open && roles.length > 0, (el) => el.child(v_flex().id("role-body").flex_initial().min_h(0).max_h(260)
          .overflow_y_scrollbar().track_scroll(this.roleScroll).gap(3)
          // Inside the viewport, so the chart can't keep the last role or model out of reach.
          .when(this.roleChart, (el2) => el2.child(curveBlock(data)))
          .children(roles.map((r) => v_flex().id(`role-${r.role}`).flex_none().gap(1)
            .child(h_flex().id(`role-row-${r.role}`).flex_none().gap(6).text_size(11.5)
              .when(Boolean(r.tip), (el) => el.tooltip(r.tip))
              .child(div().flex_1().min_w(0).truncate().text_color(t.foreground).child(r.name))
              .child(div().flex_none().text_color(t.dim).child(r.output))
              .when(r.cost !== null, (el) => el.child(div().flex_none().text_color(t.muted).child(r.cost)))
              .child(div().flex_none().w(44).text_color(t.accent).child(r.percent)))
            .children(r.models.map((m) => div().id(`role-${r.role}-${m.model}`).flex_none().pl(12).truncate().text_size(10.5).text_color(t.dim)
              .tooltip(m.tip)
              .child(m.line)))))))
        .when(open && roles.some((r) => r.cost !== null), (el) => el.child(div().flex_none().text_size(10.5).text_color(t.dim).child("Costs are at list price")))
        .when(open && Boolean(data?.cache_write_cost_may_be_low), (el) => el.child(div().flex_none().text_size(10.5).text_color(t.dim).whitespace_normal()
          .child("Cache-write cost may be too low: some cache writes did not say which are kept for 1 hour")));
    };

    // The notices (version, jam, slot setup, design notes, merge tests): { rank, key, short (its part of the folded
    // line), color, body }, the most urgent first.
    const named = (f) => (this.mode === "all" ? `${this.name(f)}: ` : "");
    const notice = (key) => v_flex().id(key).flex_none().px(10).py(5).gap(2).rounded(6).text_size(11.5).line_height("16px");
    const noticesOf = (folders) => folders.flatMap((f) => {
      const data = this.projects[f]?.data;
      if (!data) return [];
      const list = [];
      // Decision 196: a project whose aq has another `cli` than this panel; none counts as older.
      if (data.cli !== CLI) {
        const versions = `(cli ${data.cli ?? "none"}, panel ${CLI})`;
        list.push({ rank: NOTICE_RANK.cli, short: `${named(f)}${data.cli > CLI ? "panel" : "aq"} is out of date`, color: t.ansi1,
          body: notice(`cli-${f}`).bg(t.ansi1 + "1f").font_semibold().text_color(t.ansi1).whitespace_normal()
            .child(`⚠ ${named(f)}${data.cli > CLI
              ? `Panel is out of date for aq ${versions}: restart Herdr; if this stays, update herdr-over9k`
              : `aq is out of date for this panel ${versions}: update aq`}`) });
      }
      // Decision 194: `jam` is null unless the queue is jammed.
      const { jam, tasks } = data;
      if (jam) {
        list.push({ rank: NOTICE_RANK.jam, short: `${named(f)}jammed for ${jam.minutes} min`, color: t.ansi1,
          body: notice(`jam-${f}`).gap(4).bg(t.ansi1 + "1f")
            .child(div().font_semibold().text_color(t.ansi1).whitespace_normal().child(`⚠ ${named(f)}Queue jammed for ${jam.minutes} min`))
            .children((jam.roots ?? []).map((root, i) => {
              const task = (tasks ?? []).find((x) => x.id === root.task);
              return div().id(`jam-${f}-${i}`).whitespace_normal().text_color(t.foreground)
                .child(`${task ? shownId(task) : root.task} · ${statusLabel(root.status, task?.ready)} · holds up ${root.count}${root.holds?.length ? ` (${root.holds.join(", ")})` : ""} · ${root.release}`);
            })) });
      }
      // Decision 202: each machine with slots that are not set up, why, and the command to run.
      for (const m of data.slot_setup ?? []) {
        list.push({ rank: NOTICE_RANK.setup, short: `${named(f)}slots not set up on ${m.machine}`, color: t.ansi3,
          body: notice(`setup-${f}-${m.machine}`).bg(t.ansi3 + "1f")
            .child(div().font_semibold().text_color(t.ansi3).whitespace_normal().child(`⚠ ${named(f)}Slots not set up on ${m.machine}`))
            .children((m.slots ?? []).map((s, i) => div().id(`setup-${f}-${m.machine}-${i}`).whitespace_normal().child(`${s.slot}: ${s.why}`)))
            .child(div().text_color(t.muted).whitespace_normal().child(`Run: ${m.command}`)) });
      }
      // Decision 409: each machine without `terminal_muxer`, which takes no new work, with the key and its values. It is
      // about the config only: a closed Herdr window or a machine that does not answer is no warning here.
      const unset = data.project?.config_warnings ?? [];
      if (unset.length) {
        const values = (w) => (w.values ?? []).map((v) => `"${v}"`).join(" or ");
        list.push({ rank: NOTICE_RANK.config, short: `${named(f)}not ready: ${unset.map((w) => w.machine).join(", ")} (set terminal_muxer to ${values(unset[0])})`, color: t.ansi3,
          body: notice(`config-${f}`).bg(t.ansi3 + "1f")
            .child(div().font_semibold().text_color(t.ansi3).whitespace_normal().child(`⚠ ${named(f)}Not ready for new work: terminal_muxer is not set`))
            .children(unset.map((w) => div().id(`config-${f}-${w.machine}`).whitespace_normal().child(`${w.machine}: set ${w.key} to ${values(w)}`))) });
      }
      // Decision 289: why the design notes of the project are not watched.
      const design = data.project?.design_notes_warning;
      if (design) {
        list.push({ rank: NOTICE_RANK.design, short: `${named(f)}design notes not watched`, color: t.ansi3,
          body: notice(`design-${f}`).bg(t.ansi3 + "1f").text_color(t.ansi3).whitespace_normal().child(`⚠ ${named(f)}${design.text}`) });
      }
      // Decision 397: merge tests that could run in the unittest wrapper and do not. An older aq sends no field.
      const wrapper = data.project?.unittest_wrapper_warning;
      if (wrapper) {
        list.push({ rank: NOTICE_RANK.design, short: `${named(f)}unittest wrapper off`, color: t.ansi3,
          body: notice(`unittest-${f}`).bg(t.ansi3 + "1f").text_color(t.ansi3).whitespace_normal().child(`⚠ ${named(f)}${wrapper.text}`) });
      }
      // Decisions 243 and 292: the active design maintenance run. An older aq sends no `design_maintenance`.
      const run = data.design_maintenance;
      if (run) {
        const waits = { user: "waits for your answer", stuck: "stuck", recovery: "recovering", work: "working" };
        const said = waits[run.waiting_for] ?? run.waiting_for, quiet = run.waiting_for === "work";
        const lines = [`round ${run.round}, revision ${run.revision}`,
          `scope: ${run.scope.length ? run.scope.join(", ") : "the whole design folder"}`,
          `next: ${run.owner || "nobody"}: ${run.phase}`,
          ...Object.values(run.workers).map((w) => `${w.assignment}: terminal ${w.terminal || "none"}`),
          ...run.questions.map((q) => `${q.id}: reply in terminal ${q.terminal}`),
          ...(run.problem ? [`problem: ${run.problem}`] : [])];
        list.push({ rank: NOTICE_RANK.design, short: `${named(f)}design maintenance ${said}`, color: quiet ? t.border : t.ansi3,
          body: notice(`maintenance-${f}`).bg((quiet ? t.border : t.ansi3) + "1f")
            .child(div().font_semibold().whitespace_normal().child(`${named(f)}Design maintenance ${run.run}: ${said}`))
            .children(lines.map((line, i) => div().id(`maintenance-${f}-${i}`).whitespace_normal().child(line))) });
      }
      // Decision 208: the last merge test of each integration branch itself.
      for (const test of data.merge_test ?? []) {
        const state = testState(test.state);
        list.push({ rank: NOTICE_RANK[`test-${state}`], short: `${named(f)}merge test ${test.branch} ${state}`, color: state === "failed" ? t.ansi1 : t.border,
          body: notice(`test-${f}-${test.branch}`).when(state === "failed", (el) => el.bg(t.ansi1 + "1f"))
            .child(h_flex().gap(6).items_center()
              .when(state === "running", (el) => el.child(dot()))
              .child(div().flex_1().min_w(0).truncate().text_color(t.muted).child(`${named(f)}merge test · ${test.branch} @${shortId(test.commit)}`))
              .child(div().flex_none().text_color(testColor(state)).child(String(test.state))))
            .when(Boolean(test.progress), (el) => el.child(testProgress(test.progress)))
            .when(state === "failed" && Boolean(test.output), (el) => el.child(div().text_size(10.5).text_color(t.dim).whitespace_normal().child(`output: ${test.output}`))) });
      }
      return list;
    }).sort((a, b) => a.rank - b.rank);
    const notices = noticesOf(shownFolders);
    // One box; with more than one notice it is one line until clicked. It scrolls with overflow_y_scroll:
    // the wrapper overflow_y_scrollbar puts around its element takes a share of the panel's free height.
    const noticesBox = () => {
      const many = notices.length > 1, open = !many || this.noticesOpen;
      return v_flex().id("notices").flex_none().mx(8).mt(8).p(2).gap(3).rounded(8).border_1().border_color(notices[0].color)
        .when(many, (el) => el.child(h_flex().id("notices-head").flex_none().gap(6).px(8).py(3).items_center().rounded(6).cursor_pointer()
          .text_size(11.5).hover((s) => s.bg(t.hover))
          .on_click((_e, cx) => { this.noticesOpen = !this.noticesOpen; cx.notify(); })
          .child(svg(`mods/workspace-chrome/chevron-${open ? "down" : "right"}.svg`).size(11).flex_none().text_color(t.dim))
          .child(div().flex_1().min_w(0).truncate().text_color(t.foreground)
            .child(open ? `${notices.length} notices` : `${notices.length} notices: ${notices.map((n) => n.short).join(" · ")}`))))
        .when(open, (el) => el.child(v_flex().id("notices-body").flex_none().max_h(240).overflow_y_scroll().gap(3).children(notices.map((n) => n.body))));
    };

    // The assignments a worker left unfinished (decisions 351 and 354): each with Resume and Replace next to it.
    // Both are disabled while a choice runs (`this.busy`, and `state` in the status once the daemon has taken it), so a
    // second click does nothing and neither does one after a refresh; a failure shows its error and they come back. An
    // older aq sends no `recoveries`.
    const recoveryRow = ([f, r]) => {
      const key = `${f}|${r.id}`, running = this.busy.has(key) || r.state !== "pending";
      const choice = (name, label) => {
        const info = r.choices.find((c) => c.choice === name) ?? {};
        const off = running || info.available === false;
        return button(`recover-${name}-${key}`, off && this.busy.has(key) ? "Running…" : label, (cx) => {
          if (!off) this.chooseAgent(f, name === "new" ? "replace" : "resume", r.id, cx);
        }, off ? t.dim : t.accent);
      };
      const resume = r.choices.find((c) => c.choice === "resume") ?? {};
      return v_flex().id(`recovery-${key}`).flex_none().px(10).py(5).gap(2).rounded(6).text_size(11.5).line_height("16px")
        .child(h_flex().flex_wrap().gap(6).items_center()
          .child(div().flex_none().font_semibold().child(`${named(f)}${r.id}`))
          .child(badge("ended", t.ansi3))
          .child(div().text_color(t.dim).child(`${r.role} · ${r.ident}${r.machine ? ` · ${r.machine}` : ""}`)))
        .child(div().whitespace_normal().child(`terminal ${r.terminal} ended, not handed in: ${r.unfinished.join(", ")}`))
        .child(h_flex().flex_wrap().gap(6).items_center().child(choice("resume", "Resume")).child(choice("new", "Replace"))
          .when(r.state === "working", (el) => el.child(div().text_color(t.dim).child("carrying out the choice…"))))
        .child(div().text_color(t.muted).whitespace_normal().child("Resume continues the same session. Replace uses a fresh session for the unfinished work."))
        .when(resume.available === false && r.state === "pending", (el) => el.child(div().text_color(t.muted).whitespace_normal().child(`Resume is not available: ${resume.reason}`)))
        .when(Boolean(r.error), (el) => el.child(div().text_color(t.ansi3).whitespace_normal().child(`last try failed: ${r.error}`)))
        .when(Boolean(this.errors[key]), (el) => el.child(div().text_color(t.ansi1).whitespace_normal().child(this.errors[key])));
    };
    // The choices stand next to what was interrupted: under the stages of its task set and in the open row of its task.
    // The box at the top lists only the interruptions of what the status does not list.
    const recoveriesAt = (folder, ident) => (this.projects[folder]?.data?.recoveries ?? []).filter((r) => r.ident === ident)
      .map((r) => recoveryRow([folder, r]));
    const placed = (f, ident) => (listData(f)?.tasks ?? []).some((x) => x.id === ident) || (this.projects[f]?.data?.sets ?? []).some((x) => x.id === ident);
    const recovering = shownFolders.flatMap((f) => (this.projects[f]?.data?.recoveries ?? []).filter((r) => !placed(f, r.ident)).map((r) => [f, r]));
    const recoveriesBox = () => v_flex().id("recoveries").flex_none().mx(8).mt(8).p(2).gap(3).rounded(8).border_1().border_color(t.ansi3)
      .child(h_flex().id("recoveries-head").flex_none().gap(6).px(8).py(3).items_center().text_size(11.5)
        .child(div().flex_1().child(`Workers ended, waiting for your choice: ${recovering.length}`)))
      .child(v_flex().id("recoveries-body").flex_none().max_h(240).overflow_y_scroll().gap(3).children(recovering.map(recoveryRow)));

    // What workers asked the user (decisions 301 and 302), over the notices. The answer is given in the terminal named;
    // the message is plain text. An older aq sends no `questions`.
    const questionStates = { pending: ["Pending", t.ansi3], addressing: ["Addressing", t.ansi4], resolved: ["Resolved", t.dim] };
    const questionRow = ([f, q]) => {
      const key = `${f}|question-${q.id}`, open = q.state !== "resolved", [word, color] = questionStates[q.state] ?? [q.state, t.muted];
      const what = this.busy.has(key) ? "Running…" : q.state === "pending" ? "Address" : "Go to terminal";
      return v_flex().id(key).flex_none().px(10).py(5).gap(2).rounded(6).text_size(11.5).line_height("16px")
        .child(h_flex().flex_wrap().gap(6).items_center()
          .child(div().flex_none().font_semibold().child(`${named(f)}${q.id}`))
          .child(badge(word, color))
          .child(div().text_color(t.dim).child([q.role, q.task, q.assignment].filter(Boolean).join(" ")))
          .when(!q.current, (el) => el.child(div().text_color(t.dim).child("its work ended")))
          .when(open && q.worker_gone, (el) => el.child(badge("worker replaced", t.ansi3)))
          .child(div().flex_1())
          .when(open, (el) => el.child(button(`address-${f}|${q.id}`, what, (cx) => this.addressQuestion(f, q, cx), t.accent))))
        .child(div().whitespace_normal().child(q.message))
        .when(open, (el) => el.child(div().text_color(t.muted).whitespace_normal().child(`reply in terminal ${q.terminal}`)))
        .when(open && Boolean(q.problem), (el) => el.child(div().text_color(t.ansi3).whitespace_normal().child(q.problem)))
        .when(Boolean(this.errors[key]), (el) => el.child(div().text_color(t.ansi1).whitespace_normal().child(this.errors[key])));
    };
    // The status counts the answered questions of the last day, and their words are read when they are opened. An aq
    // without the summary has them among the items.
    const asked = shownFolders.flatMap((f) => (this.projects[f]?.data?.questions?.items ?? []).map((q) => [f, q]));
    const resolved = shownFolders.reduce((n, f) => n + (this.projects[f]?.data?.questions?.answered
      ?? asked.filter(([folder, q]) => folder === f && q.state === "resolved").length), 0);
    const questionsBox = () => {
      const open = asked.filter(([, q]) => q.state !== "resolved");
      const done = [...asked.filter(([, q]) => q.state === "resolved"), ...shownFolders.flatMap((f) =>
        (this.projects[f]?.data?.questions?.answered > 0 ? this.answered?.[f] ?? [] : []).map((q) => [f, q]))];
      const waiting = shownFolders.reduce((n, f) => n + (this.projects[f]?.data?.questions?.outstanding ?? 0), 0);
      return v_flex().id("questions").flex_none().mx(8).mt(8).p(2).gap(3).rounded(8).border_1().border_color(waiting ? t.ansi3 : t.border)
        .child(h_flex().id("questions-head").flex_none().gap(6).px(8).py(3).items_center().text_size(11.5)
          .child(div().flex_1().child(`Questions for you, open: ${waiting}`))
          .when(resolved > 0, (el) => el.child(button("questions-done", `Resolved ${resolved}`, (cx) => {
            this.answeredOpen = !this.answeredOpen;
            // nothing to read from an aq that lists them in its status
            if (this.answeredOpen && shownFolders.some((f) => this.projects[f]?.data?.questions?.answered > 0)) cx.spawn(async (cx) => this.loadAnswered(cx));
          }, this.answeredOpen ? t.accent : undefined))))
        .child(v_flex().id("questions-body").flex_none().max_h(240).overflow_y_scroll().gap(3)
          .children([...open, ...(this.answeredOpen ? done : [])].map(questionRow)));
    };

    // The queue's goal with its buttons, as on the web page (decision 243); `line` is `goalLine` of it, null with none.
    const goalBlock = (folder, goal, line) => {
      const editing = this.goalForm?.folder === folder;
      const box = (input) => input.h(22).px(6).rounded(5).bg(t.raised).text_size(11.5).text_color(t.foreground);
      return v_flex().id("header-goal").px(14).pb(8).gap(3)
        .child(div().text_size(11.5).line_height("16px").whitespace_normal().child(line ? `goal: ${line.text}` : "goal: not set"))
        .when(Boolean(line), (el) => el.child(h_flex().flex_wrap().gap(6).items_center().text_size(10.5).text_color(t.dim)
          .child(badge(line.state, goal.state === "active" ? t.ansi2 : t.ansi3))
          .child(div().child(line.every))))
        .when(!editing, (el) => el.child(h_flex().id("goal-buttons").flex_wrap().gap(6).items_center()
          .when(!line, (x) => x.child(button("goal-set", "Set", (cx) => this.openGoalForm(folder, null, cx))))
          .when(Boolean(line), (x) => x
            .child(button("goal-edit", "Edit", (cx) => this.openGoalForm(folder, goal, cx)))
            .when(goal?.state === "paused", (y) => y.child(button("goal-resume", "Resume", (cx) => this.setOption(folder, ["queue", "goal", "--resume"], cx, "goal"))))
            .child(button("goal-cancel", this.goalArmed ? "Click again to cancel the goal" : "Cancel goal", (cx) => this.cancelGoal(folder, cx), this.goalArmed ? t.ansi3 : undefined)))))
        .when(editing, (el) => el.child(v_flex().id("goal-form").gap(4)
          .child(box(Input.new(this.goalText).w_full()))
          .child(h_flex().flex_wrap().gap(6).items_center().text_size(10.5).text_color(t.dim)
            .child(div().child("Remind every"))
            .child(box(Input.new(this.goalInterval).w(56)))
            .child(div().child("min"))
            .child(button("goal-save", "Save", (cx) => this.saveGoal(cx), t.accent))
            .child(button("goal-form-cancel", "Cancel", (cx) => this.closeGoalForm(cx))))));
    };
    // A button, or while it is not `enabled` its greyed label, which does nothing.
    const choice = (id, label, enabled, fn, color) => (enabled ? button(id, label, fn, color)
      : div().id(id).h(22).px(8).flex_none().flex().items_center().rounded(5).border_1()
        .border_color(t.border).text_size(11.5).text_color(t.dim).child(label));
    // Decision 494: the user's inbox, `unread` automatic merges, folded until a click.
    const mergesBlock = (folder, unread) => {
      const { rows, error } = this.merges[folder] ?? {}, acting = this.busy.has(`${folder}|merges`);
      const newest = Math.max(0, ...(rows ?? []).filter((m) => !m.read_at).map((m) => m.id));
      const notice = (m) => v_flex().id(`merge-notice-${m.id}`).gap(1)
        .child(h_flex().flex_wrap().gap(6).items_center().text_size(10.5).text_color(t.dim)
          .child(div().child(`#${m.id} · ${m.time} · ${m.set_id} · ${m.merge.branch} · ${m.merge.commit}`))
          .child(m.read_at ? div().child(`read ${m.read_at}`)
            : choice(`merges-read-${m.id}`, "Mark as read", !acting, (cx) => this.markMergesRead(folder, m.id, false, cx))))
        .children(m.merge.cards.map((c) => div().text_color(t.foreground).whitespace_normal().child(`${c.task_id} ${c.title}`)));
      return v_flex().id("user-inbox").px(14).pb(8).gap(6)
        .child(h_flex().flex_wrap().gap(4).items_center().text_size(11.5)
          .child(tab("merges", `your inbox: automatic merges · ${unread} unread`, this.mergesOpen, (cx) => this.showMerges(!this.mergesOpen, false, cx)))
          .when(this.mergesOpen, (el) => el
            .child(tab("merges-history", "History", this.mergesHistory, (cx) => this.showMerges(true, !this.mergesHistory, cx)))
            .child(choice("merges-read-all", "Mark all as read", newest > 0 && !acting, (cx) => this.markMergesRead(folder, newest, true, cx), t.accent))))
        .when(this.mergesOpen && Boolean(error), (el) => el.child(div().id("merges-error").text_size(11.5).text_color(t.ansi1).whitespace_normal().child(error)))
        .when(this.mergesOpen && !(error && !rows), (el) => el.child(v_flex().id("merges-list").flex_none().max_h(240).overflow_y_scroll().track_scroll(this.mergesScroll)
          .px(8).py(6).gap(6).rounded(6).bg(t.raised).text_size(11.5).line_height("16px")
          .children(rows?.length ? rows.map(notice) : [div().text_color(t.dim).child(!rows ? "Loading…" : this.mergesHistory ? "No automatic merges" : "No unread merges")])));
    };
    // Decision 213: the auto_messages switch and the messages for design that wait, a line of the header. `asks`: whether
    // ask_user is on, undefined with an older aq.
    const messagesBlock = (folder, msgs, on, asks) => {
      const isOpen = (kind) => this.openKinds.has(`${folder}|${kind}`);
      // with no message there is nothing to send or dismiss: the button is greyed out and does nothing
      const acting = this.busy.has(`${folder}|messages`);
      const act = (action, label, color) => choice(`messages-${action}`, label, msgs.count > 0 && !acting,
        (cx) => this.actOnMessages(folder, action, null, cx), color);
      const opened = msgs?.kinds.filter(([kind]) => isOpen(kind)) ?? [];
      // an aq whose status has the messages themselves knows no selection
      const canPick = Boolean(msgs) && !Array.isArray(this.projects[folder].data.messages.waiting);
      const picked = this.pickedMessages.folder === folder ? this.pickedMessages.ids : new Set();
      const actPicked = (action, label, color) => choice(`messages-${action}-picked`, `${label} ${picked.size}`, picked.size > 0 && !acting,
        (cx) => this.actOnMessages(folder, action, [...picked], cx), color);
      const shown = opened.flatMap(([, , list]) => (list ?? []).map((m) => m.id));
      const pickedOf = (list) => (list ?? []).filter((m) => picked.has(m.id)).length;
      const messageHead = (kind, m) => {
        const text = [kind, canPick && `#${m.id}`, m?.time].filter(Boolean).join(" · ");
        if (!canPick) return div().text_size(10.5).text_color(t.dim).child(text);
        const on = picked.has(m.id);
        return Checkbox.new(`message-pick-${m.id}`).checked(on).accessibility_label(`Select message ${m.id}`).flex().items_center().gap(6).cursor_pointer()
          .text_size(10.5).text_color(on ? t.foreground : t.dim)
          .on_change((checked, cx) => this.pickMessages([m.id], checked, cx))
          .child(div().size(13).flex_none().flex().items_center().justify_center().rounded(3).border_1().border_color(on ? t.accent : t.muted)
            .text_color(t.accent).child(on ? "✓" : ""))
          .child(div().child(text));
      };
      const supported = this.designSupported(folder);
      const focus = focused();
      const choosing = this.designChoice?.folder === folder ? this.designChoice : null;
      const source = focus?.pane || focus?.terminal ? this.designSource(focus) : this.designPress?.source ?? choosing?.source;
      const target = this.designTarget(source, folder);
      const busy = this.busy.has(`${folder}|${DESIGN_TERMINAL}`);
      const enabled = supported && Boolean(target) && !busy && !this.ask;
      const setDesign = div().id("set-design-terminal").h(22).px(8).flex_none().flex().items_center().rounded(5)
        .border_1().border_color(t.border).text_color(enabled ? t.foreground : t.dim)
        .when(enabled, (el) => el.cursor_pointer().hover((s) => s.bg(t.hover))
          .on_mouse_down("left", (_e, cx) => {
            cx.stop_propagation();
            this.designPress = null;
            const now = this.designTarget(this.designSource(focused()), folder);
            if (this.sameDesignSource(now, target)) {
              this.designPress = { folder, source: now };
            }
          })
          .on_click((_e, cx) => {
            cx.stop_propagation();
            const press = this.designPress;
            this.designPress = null;
            if (press?.folder === folder && this.sameDesignSource(press.source, target) &&
                !this.ask && !this.busy.has(`${folder}|${DESIGN_TERMINAL}`)) {
              this.pressDesignTerminal(folder, press.source, cx);
            }
            cx.notify();
          }))
        .child(`set_design_terminal · ${target?.address ?? "no target"}`);
      const registered = supported ? this.projects[folder].data.project.design_terminal || "unset" : "unsupported by aq";
      const candidates = this.designCandidates(folder);
      const paired = candidates?.find((c) => c.selected);
      // which session takes the messages, else how to pair one; with no design terminal, the sole session a click pairs
      const pairing = !candidates ? null
        : paired ? `paired: ${paired.code} ${paired.agent}`
          : this.projects[folder].data.project.design_terminal ? "not paired, so no session takes messages: select its pane and click set_design_terminal"
            : candidates.length === 1 ? `a click pairs ${candidates[0].code} ${candidates[0].agent}` : null;
      const choices = choosing && v_flex().id("design-candidates").flex_none().max_h(160).overflow_y_scroll().track_scroll(this.designScroll)
        .px(8).py(6).gap(4).rounded(6).bg(t.raised).text_size(11.5)
        .child(h_flex().gap(6).items_center()
          .child(div().flex_1().text_color(t.dim).child(`pair ${choosing.source.address} with`))
          .child(button("design-cancel", "Cancel", () => { this.designChoice = null; })))
        .children((candidates ?? []).map((c) => button(`design-candidate-${c.code}`,
          `${c.code} · ${c.agent} · registered ${fmtTime(c.registered)}${c.selected ? " · paired" : ""}`,
          (cx) => this.chooseDesignSession(c.code, cx), t.accent)));
      return v_flex().px(14).pb(8).gap(6)
        .child(h_flex().id("messages-line").flex_wrap().gap(4).items_center().text_size(11.5)
          .when(Boolean(msgs), (el) => el.child(toggle("auto-messages-toggle", "auto_messages", on, (cx) => this.setOption(folder, ["queue", "set", "auto_messages", on ? "off" : "on"], cx, "messages"))))
          .when(asks !== undefined, (el) => el.child(toggle("ask-user-toggle", "ask_user", Boolean(asks), (cx) => this.setOption(folder, ["queue", "set", "ask_user", asks ? "off" : "on"], cx, "messages"))))
          .child(setDesign)
          .child(div().text_size(10.5).text_color(t.dim).child(`registered: ${registered}`))
          .when(Boolean(pairing), (el) => el.child(div().id("design-pairing").text_size(10.5).text_color(t.dim).child(pairing)))
          .when(Boolean(msgs), (el) => el
          .child(div().pr(2).text_size(10.5).text_color(t.dim).child(`messages for design ${msgs.count}`))
          .child(div().id("messages-sent").text_size(10.5).text_color(t.dim).child(`sent, awaiting receipt: ${msgs.sent}`))
          .children(msgs.kinds.map(([kind, n, list]) => tab(`messages-kind-${kind}`, `${kind} ${n}${pickedOf(list) ? ` · ${pickedOf(list)} selected` : ""}`, isOpen(kind), (cx) => {
            const key = `${folder}|${kind}`;
            if (!this.openKinds.delete(key)) { this.openKinds.add(key); cx.spawn(async (cx) => this.loadInbox(cx)); }
          })))
          .child(act("send", "Send all", t.accent))
          .child(act("dismiss", "Dismiss all"))))
        .when(Boolean(choices), (el) => el.child(choices))
        // overflow_y_scroll and flex_none, as in noticesBox: the box keeps its height and scrolls by itself
        .when(opened.length > 0, (el) => el.child(v_flex().id("messages-texts").flex_none().max_h(240).overflow_y_scroll().track_scroll(this.inboxScroll).px(8).py(6).gap(6).rounded(6).bg(t.raised)
          .text_size(11.5).line_height("16px")
          .children(opened.flatMap(([kind, , list]) => (list ?? [null]).map((m, i) => (list === null
            ? div().id(`messages-text-${kind}-loading`).text_color(t.dim).child("Loading…")
            : v_flex().id(`messages-text-${kind}-${m?.id ?? i}`).gap(1)
              .child(messageHead(kind, m))
              .child(div().text_color(t.foreground).whitespace_normal().child(String(m?.text ?? "")))))))))
        .when(canPick && this.pickedMessages.folder === folder && this.pickedMessages.gone > 0, (el) => el.child(div().id("messages-gone").text_size(10.5).text_color(t.ansi3)
          .child(`${this.pickedMessages.gone} selected no longer wait: sent, dismissed or delivered`)))
        .when(canPick && (opened.length > 0 || picked.size > 0), (el) => el.child(h_flex().id("messages-selected").flex_wrap().gap(4).items_center().text_size(11.5)
          .child(choice("messages-pick-all", "Select all shown", shown.length > 0, (cx) => this.pickMessages(shown, true, cx)))
          .child(choice("messages-pick-none", "Clear", picked.size > 0, (cx) => this.pickMessages([...picked], false, cx)))
          .child(actPicked("send", "Send selected", t.accent))
          .child(actPicked("dismiss", "Dismiss selected"))));
    };
    const msgs = headP ? messagesOf(hereP.data, this.inbox?.[this.here] ?? null) : null;

    // Decisions 435 to 437: the active debt scan of each shown project, in every view.
    const debtText = (text, color) => div().whitespace_normal().text_color(color ?? t.muted).child(text);
    const activeScan = (f) => {
      const { data, readAt } = this.projects[f], scan = data.debt_scan, stopped = scan.state === "interrupted";
      const seconds = scan.elapsed_seconds + (readAt ? Math.max(0, Math.floor((Date.now() - readAt) / 1000)) : 0);
      const acting = this.busy.has(`${f}|debt-cancel`) || this.busy.has(`${f}|debt-resume`), armed = this.debtArmed === `cancel|${f}|${scan.id}`;
      const at = DEBT_PHASES.indexOf(scan.phase), color = stopped ? t.ansi3 : t.ansi4;
      const phase = (name, i) => (i < at ? div().text_color(t.ansi2).child(`✓ ${capital(name)}`)
        : i === at ? div().text_color(color).child(`● ${debtPhase(scan)}`) : div().text_color(t.dim).child(`○ ${capital(name)}`));
      return v_flex().id(`debt-scan-${f}`).flex_none().mx(8).mt(5).px(8).py(5).gap(2).rounded(6).bg(color + "1f").text_size(11.5).line_height("16px")
        .child(div().font_semibold().whitespace_normal()
          .child(`${named(f)}Debt scan ${scan.id} · ${stopped ? "Interrupted" : debtPhase(scan)} · ${fmtDuration(seconds)} · ${debtCost(scan)}`))
        .child(debtText(`${debtScope(scan.scope)} · ${shortId(scan.commit)}`))
        .child(h_flex().flex_wrap().gap(6).items_center().child(debtText(debtSettings(scan)))
          .when(Boolean(scan.terminal), (el) => el.child(link(`debt-worker-${f}`, `${scan.terminal} ↗`, (cx) => this.showDebtWorker(f, scan.terminal, cx)))))
        .child(h_flex().id(`debt-phases-${f}`).flex_wrap().gap(8).items_center().text_size(10.5).children(DEBT_PHASES.map(phase)))
        .when(Boolean(scan.problem), (el) => el.child(debtText(scan.problem, t.ansi3)))
        .child(h_flex().gap(6).items_center()
          .when(stopped, (el) => el.child(choice(`debt-resume-${f}`, "Resume", !acting, (cx) => this.resumeDebtScan(f, scan.id, cx), t.accent)))
          .child(choice(`debt-cancel-${f}`, armed ? "Click again to cancel the scan" : "Cancel", !acting, (cx) => this.cancelDebtScan(f, scan.id, cx), armed ? t.ansi3 : undefined)));
    };
    // The scan form. With a plan it says what a start does, and only then offers Start.
    const debtForm = (f, agents) => {
      const form = this.debtForm, plan = form.plan, acting = this.busy.has(`${f}|debt-scan`);
      const efforts = [...new Set([form.effort, ...(agents.find((a) => a.agent === form.agent)?.efforts ?? [])])].filter(Boolean);
      const field = (label, kids) => h_flex().flex_wrap().gap(4).items_center().child(div().w(48).flex_none().text_color(t.dim).child(label)).children(kids);
      const input = (state) => Input.new(state).flex_1().min_w(80).h(22).px(6).rounded(5).bg(t.background).text_size(11.5).text_color(t.foreground);
      return v_flex().id("debt-form").mx(8).gap(4).px(8).py(6).rounded(6).bg(t.raised).text_size(11.5).line_height("16px")
        .child(field("Scope", [tab("debt-whole", "Entire repository", form.whole, (cx) => this.setDebtForm({ whole: true }, cx)),
          tab("debt-directory", "Directory", !form.whole, (cx) => this.setDebtForm({ whole: false }, cx)), ...(form.whole ? [] : [input(this.debtPath)])]))
        .child(field("Agent", agents.map((a) => tab(`debt-agent-${a.agent}`, a.agent, a.agent === form.agent, (cx) => this.setDebtAgent(a, cx)))))
        .child(field("Model", [input(this.debtModel)]))
        .child(field("Effort", efforts.map((effort) => tab(`debt-effort-${effort}`, effort, effort === form.effort, (cx) => this.setDebtForm({ effort }, cx)))))
        .when(Boolean(plan), (el) => el.child(div().id("debt-plan").whitespace_normal().text_color(t.ansi3)
          .child(`This scans ${plan.scope || "the entire repository"} at commit ${shortId(plan.commit)} and checks ${plan.items} open items again. `
            + `It runs ${debtSettings(plan)}. Starting it costs money.`)))
        .child(h_flex().gap(6).items_center()
          .child(button("debt-form-cancel", "Cancel", () => this.closeDebtForm()))
          .child(plan ? choice("debt-start", acting ? "Starting…" : "Start", !acting, (cx) => this.startDebtScan(cx), t.accent)
            : choice("debt-next", acting ? "Reading…" : "Next", !acting, (cx) => this.previewDebtScan(cx), t.accent)));
    };
    // What is open: `draw` of its answer, or why there is none.
    const debtDetail = (draw) => {
      const detail = this.debtDetail;
      return !detail ? [debtText("Loading…", t.dim)] : detail.error ? [debtText(detail.error, t.ansi1)] : draw(detail.data);
    };
    const debtScoreForm = (info, acting) => v_flex().id("debt-score-form").gap(2)
      .children(DEBT_SCORES.map((k) => h_flex().gap(2).items_center().child(div().w(48).flex_none().child(capital(k)))
        .children([1, 2, 3, 4, 5].map((n) => tab(`debt-${k}-${n}`, String(n), this.debtScore[k] === n, () => { this.debtScore[k] = n; })))))
      .child(h_flex().gap(6).child(choice("debt-score-save", "Save", !acting, (cx) => this.saveDebtScore(info, cx), t.accent))
        .child(button("debt-score-cancel", "Cancel", () => { this.debtScore = null; })));
    const debtInfo = (f, info) => {
      const acting = this.busy.has(`${f}|debt-pay`) || this.busy.has(`${f}|debt-score`), armed = this.debtArmed === `pay|${f}|${info.id}`;
      const { id, impact, risk, effort } = info;
      const actions = () => h_flex().gap(6).items_center()
        .child(button("debt-score", "Score", () => { this.debtScore = { folder: f, id, impact, risk, effort }; }))
        .child(choice("debt-pay", armed ? `Click again to pay ${id}` : "Pay", !acting, (cx) => this.payDebt(f, id, cx), armed ? t.ansi3 : undefined));
      const found = (s, i) => [h_flex().flex_wrap().gap(4).items_center().child(link(`debt-evidence-${i}`, s.scan, (cx) => this.pickDebt(f, "scan", s.scan, cx)))
        .child(debtText(`${capital(s.finding.kind)} · ${shortId(s.commit)}${s.finding.reason ? ` · Recheck: ${s.finding.reason}` : ""}`)),
      ...s.finding.evidence.map((e) => debtText(debtEvidence(e), t.dim).pl(8))];
      return [debtText(`${debtScores(info)}${info.corrected ? " · scores corrected by hand" : ""}`), debtText(`Seen in ${info.seen.join(", ") || "-"}`, t.dim),
        ...(info.state === "paid" ? [] : [this.debtScore ? debtScoreForm(info, acting) : actions()]),
        ...(info.scans.length ? info.scans.flatMap(found) : [debtText("No scan has evidence of it", t.dim)])];
    };
    const debtItem = (f, item) => {
      const key = `${f}|${item.id}`, opened = this.isDebtPick(f, "item", item.id);
      return v_flex().id(`debt-item-${key}`).px(8).py(4).gap(2).rounded(6).text_size(11.5).line_height("16px").when(opened, (el) => el.bg(t.raised))
        .child(h_flex().id(`debt-head-${key}`).gap(6).items_center().cursor_pointer().on_click((_e, cx) => this.pickDebt(f, "item", item.id, cx))
          .child(div().flex_none().text_color(t.dim).child(opened ? "▼" : "▶"))
          .child(div().flex_none().font_semibold().child(item.id))
          .child(badge(item.source === "design" ? "design" : item.category))
          .child(div().flex_1().min_w(0).truncate().text_color(t.muted).child(item.place))
          .child(div().flex_none().child(String(item.priority))))
        .child(debtText(item.what, t.foreground))
        .when(opened, (el) => el.children([debtText(item.place), ...debtDetail((info) => debtInfo(f, info))]));
    };
    const debtReport = (f, id) => {
      const title = (text) => div().pt(4).font_semibold().child(text);
      const part = (name, lines) => (lines.length ? [title(name), ...lines.map((text) => debtText(text))] : []);
      const finding = (x) => v_flex().gap(1).pl(8).child(debtText(`${x.id || "-"} ${x.category} · ${x.place}`, t.foreground)).child(debtText(x.what))
        .child(debtText(debtScores(x), t.dim)).when(Boolean(x.recheck), (el) => el.child(debtText(`Recheck: ${x.reason}`, t.ansi3)))
        .children(x.evidence.map((e) => debtText(debtEvidence(e), t.dim)));
      const outcome = (kind, found) => (found.length ? [title(capital(kind)), ...found.map(finding)] : []);
      const draw = (scan) => [
        debtText([capital(scan.state), debtScope(scan.scope), shortId(scan.commit), fmtTime(scan.started), fmtDuration(scan.elapsed_seconds), debtCost(scan)].join(" · ")),
        debtText(debtSettings(scan), t.dim),
        ...(scan.counts ? [debtText(debtCounts(scan), t.foreground)] : []),
        ...(scan.problem ? [debtText(scan.problem, t.ansi3)] : []),
        ...(scan.report ? [debtText(`Full report: ${scan.report}`, t.dim)] : []),
        ...DEBT_OUTCOMES.flatMap((kind) => outcome(kind, scan.findings.filter((x) => x.kind === kind))),
        ...part("Suggested cleanup", scan.suggestions), ...part("Covered", scan.covered.map((path) => path || ".")),
        ...part("Not covered", scan.uncovered.map((u) => `${u.path}: ${u.why}`)), ...part("Limits", scan.limits),
        ...part("Not measured", scan.missing_measurements)];
      return v_flex().id("debt-report").px(8).py(6).gap(2).rounded(6).bg(t.raised).text_size(11.5).line_height("16px")
        .child(h_flex().gap(6).items_center().child(div().flex_1().font_semibold().child(`Debt scan ${id}`))
          .child(button("debt-view", "View debt", (cx) => { this.debtHistory = false; this.pickDebt(f, "scan", id, cx); })))
        .children(debtDetail(draw));
    };
    const debtEnded = (f, scan) => h_flex().id(`debt-history-${scan.id}`).flex_wrap().gap(6).px(8).py(4).items_center().rounded(6).cursor_pointer().text_size(11.5)
      .hover((s) => s.bg(t.hover)).on_click((_e, cx) => this.pickDebt(f, "scan", scan.id, cx))
      .child(div().font_semibold().child(scan.id)).child(badge(scan.state, scan.state === "completed" ? t.ansi2 : t.muted))
      .child(debtText([debtScope(scan.scope), shortId(scan.commit), fmtTime(scan.started), debtCost(scan)].join(" · ")))
      .when(Boolean(scan.counts), (el) => el.child(debtText(debtCounts(scan))));
    // The items of the chosen filter under the filters.
    const debtItems = (f, list) => {
      const filter = this.debtFilter ?? "all";
      const items = filter === "paid" ? list.paid : list.items.filter((i) => filter === "all" || (i.source === "design") === (filter === "design"));
      return [h_flex().id(`debt-filters-${f}`).px(4).gap(2).items_center().text_size(11.5)
        .children(DEBT_FILTERS.map(([k, label]) => tab(`debt-filter-${k}`, label, filter === k, () => { this.debtFilter = k; }))),
      ...(items.length ? items.map((item) => debtItem(f, item)) : [debtText("No items", t.dim).px(8)])];
    };
    const debtLast = (f, last) => v_flex().id(`debt-last-${f}`).px(8).gap(2).text_size(11.5).line_height("16px")
      .child(h_flex().flex_wrap().gap(6).items_center().child(debtText(`Last scan ${last.id} · ${debtScope(last.scope)} · ${capital(last.state)}`, t.dim))
        .child(button("debt-last-report", "Report", (cx) => { if (!this.isDebtPick(f, "scan", last.id)) this.pickDebt(f, "scan", last.id, cx); }))
        .when(!this.projects[f].data.debt_scan, (el) => el.child(button("debt-recheck", "Recheck", (cx) => this.openDebtForm(f, last.scope, cx)))))
      .when(Boolean(last.counts), (el) => el.child(debtText(debtCounts(last))));
    // One project in the Debt view: the totals, the form, the last scan, then a report, the history or the items.
    const debtBlock = (f) => {
      const { list, scans, error } = this.debts?.[f] ?? {}, failed = this.errors[`${f}|debt`];
      const idle = Boolean(scans) && !scans.active && !this.projects[f].data.debt_scan, editing = this.debtForm?.folder === f;
      const report = this.debtPick?.folder === f && this.debtPick.kind === "scan" ? this.debtPick.id : null;
      const history = () => (scans?.history.length ? scans.history.map((scan) => debtEnded(f, scan)) : [debtText("No scan has ended", t.dim).px(8)]);
      return v_flex().id(`debt-${f}`).flex_none().gap(4).py(6)
        .child(h_flex().px(8).gap(6).items_center().child(div().flex_1().font_semibold().child(`${named(f)}Technical debt`))
          .when(idle && !editing, (el) => el.child(button(`debt-open-form-${f}`, "Scan", (cx) => this.openDebtForm(f, "", cx))))
          .when(Boolean(scans), (el) => el.child(button(`debt-show-history-${f}`, "History", () => { this.debtHistory = !this.debtHistory; this.debtPick = null; },
            this.debtHistory ? t.accent : undefined))))
        .children([error, failed].filter(Boolean).map((text) => debtText(text, t.ansi1).px(8).text_size(11.5)))
        .when(!list && !error, (el) => el.child(debtText("Loading…", t.dim).px(8)))
        .when(Boolean(list), (el) => el.child(debtText(`Open ${list.total} · Paid ${list.paid.length} · Priority ${list.priority} / ${list.threshold}`).id(`debt-totals-${f}`).px(8).text_size(11.5)))
        .when(idle && editing, (el) => el.child(debtForm(f, scans.agents)))
        .when(Boolean(scans?.history.length), (el) => el.child(debtLast(f, scans.history[0])))
        .children(report ? [debtReport(f, report)] : this.debtHistory ? history() : list ? debtItems(f, list) : []);
    };
    const debtFolders = this.debtFolders(), debtCountsShown = debtFolders.map((f) => this.debts?.[f]?.list?.total).filter((n) => n != null);
    const debtTab = `Debt${debtCountsShown.length ? ` ${debtCountsShown.reduce((a, n) => a + n, 0)}` : ""}`;

    const noQueue = showHere && hereP && !hereP.queue;
    const unstarted = (showHere ? [this.here] : Object.keys(this.projects)).filter((f) => this.projects[f]?.unstarted);
    const graphAt = new Map();
    const graphKids = this.view === "graph" && !noQueue ? graphBlocks(graphAt) : [];
    const kids = this.view === "graph" ? graphKids : this.view === "debt" ? debtFolders.map(debtBlock) : listKids();
    // The set of a session's slot: scrolled to once it is drawn.
    if (this.scrollTo && !noQueue) {
      const i = this.view === "graph" ? graphAt.get(this.scrollTo.graph) ?? -1 : kids.findIndex((el) => marks.get(el) === this.scrollTo.list);
      if (i >= 0) { this.scroll.scroll_to_item(unstarted.length + errorsShown.length + i); this.scrollTo = null; }
    }
    if (this.view === "graph" && !noQueue) {
      // The scroll area's children before the graph's: the unstarted and error lines.
      const to = graphAt.get(this.searchScroll);
      if (to != null) { this.scroll.scroll_to_item(unstarted.length + errorsShown.length + to); this.searchScroll = null; }
    }
    const searchBar = () => {
      const i = matches.indexOf(this.searchAt);
      const read = shownFolders.filter((f) => this.projects[f]?.queue).every((f) => this.graphs[f]);
      return v_flex().flex_none().px(10).pt(5).gap(3)
        .child(h_flex().gap(6).items_center()
          .child(Input.new(this.search).flex_1().min_w(0).h(22).px(6).rounded(5).bg(t.raised).text_size(11.5).text_color(t.foreground))
          .when(matches.length > 0, (el) => el.child(div().flex_none().text_size(10.5).text_color(t.dim).child(`${i + 1}/${matches.length}`))))
        .when(Boolean(query) && read && !matches.length, (el) => el.child(div().id("search-none").text_size(11).text_color(t.dim).whitespace_normal()
          .child(`No task matches "${query}".${this.graphAll ? "" : ' Tasks that ended earlier are hidden: the "All tasks" switch shows all.'}`)));
    };
    // The header counts every task by its state, also those shown under Ready or a task set.
    const states = rows.map((r) => countGroupOf(r.task, r.project, r.tasks));
    const counts = COUNT_GROUPS.map(([k, label]) => [states.filter((s) => s === k).length, label])
      .filter(([n]) => n > 0).map(([n, label]) => `${n} ${label.toLowerCase()}`);
    const tick = headP?.last_tick?.time ? headP.last_tick : null;
    const goal = goalLine(headP?.goal);
    const noTest = headP?.merge_test_command_set === false ? "no test command in the config" : "";
    const impl = headP ? autoImplLine(headP) : null;
    const nextSet = headP ? nextSetLine(headP, hereP.readAt) : null;
    // What belongs under a line of the header: its confirms, the password box and a command's error
    // output. at null: the password box of a button that is not in the header (a row's, the footer's).
    const confirm = (id, text, cancel) => h_flex().gap(6).mx(14).mb(8).px(8).py(5).items_center().rounded(6).bg(t.ansi3 + "1f")
      .child(div().flex_1().text_size(11.5).line_height("16px").text_color(t.ansi3).whitespace_normal().child(text))
      .child(button(id, "Cancel", cancel));
    const under = (at) => [
      ...(at === "switch" && this.autoImplArmed ? [confirm("auto-impl-cancel", "auto_impl: proposed tasks will be approved automatically. Click auto_impl again to confirm.", () => { this.autoImplArmed = false; })] : []),
      ...(at === "switch" && this.autoDecideArmed ? [confirm("auto-decide-cancel", "auto_decide: design will decide on its own while you're away. Click auto_decide again to confirm.", () => { this.autoDecideArmed = false; })] : []),
      ...(this.ask && this.ask.at === at ? [v_flex().gap(4).mx(14).mb(8).px(8).py(6).rounded(6).bg(t.accent + "1f")
        .child(h_flex().gap(6).items_center()
          .child(div().flex_none().text_size(11.5).text_color(t.accent).child(`aq password · ${this.name(this.ask.folder)}`))
          .child(Input.new(this.password).flex_1().min_w(80).h(22).px(6).rounded(5).bg(t.raised).text_size(11.5).text_color(t.foreground))
          .child(button("password-cancel", "Cancel", () => { this.closePassword(); })))
        .when(Boolean(this.passwordMsg), (el) => el.child(div().text_size(11.5).line_height("16px").text_color(t.ansi1).whitespace_normal().child(this.passwordMsg)))] : []),
      ...(this.headerMsg && this.headerAt === at ? [div().id("header-error").mx(14).mb(8).px(8).py(5).rounded(6).bg(t.ansi1 + "1f").text_size(11.5)
        .line_height("16px").text_color(t.ansi1).whitespace_normal().child(this.headerMsg)] : []),
    ];
    return v_flex().size_full().min_h(0).rounded(10).overflow_hidden().bg(t.background).border_1().border_color(t.border).text_color(t.foreground).text_size(13)
      .child(v_flex().flex_none().border_b(1).border_color(t.border)
        // 1: the queue and its daemon.
        .child(h_flex().id("header-queue").flex_wrap().min_h(42).flex_none().px(14).py(4).gap(6).items_center()
          .child(div().font_semibold().child("Queue"))
          .when(Boolean(headP), (el) => el.child(div().flex_none().max_w(120).truncate().text_size(11.5).text_color(t.muted).when(Boolean(headP.path), (name) => name.id("project-path").tooltip(headP.path)).child(this.name(this.here))))
          .when(Boolean(headP?.id_prefix), (el) => el.child(div().id("header-prefix").flex_none().text_size(10.5).text_color(t.dim).child(`prefix ${headP.id_prefix}-`)))
          .when(typeof headP?.running === "boolean", (el) => el.child(div().flex_none().text_size(10.5).text_color(headP.running ? t.dim : t.ansi1)
            .child(headP.running ? "daemon running" : "daemon not running")))
          .when(Boolean(headP?.stopped), (el) => el.child(div().id("header-stopped").flex_none().text_size(10.5).text_color(t.ansi1).child("stopped (aq queue stop)")))
          .when(Boolean(tick), (el) => el.child(div().flex_none().text_size(10.5).text_color(tick.ok === false ? t.ansi1 : t.dim)
            .child(`tick ${fmtClock(tick.time)} ${tick.ok === false ? "failed" : "ok"}`))))
        // 2: what the queue holds and uses.
        .child(h_flex().id("header-counts").flex_wrap().px(14).pb(8).gap(6).items_center()
          .children(counts.map((c) => badge(c)))
          .child(div().flex_1())
          .when(Boolean(totalU), (el) => el.child(div().id("usage-total").flex_none().text_size(10.5).text_color(t.dim)
            .tooltip(`${usageLine(totalU)} · thinking ${fmtTok(totalU.thinking)}`).child(`${fmtTok(totalU.output + totalU.input)} tok`)))
          .when(Boolean(worst), (el) => el.child(div().flex_none().text_size(10.5).text_color(levelColor(worst.level)).child(`${Math.round(worst.free_gib)} GiB`))))
        // 3: the switches, in the order of the work: a card gets into a set, the set starts, it merges.
        .when(Boolean(headP), (el) => el.child(h_flex().id("header-switches").flex_wrap().gap(6).px(14).pb(8).items_center()
          .when(headP.auto_ready !== undefined, (el) => el.child(toggle("auto-ready-toggle", "auto_ready", Boolean(headP.auto_ready),
            (cx) => this.toggle(this.here, "auto_ready", Boolean(headP.auto_ready), cx))))
          .child(toggle("auto-impl-toggle", "auto_impl", Boolean(headP.auto_impl), (cx) => this.toggleAutoImpl(this.here, Boolean(headP.auto_impl), cx), { armed: this.autoImplArmed }))
          .child(toggle("auto-decide-toggle", "auto_decide", Boolean(headP.auto_decide), (cx) => this.toggleAutoDecide(this.here, Boolean(headP.auto_decide), cx), { armed: this.autoDecideArmed }))
          .child(toggle("auto-merge-toggle", "auto_merge", Boolean(headP.auto_merge), (cx) => this.toggle(this.here, "auto_merge", Boolean(headP.auto_merge), cx)))
          .when(headP.merge_test !== undefined, (el) => el.child(toggle("merge-test-toggle", "merge_test", Boolean(headP.merge_test),
            (cx) => this.toggle(this.here, "merge_test", Boolean(headP.merge_test), cx), { greyed: noTest })))
          .when(headP.merge_test !== undefined && Boolean(noTest), (el) => el.child(div().text_size(10.5).text_color(t.dim).child(noTest)))))
        .children(under("switch"))
        // The next task set: only the time left is green.
        .when(Boolean(nextSet), (el) => el.child(h_flex().id("header-next-set").flex_wrap().gap(4).px(14).pb(8).items_center().text_size(10.5).text_color(t.dim)
          .when(Boolean(nextSet?.tip), (line) => line.tooltip(nextSet.tip))
          .child(div().child(nextSet?.text))
          .when(Boolean(nextSet?.time), (line) => line.child(div().text_color(t.ansi2).child(nextSet.time)))))
        // 4: auto_impl's details, also while it is off, so that the limit can be set first.
        .when(Boolean(impl), (el) => el.child(h_flex().id("header-auto-impl").flex_wrap().gap(4).px(14).pb(8).items_center().text_size(10.5).text_color(t.dim)
          .child(div().child(impl.on ? `auto_impl on${impl.since ? ` since ${impl.since}` : ""} · total time` : "auto_impl total time"))
          .child(Input.new(this.maxHoursInput).w(48).h(22).px(6).rounded(5).bg(t.raised).text_size(11.5).text_color(t.foreground))
          .child(div().child(impl.ends ? `hours · ends ${impl.ends}` : "hours"))
          .when(impl.stopped != null, (el) => el.child(div().id("auto-impl-stopped").w_full().text_color(t.ansi3).whitespace_normal().child(`⚠ stopped: ${impl.stopped}`)))))
        .children(under("hours"))
        // 5: the auto_messages and ask_user switches and the messages for design.
        .when(Boolean(headP), (el) => el.child(messagesBlock(this.here, msgs, Boolean(headP.auto_messages), headP.ask_user)))
        .when(hereP?.data?.messages?.unread_merges !== undefined, (el) => el.child(mergesBlock(this.here, hereP.data.messages.unread_merges)))
        .children(under("messages"))
        .children(under(null))
        .when(Boolean(headP), (el) => el.child(goalBlock(this.here, headP.goal, goal)))
        .children(under("goal")))
      // 6: the interrupted assignments, the workers' questions, then the notices.
      .when(recovering.length > 0, (el) => el.child(recoveriesBox()))
      .when(asked.length > 0 || resolved > 0, (el) => el.child(questionsBox()))
      .when(notices.length > 0, (el) => el.child(noticesBox()))
      .children(debtFolders.filter((f) => this.projects[f].data.debt_scan).map(activeScan))
      .child(v_flex().flex_none().pt(4).children(under("debt")))
      .child(h_flex().flex_wrap().min_h(30).gap(2).px(8).pt(5).items_center().text_size(11.5)
        .when(Boolean(this.here), (el) => el.child(tab("here", this.name(this.here), showHere, () => this.setMode("here"))))
        .child(tab("all", "All", !showHere, () => this.setMode("all")))
        .child(div().flex_1())
        .child(tab("view-list", "List", this.view === "list", (cx) => this.setView("list", cx)))
        .child(tab("view-graph", "Graph", this.view === "graph", (cx) => this.setView("graph", cx)))
        .when(debtFolders.length > 0, (el) => el.child(tab("view-debt", debtTab, this.view === "debt", (cx) => this.setView("debt", cx))))
        .when(this.view === "graph", (el) => el.child(div().id("graph-all").tooltip("Also the tasks that ended more than 24 hours ago, not the archived ones (aq task-set graph --all)").child(tab("graph-all-sw", "All tasks", this.graphAll, (cx) => this.setGraphAll(!this.graphAll, cx))))))
      .when(Boolean(this.session && !this.session.matched && this.here), (el) => el.child(div().id("session-line").flex_none().px(16).pt(4)
        .text_size(11).text_color(t.dim).whitespace_normal().child(`Session on ${this.session.machine}: showing ${this.name(this.here)}`)))
      .when(this.view === "graph" && !noQueue, (el) => el.child(searchBar()))
      .child(v_flex().id("queue-scroll").flex_1().min_h(0).overflow_y_scrollbar().track_scroll(this.scroll).px(8).pb(8)
        .when(noQueue && !hereP.unstarted, (el) => el.child(div().px(8).py(6).text_size(12).text_color(t.dim).child(`No queue in this project (no ${CONFIG} in ${this.name(this.here)})`)))
        .children(unstarted.map((f) => div().px(8).py(6).text_size(12).text_color(t.dim).whitespace_normal().child(`This queue has not been started yet (no ${MERGED} in ${this.name(f)})`)))
        .children(errorsShown.map((f) => div().mx(8).my(4).px(8).py(5).rounded(6).bg(t.ansi1 + "1f").text_size(11.5).text_color(t.ansi1).whitespace_normal()
          .child(`${this.name(f)}: ${this.projects[f].error}`)))
        .when(this.view === "list" && !noQueue && !rows.length && !doneCount && !errorsShown.length && (shownFolders.length || !unstarted.length), (el) => el.child(div().px(8).py(6).text_size(12).text_color(t.dim)
          .child(shownFolders.length ? "No tasks" : "No pinned project has a queue")))
        .when(this.view === "debt" && shownFolders.length > 0 && !debtFolders.length && !errorsShown.length, (el) => el.child(div().px(8).py(6).text_size(12).text_color(t.dim)
          .child("This aq has no debt scans: update aq to use this view.")))
        .children(kids))
      .when(Boolean(this.queueFolder()), (el) => el.child(cardsBlock()).child(roleBlock()))
      .child(footer());
  }
}
