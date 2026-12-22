import type { Request, Response } from "express";

import {
  generateAdminAIResponseService,
} from "../services/admin-ai.service.js";

const MAX_MESSAGE_LENGTH = 2000;

export const adminAIChatController = async (
  req: Request,
  res: Response
) => {
  try {
    const { message } = req.body;

    if (typeof message !== "string" || !message.trim()) {
      res.status(400).json({
        success: false,
        message: "Please enter a message.",
      });
      return;
    }

    if (message.trim().length > MAX_MESSAGE_LENGTH) {
      res.status(400).json({
        success: false,
        message: `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`,
      });
      return;
    }

    const result = await generateAdminAIResponseService(message);

    res.status(200).json({
      success: true,
      message: "Admin AI response generated successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Admin AI controller error:", error);

    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Admin AI assistant is temporarily unavailable.",
    });
  }
};