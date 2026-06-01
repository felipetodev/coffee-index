# AGENTS.md

## Project Context

The Coffee Index is a directory of coffee shops in Chile.
Next.js + Clerk + Supabase backend with cafe workspaces, owner claims, submissions, admin review, verified cafe badges and more.

Use the existing UI conventions: App Router, shadcn-style components in `components/ui`, Tailwind v4, lucide icons, and compact operational UI rather than marketing-heavy pages.

## Current Architecture

- Clerk is used for auth, sessions, organizations, invitations, and workspace roles.
- Supabase is used for Postgres, Storage, RLS, submissions, claims, events, audit logs, and admin data.
- Clerk webhooks sync users, organizations, and memberships into Supabase.

## Important Files

- `app/page.tsx`: public catalog, now backed by `getPublishedCafes()`.
- `app/cafeterias/[slug]/page.tsx`: public cafe detail, verified badge, claim CTA.
- `components/cafe-catalog.tsx`: catalog UI, add-local CTA, auth controls, verified badges.
- `components/auth-provider.tsx`: wraps Clerk only when public Clerk env exists.
- `components/auth-controls.tsx`: sign-in/user/org UI.
- `proxy.ts`: Clerk route protection and public webhook exemption.
- `lib/data/cafes.ts`: public cafe data access from Supabase.
- `lib/data/admin.ts`: admin/workspace data reads.
- `lib/data/duplicate-cafes.ts`: duplicate checks for cafe submissions.
- `lib/data/events.ts`: event data access with public and authenticated patterns.
- `lib/data/reviews.ts`: review and favorite data access with public and authenticated patterns.
- `lib/clerk/organizations.ts`: Clerk organization creation/deletion and membership role upserts.
- `lib/supabase/server.ts`: public, token, authenticated, and admin Supabase clients.
- `lib/supabase/errors.ts`: Supabase error logging with TODO for observability platform.
- `lib/auth/platform-admin.ts`: platform admin checks.
- `app/api/webhooks/clerk/route.ts`: verified Clerk webhook handler.
- `app/api/notifications/telegram/route.ts`: internal Telegram alert endpoint for server-side error notifications.
- `app/anade-tu-local/page.tsx`: authenticated submission form.
- `app/anade-tu-local/actions.ts`: creates `cafe_submissions`.
- `app/claim/[workspaceId]/page.tsx`: claim request form.
- `app/admin/actions.ts`: approve/reject submissions and claims.
- `app/admin/*`: initial platform admin screens.
- `app/dashboard/*`: initial workspace shell.
- `supabase/migrations/0001_workspaces_cafes.sql`: schema, enums, indexes, RLS, storage buckets.
- `supabase/migrations/0011_workspace_events_feed.sql`: event feed, media, tags, comments, notifications, and related RLS.
- `supabase/migrations/0012_security_hardening.sql`: minimal anon/authenticated grants and fixed `current_clerk_user_id()` search path.
- `.env.example`: required environment variables.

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
- `audit_logs`

Public reads should only expose published cafes/events and approved media. Workspace/admin mutations should stay server-side and use auth-derived identity, not client-supplied ownership.

## Roles and Permissions

Provisioned Clerk organization roles:

- `org:cafe_admin`
- `org:cafe_collaborator`

Provisioned custom permissions:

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

`org:cafe_admin` has all custom cafe permissions plus Clerk system membership read/manage permissions.

`org:cafe_collaborator` is an operational cafe role. In Clerk it should have `org:cafe_workspace:view`, `org:cafe_media:manage`, `org:cafe_events:create`, `org:cafe_events:edit`, and `org:cafe_comments:reply_as_local`. It must not have publish/delete/moderation/profile/team permissions unless the product policy deliberately changes.

Workspace authorization is centralized in `lib/auth/workspace-policy.ts` and must check Clerk permissions with `auth().has({ permission })`, not role names. Keep create/edit/reply permissions separate from publish/delete/moderation permissions so a collaborator does not accidentally become a full event manager.

Clerk `org:sys_*` permissions are not available in server-side session claims for `auth().has({ permission })`; do not use them for app authorization. Use custom cafe permissions for app policy and call Clerk Backend API as system when needed.

Event publication policy:

- A cafe user with `org:cafe_events:approve` publishes immediately when creating an event. `org:cafe_admin` has this permission.
- A cafe user with `org:cafe_events:create` but without `org:cafe_events:approve` creates events as `pending_review`. `org:cafe_collaborator` follows this path.
- Pending events can be approved by cafe admins from `/dashboard/[workspaceSlug]/eventos` or by platform admins from `/admin/eventos`.
- Public feed/detail reads only expose `published` events, so every `pending_review` event must have an explicit approval path.

Submission and claim approval flows assign the requester as `org:cafe_admin` in Clerk and in `workspace_memberships`. Do not fall back to `org:admin` for cafe owners; `org:admin` is still Clerk's default elevated organization role, but cafe workspaces should use `org:cafe_admin`.

`createOrganization({ createdBy })` may auto-create the creator membership in Clerk before `upsertCafeOrganizationMembership()` runs. Keep the helper as create-then-update behavior: create when the user is not a member, update when Clerk already created the membership.

Platform admins are separate from cafe organization roles and are checked through the `platform_admins` table. Platform admins can access all dashboard workspaces regardless of Clerk org membership or active org slug, and `/dashboard` should list all workspaces for them.

Deleting a workspace from `/admin/submissions` deletes the Clerk organization, deletes the Supabase workspace, cascades `workspace_memberships`, and clears the submission's `workspace_id`/`cafe_id`. The user account remains, but no longer has `org:cafe_admin` for the deleted organization.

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

## Verification Commands

Run these before handing off changes:

```bash
pnpm typecheck
pnpm lint
pnpm build
```

Notes:

- `pnpm build` may need network access because `next/font/google` fetches Geist fonts.
- Dev server:

```bash
pnpm dev
```

## Workflow Notes

- Use `apply_patch` for manual edits.
- Prefer `rg` for searches.
- Keep `CafeViewModel` stable so UI components do not depend on raw Supabase rows.
- When adding Supabase tables, add indexes for common filters/joins and partial indexes for status-heavy queries.
- When adding client UI, avoid importing server-only helpers.
- Public pages require Supabase env vars to display cafe data; there is no static fallback.
- Generated code must conform to this repo’s ESLint and Prettier setup. After edits, run `pnpm format` and verify with `pnpm check`.
- **Supabase migrations must use sequential numbering.** The CLI default (`supabase migration new`) generates a timestamped filename (e.g. `20260529030220_name.sql`). Before committing, rename it to the next sequential number (e.g. `0011_name.sql`) to match the existing convention in `supabase/migrations/`.
