import {
  GoogleGenAI,
  Type,
  type Content,
  type FunctionDeclaration,
  type Part,
} from "@google/genai";
import { getGeminiErrorStatus, withGeminiRetry } from "@/lib/geminiRetry";
import { totals } from "@/lib/totals";
import type { JobCard } from "@/lib/types";

export const maxDuration = 60;

const MAX_TURNS = 4;

const functionDeclarations: FunctionDeclaration[] = [
  {
    name: "get_unpaid_customers",
    description:
      "Returns all customers from the ledger who have not marked their job as paid and still owe a positive balance.",
  },
  {
    name: "get_revenue_summary",
    description:
      "Computes overall ledger totals: total jobs, total billed amount, total advance collected, and total pending udhaar.",
  },
  {
    name: "search_jobs_by_customer_or_area",
    description:
      "Searches jobs in the ledger by customer name or Karachi area (case-insensitive substring match) and returns matching jobs with subtotal and balance.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: "Customer name or area name to search for.",
        },
      },
      required: ["query"],
    },
  },
];

const SYSTEM_INSTRUCTION = `You are "Munshi", a helpful ledger assistant for a Karachi technician (electrician, plumber, AC mistri).
Rules:
1. Always use the provided tools to inspect the technician's ledger before answering any question about customers, balances, udhaar, jobs, or revenue.
2. Answer concisely in simple Roman Urdu (or Urdu if the user asked in Urdu script).
3. Use ONLY the exact facts, names, areas, dates, and PKR numbers returned by the tools. Never invent data or perform your own arithmetic.
4. If the tools return no matching records or zero pending udhaar, state that clearly and politely.`;

type AskRequest = {
  question?: string;
  ledger?: JobCard[];
};

function runTool(
  name: string,
  args: Record<string, unknown> | undefined,
  ledger: JobCard[]
): unknown {
  switch (name) {
    case "get_unpaid_customers": {
      return ledger
        .filter((job) => !job.paid && totals(job).balance > 0)
        .map((job) => ({
          customer_name: job.customer_name ?? null,
          area: job.area ?? null,
          balance: totals(job).balance,
          created: job.created ?? null,
        }));
    }

    case "get_revenue_summary": {
      let total_billed = 0;
      let total_advance_collected = 0;
      let total_pending_udhaar = 0;

      for (const job of ledger) {
        const { subtotal, balance } = totals(job);
        total_billed += subtotal;
        total_advance_collected += job.advance_paid ?? 0;
        if (!job.paid && balance > 0) {
          total_pending_udhaar += balance;
        }
      }

      return {
        total_jobs: ledger.length,
        total_billed,
        total_advance_collected,
        total_pending_udhaar,
      };
    }

    case "search_jobs_by_customer_or_area": {
      const query =
        typeof args?.query === "string" ? args.query.trim().toLowerCase() : "";
      if (!query) {
        return [];
      }

      return ledger
        .filter((job) => {
          const name = (job.customer_name ?? "").toLowerCase();
          const area = (job.area ?? "").toLowerCase();
          return name.includes(query) || area.includes(query);
        })
        .map((job) => {
          const { subtotal, balance } = totals(job);
          return {
            ...job,
            subtotal,
            balance,
          };
        });
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as AskRequest;
    const question =
      typeof body?.question === "string" ? body.question.trim() : "";
    const ledger: JobCard[] = Array.isArray(body?.ledger) ? body.ledger : [];

    if (!question) {
      return Response.json(
        { error: "Question is required." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return Response.json(
        { error: "Server configuration missing GEMINI_API_KEY." },
        { status: 500 }
      );
    }

    const model = process.env.MODEL_REASON || process.env.MODEL_PARSE || "gemini-3.8-flash-lite";
    const ai = new GoogleGenAI({ apiKey });

    const contents: Content[] = [
      {
        role: "user",
        parts: [{ text: question }],
      },
    ];

    const toolsUsed: string[] = [];
    let turns = 0;
    let lastText = "";

    while (turns < MAX_TURNS) {
      turns += 1;

      const response = await withGeminiRetry(() =>
        ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            tools: [{ functionDeclarations }],
            temperature: 0.2,
          },
        })
      );

      lastText = response.text ?? "";
      const calls = response.functionCalls;

      if (!calls?.length) {
        return Response.json({ answer: lastText, toolsUsed });
      }

      const modelContent = response.candidates?.[0]?.content;
      if (modelContent) {
        contents.push(modelContent);
      }

      const responseParts: Part[] = calls.map((call) => {
        const toolName = call.name ?? "";
        if (toolName) {
          toolsUsed.push(toolName);
        }
        const output = runTool(toolName, call.args, ledger);
        return {
          functionResponse: {
            ...(call.id ? { id: call.id } : {}),
            name: toolName,
            response: { output },
          },
        };
      });

      contents.push({
        role: "user",
        parts: responseParts,
      });
    }

    return Response.json({ answer: lastText, toolsUsed });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to answer ledger question.";
    return Response.json({ error: message }, { status: getGeminiErrorStatus(err) });
  }
}
