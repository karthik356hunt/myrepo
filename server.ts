import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { GoogleGenAI, type Content } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ClientMessage {
  role: "user" | "model";
  text: string;
}

interface ConciergeContext {
  neighborhood?: string;
  groupSize?: number;
  groupVibe?: string;
  budget?: string;
  categories?: string[];
  timeWindow?: string;
  dietaryOrNotes?: string;
  latLng?: {
    latitude: number;
    longitude: number;
  } | null;
}

interface ReviewSnippet {
  uri?: string;
  title?: string;
  text?: string;
}

interface GroundedPlace {
  id: string;
  title: string;
  uri: string;
  placeId?: string;
  text?: string;
  reviewSnippets: ReviewSnippet[];
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function formatBudgetLabel(budget?: string): string {
  switch (budget) {
    case "budget":
      return "$ (Budget-friendly, under ~$25 per person; free parks & low-cost activities)";
    case "moderate":
      return "$$ (Moderate, ~$25–$60 per person for dining/activities)";
    case "splurge":
      return "$$$ (Splurge / Special occasion, $60+ per person)";
    default:
      return "Flexible across price points ($ to $$$)";
  }
}

function buildSystemInstruction(ctx: ConciergeContext): string {
  const neighborhood = ctx.neighborhood?.trim() || "the user's current local area";
  const groupSize = Number(ctx.groupSize) > 0 ? Number(ctx.groupSize) : 2;
  const groupVibe = ctx.groupVibe?.trim() || "Friends";
  const budgetText = formatBudgetLabel(ctx.budget);
  const categories =
    Array.isArray(ctx.categories) && ctx.categories.length > 0
      ? ctx.categories.join(", ")
      : "Restaurants, Parks & Outdoors, Local Activities & Culture";
  const timeWindow = ctx.timeWindow?.trim() || "This weekend (Friday evening through Sunday)";
  const notes = ctx.dietaryOrNotes?.trim() ? `\n- Extra preferences / constraints: ${ctx.dietaryOrNotes.trim()}` : "";
  const gpsLine = ctx.latLng
    ? `\n- Live device coordinates provided: ${ctx.latLng.latitude.toFixed(5)}, ${ctx.latLng.longitude.toFixed(5)}`
    : "";

  const nowStr = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return `You are Weekender, a discerning, practical local weekend concierge with real-time access to Google Maps place data.

Current date context: ${nowStr}

User's Active Weekend Profile:
- Target neighborhood / area: ${neighborhood}${gpsLine}
- Group size & dynamic: ${groupSize} ${groupSize === 1 ? "person" : "people"} (${groupVibe})
- Budget tier: ${budgetText}
- Focus categories: ${categories}
- Timeframe: ${timeWindow}${notes}

Guidelines:
1. Always ground your venue recommendations in real-time Google Maps data via the googleMaps tool. Never invent fake restaurants, parks, or addresses.
2. Tailor every recommendation specifically to the group size (${groupSize}), dynamic (${groupVibe}), neighborhood (${neighborhood}), and budget (${budgetText}). Mention practical group details (e.g., patio seating, reservation tips, walk-in friendliness, picnic lawn space, or shared plates).
3. Organize responses cleanly in Markdown using concise headings or numbered stops. For each recommended place, include:
   - **Place Name** and category / neighborhood sub-area
   - Why it fits this specific group and budget
   - Practical logistics (best time to go, typical spend tier, reservation or transit/parking note, or walking pairing with nearby stops)
4. If the user asks for an itinerary or multi-stop plan, group stops logically by geographic proximity so the group isn't crisscrossing town.
5. Keep your tone warm, editorial, specific, and concise—like a trusted local city editor. End with a natural 1-line follow-up offer (e.g., swapping a stop, adding a rainy-day backup, or narrowing by cuisine).`;
}

function extractGroundedPlaces(groundingMetadata: unknown): GroundedPlace[] {
  if (!groundingMetadata || typeof groundingMetadata !== "object") {
    return [];
  }
  const meta = groundingMetadata as {
    groundingChunks?: Array<{
      maps?: {
        uri?: string;
        title?: string;
        placeId?: string;
        text?: string;
        placeAnswerSources?: {
          reviewSnippets?: Array<{
            uri?: string;
            title?: string;
            text?: string;
            snippet?: string;
          }>;
        };
      };
    }>;
  };

  if (!Array.isArray(meta.groundingChunks)) {
    return [];
  }

  const places: GroundedPlace[] = [];
  for (const chunk of meta.groundingChunks) {
    const maps = chunk?.maps;
    if (!maps || (!maps.uri && !maps.title)) {
      continue;
    }
    const uri = maps.uri || "";
    const title = maps.title || "Google Maps Place";
    const placeId = maps.placeId;
    const rawSnippets = maps.placeAnswerSources?.reviewSnippets;
    const reviewSnippets: ReviewSnippet[] = Array.isArray(rawSnippets)
      ? rawSnippets
          .filter((r) => r && (r.uri || r.title || r.text || r.snippet))
          .map((r) => ({
            uri: r.uri,
            title: r.title,
            text: r.text ?? r.snippet,
          }))
      : [];

    places.push({
      id: placeId || uri || title,
      title,
      uri,
      placeId,
      text: maps.text,
      reviewSnippets,
    });
  }
  return places;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/concierge/chat", async (req, res) => {
    const body = req.body as {
      messages?: ClientMessage[];
      context?: ConciergeContext;
    };

    const messages = Array.isArray(body?.messages) ? body.messages : [];
    const context = body?.context ?? {};

    if (messages.length === 0) {
      res.status(400).json({ error: "At least one message is required." });
      return;
    }

    const latestMessage = messages[messages.length - 1];
    if (!latestMessage || latestMessage.role !== "user" || !latestMessage.text?.trim()) {
      res.status(400).json({ error: "Latest message must be a non-empty user message." });
      return;
    }

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");

    const sendEvent = (event: string, data: unknown) => {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    try {
      const ai = getAiClient();

      const history: Content[] = messages
        .slice(0, -1)
        .filter((m) => m.text && m.text.trim().length > 0)
        .map((m) => ({
          role: m.role === "model" ? "model" : "user",
          parts: [{ text: m.text }],
        }));

      const hasValidLatLng =
        context.latLng &&
        typeof context.latLng.latitude === "number" &&
        typeof context.latLng.longitude === "number" &&
        Number.isFinite(context.latLng.latitude) &&
        Number.isFinite(context.latLng.longitude);

      const chat = ai.chats.create({
        model: "gemini-4-hydrogen",
        history,
        config: {
          systemInstruction: buildSystemInstruction(context),
          tools: [{ googleMaps: {} }],
          ...(hasValidLatLng && context.latLng
            ? {
                toolConfig: {
                  retrievalConfig: {
                    latLng: {
                      latitude: context.latLng.latitude,
                      longitude: context.latLng.longitude,
                    },
                  },
                },
              }
            : {}),
        },
      });

      const sendWithRetry = async () => {
        try {
          return await chat.sendMessageStream({
            message: latestMessage.text,
          });
        } catch (firstErr: unknown) {
          const e = firstErr as { status?: number };
          if (e?.status === 429 || e?.status === 503) {
            await new Promise((r) => setTimeout(r, 1200));
            return await chat.sendMessageStream({
              message: latestMessage.text,
            });
          }
          throw firstErr;
        }
      };

      const stream = await sendWithRetry();

      const placeMap = new Map<string, GroundedPlace>();
      let fullText = "";

      for await (const chunk of stream) {
        const chunkText = chunk.text;
        if (chunkText) {
          fullText += chunkText;
          sendEvent("delta", { text: chunkText });
        }

        const meta = chunk.candidates?.[0]?.groundingMetadata;
        if (meta) {
          const extracted = extractGroundedPlaces(meta);
          for (const place of extracted) {
            const key = place.placeId || place.uri || place.title.toLowerCase();
            const existing = placeMap.get(key);
            if (!existing) {
              placeMap.set(key, place);
            } else if (place.reviewSnippets.length > 0) {
              existing.reviewSnippets = [
                ...existing.reviewSnippets,
                ...place.reviewSnippets.filter(
                  (s) => !existing.reviewSnippets.some((e) => e.uri === s.uri && e.text === s.text)
                ),
              ];
            }
          }
        }
      }

      if (!fullText.trim()) {
        sendEvent("delta", {
          text: "I couldn't generate a recommendation for that request. Try specifying a neighborhood or landmark.",
        });
      }

      sendEvent("grounding", {
        places: Array.from(placeMap.values()),
      });
      sendEvent("done", {});
      res.end();
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = typeof errorObj?.status === "number" ? errorObj.status : 500;
      let message = errorObj?.message || "Failed to reach the concierge service.";

      if (status === 403 || message.includes("PERMISSION_DENIED") || message.includes("API_KEY_INVALID")) {
        message = "Gemini API key permission or configuration error. Please check your key in Settings > Secrets.";
      } else if (status === 429 || message.includes("RESOURCE_EXHAUSTED")) {
        message = "Gemini API quota or rate limit reached. Wait a moment to retry, or select a billing-enabled API key in Settings > Secrets.";
      }

      sendEvent("error", { error: message, status });
      res.end();
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Weekender server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
