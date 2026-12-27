## Film Guide extras correction (not published)
- [x] Match revised extras copy and counter layout; preserve old saved counts/content choices and estimates on opening.
- [x] Per-reel and creator-day pricing match client/server; 167 frontend tests and 32 server tests pass, including legacy recovery, admin summaries and reduced coverage.
- [x] EN/DE, all extras, one/two/three film days and HKD/EUR checked without scrolling at all five requested sizes; latest type check OK. Deployed only film-guide-save; live invalid-input validation checked without looking up a lead. No publishing, schema changes or existing-lead access.

## Approved Film Guide rebuild (not published)
- [x] Rebuild the eight-page bilingual guide from the supplied HTML: email confirmation before start, token-scoped recovery, blank plain links and no-write view links.
- [x] Update only Film Guide admin: separate contacts, eight/eleven-step progress and funnels, old saved summaries, random link suffixes, four new moment clip rows.
- [x] Deploy only film-guide-load/save, backward compatible with old payloads; new and legacy completion, stored discounts/currency, enabled/unexpired stored offers and once-only receipts verified with invented test records (removed afterwards). Inbox accepted test notifications; delivery to the owner's mailbox not verified.
- [x] Add the exact EN/DE privacy paragraphs. 151 frontend tests and 28 server tests pass; type check/build OK; all pages checked in both languages at 390x664, 320x568, 900x640, 1280x600 and 1440x800, plus view mode, failed sending, selected video playback and sample admin. No real lead opened or edited.

## Unified admin
- [x] Repair uploaded film-guide-save custom-token validation; deployed only that function, 10 server tests pass, real Joey + Seli browser flow saves and reloads furthest_step=5 / crew with EUR and 35% preserved. Authenticated admin view remains unverified as noted below.
- [x] Prevent failed custom links from silently opening blank guides or creating duplicate couple records; verify Joey + Seli's EUR/35% configuration in recovery tests.
- [x] Repair custom-token resolution in deployed film-guide-load with user authorization and supplied source; real Sheetal and Joey links load saved names, Joey EUR and 35% visible; three server validation tests pass.
- [x] Redesign the admin workspace with fast couple/package/price lookup and clear tool navigation.
- [x] Prefill admin-created couple names in the public guide, including local recovery; controlled public browser flow and concrete tests pass.
- [x] Add easy gallery link copying and move account settings to their own view.
- [ ] Automatic Decks synchronization: blocked by required changes in the separate Decks project and the existing no-backend-changes restriction; document the integration handoff.
- [x] Verify updated admin presentation with isolated sample records: search, couple details, gallery clipboard link, account view and mobile overflow; 81 tests pass.
- [x] Verify real couple prefill through public custom links for Sheetal + Amal and Joey + Seli.
- [ ] Verify real admin edits: authenticated editing flow not yet exercised; public saved settings successfully load.

## Film Guide
- [x] Replace final WhatsApp/email handoff with Finish and a saved 48-hour confirmation; real test guide completed and receipt survived reload; 80 frontend and 13 server tests pass.
- [x] Notify admin on completion through existing Formspree inquiry inbox; live completion returned notified=true (provider accepted), email arrival in owner's mailbox remains unverified. Completion labels and reset timestamp updated without schema changes.
- [x] Preserve the saved admin discount when resuming a personal link and show it in the bottom estimate from the beginning; 77 tests pass and controlled 40% recovery/day-change checks pass. Real saved discounts are currently zero; signed-in admin verification remains blocked as below.
- [x] Clarify coverage, couple-shoot time and included films in the live overview; add a visible overview button beside the price with a gentle periodic nudge.
- [x] Refine guide layout using Asia inspiration; default new visits to English.
- [x] Default public currency to HKD with a two-way EUR calculator; keep saved estimates in EUR.
- [x] Include all couple-shoot lengths in every package and rewrite family/friends statements.
- [x] Test prices, language and conversion; verify the updated public flow and layouts.
- [x] Confirm Part 4 uses only the existing external Supabase and hugoundnanny storage, never Lovable Cloud.
- [x] Respect the already-tested backend: connect frontend only, with no backend resource changes.
- [x] Build Part 4: private saved leads, personal links and resilient autosave.
- [x] Build Part 4: admin leads, funnel, editable settings and clips.
- [x] Verify Part 4 anonymous access restrictions, cross-device resume, send-before-handoff and guide-only Clarity initialization.
- [ ] Verify signed-in admin editing and clip uploads: blocked by external Supabase without an available authenticated browser session.
- [ ] Verify video playback: configured reel URL fails in sandbox; bundled asset URLs remain pending in local preview.
- [x] Build Part 3: exact bilingual chapter copy, descriptions, labels and emphasis.
- [x] Verify Part 3 on desktop and mobile while preserving Part 2 pricing and answers.
- [x] Build Part 2: pricing, answer rules, reduce confirmation, summary and contact handoff.
- [x] Verify Part 2 calculations and complete the guide on desktop and mobile.
- [x] Build Part 1: isolated reference design, both Film Guide routes, chapter navigation and reusable presentation controls.
- [x] Verify Part 1 on desktop and mobile without changing existing pages.

- [x] Preserve the current version as the rollback point in project History before the site-wide typography refinement.
- [x] Align public-page typography and spacing with the gallery’s editorial visual system across desktop and mobile.
- [x] Use Cormorant Garamond Light for headlines across all public pages.
- [x] Redesign the client gallery using Nigel John’s header, filters, and navigation with Kinfolk’s image layout and folder overview.
- [x] Add hover image controls and animate selected photos into a persistent bottom tray.
- [x] Let couples download the tray selection.
- [x] Let couples temporarily save a named selection with an optional note and a clear temporary-storage notice.
- [x] Add a shop-like catalogue for Dibond Prints, Hardcover Books, and Acrylic Prints.
- [x] Support both flows: shop from the current photo selection, or choose a product first and then assign photos.
- [x] Let couples configure quantities/options and add product-photo combinations to the basket.
- [x] Show an order summary and total, then submit it to the existing inquiry inbox.
- [x] Confirm that payment follows later by emailed PayPal link.
- [x] Show the book designer as coming soon.
- [x] Refine the gallery with a white editorial split header, brand logo, subtle parallax, Dropbox folder filters, and a three-column image grid.
## Gallery improvements
- [x] Keep compressed previews as the shared default and replace film photo upsells with editable, per-gallery film extras; Nina + Dustin public view and request form checked on desktop/mobile.
- [ ] Verify signed-in film-extra saving and inbox delivery: external Supabase authenticated checks unavailable; request wiring covered by tests.
- [x] Add new-gallery creation as inactive drafts and inline Dropbox shared-file video playback, preserving Wistia; seven tests pass and existing Karo + Amir cover loads without runtime errors.
- [ ] Verify live gallery creation and Dropbox film playback: external Supabase admin session unavailable, and no actual Dropbox video file link supplied.
- [x] Make highlights and gallery display copy configurable.
- [x] Simplify the folder filter styling.
- [x] Use faster Dropbox thumbnails while preserving original downloads.
- [x] Package multi-image downloads as one ZIP.
- [ ] Add gallery-specific share title, URL, and cover image metadata for WhatsApp (separate earlier request; not in this frontend-only Part 4 scope).
- [x] Expand the shop with Prints, Print Pack, Frames, Canvas, Deckled Prints, Metal Prints, Dibond Prints, Everyday Albums, Hardcover Books, and Lay Flat Albums.
- [x] Add product detail views with editable descriptions and preview images.
- [x] Add product flow: choose size, select photos, calculate quantity-based totals.
- [x] Keep album configurators marked coming soon.
- /admin -> Couple-Deck-Creator, Film Guide, Galerie
- [x] /admin als zentrale Übersicht: Film Guide, Galerie, Decks-Admin und Planner-Admin (externe Projekte, eigene Backends) verlinken.
- [x] Film Guide: Fortschritt des Test-Couples (Sheetal + Amal, 4/11) zurückgesetzt.
- [x] Film Guide: Admin legt pro Couple fest, ob EUR oder HKD zuerst angezeigt wird (78 Tests, Build OK).

## Gallery admin cleanup
- [x] Simplify gallery switching and separate editing sections for mobile and desktop.
- [x] Make existing photo visibility controls prominent without changing public gallery behaviour.
- [x] Run tests and verify the workspace with isolated gallery records; 121 tests pass, desktop/375px switching, retained edits, photo toggle save and new film-only form checked. Live authenticated saves remain unverified (external Supabase session unavailable).

## Gallery film presentation
- [x] Add highlight reel/clip choices and clear individual film headlines in existing film settings and creation.
- [x] Verify mixed film presentation in DE/EN and admin controls on desktop and phone with isolated sample galleries; 122 tests pass. Live authenticated saving and video playback remain unverified. Not published.

## Gallery CMS and film previews
- [x] Let a film frame become the gallery title and sharing image; uploaded covers work in admin cards, public headers and crawler previews, with film-thumbnail fallback for film-only galleries.
- [ ] Allow gallery-admin uploads under hugoundnanny/gallery-posters using the same protected admin role as gallery edits. Live iPhone logs confirm RLS denial; migration rejected by tool approval preference, so permission repair awaits allowed migrations. No gallery auto-published.
- [x] Verify draft-share guards and corrected direct/section copy actions on desktop and phone with isolated records; preview service supports section destinations. Thumbnail permission denial has a targeted regression test.
- [x] Ensure sharing previews choose the selected title image or an available gallery photo, including subfolders and paginated folders. Deployed gallery-share; all four live branded sharing links return image/jpeg. Fallback rules and cache-refresh links covered by tests; WhatsApp app caching remains unverified. Frontend link-refresh changes require publishing.
- [x] Repair Laurin + Meredith's moved cover; verify live WhatsApp images for all four active galleries. Fresh copied sharing URLs follow cover changes, unreachable covers cannot be saved, and public header/share metadata prioritize the chosen photo. Desktop/375px checks pass; 141 tests pass. Frontend changes need publishing; WhatsApp app caching itself unverified. Direct website/section links still need server-generated crawler metadata on the main host (not available here); use the dedicated WhatsApp sharing link for image previews.
- [x] Add optional muted Dropbox header teaser with selectable film/start/end and saved first-section choice; pause/resume and motion/access fallbacks included.
- [x] Add /video and /photos links to gallery sharing. Sample-media desktop/375px checks cover silent autoplay, segment looping, admin save payload, metadata preservation, link priority and reduced-motion fallback. Real authenticated saves and iPhone autoplay remain unverified; not published.
- [x] Add overview card action menus for WhatsApp/direct link copying and supported device sharing. Checked all four sample galleries at desktop and 375px without opening editors; native sharing handoff stubbed, 129 tests pass. Not published.
- [x] Gallery library with cards, search, quick switcher, switches, unsaved state and tap-to-pick photos.
- [x] Film preview images (frame from film, gallery photo or upload; title image as fallback). 127 tests pass; checked desktop and 375px with sample galleries and a real film frame. Live signed-in saving and upload permission unverified. Not published.
- [x] Copy the branded gallery.hugo-nanny.de link for every gallery, including film-only and section links. 159 tests pass; admin check confirms all copied links are branded. The branded host still needs a redirect to the preview service for the couple's photo to appear in WhatsApp. Frontend change needs publishing.

## Film Guide look films and offer fixes
- [x] Look page plays the three stored look films (own reel segment as fallback), new still, background preparation, no sound button; clips tab lists them first and converts Dropbox share links.
- [x] Offers can be accepted after a plan was sent; accepted only when recorded as an offer, one notification. Deployed film-guide-load and film-guide-save; checked live with invented couples, removed afterwards.
- [x] Smallest-phone plan page: amounts on one line, label spacing, fits at 320x568 in EN/DE. Not published. Real iPhone playback unverified.

## Film Guide visible look switching (not published)
- [x] Put the moving film above the kept picture and remove the kept picture after fade-in.
- [x] Sequential preloading on You/Look, chosen-film priority without a duplicate video download; save-data bypass retained.
- [x] Real Dropbox films: screenshots one second apart show the selected film moving for all three choices, back to first, and fast switching on desktop/390px phone with cold cache; no duplicate media-element downloads. 184 app tests, 37 server tests and type check pass. Nothing deployed, published, or changed in the database/security findings.
