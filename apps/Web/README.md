# Channel Manager — Web

Next.js 16 App Router frontend for the Channel Manager monorepo.

## Dev

```bash
# From repo root
pnpm --filter web dev

# Or from this directory
pnpm dev
```

Runs at [http://localhost:3000](http://localhost:3000).

## Stack

- **Next.js 16** (App Router, Turbopack)
- **React 19**
- **Tailwind CSS 4** (CSS-first config)
- **Redux Toolkit + RTK Query** (global state + server data)
- **shadcn/ui** (Radix UI primitives)
- **react-hook-form + Zod** (forms + validation from `@channel-manager/shared`)
- **@dnd-kit** (drag and drop)
- **Recharts** (charts — Phase 3)
- **Sonner** (toast notifications)
