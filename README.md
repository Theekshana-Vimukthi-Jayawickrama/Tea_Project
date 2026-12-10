# SABRA Ceylon Tea

The homepage uses the published version 20 frontend from [Through the Mist](https://sabra-mist-journey.theekshana-5213.chatgpt.site/). English is the default, with Sinhala and Tamil available through the language selector. The photography-style assets are illustrated brand material.

## Run locally

Use Node.js 22.18 or later.

~~~sh
npm install
npm run dev
npm test
npm run typecheck
npm run build
~~~

Next.js serves the original homepage and its Canvas animations, language selector, and checkout form. The original scripts and stylesheet are in the public directory. The site owner’s CDN inserts a security script when serving the hosted copy. That hosting-only script is omitted from the portable HTML.

## Enable order requests

Apply [the migration](supabase/migrations/202612100001_order_requests.sql) to the project's Supabase PostgreSQL database. Set the server variables from [.env.example](.env.example) on Vercel or in a local .env.local. Keep the service-role key on the server. Generate ORDER_RATE_LIMIT_SECRET independently, for example with the following command.

~~~sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
~~~

The database stores the order request and returns a reference. Retries with the same form data and request ID return the original reference. Set SABRA_WHATSAPP_NUMBER after confirming the business number. The follow-up link includes the request reference, which lets the business find the request without putting the delivery address or phone in the generated link.

## Serve approved footage from Cloudflare R2

The image assets ship with the application, so the site can render before R2 is connected. For the harvesting clip, upload the approved MP4 to **sabra/harvest-loop.mp4** and set **SABRA_HARVEST_FOOTAGE=true**. Set R2_PUBLIC_MEDIA_BASE to the base URL of an R2 custom domain or set the four private bucket variables for range-enabled delivery through the Next.js media route.

## Deploy to Vercel

Import the Tea_Project GitHub repository, select the Next.js framework preset, and add the production variables. Apply the Supabase migration before enabling order requests. Verify a test submission, a retry, and the saved-request reference on the Vercel preview. Price, grade, stock, and contact details remain pending confirmation.
