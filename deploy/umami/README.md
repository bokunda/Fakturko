# Umami (optional analytics)

Self-hosted [Umami](https://umami.is): no cookies, data stays on your server.

```sh
mkdir -p /opt/umami && cd /opt/umami
cp /path/to/deploy/umami/docker-compose.yml .
umask 077; printf "POSTGRES_PASSWORD=%s\nAPP_SECRET=%s\n" "$(openssl rand -hex 24)" "$(openssl rand -hex 32)" > .env
docker compose up -d
```

The dashboard listens on `127.0.0.1:3010` only. Open it through an SSH tunnel:

```sh
ssh -L 3010:127.0.0.1:3010 user@server   # then open http://localhost:3010
```

Log in with the default `admin` / `umami`, **change the password right away**, and add a website. Then expose only the tracker through the Fakturko nginx site:

```nginx
location = /stats/s.js  { include snippets/fakturko-headers.conf; proxy_pass http://127.0.0.1:3010/s.js; }
location = /stats/api/e { include snippets/fakturko-headers.conf; proxy_set_header X-Forwarded-For $remote_addr; proxy_pass http://127.0.0.1:3010/api/e; }
```

Set the repository variable `UMAMI_WEBSITE_ID`; the deploy workflow adds the script tag to every page.

## Dashboard on its own subdomain (optional)

Production runs the dashboard at `stats.bitcrafta.com`, so it opens without an SSH tunnel. The same subdomain also
serves the tracker for other sites (for example `https://stats.bitcrafta.com/s.js` on bitcrafta.com); Fakturko keeps
its own `/stats/` paths so it makes no requests to another domain.

1. Point a DNS A record for the subdomain at the server.
2. Install [nginx-stats.conf](nginx-stats.conf) as an nginx site, replace `__SERVER_NAME__`, enable it, `nginx -t`, reload.
3. Add TLS: `certbot --nginx -d <subdomain> --redirect`.

The login endpoint is limited to 5 attempts per minute per IP (429 after that), and the subdomain is `noindex`.
