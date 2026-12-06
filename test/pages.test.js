// content.js のページ判定（どのURLで機能を効かせるか）のテスト。
// content.js は即時実行関数の中でDOMに触れるため export できない。
// 本体を変えずに済むよう、判定部分のソースを切り出して、偽の location で評価する。
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const src = fs.readFileSync(path.join(__dirname, "..", "content.js"), "utf8");
const start = src.indexOf("const normPath");
const end = src.indexOf("let active = false;");
assert.ok(start > 0 && end > start, "判定部分の切り出しに失敗（content.js の構造が変わった）");
const body = src.slice(start, end);

// pathname と search から判定関数の組を作る
const make = (pathname, search = "") =>
  new Function("location", body + "\nreturn { normPath, isPostSearch, isTargetPage, pageKey, isModalPath };")({
    pathname,
    search,
  });

test("normPath: 末尾スラッシュを除き、空なら / になる", () => {
  assert.strictEqual(make("/home").normPath(), "/home");
  assert.strictEqual(make("/home/").normPath(), "/home");
  assert.strictEqual(make("/home///").normPath(), "/home");
  assert.strictEqual(make("/").normPath(), "/");
  assert.strictEqual(make("").normPath(), "/");
});

test("isPostSearch: f が無い・top・live は投稿一覧、それ以外は対象外", () => {
  assert.strictEqual(make("/search", "?q=a").isPostSearch(), true);
  assert.strictEqual(make("/search", "?q=a&f=top").isPostSearch(), true);
  assert.strictEqual(make("/search", "?q=a&f=live").isPostSearch(), true);
  assert.strictEqual(make("/search", "?q=a&f=user").isPostSearch(), false);
  assert.strictEqual(make("/search", "?q=a&f=media").isPostSearch(), false);
  assert.strictEqual(make("/search", "?q=a&f=list").isPostSearch(), false);
  assert.strictEqual(make("/search", "?q=a&f=").isPostSearch(), true); // 空文字は未指定と同じ扱い
});

test("isTargetPage: ホームと投稿検索だけ効く", () => {
  const t = (p, s) => make(p, s).isTargetPage(make(p, s).normPath());
  assert.strictEqual(t("/home"), true);
  assert.strictEqual(t("/home/"), true);
  assert.strictEqual(t("/search", "?q=x&f=live"), true);
  assert.strictEqual(t("/search", "?q=x&f=user"), false);
  assert.strictEqual(t("/notifications"), false);
  assert.strictEqual(t("/explore"), false);
  assert.strictEqual(t("/someuser"), false);
  assert.strictEqual(t("/someuser/status/123"), false);
  assert.strictEqual(t("/"), false);
});

test("pageKey: 検索はクエリ込み、それ以外はパスのみ", () => {
  assert.strictEqual(make("/home", "?x=1").pageKey(), "/home");
  assert.strictEqual(make("/search", "?q=a&f=live").pageKey(), "/search?q=a&f=live");
  assert.notStrictEqual(make("/search", "?q=a").pageKey(), make("/search", "?q=b").pageKey());
  assert.strictEqual(make("/search/", "?q=a").pageKey(), "/search?q=a");
});

test("isModalPath: 投稿画面・画像ビューアなどはモーダル扱い", () => {
  const m = (p) => make(p).isModalPath(p);
  assert.strictEqual(m("/compose/post"), true);
  assert.strictEqual(m("/i/flow/login"), true);
  assert.strictEqual(m("/i/keyboard_shortcuts"), true);
  assert.strictEqual(m("/i/display"), true);
  assert.strictEqual(m("/someuser/status/123/photo/1"), true);
  assert.strictEqual(m("/someuser/status/123/video/2"), true);
  assert.strictEqual(m("/home"), false);
  assert.strictEqual(m("/search"), false);
  assert.strictEqual(m("/someuser/status/123"), false);
  assert.strictEqual(m("/someuser/status/123/photo/abc"), false);
  assert.strictEqual(m("/i/other"), false);
});
