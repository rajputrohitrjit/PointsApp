# The Ledger

A shared points/dares tracker for two players (Sakshi & Rohit), backed by a
real Redis database via Vercel, instead of Claude's artifact storage.

## 1. Push to GitHub

```bash
cd points-ledger
git init
git add .
git commit -m "Initial commit: points ledger"
gh repo create points-ledger --private --source=. --push
```

(No `gh` CLI? Create an empty repo on github.com, then:
`git remote add origin <your-repo-url> && git push -u origin main`)

## 2. Import into Vercel

```bash
npm i -g vercel   # if you don't have it already
vercel login
vercel link       # follow prompts, link to a new project
```

Or just go to vercel.com/new in the browser and import the GitHub repo you
just pushed — either way works.

## 3. Add a Redis database

In the Vercel dashboard → your project → **Storage** tab → **Create Database**
→ choose **Upstash Redis** (via Marketplace) → create it and **connect it to
this project**.

This automatically sets the environment variables the app needs
(`KV_REST_API_URL` and `KV_REST_API_TOKEN`, or `UPSTASH_REDIS_REST_URL` /
`UPSTASH_REDIS_REST_TOKEN` — the code checks for both naming styles). You
don't need to manually copy any keys.

## 4. Deploy

```bash
vercel --prod
```

You'll get a URL like `https://points-ledger-yourname.vercel.app`. Open that
on both phones — that's your permanent app.

## 5. (Optional) Local development

```bash
npm install
vercel env pull .env.local   # pulls the Redis credentials down locally
npm run dev
```

## Notes

- Data lives in Redis under a single key (`ledger:history`), same structure
  as before: an array of `{ id, ts, player, type, amount, note, deleted }`.
- Player names are hardcoded in `pages/index.js` (`FIXED_PLAYERS`) — edit
  that object directly if you ever want to change them.
- "Remove" on a history entry soft-deletes it (excluded from balance, kept
  visible struck-through); "restore" brings it back. Nothing is ever hard-
  deleted from the database automatically.
