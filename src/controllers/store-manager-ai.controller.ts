
import type { Request, Response } from "express";

import {
  generateStoreManagerAIResponseService,
} from "../services/store-manager-ai.service.js";

const MAX_MESSAGE_LENGTH = 2000;

export const storeManagerAIChatController = async (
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

    // Always use the authenticated manager's ID.
    const managerId = res.locals.user?.id;

    if (!managerId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const result =
      await generateStoreManagerAIResponseService(
        managerId,
        message
      );

    res.status(200).json({
      success: true,
      message: "Store Manager AI response generated successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Store Manager AI controller error:", error);

    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Store Manager AI assistant is temporarily unavailable.",
    });
  }
};
