import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// Lazily initialize the Google Gen AI client with appropriate headers for telemetry
let genAI: GoogleGenAI | null = null;
function getGenAI() {
  if (!genAI) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("WARNING: GEMINI_API_KEY environment variable is not set. AI requests will fail.");
    }
    genAI = new GoogleGenAI({
      apiKey: apiKey || "",
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return genAI;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "5mb" }));

  // Helper check for API key on endpoints
  const checkApiKey = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: "Database or API key configuration is missing. Please add your GEMINI_API_KEY in Settings > Secrets."
      });
    }
    next();
  };

  // --- API ROUTE: MULTI-TURN AI CHAT ---
  app.post("/api/chat", checkApiKey, async (req, res) => {
    try {
      const { messages, message } = req.body;
      if (!message) {
        return res.status(400).json({ error: "No message was provided." });
      }

      const ai = getGenAI();

      // Standardize the content history structure
      const contents: any[] = [];
      if (Array.isArray(messages)) {
        for (const msg of messages) {
          contents.push({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: msg.text }]
          });
        }
      }

      // Add the final user message
      contents.push({
        role: 'user',
        parts: [{ text: message }]
      });

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents,
        config: {
          systemInstruction: "You are the core digital companion of the Smart Personal Workspace. Make your responses deeply insightful, well-structured, directly actionable, and formatted in clean Markdown. Answer precisely, avoiding unnecessary filler sentences. Aim for an elegant, professional tone."
        }
      });

      return res.json({
        text: response.text || "I was unable to generate a response."
      });
    } catch (error: any) {
      console.error("AI Chat Error:", error);
      return res.status(500).json({ error: error.message || "An error occurred during generating content." });
    }
  });

  // --- API ROUTE: GROUNDED AI WEB SEARCH ---
  app.post("/api/grounded-search", checkApiKey, async (req, res) => {
    try {
      const { query } = req.body;
      if (!query || typeof query !== "string") {
        return res.status(400).json({ error: "A valid search query is required." });
      }

      const ai = getGenAI();

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: query,
        config: {
          tools: [{ googleSearch: {} }],
          systemInstruction: "You are an intelligent real-time search and synthesis engine. Use Google Search grounding to answer the user's query comprehensively. Provide exact facts and relevant context, and reference source search sites if possible. Format beautifully."
        }
      });

      const text = response.text;
      const groundingMetadata = response.candidates?.[0]?.groundingMetadata || null;

      return res.json({ text, groundingMetadata });
    } catch (error: any) {
      console.error("Grounded Search Error:", error);
      return res.status(500).json({ error: error.message || "An error occurred during search. Try refining your request." });
    }
  });

  // --- API ROUTE: AI TASK STRUCTURER ---
  app.post("/api/task-planner", checkApiKey, async (req, res) => {
    try {
      const { rawTasks } = req.body;
      if (!rawTasks || typeof rawTasks !== "string") {
        return res.status(400).json({ error: "A non-empty raw text of notes/tasks is required." });
      }

      const ai = getGenAI();

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Deconstruct, refine, and structure the following loose thoughts, ideas, or to-do notes into a high-utility daily plan: "${rawTasks}"`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: "A motivating dynamic summary of the action plan based on user thoughts."
              },
              tasks: {
                type: Type.ARRAY,
                description: "Array of structured tasks",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING, description: "Polished and clear action-oriented task name" },
                    category: { type: Type.STRING, description: "Category (e.g. Work, Health, Personal, Admin, Learning)" },
                    priority: { type: Type.STRING, description: "Priority level (High, Medium, Low)" },
                    estimatedMinutes: { type: Type.INTEGER, description: "Estimated time required in minutes" },
                    actionPlan: { type: Type.ARRAY, items: { type: Type.STRING }, description: "2 to 3 practical physical steps to make progress" }
                  },
                  required: ["title", "category", "priority", "estimatedMinutes", "actionPlan"]
                }
              }
            },
            required: ["summary", "tasks"]
          }
        }
      });

      const responseText = response.text || "{}";
      const planData = JSON.parse(responseText.trim());

      return res.json(planData);
    } catch (error: any) {
      console.error("Task Planner Error:", error);
      return res.status(500).json({ error: error.message || "Could not generate task plan. Ensure valid text." });
    }
  });

  // --- API ROUTE: AI TONE REFINER ---
  app.post("/api/tone-refiner", checkApiKey, async (req, res) => {
    try {
      const { text, tone } = req.body;
      if (!text || typeof text !== "string") {
        return res.status(400).json({ error: "A valid text input is required." });
      }

      const ai = getGenAI();

      const tonesMap: Record<string, string> = {
        professional: "professional, elegant, and perfectly structured for official correspondence, emails, or workplace reports.",
        friendly: "warm, conversational, accessible, and friendly, while keeping the original intent clear.",
        bullet: "structured into strong, scannable, crisp, high-impact bullet points perfect for quick reading.",
        punchy: "creative, energetic, persuasive, and punchy marketing copy or taglines."
      };

      const selectedTonePrompt = tonesMap[tone] || tonesMap.professional;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: text,
        config: {
          systemInstruction: `You are an exceptional copyeditor and writer. Please rewrite the provided text to make it ${selectedTonePrompt}. Output ONLY the rewritten content with no metadata, no introduction, no surrounding conversational text, and no markdown fences.`
        }
      });

      return res.json({
        refinedText: response.text ? response.text.trim() : "Unable to refine input."
      });
    } catch (error: any) {
      console.error("Tone Refiner Error:", error);
      return res.status(500).json({ error: error.message || "An error occurred refining tone." });
    }
  });

  // --- VITE DEV AND STATICS WORKFLOWS ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // SPA fallback
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Smart Server successfully running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
