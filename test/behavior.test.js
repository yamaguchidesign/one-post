// content.js を偽のDOM上で丸ごと動かして、キー入力・ホイールでの「1投稿ずつ」の動きを確かめる。
// 本体は変えない。偽のDOMは test/helpers/fake-x.js。
const test = require("node:test");
const assert = require("node:assert");
const { createEnv, FakeEl, MediaEl } = require("./helpers/fake-x.js");

const ids = (env) => env.focused().map((a) => a.id);
const top = (env, i) => env.posts[i].getBoundingClientRect().top;

test("ホームを開くと先頭の投稿だけが印付き・表示になる", () => {
  const env = createEnv();
  assert.ok(env.classes.has("op-active"));
  assert.ok(env.classes.has("op-ready"));
  assert.deepStrictEqual(ids(env), [0]);
});

test("↓↑で1投稿ずつ移動し、どの投稿も同じ基準の高さにそろう", () => {
  const env = createEnv();
  const down = env.key("ArrowDown");
  assert.strictEqual(down.prevented, true);
  assert.deepStrictEqual(ids(env), [1]);
  assert.strictEqual(top(env, 1), 100);
  env.key("ArrowDown");
  assert.deepStrictEqual(ids(env), [2]);
  assert.strictEqual(top(env, 2), 100);
  env.key("ArrowUp");
  assert.deepStrictEqual(ids(env), [1]);
  assert.strictEqual(top(env, 1), 100);
});

test("←→も↑↓と同じ向きで動く", () => {
  const env = createEnv();
  env.key("ArrowRight");
  assert.deepStrictEqual(ids(env), [1]);
  env.key("ArrowLeft");
  assert.deepStrictEqual(ids(env), [0]);
});

test("先頭で↑を押しても動かない（スクロールもしない）", () => {
  const env = createEnv();
  const before = env.st.scrolls.length;
  env.key("ArrowUp");
  assert.deepStrictEqual(ids(env), [0]);
  assert.strictEqual(env.st.scrolls.length, before);
  assert.strictEqual(env.st.scrollY, 0);
});

test("修飾キー付き・入力中・ダイアログ表示中は矢印キーを奪わない", () => {
  const env = createEnv();
  assert.strictEqual(env.key("ArrowDown", { metaKey: true }).prevented, undefined);
  assert.strictEqual(env.key("ArrowDown", { ctrlKey: true }).prevented, undefined);
  assert.strictEqual(env.key("ArrowDown", { altKey: true }).prevented, undefined);
  assert.strictEqual(env.key("ArrowDown", { isComposing: true }).prevented, undefined);
  const ta = new FakeEl("textarea");
  ta.tagName = "TEXTAREA";
  env.col.append(ta);
  env.doc.activeElement = ta;
  assert.strictEqual(env.key("ArrowDown", { target: ta }).prevented, undefined);
  env.doc.activeElement = env.body;
  const dlg = new FakeEl("div", { role: "dialog", "aria-modal": "true" });
  env.body.append(dlg);
  assert.strictEqual(env.key("ArrowDown").prevented, undefined);
  assert.deepStrictEqual(ids(env), [0]); // ここまで一度も動いていない
});

test("動画の音量などスライダーの上では矢印キーを奪わない", () => {
  const env = createEnv();
  const slider = new FakeEl("div", { role: "slider" });
  env.posts[0].append(slider);
  assert.strictEqual(env.key("ArrowDown", { target: slider }).prevented, undefined);
  assert.deepStrictEqual(ids(env), [0]);
});

test("Spaceはスクロールを止めるが、ボタンの上では通す", () => {
  const env = createEnv();
  assert.strictEqual(env.key(" ").prevented, true);
  const btn = new FakeEl("button");
  env.posts[0].append(btn);
  assert.strictEqual(env.key(" ", { target: btn }).prevented, undefined);
});

test("押しっぱなしの連打は2回目以降を間引く", () => {
  const env = createEnv({ heights: [300, 300, 300, 300] });
  env.key("ArrowDown", { repeat: true });
  env.key("ArrowDown", { repeat: true });
  env.key("ArrowDown", { repeat: true });
  assert.deepStrictEqual(ids(env), [1]);
  // 1回押しは間引かれない
  env.key("ArrowDown");
  assert.deepStrictEqual(ids(env), [2]);
});

test("対象外のページでは何も奪わず、印も付けない", () => {
  const env = createEnv({ pathname: "/notifications" });
  assert.ok(!env.classes.has("op-active"));
  assert.ok(!env.classes.has("op-ready"));
  assert.strictEqual(env.key("ArrowDown").prevented, undefined);
  assert.strictEqual(env.key(" ").prevented, undefined);
  assert.strictEqual(env.wheel(300).prevented, undefined);
  assert.deepStrictEqual(ids(env), []);
});

test("検索の「アカウント」タブでは効かず、「最新」タブでは効く", () => {
  const user = createEnv({ pathname: "/search", search: "?q=a&f=user" });
  assert.ok(!user.classes.has("op-active"));
  const live = createEnv({ pathname: "/search", search: "?q=a&f=live" });
  assert.ok(live.classes.has("op-active"));
});

test("ホームから別ページへ移ると印と隠しが外れ、戻ると再び効く", () => {
  const env = createEnv();
  env.key("ArrowDown");
  env.navigate("/notifications");
  assert.ok(!env.classes.has("op-active"));
  assert.ok(!env.classes.has("op-ready"));
  assert.deepStrictEqual(ids(env), []);
  env.navigate("/home");
  assert.ok(env.classes.has("op-active"));
  assert.deepStrictEqual(ids(env), [env.focused()[0].id]);
  assert.strictEqual(env.focused().length, 1);
});

test("投稿画面・画像ビューアが重なっても、状態を保つ", () => {
  const env = createEnv();
  env.key("ArrowDown");
  env.navigate("/compose/post");
  assert.ok(env.classes.has("op-active"));
  assert.deepStrictEqual(ids(env), [1]);
  env.navigate("/someone/status/1/photo/1");
  assert.ok(env.classes.has("op-active"));
  assert.deepStrictEqual(ids(env), [1]);
});

test("投稿が1件も無いときは何も隠さない（真っ白にしない）", () => {
  const env = createEnv({ heights: [] });
  assert.ok(env.classes.has("op-empty"));
  assert.ok(!env.classes.has("op-ready"));
  assert.strictEqual(env.key("ArrowDown").prevented, true); // キーは止めてよいが、落ちない
});

test("高さ10px以下の折りたたみ投稿は移動の対象にならない", () => {
  const env = createEnv({ heights: [300, 5, 300] });
  env.key("ArrowDown");
  assert.deepStrictEqual(ids(env), [2]);
});

test("末尾で↓を押すと続きを読み込み、新しい投稿が出たらそこへ移る", () => {
  const env = createEnv({ heights: [300, 300] });
  env.key("ArrowDown"); // 末尾へ
  assert.deepStrictEqual(ids(env), [1]);
  const before = env.st.scrollY;
  env.key("ArrowDown"); // 末尾の次：読み込み待ち
  assert.strictEqual(env.st.scrollY, before + 600);
  const scrollsBefore = env.st.scrolls.length;
  env.key("ArrowDown"); // 待ちの間の連打は受け付けない
  assert.strictEqual(env.st.scrolls.length, scrollsBefore);
  env.runTimers(); // まだ出ない
  assert.deepStrictEqual(ids(env), [1]);
  env.addPost(300); // 続きが読み込まれた
  env.runTimers();
  env.flushRaf();
  assert.deepStrictEqual(ids(env), [2]);
  assert.strictEqual(top(env, 2), 100);
});

test("続きが来なければ約1.5秒で諦めて、元の投稿を基準位置に戻す", () => {
  const env = createEnv({ heights: [300, 300] });
  env.key("ArrowDown");
  env.key("ArrowDown");
  assert.notStrictEqual(top(env, 1), 100); // 600下へ送られている
  for (let i = 0; i < 14; i += 1) env.runTimers(); // 14回目まではまだ待つ
  assert.notStrictEqual(top(env, 1), 100);
  env.runTimers(); // 15回目で諦める
  env.flushRaf();
  assert.deepStrictEqual(ids(env), [1]);
  assert.strictEqual(top(env, 1), 100);
  // 諦めたあとは、また↓で読み込みを試せる
  const n = env.st.scrolls.length;
  env.key("ArrowDown");
  assert.ok(env.st.scrolls.length > n);
});

test("読み込み待ちの間に↑で戻ったら、待ちをやめて新しい↓を受け付ける", () => {
  const env = createEnv({ heights: [300, 300] });
  env.key("ArrowDown");
  env.key("ArrowDown"); // 待ち開始
  env.key("ArrowUp");
  assert.deepStrictEqual(ids(env), [0]);
  env.runTimers(); // 待ちが自分でやめる
  env.key("ArrowDown");
  assert.deepStrictEqual(ids(env), [1]);
  // 待ちが本当に終わっていれば、末尾の↓でまた読み込みを促す
  const n = env.st.scrolls.length;
  env.key("ArrowDown");
  assert.ok(env.st.scrolls.length > n);
});

test("ホイール：画面より低い投稿ではスクロールしない（それでも止める）", () => {
  const env = createEnv();
  const e = env.wheel(200);
  assert.strictEqual(e.prevented, true);
  assert.strictEqual(env.st.scrollY, 0);
});

test("ホイール：画面に収まらない長い投稿は、その投稿の範囲内だけ動く", () => {
  const env = createEnv({ heights: [1500, 300] });
  // 下端が操作ヒント(56px)より上に見えるところまで = 100+1500-800+56 = 856
  env.wheel(500);
  assert.strictEqual(env.st.scrollY, 500);
  env.wheel(500);
  assert.strictEqual(env.st.scrollY, 856);
  env.wheel(500); // もう下へは動かない
  assert.strictEqual(env.st.scrollY, 856);
  // 上へは、投稿の上端が基準位置に戻るところまで
  env.wheel(-5000);
  assert.strictEqual(env.st.scrollY, 0);
  assert.strictEqual(top(env, 0), 100);
});

test("ホイール：行単位・ページ単位の値も画素に直して同じ範囲で止まる", () => {
  const env = createEnv({ heights: [1500, 300] });
  env.wheel(3, { deltaMode: 1 }); // 3行 = 48px
  assert.strictEqual(env.st.scrollY, 48);
  env.wheel(5, { deltaMode: 2 }); // 5ページ = 大きすぎるので範囲で止まる
  assert.strictEqual(env.st.scrollY, 856);
});

test("ホイール：横スワイプとCtrl+ホイール（拡大）は止めない", () => {
  const env = createEnv({ heights: [1500] });
  assert.strictEqual(env.wheel(10, { deltaX: 50 }).prevented, undefined);
  assert.strictEqual(env.wheel(100, { ctrlKey: true }).prevented, undefined);
  assert.strictEqual(env.st.scrollY, 0);
});

test("ホイール：コードブロックなど中でスクロールできる場所の上では通す", () => {
  const env = createEnv({ heights: [1500] });
  const code = new FakeEl("pre");
  code.cs = { overflowY: "auto" };
  code.scrollHeight = 500;
  code.clientHeight = 100;
  env.posts[0].append(code);
  assert.strictEqual(env.wheel(100, { target: code }).prevented, undefined);
  // 中身がはみ出していなければ、通常どおり止める
  code.scrollHeight = 100;
  assert.strictEqual(env.wheel(100, { target: code }).prevented, true);
});

test("見えていない投稿の動画は再生が始まった瞬間に止める", () => {
  const env = createEnv();
  const hidden = new MediaEl();
  const shown = new MediaEl();
  env.posts[1].append(hidden);
  env.posts[0].append(shown);
  hidden.paused = false;
  shown.paused = false;
  env.fire("document", "play", { target: hidden });
  env.fire("document", "play", { target: shown });
  assert.strictEqual(hidden.paused, true);
  assert.strictEqual(shown.paused, false);
});

test("拡張が無効化・更新されたあと：キーとホイールを止めず、印とクラスも外す（N-01）", () => {
  const env = createEnv({ heights: [1500, 300] });
  assert.strictEqual(env.wheel(100).prevented, true); // 生きている間は止める
  env.kill(); // chrome.runtime が消える = 拡張の接続が切れた
  assert.strictEqual(env.wheel(100).prevented, undefined);
  assert.strictEqual(env.key("ArrowDown").prevented, undefined);
  assert.strictEqual(env.classes.has("op-active"), false);
  assert.deepStrictEqual(ids(env), []);
});
