# Mistri Munshi rules
Product: voice-first job card + invoice + udhar tracker for Karachi technicians (electrician, plumber, AC).
Stack: Next.js App Router, TypeScript, Tailwind.
1. Money is computed only in lib/totals.ts. Gemini never calculates or invents prices.
2. Prices come only from the technician's rate card or from what he said. Unknown -> unit_price null -> UI asks.
3. Parsed job cards are shown editable and confirmed before saving.
4. All Gemini calls are server-side in app/api/*. Never expose GEMINI_API_KEY. Never commit .env*.
5. Models come from env vars. Never hardcode model names.
6. lib/types.ts and /fixtures are the contract. Don't change them without telling the other agent.
7. Invoices render as HTML and are shared as PNG or print-to-PDF. Do not use jsPDF for Urdu.
8. Photo checklist: never give live-wire or gas instructions; always include a safety caution.
9. Touch only your assigned files. One branch and one worktree per agent. Small commits.
10. UI: mobile-first, Urdu-first (RTL), big tap targets (>=48px), high contrast.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
