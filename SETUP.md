# Recall — Setup guide (admin access & progress saving)

Follow these steps to turn on the password gate and confirm progress is saved.

---

## Part 1: Local setup

### Step 1 — Generate a secret token

In your terminal, run:

```bash
openssl rand -hex 32
```

Copy the output (e.g. `a1b2c3d4e5...`). You’ll use it in the next step.  
*(If you don’t have `openssl`, use any long random string, e.g. from a password manager.)*

### Step 2 — Create `.env.local`

In the **root** of the flashcard app project (same folder as `package.json`):

1. Copy the example file:
   - **Mac/Linux:** `cp env.example .env.local`
   - **Or:** Duplicate `env.example`, rename the copy to `.env.local`

2. Open `.env.local` in your editor. It should look like:

   ```
   ADMIN_PASSWORD=your-secret-password
   ADMIN_ACCESS_TOKEN=your-long-random-token
   ```

3. Replace the values:
   - **ADMIN_PASSWORD** — Choose a password only you know (e.g. `MySecurePass123`).
   - **ADMIN_ACCESS_TOKEN** — Paste the long string from Step 1.

4. Save the file.

### Step 3 — Restart the dev server

If the app is already running, stop it (Ctrl+C) and start it again:

```bash
pnpm dev
```

*(Or `npm run dev` if you use npm.)*

### Step 4 — Test locally

1. Open **http://localhost:3000** in your browser.
2. You should be sent to **http://localhost:3000/login**.
3. Enter a **wrong** password → you should see “Invalid password” and stay on the login page.
4. Enter your **ADMIN_PASSWORD** → you should be taken to the app and see your flashcards.
5. Refresh the page → you should stay logged in (no login screen).
6. Do a quick change (e.g. study a card or add a folder), then close the tab and open **http://localhost:3000** again → your progress should still be there and you should still be logged in.

If all of that works, local setup is done.

---

## Part 2: Deploy to Vercel

### Step 5 — Add env vars on Vercel

1. Go to **[vercel.com](https://vercel.com)** and open your **Recall** project (or the project that hosts this app).
2. Click **Settings** → **Environment Variables**.
3. Add two variables:

   | Name                 | Value                    | Environments      |
   |----------------------|--------------------------|-------------------|
   | `ADMIN_PASSWORD`     | *(same password you use)*| Production, etc.  |
   | `ADMIN_ACCESS_TOKEN` | *(same token from Step 1)* | Production, etc. |

4. Click **Save** for each.

### Step 6 — Redeploy

1. Go to the **Deployments** tab.
2. Open the **⋯** menu on the latest deployment → **Redeploy** (or push a new commit to trigger a deploy).
3. Wait for the deployment to finish.

### Step 7 — Test the live site

1. Open your **live URL** (e.g. `https://your-app.vercel.app`).
2. You should be redirected to **/login**.
3. Enter your **ADMIN_PASSWORD** → you should see the app.
4. Do a small change, refresh → progress should still be there and you should still be logged in.

---

## Troubleshooting

- **No login screen / app is open to everyone**  
  The password gate only runs when **both** `ADMIN_PASSWORD` and `ADMIN_ACCESS_TOKEN` are set. Check that both exist in `.env.local` (local) or in Vercel → Settings → Environment Variables (production), and that you redeployed after adding them.

- **“Invalid password” with the right password**  
  Check for typos and extra spaces. Env vars are case-sensitive. On Vercel, redeploy after changing variables.

- **Progress not saved**  
  Progress is stored in your browser’s localStorage (same device, same browser). If you use a different browser or device, you’ll have a separate progress. The sidebar shows “Progress saved locally” when it’s working.

- **Lost your token**  
  Generate a new one with `openssl rand -hex 32`, update `ADMIN_ACCESS_TOKEN` in `.env.local` and on Vercel, then redeploy. You’ll need to log in again (old cookie won’t match).
