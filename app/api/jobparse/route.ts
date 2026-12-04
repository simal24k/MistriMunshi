import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { getGeminiErrorStatus, withGeminiRetry } from "@/lib/geminiRetry";
import { applyRateCard } from "@/lib/rateCard";
import type { JobCard, RateItem } from "@/lib/types";

export const maxDuration = 60;

const JOB_CARD_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    customer_name: {
      type: Type.STRING,
      nullable: true,
      description: "Customer name if mentioned, otherwise null.",
    },
    customer_phone: {
      type: Type.STRING,
      nullable: true,
      description: "Customer phone number if mentioned, otherwise null.",
    },
    area: {
      type: Type.STRING,
      nullable: true,
      description: "Karachi locality or area if mentioned, otherwise null.",
    },
    trade: {
      type: Type.STRING,
      enum: ["electrician", "plumber", "ac", "other"],
      description: "Technician trade category.",
    },
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          desc: {
            type: Type.STRING,
            description: "Clear description of the work item or part.",
          },
          qty: {
            type: Type.NUMBER,
            description: "Quantity of the item or service.",
          },
          unit_price: {
            type: Type.NUMBER,
            nullable: true,
            description:
              "Unit price in PKR ONLY if explicitly stated in the technician's note; otherwise null.",
          },
          kind: {
            type: Type.STRING,
            enum: ["labor", "part"],
            description: "Whether the line item is labor ('mazdoori') or a part/material.",
          },
          rate_card_id: {
            type: Type.STRING,
            nullable: true,
            description:
              "Matching id from the provided rateCard if clearly matched, otherwise null.",
          },
        },
        required: ["desc", "qty", "unit_price", "kind", "rate_card_id"],
      },
    },
    advance_paid: {
      type: Type.NUMBER,
      description: "Advance payment received in PKR (0 if none mentioned).",
    },
    notes: {
      type: Type.STRING,
      nullable: true,
      description: "Any extra context or notes from the technician, otherwise null.",
    },
    confidence: {
      type: Type.STRING,
      enum: ["high", "low"],
      description: "Overall parsing confidence ('high' or 'low').",
    },
    unclear: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "List of ambiguities, unclear audio/details, or items with missing prices.",
    },
  },
  required: ["trade", "items", "advance_paid", "confidence", "unclear"],
};

const SYSTEM_INSTRUCTION = `You are a structured job-card parser for Karachi home-service technicians (electrician, plumber, AC technician).
Parse the technician's voice note or text note in Urdu, Roman Urdu, or mixed English into the required JSON schema.

Rules:
1. Convert Urdu numbers and fractions accurately:
   - sau = 100, hazaar = 1000, lakh = 100000
   - dhai = 2.5, dedh = 1.5, sawa = 1.25, saadhe teen = 3.5, pauney do = 1.75 (and similar saadhe/pauney/sawa forms)
2. Recognize Karachi localities accurately (e.g., Gulshan-e-Iqbal, DHA, PECHS, North Nazimabad, Clifton, Gulistan-e-Johar, FB Area, Saddar, etc.).
3. "mazdoori" means labor charge (kind: "labor"). Parts/components/materials have kind: "part".
4. NEVER invent items and NEVER invent, guess, or calculate prices. Populate unit_price ONLY if the technician explicitly stated a price for that item in the input; otherwise set unit_price to null.
5. Match rate_card_id from the provided rateCard JSON ONLY when the item clearly corresponds to an entry in the rateCard; otherwise set rate_card_id to null. Do not copy rate card prices into unit_price unless explicitly spoken/written.
6. Set advance_paid to the explicit advance amount mentioned (in PKR), or 0 if not mentioned.
7. List any ambiguities, missing prices, or hard-to-hear details in unclear[], and set confidence to "low" if key parts of the note are noisy, ambiguous, or missing critical info, otherwise "high".`;

type JobParseRequest = {
  audio?: string;
  mime?: string;
  text?: string;
  rateCard?: RateItem[];
};

function sanitizeParsedJobCard(raw: unknown): JobCard {
  const data = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const items = Array.isArray(data.items)
    ? data.items.map((item) => {
        const entry = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
        return {
          desc: typeof entry.desc === "string" ? entry.desc : "",
          qty: typeof entry.qty === "number" && Number.isFinite(entry.qty) ? entry.qty : 1,
          unit_price:
            typeof entry.unit_price === "number" && Number.isFinite(entry.unit_price)
              ? entry.unit_price
              : null,
          kind: entry.kind === "part" ? ("part" as const) : ("labor" as const),
          rate_card_id: typeof entry.rate_card_id === "string" ? entry.rate_card_id : null,
        };
      })
    : [];

  const trade =
    data.trade === "electrician" ||
    data.trade === "plumber" ||
    data.trade === "ac" ||
    data.trade === "other"
      ? data.trade
      : "other";

  return {
    ...(typeof data.customer_name === "string" && data.customer_name.trim()
      ? { customer_name: data.customer_name.trim() }
      : {}),
    ...(typeof data.customer_phone === "string" && data.customer_phone.trim()
      ? { customer_phone: data.customer_phone.trim() }
      : {}),
    ...(typeof data.area === "string" && data.area.trim()
      ? { area: data.area.trim() }
      : {}),
    trade,
    items,
    advance_paid:
      typeof data.advance_paid === "number" && Number.isFinite(data.advance_paid)
        ? data.advance_paid
        : 0,
    ...(typeof data.notes === "string" && data.notes.trim()
      ? { notes: data.notes.trim() }
      : {}),
    confidence: data.confidence === "low" ? "low" : "high",
    unclear: Array.isArray(data.unclear)
      ? data.unclear.filter((u): u is string => typeof u === "string")
      : [],
  };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as JobParseRequest;
    const audio = typeof body?.audio === "string" ? body.audio.trim() : "";
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    const mime = typeof body?.mime === "string" && body.mime.trim() ? body.mime.trim() : "audio/webm";
    const rateCard: RateItem[] = Array.isArray(body?.rateCard) ? body.rateCard : [];

    if (!audio && !text) {
      return Response.json(
        { error: "Either audio or text must be provided." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.MODEL_PARSE || "gemini-3.8-flash-lite";
    if (!apiKey) {
      return Response.json(
        { error: "Server configuration missing GEMINI_API_KEY." },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const contents: Array<
      { inlineData: { data: string; mimeType: string } } | { text: string }
    > = [];

    if (audio) {
      contents.push({
        inlineData: {
          data: audio,
          mimeType: mime,
        },
      });
    }

    if (text) {
      contents.push({
        text: `Technician note:\n${text}`,
      });
    }

    contents.push({
      text: `Technician rateCard JSON:\n${JSON.stringify(rateCard)}`,
    });

    const response = await withGeminiRetry(() =>
      ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.1,
          responseMimeType: "application/json",
          responseSchema: JOB_CARD_SCHEMA,
        },
      })
    );

    const rawText = response.text;
    if (!rawText) {
      return Response.json(
        { error: "Empty response from job parsing model." },
        { status: 500 }
      );
    }

    const parsed = sanitizeParsedJobCard(JSON.parse(rawText));
    const job = applyRateCard(parsed, rateCard);

    return Response.json(job);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to parse job card.";
    return Response.json({ error: message }, { status: getGeminiErrorStatus(err) });
  }
}
