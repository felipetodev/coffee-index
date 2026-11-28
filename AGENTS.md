# AGENTS.md

## Project Context

The Coffee Index is a directory of coffee shops in Chile.
Next.js + Clerk + Supabase backend with cafe workspaces, owner claims, submissions, admin review, verified cafe badges and more.

Use the existing UI conventions: App Router, shadcn-style components in `components/ui`, Tailwind v4, lucide icons, and compact operational UI rather than marketing-heavy pages.

## Current Architecture

- Clerk is used for auth, sessions, organizations, invitations, and workspace roles.
- Supabase is used for Postgres, Storage, RLS, submissions, claims, events, audit logs, and admin data.
- Clerk webhooks sync users, organizations, and memberships into Supabase.

## Data Model Summary

Supabase tables include:

- `profiles`
- `platform_admins`
- `workspaces`
- `workspace_memberships`
- `cafes`
- `cafe_locations`
- `cafe_hours`
- `cafe_media`
- `features`
- `cafe_features`
- `tags`
- `cafe_tags`
- `cafe_social_links`
- `cafe_submissions`
- `claim_requests`
- `events`
- `event_media`
- `event_tags`
- `event_comments`
- `event_notifications`
- `cafe_reviews`
- `cafe_review_media`
- `cafe_favorites`
- `cafe_achievements`
- `cafe_profile_visits`
- `audit_logs`

Public reads should only expose published cafes/events and approved media. Workspace/admin mutations should stay server-side and use auth-derived identity, not client-supplied ownership.

## Cafe Achievements

Cafe achievements are public, immutable milestones shown on `/cafeterias/[slug]` inside the "Datos prácticos" card.

- Achievement definitions live in `lib/data/achievements.ts`; do not duplicate thresholds or labels across actions/components.
- Awards are stored in `cafe_achievements` by `cafe_id + achievement_key`. They must not be deleted, degraded, or edited from user/admin UI; they may only be created or upgraded in level.
- Achievements only become eligible and publicly visible after the cafe workspace is owner-verified (`workspaces.verification_status = 'verified'` with `verified_at`). Countable milestones may use the cafe's full history, but `awarded_at` must be on or after `verified_at`.
- Repeatable achievements use one visible badge with `x2`/`x3`, not duplicated badge rows. Current leveled achievements are `community_favorite` and `local_discovery`.
- Public reads of achievements must only show achievements for published cafes. Writes/evaluation must stay server-side with service role and Clerk-derived context where relevant.
- `cafe_profile_visits` stores deduplicated profile visits by `cafe_id + visitor_key`. It is intentionally not publicly readable/writable; only server-side code should insert into it.
- Guest visitors use the persistent signed `coffee_index_visitor_id` cookie. The cookie is set in `proxy.ts` for cafe profile routes and should not be rotated unless the user clears site data or the signature is missing/invalid. Anonymous profile visits must validate the server-issued signature before inserting into `cafe_profile_visits`.
- Do not use raw IP addresses or browser fingerprinting for achievements/visit tracking.
- Use `public/achievements-sprite.png` for achievement icons. It is an exact 4x2 grid; render badges as 64x64 circular crops and keep the sprite math in `components/cafe-achievements.tsx`.
- After adding or changing achievement DB tables, keep sequential migration numbering and apply with `npx supabase db push --linked` only after confirming the dry run targets the intended linked project.

## Maps and Geocoding

- Maps render with Leaflet in `components/cafe-map.tsx` (client-only, loaded via dynamic `import("leaflet")`). Tiles come from `NEXT_PUBLIC_MAP_TILE_URL` (defaults to OpenStreetMap; keep the OSM attribution).
- Never geocode in the browser or on page render. Addresses are geocoded server-side once on write (`lib/geocoding.ts`, Nominatim, max 1 req/s) and stored in `cafe_locations.lat/lng` and `events.lat/lng`. Unchanged addresses reuse stored coordinates.
- Geocoding failures must not block saves; the map falls back to an address card when coordinates are missing.
- Backfill missing coordinates with `node --env-file=.env.local scripts/backfill-coordinates.mjs` (dry run) and `--write`.
- "Abrir en Google Maps" links are plain URLs (`googleMapsUrl`) and need no API key.

## Roles and Permissions

Production currently uses Clerk's built-in organization roles because custom
roles/permissions are not available on the current production plan.

Supported Clerk organization roles:

- `org:admin` maps to cafe admin.
- `org:member` maps to cafe collaborator.

Workspace capabilities are still named after the previous custom permissions so
the app can migrate back to custom roles later with minimal churn:

- `org:cafe_profile:edit`
- `org:cafe_media:manage`
- `org:cafe_hours:edit`
- `org:cafe_events:create`
- `org:cafe_events:edit`
- `org:cafe_events:approve`
- `org:cafe_events:delete`
- `org:cafe_comments:reply_as_local`
- `org:cafe_comments:moderate`
- `org:cafe_members:manage`
- `org:cafe_workspace:view`

`org:admin` has all cafe capabilities plus Clerk system membership management.

`org:member` is an operational cafe collaborator. It maps to `org:cafe_workspace:view`, `org:cafe_media:manage`, `org:cafe_events:create`, `org:cafe_events:edit`, and `org:cafe_comments:reply_as_local`. It must not have publish/delete/moderation/profile/team permissions unless the product policy deliberately changes.

Workspace authorization is centralized in `lib/auth/workspace-policy.ts`. It should first preserve compatibility with `auth().has({ permission })` for environments that still have custom permissions, then fall back to the centralized built-in role capability map. Keep create/edit/reply capabilities separate from publish/delete/moderation capabilities so a collaborator does not accidentally become a full event manager.

Clerk `org:sys_*` permissions are not available in server-side session claims for `auth().has({ permission })`; do not use them for app authorization. Use the centralized workspace capability policy for app authorization and call Clerk Backend API as system when needed.

Event publication policy:

- A cafe user with `org:cafe_events:approve` publishes immediately when creating an event. `org:admin` has this capability.
- A cafe user with `org:cafe_events:create` but without `org:cafe_events:approve` creates events as `pending_review`. `org:member` follows this path.
- Pending events can be approved by cafe admins from `/dashboard/[workspaceSlug]/eventos` or by platform admins from `/admin/eventos`.
- Public feed/detail reads only expose `published` events, so every `pending_review` event must have an explicit approval path.

Submission and claim approval flows assign the requester as `org:admin` in Clerk and in `workspace_memberships`.

`createOrganization({ createdBy })` may auto-create the creator membership in Clerk before `upsertCafeOrganizationMembership()` runs. Keep the helper as create-then-update behavior: create when the user is not a member, update when Clerk already created the membership.

Platform admins are separate from cafe organization roles and are checked through the `platform_admins` table. Platform admins can access all dashboard workspaces regardless of Clerk org membership or active org slug, and `/dashboard` should list all workspaces for them.

Deleting a workspace from `/admin/submissions` deletes the Clerk organization, deletes the Supabase workspace, cascades `workspace_memberships`, and clears the submission's `workspace_id`/`cafe_id`. The user account remains, but no longer has `org:admin` for the deleted organization.

## Security Rules

- Never expose `SUPABASE_SERVICE_ROLE_KEY` to client components.
- Do not trust `workspace_id`, `clerk_org_id`, or role values sent from the client.
- In Server Actions, derive the current user/org from Clerk.
- For org-scoped dashboard routes, validate the active Clerk org slug against the URL slug when applicable.
- Webhook routes must stay public in `proxy.ts` but must verify signatures with `verifyWebhook(req)`.
- Clerk webhooks are eventually consistent; do not rely on them for synchronous onboarding completion.
- RLS is enabled in the migration. Any new table in an exposed schema must also get RLS and explicit policies.
- Treat Supabase security as two layers: `GRANT` controls whether a role can attempt an operation, and RLS controls which rows are visible/mutable. Keep both minimal.
- Keep `anon` and `authenticated` table grants aligned with `supabase/migrations/0012_security_hardening.sql`; do not grant broad `update`, `delete`, or `truncate` privileges just to fix an access issue.
- `public.current_clerk_user_id()` must keep a fixed empty `search_path` to satisfy Supabase security advisors.

## Supabase Request Security Model

Use the right Supabase client for the request shape:

- Public catalog/feed/detail reads should use `createPublicSupabaseClient()` only when the matching RLS policy intentionally allows `anon` access. Examples: published cafes, published events, approved media, visible event comments, approved reviews.
- Authenticated user-owned reads/writes should use server-side Clerk identity. Until Clerk Third-Party Auth is fully configured in both Clerk and Supabase, prefer `createSupabaseAdminClient()` plus explicit `clerk_user_id`/`workspace_id` filters in server-only code.
- `createAuthenticatedSupabaseClient()` is only safe after Clerk Third-Party Auth is configured. It returns `null` when no Clerk token exists and should not silently fall back to anon behavior.
- Duplicate checks for submissions must use `createSupabaseAdminClient()` in `lib/data/duplicate-cafes.ts` because they must see active submissions across users without exposing `cafe_submissions` publicly.
- Profile lookups for review/comment authors currently use admin server-side reads because `profiles` only allows users to read their own profile. Do not make `profiles` public unless replacing it with a deliberately minimal public profile view/table.
- Admin/workspace reads and all moderation, approval, deletion, audit, claim, and workspace mutation flows must stay server-side with service role plus Clerk-derived authorization checks.
- Never use service role in Client Components, route payloads, browser code, or public env vars. `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is safe for public reads only because RLS and minimal grants remain the authority.
- Telegram alerts are server-side only. The `/api/notifications/telegram` endpoint must be protected by `TELEGRAM_ALERT_SECRET`, and alert payloads must avoid service-role keys, auth tokens, cookies, emails, phone numbers, or raw request bodies.

TODO security/performance follow-ups:

- Replace admin-side public author profile lookups with a deliberately minimal public profile view/table, or denormalized author display fields on reviews/comments.
- Add a catalog index for published cafe sorting, such as `cafes(name) where status = 'published'` or `(status, name)`, if the public catalog grows.

## Workflow Notes

- All of pnpm format, pnpm check, and pnpm build must pass before considering tasks completed.
- When adding client UI, avoid importing server-only helpers.
- **Supabase migrations must use sequential numbering.** The CLI default (`supabase migration new`) generates a timestamped filename (e.g. `20260529030220_name.sql`). Before committing, rename it to the next sequential number (e.g. `0011_name.sql`) to match the existing convention in `supabase/migrations/`.
