"use strict";
const $ = (s) => document.querySelector(s),
  dlg = $("dialog"),
  view = $("#view"),
  local =
    location.protocol === "file:" ||
    ["localhost", "127.0.0.1"].includes(location.hostname);
const key = "bj2:" + location.pathname,
  read = (k, d) => JSON.parse(localStorage.getItem(key + k) || "null") ?? d,
  store = (k, d) => localStorage.setItem(key + k, JSON.stringify(d));
let db = local ? read("draft", null) : null,
  dirty = !!db,
  folder,
  baseline,
  progress = read("personal", { done: [], stars: [], history: [] }),
  timer,
  working = false;
if (local && !db && location.protocol === "file:") db = read("saved", null);
const uid = () => crypto.randomUUID(),
  esc = (x) =>
    String(x ?? "").replace(
      /[&<>"']/g,
      (m) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[m],
    ),
  icon = (n) => (n ? '<i data-lucide="' + n + '"></i>' : "");
const btn = (act, i, label = "", cls = "", tip = "") =>
  '<button type="button" data-act="' +
  esc(act) +
  '" class="' +
  cls +
  '" title="' +
  esc(tip || label) +
  '" aria-label="' +
  esc(tip || label) +
  '">' +
  icon(i) +
  esc(label) +
  "</button>";
const edit = (...a) => (local ? btn(...a) : ""),
  book = (id) => db.books.find((x) => x.id === id),
  sec = (id) => db.sections.find((x) => x.id === id),
  note = (id) => db.notes.find((x) => x.id === id);
const sections = (b) =>
    db.sections.filter((x) => x.b === b).sort((x, y) => x.order - y.order),
  classes = (s) =>
    db.notes.filter((x) => x.s === s).sort((x, y) => x.num - y.num),
  all = (b) => sections(b).flatMap((x) => classes(x.id)),
  done = (n) => progress.done.includes(n.id),
  star = (n) => progress.stars.includes(n.id),
  recent = () => progress.history.map(note).filter(Boolean);
const percent = (a) =>
  a.length ? Math.round((100 * a.filter(done).length) / a.length) : 0;
const clean = (s) => s.trim().toLowerCase(),
  empty = () => ({ books: [], sections: [], notes: [] });
function toast(msg) {
  clearTimeout(timer);
  $("#toast").textContent = msg;
  timer = setTimeout(() => ($("#toast").textContent = ""), 4400);
}
function go(id = "") {
  dlg.close();
  document.body.classList.remove("opened");
  if (location.hash.slice(1) === id) render();
  else location.hash = id;
  window.scrollTo(0, 0);
}
function change(next, id = location.hash.slice(1)) {
  localStorage.removeItem(key + "saved");
  store("draft", next);
  db = next;
  dirty = true;
  go(id);
  toast("Draft saved in this browser. Save to folder before pushing.");
}
function modal(title, body, submit, action = "Save") {
  dlg.innerHTML =
    '<form><div class="line"><h2>' +
    esc(title) +
    "</h2>" +
    btn("close", "x", "", "plain", "Close") +
    "</div>" +
    body +
    '<p id="err"></p>' +
    (submit
      ? "<footer>" +
        btn("close", "", "Cancel") +
        '<button class="primary">' +
        esc(action) +
        "</button></footer>"
      : "") +
    "</form>";
  dlg.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    try {
      await submit?.(Object.fromEntries(new FormData(e.target)));
    } catch (err) {
      $("#err").textContent = err.message;
    }
  };
  icons();
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
function check(ok, msg) {
  if (!ok) throw Error(msg);
}
function parse(raw) {
  const m = raw
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*\n([\s\S]*)$/);
  check(m, "Start with YAML between two --- lines. See the template.");
  const x = yaml.load(m[1], { schema: yaml.JSON_SCHEMA, maxAliasCount: 0 });
  check(x && typeof x === "object" && !Array.isArray(x), "Invalid metadata");
  const {
    notebook,
    section,
    section_order = 1,
    class_number,
    title,
    ...extra
  } = x;
  check(
    Object.values(extra).every(
      (t) =>
        t === null ||
        typeof t !== "object" ||
        (Array.isArray(t) && t.every((v) => typeof v !== "object")),
    ),
    "Use simple metadata values and lists only.",
  );
  for (let a of [notebook, section, title])
    check(
      typeof a === "string" && a.trim(),
      "Provide notebook, section and title as text.",
    );
  for (let a of [section_order, class_number])
    check(
      Number.isSafeInteger(+a) && +a > 0,
      "Use positive numbers for section_order and class_number.",
    );
  check(m[2].trim(), "Add some class content.");
  JSON.stringify(extra);
  return {
    notebook: notebook.trim(),
    section: section.trim(),
    order: +section_order,
    num: +class_number,
    title: title.trim(),
    extra,
    body: m[2].trim(),
  };
}
function md(n) {
  let s = sec(n.s);
  return (
    "---\n" +
    yaml.dump(
      {
        notebook: book(s.b).name,
        section: s.name,
        section_order: s.order,
        class_number: n.num,
        title: n.title,
        ...n.extra,
      },
      { lineWidth: -1 },
    ) +
    "---\n\n" +
    n.body +
    "\n"
  );
}
function download(file, content) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content]));
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const template =
  '---\nnotebook: JavaScript\nsection: Fundamentals\nsection_order: 1\nclass_number: 6\ntitle: Arrays\ntags: [arrays, javascript]\n---\n\nAn array holds an ordered collection of values.\n\n## Example\n\n~~~js\nconst topics = ["HTML", "CSS"];\nconsole.log(topics[0]);\n~~~\n\n## Quick revision\n\nThe first index is zero.';
function importer() {
  modal(
    "Import notes",
    '<label class="drop">' +
      icon("cloud-upload") +
      '<span id="picked">Drop Markdown files here or click to browse</span><input id="files" type="file" multiple accept=".md,.markdown,text/markdown"></label>' +
      btn("template", "download", "Example .md", "plain") +
      '<label>Or paste Markdown with YAML<textarea name="raw" rows="8" placeholder="' +
      esc(template) +
      '"></textarea></label>',
    async (f) =>
      preview([
        ...(await Promise.all(
          [...$("#files").files].map(async (file) => [
            file.name,
            await file.text(),
          ]),
        )),
        ...(f.raw.trim() ? [["Pasted note", f.raw]] : []),
      ]),
    "Preview import",
  );
}
function preview(files) {
  check(files.length, "Choose files or paste Markdown.");
  let next = structuredClone(db),
    seen = new Set(),
    rows = "",
    errors = [],
    last;
  for (let [name, raw] of files) {
    try {
      const { notebook, section, order, ...v } = parse(raw);
      let b = next.books.find((x) => clean(x.name) === clean(notebook));
      if (!b) {
        b = { id: uid(), name: notebook, color: next.books.length % 5 };
        next.books.push(b);
      }
      let s = next.sections.find(
        (x) => x.b === b.id && clean(x.name) === clean(section),
      );
      if (!s) {
        s = { id: uid(), b: b.id, name: section, order };
        next.sections.push(s);
      }
      let slot = s.id + "/" + v.num;
      check(!seen.has(slot), "Duplicate class number in this batch.");
      seen.add(slot);
      let n = next.notes.find((x) => x.s === s.id && x.num === v.num);
      rows +=
        '<p class="summary">' +
        esc(b.name + " / " + s.name + " / " + v.num) +
        "<br><b>" +
        esc(v.title) +
        "</b>" +
        (n
          ? '<br><label><input type="checkbox" required> Replace ' +
            esc(n.title) +
            "</label>"
          : "") +
        "</p>";
      if (!n) {
        n = { id: uid(), s: s.id };
        next.notes.push(n);
      }
      Object.assign(n, v, { updated: Date.now() });
      last = b.id;
    } catch (e) {
      errors.push(name + " — " + e.message);
    }
  }
  check(!errors.length, errors.join("\n"));
  modal(
    "Review " + count(files.length, "class"),
    rows,
    () => change(next, last),
    "Import",
  );
}
function badge(b) {
  return (
    '<span class="badge c' +
    b.color +
    '">' +
    icon(["braces", "code-xml", "layers", "database", "notebook"][b.color]) +
    "</span>"
  );
}
function row(n) {
  let s = sec(n.s),
    b = book(s.b);
  return (
    '<div class="row">' +
    btn(
      "toggle:" + n.id,
      done(n) ? "check-circle-2" : "circle",
      "",
      done(n) ? "plain green" : "plain",
      done(n) ? "Mark incomplete" : "Mark complete",
    ) +
    '<button class="grow" data-act="go:' +
    n.id +
    '"><strong>' +
    esc(n.title) +
    "</strong><small>" +
    esc(b.name + " / " + s.name) +
    "</small></button><small>Class " +
    n.num +
    "</small>" +
    btn(
      "star:" + n.id,
      "bookmark",
      "",
      star(n) ? "plain filled" : "plain",
      "Bookmark",
    ) +
    edit("note:" + n.id, "ellipsis", "", "plain", "Edit class") +
    "</div>"
  );
}
function list(a, msg = "No classes here yet.") {
  return a.length
    ? '<div class="list">' + a.map(row).join("") + "</div>"
    : '<div class="empty">' + esc(msg) + "</div>";
}
function count(n, label) {
  return n + " " + label + (n === 1 ? "" : label === "class" ? "es" : "s");
}
function card(b) {
  let a = all(b.id);
  return (
    '<div class="card c' +
    b.color +
    '"><div class="line">' +
    badge(b) +
    edit("book:" + b.id, "ellipsis", "", "plain", "Edit notebook") +
    '</div><button class="open" data-act="go:' +
    b.id +
    '">' +
    esc(b.name) +
    "</button><small>" +
    count(sections(b.id).length, "section") +
    " &nbsp; · &nbsp; " +
    count(a.length, "class") +
    '</small><div class="meter"><div style="width:' +
    percent(a) +
    '%"></div></div><div class="line"><small>' +
    a.filter(done).length +
    " of " +
    a.length +
    " completed</small><b>" +
    percent(a) +
    "%</b></div></div>"
  );
}
function home() {
  let last = recent()[0] || db.notes.find((x) => !done(x)) || db.notes[0],
    s = last && sec(last.s);
  return (
    '<div class="line title"><h1>My library</h1>' +
    edit("import", "upload", "Import notes", "primary") +
    "</div>" +
    '<div class="hero"><div><b>' +
    icon("book-open") +
    (last
      ? recent().length
        ? "Continue learning"
        : "Start learning"
      : "Getting started") +
    "</b><h2>" +
    esc(last?.title || "Your first notebook") +
    "</h2><p>" +
    esc(
      last
        ? book(s.b).name + "  /  " + s.name + "  /  Class " + last.num
        : "Import a class or create a notebook.",
    ) +
    "</p>" +
    (last
      ? btn(
          "go:" + last.id,
          "arrow-right",
          recent().length ? "Resume class" : "Open class",
          "ink",
        )
      : edit("book", "plus", "New notebook", "ink")) +
    "</div></div>" +
    '<div class="line heading"><h2>Notebooks <sub>' +
    db.books.length +
    "</sub></h2>" +
    edit("book", "plus", "New notebook", "link") +
    '</div><div class="grid">' +
    db.books.map(card).join("") +
    '</div><div class="line heading"><h2>' +
    (recent().length ? "Recently viewed" : "Latest classes") +
    "</h2>" +
    btn("go:all", "arrow-right", "View all", "link") +
    "</div>" +
    list(
      (recent().length
        ? recent()
        : [...db.notes].sort((a, b) => b.updated - a.updated)
      ).slice(0, 5),
    )
  );
}
function notebook(b) {
  let a = all(b.id);
  return (
    '<div class="line title">' +
    badge(b) +
    "<h1>" +
    esc(b.name) +
    "</h1>" +
    edit("book:" + b.id, "pencil", "", "", "Edit notebook") +
    '</div><div class="line"><small>' +
    a.filter(done).length +
    " of " +
    a.length +
    " completed</small>" +
    edit("section::" + b.id, "plus", "New section", "primary") +
    "</div>" +
    sections(b.id)
      .map(
        (s) =>
          "<details open><summary>" +
          esc(s.order + ". " + s.name) +
          edit("section:" + s.id, "pencil", "", "plain", "Edit section") +
          edit("note::" + s.id, "plus", "New class", "link") +
          "</summary>" +
          list(classes(s.id)) +
          "</details>",
      )
      .join("")
  );
}
function markdown(raw) {
  let html = purify.sanitize(marked.parse(raw), {
    USE_PROFILES: { html: true },
    FORBID_TAGS: [
      "style",
      "form",
      "input",
      "button",
      "textarea",
      "video",
      "audio",
      "iframe",
      "img",
      "source",
      "select",
      "dialog",
    ],
    FORBID_ATTR: ["style", "class", "id", "name"],
    ALLOW_DATA_ATTR: false,
  });
  let d = document.createElement("div");
  d.innerHTML = html;
  d.querySelectorAll("a").forEach((a) => {
    if (!/^https?:/i.test(a.getAttribute("href") || ""))
      a.removeAttribute("href");
    a.rel = "noreferrer";
    a.target = "_blank";
  });
  d.querySelectorAll("pre code").forEach((c) => {
    c.innerHTML = hl.highlightAuto(c.textContent).value;
    c.parentNode.insertAdjacentHTML(
      "beforeend",
      btn("copy", "copy", "", "plain", "Copy code"),
    );
  });
  return d.innerHTML;
}
function reader(n) {
  let s = sec(n.s),
    b = book(s.b),
    a = all(b.id),
    i = a.indexOf(n),
    raw = n.body.replace(/^# (.+)\n/, (m, t) =>
      clean(t) === clean(n.title) ? "" : m,
    );
  if (progress.history[0] !== n.id) {
    progress.history = [
      n.id,
      ...progress.history.filter((id) => id !== n.id),
    ].slice(0, 60);
    store("personal", progress);
  }
  return (
    '<div class="line tools">' +
    btn("go:" + b.id, "arrow-left", b.name, "link") +
    btn("star:" + n.id, "bookmark", "", star(n) ? "filled" : "", "Bookmark") +
    btn("export:" + n.id, "download", "", "", "Export Markdown") +
    btn("font", "text", "", "", "Change font size") +
    edit("note:" + n.id, "pencil", "Edit") +
    "</div><article><small>" +
    esc(s.name) +
    " · Class " +
    n.num +
    "</small><h1>" +
    esc(n.title) +
    '</h1><div class="prose">' +
    markdown(raw) +
    '</div><div class="line nav">' +
    (i ? btn("go:" + a[i - 1].id, "arrow-left", "Previous") : "<span></span>") +
    btn(
      "toggle:" + n.id,
      "check",
      done(n) ? "Completed" : "Mark complete",
      done(n) ? "green" : "primary",
    ) +
    (a[i + 1]
      ? btn("go:" + a[i + 1].id, "arrow-right", "Next", "reverse")
      : "<span></span>") +
    "</div></article>"
  );
}
function render() {
  if (!db) return;
  let id = location.hash.slice(1),
    n = note(id),
    b = book(n ? sec(n.s).b : id),
    dark = read("dark", false);
  document.body.classList.toggle("dark", dark);
  document.documentElement.style.setProperty(
    "--reading",
    read("size", 17) + "px",
  );
  $("aside").innerHTML =
    '<div class="brand"><span>' +
    icon("library-big") +
    "</span>ByJangam</div>" +
    [
      ["", "layout-grid", "Library"],
      ["stars", "bookmark", "Bookmarks"],
      ["review", "graduation-cap", "Revision"],
      ["all", "file-text", "All classes"],
    ]
      .map(([k, i, t]) => btn("go:" + k, i, t, k === id ? "active" : ""))
      .join("") +
    '<div class="line label">Notebooks' +
    edit("book", "plus", "", "plain", "New notebook") +
    "</div><nav>" +
    db.books
      .map(
        (x) =>
          '<button data-act="go:' +
          x.id +
          '" class="' +
          (x === b ? "active" : "") +
          '">' +
          badge(x) +
          "<span>" +
          esc(x.name) +
          "</span><small>" +
          all(x.id).length +
          "</small></button>",
      )
      .join("") +
    '</nav><div class="base">' +
    (local
      ? btn("connect", "folder-open", "Open folder") +
        btn(
          "save",
          "folder-sync",
          dirty ? "Save changes •" : "Save to folder",
        ) +
        btn("zip", "download", "Export data ZIP") +
        btn("reset", "rotate-ccw", "Clear library")
      : "") +
    "<small>" +
    icon(local ? "hard-drive" : "globe") +
    (local
      ? dirty
        ? "Browser draft"
        : folder
          ? "Folder loaded"
          : read("saved", null)
            ? "Cached library"
            : "Local editor"
      : "Public reader") +
    "</small></div>";
  $("header").innerHTML =
    btn("menu", "menu", "", "plain mobile", "Menu") +
    '<div class="crumb">' +
    btn("go:", "library-big", "Notes", "plain") +
    icon("chevron-right") +
    esc(
      b?.name ||
        { stars: "Bookmarks", review: "Revision", all: "All classes" }[id] ||
        "Library",
    ) +
    '</div><button class="search" data-act="search">' +
    icon("search") +
    "Search notes…<kbd>Ctrl K</kbd></button>" +
    btn("dark", dark ? "sun" : "moon", "", "plain", "Toggle theme");
  view.innerHTML = n
    ? reader(n)
    : b
      ? notebook(b)
      : id === "stars"
        ? "<h1>Bookmarks</h1>" +
          list(db.notes.filter(star), "Bookmark a class to revisit it here.")
        : id === "all"
          ? "<h1>All classes</h1>" + list(db.books.flatMap((x) => all(x.id)))
          : id === "review"
            ? "<h1>Revision</h1>" +
              db.notes
                .map((x) => {
                  let part = x.body
                    .split(
                      /^##\s+(?:quick revision|key takeaways|cheat sheet)\s*$/im,
                    )[1]
                    ?.split(/^## /m)[0];
                  return (
                    "<details><summary>" +
                    esc(x.title) +
                    '</summary><div class="prose">' +
                    markdown(part || x.body.split("\n\n")[0]) +
                    "</div>" +
                    btn("go:" + x.id, "arrow-right", "Open class", "link") +
                    "</details>"
                  );
                })
                .join("")
            : home();
  icons();
}
const field = (label, name, val = "", type = "text") =>
  "<label>" +
  label +
  '<input required name="' +
  name +
  '" type="' +
  type +
  '" value="' +
  esc(val) +
  '" ' +
  (type === "number" ? 'min="1" step="1" max="999999999"' : "") +
  "></label>";
const select = (label, name, opts, val) =>
  "<label>" +
  label +
  '<select name="' +
  name +
  '">' +
  opts
    .map(
      ([k, t]) =>
        '<option value="' +
        esc(k) +
        '" ' +
        (k == val ? "selected" : "") +
        ">" +
        esc(t) +
        "</option>",
    )
    .join("") +
  "</select></label>";
function editor(kind, id, parent) {
  let next = structuredClone(db),
    arr = next[kind + "s"],
    x = arr.find((v) => v.id === id),
    v = x || { id: uid() },
    form = "",
    isNote = kind === "note";
  if (!x) arr.push(v);
  if (kind === "book")
    form =
      field("Notebook name", "name", v.name) +
      select(
        "Color",
        "color",
        ["Violet", "Teal", "Apricot", "Blue", "Rose"].map((t, i) => [i, t]),
        v.color ?? db.books.length % 5,
      );
  if (kind === "section")
    form =
      field("Section name", "name", v.name) +
      field(
        "Position",
        "order",
        v.order ?? Math.max(0, ...sections(parent).map((s) => s.order)) + 1,
        "number",
      ) +
      select(
        "Notebook",
        "b",
        db.books.map((b) => [b.id, b.name]),
        v.b || parent,
      );
  if (isNote)
    form =
      field("Class title", "title", v.title) +
      select(
        "Section",
        "s",
        db.sections.map((s) => [s.id, book(s.b).name + " / " + s.name]),
        v.s || parent,
      ) +
      field(
        "Class number",
        "num",
        v.num ?? Math.max(0, ...classes(parent).map((n) => n.num)) + 1,
        "number",
      ) +
      '<label>Markdown<textarea required name="body" rows="11">' +
      esc(v.body) +
      "</textarea></label>" +
      btn("preview", "book-open", "Preview", "link") +
      '<div class="prose" id="preview"></div>';
  modal(
    (x ? "Edit " : "New ") +
      { book: "notebook", section: "section", note: "class" }[kind],
    form +
      (x
        ? btn("delete:" + kind + ":" + id, "trash-2", "Delete", "danger")
        : ""),
    (f) => {
      for (let [k, val] of Object.entries(f)) {
        check(val.trim(), "Fill all fields.");
        v[k] = ["order", "num", "color"].includes(k) ? Number(val) : val.trim();
      }
      if (isNote) {
        check(
          !db.notes.some((t) => t.id !== id && t.s === v.s && t.num === v.num),
          "Class number already used.",
        );
        v.updated = Date.now();
      } else
        check(
          !db[kind + "s"].some(
            (t) =>
              t.id !== id && t.b === v.b && clean(t.name) === clean(v.name),
          ),
          "Name already used.",
        );
      change(next, v.b || v.id);
    },
  );
}
function remove(kind, id) {
  let next = structuredClone(db),
    ids =
      kind === "book"
        ? sections(id).map((s) => s.id)
        : kind === "section"
          ? [id]
          : [];
  next.notes = next.notes.filter((n) => n.id !== id && !ids.includes(n.s));
  next.sections = next.sections.filter((s) => !ids.includes(s.id));
  next.books = next.books.filter((b) => b.id !== id);
  modal(
    "Delete " +
      ({ book: book, section: sec, note: note }[kind](id).name ||
        note(id)?.title) +
      "?",
    "This removes " +
      (db.notes.length - next.notes.length) +
      " classes from the library.",
    () => change(next, ""),
    "Delete",
  );
}
// Each note is a Markdown file. The index stores stable IDs and display order.
function files() {
  let out = {},
    idx = structuredClone(db);
  idx.notes = idx.notes.map(({ id, s, updated }) => ({ id, s, updated }));
  for (let n of db.notes) out[n.id + ".md"] = md(n);
  out["index.json"] = JSON.stringify(idx, null, 2);
  return out;
}
async function load(raw, get) {
  const d = JSON.parse(raw);
  if (d.demo) return structuredClone(demo);
  check(
    [d.books, d.sections, d.notes].every(Array.isArray),
    "Invalid library index.",
  );
  const ids = new Set();
  for (let x of [...d.books, ...d.sections, ...d.notes]) {
    check(/^[a-zA-Z0-9-]+$/.test(x.id) && !ids.has(x.id), "Invalid ID");
    ids.add(x.id);
  }
  for (let b of d.books)
    check([0, 1, 2, 3, 4].includes(b.color), "Invalid notebook");
  for (let s of d.sections)
    check(
      d.books.some((b) => b.id === s.b) && Number.isSafeInteger(s.order),
      "Invalid section",
    );
  let queue = d.notes.slice();
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (queue.length) {
        let n = queue.shift();
        check(
          d.sections.some((s) => s.id === n.s),
          "Invalid class",
        );
        let { body, title, num, extra } = parse(await get(n.id + ".md"));
        Object.assign(n, { body, title, num, extra });
      }
    }),
  );
  return d;
}
async function disk(dir, name) {
  return (await (await dir.getFileHandle(name)).getFile()).text();
}
async function pick() {
  check(
    window.showDirectoryPicker,
    "Use desktop Chrome or Edge, or export a data ZIP.",
  );
  const root = await showDirectoryPicker({ mode: "readwrite" });
  const dir = await root.getDirectoryHandle("data");
  check(
    (await disk(root, "index.html")).includes("ByJangam"),
    "Select the extracted Notes project folder.",
  );
  return dir;
}
async function connect() {
  if (
    dirty &&
    !confirm("Replace your browser draft with the selected folder contents?")
  )
    return;
  let dir = await pick(),
    raw = await disk(dir, "index.json"),
    fresh = await load(raw, (name) => disk(dir, name));
  folder = dir;
  baseline = raw;
  db = fresh;
  dirty = false;
  localStorage.removeItem(key + "draft");
  store("saved", db);
  go();
  toast("Folder loaded. Save changes before closing.");
}
async function save() {
  let dir = folder || (await pick()),
    raw = await disk(dir, "index.json"),
    old = JSON.parse(raw);
  if (folder)
    check(
      raw === baseline,
      "Folder changed. Export a backup and reopen the folder.",
    );
  else if (!old.demo)
    check(
      confirm(
        "Overwrite saved library with this browser snapshot? Open folder first to load existing notes.",
      ),
      "Save cancelled.",
    );
  const out = files(),
    stale = (old.notes || []).filter(
      (n) => /^[a-f0-9-]{36}$|^n\d+$/.test(n.id) && !out[n.id + ".md"],
    );
  if (
    stale.length &&
    !confirm(
      "Remove " + stale.length + " previously saved class files from data?",
    )
  )
    return;
  for (let [name, content] of Object.entries(out)) {
    let w = await (
      await dir.getFileHandle(name, { create: true })
    ).createWritable();
    await w.write(content);
    await w.close();
  }
  for (let n of stale)
    await dir.removeEntry(n.id + ".md").catch((e) => {
      if (e.name !== "NotFoundError") throw e;
    });
  folder = dir;
  baseline = out["index.json"];
  dirty = false;
  localStorage.removeItem(key + "draft");
  store("saved", db);
  render();
  toast("Saved to data/. Review, commit and push to publish.");
}
document.addEventListener("change", (e) => {
  if (e.target.id === "files")
    $("#picked").textContent =
      count(e.target.files.length, "file") + " selected";
});
function search() {
  modal(
    "Search notes",
    '<input autofocus id="query" placeholder="Search titles, text, tags and notebooks"><div id="results"></div>',
  );
  let q = $("#query");
  q.oninput = () => {
    $("#results").innerHTML = list(
      db.notes
        .filter((n) => clean(md(n)).includes(clean(q.value)))
        .slice(0, 50),
      "No results",
    );
    icons();
  };
  q.focus();
  q.oninput();
}
async function run(a) {
  let [cmd, id, parent] = a.split(":");
  switch (cmd) {
    case "menu":
      document.body.classList.toggle("opened");
      return;
    case "close":
      dlg.close();
      return;
    case "go":
      go(id);
      return;
    case "dark":
      store("dark", !read("dark", false));
      render();
      return;
    case "font":
      store("size", read("size", 17) >= 21 ? 15 : read("size", 17) + 2);
      render();
      return;
    case "search":
      search();
      return;
    case "copy":
      return;
    case "export":
      download("class-" + note(id).num + ".md", md(note(id)));
      return;
    case "star":
    case "toggle": {
      let k = cmd === "star" ? "stars" : "done",
        arr = progress[k];
      progress[k] = arr.includes(id)
        ? arr.filter((i) => i !== id)
        : [...arr, id];
      store("personal", progress);
      if (dlg.open) $("#query")?.oninput();
      else render();
      return;
    }
  }
  if (!local) return;
  if (dlg.open && cmd === "note") dlg.close();
  if (cmd === "reset") document.body.classList.remove("opened");
  switch (cmd) {
    case "book":
    case "note":
    case "section":
      editor(cmd, id, parent);
      break;
    case "delete":
      remove(id, parent);
      break;
    case "preview":
      $("#preview").innerHTML = markdown(dlg.querySelector("textarea").value);
      icons();
      break;
    case "import":
      importer();
      break;
    case "template":
      download("example.md", template);
      break;
    case "reset":
      modal(
        "Clear library?",
        "Remove all notebooks and classes from this draft. Save to folder to apply.",
        () => change(empty(), ""),
        "Clear library",
      );
      break;
    case "connect":
      await connect();
      break;
    case "save":
      await save();
      break;
    case "zip":
      download(
        "notes-data.zip",
        zipSync(
          Object.fromEntries(
            Object.entries(files()).map(([k, v]) => ["data/" + k, strToU8(v)]),
          ),
        ),
      );
      break;
  }
}
document.onclick = async (e) => {
  let el = e.target.closest("[data-act]");
  if (!el || working) return;
  e.preventDefault();
  let a = el.dataset.act;
  try {
    if (a === "copy") {
      await navigator.clipboard.writeText(
        el.parentNode.querySelector("code").textContent,
      );
      toast("Copied");
      return;
    }
    if (a === "save" || a === "connect") {
      working = true;
      document.body.classList.remove("opened");
    }
    await run(a);
  } catch (err) {
    if (err.name !== "AbortError")
      toast(
        err.name === "QuotaExceededError"
          ? "Draft too large for browser storage. Save or export a smaller library."
          : err.message,
      );
  } finally {
    working = false;
  }
};
document.onkeydown = (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "k") {
    e.preventDefault();
    if (!dlg.open) search();
  }
};
window.onhashchange = () => {
  dlg.close();
  render();
  scrollTo(0, 0);
};
async function start() {
  async function get(name) {
    let r = await fetch("data/" + name, { cache: "no-cache" });
    check(r.ok, "Cannot load " + name);
    return r.text();
  }
  db ??=
    location.protocol === "file:"
      ? structuredClone(demo)
      : await load(await get("index.json"), get);
  render();
  if (local && !dirty && !folder && location.protocol === "file:")
    toast(
      read("saved", null)
        ? "Cached library • Open folder to refresh."
        : "Sample library • Open folder to load saved classes.",
    );
}
start().catch((e) => (view.textContent = e.message));
