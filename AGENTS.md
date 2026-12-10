# Agent rules

NEVER build outbox, texting/email notification machinery, cron routes, worker services, or setInterval/setTimeout loops (e.g. in `instrumentation.ts`) into this app. Time-based state is computed on read, advanced idempotently on the request that touches it, or advanced by a staff button (the monthly forecast snapshot is the staff "Take snapshot" button). External events go only through Openfront Commerce webhooks. Reports are Export buttons; invites are copyable links. Password-reset mail is the only request-time email kept.

## Where things live

- **Records**: `features/keystone/models/*.ts`, one file per list, registered in `models/index.ts`. Most use `domainList(fields, permission, scope, immutable, readAlso)` from `models/domainFields.ts`: `permission` is the role checkbox that may read and write, `scope` is the path to the athlete (staff who cannot view all clients only see athletes they lead or support), `readAlso` lists other checkboxes that may read. Money is integer cents with a currency code; rates are basis points.
- **Role checkboxes**: `features/keystone/access.ts` (`permissionNames`) and `models/Role.ts`. The roles created at setup are in `mutations/ensureOnboardingRecord.ts`.
- **Workflows** (everything that changes a state or money): `features/keystone/mutations/*.ts`, merged in `mutations/index.ts`. Each one runs through `command(context, permission, athleteId, name, args, fn)` in `lib/agencyCommand.ts`, which checks the permission (a list means any one of them) and the athlete, takes the per-athlete lock, makes the call idempotent and gives `fn` the transaction. Change a status only with `transition(...)`; allowed moves are in `lib/stateMachines.ts`. Record what happened with `audit(...)`.
- **Rules with no database in them** (commission math, schedules, close-out, aging, forecast): `features/keystone/lib/*.ts`, each with a `*.test.ts` beside it.
- **Staff screens**: `features/platform/<area>/screens/*.tsx` (server components that read with `platformQuery`) and `<area>/components/*.tsx` (forms). Routes are thin files in `app/dashboard/(admin)/platform/<area>/`. Navigation is `features/platform/lib/navigation.ts`; which lists a page needs is `features/dashboard/lib/sidebarAccess.ts`.
- **Public site and client payment**: `features/storefront/`, served by `mutations/portal.ts` only. Raw lists are never exposed to visitors.
- **Payments and file storage**: adapters in `features/integrations/` (`payment/`, `storage/s3.ts`).

## Adding a workflow, the way the existing ones are built

1. Put the rule in `features/keystone/lib/<name>.ts` as a plain function and test it in `<name>.test.ts`.
2. Add the mutation in `features/keystone/mutations/<file>.ts` using `command(...)`, with its line in that file's type definitions. A new file is added to `mutations/index.ts` (type definitions and resolvers).
3. Add the operation string to `OPERATIONS` in `features/platform/actions/agency.ts`.
4. Call it from a screen with `<CommandButton operation="..." args={...} />` for one click, or `useCommand('...')` inside a small form (see `features/platform/components/CloseRecord.tsx`). Show a button only to roles that can use it.
5. A new field or list needs `npm run migrate:gen` (writes the migration and regenerates `schema.graphql`, `schema.prisma` and the view order). `npm run dev` and `npm run build` apply migrations.

## Run and check

- `npm install`, then `npm run dev`. Needs `DATABASE_URL`, `SESSION_SECRET`, the Stripe keys, and for document upload `S3_ENDPOINT`, `S3_BUCKET_NAME`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` (and `S3_INTERNAL_ENDPOINT` when the server reaches storage by a different address than browsers do).
- All tests: `node --import tsx --test features/keystone/lib/*.test.ts`. Types: `npx tsc --noEmit`.
