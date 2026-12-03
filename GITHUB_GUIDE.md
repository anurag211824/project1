# GitHub Guide

How to keep this project on GitHub, what a push does now that it's deployed, how to run it from a fresh clone, and how to never leak secrets.

Repository: **https://github.com/anurag211824/project1** (branch `main`)

---

## 1. What is (and isn't) committed

The root [.gitignore](.gitignore) keeps these **out** of git:

| Ignored | Why |
|---|---|
| `.env`, `.env.*` (every folder) | Secrets: JWT secret, internal key, Google client secret, Cloudinary, Razorpay, RabbitMQ password. The copies on your EC2 server and the variables in Vercel are separate from git too |
| `node_modules/` | Reinstalled with `npm install` / built inside Docker |
| `dist/` | Build output (Vercel builds its own) |
| `logs/`, `*.log` | Local dev logs from `start-all.ps1` |

**Committed:**
- all source code
- the Dockerfiles, `docker-compose.yml` and `docker-compose.prod.yml`
- `nginx/`, including `nginx.prod.conf.template`
- `scripts/seed.js`
- the docs (`README.md`, `LOCAL_SETUP.md`, `DEPLOYMENT.md`, this file)
- `.env.example` (placeholders only)

None of the committed files contain secrets:
- **The production nginx template** reads your domain from `API_DOMAIN` in the server's `.env`.
- **The HTTPS certificates** only ever live on the server, in `/etc/letsencrypt`.
- **The Google Client ID** in `frontend/src/main.tsx` is committed on purpose. Client IDs are public; every visitor's browser receives it. The **Client Secret** lives only in `backend/services/auth/.env`.

---

## 2. First push (done)

This repo is already on GitHub. Keep these steps for the next project.

### 2.1 Create an empty repository on GitHub

1. Go to https://github.com/new
2. Enter a **repository name**.
3. Choose **Public** (to show on your resume) or **Private**.
4. **Do not** tick *Add a README*, *.gitignore* or *license*. The project already has them, and an initialized repo makes the first push fail.
5. Click **Create repository** and copy its URL.

### 2.2 Check nothing secret is staged

```powershell
git status
git add -A
git status --short | Select-String "\.env"     # must show ONLY  .env.example
```

If any other `.env` appears, **stop**. Fix [.gitignore](.gitignore), then run `git rm --cached <file>`.

### 2.3 Commit, connect and push

```powershell
git commit -m "Initial commit"
git remote add origin https://github.com/<your-username>/<repo>.git
git branch -M main
git push -u origin main
```

The first push opens a **browser login** (Git Credential Manager, which ships with Git for Windows). Sign in to GitHub and approve. After that, `git push` just works.

> If a password prompt appears instead: GitHub doesn't accept account passwords. Create a **Personal Access Token** (GitHub → *Settings → Developer settings → Personal access tokens → Fine-grained*, with *Contents: Read and write* on this repo) and paste it as the password.

---

## 3. Everyday workflow

```powershell
git status                          # what changed
git add -A                          # stage everything (secrets stay ignored)
git commit -m "Describe the change"
git push
```

### What a push does now

Once the app is deployed ([DEPLOYMENT.md](DEPLOYMENT.md)), pushing has side effects:

| You push to… | Frontend (Vercel) | Backend (EC2) |
|---|---|---|
| **`main`** | **Builds and goes live automatically** in about a minute | Nothing. Deploy it yourself: on the server, `cd ~/tomato && git pull && docker compose up -d --build` |
| any other branch | Builds a **preview** at its own URL; the live site is untouched | Nothing |

So: **test locally before pushing to `main`**. For bigger changes, use a branch to get a preview first:

```powershell
git switch -c feature/order-history   # new branch
# ...edit, add, commit...
git push -u origin feature/order-history
```

Vercel comments the preview URL on the pull request. When it looks right, open a **Pull Request** on GitHub and merge it into `main`. That deploys the frontend; then `git pull` on the server for backend changes.

> A frontend change that needs a backend change: deploy the **backend first** (EC2), then merge the frontend. Otherwise the live site calls an API that doesn't exist yet.

Good commit messages say *what* and *why*: `Add API gateway with WebSocket proxy`, `Fix RabbitMQ healthcheck so services don't crash on start`.

---

## 4. Cloning on another machine

```powershell
git clone https://github.com/anurag211824/project1.git tomato
cd tomato
```

The clone has **no `.env` files**, so recreate them:
1. `copy .env.example .env` (root, used by Docker), then set `RABBITMQ_USER` / `RABBITMQ_PASS` and `FRONTEND_URL=http://localhost:5173`.
2. Create every `backend/services/<name>/.env`, `backend/gateway/.env` and `frontend/.env` from the templates in [LOCAL_SETUP.md](LOCAL_SETUP.md), section 4.
3. Use the **same** `JWT_SEC` and `INTERNAL_SERVICE_KEY` everywhere (generate them fresh).

Then follow [LOCAL_SETUP.md](LOCAL_SETUP.md): section 7 (Docker backend) or sections 5–6 (local dev).

**On the EC2 server**, don't recreate them by hand: copy your local ones over with `scp`, then set the production values ([DEPLOYMENT.md](DEPLOYMENT.md), section 5).

---

## 5. If a secret ever gets pushed

Deleting the file in a new commit is **not enough**; it stays in git history, and bots scan GitHub for keys within minutes.

1. **Rotate the secret right away**, i.e. create a new one and revoke the old:
   - Google client secret → Google Cloud Console → Credentials
   - Cloudinary → Settings → API Keys
   - Razorpay → API Keys → regenerate
   - `JWT_SEC` / `INTERNAL_SERVICE_KEY` → generate new values
2. **Put the new values everywhere they're used:**
   - your local `.env` files
   - the `.env` files on the **EC2 server**, then `docker compose up -d` there
   - **Vercel** → Settings → Environment Variables (`VITE_INTERNAL_SERVICE_KEY` must match `INTERNAL_SERVICE_KEY`), then **Redeploy**
3. Remove the file from tracking: `git rm --cached path/to/.env`, then commit and push.
4. If the repo is public, consider rewriting history (`git filter-repo`) or recreating the repo.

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
| Undo the last commit but keep its changes | `git reset --soft HEAD~1` |
| Fix the last commit message (not pushed yet) | `git commit --amend -m "New message"` |
| Remove a `Co-Authored-By:` line from the last commit | `git commit --amend`, delete the line in the editor, save |

### Changing a commit that's already pushed

Amending a pushed commit rewrites history, so a normal `git push` is rejected. Push the rewritten commit with:

```powershell
git push --force-with-lease origin main
```

`--force-with-lease` refuses if GitHub has commits you don't have locally, so it can't silently delete someone else's work. Only do this on branches nobody else uses.

- **Vercel** redeploys the rewritten commit.
- **On the EC2 server**, a plain `git pull` will then fail. Run `git fetch && git reset --hard origin/main` there instead. That discards local changes to tracked files on the server; the git-ignored `.env` files are kept.
- **Contributors box:** GitHub caches it, so a removed co-author can stay visible on the repo page for hours or days.
