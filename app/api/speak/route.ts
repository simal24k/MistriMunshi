import { GoogleGenAI } from "@google/genai";

export const maxDuration = 60;

type SpeakRequest = {
  text: string;
};

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<SpeakRequest>;
    const text = typeof body?.text === "string" ? body.text.trim() : "";

    if (!text) {
      return Response.json({ error: "Text is required." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.MODEL_TTS;
    if (!apiKey || !model) {
      return Response.json({ error: "TTS unavailable" }, { status: 502 });
    }

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model,
      contents: text,
      config: {
        responseModalities: ["AUDIO"],
      },
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    const audioPart = parts.find((part) => part.inlineData?.data);
    const audioBase64 = audioPart?.inlineData?.data;
    const mimeType = audioPart?.inlineData?.mimeType ?? "audio/wav";

    if (!audioBase64) {
      return Response.json({ error: "TTS unavailable" }, { status: 502 });
    }

    return Response.json({ audioBase64, mimeType });
  } catch (err) {
    console.error("TTS error:", err);
    return Response.json(
      {
        error: "TTS unavailable",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 502 }
    );
  }
}
