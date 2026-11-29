# Redesign preview audit

The source baseline is commit fcb0c15. This preview uses the supplied redesign as a starting point.

| Area | Change |
| --- | --- |
| Inventory | Ordered range queries avoid truncation at the default Supabase cap. The dashboard uses exact film and series counts. Film filters, sorting and URL pagination use the existing inventory records. |
| Storage | A common calculation derives capacity and available space from the existing 15 GB per-account model. It validates manual edits without rewriting stored records. |
| Series | Episode parsing handles ranged identifiers and unnumbered seasons. Multi-request writes can still partially succeed and report that condition. |
| Interface | Neutral light and dark palettes, persistent System mode, a collapsible desktop sidebar, mobile navigation, responsive views and contextual quick add. |
| Archive | Owner-authenticated server proxy with a fixed destination, origin check and no-store responses. Mutation requests check Worker state before starting or advancing a job. The Worker still owns coordination between requests and scheduled batches. |
| Reconciliation | Published snapshot comparison checks its size and generation. Normalised title and year distinguish separately released parts. Duplicates and uncertain matches appear for review. Existing inventory rows lack canonical IMDb or TMDB identifiers. |
| PWA | The service worker caches the offline screen and icons. Authenticated page navigations use the network. |
| Security | The existing SQL policies allow all authenticated users. An optional owner-only policy is supplied for a separate review and approval. |

## Preview configuration

Keep the existing Supabase URL, public Supabase key and server-side TMDB key. In the Vercel Preview environment, set the server-side variables below. Use the same names in the ignored local environment file to test the live integration.

- `ARCHIVE_ADMIN_TOKEN` is the existing Archive Worker administrator token.
- `OWNER_USER_ID` is the existing owner account's Supabase Auth user UUID.

Use the preview branch for deployment. The existing database, production branch and Cloudflare Worker require no setup changes for this preview.

## Verification

- Local production build completed with Next.js 16.4.6 and webpack. Turbopack failed to spawn its CSS worker in the Windows sandbox.
- Login layout and appearance passed browser checks at 1280 × 800, 390 × 844, 844 × 390 and 320 × 568. Dark mode persisted across reload and the login screen produced no captured browser errors during the checks.
- Local HTTP checks first confirmed a sign-in redirect for the dashboard, 401 responses on anonymous API requests, and public access to the service worker, offline page and manifest.
- Archive proxy tests use a simulated Worker. Live status and catalogue reconciliation require the two server-side Archive settings above. Real iPhone standalone mode and loss-of-network behaviour remain unverified.
- The clean install audited 371 packages with zero known vulnerabilities. Eight automated tests pass, including the simulated offline fallback. Lint reports six warnings about using direct TMDB image elements.
- The credential scan found no local environment values or common secret-token patterns in the candidate files.
- Live Archive verification succeeded after the saved token was corrected. The Worker returned HTTP 200 and the signed-in local panel showed 480 of 525 films processed and 745 of 750 writes used. Sync now was disabled during the active build. Live reconciliation awaits the first published catalogue.
