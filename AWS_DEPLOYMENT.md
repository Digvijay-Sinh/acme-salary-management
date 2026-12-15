# AWS Free Tier Deployment Guide

This guide covers deploying **ACME Salary Management** (`acm-fe` + `acm-be` + Nginx + RDS PostgreSQL) on **AWS Free Tier** in `ap-south-1` (Mumbai), while keeping [`DEPLOYMENT.md`](./DEPLOYMENT.md) and [`render.yaml`](./render.yaml) intact for Vercel + Render.

## Architecture

```mermaid
flowchart LR
    Browser["Browser (HR Manager)"] -->|"HTTPS (*.cloudfront.net)"| CF["CloudFront (Always Free)"]
    CF -->|"HTTP :80 (SG restricted to CloudFront)"| Nginx["EC2 t3.micro: Nginx"]
    Nginx -->|"/api/v1/* & /api/health"| BE["acm-be (:4000)"]
    Nginx -->|"/*"| FE["acm-fe (:3000)"]
    BE -->|"SSL :5432"| RDS["RDS PostgreSQL db.t4g.micro (12-mo Free Tier)"]
```

### Why This Architecture Fits AWS Free Tier
- **EC2 `t3.micro` + Docker Compose** (750 hrs/mo for 12 months, 30 GB EBS) avoids non-free-tier container services like ECS Fargate / App Runner.
- **GitHub Actions → GHCR** builds the Docker images so the 1 GB RAM `t3.micro` never runs `next build` or `tsc` locally (preventing OOM).
- **CloudFront** (Always Free: 1 TB/mo + 10M requests) provides free HTTPS on `*.cloudfront.net` so `httpOnly` `Secure` JWT cookies work without needing a custom domain.
- **Nginx** routes `/api/v1/*` and `/api/health` directly to `acm-be:4000` (same-origin) with `client_max_body_size 12m` for 10 MB `.xlsx` uploads.

---

## 1. AWS Billing Guardrail
1. Open **AWS Billing & Cost Management → Budgets**.
2. Create a **Zero-Spend Budget** (or **$1 / $5 Cost Budget**) with email alerts.

## 2. Provision RDS PostgreSQL (`ap-south-1`)
1. Go to **RDS → Create database → PostgreSQL**.
2. Choose **Free tier** template:
   - Instance class: `db.t4g.micro`
   - Storage: `20 GB gp2` (disable Storage Autoscaling)
   - Availability: Single-AZ (do **not** enable Multi-AZ)
   - Public access: **Yes** (so you can run migrations/seeds from your local terminal)
   - Initial database name: `acm_db`
3. In the RDS Security Group, allow inbound **TCP 5432** only from:
   - Your EC2 Security Group
   - Your local public IP (`/32`)

### Run Migrations & Seed 10,000 Employees (from Local Terminal)
```bash
cd acm-be

DATABASE_URL="postgresql://postgres:<password>@<rds-endpoint>:5432/acm_db?sslmode=require" DB_SSL=true npm run db:migrate
DATABASE_URL="postgresql://postgres:<password>@<rds-endpoint>:5432/acm_db?sslmode=require" DB_SSL=true npm run db:seed:hr
DATABASE_URL="postgresql://postgres:<password>@<rds-endpoint>:5432/acm_db?sslmode=require" DB_SSL=true npm run db:seed:10k
```

## 3. Provision EC2 `t3.micro` (`ap-south-1`)
1. Launch **Ubuntu 24.04 LTS** on **`t3.micro`** with **30 GB gp3** root volume.
2. Security Group inbound rules:
   - **TCP 80**: Source = AWS Managed Prefix List `com.amazonaws.global.cloudfront.origin-facing`
   - **TCP 22 (SSH)**: Your IP (and GitHub Actions SSH access)
3. SSH into EC2 and run one-time setup (2 GB swapfile + Docker):
   ```bash
   # Add 2 GB swap as OOM safety net on 1 GB RAM
   sudo fallocate -l 2G /swapfile
   sudo chmod 600 /swapfile
   sudo mkswap /swapfile
   sudo swapon /swapfile
   echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

   # Install Docker & Compose plugin
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker ubuntu

   # Create app directory
   sudo mkdir -p /opt/acm/nginx
   sudo chown -R ubuntu:ubuntu /opt/acm
   ```
4. Copy [`.env.aws.example`](./.env.aws.example) to `/opt/acm/.env` (`chmod 600 /opt/acm/.env`) and fill in `GHCR_OWNER`, `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `CORS_ORIGIN`.

## 4. Provision CloudFront Distribution
1. Go to **CloudFront → Create distribution**.
2. **Origin domain**: your EC2 Public IPv4 DNS (Protocol: **HTTP only**, port `80`).
3. **Default cache behavior**:
   - Viewer protocol policy: **Redirect HTTP to HTTPS**
   - Allowed HTTP methods: **GET, HEAD, OPTIONS, PUT, POST, PATCH, DELETE**
   - Cache policy: **`CachingDisabled`**
   - Origin request policy: **`AllViewerExceptHostHeader`**
4. *(Optional)* Add a second behavior for `/_next/static/*` using Cache policy **`CachingOptimized`**.
5. Copy the resulting `https://<dist-id>.cloudfront.net` URL and set it as `CORS_ORIGIN` in `/opt/acm/.env` on EC2.

## 5. Configure GitHub Actions Auto-Deploy
[`.github/workflows/aws-deploy.yml`](./.github/workflows/aws-deploy.yml) builds both Docker images, pushes them to GHCR, and deploys to EC2 via SSH (leaving [`.github/workflows/ci-cd.yml`](./.github/workflows/ci-cd.yml) untouched).

1. In **GitHub Repo → Settings → Secrets and variables → Actions**:
   - **Variables**: `AWS_DEPLOY_ENABLED` = `true`
   - **Secrets**:
     - `EC2_HOST`: EC2 public IP or DNS
     - `EC2_USER`: `ubuntu`
     - `EC2_SSH_KEY`: Private SSH key for EC2
     - `GHCR_READ_TOKEN` *(only if repo is private)*: GitHub PAT with `read:packages`
2. Push to `main` or run **AWS EC2 Deploy** manually via `workflow_dispatch`.
