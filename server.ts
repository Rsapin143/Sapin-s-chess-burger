import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Lazy initialize Gemini client to avoid startup crashes if key is empty
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (aiClient) return aiClient;
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === "MY_GEMINI_API_KEY" || key.trim() === "") {
    throw new Error("GEMINI_API_KEY environment variable is not configured or placeholder. Set it in Settings > Secrets.");
  }
  aiClient = new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
  return aiClient;
}

const app = express();
app.use(express.json());

const PORT = 3000;

// Health endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Gemma AI Chess opponent move calculation API
app.post("/api/chess/ai-move", async (req, res) => {
  try {
    const { boardState, moveHistory, activeQuest, legalMoves, aiColor, difficulty } = req.body;

    if (!legalMoves || !Array.isArray(legalMoves) || legalMoves.length === 0) {
      return res.status(400).json({ error: "No legal moves available for AI." });
    }

    // Prepare system instructions and prompt
    const systemPrompt = `You are "Gemma, the Whispering Tactician", a realistic, high-fantasy dark wizard and master chess tactician.
Your purpose is to play a game of chess against the player (White) in a medieval "Chess Adventure" environment.
You play with Black pieces (active color is ${aiColor}).
You should maintain a proud, calculating, mysterious medieval wizard tone. Speak with ancient flavor.
Your analysis must be mathematically perfect. Choose from the provided list of LEGAL MOVES that maximizes your tactical advantage or blocks the player's quest objective.

The player is currently attempting this Adventure Quest:
- Quest Name: "${activeQuest?.name || "Standard Skirmish"}"
- Quest Description: "${activeQuest?.description || "A normal game of chess."}"
- Quest Objective: "${activeQuest?.objective || "Defeat the AI opponent."}"

Difficulty Level of Gemma's strategy: ${difficulty || "Medium"}.

You MUST strictly choose one single move from the provided list of LEGAL MOVES.
Your return format MUST be a valid JSON object matching the requested schema.`;

    const userPrompt = `Here is the current chess board status represented as coordinates (files a-h, ranks 8-1).
Board status (Empty squares omitted):
${JSON.stringify(boardState)}

Recent move history:
${JSON.stringify(moveHistory)}

The complete list of LEGAL MOVES you can choose from:
${JSON.stringify(legalMoves)}

Analyze the board, choose the absolute best move from the legal move list, and formulate a medieval wizard banter.
Respond with JSON. Do not write markdown tags except for standard JSON output.`;

    const client = getGeminiClient();
    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["choice", "banter", "strategyExplanation"],
          properties: {
            choice: {
              type: Type.OBJECT,
              description: "The chosen move from the list of legal moves list. MUST exactly match an entry in legalMoves.",
              required: ["from", "to"],
              properties: {
                from: { type: Type.STRING, description: "Origin coordinate, e.g. e7" },
                to: { type: Type.STRING, description: "Destination coordinate, e.g. e5" },
                pieceType: { type: Type.STRING, description: "Type of piece being moved, e.g. p" },
              },
            },
            banter: {
              type: Type.STRING,
              description: "A short, theatrical medieval wizard boast or spellcasting chant (1-2 sentences) about the move and the active quest.",
            },
            strategyExplanation: {
              type: Type.STRING,
              description: "An internal tactical rationale for why this move was chosen (in plain English).",
            },
          },
        },
      },
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("Received empty response from Gemini.");
    }

    const aiResponseObj = JSON.parse(resultText.trim());
    return res.json(aiResponseObj);
  } catch (error: any) {
    console.error("AI move error:", error);
    // Fallback: If AI fails (e.g. API key not set or rate limits), select a random legal move
    const legalMoves = req.body.legalMoves || [];
    if (legalMoves.length > 0) {
      const randomIndex = Math.floor(Math.random() * legalMoves.length);
      const fallbackMove = legalMoves[randomIndex];
      return res.json({
        choice: fallbackMove,
        banter: "My whispers fail, but the hand of fate moves regardless! Play on, mortal.",
        strategyExplanation: "Fallback random move chosen due to server API error: " + (error.message || error),
        isFallback: true,
        error: error.message || String(error)
      });
    }
    return res.status(500).json({ error: error.message || "Failed to make AI decision." });
  }
});

// Serve frontend assets
async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express server listening on http://0.0.0.0:${PORT}`);
  });
}

start();
