# Channel Manager — Agent Rules

These rules govern all AI-assisted work on this repository.
Every agent session must read and follow them before making changes.

---

## 1. Monorepo structure

| Path | Purpose |
|---|---|
| `packages/shared` | Single source of truth for all Zod schemas, TypeScript types, enums, and constants. |
| `apps/api` | Express REST API. |
| `apps/worker` | Standalone BullMQ worker process. |
| `apps/web` | Next.js 14 App Router frontend. |

**Never** duplicate types, enums, or schemas between packages.
Always import from `@channel-manager/shared`.

---

## 2. Coding conventions

- **TypeScript strict mode** everywhere — no `any` without an explanatory comment.
- **Zod** for all validation at API boundaries (request body, query params, env vars).
  Use the `validate()` middleware in `apps/api/src/middleware/validate.ts`.
- **Error handling**: throw `AppError` for expected business errors; let the central
  `errorHandler` in `apps/api/src/middleware/errorHandler.ts` format all responses.
- **API responses** must use the `ApiResponse<T>` envelope: `{ success, data?, error? }`.
- **Controllers stay thin** — they call a service, then `res.json()`. No business logic
  or DB calls in controllers.
- **Services own business logic** — no `req`/`res` objects inside services.
- **Queue names** must come from `QUEUE_NAMES` in `packages/shared/src/constants.ts`.
  Never hardcode queue name strings.

---

## 3. Security rules

- Secrets live in `.env` only — never hardcoded, never logged.
- All routes except `/health`, `/api/auth/register`, `/api/auth/login`,
  and `/api/auth/refresh` require the `requireAuth` middleware.
- Use `AppError(403, ...)` when a user attempts to access another user's resource
  (always filter DB queries by `userId`).
- Sanitise all MongoDB queries via `express-mongo-sanitize` (already applied globally).
- Rate-limit auth routes with `authLimiter`; all other API routes with `apiLimiter`.
- Platform OAuth tokens stored in `PlatformAccount.encryptedTokens` — encrypted at rest
  using `TOKEN_ENCRYPTION_KEY`. Never store raw tokens in the DB.

---

## 4. Database rules

- Every Mongoose model must include `userId` (or `ownerId`) indexed with `{ index: true }`.
- Always add `timestamps: true` to every schema.
- Soft-delete archived records where appropriate — never hard-delete channels.
- Indexes required: `userId` on every collection; `dueAt` + `status` on Task;
  `scheduledAt` + `stage` on ContentItem; `channelId` on AnalyticsSnapshot.

---

## 5. Worker / queue rules

- Job processors must be **idempotent** — safe to retry on failure.
- All workers use the shared `redisConnection` with `maxRetriesPerRequest: null`.
- Default job options: `attempts: 3`, `backoff: { type: 'exponential', delay: 5000 }`.
- Repeatable jobs (digest, inactivity, recurring tasks) are registered in
  `apps/worker/src/schedulers/index.ts` — not scattered across the codebase.
- Workers must handle `SIGTERM` / `SIGINT` by calling `worker.close()` before exit.

---

## 6. Frontend rules

- State management: **Redux Toolkit** for global state; **RTK Query** for all server data.
  No local component state for server data (`useState` + `fetch` is forbidden for API calls).
- Base query lives in `apps/web/src/store/baseQuery.ts` — it handles 401 → token refresh
  automatically. Do not add custom fetch logic elsewhere.
- Access tokens are stored **in memory** (Redux state) only — never in `localStorage`.
- Use `useAppDispatch` and `useAppSelector` from `apps/web/src/store/hooks.ts`.
- All forms use **react-hook-form** + `@hookform/resolvers/zod` with the shared Zod schemas.
- UI components come from **shadcn/ui** — do not add other component libraries.
- Drag-and-drop uses **@dnd-kit** — do not use react-beautiful-dnd or similar.
- Charts use **Recharts** — do not add other chart libraries.

---

## 7. Phase discipline

Work is organised into phases. Only implement what belongs to the current phase.
Stubs for future phases exist as `throw new Error('Not implemented — Phase N')`.

| Phase | Scope |
|---|---|
| **0** | Scaffold (this file, all configs, all stubs) ✅ |
| **1** | Auth, Users, Channels, Tasks (CRUD + Kanban) ✅ |
| **2** | Content pipeline, Calendar, Notifications, Worker delivery ✅ |
| **3** | Analytics sync, Platform OAuth, Charts ✅ |
| **4** | Polish, testing, PWA, CI/CD |

Do not implement Phase N+1 work unless the current phase is explicitly marked done.

---

## 8. File naming

- Mongoose models: `ModelName.model.ts` in `apps/api/src/models/`
- Route files: `feature.routes.ts`
- Controllers: `feature.controller.ts`
- Services: `feature.service.ts`
- React components: `PascalCase.tsx`
- Hooks: `useHookName.ts`
- Utility functions: `camelCase.ts`

---

## 9. Testing

- Unit tests live alongside source files: `feature.service.test.ts`.
- Use **Vitest** for all tests (api, worker, web).
- Mock Mongoose models and Redis in unit tests — no live DB in unit tests.
- Integration tests (Phase 4) use a dedicated test MongoDB database.
