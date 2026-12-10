# SABRA Ceylon Tea

This rebuild uses the original SABRA logo and website-ready artwork supplied for [Through the Mist](https://sabra-mist-journey.theekshana-5213.chatgpt.site/). English is the default, with Sinhala and Tamil available through the language selector. The photography-style assets are illustrated brand material.

## Run locally

Use Node.js 22.18 or later.

~~~sh
npm install
npm run dev
npm test
npm run typecheck
npm run build
~~~

The homepage uses Next.js App Router, Next Intl message bundles, Tailwind, Lenis, ScrollTrigger, a Canvas image compositor, and a React Three Fiber shader for mist and steam. Scroll controls the camera and section progression in both directions. Environmental time runs separately. The motion button pauses environmental movement, and reduced-motion users get scene changes with shorter scroll distances.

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

## Motion footage required for a commercial-grade finish

| Shot | Asset needed |
| --- | --- |
| Mountains to estate | A single tracked 15–20 second forward aerial move from the existing ridge and waterfall through the forest into the tea rows. Match the featured mountain and lighting. Provide aligned landscape and portrait crops, foreground mattes and depth maps. Deliver a 4K mezzanine and a 1080p scroll frame sequence. |
| Tea pluckers | A stable 6–8 second loop matching the woman, basket, clothing, camera angle and field in **harvest.webp**. Her fingers should pinch a shoot, release it into the basket and return to the start pose. Supply secondary workers as separate transparent layers. Encode the featured shot as 1920 × 1080 H.264 MP4 for **sabra/harvest-loop.mp4**. |
| The single leaf | A matched green-to-dry leaf model or transparent sequence based on the two supplied shoots. Supply registered rotation, drying and particle breakup passes with consistent silhouettes and lighting. |
| Cup and tea | A locked-camera clear-water-to-amber sequence for the same cup and table, with aligned landscape and portrait reframes, an isolated liquid mask and a separate seamless steam plate. Deliver 4–6 seconds of infusion and an ambient ripple loop. |

The current implementation uses the supplied pose frames and layered effects. The asset pack contains still images and extracted frames. The original scroll recording serves as a visual reference.
