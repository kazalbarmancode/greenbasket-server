
import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("GEMINI_API_KEY is missing in .env");
}

const ai = new GoogleGenAI({ apiKey });

const listModels = async () => {
  try {
    const pager = await ai.models.list();

    for await (const model of pager) {
      console.log({
        name: model.name,
        displayName: model.displayName,
        supportedActions: model.supportedActions,
      });
    }
  } catch (error) {
    console.error("Model list error:", error);
  }
};

listModels();
