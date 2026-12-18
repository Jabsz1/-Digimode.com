# Digi Mode Studio V7 on Vercel

The storefront launches with the 23 products and images bundled in this repository. Product enquiries use the existing WhatsApp link.

## Publish the storefront

1. [Import this GitHub repository into Vercel](https://vercel.com/new) and use `main` as the production branch.
2. Keep the root directory at the repository root. Select **Other** as the framework and **24.x** for Node.js. The tracked `vercel.json` runs `npm run build` and serves public assets from `public`.
3. Deploy and check the homepage, catalogue, a product details page and the WhatsApp enquiry link on the assigned `.vercel.app` URL.
4. Add your domain in **Settings → Domains**. Follow Vercel's DNS instructions and choose a redirect for the alternate host if you use both apex and www.
5. Once the domain is active, set `SITE_URL` in the production environment to the full HTTPS origin, such as `https://your-domain.com`, and redeploy. Page metadata, `/robots.txt` and `/sitemap.xml` use this origin. The initial deployment uses Vercel's system URL when available.

See [Vercel's domain setup guide](https://vercel.com/docs/domains/working-with-domains/add-a-domain).

## Enable Studio and persistent edits

Use a new Supabase project if you want to manage products, photos, updates, appearance and leads from `/admin`. The bundled catalogue works without Supabase. Vercel uses a Node.js function for page rendering and API requests.

1. In Supabase **SQL Editor**, run [schema.sql](supabase/schema.sql), then [seed.sql](supabase/seed.sql) once before you begin editing.
2. In Supabase **Authentication → Users**, create and confirm your admin user with a unique strong password. Disable public sign-ups for this private admin project.
3. In SQL Editor, insert that user's actual UUID into the admin allowlist.

   ```sql
   insert into public.admin_users (user_id) values ('YOUR_AUTH_USER_UUID');
   ```

4. In Vercel **Settings → Environment Variables**, set `SUPABASE_URL` to the Supabase project URL and `SUPABASE_PUBLISHABLE_KEY` to its publishable key. Configure these for **Production**. Use a separate database if previews need writable Studio access. Keep admin passwords and privileged Supabase keys out of Git.
5. Redeploy. Sign in at `/admin`, check the seeded catalogue and try editing a sample product. Confirm the edit and its photo survive a redeploy. Check that CRM records and draft promotions stay private.

On Vercel, Studio compresses photos to WebP in the browser and supports up to eight photos per product. Direct video uploads are disabled. Supabase stores the production records and uploaded photos. The initial Christmas appearance can be changed from Studio. Configure backups through your Supabase project.

## Local development and cPanel

With Node.js 24, run `npm run demo` and open `http://localhost:3000`. For the full test suite install FFmpeg and ffprobe with WebP and H.264 support, then run `npm test`.

The included [original V7 notes](README.txt), [example environment file](.env.example) and `app.js` cover the original SQLite-based cPanel edition. Vercel reads its own environment variables. The ZIP contains the catalogue seed, with no live SQLite database or customer records to migrate.
