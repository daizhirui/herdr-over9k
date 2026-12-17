# Over9k Queue

Part of [Over9k](../README.md): maximise your agentic productivity and visibility. The agent
queue (`aq`) of your projects in one panel: what needs you, what's running, what's done,
and how much disk space the agents have left. Every button is an `aq` command; the panel
never writes a task file.

## What you see

The panel docks on the right, 368px wide, on `background` with a 1px `border` and
a 10px radius. Colours are theme names.

- **Header**, 42px, with a 1px `border` below:
  - "Queue" in semibold, then outlined badges (10px, `muted`) counting the tasks
    that need you, are in progress, or are drafts.
  - On the right: the lowest free space over every machine and volume
    (`ansi2` ok, `ansi3` warn, `ansi1` critical), and the project's mode
    (`unattended` in `ansi3`).
- **Messages for design**, in the header under its switches, for the project you're
  in: "messages for design N" (10.5px, `dim`), then one chip per kind of waiting
  message with its count (`blocked 2`). A click on a chip shows that kind's texts,
  each with its time, on `raised` (scrolling past 160px); another click hides them.
  Below: **Send** (`accent`), **Dismiss** and the switch `auto_messages: on|off`.
  With no message waiting it shows 0, and Send and Dismiss are `dim` and do nothing.
  With an `aq` whose status has no `messages`, none of this shows.
- **Tabs**, 20px, 11.5px, the picked one on `raised`: the project you're in
  (by name), then **All**.
- **Groups**: Needs you, In progress, Drafts, and Done (folded, with a chevron
  and its count). Each has a 26px head in 11px `dim` with its count.
- **Rows**, 28px each: the id (`dim`), the title (12.5px, one line), `×N` in
  `ansi1` when it has failed, a green dot while an agent works on it, a role
  badge and a state badge (coloured by state), the task's repo when it isn't
  the project, and in All the project's name.
- **An opened row**, on `raised`: the plan delta, links to the task's files
  (Card, Result, Review, Finding check, Acceptance, Analysis), "Go to <agent>"
  or "Go to FAIL-<id>", why the task is in its state (`ansi3`, when aq gives a
  reason: a proposed drop, a failure, a rejection, ...), and the buttons its state
  allows. A failed command's error output shows under the row on an `ansi1` tint.
  A blocked task shows its reason under its row, opened or not. The task opened in
  the Graph shows the same.
- **Search**, above the Graph: a 22px field on `raised`, with `2/5` (the match the
  view is at, of how many) at its right. The rows that match are tinted `accent`,
  the one the view is at more strongly. With no match a line says so, and while
  "All tasks" is off it names that switch.
- **"此项目没有队列"** when the project you're in has no `.aq_config/00-queue.user.toml`.
- **"这个队列还没启动过"** when it has that file and no `.aq_config/merged.json` yet
  (in All, one line per such project).
- **Cards per day**, folded (with a chevron), above Usage by role: the last 7 days
  as a stacked bar chart. One bar per day with its total above and its date (MM-DD)
  below, split into Created (`muted`, as draft), Dispatched (`ansi3`, as proposed),
  Merged (`ansi2`) and Failed or dropped (`ansi1`), with a legend below. Hovering a
  bar shows each part's count in a tooltip. In All, the head names the project it
  is for.
- **Footer**, with a 1px `border` above: "aq queue run is running" / "is not
  running" (with Start), folding open to each machine's volumes (free space
  per path), the agent folders' sizes, "Start disk_watch" when it isn't running,
  and Clean temp files.

## How it behaves

- **The project you're in** is the focused terminal's folder (else the shown
  space's), as its git repo's main checkout. Spaces on other computers have none.
- **A project has a queue** when it has `.aq_config/00-queue.user.toml`. The panel
  runs `aq` with `AQ_PROJECT` set to the project. `aq` and `disk_watch` are found on
  the `PATH` of your shell (`$SHELL -c`), here and on other machines.
- **Config values** (`daemon_machine`, whose entry in `machines` has `herdr` and
  `repo`, the machine and folder to run `aq` in; `aq_notes`, the full path of aq's notes
  folder, where `~` is this computer's home, or `vault` and `notes` in a config that has
  no `aq_notes`) are read from `.aq_config/merged.json`, the merged
  config that aq's daemon writes. The panel doesn't parse the TOML files. Until
  `merged.json` is there, the queue has not been started and no `aq` is run for it.
- **What it shows** comes from `aq status --json` and `disk_watch check --json`.
  It reads them again when the notes vault's `tasks/`, `results/` or `review/`
  change (`watchFolder`), and every 30 seconds; disk space every minute.
- **Why a task is in its state** is `reason` of the task in `aq status --json`; with an
  `aq` whose status has no `reason`, a blocked task shows its `blocked_reason`.
- **Search** looks in the graph that is shown: a text matches a task's id (`t238`, `238`),
  its task set (`ts144`) or a part of its title, without upper and lower case. Typing moves
  the view to the first match, Enter to the next and after the last to the first again; an
  empty field takes the marks away. A refresh keeps the text.
- **Cards per day** comes from `aq report stats --json --since 7d`, read when the block
  is opened and, while it is open, with every refresh of the panel.
- **Groups:** proposed, proposed-drop and failed need you; verified impl tasks
  too when the project doesn't merge on its own (`auto_merge` off). Exp tasks
  end at verified, review tasks at reviewed.
- **Buttons:**
  - proposed: Approve (`aq task approve`), a reason box and Reject (`aq task reject`).
  - proposed-drop: Drop (`aq task approve`) or Keep the task (`aq task reject`).
  - verified impl without auto-merge: Keep (`aq task keep`).
  - Messages for design: Send (`aq inbox --send`), Dismiss (`aq inbox --dismiss`) and
    the switch (`aq queue set auto_messages on|off`), one click each. They are yours
    alone, so they ask for the aq password as the other such buttons do; a command
    that fails shows its error under the header.
  - Footer: Start (`aq queue ensure`), Start disk_watch (`disk_watch ensure`).
- **Files** open in Over9k's Preview in the shown space, else the system's viewer.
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
  - `paths.js`: folders in one form on Windows (Over9k's, copied).
  - `queue.svg`: the icon of its button in Over9k's top bar.
- **herdr:**
  - Reading: `focused`, `spaces`, `panes`, `layout`.
  - Files: `watchFolder`, `readTextFile`.
  - `exec` runs `aq`, `disk_watch`, `git`, and `open` / `xdg-open`.
  - `hc machine ls` lists the worker machines.
  - `run` with `space.select`, `tab.select`, `pane.focus` and `agent.focus`.
  - Also `notify` and `shared`.
- **Programs:** `sh` and `git`; `aq` and `disk_watch` on the `PATH` of your shell
  (aq's `install.sh` puts them in `~/.local/bin`).

## Watch out

- The queue itself lives in the project (`aq`, `.aq_config/`); this mod
  only shows it and runs `aq` commands. Without `aq` set up, it says so.
- The project is the git repo's main checkout, so worktrees share one queue.
- `--usage` runs `du` over the agent folders, so sizes are read only while the
  footer is open.
- Preview of task files needs Over9k's Preview in the layout; otherwise the
  system's viewer opens them.

## Done when

- The panel docks on the right and shows the queue of the project you're in.
- A project without `.aq_config/00-queue.user.toml` shows "此项目没有队列"; one with
  it and no `.aq_config/merged.json` shows "这个队列还没启动过".
- A proposed task shows in Needs you; Approve moves it on (as `aq status` shows).
- A command that fails shows its error under the row.
- The footer shows each machine's free space, and Start runs `aq queue ensure`.
