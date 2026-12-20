
import type { Request, Response } from "express";
import { getDB } from "../config/database.js";
import { ObjectId } from "mongodb";

// Get all users (Admin only)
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

// Update logged-in user's profile
export const updateMyProfile = async (req: Request, res: Response) => {
  try {
    const authUser = res.locals.user;

    if (!authUser?.id) {
      res.status(401).json({
        success: false,
        message: "Please login first.",
      });
      return;
    }

    const { name, phoneNumber, image } = req.body;

    const updateData: Record<string, string | Date> = {
      updatedAt: new Date(),
    };

    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length < 2) {
        res.status(400).json({
          success: false,
          message: "Name must contain at least 2 characters.",
        });
        return;
      }

      updateData.name = name.trim();
    }

    if (phoneNumber !== undefined) {
      if (
        typeof phoneNumber !== "string" ||
        phoneNumber.trim().length < 7 ||
        phoneNumber.trim().length > 20
      ) {
        res.status(400).json({
          success: false,
          message: "Please provide a valid phone number.",
        });
        return;
      }

      updateData.phoneNumber = phoneNumber.trim();
    }

    if (image !== undefined) {
      if (typeof image !== "string" || image.length > 2048) {
        res.status(400).json({
          success: false,
          message: "Please provide a valid profile image URL.",
        });
        return;
      }

      updateData.image = image.trim();
    }

    if (Object.keys(updateData).length === 1) {
      res.status(400).json({
        success: false,
        message: "No profile information provided.",
      });
      return;
    }

    const db = getDB();

    const result = await db.collection("user").updateOne(
      { _id: new ObjectId(authUser.id) },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      res.status(404).json({
        success: false,
        message: "User not found.",
      });
      return;
    }

    const updatedUser = await db.collection("user").findOne(
      { _id: new ObjectId(authUser.id) },
      {
        projection: {
          password: 0,
        },
      }
    );

    res.status(200).json({
      success: true,
      message: "Profile updated successfully!",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Update profile error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update profile.",
    });
  }
};
