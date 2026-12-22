
import type { Request, Response } from "express";

import { generateAIChatResponseService } from "../services/ai-chat.service.js";
import { aiChatSchema } from "../validators/ai-chat.validation.js";

export const chatWithAI = async (req: Request, res: Response) => {
  try {
    // Validate request body
    const validation = aiChatSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: validation.error.issues[0]?.message || "Invalid message.",
      });
    }

    const { message } = validation.data;

    // Generate AI response
    const result = await generateAIChatResponseService(message);

    return res.status(200).json({
      success: true,
      message: "AI response generated successfully.",
      data: result,
    });
  } catch (error) {
    console.error("AI Chat Controller Error:", error);

    return res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "AI assistant is temporarily unavailable.",
    });
  }
};
