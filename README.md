This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Multiple district domains on one VPS

One Next.js process can serve several domains on the same port. The app uses
the incoming hostname to select a PostgreSQL database for login and every
subsequent database request.

1. Add the district connection strings to the app's existing `.env`.

   ```dotenv
   MAU_DATABASE_URL="postgresql://mau_user:password@db.example.net:5432/maalkhana_mau?schema=public"
   BALLIA_DATABASE_URL="postgresql://ballia_user:password@db.example.net:5432/maalkhana_ballia?schema=public"
   ```

   Use the existing `JWT_TOKEN` setting and point each URL at that district's
   database. Make sure both databases match `prisma/schema.prisma`. For the
   existing `prisma db push` workflow, pass each district's URL separately as
   `DATABASE_URL` when running the Prisma CLI. The CLI uses the schema's
   `DATABASE_URL` setting. [Prisma connection URLs](https://www.prisma.io/docs/orm/v6/reference/connection-urls)

2. Use the hostname and environment variable pairs in [dbMap.ts](./dbMap.ts).
   The table shows the Mau and Ballia entries.

   | Hostname | Environment variable |
   | --- | --- |
   | `mau.policetech.in` | `MAU_DATABASE_URL` |
   | `ballia.policetech.in` | `BALLIA_DATABASE_URL` |

   Once any district database variable in the map is set, the production app
   accepts only the configured public hostnames. A mapped hostname with a
   missing or empty URL returns 503. In development, `localhost` and
   `127.0.0.1` use `DATABASE_URL`.
   Existing single-database installations can keep using `DATABASE_URL` on
   their current hostname with the mapped variables unset. Users on mapped
   domains need to sign in again after switching to this setup. Restart the
   app after changing a database URL.

3. Build the app and start one process on the VPS. Use your process manager to
   keep it running with this start command.

   ```bash
   pnpm build
   pnpm start --hostname 127.0.0.1 --port 3000
   ```

4. Point the DNS records for each deployed hostname to the VPS. Configure Nginx
   to send those hostnames to that process and serve them over HTTPS. The example
   below uses Mau and Ballia. Apply the same proxy settings in
   the HTTPS server block after configuring the certificates.
   [Nginx proxy headers](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_set_header)

   ```nginx
   server {
       listen 80;
       server_name mau.policetech.in ballia.policetech.in;

       location / {
           proxy_pass http://127.0.0.1:3000;
           proxy_set_header Host $host;
           proxy_set_header X-Forwarded-Host $host;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       }
   }
   ```

   Run `sudo nginx -t` and `sudo systemctl reload nginx` after configuring
   the site. Sign in on each hostname with an account in the corresponding
   database and verify that its dashboard shows that district's records.

### Media uploads

Use the [media server deployment guide](media-server/DEPLOY.md) to save
photos and documents by police station on the same VPS.

### Private district admin setup

Set `ADMIN_PANEL_SECRET` in `.env.local` or the server environment to a long
random string of letters, numbers, hyphens and underscores. Use a value distinct
from existing route names. Restart the server after changing it.

Open `http://localhost:3000/en/<ADMIN_PANEL_SECRET value>` (or use `/hi/` for
Hindi). The form stays at that URL and requires no user login. Reload the private
URL if the 15-minute form session expires. Anyone with the URL can create district
administrators. Use HTTPS in production and redact private paths from access logs.
