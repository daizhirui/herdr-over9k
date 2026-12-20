// The note reader (queue_panel.zh 2.3.1, decisions 304 and 305): one read-only Markdown view of a
// task's notes in the right half of the main area, the Queue panel staying outside it.
// Two copies of the mod work together through the shared value NOTE: the panel asks for a note
// (showNote), and the reader copy (props().view "reader") shows it. The reader copy is the
// layout's `note-reader` block, or, in a layout without one, a window of its own.
// It reads the file, watches its folder and never writes a note or runs aq.

import { div } from "gpui-kit";
import { v_flex, h_flex, TextView, InputState, Input, ScrollHandle } from "gpui-base";
import { theme, readTextFile, watchFolder, run, layout, props, shared, setShared, openOverlay, closeOverlay } from "herdr";
import { exec, panes, spaces, terminals } from "./paths.js";

// { seq, open, token, folder, project, task, label, title, files: [[kind, path]], kind, prior }
const NOTE = "over9k-queue.note";
const POLL_MS = 2000; // a change the watch missed, such as access taken away, shows by then
export const FILE_LABELS = { card: "Card", result: "Result", review: "Review", verify: "Finding check", verification: "Acceptance", analysis: "Analysis" };

// The terminal or Chat pane of `focus` (herdr's focused()), where Close gives the keyboard back to.
export const focusSource = (focus) => (focus?.pane || focus?.terminal ? { pane: focus.pane, terminal: focus.terminal, tab: focus.tab } : null);

// The layout's reader block and the block left of it, or null: a layout without one.
function readerSlot(node = layout()) {
  const children = node?.children ?? [];
  for (const [i, child] of children.entries()) {
    if (child.content?.mod === "over9k-queue" && child.content.props?.view === "reader") return { node: child, left: children[i - 1] };
    const found = readerSlot(child);
    if (found) return found;
  }
  return null;
}

// The selected file of a note, and the key its watch, reads and reading position are kept under.
function selectedFile(note) {
  const path = note.files.find(([kind]) => kind === note.kind)?.[1];
  return { path, key: `${note.folder}\n${path}` };
}

// The note on screen, or null.
export function openNoteState() {
  const note = shared(NOTE);
  return note?.open && !readerSlot()?.node.hidden ? note : null;
}

// Panel side: shows `kind` of a task's notes. `prior` is the focusSource at the click, else the one
// last seen. Returns the id of the reader's window, or `windowId` as it was.
export function showNote({ folder, project, task, label, kind, focus, lastFocus }, windowId) {
  const reading = openNoteState();
  const note = {
    seq: (shared(NOTE)?.seq ?? 0) + 1, open: true, token: reading?.token ?? null,
    folder, project, task: task.id, label, title: task.title || task.id,
    files: Object.entries(task.files), kind, prior: focus ?? reading?.prior ?? lastFocus ?? null,
  };
  const slot = readerSlot();
  if (slot) {
    setShared(NOTE, note);
    if (!reading) {
      // Equal halves each time it opens; a divider dragged while reading stays until Close.
      for (const block of [slot.left, slot.node]) if (block) run("layout.resize", { id: block.id, weight: 1 });
      run("layout.show", { id: slot.node.id });
    }
    return windowId;
  }
  if (reading && windowId) {
    setShared(NOTE, note);
    return windowId;
  }
  const token = `${Date.now().toString(36)}-${note.seq}`;
  setShared(NOTE, { ...note, token });
  return openOverlay({ mod: "over9k-queue", kind: "window", key: NOTE, width: 0.45, height: 0.9, props: { view: "reader", token } });
}

// Panel side, after a load: the tabs follow the task's files. The selected file keeps its tab when
// aq no longer lists it, so that the reader can say that it is missing.
export function refreshNoteTabs(projects) {
  const note = shared(NOTE);
  if (!note?.open) return;
  const task = projects[note.folder]?.data?.tasks?.find((x) => x.id === note.task);
  if (!task) return;
  const files = Object.entries(task.files ?? {});
  const selected = note.files.find(([kind]) => kind === note.kind);
  if (selected && !files.some(([kind]) => kind === note.kind)) files.push(selected);
  if (JSON.stringify(files) !== JSON.stringify(note.files)) setShared(NOTE, { ...note, files });
}

// A note file in Obsidian (obsidian://open?path=<absolute path>), else the
// system's viewer on the file itself. The URL is one argument of exec, no shell.
function openInObsidian(path) {
  const url = `obsidian://open?path=${encodeURIComponent(path)}`;
  const ok = (r) => r?.code === 0;
  const viewer = () => exec("open", [path]).catch(() => exec("xdg-open", [path]).catch(() => null));
  const linux = () => exec("xdg-open", [url]).then((r) => { if (!ok(r)) return viewer(); }, viewer);
  exec("open", [url]).then((r) => { if (!ok(r)) return linux(); }, linux);
}

// Gives the keyboard back to where it was before reading, only while that is still in the shown
// tab: focusing anything else could land in another project's terminal.
function restoreFocus(prior) {
  if (!prior || !spaces().find((s) => s.active)?.tabs.some((tab) => tab.active && tab.id === prior.tab)) return;
  if (prior.pane) {
    if (panes().some((p) => p.pane === prior.pane && p.tab === prior.tab)) run("pane.focus", { pane: prior.pane });
  } else if (terminals().some((x) => x.address === prior.terminal && x.state === "live")) {
    run("pane.focus", { terminal: prior.terminal });
  }
}

// Front matter as a code block: as Markdown, its last line and `---` would make a heading.
const renderable = (text) => text.replace(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?=\r?\n|$)/, "~~~~yaml\n$1\n~~~~");

// One source line as Markdown that shows it literally: { markdown, at }, where at[i] is where the
// line's UTF-16 offset i is in `markdown`, for highlight_range.
function literalLine(line) {
  let markdown = "", indent = true;
  const at = [];
  for (const unit of line.split("")) {
    at.push(markdown.length);
    indent = indent && (unit === " " || unit === "\t");
    if (indent) markdown += unit === " " ? "&#32;" : "&#9;";
    else markdown += /[!-/:-@[-`{-~]/.test(unit) ? `\\${unit}` : unit;
  }
  at.push(markdown.length);
  return { markdown, at };
}

// Every place `query` is in the lines, without upper and lower case: [{ line, start, end }].
function findInLines(lines, query) {
  if (!query) return [];
  const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu");
  return lines.flatMap((text, line) => [...text.matchAll(pattern)].map((m) => ({ line, start: m.index, end: m.index + m[0].length })));
}

const readError = (e) => {
  const why = String(e?.message ?? e);
  return /permission denied|access (is )?denied|not permitted/i.test(why) ? `Access denied: ${why}` : `The file cannot be read: ${why}`;
};

// The reader copy of the mod. main.js hands it init, render and close.
export class NoteReader {
  init(cx) {
    this.props = props() ?? {};
    this.seq = null; // the last request taken
    this.key = null; // "folder\npath" of the file on screen
    this.path = null;
    this.text = null; // null while it is read, and after a failed read
    this.error = null;
    this.readSeq = 0; // a newer read, or Close, makes an older one's answer stale
    this.watching = null;
    this.source = false; // the Source switch: the file's lines as they are
    this.at = 0; // the match the view is at
    this.searches = new Map(); // "folder\npath" -> { query, at }: the search as the file's lines last showed it
    this.scrollPending = false;
    this.handles = new Map(); // "folder\npath\nrendered|lines" -> ScrollHandle: each keeps its position
    this.handle = cx.focus_handle();
    this.query = InputState.new({ placeholder: "Find in note" });
    this.query.on("change", (_e, cx) => { this.at = 0; this.scrollPending = true; cx.notify(); });
    this.query.on("submit", (_e, cx) => this.step(1, cx));
    cx.timer.every(100, (cx) => this.sync(cx)); // a click in the panel reaches this copy
    this.sync(cx);
  }

  // Takes the shared request: a new file is read and watched.
  sync(cx) {
    const note = shared(NOTE);
    if (!note?.open) {
      if (this.key) { this.drop(); cx.notify(); }
      return;
    }
    const { path, key } = selectedFile(note);
    const asked = note.seq !== this.seq;
    this.seq = note.seq;
    if (asked) {
      this.handle.focus();
      cx.timer.after(50, () => this.handle.focus()); // the reader is drawn after this frame
    }
    if (key === this.key) {
      if (asked) this.read(cx);
      return;
    }
    this.drop();
    this.key = key;
    this.path = path;
    // Back to a file under the same search: the same match, and the view stays where it was.
    // Else the view goes to the first match.
    const left = this.searches.get(key), query = this.query.value();
    const back = left?.query === query;
    this.at = back ? left.at : 0;
    this.scrollPending = Boolean(query) && !back;
    this.prepareScroll();
    this.watch(cx);
    this.read(cx);
    cx.notify();
  }

  // The file's two scroll handles. Herdr refuses ScrollHandle.new() during render, so they are
  // made when the file is selected.
  prepareScroll() {
    for (const view of ["rendered", "lines"]) {
      const key = `${this.key}\n${view}`;
      if (!this.handles.has(key)) this.handles.set(key, ScrollHandle.new());
    }
  }

  // Forgets the file on screen: its watch is released and a read of it in flight is stale.
  drop() {
    this.watching?.cancel?.();
    this.watching = null;
    this.readSeq++;
    this.key = null;
    this.path = null;
    this.text = null;
    this.error = null;
  }

  // The folder, not the file: a file replaced at the same path is then seen too.
  watch(cx) {
    const path = this.path, dir = path.slice(0, path.lastIndexOf("/"));
    cx.spawn(async (cx) => {
      while (this.path === path) {
        const wait = watchFolder(dir);
        this.watching = wait;
        const changed = await wait.catch?.(() => null); // no watch: the poll still reads
        if (this.watching !== wait || !changed?.length) return;
        this.read(cx);
      }
    });
  }

  read(cx) {
    const path = this.path, seq = ++this.readSeq;
    cx.spawn(async (cx) => {
      let text = null, error = null;
      try {
        text = await readTextFile(path);
        if (text == null) error = "The file is missing.";
      } catch (e) {
        error = readError(e);
      }
      if (seq !== this.readSeq) return;
      // The next poll is set only now, so that a poll never makes a slow read stale.
      cx.timer.after(POLL_MS, (cx) => { if (seq === this.readSeq) this.read(cx); });
      if (text === this.text && error === this.error) return;
      this.text = text;
      this.error = error;
      cx.notify();
    });
  }

  select(kind, cx) {
    const note = shared(NOTE);
    // A tab drawn before a refresh can name a note that aq no longer lists.
    if (!note?.open || !note.files.some(([k]) => k === kind)) return;
    setShared(NOTE, { ...note, kind });
    this.sync(cx);
  }

  step(by, cx) {
    const n = findInLines((this.text ?? "").split(/\r?\n/), this.query.value()).length;
    if (n) this.at = (this.at + by + n) % n;
    this.scrollPending = true;
    cx.notify();
  }

  // Close and Escape: the reader only, and the keyboard goes back.
  dismiss(cx) {
    const note = shared(NOTE);
    if (note) setShared(NOTE, { ...note, open: false });
    this.drop();
    if (this.props.overlay) closeOverlay(this.props.overlay);
    else {
      const slot = readerSlot();
      if (slot) run("layout.hide", { id: slot.node.id });
    }
    restoreFocus(note?.prior);
    cx.notify();
  }

  // The copy is closing (its window, or a layout switch). A window that goes is no longer read
  // from; the layout's block shows the note again when it comes back.
  release() {
    this.drop();
    const note = shared(NOTE);
    if (this.props.overlay && note?.open && note.token === this.props.token) setShared(NOTE, { ...note, open: false });
  }

  // The file's text: rendered, or its lines while the reader searches or shows the source.
  body(text, error, matches, lines) {
    const t = theme();
    const state = (id, text, color) => div().id(id).flex_1().px(14).py(10).text_size(12).text_color(color).whitespace_normal().child(text);
    if (error) return state("note-error", `${error}\n${this.path}`, t.ansi1);
    if (text == null) return state("note-loading", "Loading…", t.dim);
    if (text === "") return state("note-empty", "This note is empty.", t.dim);
    const view = this.query.value() || this.source ? "lines" : "rendered";
    const scroll = this.handles.get(`${this.key}\n${view}`);
    const area = v_flex().id(`note-scroll-${this.key}-${view}`).flex_1().min_h(0).overflow_y_scrollbar().track_scroll(scroll).px(14).py(10);
    if (view === "rendered") {
      return area.child(div().flex_none().w_full()
        .child(TextView.markdown(`note-md-${this.key}`, renderable(text)).selectable(true).raw_html(false).text_size(13)));
    }
    if (this.scrollPending && matches.length) {
      scroll.scroll_to_item(matches[this.at].line);
      this.scrollPending = false;
    }
    this.searches.set(this.key, { query: this.query.value(), at: this.at });
    return area.children(lines.map((line, i) => {
      if (!line) return div().flex_none().h(18);
      const { markdown, at } = literalLine(line);
      let view = TextView.markdown(`note-line-${i}-${this.key}`, markdown).selectable(true).raw_html(false).text_size(12);
      for (const [n, m] of matches.entries()) {
        if (m.line === i) view = view.highlight_range(at[m.start], at[m.end], t.ansi3 + (n === this.at ? "aa" : "40"));
      }
      return div().flex_none().w_full().child(view);
    }));
  }

  render() {
    const t = theme();
    const note = shared(NOTE);
    const button = (id, label, fn) => div().id(id).h(22).px(8).flex_none().flex().items_center().rounded(5).cursor_pointer()
      .border_1().border_color(t.border).text_size(11.5).hover((s) => s.bg(t.hover))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation()) // in a window, the press would drag it
      .on_click((_e, cx) => { cx.stop_propagation(); fn(cx); cx.notify(); }).child(label);
    const root = v_flex().id("note-reader").track_focus(this.handle).size_full().min_h(0).min_w(0).rounded(10).overflow_hidden()
      .bg(t.background).border_1().border_color(t.border).text_color(t.foreground).text_size(13)
      .on_key_down((e, cx) => { if (e.key === "escape") { cx.stop_propagation(); this.dismiss(cx); } });
    if (!note?.open) {
      return root.child(h_flex().px(14).py(10).gap(8).items_center()
        .child(div().flex_1().text_size(12).text_color(t.dim).child("No note is open"))
        .child(button("note-close", "Close", (cx) => this.dismiss(cx))));
    }
    // A new request is drawn before sync takes it: never the last file under the new heading.
    const { path, key } = selectedFile(note);
    const text = key === this.key ? this.text : null, error = key === this.key ? this.error : null;
    const lines = (text ?? "").split(/\r?\n/);
    const query = this.query.value();
    const matches = findInLines(lines, query);
    if (text != null && this.at >= matches.length) this.at = 0; // while loading, the number stays
    return root
      .child(h_flex().id("note-title").flex_none().min_h(38).px(14).gap(8).items_center()
        .child(div().flex_none().text_size(11.5).text_color(t.muted).child(note.project))
        .child(div().flex_none().text_size(11.5).text_color(t.dim).child(note.label))
        .child(div().flex_1().min_w(0).truncate().font_semibold().child(note.title))
        .child(button("note-obsidian", "Open in Obsidian", () => openInObsidian(path)))
        .child(button("note-close", "Close", (cx) => this.dismiss(cx))))
      .child(h_flex().id("note-tabs").flex_none().flex_wrap().px(10).gap(2)
        .children(note.files.map(([kind]) => div().id(`note-tab-${kind}`).h(22).px(8).flex_none().flex().items_center().rounded(5).cursor_pointer()
          .text_size(11.5).text_color(kind === note.kind ? t.foreground : t.muted).when(kind === note.kind, (el) => el.bg(t.raised))
          .hover((s) => s.bg(t.hover).text_color(t.foreground))
          .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
          .on_click((_e, cx) => { this.select(kind, cx); cx.notify(); })
          .child(FILE_LABELS[kind] ?? kind))))
      .child(h_flex().id("note-find").flex_none().px(10).py(5).gap(6).items_center().border_b(1).border_color(t.border)
        .child(div().flex_1().min_w(0).on_mouse_down("left", (_e, cx) => cx.stop_propagation())
          .child(Input.new(this.query).w_full().h(22).px(6).rounded(5).bg(t.raised).text_size(11.5).text_color(t.foreground)))
        .when(Boolean(query), (el) => el
          .child(div().id("note-count").flex_none().text_size(10.5).text_color(t.dim).child(matches.length ? `${this.at + 1}/${matches.length}` : "no match"))
          .child(button("note-previous", "↑", (cx) => this.step(-1, cx)))
          .child(button("note-next", "↓", (cx) => this.step(1, cx))))
        .child(button("note-source", this.source ? "Rendered" : "Source", () => { this.source = !this.source; })))
      .child(v_flex().id("note-body").flex_1().min_h(0).on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .child(this.body(text, error, matches, lines)));
  }
}
