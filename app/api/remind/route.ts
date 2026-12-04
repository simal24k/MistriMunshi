import { GoogleGenAI } from "@google/genai";
import { getGeminiErrorStatus, withGeminiRetry } from "@/lib/geminiRetry";

export const maxDuration = 60;

type RemindRequest = {
  name: string;
  amount: number;
  days: number;
  script: "urdu" | "roman";
};

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<RemindRequest>;
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const amount = typeof body?.amount === "number" ? body.amount : Number(body?.amount);
    const days = typeof body?.days === "number" ? body.days : Number(body?.days);
    const script = body?.script === "urdu" ? "urdu" : body?.script === "roman" ? "roman" : null;

    if (!name || !Number.isFinite(amount) || !Number.isFinite(days) || !script) {
      return Response.json(
        { error: "Invalid request payload. Expected name, amount, days, and script ('urdu' | 'roman')." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.MODEL_FAST || "gemini-3.5-flash-lite";
    if (!apiKey) {
      return Response.json(
        { error: "Server configuration missing GEMINI_API_KEY." },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const scriptInstruction =
      script === "urdu"
        ? "Write the message in natural, polite Pakistani Urdu script (Nastaliq/Arabic script)."
        : "Write the message in natural, polite Pakistani Roman Urdu.";

    const response = await withGeminiRetry(() =>
      ai.models.generateContent({
        model,
        contents: [
          {
            text: `Draft a payment reminder message for customer "${name}" for an unpaid balance of Rs. ${amount} pending for ${days} days.`,
          },
        ],
        config: {
          systemInstruction: `You write polite, culturally respectful payment recovery messages for a Karachi technician (electrician, plumber, or AC mistri) to send via WhatsApp.
Rules:
- ${scriptInstruction}
- Keep it to at most 3 short sentences.
- Be warm, courteous, and respectful (e.g., Assalam-o-Alaikum, gentle reminder).
- Zero threats, zero pressure, zero harsh or rude tone.
- Output only the message text itself with no extra commentary or quotation marks.`,
          temperature: 0.4,
        },
      })
    );

    const text = response.text?.trim();
    if (!text) {
      return Response.json(
        { error: "Empty response from reminder model." },
        { status: 500 }
      );
    }

    return Response.json({ text });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to generate reminder.";
    return Response.json({ error: message }, { status: getGeminiErrorStatus(err) });
  }
}
