# StickyNote（付箋）

Markdown と Mermaid に対応したデスクトップ付箋アプリです。付箋を **新しいウィンドウ** として開くか、**既存ウィンドウのタブ** として追加するかを選べます。作成後もタイトルバーの「表示形式」から切り替えられます。

Windows ではコンソールを出さない GUI の `.exe` として実行できます。ウィンドウ管理は Electron のクロスプラットフォーム API を使っているので、将来 macOS でも同じコードでビルドできます。

## できること

- 新しいウィンドウ / 既存ウィンドウのタブ、どちらの追加形式も選択可能
- 追加後に独立ウィンドウへ切り離す、または他ウィンドウのタブへ移す
- Markdown（GFM）表示と ` ```mermaid ` による図
- 色、最前面固定、トレイ常駐、本文の自動保存
- 表示言語の日本語 / 英語切り替え（トレイと右クリックメニュー）
- ショートカット: `Ctrl+N`（新しい付箋）、`Ctrl+E`（編集 / 表示の切替）。macOS では `Command` も使えます

## 必要環境

- Node.js 20 以降
- Windows 10/11（開発・実行の主対象）
- macOS 向けビルドは `npm run build:mac`（Apple のコード署名は未設定）

## 開発

```powershell
npm install
npm test
npm run typecheck
npm run dev
```

初回起動では使い方を書いた付箋が 1 枚開きます。閉じてもトレイアイコンから再表示や新規作成ができます。

## Windows の実行ファイル

黒いコンソール（`.bat` 起動）は使いません。`electron-builder` が GUI サブシステムの exe を出します。

```powershell
npm run build:win
```

成果物は `release/` に出力されます。

| ファイル | 用途 |
|----------|------|
| `StickyNote-Portable-x.y.z.exe` | インストール不要。ダブルクリックで起動 |
| `StickyNote-Setup-x.y.z.exe` | スタートメニューにショートカットを作るインストーラー。インストール時に Windows 起動時の自動起動を選べます（既定はオフ） |

新しいバージョンをビルドすると、ひとつ前までの `StickyNote-Portable-*.exe` / `StickyNote-Setup-*.exe` は `release/OLD/` に移します。

`release/` と `out/` は再生成物なので Git には入れません。配布するときは GitHub Releases を使ってください。

## データの保存場所

付箋は OS のユーザーデータディレクトリに JSON で保存します。

- Windows: `%APPDATA%\StickyNote\sticky-state.json`
- macOS（将来）: `~/Library/Application Support/StickyNote/sticky-state.json`

## リポジトリ運用

GitHub（公開 / `main`）と GitLab（非公開 / `private`）の二重リモートです。手順は [docs/git-dual-remote.md](docs/git-dual-remote.md) を見てください。
