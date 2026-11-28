# Deploy

- **URL:** https://d2lt82x4b3m996.cloudfront.net (Lightsail distribution `kena-scam-cdn`, us-east-1, no caching, origin http → instance)
- **Direct HTTPS:** https://kena-scam.52-74-230-253.sslip.io (Caddy auto-TLS on the box)
- **Instance:** Lightsail `kena-scam`, ap-southeast-1a, `small_3_0`, Ubuntu 24.04, static IP `kena-scam-ip` = 52.74.230.253, ports 22/80/443
- **AWS profile:** `rewind-terraform-apply` (`rewind-coding-agent` is denied Lightsail create)
- **On the box:** `~/kena-scam` (git clone of this repo), `.env` with the 3 keys (chmod 600), `docker compose up -d --build`; Caddy (`/etc/caddy/Caddyfile`) proxies both the sslip host and plain `http://` (for CloudFront) to `localhost:5104`
- **Redeploy:** push to `main`, then `deploy/deploy.sh`
