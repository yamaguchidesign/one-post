# Chrome ウェブストア掲載文（コピペ用）

## 名前（75字以内）※_locales/ja/messages.json の extName と同じ（manifest は __MSG_extName__ 経由。英語は _locales/en）
One Post - X(Twitter)を1投稿ずつ表示・無限スクロール防止 | Calm X

## 概要（132文字以内）※_locales/ja/messages.json の extDescription と同じ（英語は _locales/en）
Xを1投稿ずつ表示し、スクロールを無効に。↑↓←→キーで次の投稿へ。無限スクロール・見すぎを防ぐ。Twitter対応。

## 詳細な説明（日本語）
X（Twitter）の無限スクロールを止めて、ホームと検索結果を1投稿ずつ表示する拡張機能です。Xのスクロールが止まらない、ドゥームスクロールをやめたい、という人のための小さな道具です。

スクロールは無効になり、↑↓←→キーでだけ次の投稿へ進めます。スクロールで次々に新しい投稿が出てくると、ついだらだら見続けてしまう。Twitter の見すぎ・だらだら閲覧を防ぎます。

【できること】
・ホームのタイムラインと検索結果の投稿（話題・最新タブ）を1件だけ表示。↑↓←→キーで前後の投稿へ切り替え
・ホイール／トラックパッド／スペース／PageUp・PageDown／Home・End／j・k／. でのスクロールを無効化
・画面に収まらない長い投稿は、その投稿の中だけスクロール可能
・投稿フォームは上に固定、右のサイドバーは単独でスクロール可能
・それ以外（検索のアカウント・メディア・リストタブ、プロフィール・通知・ブックマーク・いいね・投稿の詳細）ではオフ。ふつうに全部表示
・文字入力・メニュー・ダイアログの中では、キーを奪わない。動画やスライダーの上では矢印キーも奪わず、ボタン・リンクの上では Space などを奪わない

【プライバシー】
利用者の情報を一切収集せず、通信もしません。動作はすべてブラウザの中で完結します。

【ご注意】
X Corp. とは無関係の非公式ツールです。Xの画面構造に依存して動くため、Xの仕様変更で動かなくなることがあります。

## English listing（_locales/en と同じ名前・概要。詳細説明はストア管理画面の English 欄に貼る）

### Name (max 75)
One Post – Calm X (Twitter) Timeline, One Post at a Time

### Summary (max 132)
Show X (Twitter) one post at a time. Scrolling is off; use ↑ ↓ ← → to move. Stops infinite scroll and doomscrolling.

### Detailed description (English)
One Post stops infinite scrolling on X (Twitter) and shows your Home timeline and search results one post at a time. It is a small tool for breaking the doomscrolling habit.

Scrolling is turned off. You move to the next post only with the ↑ ↓ ← → keys, so new posts stop streaming in while you keep scrolling.

What it does
- Shows one post at a time on Home and in search results (Top and Latest tabs). ↑ ↓ ← → switch posts; the next post always appears in the same place.
- Turns off mouse wheel, trackpad, Space, PageUp/PageDown, Home/End, j/k and . scrolling.
- Lets you scroll inside a post that is taller than the window, within that post only.
- Keeps the compose box pinned at the top; the right sidebar scrolls on its own.
- Stays off everywhere else (search People / Media / Lists tabs, profiles, notifications, bookmarks, likes, post detail), so those pages show normally.
- Leaves the keys alone while you type or use menus and dialogs. On videos and sliders it also keeps the arrow keys; on buttons and links it keeps Space and the other scroll keys.

Privacy
Collects no data and makes no network requests. Everything runs locally in your browser.

Notes
- Desktop Chrome only. Touch-only devices are not supported.
- After turning the extension off or updating it, reload any open X tab (the tab is released automatically, but a reload is the safe way).
- Unofficial; not affiliated with X Corp. It relies on X's page structure and may stop working when X changes it.

## カテゴリ
生産性（Productivity）

## 言語
日本語（デフォルト）／English

## 権限の説明（審査で聞かれる）
- ホスト権限 x.com / twitter.com：タイムラインの表示を1投稿ずつに切り替えるため、これらのページ上でのみコンテンツスクリプトを動かす。
- それ以外の権限（storage / tabs / webRequest 等）は使用しない。
- リモートコードは使用しない。

## プライバシーポリシーURL
https://raw.githubusercontent.com/yamaguchidesign/one-post/main/PRIVACY.md（github.com/blob は Google のチェックで 503 になり提出を断られたので raw にした 2026-12-03）

## 単一目的の説明
X(Twitter)のタイムラインを1投稿ずつ表示し、スクロールを抑制して見すぎを防ぐこと。

## 提出手順（Claudeがやる）
新しい版を作るたびに、Claude が GitHub リリースのあとで Chrome ウェブストアにも提出する（山口さん指定 2026-11-23）。

1. `manifest.json` の version をストアに出ている版より上げ、`dist/one-post.zip` を作り直す
2. `node ~/Developer/yamaguchidesign/cws-publish/cws.js status .` で今のストアの版を確認する
3. `node ~/Developer/yamaguchidesign/cws-publish/cws.js publish .` でアップロードして審査に提出する（`.cws.json` に itemId 設定済み）
4. 審査の状態は review-watch-board が見張り、変わると Mac に通知が来る

掲載文・カテゴリ・プライバシーポリシーURL・アイコン・スクリーンショットの変更は、ストアのダッシュボード側（https://chrome.google.com/webstore/devconsole ）での作業になる。ここは API では変えられないので、変えたいときだけ山口さんに頼む。
- ショップアイコン: `store/shop-icon-128.png`（128x128・透明の余白つき）
- スクリーンショット: `store/screenshot-1.png` と `store/screenshot-2.png`（1280x800・架空の投稿。実画面を撮り直すときは個人の投稿が写らないように）
