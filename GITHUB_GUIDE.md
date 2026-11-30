# GitHub Guide

How to put this project on GitHub, keep it updated, and run it from a fresh clone, without ever leaking secrets.

---

## 1. What is (and isn't) committed

The root [.gitignore](.gitignore) keeps these **out** of git:

| Ignored | Why |
|---|---|
| `.env`, `.env.*` (every folder) | Secrets: JWT secret, internal key, Google client secret, Cloudinary, Razorpay, RabbitMQ password |
| `node_modules/` | Reinstalled with `npm install` / built inside Docker |
| `dist/` | Build output |
| `logs/`, `*.log` | Local dev logs from `start-all.ps1` |

**Committed:** all source code, Dockerfiles, `docker-compose.yml`, `nginx/`, `scripts/seed.js`, the docs, and `.env.example` (placeholders only).

> The Google **Client ID** in `frontend/src/main.tsx` is committed on purpose. Client IDs are public; every visitor's browser receives it. The **Client Secret** lives only in `backend/services/auth/.env`.

---

## 2. First push (one time)

### 2.1 Create an empty repository on GitHub

1. Go to https://github.com/new
2. Enter a **repository name**, e.g. `tomato-food-delivery`.
3. Choose **Public** (to show on your resume) or **Private**.
4. **Do not** tick *Add a README*, *.gitignore* or *license*. The project already has them, and an initialized repo makes the first push fail.
5. Click **Create repository** and copy its URL, e.g. `https://github.com/<your-username>/tomato-food-delivery.git`.

### 2.2 Check nothing secret is staged

From the project root:

```powershell
git status
git add -A
git status --short | Select-String "\.env"     # must show ONLY  .env.example
```

If any other `.env` appears, **stop**. Fix [.gitignore](.gitignore), then run `git rm --cached <file>`.

### 2.3 Commit

```powershell
git commit -m "Initial commit: Tomato food-delivery microservices"
```

### 2.4 Connect and push

```powershell
git remote add origin https://github.com/<your-username>/tomato-food-delivery.git
git branch -M main
git push -u origin main
```

The first push opens a **browser login** (Git Credential Manager, which ships with Git for Windows). Sign in to GitHub and approve. After that, `git push` just works.

> If a password prompt appears instead: GitHub doesn't accept account passwords. Create a **Personal Access Token** (GitHub → *Settings → Developer settings → Personal access tokens → Fine-grained*, with *Contents: Read and write* on this repo) and paste it as the password.

Refresh the repo page on GitHub; the README is shown on the front page.

---

## 3. Everyday workflow

```powershell
git status                          # what changed
git add -A                          # stage everything (secrets stay ignored)
git commit -m "Describe the change"
git push
```

Working on a feature in a branch (recommended):

```powershell
git switch -c feature/order-history   # new branch
# ...edit, add, commit...
git push -u origin feature/order-history
```

Then open a **Pull Request** on GitHub and merge it into `main`.

Good commit messages say *what* and *why*: `Add API gateway with WebSocket proxy`, `Fix RabbitMQ healthcheck so services don't crash on start`.

---

## 4. Cloning on another machine

```powershell
git clone https://github.com/<your-username>/tomato-food-delivery.git
cd tomato-food-delivery
```

The clone has **no `.env` files**, so recreate them:
1. `copy .env.example .env` (root, Docker only), then set `RABBITMQ_USER` / `RABBITMQ_PASS`.
2. Create every `backend/services/<name>/.env`, `backend/gateway/.env` and `frontend/.env` from the templates in [LOCAL_SETUP.md](LOCAL_SETUP.md), section 4.
3. Use the **same** `JWT_SEC` and `INTERNAL_SERVICE_KEY` everywhere (generate them fresh).

Then follow [LOCAL_SETUP.md](LOCAL_SETUP.md): section 7 (Docker) or sections 5–6 (local dev).

---

## 5. If a secret ever gets pushed

Deleting the file in a new commit is **not enough**; it stays in git history, and bots scan GitHub for keys within minutes.

1. **Rotate the secret right away**, i.e. create a new one and revoke the old:
   - Google client secret → Google Cloud Console → Credentials
   - Cloudinary → Settings → API Keys
   - Razorpay → API Keys → regenerate
   - `JWT_SEC` / `INTERNAL_SERVICE_KEY` → generate new values and update every `.env`
2. Remove the file from tracking: `git rm --cached path/to/.env`, then commit and push.
3. If the repo is public, consider rewriting history (`git filter-repo`) or recreating the repo.

---

## 6. Useful extras

| Task | Command |
|---|---|
| See commit history | `git log --oneline --graph` |
| Undo changes to a file (not committed yet) | `git restore <file>` |
| Unstage a file | `git restore --staged <file>` |
| Get the latest from GitHub | `git pull` |
| See what a commit changed | `git show <commit>` |
| Check a file is ignored (and by which rule) | `git check-ignore -v backend/services/auth/.env` |
