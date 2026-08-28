# Dummy Fill (name-faker)

Figma プラグイン。選択したテキストをダミーの日本人名・数値・日付などに置き換えます。

## セットアップ

```bash
npm install
npm run build
```

## Figma への読み込み

1. Figma Desktop を開く
2. 「Plugins」→「Development」→「Import plugin from manifest...」
3. このフォルダの `manifest.json` を選択

## 開発

```bash
npm run watch
```

ファイルを変更したら、Figma でプラグインを再実行してください。

## リポジトリに含まれるファイル

| ファイル | 説明 |
|---|---|
| `manifest.json` | プラグイン定義 |
| `src/code.ts` | プラグイン本体（TypeScript） |
| `dist/code.js` | ビルド済み JS（Figma が読み込む） |
| `ui.html` | 設定 UI |
| `package.json` / `package-lock.json` | 依存関係定義 |
| `tsconfig.json` | TypeScript 設定 |

## Git に含めないもの

- `node_modules/` — `npm install` で再生成します
- `dist/src/` — 古いビルド成果物（`dist/code.js` を使用）
