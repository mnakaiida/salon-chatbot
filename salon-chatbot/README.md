# 健康サロン 予約チャットボット

## 公開手順（Vercel）

### 1. GitHubにアップロード

1. https://github.com にアクセスしてログイン（アカウントがなければ無料で作成）
2. 右上の「＋」→「New repository」をクリック
3. Repository name に `salon-chatbot` と入力 → 「Create repository」
4. 表示されたページの指示に従い、このフォルダをアップロード
   - 「uploading an existing file」リンクからドラッグ＆ドロップでもOK

### 2. Vercelにデプロイ

1. https://vercel.com にアクセスしてGitHubアカウントでログイン
2. 「Add New Project」→ 先ほどの `salon-chatbot` リポジトリを選択
3. 「Deploy」ボタンを押すだけ（設定変更不要）
4. 数分で `https://salon-chatbot-xxxx.vercel.app` のURLが発行される

### 3. APIキーを設定

1. Vercelのプロジェクトページ → 「Settings」→「Environment Variables」
2. NAME に `ANTHROPIC_API_KEY`、VALUE に APIキーを入力して「Save」
3. 「Deployments」→ 最新のデプロイを「Redeploy」で再デプロイ

### 4. カスタマイズ

`src/App.jsx` の1行目を変更するだけでサロン名が変わります：

```js
const SALON_NAME = "実際のサロン名に変更";
```

---

## ローカルで動かす場合

```bash
npm install
npm run dev
```

ブラウザで http://localhost:5173 を開く
