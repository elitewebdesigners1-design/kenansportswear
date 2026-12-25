# Kenan Sportswear — Refinement Progress Notes

This file records the project state so work can resume without repeating steps.
It is not part of the website build.

## Audit (2026-12-25)

### Existing architecture

- Vite 7 + React 18 + TypeScript, Tailwind installed (most styling is plain CSS in `src/index.css`).
- No router: `App.tsx` holds one `page` state (`home | shop | custom | story | contact`).
- Almost all UI and state is in `src/App.tsx` (~1,340 lines).
- `src/components/KitCanvas.tsx`: three.js / React Three Fiber / drei 3D jersey.
  - Jersey is built from `RoundedBox` torso and `CapsuleGeometry` sleeves.
  - Patterns are drawn on a 512px canvas texture.
- Data: products, palettes, sizes are hardcoded arrays in `App.tsx`.
- Cart: `localStorage` key `kenean-cart`.
- Saved kit designs: Supabase table `saved_kit_designs` when
  `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` exist; otherwise `localStorage`.
- No backend, no API routes, no server code, no auth, no email, no AI integration.
- No `.env` file exists. No database credentials are present.

### Existing integrations (checked)

- GitHub: `elitewebdesigners1-design/kenansportswear`, branch `main`, one commit
  (`b434ad67`, "Initial commit"). The repo matches the local folder exactly.
  Read + commit tools work.
- Vercel: connected account returns `403 invalidToken` on every call
  (`GET project`, `GET deployments`, `GET user`). **Deployment is blocked until the
  Vercel connection is re-authorized.**
- Local folder was not a Git clone. A local Git repo was initialized and the
  original state committed as `Backup: existing Kenan Sportswear state before refinement`.

### Actual problems found

- Home page duplicated the shop grid; its category buttons only navigated away and
  its sort select was uncontrolled, so both controls did nothing on Home.
- Custom kits entered the cart with price `0` and showed "ETB 0".
- Cart item keys could collide for two custom kits of the same size.
- Hero used the portrait photo (1440x2160) as `object-fit: cover`, cropping the
  subject (ball and feet) on desktop.
- Light theme (`#fff` paper) everywhere; brief asks for a dark premium system.
- 3D jersey reads as a block (box + capsule primitives) — not yet addressed.
- Checkout and Contact forms do not send anything (preview only, no backend).
- Saved designs table is fully open to anon users (no sign-in).

## Stage status

| Stage | Status |
| --- | --- |
| 1. Inspection + backup | Done (local commit; Vercel re-auth needed) |
| 2. Dark design system | Done for the existing UI (override theme, `src/theme-dark.css`) |
| 3. Landscape hero | Done: soft blurred background from the same photo + sharp, complete, masked foreground; responsive stack on mobile |
| 3b. Home filters / sort | Done (state-driven on Home) |
| 7a. Cart quote handling | Done for custom kits (cart + checkout show "Quote on request"/price confirmation text) |
| 4. Realistic garment rendering | Not started (next priority) |
| 5. Patterns / colors / logos / personalization | Partial: existing controls work; logo position/size/fonts/placement not built; 6-step workflow not built |
| 6. Gemini AI designer | Blocked: needs `GEMINI_API_KEY` on the server + backend host (Vercel) |
| 7. Preview ordering (database) | Blocked: needs isolated preview database credentials |
| 8. Email OTP + rate limits | Blocked: needs database + server + email provider (preview capture mode) |
| 9. Preview email inbox | Blocked: same |
| 10. Admin dashboard + order tracking | Blocked: same |
| 11. Gallery + QR codes | Not started |
| 12. Responsive refinement | Partial (hero + dark surfaces). Further pass after studio rework |
| 13. Security + E2E tests | Blocked by the above |
| 14. GitHub sync | Branch `preview/dark-storefront` |
| 15. Vercel preview deployment | Blocked: Vercel integration `403 invalidToken` |

## Checks run

- `npm run typecheck` — pass
- `npm run build` — pass
- `npm run lint` — pass
- Dev server at `http://127.0.0.1:5173/` — starts, no console errors
- Browser check: mobile and desktop hero render with the full subject visible; dark
  surfaces load. Studio/checkout screens were not all visually re-checked.

## Next steps (in order)

1. Re-authorize the Vercel integration, then deploy `preview/dark-storefront` as a
   Preview deployment (never production).
2. Studio rework: realistic jersey (SVG mockup or shaped geometry), organized
   panel, 6-step workflow with sizes + quantities, logo placement/size, fonts.
3. Backend on Vercel Functions + isolated preview database (Supabase):
   orders, OTP (hashed, 5-min expiry, 60s resend, 5 attempts), email capture inbox,
   admin auth, tracking with non-predictable tokens, server-side pricing.
4. Gemini designer via server route with a strict JSON schema validated against
   real options; key stays server-side.
5. Gallery with real projects, `/gallery/:slug` routes, QR generation (SVG/PNG),
   admin CRUD.
6. Security review + end-to-end test of the full journey.

## Environment variables needed

```
DEMO_MODE=true
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=        # server only; preview project
GEMINI_API_KEY=                   # server only
PREVIEW_ADMIN_EMAIL=
PREVIEW_ADMIN_PASSWORD_HASH=
PREVIEW_QR_BASE_URL=              # actual preview deployment URL
```

No live email provider is needed in preview mode (emails are captured in the database).
