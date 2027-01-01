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
  (Resolved later the same day: the account `vercel_lagend-caste` works. See the deployment
  section below.)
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

## Studio refinement — Nike By You-style workflow (2026-12-25, commit `e6eebb2`)

- Part-first colors: tap a part on the jersey (body, sleeves, collar, shoulder panels, side
  panels) to select it. The selected part gets a dashed outline and its own color panel.
  The same parts are listed in a parts row under the preview. Only the chosen part changes.
- Turnable preview: drag the garment left or right to turn it between front and back; the
  front/back buttons still work. Left/right drag snaps to the nearest side on release.
- Preview controls: draggable turn, front/back, zoom, reset view, design strip with design
  name, cut, pattern, total pieces and a Review shortcut. The preview panel is sticky on desktop.
- Steps: progress bar added; patterns grouped (Minimal, Classic, Geometric, Tonal, Performance);
  selected cards show a check mark; quick palettes show the active palette.
- Personalization: focusing player name/number turns the jersey to the back; team name turns
  it to the front; logo placement also turns the jersey.
- Existing homepage, hero, story, shop, gallery and 3D code were not changed in this stage.
- Checks: typecheck, lint, build pass. Browser checks at 1440px and 390px (no horizontal
  overflow): garment tap selected Sleeves and showed 2 outline paths; Red changed only the
  sleeves (torso navy, collar gold stayed); simulated drag rotated the mockup to the back
  (`rotateY(-180deg)`, Back pressed, `aria-hidden` switched); back collar tap selected Collar;
  Classic stripes selected in the grouped list; ABEBE / 9 rendered on the back and the
  view flipped on input focus; review rows and add-to-cart bag line correct; no console errors.

## Vercel Preview deployment (2026-12-25)

- Vercel connection works again (account `vercel_lagend-caste`). The project linked to
  repo `elitewebdesigners1-design/kenansportswear` is `kenansportwear-main`
  (`prj_VwIYFiHABTBavPjd8nBGyLQ4TNYL`). No project named `kenansportswear` exists in this account.
- Preview deployment: `dpl_Eyrt1Lw5uJEvXRYk2gmBuWvk4cgb`, branch `preview/dark-storefront`,
  commit `e6eebb2`, target `null` (Preview, not Production), state `READY`.
- Preview URL: https://kenansportwear-main-git-preview-dark-storefront-mathias-a939.vercel.app
  (direct: https://kenansportwear-main-njitnh0o1-mathias-a939.vercel.app)
- The Vercel team protects preview URLs with Vercel Authentication (`ssoProtection:
  all_except_custom_domains`). Opening the preview URL needs the Vercel login of the project
  owner (`elitewebdesigners1@gmail.com`). An anonymous request gets a 302 to Vercel login.
  The deployed page was therefore not viewed in an anonymous browser; local browser checks
  cover the same commit. Production was not deployed or changed.
- To make a preview public, disable Vercel Authentication for preview deployments in the
  Vercel project settings (not changed here).

## Blocked / not implemented

- **Gemini AI designer (stage 6)**: not implemented. Needs a server route + `GEMINI_API_KEY`.
  No backend host is connected and Vercel is unauthorized. Manual customization works.
- **Preview ordering DB (stage 7)**: not implemented. Needs an isolated preview database.
- **OTP + resend (stage 8)**: not implemented. Needs DB and server route.
- **Preview email inbox (stage 9)**: not implemented. Needs DB and admin auth.
- **Admin dashboard + order tracking (stage 10)**: not implemented. Needs DB + auth + server.
- **Public preview link**: preview URL is behind Vercel login (see above).
- **Gallery admin CRUD**: not implemented (no admin auth/DB). Gallery is read-only from
  `src/lib/gallery.ts` with real project photos.
- **Product detail modal**: dark shell was fixed, but the modal's 3 gallery images still repeat
  the same product photo (existing limitation, no extra photos exist).
- **Checkout / Contact forms**: still preview-only (no backend). They honestly say no message
  was sent.

## Next steps (in order)

1. Open the preview URL with the Vercel owner login, or disable Vercel Authentication
   for preview deployments if a public link is wanted.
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

## 2026-12-25 — Collection section + real 3D jersey

### Collection + editorial section (home page)
- `featured-row` background is now `#050505`; four-column grid kept; cards use `object-fit: contain`, a soft shadow, a 4:3 frame and a 6px upward hover lift with a small image scale.
- Card meta now shows the collection line, jersey name, edition (`tag · 2026`) and the existing price.
- Lookbook now uses four existing images in an asymmetric grid: small left, large centre, small upper right, supporting lower right.
- `src/components/Reveal.tsx` adds an IntersectionObserver staggered reveal (centre 0ms, left 160ms, upper right 300ms, lower right 440ms); it is disabled for `prefers-reduced-motion`.
- No header, hero, footer, gallery, routing or global token changes.

### 3D jersey (kit studio)
- New `src/lib/garment.ts`: lofted garment body with volume, shoulder yoke, modelled sleeves, cuffs, collar tube and curved print patches; woven bump texture; pattern and print textures.
- New `src/components/Jersey3D.tsx` (lazy-loaded, three.js / R3F / drei): studio lighting, contact shadow, OrbitControls drag orbit and zoom, front/back camera transition, tap a part to select it, WebGL fallback to the 2D mockup.
- Existing studio layout, controls, steps, palette, patterns, personalization, save and cart are unchanged. Front/back and zoom buttons still drive the preview; reset view resets the camera.
- SVG logos without `width`/`height` now get a pixel size in `sanitizeSvg`, so they load as 3D textures.

### Checks (local dev, Chromium)
- `npm run typecheck`, `npm run lint`, `npm run build` pass.
- Desktop 1440: 4 collection columns, `#050505` background, 4 images load with `contain`; lookbook cells at the intended asymmetric positions; all four reveals fire.
- Mobile 390: no horizontal overflow (375 vs 390), collection stacks, studio canvas renders, custom kit still adds to the cart.
- Studio: part colour change (sleeves only), pattern change (hoops), drag orbit, front/back, reset view, name `ABEBE` and number `9` on the back, PNG and SVG logo on the left chest.

## 2026-12-26 — Studio tools + production release

### Added in the kit studio
- Side view button next to Front and Back; the camera turns on a smooth arc.
- Full-screen button on the preview panel (Fullscreen API on the panel).
- Real studio search (kits, products, patterns, colours, fonts, parts). Results apply directly and open the matching step; clear button and empty state.
- Hex colour input and recent colours row on the active part colour control.
- Undo and redo for every design change, next to Reset design.
- Product detail page now shows the one real product photo instead of three repeated copies.

### Checked in local Chromium (1440)
- Side view, search ("geometric" returns the geometric group patterns and applies one), hex `#00A3FF`, recent colour appears, undo returns Navy, redo returns the hex colour.
- Full screen could not be confirmed in the automated browser (the Fullscreen API needs a real user gesture); it is wired to the preview panel.

### Ordering backend — still blocked
- No backend, database, email provider or admin credentials exist in the repo or the Vercel project. No Supabase URL/key, no email API key, no admin login. Real order persistence, email OTP and the admin dashboard cannot be built or tested until these are provided. The cart checkout remains an honest enquiry form.

## 2026-12-26 — 3D jersey construction pass

- Sleeves: shorter short sleeve with a fuller opening; long sleeve tapers to the wrist; flatter sleeve depth; sleeve root moved up into the shoulder.
- Shoulders: slightly wider shoulder profile so the sleeve emerges from the shoulder line.
- Added geometry seams that follow the garment: shoulder/yoke seam, side seams, armhole seams, cuff join seams, hem band plus two hem stitch lines.
- Seam thread tone adapts to the cloth: darker on light cloth, lighter on dark cloth.
- Checked in Chromium at 552 wide: default navy, Royal & White and long sleeve back view. Typecheck, lint and build pass. Studio layout and controls unchanged.

## 2026-12-26 — Brand theme, campaign hero, complete kit studio

- Hero: new full-bleed campaign hero (94svh) using the real team photo (landscape on wide screens, portrait kit photo on small screens), deep navy shade, oversized "BUILT FOR THE GAME." headline, supporting copy, SHOP COLLECTION and DESIGN YOUR KIT buttons. Image reveal, slow drift, headline rise; reduced-motion respected.
- Theme: new src/theme-brand.css (loaded last). Navy header, ivory Featured Pieces, midnight-navy Lookbook, white Shop and collection, navy Team Order panel, light product detail and cart, navy footer with gold details. Studio: ivory workspace, white controls with navy/gold, dark preview stage.
- Kit studio: jersey + matching shorts + socks in 3D. Shorts have waistband, side stripes, hem trim, shared pattern, stitch lines. Socks have top cuff, two stripes, optional KENEAN wordmark. Shorts can carry the player number.
- Kit view tabs: Complete kit / Jersey / Shorts / Socks with per-view camera framing. Garment tabs in the Colors step switch the controls. Match Complete Kit / Customize Separately modes; matching follows jersey colours, separate keeps own colours.
- Review, cart and saved design data include shorts, socks and kit mode.
- Verified in Chromium: home (1440 and 390 sizes), shop, product modal, studio views, kit matching logic, add to cart. Typecheck, lint and build pass.

## 2026-12-27 — Cinematic collection reel, realistic shorts and full socks, depth pass

- Collection reel (src/components/CollectionReel.tsx): the home and shop product rows are now a horizontal cinematic row. On wide screens the row pins on a warm ivory stage and vertical page scroll moves it sideways. Each piece holds centred at full size, then glides to the next; neighbours stay smaller, staggered and partly visible at the sides. Image parallax, focus shadow, progress bar, 01 / 04 counter, and an end card with "Design your kit".
- Small screens and reduced motion: the same row scrolls sideways by touch with scroll snapping, so the page never hijacks vertical scroll. Resizing between the two modes clears the focus transforms.
- Fix: .app-shell overflow-x is now clip, so position: sticky works inside the page.
- Category chips, search, sort and count remain real and work with the reel. Product frame opens the product detail; Add to bag works.
- Shorts (3D): rebuilt with a gathered hip, ribbed elastic waistband, two flared legs with drape folds, side panels, inseams, double hem stitch, hem trim and the optional number patch. Physical fabric material with sheen plus a RoomEnvironment light map.
- Socks (3D): new full sock — ribbed calf cuff, calf with ankle wrinkles, a heel, a full foot with a flat sole and a rounded toe, heel and toe blocks in the stripe colour, cuff seam, toe seam and the KENEAN wordmark. Stripe design control: Twin rings, Single band, Hoops, No stripe.
- Depth pass: studio light map, warm rim light, larger shadow map, cloth sheen on jersey, shorts and socks; layered shadows and hover sheen on frames, cards and buttons.
- Note: smoothstep in garment.ts is now clamped; this fixed socks parts that flared out at low v.
- Checked in Chromium at 1366 wide and 390 wide: reel pin, hold and glide, counter, end card, product detail, chips, search, sort, mobile swipe snap, studio complete kit, shorts, socks front/back and the sock stripe designs. Typecheck, lint and build pass.

## 2026-12-28 — Visual refinement, curved buttons, liquid glass and real garment assets

- Removed the scattered editorial lookbook section from the home page. Hero, Featured Pieces, cinematic Shop Collection, Gallery, kit studio, story and contact remain. Section spacing after Featured was tightened.
- Fixed the global `border-radius: 0 !important` rule in `src/index.css` that forced every button to be square.
- Added a curved button system in `src/theme-brand.css`: 14–20px radii, glossy highlight, moving light sweep on hover, hover lift, pressed scale and gold focus ring. Covers navigation, bag, hero CTAs, cards, collection chips, reel buttons, product detail, cart and checkout, studio controls and footer.
- Added selective liquid-glass styling: glass header and mobile menu, frosted collection tool bar, glass reel tag and controls, dark glass team-order panel, rounded modal and gallery frames, glass studio controls and view tabs, softly layered card panels. Palette unchanged.
- Cinematic reel: warmer spotlight stage, 20px rounded frames, glass tag, gold rim on the focused frame, refined shadows; scroll pin, hold-glide, counter, end card and mobile swipe unchanged.
- Garment assets added and connected to the live studio preview: `public/assets/models/jersey.glb`, `public/assets/models/shorts.glb`, `public/assets/models/socks.glb`, `public/assets/textures/fabric-weave.png`, `public/assets/textures/rib-knit.png`. `scripts/export-garments.mjs` rebuilds them from `src/lib/garment.ts`. `src/lib/garmentAssets.ts` loads them; `src/components/Jersey3D.tsx` uses the model meshes and texture files, with a procedural fallback if a file fails.
- Jersey geometry: added soft drape folds near the hem and body and sleeve folds; jersey uses matte woven physical material with sheen instead of standard plastic-like material. Studio lighting now has a warm key, amber and cobalt rim lights, a top spot and deep contact shadows, matching the dramatic warmth of the reference video without copying its content.
- Checked in Chromium at 1440 and 390 wide: lookbook removed, hero intact, collection tool bar single row, reel pin and focus at 01/01 and 04/04, end card, product detail radius values, gallery intact, studio complete kit/shorts/socks, sock hoops pattern, shorts colour edit, mobile studio controls stacked without overlap, no horizontal overflow, all five asset files load with HTTP 200 in the app, no console errors. Typecheck, lint and build pass.

## 2027-01-01 — Garment realism and mesh repair

- Torso profile: replaced flat-spot ease interpolation with Catmull-Rom cubic keys; added a rounded shoulder cap and re-seated the sleeve root into it. Removed the horizontal shading bands and the boxy shoulder shelf.
- Side panels: removed the floating side-panel meshes from the jersey and jacket. Side panels are now painted into the cloth texture with a sewn edge line, so there is no overlap, ledge or z-fighting at the sides. Torso click uses the UV position to select the side panel zone.
- Hem: removed raised hem seam tubes; hem fold and two dashed topstitch lines are baked into the cloth texture. Seam tubes are thinner and sit closer to the cloth. Seam thread contrast on dark cloth reduced.
- Normals: one-sided difference at the top edge of each grid fixes top-row normals.
- Fabric: new tileable normal and roughness maps (`knit-normal.png`, `knit-rough.png`, `rib-normal.png`) generated by `scripts/export-garments.mjs`; jersey, yoke, sleeves, hem, cuffs, collar and tracksuit jacket/trousers use normalMap + roughnessMap instead of a coarse bump map. Cloth materials no longer use clearcoat.
- Lighting: neutral soft key, gentle fill and warm rim; shadow normalBias removes cloth shadow acne.
- Print patches now use the torso grid density so they follow the curve without clipping.
- Regenerated `jersey.glb` (25 meshes) and `tracksuit.glb` (46 meshes); jersey no longer ships side panel, side stitch or hem ring meshes.
- Checked in local Chromium (552 wide): front, back and side views in solid and geometric pattern, tracksuit side view, console clean. Typecheck, lint and build pass.

## 2027-01-01 — Trousers and shorts reconstructed

- New `src/lib/trousers.ts`: one analytic pair-of-pants surface shared by the shorts and the trousers. The hip ellipse blends into two leg rings toward the crotch, so the seat rolls into the thighs with a real crotch, inner-leg seam and back rise instead of two tubes pushed into a skirt. The hip grid and the leg grids sample the same function, so their shared edge has identical positions and normals: no cracks and no seam.
- Both legs run round the same way as the hip (the left leg is mirrored with matching winding). Normals are checked against the radial direction and the triangle winding follows, so both legs face outward.
- Trousers: full length from the waistband (y -0.985) to the ankle cuffs (y -3.005): gathered waist, seat, crotch at -1.655, thigh, knee, calf and taper to a ribbed ankle cuff. Soft folds at the waist, knee, behind the knee and above the cuff.
- Shorts: relaxed fit, hip rx 0.602, crotch at -1.645, two flared legs with a growing inner gap, slightly curved hems and ribbed hem trim bands.
- Waistbands are separate rounded ribbed bands grown from the garment waist ring, slightly proud of the cloth.
- Side panels, stripes and pocket welts are painted in the cloth texture (garment UV) instead of floating meshes.
- UVs use garment coordinates (u around, w waist to hem), so the pattern keeps one scale over hip and legs.
- Removed the old shorts builders from `garment.ts` and the old trouser builders from `tracksuit.ts`; export updated (shorts 7 meshes, tracksuit 30).
- Cloth sheen reduced for shorts and trousers (0.2, envMapIntensity 0.32) and normal scale 0.34.
- Checked in local Chromium: trousers front/side/back, shorts front/side/back, tracksuit front/side/back and complete kit, with the pattern and side panels on each; console clean. Typecheck, lint and build pass.

## 2027-01-01 — Tracksuit trouser proportions

- Root cause found: `point()` in `trousers.ts` passed `Math.max(y, crotchY)` to the leg profile, so every leg row below the crotch read the leg ring at crotch height. The thigh, knee, calf and ankle keys, the drape folds and the hem curve never applied; both legs were constant rings.
- Trousers now read the leg profile at the real height of every row (`legProfile: 'full'`). The legs taper from thigh to ankle and separate below the crotch.
- Pelvis narrowed: waist half width 0.500, hip bones 0.548, straight into the thighs (outer edge 0.500 at the crotch). No step below the pelvis. Thigh 0.250 radius, knee 0.200, calf 0.206, cuff top 0.146, hem 0.124.
- Seat blend moved to the short rise below the hip bones (y -1.50 to -1.655) so the print stays clean over the hip.
- Knee and cuff folds softened.
- Trouser cloth: same polyester profile, quieter sheen (0.1) and higher environment light (0.46) so the print reads as bright as the shorts.
- Shorts keep `legProfile: 'ring'`; `shorts.glb` is unchanged, so the shorts keep their current look.
- Checked in local Chromium: trousers front, side and back at 120%, full tracksuit front at 100%; legs separate and tapered, no cracks, console clean. Typecheck, lint and build pass.

## 2027-01-01 — Unified studio lighting and natural trouser crotch

- Lighting is set once at scene level in `Jersey3D.tsx` and used by every garment view. Colour pipeline: ACES filmic tone mapping, exposure 1, sRGB output, one shared room environment map.
- Every light is now directional or hemisphere. The spot light and the point light (positional, so they lit the top garments more than the trousers and socks) are replaced by a soft top directional light, a low bounce fill and slightly higher ambient and hemisphere fill. All garments get the same light at any height.
- Jersey, shorts and tracksuit cloth share one polyester profile: roughness 0.88, sheen 0.28, sheen roughness 0.8, environment light 0.42. The local trouser material override is removed. Knit and rib use the same environment light.
- Trouser crotch: crotch raised to a real rise (y -1.69). Below the crotch the leg centres move outward quickly (0.25 at the crotch to 0.268), so the inner legs part at once: gap 0.025 at y -1.84, 0.056 at -2.22, 0.118 at the cuff, 0.138 at the hem. No closed line or dark wall between the legs. Outer edges stay smooth (0.500 to 0.505 to 0.386).
- Knee folds and cuff gathers stay soft; they follow the new leg shape.
- Shorts keep `legProfile: 'ring'`; `shorts.glb`, `jersey.glb` and `socks.glb` are unchanged.
- Checked in local Chromium: complete kit front at 100%, tracksuit front at 120%, full tracksuit front at 100%, trousers front, 3/4, side and back at 120%. Console clean. Typecheck, lint and build pass.

## 2027-01-01 — Wider trouser leg gap

- The leg centres now move further outward below the crotch (0.25 at the crotch to 0.28 at mid thigh), and the leg rings are slightly slimmer, so the opening between the legs is about 1.5 times wider.
- Gap between the inner edges: 0.032 at y -1.76, 0.042 at -1.84, 0.060 at -2.02, 0.078 at -2.22, 0.092 at the knee, 0.138 at the cuff, 0.158 at the hem.
- Outer edge and crotch connection stay the same: pelvis 0.505, thigh outer 0.482 at -2.22, hem outer 0.386. No mesh intersections.
- Shorts keep `legProfile: 'ring'`; `jersey.glb`, `shorts.glb` and `socks.glb` are unchanged.
- Checked in local Chromium: trousers front and 3/4 at 120%. Console clean. Typecheck, lint and build pass.

## 2027-01-01 — Trouser centre seam, UV map, stitching and crotch construction

- Found and fixed a real mesh defect: the last column of each leg grid sampled the other leg's inner point (the u = 0.5 and u = 1 edges crossed the centre). That made thin quads across the gap and dark filling between the legs. Each leg grid now samples its own ring over the full loop (`properLegRing`), so both legs close cleanly at their own inseams. Right leg min x 0.000 (at the crotch row only), no surface crosses the gap.
- Crotch construction: the rise columns (u 0 and 0.5) stay on the hip longest and tuck under at the crotch (`blendShape`), so the front and back rise keep their volume and the funnel is short. Hip grid rows 22 to 26 for the trousers.
- Crotch seam normals: the hip grid's last row and the leg grids' first row now use one shared seam normal (average of the hip and leg normals; a neutral downward normal at the crotch point). Position, UV and normal deltas across the hip/leg seam are 0.
- UV map by cloth length (`texU`, one repeat per 2.75 world units): the print keeps the same physical scale on hip, thighs, knees and cuffs, and mirrors across the centre front. Texture v equals garment w (repeat 1.08 removed).
- Print symmetry: `createBodyTexture` mirrors the pattern about the centre front when a map is given; for the triangle pattern one cell is centred on the front axis and the cell size divides the texture evenly in both directions (no cut triangles at the front or at the hem). Bands and pocket welts follow the map, so the side stripe stays on the side seam and keeps its width down the leg.
- Stitching: painted centre front rise, centre back rise, two inseams per leg and a crotch bartack with soft grooves and twin-needle dashed stitches; gentle contact shading at the waistband, the crotch and above the ankle cuffs. New band stitch map (`createBandStitchTexture`) on the trouser waistband and ankle cuffs; cuff band UVs span 0..1 across the band.
- Shorts, jersey and jacket are untouched: `jersey.glb`, `shorts.glb` and `socks.glb` are the same files. Shared studio lighting unchanged.
- Checked in local Chromium: trousers front at 120%, crotch close-up at 2.5x, side, back, full tracksuit front at 100%, complete kit front at 100%. Console clean. Typecheck, lint and build pass.
