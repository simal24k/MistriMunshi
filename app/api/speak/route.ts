import { GoogleGenAI } from "@google/genai";
import { getGeminiErrorStatus, withGeminiRetry } from "@/lib/geminiRetry";

export const maxDuration = 60;

type SpeakRequest = {
  text: string;
};

/** Wrap raw 16-bit mono PCM audio in a standard RIFF WAV container so browsers can play it. */
function wrapPcmAsWavBase64(pcmBase64: string, rawMimeType: string): string {
  const rateMatch = rawMimeType.match(/rate=(\d+)/i);
  const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
  const pcmBuffer = Buffer.from(pcmBase64, "base64");
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;

  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcmBuffer.length, 40);

  return Buffer.concat([header, pcmBuffer]).toString("base64");
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<SpeakRequest>;
    const text = typeof body?.text === "string" ? body.text.trim() : "";

    if (!text) {
      return Response.json({ error: "Text is required." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return Response.json({ error: "TTS unavailable" }, { status: 502 });
    }

    const candidates = Array.from(
      new Set(
        [
          process.env.MODEL_TTS?.trim(),
          "gemini-2.5-flash-preview-tts",
          "gemini-2.5-flash-tts",
          "gemini-2.5-flash",
        ].filter((m): m is string => Boolean(m))
      )
    );

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: "v1beta" },
    });

    const promptText = `Read this receipt summary aloud clearly in polite Pakistani Urdu:\n\n${text}`;
    let lastError: unknown = null;

    for (const model of candidates) {
      try {
        const response = await withGeminiRetry(() =>
          ai.models.generateContent({
            model,
            contents: promptText,
            config: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: "Aoede",
                  },
                },
              },
            },
          })
        );

        const parts = response.candidates?.[0]?.content?.parts ?? [];
        const audioPart = parts.find((part) => part.inlineData?.data);
        let audioBase64 = audioPart?.inlineData?.data;
        let mimeType = audioPart?.inlineData?.mimeType ?? "audio/wav";

        if (!audioBase64) {
          continue;
        }

        if (/pcm|l16/i.test(mimeType)) {
          audioBase64 = wrapPcmAsWavBase64(audioBase64, mimeType);
          mimeType = "audio/wav";
        }

        return Response.json({ audioBase64, mimeType });
      } catch (err) {
        lastError = err;
        const status = getGeminiErrorStatus(err, 500);
        const msg = err instanceof Error ? err.message : "";
        const isNotFound = status === 404 || /404|not_found|not found/i.test(msg);
        if (isNotFound) {
          continue;
        }
        throw err;
      }
    }

    return Response.json(
      {
        error: "TTS unavailable",
        detail: lastError instanceof Error ? lastError.message : "No TTS model returned audio",
      },
      { status: 502 }
    );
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
