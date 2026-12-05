# KALASETU — Voice-First AI Platform for Artisan Empowerment & Market Linkage

**Smart India Hackathon 2026 · SIH26090 · Smart Digital Platform for Artisans**
Team Stellar Minds · *Speak. Create. Discover. Sell.*

Full-stack web platform. A React frontend and a Node/SQLite API, built around a
voice-first flow that turns an artisan speaking about their craft into a live
marketplace listing.

## Run it

```bash
npm install
npm run server:install     # installs the API's dependencies

npm run dev:all            # API on :4000 + web on :5173
```

Then open **http://localhost:5173**.

`npm run dev:all` runs both processes with prefixed output. To run them
separately, use `npm run dev` here and `npm start` inside [`server/`](server).
The database is created and seeded on the API's first boot — there is nothing
else to set up.

| Command | What it does |
|---|---|
| `npm run dev:all` | API + web together |
| `npm run dev` | Web only (proxies `/api` to :4000) |
| `npm run dev:api` | API only |
| `npm run build` | Type-check + production bundle into `dist/` |
| `npm run server:reset` | Wipe and re-seed the database |
| `npm run lint` | oxlint |

## Stack

**Frontend** — React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · React Router 7 ·
lucide-react. Product imagery is generated inline as SVG
([`src/components/CraftArt.tsx`](src/components/CraftArt.tsx)), so a listing
never shows a broken tile.

**Backend** — Node 22+ · Express 5 · SQLite via `node:sqlite` · Zod · JWT. No
build step, no native modules and no external service calls. See
[`server/README.md`](server/README.md) for the API reference.

## The voice pipeline

The Voice Studio's four stages are four real API calls and the progress display
advances as each one returns:

1. **Speech-to-text** — the transcript, in the artisan's own script.
2. **Translation** — their language → English.
3. **Extraction** — structured product attributes.
4. **Generation** — description, craft story, tags and three social posts.

**The content these stages return is authored, not model-generated.** There is no
model call anywhere in the request path — no API key, no cost, no network
dependency, and the same result on every run. Every response carries
`"source": "scripted"`, and each stage in the studio is tagged with the provider
it is *built to accept* (`Bhashini planned`, `LLM planned`) rather than one it is
using.

That is what makes the flow demo-proof: it cannot fail mid-pitch. The authored
content is a single file — [`server/src/ai/script.ts`](server/src/ai/script.ts) —
and each stage is a pure function, so a real provider slots in behind one of them
without touching the routes. `server/README.md` has the table of which function
takes which provider.

Two consequences worth knowing before a demo:

- The transcript is the **bamboo-basket script**, whichever artisan is signed in.
  The default demo account (Sukhram Mahato, bamboo weaving) matches it; the other
  seven seeded artisans would get a listing for a craft that is not theirs. One
  script per craft is the fix.
- Non-English, non-Hindi locales fall back to the Hindi script under their own
  language label.

**The analytics are genuinely computed**, and are the part of the platform that
reasons over data: dashboard stats, scheme match percentages, channel fit scores
and price guidance are all derived from the rows in the database, so publishing a
product moves the numbers and two artisans get different scheme rankings.

## Demo path

**Artisan flow** — `/language` → `/artisan` → `/artisan/voice` → `/artisan/catalogue` → `/artisan/published`

1. **`/language`** — twelve Indian languages; the choice persists to localStorage.
2. **`/artisan`** — dashboard: 30-day stats with sparklines computed from real
   activity, live enquiries, top scheme match, market opportunity, live listings,
   nearest collection points.
3. **`/artisan/voice`** — press the mic. The transcript streams in chunk by chunk,
   then the four-stage pipeline resolves into seven extracted product fields.
4. **`/artisan/catalogue`** — the whole draft, editable: title, description (with
   a working *Rewrite* that alternates two phrasings), craft story, price, tags,
   plus a **Marketing content** tab with three ready-to-post captions. Photos
   upload for real and are served back from the API. The sidebar carries price
   guidance computed against comparable products in the same category, and a
   cost/margin breakdown.
5. **`/artisan/published`** — publish confirmation. The product is now a row in
   the database and appears in the public marketplace.

Also: `/artisan/products`, `/artisan/schemes` (six schemes, match percentages
scored against the signed-in artisan's craft, cluster, verification and
catalogue), `/artisan/markets` (pricing intelligence + six channels ranked by fit
against the product's own price band), `/artisan/orders` (enquiries with a working
quote composer, and orders you can advance through their stages).

**Customer / B2B flow** — `/marketplace` → `/product/p1` → `/product/p1/enquiry` → `/orders/:id` → `/orders/:id/rate`

- **`/marketplace`** — search, nine category chips, filters (price, verified-only,
  GI-only), five sort modes.
- **`/product/:id`** — gallery, retail/bulk pricing, artisan trust score, and
  three tabs: **Craft Story**, Details, Reviews. Views are counted server-side and
  feed the artisan's dashboard.
- **`/product/:id/enquiry`** — retail ⇄ bulk toggle, quantity stepper, live totals
  with bulk saving and GST. Every total comes from the server's quote endpoint —
  the same code path that prices the order on submit — so what you see is what
  gets charged. Submitting creates a real order and redirects to tracking.
- **`/orders/:id`** — five-stage timeline with a pulsing current step.
- **`/orders/:id/rate`** — star rating, review tags. Submitting recomputes the
  product's rating and moves the artisan's trust score.

## Structure

```
src/
  data/types.ts       domain types, shared with the server
  data/mock.ts        the bundled dataset — seeds the database, and is the
                      offline fallback if the API cannot be reached
  lib/api.ts          typed API client
  lib/registry.ts     server-backed reference data with sync accessors
  lib/store.tsx       app state — session, catalogue, orders, enquiries, wishlist
  lib/draft.ts        the listing draft in flight between voice and catalogue
  components/         CraftArt (generated SVG), Layout, Boot gate, ui primitives
  pages/              Landing, LanguageSelect, artisan/*, customer/*

server/
  src/domain/         types
  src/db/             schema, client, seed
  src/routes/         auth, catalog, products, orders, enquiries, reviews,
                      schemes, markets, voice
  src/services/       insights (stats, pricing), orders, uploads
  src/ai/             script.ts (the authored content) + pipeline.ts (the stages)
```

The store bootstraps everything in one `/api/bootstrap` call before the app
renders, then keeps live data in React state. If the server cannot be reached it
falls back to the bundled dataset and shows a banner saying so — the prototype
still demos with no backend running.
