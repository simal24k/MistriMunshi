import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { getGeminiErrorStatus, withGeminiRetry } from "@/lib/geminiRetry";

export const maxDuration = 60;

const PHOTO_CHECKLIST_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    visible_items: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Equipment, components, or visible issues observed in the photo.",
    },
    things_to_check: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Safe diagnostic checks the technician should perform on site.",
    },
    parts_to_bring: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Likely tools or spare parts to carry for this visit.",
    },
    safety_note: {
      type: Type.STRING,
      description: "Mandatory safety caution specific to the trade and visible setup.",
    },
  },
  required: ["visible_items", "things_to_check", "parts_to_bring", "safety_note"],
};

const SYSTEM_INSTRUCTION = `You are a pre-visit inspection assistant for Karachi home-service technicians (electrician, plumber, AC technician).
Inspect the customer's site or fault photo for the specified trade and return a structured checklist.

Strict safety and pricing rules:
1. NEVER estimate, mention, or guess prices, costs, or rupee amounts.
2. NEVER give instructions for working on live electrical wires or pressurized gas/refrigerant lines.
3. ALWAYS include a clear, mandatory safety caution in safety_note (for example: isolating the main breaker and verifying zero voltage before touching wiring, or shutting off power/valves and avoiding pressurized gas lines without certified gauges and PPE).
4. Keep observations practical, concise, and grounded strictly in what is visible in the photo.`;

type PhotoRequest = {
  image: string;
  mime?: string;
  trade: string;
};

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<PhotoRequest>;
    const image = typeof body?.image === "string" ? body.image.trim() : "";
    const mime =
      typeof body?.mime === "string" && body.mime.trim() ? body.mime.trim() : "image/jpeg";
    const trade = typeof body?.trade === "string" ? body.trade.trim() : "";

    if (!image || !trade) {
      return Response.json(
        { error: "Both image and trade are required." },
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

    const response = await withGeminiRetry(() =>
      ai.models.generateContent({
        model,
        contents: [
          {
            inlineData: {
              data: image,
              mimeType: mime,
            },
          },
          {
            text: `Inspect this customer site/fault photo for trade: ${trade}.`,
          },
        ],
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.2,
          responseMimeType: "application/json",
          responseSchema: PHOTO_CHECKLIST_SCHEMA,
        },
      })
    );

    const rawText = response.text;
    if (!rawText) {
      return Response.json(
        { error: "Empty response from photo inspection model." },
        { status: 500 }
      );
    }

    const result = JSON.parse(rawText);
    return Response.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to inspect photo.";
    return Response.json({ error: message }, { status: getGeminiErrorStatus(err) });
  }
}
