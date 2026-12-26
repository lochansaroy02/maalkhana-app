# Deploy media.policetech.in

Run the media service on the same VPS as Next.js. The app issues a signed
upload ticket, the browser uploads to `https://media.policetech.in/upload`,
and the app saves the returned `https://media.policetech.in/files/…` URL
with the entry. Files for mapped districts are stored under
`/var/www/maalkhana-media/<tenant>/<district>/<station>/<photos|documents>/<year>/<month>/`.

## 1. Point DNS at the VPS

In Hostinger hPanel, check that the `A` record named `media` points to your
VPS's public IPv4. If an `AAAA` record exists, confirm it points to the same
VPS over IPv6. The VPS must accept inbound HTTP and HTTPS on ports 80 and 443.
[Hostinger DNS guide](https://www.hostinger.com/support/4468886-how-to-manage-a-records-at-hostinger/)

## 2. Configure the shared .env

Deploy the app checkout, including `media-server/`. From the app directory,
run `openssl rand -hex 32` and add the following to the root `.env`. If the
media service is already running, you can keep its existing shared secret.
PM2 prefers `media-server/.env` if present, so move any existing media settings
into the root `.env` and save the old file outside the deployment directory.

```dotenv
MEDIA_SERVER_URL=https://media.policetech.in
MEDIA_UPLOAD_SECRET=replace_with_the_generated_secret
MEDIA_HOST=127.0.0.1
MEDIA_PORT=4100
MEDIA_ROOT=/var/www/maalkhana-media
PUBLIC_BASE_URL=https://media.policetech.in/files
MAX_UPLOAD_MB=20
SERVE_FILES=0
ALLOWED_ORIGINS=https://policetech.in,https://www.policetech.in,https://azamgarh.policetech.in,https://www.azamgarh.policetech.in,https://baghpath.policetech.in,https://www.baghpath.policetech.in,https://ballia.policetech.in,https://www.ballia.policetech.in,https://bhadoi.policetech.in,https://www.bhadoi.policetech.in,https://brailly.policetech.in,https://www.brailly.policetech.in,https://bulandshahr.policetech.in,https://www.bulandshahr.policetech.in,https://fatehpur.policetech.in,https://www.fatehpur.policetech.in,https://ghaziabad.policetech.in,https://www.ghaziabad.policetech.in,https://kushinagar.policetech.in,https://www.kushinagar.policetech.in,https://mau.policetech.in,https://www.mau.policetech.in,https://mirzapur.policetech.in,https://www.mirzapur.policetech.in,https://raebraili.policetech.in,https://www.raebraili.policetech.in,https://saharanpur.policetech.in,https://www.saharanpur.policetech.in,https://shamli.policetech.in,https://www.shamli.policetech.in
```

The origin list covers the public hostnames in the app's database map.
Update it when you add an app hostname. Each origin includes `https://` and
the exact hostname the user opens.

## 3. Start the media PM2 process

Use the same Linux account that runs the app. Node 20.6 or newer is required.

```bash
sudo install -d -m 755 -o "$(id -un)" -g "$(id -gn)" /var/www/maalkhana-media
pm2 startOrRestart media-server/ecosystem.config.cjs
curl --retry 5 --retry-connrefused --retry-delay 1 -fsS http://127.0.0.1:4100/health && pm2 save
```

The health check should return `{"ok":true,"root":true}`. The media process
listens on the VPS loopback interface. Nginx handles public connections.

If an existing `maalkhana-media` process is in cluster mode, recreate its PM2
entry once using `pm2 delete maalkhana-media` followed by
`pm2 start media-server/ecosystem.config.cjs`. Run the health check again
before saving. If startup still fails, inspect
`pm2 logs maalkhana-media --lines 40 --nostream`.

## 4. Enable Nginx and HTTPS

Run from the app directory. If `media.policetech.in` already has an enabled
Nginx site, merge the media locations into that site's server block and retain
its TLS configuration. For a new site on a VPS with Certbot's Nginx plugin
installed, run the commands below. [Certbot Nginx guide](https://certbot.eff.org/instructions?ws=nginx&os=snap)

```bash
sudo install -m 644 media-server/deploy/nginx-media.conf /etc/nginx/sites-available/maalkhana-media
sudo ln -s /etc/nginx/sites-available/maalkhana-media /etc/nginx/sites-enabled/maalkhana-media
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d media.policetech.in --redirect
curl -fsS https://media.policetech.in/health
```

## 5. Restart the app and test

```bash
pnpm build
pm2 restart YOUR_NEXTJS_PROCESS
```

Replace `YOUR_NEXTJS_PROCESS` with the name shown by `pm2 list`.
New uploads require the media server. You can remove the old `IMAGEKIT_*`
settings from the production app's `.env`. Previously saved links use their
original URLs.

Sign in from a district domain, upload a photo or document, and open it from
the saved record. Its URL should start with `https://media.policetech.in/files/`.
If the browser reports a CORS error, check that the district's exact HTTPS
origin is in `ALLOWED_ORIGINS` and restart the media process after editing it.

Anyone with a file URL can open it. Back up the storage folder separately
from the databases. If the previous setup served saved links under
`policetech.in/media/files/`, keep that file location active for those links.
If you never saved URLs using that path, remove the old media snippet include
from the app site and reload Nginx.
