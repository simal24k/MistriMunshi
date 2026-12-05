# Mistri Munshi (مستری منشی)

**Mistri Munshi** is a voice-first job record and receipt app for mistris, electricians, plumbers, and thekedars in Pakistan. Speak a job note in Roman Urdu or English and it turns into an editable job card, a receipt you can send on WhatsApp, and a list of who still owes what.

Built for the **GDG Live Pakistan DevFest 2026 Buildathon**.

* **Live app:** https://mistri-munshi.vercel.app/
* **Demo login:** Profile `Ustad Tariq` · PIN `1234` *(tap the saved profile chip on the login screen, or create a new account)*

---

## Why we built this

During a house renovation, one of us dealt with a stream of thekedars and laborers—many without proper receipts—and ended up writing receipts by hand so both sides could agree on what had been paid. Even then, payments got forgotten on both sides, and overdue amounts surfaced months later. A forgotten internet bill that only came to light because the provider emailed a reminder showed the exact same pattern.

**Mistri Munshi is a shared record plus a reminder.** It gives the technician a fast way to log work by voice on site, gives the customer a clear receipt on WhatsApp, and tracks pending balances (*udhaar*) before either side forgets.

---

## Try it in 60 seconds

1. Open https://mistri-munshi.vercel.app/ (works best in a mobile viewport or on your phone).
2. Tap **Ustad Tariq** on the login screen and enter PIN **`1234`** to load a pre-populated sample ledger (or tap **Sign up** to create a fresh account).
3. On the **Home** screen, tap **Voice Bill / آواز سے بل** and say or type:
   > *"Usman ka kaam kiya Bahadurabad mein, do breaker lagaye aur wiring check ki. Samaan teen hazar ka, mazdoori do hazar, teen hazar advance mil gaya."*
4. Review the parsed job card, save it, open the receipt in **Receipts** to hear the Urdu audio read-back, and check **Udhaar** to generate a WhatsApp reminder.

---

## How it works in 5 steps

1. **Record:** Speak a quick job summary in Roman Urdu or English (via browser audio capture / speech input) or type a quick note.
2. **Parse:** `/api/jobparse` sends the input to Gemini, extracting customer name, area, trade, itemized parts, labor, and advance paid into a structured JSON job card.
3. **Edit & verify:** Deterministic TypeScript code calculates totals and remaining balances, while missing prices are flagged with warning badges so the mistri can fix numbers before saving.
4. **Receipt:** Saving generates a ticket-style receipt with both the customer's and contractor's names, one-tap Urdu audio read-back for low-literacy accessibility, PNG download, and WhatsApp sharing.
5. **Remind:** Unpaid balances appear in the **Udhaar** tab with AI-drafted, polite Roman Urdu WhatsApp follow-ups.

---

## Architecture and technical decisions

Mistri Munshi uses a client-side `localStorage` store paired with stateless Next.js Route Handlers calling the Google Gemini API. There is no external database.

```text
┌───────────────────────────────────────────────────────────────────┐
│                     Client (Next.js App Router)                   │
│  ┌────────────────┐  ┌─────────────────┐  ┌────────────────────┐  │
│  │ Local Storage  │  │ Voice & Image   │  │ Ticket Receipt &   │  │
│  │ (Per-Profile   │  │ Input (Browser  │  │ Urdu Audio Player  │  │
│  │  Namespaces)   │  │  Mic + Upload)  │  │ (PNG + WhatsApp)   │  │
│  └───────┬────────┘  └────────┬────────┘  └──────────┬─────────┘  │
└──────────┼────────────────────┼──────────────────────┼────────────┘
           │                    │                      │
           ▼                    ▼                      ▼
┌───────────────────────────────────────────────────────────────────┐
│                   Next.js API Routes (/api/*)                     │
│  ┌──────────────────┐  ┌──────────────────┐  ┌─────────────────┐  │
│  │  /api/jobparse   │  │    /api/ask      │  │   /api/photo    │  │
│  │ JSON Extraction  │  │ Ledger Q&A Over  │  │ Parts & Safety  │  │
│  │ + Missing-Price  │  │ Current Khata    │  │ Checklist from  │  │
│  │   Flagging       │  │ Records          │  │ Site Photo      │  │
│  └──────────────────┘  └──────────────────┘  └─────────────────┘  │
│  ┌──────────────────┐  ┌──────────────────┐                       │
│  │   /api/remind    │  │   /api/speak     │  ◄── Gemini Flash &   │
│  │ Roman Urdu       │  │ Urdu TTS Audio   │      Preview TTS      │
│  │ Reminder Drafts  │  │ Synthesis        │                       │
│  └──────────────────┘  └──────────────────┘                       │
└───────────────────────────────────────────────────────────────────┘
```

### Key engineering choices

* **Deterministic money math:** Gemini extracts entities (names, items, quantities, advance), while all subtotals, remaining balances, and dashboard totals are calculated in TypeScript (`lib/totals.ts`) so the LLM never does arithmetic.
* **Missing-price flagging:** Parsed line items are checked against the contractor's active trade rate card. Items without a recognized price are flagged inline so the user fills them in before generating a receipt.
* **API retry handling (`lib/geminiRetry.ts`):** Server routes wrap Gemini calls with retry and backoff logic to handle transient network or rate-limit errors on mobile connections.
* **Local profile separation:** Each contractor profile (`mm_thekedars`) stores its jobs and rate cards under its own `localStorage` keys (`mm_jobs_${id}`, `mm_rates_${id}`). *Note: This separates ledgers on a shared device for demo convenience; PINs are stored locally in plain text and are not production authentication.*
* **Data privacy:** No ledger data or audio is persisted on our servers, though voice inputs, uploaded site photos, and ledger context sent to `/api/*` are transmitted to Google's Gemini API for processing.

---

## Features and endpoints

| Feature | Route / File | What it actually does |
| :--- | :--- | :--- |
| **Voice-to-bill parser** | `POST /api/jobparse` | Converts Roman Urdu / English voice or text notes into a structured `JobCard` and flags line items missing a unit price. |
| **Ask Munshi AI** | `POST /api/ask` | Answers natural-language questions (e.g., *"Kis ne paise dene hain?"*) using the contractor's active ledger records passed into the prompt context. |
| **Site photo checklist** | `POST /api/photo` | Generates a suggested parts list and basic safety checklist from an uploaded site photo. *(Helper checklist only—not a substitute for a qualified electrician or physical inspection.)* |
| **Udhaar reminder writer** | `POST /api/remind` | Drafts a polite Roman Urdu WhatsApp message tailored to the customer's name, job summary, and unpaid balance. |
| **Urdu audio read-back** | `POST /api/speak` | Uses Gemini TTS (with browser Web Speech API fallback) to read the receipt aloud in Urdu, naming both the customer and receiving contractor. |
| **Ticket receipt & export** | `components/InvoiceCard.tsx` | Renders a ticket-style receipt with decorative barcode styling, PNG download, and WhatsApp share actions. |

---

## Existing apps and what's different

* **Home-services marketplaces (Sukoon, FixDar, Supertasker):** These connect urban customers with vetted company technicians on fixed platform commissions. Independent neighborhood mistris and thekedars don't get their own portable ledger or customer relationships on those platforms.
* **Generic khata apps (Udhaar Book, EasyKhata):** Built for shopkeepers typing ledger entries manually. A technician on a ladder or under a sink rarely stops to type itemized parts and labor into forms.
* **Plain ChatGPT or Gemini:** Can parse a paragraph if prompted carefully, but won't enforce consistent PKR arithmetic, maintain a persistent rate card, generate a shareable ticket receipt, or track unpaid balances across jobs.

---

## Limitations and next steps

* **Language scope:** Tuned for Roman Urdu and English; regional languages (Punjabi, Pashto, Sindhi) and heavy background noise can cause transcription or parsing errors, which is why every parsed field remains editable.
* **Local-only storage:** All profiles, jobs, and rate cards live in browser `localStorage`. Clearing browser data wipes the ledger, and records do not sync across devices yet.
* **Demo PIN security:** The 4-digit PIN separates profiles on a shared device but is not encrypted or backed by real authentication.
* **TTS voice variance:** Urdu pronunciation in synthesized audio can vary between Gemini TTS and browser speech fallbacks.
* **Next steps:** Add Supabase/Firebase cloud sync with phone OTP login, PDF receipt archival, and automated scheduled WhatsApp reminders.

---

## Built with

* **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Framer Motion, Lucide React
* **AI Models (Google Gemini API):** `gemini-3.5-flash-lite` (parsing, ledger Q&A, photo checklist, reminder drafting) and `gemini-2.5-flash-preview-tts` (Urdu audio read-back)
* **Developer Tooling:** Built and iterated using **Google Antigravity IDE** for rapid UI refactoring and multi-file TypeScript verification

---

## Local setup

### Prerequisites
* Node.js `>= 20.x`
* A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/)

### 1. Clone and install
```bash
git clone [https://github.com/simal24k/MistriMunshi.git](https://github.com/simal24k/MistriMunshi.git)
cd MistriMunshi
npm install
```

### 2. Add environment variables
Create `.env.local` in the root folder:
```env
GEMINI_API_KEY=your_gemini_api_key_here
MODEL_PARSE=gemini-3.5-flash-lite
MODEL_REASON=gemini-3.5-flash-lite
MODEL_FAST=gemini-3.5-flash-lite
MODEL_TTS=gemini-2.5-flash-preview-tts
```

### 3. Start the dev server
```bash
npm run dev
```
Open `http://localhost:3000` and toggle mobile device view (`390x844`) in DevTools.

---

## Team & Division of Work

- **Simal Hassan** — Backend Logic, Core AI Agents & Guardrails
  - Architected the backend API routes and deterministic plain-code billing/arithmetic engine.
  - Built the core Gemini agents: the **Intake Agent** (Urdu/Roman Urdu voice parsing and rate-card matching), **Reminder Agent**, **Voice Read-Back**, **Ask Munshi** multi-turn ledger tool-calling agent, and **Site-Photo Agent**.
  - Implemented strict no-hallucination guardrails (rate-card price enforcement, missing-price prompts, and checklist-only photo analysis) and managed Vercel deployment.

- **Ahmed Raza** — UI/UX Design, Frontend-Backend Integration & Verification
  - Designed and built the mobile-first fintech interface, Rate Card view, Udhar pending-days tracker, WhatsApp receipt image generator, and visual ledger summary charts.
  - Integrated the frontend components with the backend agent endpoints, `localStorage` persistence layer, and Urdu TTS audio playback/caching.
  - Led end-to-end debugging, build/lint verification, Urdu/Roman Urdu voice testing, and demo presentation preparation.

