---
name: aws-ec2-deploy-check
description: >-
  Validates AWS MVP deployment readiness for Riwi Social: multi-stage Dockerfile,
  docker-compose.yml, Nginx SSL + WebSocket Upgrade proxy, Certbot, private RDS
  Security Group, S3/CloudFront, and IAM Instance Profile. Use for HU-02 and
  before production deploys.
---

# AWS EC2 & MVP Infrastructure Check — Riwi Social

1. **Docker & Compose:**
   - Multi-stage `Dockerfile` (builder compiles NestJS TS; runtime runs `node dist/main.js` as non-root).
   - `docker-compose.yml` orchestrates `api` (NestJS), `nginx` (reverse proxy), and `certbot` (TLS auto-renewal).
2. **Nginx Configuration:**
   - Enforces HTTPS redirect (80 → 443) and valid TLS certs.
   - Proxies `/socket.io/` with `proxy_http_version 1.1`, `Upgrade $http_upgrade`, and `Connection "upgrade"` so Socket.IO stays persistent.
3. **Network & Security:**
   - Amazon RDS PostgreSQL resides in a private subnet; Security Group allows inbound TCP `5432` ONLY from the EC2 Security Group (public access disabled).
   - EC2 uses an IAM Instance Profile with least-privilege permissions for S3 Presigned URLs (no hardcoded AWS keys in repo).
   - CORS in `main.ts` restricts origins strictly to the CloudFront/frontend domain(s).
4. **Media Pipeline (`HU-05`):**
   - S3 media bucket separates `raw/` (24h lifecycle purge) and `optimized/` (WebP served via CloudFront).
   - Verify local Sharp fallback flag works if Lambda permissions are delayed.
