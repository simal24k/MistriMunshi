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