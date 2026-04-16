# 大富豪オンライン対戦

## ローカル起動

```bash
cd daifugo
npm install

# ターミナル 1 — サーバー (http://localhost:3001)
npm run dev:server

# ターミナル 2 — クライアント (http://localhost:5173)
npm run dev:client
```

`start.bat` をダブルクリックすれば両方を自動起動してブラウザが開きます。

---

## Railwayへのデプロイ手順

### 前提
- [Railway](https://railway.app) アカウント（GitHub連携済み）
- このプロジェクトが **GitHubリポジトリ** にプッシュされていること

### 手順

#### 1. GitHubにプッシュ

```bash
cd daifugo
git init
git add .
git commit -m "initial commit"
# GitHubでリポジトリを作成後:
git remote add origin https://github.com/あなたのユーザー名/daifugo.git
git push -u origin main
```

#### 2. Railwayでプロジェクト作成

1. [railway.app](https://railway.app) にログイン
2. **New Project** → **Deploy from GitHub repo** をクリック
3. 作成したリポジトリを選択

#### 3. 環境変数の確認

Railway が自動で `PORT` を設定します。追加設定は不要です。

もし手動で設定する場合は **Variables** タブで:
```
NODE_ENV=production
```

#### 4. デプロイ完了

- Railway が自動で `npm install && npm run build` を実行
- 完了後、**Settings** → **Domains** から `Generate Domain` でURLを発行
- 発行されたURL（例: `https://daifugo-xxxx.up.railway.app`）にアクセス

#### 5. 友達と遊ぶ

1. RailwayのURLをLINEなどで共有するだけ
2. 各自がブラウザで開いてルームを作成・参加
3. スマホ・PCどちらからでもプレイ可能

---

## ビルド構成

```
npm run build
├── packages/client → Viteでビルド → packages/client/dist/
└── packages/server → tscでビルド → packages/server/dist/
```

本番では Express サーバーが `packages/client/dist/` を静的ファイルとして配信します。  
フロントとバックが1つのRailwayサービスにまとまります。

## ルール

| ルール | 説明 | デフォルト |
|--------|------|-----------|
| 革命 | 4枚同ランクで強弱逆転 | ON（固定）|
| 縛り | 同スート連続でスート縛り | ON（固定）|
| ジョーカー | 最強・スペード3で返せる | ON（固定）|
| 8切り | 8を出すと場が流れる | ON |
| 5飛ばし | 5でスキップ | OFF |
| 7渡し | 7の枚数分を次へ渡す | OFF |
| 9・9車 | 9×2枚で場が流れる | OFF |
| Jバック | Jで強弱逆転（革命と独立） | OFF |
| 10捨て | 10の枚数分手札を捨てる | OFF |
