# Kenan Sportswear — Refinement Progress Notes

This file records the project state so work can resume without repeating steps.
It is not part of the website build.

## Audit (2026-12-25)

### Existing architecture

- Vite 7 + React 18 + TypeScript, Tailwind installed (most styling is plain CSS in `src/index.css`).
- No router: `App.tsx` holds one `page` state and most UI.
- `src/components/KitCanvas.tsx`: old three.js / React Three Fiber jersey (RoundedBox torso,
  CapsuleGeometry sleeves). It read as a block and was replaced in the studio by an SVG mockup.
  The old file is still in the repo but is no longer imported.
- Data: products, sizes are hardcoded in `App.tsx`.
- Cart: `localStorage` key `kenean-cart`.
- Saved kit designs: Supabase table `saved_kit_designs` when `VITE_SUPABASE_URL` +
  `VITE_SUPABASE_ANON_KEY` exist; otherwise `localStorage`.
- No backend, no API routes, no server code, no auth, no email, no AI integration.
- No `.env` file exists. No database credentials are present.

### Existing integrations (checked again on 2026-12-25)

- GitHub: `elitewebdesigners1-design/kenansportswear`, branch `main`, one commit
  (`b434ad67`, "Initial commit"). Push works through Git Bash credentials.
- Vercel: both connected accounts (`vercel_mutic-scove`, `vercel_kanagi-tally`) return
  `403 invalidToken` on every call. **Deployment is blocked until Vercel is re-authorized.**
- Local folder was not a Git clone. A local Git repo was initialized and the
  original state committed as `e882035`.

## Completed stages

| Stage | Status |
| --- | --- |
| 1. Inspection + backup | Done (backup commit `e882035`) |
| 2. Dark design system | Done for all existing + new screens (`src/theme-dark.css`, `src/theme-kit.css`) |
| 3. Landscape hero | Done: soft blurred background from the same photo + sharp, complete, masked foreground; responsive stack on mobile |
| 3b. Home filters / sort | Done (state-driven on Home) |
| 4. Realistic garment rendering | Done as a **2D SVG vector mockup** (`src/components/JerseyMockup.tsx`), front + back, real silhouette, collar, sleeves, side panels, shoulder yoke, shading. It is 2D, not 3D. |
| 5. Studio: 6-step workflow | Done (`src/components/Customizer.tsx`): Kit -> Colors -> Patterns -> Personalization -> Size & Quantity -> Review. State is kept when moving between steps. |
| 5b. Colors | Done: 5 independent zones (body, sleeves, collar, shoulders, side panels) + pattern color, name color, number color; 18 named swatches + custom picker; 8 palettes. |
| 5c. Patterns | Done: 10 patterns (solid, classic stripes, pinstripes, hoops, diagonal panels, chevron, geometric, tonal lines, halftone, fade), clipped to the torso; strength slider; pattern color. |
| 5d. Logo upload | Done: PNG/JPEG/WebP/SVG, max 2 MB, SVG cleaned with DOMParser (scripts/event attrs/external href removed); replace, remove; 5 placements; size slider; aspect ratio kept; persists through color/pattern/view changes. |
| 5e. Personalization | Done: player name (A-Z, 0-9, space, . ' -, max 14), 1-2 digit number, team name, 3 fonts, name/number colors; preview on the back. |
| 5f. Size + quantity | Done: XS-XXL with a quantity per size, total count; added to cart with the size list. |
| 7a. Cart quote handling | Done: custom kits add with price quote ("Quote on request" + price confirmation text); cart summary shows sizes, name and number. |
| 7b. Studio save | Done: save/load designs (Supabase if configured, otherwise this browser only; the UI says so). |
| 11. Gallery | Done: `/gallery` + `/gallery/:slug` routes with History API, popstate handling, `vercel.json` rewrites. 3 real Kenan projects built only from existing photos. |
| 11b. QR codes | Done: per-project QR (SVG + 1024px PNG download, copy URL, print). Uses `VITE_PREVIEW_QR_BASE_URL` or the current site address. Production host blocks preview QR codes. QR PNG generated and decoded with jsQR in a temp test folder: decoded text matched the project URL. |
| 12. Responsive refinement | Done for hero, studio (390px and 1440px checked: no horizontal overflow, jersey visible) and gallery. |
| 14. GitHub sync | Branch `preview/dark-storefront` |

## Checks run (2026-12-25)

- `npm run typecheck` — pass
- `npm run lint` — pass
- `npm run build` — pass
- Dev server `http://127.0.0.1:5173/` — `/`, `/custom`, `/gallery`, `/gallery/:slug` return 200
- Browser checks at 1440px and 390px:
  - Studio: selecting colors changes only the chosen zone (body red, sleeves navy, collar gold
    stayed); pattern switch draws the pattern inside the torso; name/number show on the back;
    size quantities add up; add to cart opens the bag with "Custom Match Jersey / Classic
    stripes · M x 1, L x 1 · ABEBE #9"; quote note shown.
  - Gallery: list renders 3 projects; detail page loads directly; thumbnails switch image;
    QR SVG renders inside a white quiet zone.
  - Console: no errors (only the React DevTools info line).

## Blocked / not implemented

- **Gemini AI designer (stage 6)**: not implemented. Needs a server route + `GEMINI_API_KEY`.
  No backend host is connected and Vercel is unauthorized. Manual customization works.
- **Preview ordering DB (stage 7)**: not implemented. Needs an isolated preview database.
- **OTP + resend (stage 8)**: not implemented. Needs DB and server route.
- **Preview email inbox (stage 9)**: not implemented. Needs DB and admin auth.
- **Admin dashboard + order tracking (stage 10)**: not implemented. Needs DB + auth + server.
- **Vercel preview deployment (stage 15)**: blocked by Vercel `403 invalidToken`.
- **Gallery admin CRUD**: not implemented (no admin auth/DB). Gallery is read-only from
  `src/lib/gallery.ts` with real project photos.
- **Product detail modal**: dark shell was fixed, but the modal's 3 gallery images still repeat
  the same product photo (existing limitation, no extra photos exist).
- **Checkout / Contact forms**: still preview-only (no backend). They honestly say no message
  was sent.

## Next steps (in order)

1. Reconnect Vercel in Freebuff (both accounts show invalid token), then deploy
   `preview/dark-storefront` as a Preview deployment (never production).
2. Create an isolated preview Supabase project (separate from production) and set:
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, server-only `SUPABASE_SERVICE_ROLE_KEY`.
3. Add the preview backend as Vercel Functions (`api/`) with `DEMO_MODE=true`:
   - orders table + status history + non-predictable tracking token
   - OTP: 6 digits, 5-min expiry, 60 s resend cooldown, 5 attempts, hashed, single use,
     server rate limits stored in the DB
   - captured email templates table + protected preview inbox
   - admin session auth (no public signup), admin notes, status changes
   - server-side product pricing; custom kits stay "awaiting quotation"
4. Add `GEMINI_API_KEY` (server only) and `api/ai-design` with strict JSON validation
   against the real options in `src/lib/studio.ts`; add the AI panel to the studio.
5. Set `VITE_PREVIEW_QR_BASE_URL` to the actual preview URL, regenerate and decode QR codes.
6. Run the full end-to-end journey and record results in this file.

## Environment variables needed

```
DEMO_MODE=true
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=        # server only; preview project
GEMINI_API_KEY=                   # server only
PREVIEW_ADMIN_EMAIL=
PREVIEW_ADMIN_PASSWORD_HASH=
VITE_PREVIEW_QR_BASE_URL=         # actual preview deployment URL
```
