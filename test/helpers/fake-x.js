// content.js を、偽のDOM（X のタイムラインに似せた最小限の部品）の上で丸ごと動かすための道具。
// 本体は変えずに vm で読み込み、キー入力・ホイールを流して、スクロール位置や印を確かめる。
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");

const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "content.js"), "utf8");

// [attr] [attr="v"] を並べただけの単純なセレクタに対応する（それ以外は一致しない扱い）
const matchSimple = (el, sel) => {
  if (!el || !el.tag) return false;
  if (/[:>+~ ]/.test(sel)) return false;
  const m = sel.match(/^([a-z0-9]*)((?:\[[^\]]+\])*)$/i);
  if (!m) return false;
  if (m[1] && m[1].toLowerCase() !== el.tag) return false;
  const attrs = [...m[2].matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)];
  return attrs.every(([, k, v]) => (v === undefined ? el.attrs.has(k) : el.attrs.get(k) === v));
};
const matches = (el, selector) => selector.split(",").some((s) => matchSimple(el, s.trim()));

class FakeEl {
  constructor(tag, attrs = {}, opts = {}) {
    this.tag = tag;
    this.attrs = new Map(Object.entries(attrs));
    this.children = [];
    this.parentElement = null;
    this.tabIndex = opts.tabIndex ?? -1;
    this.rectFn = opts.rect || null;
    this.paused = true;
    this.isContentEditable = false;
    this.style = { setProperty() {}, display: "" };
    this.scrollHeight = 0;
    this.clientHeight = 0;
  }
  append(...kids) {
    for (const k of kids) { k.parentElement = this; this.children.push(k); }
    return this;
  }
  setAttribute(k, v = "") { this.attrs.set(k, v); }
  removeAttribute(k) { this.attrs.delete(k); }
  hasAttribute(k) { return this.attrs.has(k); }
  get isConnected() { return this._detached ? false : true; }
  getBoundingClientRect() {
    const r = this.rectFn ? this.rectFn() : { top: 0, height: 0 };
    return { top: r.top, height: r.height, bottom: r.top + r.height, left: 0, right: 0, width: 0 };
  }
  closest(sel) {
    for (let e = this; e; e = e.parentElement) if (matches(e, sel)) return e;
    return null;
  }
  contains(o) {
    for (let e = o; e; e = e.parentElement) if (e === this) return true;
    return false;
  }
  all() { return this.children.flatMap((c) => [c, ...c.all()]); }
  querySelectorAll(sel) { return this.all().filter((e) => matches(e, sel)); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  focus() { this.focused = true; }
  pause() { this.paused = true; }
  appendChild(k) { this.append(k); return k; }
}

class MediaEl extends FakeEl {
  constructor() { super("video"); }
}

// timeline: [{ height }...] 縦に並べる。先頭の top は firstTop（X の固定ヘッダーの下）
const createEnv = ({ pathname = "/home", search = "", heights = [300, 300, 300], firstTop = 100, vh = 800 } = {}) => {
  const listeners = { window: {}, document: {} };
  const timers = [];
  const st = { scrollY: 0, scrolls: [], vh };
  const classes = new Set();

  const body = new FakeEl("body");
  const col = new FakeEl("div", { "data-testid": "primaryColumn" });
  body.append(col);

  const posts = [];
  const makePost = (h, i) => {
    const cell = new FakeEl("div", { "data-testid": "cellInnerDiv" });
    const art = new FakeEl("article", { "data-testid": "tweet" }, { tabIndex: 0 });
    art.base = 0; art.h = h; art.id = i;
    art.rectFn = () => ({ top: art.base - st.scrollY, height: art.h });
    cell.append(art);
    col.append(cell);
    posts.push(art);
    return art;
  };
  const relayout = () => {
    let y = firstTop;
    for (const a of posts) { a.base = y; y += a.h; }
  };
  heights.forEach(makePost);
  relayout();

  const root = new FakeEl("html");
  root.classList = {
    toggle: (c, on) => { if (on === undefined ? !classes.has(c) : on) classes.add(c); else classes.delete(c); },
    remove: (...cs) => cs.forEach((c) => classes.delete(c)),
    has: (c) => classes.has(c),
  };

  const loc = { pathname, search };
  const doc = {
    documentElement: root,
    body,
    activeElement: body,
    querySelector: (s) => body.querySelector(s),
    querySelectorAll: (s) => body.querySelectorAll(s),
    getElementById: () => null,
    createElement: (t) => new FakeEl(t),
    addEventListener: (t, fn) => { (listeners.document[t] ||= []).push(fn); },
  };
  const win = {
    get scrollY() { return st.scrollY; },
    get innerHeight() { return st.vh; },
    addEventListener: (t, fn) => { (listeners.window[t] ||= []).push(fn); },
    scrollTo: ({ top }) => { st.scrollY = top; st.scrolls.push(["to", top]); },
    scrollBy: ({ top }) => { st.scrollY += top; st.scrolls.push(["by", top]); },
  };
  win.window = win;

  const rafs = [];
  const ctx = vm.createContext({
    window: win, document: doc, location: loc, performance: { now: () => 1e6 },
    URLSearchParams, Math, Set, Map, Array, Object, Number, Promise,
    HTMLMediaElement: MediaEl,
    chrome: { runtime: { id: "test-ext" }, i18n: { getMessage: () => "" } },
    getComputedStyle: (el) => ({ position: "static", overflowY: "visible", backgroundColor: "rgb(0,0,0)", borderRightColor: "transparent", borderLeftColor: "transparent", ...(el && el.cs) }),
    requestAnimationFrame: (fn) => rafs.push(fn),
    setTimeout: (fn) => timers.push(fn),
    MutationObserver: class { observe() {} disconnect() {} },
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
  });
  vm.runInContext(SRC, ctx, { filename: "content.js" });

  const flushRaf = () => { while (rafs.length) rafs.shift()(); };
  const runTimers = () => { const t = timers.splice(0); t.forEach((f) => f()); };
  flushRaf();

  const fire = (target, type, ev) => {
    const e = { type, preventDefault() { e.prevented = true; }, stopPropagation() {}, stopImmediatePropagation() { e.stopped = true; }, ...ev };
    for (const fn of listeners[target][type] || []) fn(e);
    flushRaf();
    return e;
  };
  const key = (k, extra = {}) => fire("window", "keydown", { key: k, target: body, ...extra });
  const wheel = (deltaY, extra = {}) => fire("window", "wheel", { deltaY, deltaX: 0, deltaMode: 0, target: body, ctrlKey: false, ...extra });
  const navigate = (p, s = "") => { loc.pathname = p; loc.search = s; fire("window", "popstate", {}); };
  const addPost = (h) => { const a = makePost(h, posts.length); relayout(); return a; };
  const focused = () => posts.filter((a) => a.parentElement.hasAttribute("data-op-focus"));

  const kill = () => { ctx.chrome.runtime = undefined; };

  return { kill, ctx, st, classes, posts, body, col, doc, key, wheel, navigate, addPost, relayout, timers, runTimers, flushRaf, focused, FakeEl, fire };
};

module.exports = { createEnv, FakeEl, MediaEl };
