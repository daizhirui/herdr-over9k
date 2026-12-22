# Over9k Queue

Part of [Over9k](../README.md): maximise your agentic productivity and visibility. The agent
queue (`aq`) of your projects in one panel: what needs you, what's running, what's done,
and how much disk space the agents have left. Every button is an `aq` command; the panel
never writes a task file.

## What you see

The panel docks on the right, 368px wide, on `background` with a 1px `border` and
a 10px radius. Colours are theme names.

- **Header**, with a 1px `border` below. From the top:
  1. "Queue" in semibold, the project you're in (`muted`), "prefix X-" when the queue
     has an id prefix, "daemon running" or "daemon not running" (`ansi1`), "stopped
     (aq queue stop)" in `ansi1` while the status says it was stopped, and the last tick
     ("tick 20:18 ok", or "failed" in `ansi1`). It wraps when the panel is too narrow. A
     time of today is HH:MM, of another day MM-DD HH:MM.
     The project name shows the full path on hover.
  2. Outlined badges (10px, `muted`) counting the tasks that need you, are in progress,
     or are drafts. On the right: the tokens used, and the lowest free space over every
     machine and volume (`ansi2` ok, `ansi3` warn, `ansi1` critical).
  3. **The switches only**, for the project you're in: `auto_ready`, `auto_impl`,
     `auto_decide`, `auto_merge` and `merge_test`, in the order of the work. Each
     says `on` (`ansi2` text and border) or `off` (`muted`), as `auto_messages`
     below does too. `merge_test` is greyed out ("no test command in the config")
     while the config has no `merge_test_command`.
     While a card waits for a task set, one line in 10.5px `dim` stands right under
     the switches: "Next task set in 12m 34s", with only the time left in `ansi2`,
     or "Next task set on next tick", "Task set formation paused · auto_ready off"
     or "Ready cards waiting · no eligible set". The tooltip of the first two says
     that the set can form sooner if a limit is reached or no unfinished draft
     remains. The time is how long the set still waits for more cards, not when
     work starts. It counts down on the panel's redraws and is read again with
     each status. No line with no ready card, a stopped daemon or an older aq.
  4. **`auto_impl`'s details**, always, in 10.5px `dim`, so the limit can be set
     before `auto_impl` is on. Off: "auto_impl total time [ ] hours", with the box
     for that limit. On: "auto_impl on since 18:00 · total time [3] hours · ends
     21:00"; with an empty box there is no limit and no "ends". The end is
     `auto_impl_since` plus `auto_impl_max_hours`, so a new value moves it at once.
     Why `auto_impl` stopped itself is a line under it in `ansi3`.
  5. **The `auto_messages` switch and the messages for design**, one line, always: the
     switch `auto_messages: on|off`, "messages for design N" (10.5px, `dim`), one chip
     per kind of waiting message with its count (`blocked 2`), **Send** (`accent`) and
     **Dismiss**. With none waiting, N is 0, there are no chips, and Send and Dismiss are
     greyed out and do nothing. A click on a chip shows that kind's texts under the
     line, each with its time, on `raised` (scrolling past 160px); another click
     hides them. A separate count shows messages sent and awaiting receipt. Beside
     the switch, **set_design_terminal** shows the focused pane's terminal address
     (Chat uses its backing terminal), even with no messages waiting. It pairs that
     terminal with a design session of the current project's queue, from
     `design_candidates` of the status. With one session a click runs
     `aq queue design-terminal <address> --session <code>` at once. With several it
     opens a list under the line, the newest first, each with its code, agent and
     registration time, and **Cancel**. With none it runs nothing and the header says
     to load the design role (`/role design`) there. Nothing is typed into the pane.
     An aq whose status has no `design_candidates` gets the address alone. The
     project, its queue, the pane and the session are checked again when the command
     is sent, also after the password, and a pane focused meanwhile drops the choice.
     The registered address appears separately, with `unset` for an empty destination
     and `unsupported by aq` when status lacks the field. Beside it: "paired: D1
     claude", or for a terminal without a pair that no session takes messages and how
     to pair one. The button needs a live terminal for the resolved project. Older
     inbox status without `messages` omits the inbox controls.
  - **Confirms and errors** stand under the line they belong to: the second-click
    confirms and a switch's error under the switches, the hours box's under its
    line, and Send, Dismiss and design-terminal errors under the messages. The password box is under the
    line whose button asked; for a row's or the footer's button, under line 5.
    The queue's **goal** stands under these: its text, its state as a badge (`ansi2`
    active, else `ansi3`; with why it is paused) and "every 30 min · last reminded
    18:00" (or "never"), or "goal: not set". Its buttons are the web page's: **Set**
    with no goal; with one, **Edit**, **Resume** (only while paused) and **Cancel
    goal**, which takes a second click. Set and Edit open a small form: the goal
    text, "Remind every [30] min", **Save** and **Cancel**.
- **Questions**, under the header and above the notices, only when `aq status --json`
  gives `questions` with items (decisions 301 and 302): one box, `ansi3` border while
  one is open, headed "Questions for you, open: N". Each open question: its id,
  its state as a badge (Pending `ansi3`, Addressing `ansi4`), its role and task,
  the message as plain text, "reply in terminal <address>", "its work ended" or
  "worker replaced" when so, and why it was not continued. **Address** (on a
  Pending one) goes to that terminal and runs `aq messages ask-user --address <id>`;
  on an Addressing one the button is **Go to terminal**. A click answers and
  approves nothing. "Resolved N" shows the resolved ones. A command's error stands
  under its question. The box scrolls past 240px.
- **Notices**, under the header, in one box with a 1px border of the most urgent
  one's colour, the most urgent first: an `aq` of another version, a jammed queue,
  a failed merge test, slots that are not set up (each slot, why, and the command
  to run; on an `ansi3` tint), design notes that are not watched (decision 289: the
  `text` of `project.design_notes_warning`, on an `ansi3` tint; gone once aq gives no
  warning), merge tests that run without the unittest wrapper (decision 397: the `text`
  of `project.unittest_wrapper_warning`, on the same tint; "unittest wrapper off" in the
  folded line), then the other merge tests (branch, commit, state; a green dot while it runs). A failed merge test is on an `ansi1` tint with the file
  of its output. One notice shows as it is. More than one fold into one line, "3
  notices: …", which a click opens and closes; the panel keeps that choice while it
  runs. Open, the box scrolls past 240px.
- **Tabs**, 20px, 11.5px, the picked one on `raised`: the project you're in
  (by name), then **All**.
- **Session line**, under the tabs, 11px `dim`, only in a space on another computer
  that no slot matches: "Session on <machine>: showing <project>".
- **Groups**: Needs you, Blocked, Ready, one per task set, Set review, In
  progress, Drafts, and Done (folded, with a chevron and its count). Each but a task
  set's has a 26px head in 11px `dim` with its count.
  - **Ready:** the cards design marked finished that are in no task set yet. While
    `auto_ready` is off, its head says "waits for auto_ready (off)" in `ansi3`.
  - **A task set** with more than one card: a head, then its cards below it, indented.
    The head, from the top: "ts164 · impl · mac · slot-1 · task/ts164 · 3 cards" (the
    id semibold; the slot's folder name, its full path in the tooltip) and where the
    set is (a badge: running, waiting, code review, merge conflict, merge test failed, ...), with a "held" badge while
    `aq task-set hold` holds it (who, when and why in its tooltip); **the
    stages** as a strip of steps in the order of the flow (grey not reached, `ansi4`
    running, `ansi2` passed, `ansi1` failed with why in the tooltip, faint and struck
    through skipped; "×n" when it ran more than once); **the workers**, see below;
    what it waits for (`ansi3`). Each card is one line: id, title, status and `×N` failures; no role,
    machine or merge test, as the set shows them. A set of one card has no group:
    its card's opened row shows the same head. With an `aq` whose status has no
    `stages`, the head is the id, state, machine, "n cards", slot, branch, a label
    for each agent and what it waits for, and the cards' rows are as other rows.
  - **Workers:** no list of sessions or launches. A stage with a worker is a pill in
    two parts. Its name opens and closes the worker's details below the strip: the
    full terminal address, round, kept (yes, no or unknown), coding agent, model,
    effort, launch time and earlier launches. The round and launch time are those of
    the set's newest launch at that terminal, shown only when its agent, model and
    effort are the session's: else the terminal was taken again since and the launch
    is listed as earlier. "↗" at the right goes to the terminal of the session
    now (none with history only). Details start closed, several can be open, and they
    stay open over a refresh until the worker is gone or another session takes the
    role, shown or not. A role that no
    stage stands for (also every role without `stages`, and a card's own agents) is a
    label with the same two parts. A stage without a worker is as before.
- **Rows**, 28px each: the id (`dim`), the title (12.5px, one line), `×N` in
  `ansi1` when it has failed, a green dot while an agent works on it, a role
  badge and a state badge (coloured by state), `test: <state>` when its merge is
  tested (with the green dot while the test runs), the task's repo when it isn't
  the project, and in All the project's name. A held task has a "held" badge
  (`ansi3`, why in its tooltip) and an archived one an "archived" badge.
  The Graph draws no archived task or set, also with "All tasks" on: a line to one is
  marked "(not shown)" with its id.
- **An opened row**, on `raised`: the plan changes, the facts that are set (Ready,
  Held with who, when and why, Merge test, Commits as short ids, Workdir, GPUs, Retry
  note, Accepted), its task set when that set has no group of its own, links to the
  task's files (Card, Result, Review, Finding check, Acceptance, Analysis), a label for
  each task agent and the card reviewer (see Workers), and a separate link to the FAIL tab.
  The row shows waiting IDs, the repair target and the card review round. It shows the
  review state while aq supplies it. The jam notice includes each root's held IDs. The row shows
  why the task is in its state (`ansi3`, when aq gives a reason: a proposed drop, a
  failure, a rejection, ...), and the buttons its state allows. A failed command's error output shows under the row on an `ansi1` tint.
  A blocked task shows its reason under its row, opened or not. The task opened in
  the Graph shows the same.
- **The Graph** draws task sets and the cards in no set. A card in no set is one row:
  the lanes, its id, state, title and links. A task set is a box: its id, kind, state
  and links on the first line, then one line per card with id, state and title; a
  click on a card line opens it above the Graph. The links say what each line down
  is, such as "→ ts001: depends, 2 shared files"; a target that is not drawn is
  marked "(not shown)".
- **Search**, above the Graph: a 22px field on `raised`, with `2/5` (the match the
  view is at, of how many) at its right. The rows that match are tinted `accent`,
  the one the view is at more strongly. With no match a line says so, and while
  "All tasks" is off it names that switch.
- **"此项目没有队列"** when the project you're in has no `.aq/00-queue.user.toml`.
- **"这个队列还没启动过"** when it has that file and no `.aq/merged.json` yet
  (in All, one line per such project).
- **Cards per day**, folded (with a chevron), above Usage by role: the last 7 days
  as a stacked bar chart. One bar per day with its total above and its date (MM-DD)
  below, split into Created (`muted`, as draft), Dispatched (`ansi3`, as proposed),
  Merged (`ansi2`) and Failed or dropped (`ansi1`), with a legend below. Hovering a
  bar shows each part's count in a tooltip. In All, the head names the project it
  is for.
- **Usage by role**, folded (with a chevron), above the footer: a row per role with
  its output tokens, its cost in dollars and the percent that is its share of the
  cost, so the bars show the share of cost. "Costs are at list price" stands below.
  Hovering a role's row shows each vendor's share of the role's cost, with its cost,
  and the models without a price. Under the row, one line per model has its tokens;
  a model without a price says "no price", and no cost or percent counts it. The
  role and model rows scroll independently of the task list within a viewport up to
  260 px tall. The heading, the range buttons and the price notes stay outside the
  scrolling rows.
  - **Range:** "All time" (the first one), "Last 24 hours" or "Last week" (the last
    seven days, rolling). The window starts at the start of the hour it falls in.
  - **Show cost curve** (off at first, kept when the range changes) draws the cost
    over the range at the top of the scrolling rows: one line per role and a heavier
    Total line, on one time axis and one dollar scale, whose top is written above the
    chart. A point is the list-price cost in US dollars of one interval: an hour when
    the range has at most 48 hours, else a UTC day, and in a long "All time" a group
    of days (at most 30 points). The first and last interval can be partial, and a
    note says so. Times are local; a UTC day starts at the local time of midnight UTC.
    Hovering an interval shows its bounds, each role's cost and the total. The legend
    below has each role's cost and the total for the whole range.
  - A model without a price is never drawn as free: an interval where a role used only
    such models breaks that line and says "no price", and one where only a part is
    priced says "(partly priced)". Usage recorded without an hour is in the "All time"
    amounts and not in the curve; its cost stands below the legend.
- **Footer**, with a 1px `border` above: "aq queue run is running" / "is not
  running" (with Start) "· checked 3s ago" (since the panel last looked), folding open to each machine's volumes (free space
  per path), the agent folders' sizes, "Start disk_watch" when it isn't running,
  and Clean temp files.

## The note reader

Each link of an opened task (Card, Result, Review, Finding check, Acceptance,
Analysis), in the list, in the Graph's detail and on a Resolve card, opens that
note in Herdr, read only. A note that isn't there yet has no link. Terminal and
FAIL links work as before.

- **Open:** click a link. The main area splits into equal halves: your panes stay on
  the left as they were, the note is on the right, and the Queue stays where it is,
  at its width and scroll position. Another click reuses the same reader.
- **What you see:** the project, task id and title, **Open in Obsidian** and
  **Close**, a tab for each of the task's notes, a search field with **Source**, and
  the note as Markdown. Front matter shows as a code block and HTML as text.
- **Switch:** click a tab, or another link in the Queue. Each file of each project
  keeps its own reading position.
- **Read:** scroll, select and copy. A change to the file shows by itself. A file
  that is missing or that may not be read shows why, in place of the old text.
- **Search:** type in "Find in note". The note shows as its source lines, every match
  marked, with `2/5`; Enter or ↓ goes to the next, ↑ to the one before. An empty
  field shows the rendered note where you left it. **Source** shows the lines without
  a search, also for something the rendered view can't display.
- **Open in Obsidian** opens the file shown, else in the system's viewer. Nothing
  else starts another app, and the reader never writes a note or runs `aq`.
- **Return:** Esc or **Close** hides the reader, your panes get the whole width back,
  and the keyboard goes to the terminal or Chat it came from, when that is still in
  the shown tab.

**Your own layout.** A layout without a reader block shows the note in a window of
its own, 45% wide, that you can drag; your layout is not touched. For the same split
as in Over9k, add this block to the row that holds your panes, right after them and
before the Queue's column, in a layout of your own (`layout.clone` makes one):

```json
{ "id": "note-reader", "type": "block",
  "content": { "mod": "over9k-queue", "props": { "view": "reader" } },
  "size": { "weight": 1 }, "hidden": true }
```

Give the panes' block `"size": { "weight": 1 }` too. Opening sets both weights to 1.

- **Checked with a fake host** (`node over9k-queue/check_note_viewer.mjs
  <main.js>`): the links and paths (two projects with the same task ids, a project
  whose daemon is on another computer), the layout calls of open and close, the
  focus calls of Close and Escape, the reading position each file keeps, search,
  refresh and read failures, late answers, the Obsidian calls, and the window of a
  layout without a reader block.
- **Needs a look in a running Herdr:** the two halves on screen, the keyboard after
  Close and Escape (also from the search field), a closed terminal while reading,
  selecting and copying, long tables and code, the position after a tab switch in a
  long note, search marks, refresh of a file Obsidian saves, and dragging the window
  of a layout without a reader block.

## How it behaves

- **The project you're in** is the focused terminal's folder (else the shown
  space's), as its git repo's main checkout.
- **A session on another computer** (a space there, such as a worker's): the focused
  folder (else the space's) is looked up among the slots of the projects the panel
  shows, on that machine: `sets[].machine` and `sets[].slot` of `aq status --json`,
  then the tasks' `run_machine` and `workdir`. A machine of the config is Herdr's
  machine that its `herdr` names (`merged.json`), else the one of the same name. The
  slot and any folder below it match, and the panel shows that project with the set
  opened: a set with more than one card is scrolled to, the card of a one-card set is
  opened, and in the Graph the set's first card is selected. This happens once per
  set, so what you close or scroll afterwards stays. With no match the panel keeps
  the project it showed last (also over a restart), under the session line.
- **A project has a queue** when it has `.aq/00-queue.user.toml`. The panel
  runs `aq` with `AQ_PROJECT` set to the project. `aq` and `disk_watch` are found on
  the `PATH` of your shell (`$SHELL -c`), here and on other machines.
- **Config values** (`daemon_machine`, whose entry in `machines` has `herdr` and
  `repo`, the machine and folder to run `aq` in; `aq_notes`, the full path of aq's notes
  folder, where `~` is this computer's home, or `vault` and `notes` in a config that has
  no `aq_notes`) are read from `.aq/merged.json`, the merged
  config that aq's daemon writes. The panel doesn't parse the TOML files. Until
  `merged.json` is there, the queue has not been started and no `aq` is run for it.
- **What it shows** comes from `aq status --json` and `disk_watch check --json`.
  It reads them again when the notes vault's `tasks/`, `results/` or `review/`
  change (`watchFolder`), and every 30 seconds; disk space every minute. Whether
  `aq queue run` is running (the footer) is also asked every 5 seconds, with
  `aq queue running`, which exits 0 or 1.
- **Why a task is in its state** is `reason` of the task in `aq status --json`; with an
  `aq` whose status has no `reason`, a blocked task shows its `blocked_reason`.
- **Search** looks in the graph that is shown: a text matches a task's id (`t238`, `238`),
  its task set (`ts144`) or a part of its title, without upper and lower case; a card
  inside a set marks the set, and its own line. Typing moves
  the view to the first match, Enter to the next and after the last to the first again; an
  empty field takes the marks away. A refresh keeps the text.
- **Cards per day** comes from `aq report cards-per-day --json --since 7d`, read when the block
  is opened and, while it is open, with every refresh of the panel.
- **Usage by role** comes from `aq report token-usage --by-role --json` (with `--since 24h`
  for "Last 24 hours" and `--since 7d` for "Last week"), read when the block is opened,
  when the range changes and, while it is open, with every refresh of the panel. The
  cost curve is `cost_curve` of the same answer. With an `aq` that gives no
  `cost_percent`, the bars show the share of the output tokens, and no cost; with one
  that gives no `cost_curve`, the chart says it is unavailable.
- **Groups:** proposed, proposed-drop and failed need you; verified impl tasks
  too when the project doesn't merge on its own (`auto_merge` off). Exp tasks
  end at verified, review and analysis tasks at reviewed.
- **Task sets** are `sets` of `aq status --json` (the sets that are not over). The
  cards of a set with more than one card show only under it. The header's counts still
  count every task by its state.
- **A field an older `aq` doesn't have** is not shown: without `sets` the list is as
  before, and the `auto_ready` and `merge_test` switches are hidden without theirs.
- **Buttons:**
  - proposed: Approve (`aq task approve`), a reason box and Reject (`aq task reject`).
  - proposed-drop: Drop (`aq task approve`) or Keep the task (`aq task reject`).
  - verified impl without auto-merge, or whose merge stopped without a conflict: Merge
    (`aq task approve`). On a card of a task set it merges the whole set: offered once
    every card is verified, and a first click names the set and its cards before
    Confirm merge or Cancel.
  - merged, or a verified exp task: Revert (`aq task revert`), which lists what it takes
    back before Confirm revert.
  - Each approval passes `--expect <status>`, so a button shown for one state does not
    act on another.
  - Switches: `auto_ready`, `auto_merge` and `merge_test` take one click; turning
    `auto_impl` or `auto_decide` on takes a second (`aq queue set <key> on|off`).
  - Messages for design: Send (`aq messages inbox --send`), Dismiss (`aq messages inbox --dismiss`) and
    the switch (`aq queue set auto_messages on|off`), one click each. They are yours
    alone, so they ask for the aq password as the other such buttons do; a command
    that fails shows its error under the header.
  - The goal: Set or Edit saves with `aq queue goal "<text>" --interval <minutes>`
    (1 to 1440; another value runs nothing and says so), Resume (`aq queue goal
    --resume`, while it is paused) and Cancel goal (`aq queue goal --cancel`, on a
    second click). They are yours alone, so they ask for the aq password too; a
    command that fails shows its error under the goal.
  - Footer: Start (`aq queue ensure`), Start disk_watch (`disk_watch ensure`).
- **Task files** open in the note reader, above.
- **Go to agent** selects the agent's space and tab, then its pane.
- **Clean temp files:** the first click lists what `disk_watch clean --json`
  would delete; the second deletes it (`clean --yes`).
- **Worker machines** come from `hc machine ls`; their `disk_watch` runs there
  through `exec(…, { on })`.
- **The All tab** covers the sidebar's pinned projects
  (`shared("projects.pinned")`) that have a queue, plus the one you're in.

## Built from

- **`mods/over9k-queue/`**, with `mod.json` set to `{"place": "right", "size": 368}`:
  - `main.js`: the panel.
  - `note-viewer.js`: the note reader, in the panel's place for a copy with
    `{"view": "reader"}`.
  - `paths.js`: folders in one form on Windows (Over9k's, copied).
  - `queue.svg`: the icon of its button in Over9k's top bar.
- **herdr:**
  - Reading: `focused`, `spaces`, `panes`, `layout`.
  - Files: `watchFolder`, `readTextFile`.
  - `exec` runs `aq`, `disk_watch`, `git`, and `open` / `xdg-open`.
  - `hc machine ls` lists the worker machines.
  - `run` with `space.select`, `tab.select`, `pane.focus`, `agent.focus` and
    `layout.show` / `hide` / `resize`.
  - Also `notify`, `shared` / `setShared`, `props`, `openOverlay` and
    `closeOverlay`.
- **Programs:** `sh` and `git`; `aq` and `disk_watch` on the `PATH` of your shell
  (aq's `install.sh` puts them in `~/.local/bin`).

## Watch out

- The queue itself lives in the project (`aq`, `.aq/`); this mod
  only shows it and runs `aq` commands. Without `aq` set up, it says so.
- The project is the git repo's main checkout, so worktrees share one queue.
- `--usage` runs `du` over the agent folders, so sizes are read only while the
  footer is open.
- The reader reads this computer's copy of a note, so a project whose daemon is
  on another computer needs `aq_notes` (or `vault` and `notes`) for this one.

## Done when

- The panel docks on the right and shows the queue of the project you're in.
- A project without `.aq/00-queue.user.toml` shows "此项目没有队列"; one with
  it and no `.aq/merged.json` shows "这个队列还没启动过".
- A proposed task shows in Needs you; Approve moves it on (as `aq status` shows).
- A command that fails shows its error under the row.
- A task's Card link opens the note beside your panes (or in its window), and Esc
  takes you back to the terminal.
- The footer shows each machine's free space, and Start runs `aq queue ensure`.
