# Deployment Guide & Architecture Trade-Offs

This document covers the production deployment architecture for **ACME Salary Management** (`acm-fe` + `acm-be` + PostgreSQL) using free-tier managed PaaS providers.

## Architecture

```mermaid
flowchart LR
    Browser["Browser (HR Manager)"] -->|"HTTPS (same-origin /api/v1/*)"| Vercel["Vercel (acm-fe Next.js 16)"]
    Vercel -->|"Next.js Rewrite Proxy"| RenderBE["Render Web Service (acm-be Express 5 Docker)"]
    RenderBE -->|"SSL (DATABASE_URL)"| RenderDB["Render PostgreSQL (10k employees)"]
```

### Key Engineering Decisions & Trade-Offs

1. **Vercel (FE) + Render (BE + Managed PostgreSQL)**:
   - **Why**: Zero-ops managed deployments with GitHub integration, Docker support for the backend (`acm-be/Dockerfile`), and Infrastructure-as-Code via [`render.yaml`](./render.yaml).
   - **Co-location**: Both `acm-be` and `acm-postgres` are pinned to the same Render region (`oregon`) to keep backend-to-database latency minimal.
   - **Free-Tier Trade-Offs**:
     - Render's free web service spins down after 15 minutes of inactivity, causing a ~30–50s cold start on the first request after idle.
     - Render's free PostgreSQL database expires after 30 days (sufficient for assessment review; for long-term hosting, swap `DATABASE_URL` to a non-expiring Postgres provider such as Neon or upgrade the Render DB plan).

2. **Same-Origin Auth Cookies via Next.js Rewrites**:
   - `acm-be` issues `httpOnly`, `sameSite: 'lax'` JWT cookies.
   - If the browser called `*.onrender.com` directly from `*.vercel.app`, browsers would treat the request as cross-site and block `sameSite: 'lax'` cookies.
   - Instead, [`acm-fe/next.config.ts`](./acm-fe/next.config.ts) rewrites `/api/v1/:path*` to `BACKEND_API_URL`, and [`acm-fe/src/lib/api-client.ts`](./acm-fe/src/lib/api-client.ts) defaults browser requests to `/api/v1`. This keeps cookies strictly same-origin without weakening `sameSite` to `'none'`.

3. **CI/CD & Blueprint IaC**:
   - [`render.yaml`](./render.yaml) provisions `acm-postgres` and `acm-be` together.
   - [`.github/workflows/ci-cd.yml`](./.github/workflows/ci-cd.yml) runs backend typecheck/build/tests and frontend lint/tests/build on PRs and pushes to `main`, and optionally triggers Render/Vercel deploy hooks.

---

## Step-by-Step Deployment

### 1. Deploy Backend & PostgreSQL on Render
1. Push your branch / merge to `main` on GitHub.
2. In the [Render Dashboard](https://dashboard.render.com/), click **New +** → **Blueprint** and connect this repository.
3. Render reads [`render.yaml`](./render.yaml) and creates `acm-postgres` and `acm-be`.
4. When prompted for `CORS_ORIGIN`, enter your Vercel production URL (e.g. `https://acme-salary-management.vercel.app`) — or temporarily `*` and update it once Vercel gives you the URL.
5. Wait for `acm-be` to build and pass `/health`.

### 2. Run Migrations & Seed 10,000 Employees (from Local Terminal)
Render's free tier does not include pre-deploy hooks or dashboard shell access, so run migrations and seeds once from your local machine using the **External Database URL** from the `acm-postgres` dashboard:

```bash
cd acm-be

# 1. Run Sequelize schema migrations
DATABASE_URL="postgresql://<user>:<password>@<external-host>/<db>?sslmode=require" DB_SSL=true npm run db:migrate

# 2. Seed HR login user
DATABASE_URL="postgresql://<user>:<password>@<external-host>/<db>?sslmode=require" DB_SSL=true npm run db:seed:hr

# 3. Seed 10,000 employees (and baseline lookup data)
DATABASE_URL="postgresql://<user>:<password>@<external-host>/<db>?sslmode=require" DB_SSL=true npm run db:seed:10k
```

### 3. Deploy Frontend on Vercel
1. In the [Vercel Dashboard](https://vercel.com/), click **Add New...** → **Project** and import this repository.
2. Set **Root Directory** to `acm-fe`.
3. Add Environment Variable:
   - `BACKEND_API_URL` = `https://<your-render-service>.onrender.com` (no trailing slash, no `/api/v1`)
   - Leave `NEXT_PUBLIC_API_URL` **unset** so the browser uses the `/api/v1` same-origin rewrite proxy.
4. Click **Deploy**.
5. Copy the resulting `https://<your-app>.vercel.app` URL and set it as `CORS_ORIGIN` in Render's `acm-be` environment variables.

### 4. Prevent Cold Starts During Review (Recommended)
Render's free web service spins down after 15 minutes of inactivity (~30–50s cold start). To keep the submission responsive for reviewers at $0:

1. **External Keep-Warm Monitor**:
   - Create a free HTTP monitor on [UptimeRobot](https://uptimerobot.com/) or [cron-job.org](https://cron-job.org/).
   - Set the URL to `https://<your-render-service>.onrender.com/health` (`GET`, every **5–10 minutes**).
   - `GET /health` runs `checkDatabaseHealth()`, keeping both the Express container and the PostgreSQL connection warm. Pause or delete the monitor once the review window ends.
2. **Frontend Defense-in-Depth**:
   - `acm-fe/next.config.ts` rewrites `/api/health` to `${BACKEND_API_URL}/health`.
   - `SignInForm` fires a background `/api/health` warm-up ping on mount and displays a non-blocking *"Waking up server..."* status banner if the backend takes longer than 2 seconds to respond.

### 5. Optional: Enable GitHub Actions Deploy Hooks
To have [`.github/workflows/ci-cd.yml`](./.github/workflows/ci-cd.yml) trigger deploys only after CI passes:
- Disable auto-deploy in Render/Vercel if desired, and add `RENDER_DEPLOY_HOOK_URL` and `VERCEL_DEPLOY_HOOK_URL` in **GitHub Repo → Settings → Secrets and variables → Actions**.
