import type { Request, Response } from "express";
import { getDB } from "../config/database.js";

export const getAllUsers = async (_req: Request, res: Response) => {
  try {
    const db = getDB();

    const users = await db
      .collection("user")
      .find(
        {},
        {
          projection: {
            password: 0,
          },
        }
      )
      .sort({ createdAt: -1 })
      .toArray();

    res.status(200).json({
      success: true,
      message: "Users fetched successfully!",
      total: users.length,
      users,
    });
  } catch (error) {
    console.error("Get users error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch users.",
    });
  }
};