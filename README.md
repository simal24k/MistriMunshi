# Mistri Munshi (مستری منشی)

**Voice-first, bilingual (English & Roman Urdu) AI ledger and field operations assistant built for Pakistani skilled tradespeople.**

Built for the **GDG Live Pakistan DevFest 2026 Buildathon (Builders Track — Agents of Change)**.

---

## Problem Statement

Independent technicians across Pakistan—plumbers, electricians, AC mechanics, and local contractors (*thekedars*)—manage daily operations on loose paper slips or memory. Unstructured tracking of parts, labor, and partial advances leads to unrecovered credit (*udhaar*), pricing disputes, and zero visibility into cash flow. Conventional accounting software fails in this environment because it assumes desktop literacy, English fluency, and manual data entry.

**Mistri Munshi** replaces manual bookkeeping with a multimodal, voice-driven workflow tailored to how field technicians actually communicate and operate.

---

## System Architecture & AI Pipeline

Mistri Munshi decouples lightweight client-side state isolation from stateless, schema-enforced Next.js Route Handlers backed by Google Gemini models.

```text
┌──────────────────────────────────────────────────────────────────────┐
│                        Client (Next.js App Router)                   │
│  ┌────────────────┐  ┌─────────────────┐  ┌───────────────────────┐  │
│  │ Scoped Storage │  │ Multimodal I/O  │  │ Ticket Receipt & TTS  │  │
│  │ (PIN-Isolated  │  │ (Web Audio API, │  │ (HTML2Canvas Export,  │  │
│  │  localStorage) │  │  Image Capture) │  │  Urdu Audio Playback) │  │
│  └───────┬────────┘  └────────┬────────┘  └───────────┬───────────┘  │
└──────────┼────────────────────┼───────────────────────┼──────────────┘
           │                    │                       │
           ▼                    ▼                       ▼
┌──────────────────────────────────────────────────────────────────────┐
│                    Serverless AI Routes (/api/*)                     │
│  ┌──────────────────┐  ┌──────────────────┐  ┌────────────────────┐  │
│  │  /api/jobparse   │  │    /api/ask      │  │    /api/photo      │  │
│  │ Structured JSON  │  │ Multi-Turn Khata │  │ Multimodal Vision  │  │
│  │ Extraction +     │  │ Reasoning Agent  │  │ Parts & Safety     │  │
│  │ Rate Validation  │  │                  │  │ Inspection         │  │
│  └──────────────────┘  └──────────────────┘  └────────────────────┘  │
│  ┌──────────────────┐  ┌──────────────────┐                          │
│  │   /api/remind    │  │   /api/speak     │  ◄── Gemini Flash & TTS  │
│  │ Context-Aware    │  │ Urdu Neural TTS  │      + Exponential Retry │
│  │ Udhaar Drafting  │  │ Synthesis        │                          │
│  └──────────────────┘  └──────────────────┘                          │
└──────────────────────────────────────────────────────────────────────┘
```

### Core Engineering Decisions

* **Deterministic Financial Arithmetic:** LLMs parse natural language entities (customer name, area, line items, quantities, advance paid), while all totals, remaining balances, and collection metrics are computed deterministically in TypeScript (`lib/totals.ts`) to eliminate hallucinated arithmetic.
* **Rate-Card Grounding & Confidence Flagging:** Extracted line items are cross-checked against the contractor's active trade rate card. Missing unit prices or anomalous variances surface inline warning badges so the technician can audit and edit values before finalizing a receipt.
* **Resilient Inference Wrapper (`lib/geminiRetry.ts`):** All server-side Gemini calls implement transient error handling and retry backoff to maintain responsiveness under mobile network conditions.
* **Zero-Backend Multi-Tenant Isolation:** Contractor profiles (`mm_thekedars`) and ledger namespaces (`mm_jobs_${thekedarId}`, `mm_rates_${thekedarId}`) are isolated per PIN-authenticated account in `localStorage`, enabling instant offline-capable switching with zero cross-account leakage.

---

## Core Capabilities

| Module | Endpoint / Component | Description |
| :--- | :--- | :--- |
| **Voice-to-Bill Extraction** | `POST /api/jobparse` | Converts Urdu / Roman Urdu speech or text notes into structured `JobCard` objects with itemized parts, labor, advance, and balance calculations. |
| **Ask Munshi AI** | `POST /api/ask` | Conversational ledger assistant that queries live job records to answer natural-language questions on pending credit, area-wise dues, and weekly revenue. |
| **Site Photo Checklist** | `POST /api/photo` | Analyzes uploaded photos of electrical panels, plumbing setups, or AC units to generate required parts lists and on-site safety warnings. |
| **Udhaar Recovery Agent** | `POST /api/remind` | Generates culturally appropriate, polite Roman Urdu WhatsApp follow-up messages parameterized by customer name, service history, and pending amount. |
| **Urdu Audio Read-Back** | `POST /api/speak` | Synthesizes natural Urdu speech summarizing itemized receipts (including customer and receiving contractor names) for low-literacy accessibility. |
| **Ticket Receipts & Export** | `InvoiceCard.tsx` | Renders perforated digital receipts with barcode references, PNG download, and direct WhatsApp sharing. |

---

## Tech Stack

* **Framework:** Next.js 16 (App Router), React 19, TypeScript
* **Styling & Motion:** Tailwind CSS, Framer Motion, Lucide React, Sonner
* **AI & Speech:** Google GenAI SDK (`@google/genai`), Gemini Flash & Gemini Preview TTS models, Web Speech API fallback
* **Data Visualization & Export:** Recharts, client-side canvas receipt rendering

---

## Local Setup & Installation

### Prerequisites
* Node.js `>= 20.x`
* A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/)

### 1. Clone and Install Dependencies
```bash
git clone [https://github.com/simal24k/MistriMunshi.git](https://github.com/simal24k/MistriMunshi.git)
cd MistriMunshi
npm install
```

### 2. Configure Environment Variables
Create a `.env.local` file in the project root:
```env
GEMINI_API_KEY=your_gemini_api_key_here
MODEL_PARSE=gemini-3.5-flash-lite
MODEL_REASON=gemini-3.5-flash-lite
MODEL_FAST=gemini-3.5-flash-lite
MODEL_TTS=gemini-2.5-flash-preview-tts
```

### 3. Run the Development Server
```bash
npm run dev
```
Open `http://localhost:3000` (recommended: toggle mobile device emulation at `390x844` in browser DevTools).

---

## Project Structure

```text
├── app/
│   ├── api/
│   │   ├── ask/route.ts        # Conversational khata Q&A endpoint
│   │   ├── jobparse/route.ts   # Voice/text to structured bill parser
│   │   ├── photo/route.ts      # Multimodal site inspection & checklist
│   │   ├── remind/route.ts     # Roman Urdu WhatsApp reminder generator
│   │   └── speak/route.ts      # Urdu TTS audio synthesis
│   ├── layout.tsx              # Root layout, fonts, and toast provider
│   └── page.tsx                # 5-tab workspace & hero dashboard
├── components/
│   ├── AskMunshiSheet.tsx      # Full-screen conversational AI drawer
│   ├── AudioPlayer.tsx         # Urdu receipt audio playback controller
│   ├── InvoiceCard.tsx         # Perforated ticket-style digital receipt
│   ├── JobCardEditor.tsx       # Inline bill & discrepancy editor
│   ├── LoginGate.tsx           # Bilingual PIN-based contractor auth
│   ├── PhotoChecklist.tsx      # Image upload & safety checklist UI
│   ├── ProfileView.tsx         # Contractor profile & metrics management
│   ├── RateCardEditor.tsx      # Editable trade pricing reference
│   ├── RecordButton.tsx        # Voice capture & live transcription trigger
│   ├── ShareBar.tsx            # PNG export & WhatsApp dispatch bar
│   └── UdharList.tsx           # Pending credit tracker & reminder actions
└── lib/
    ├── geminiRetry.ts          # Retry/backoff wrapper for Gemini API calls
    ├── seed.ts                 # Demo contractor profile & sample ledger
    ├── store.ts                # Scoped multi-thekedar localStorage state
    ├── totals.ts               # Deterministic billing & balance math
    └── types.ts                # Core TypeScript domain interfaces
```

---

## Security & Data Privacy Notes

* API keys are strictly isolated to server-side Next.js Route Handlers (`app/api/*`) and never exposed to the client bundle.
* All ledger entries, rate cards, and contractor PINs reside locally on the user's device, ensuring zero external PII persistence.

---

## License

MIT
