
import type { Request, Response } from "express";
import { getDB, getMongoSession } from "../config/database.js";
import { ObjectId } from "mongodb";

// ==========================================
// Get All Users (Admin only)
// ==========================================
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
// ==========================================
// Get Available Store Managers (Admin only)
// ==========================================
export const getAvailableStoreManagers = async (
  _req: Request,
  res: Response
) => {
  try {
    const db = getDB();

    // Get all users with store_manager role
    const managers = await db
      .collection("user")
      .find(
        { role: "store_manager" },
        {
          projection: {
            password: 0,
          },
        }
      )
      .sort({ createdAt: -1 })
      .toArray();

    // Get manager IDs already assigned to stores
    const assignedManagerIds = await db
      .collection("stores")
      .distinct("managerId", {
        managerId: { $ne: null },
      });

    const assignedManagerIdSet = new Set(
      assignedManagerIds
        .filter((id): id is string => typeof id === "string")
    );

    // Exclude managers who already have a store
    const availableManagers = managers.filter(
      (manager) => !assignedManagerIdSet.has(manager._id.toString())
    );

    res.status(200).json({
      success: true,
      message: "Available store managers fetched successfully!",
      total: availableManagers.length,
      users: availableManagers,
    });
  } catch (error) {
    console.error("Get available store managers error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch available store managers.",
    });
  }
};

// ==========================================
// Get My Profile
// ==========================================
export const getMyProfile = async (_req: Request, res: Response) => {
  try {
    const authUser = res.locals.user;

    if (!authUser?.id || !ObjectId.isValid(authUser.id)) {
      res.status(401).json({
        success: false,
        message: "Please login first.",
      });
      return;
    }

    const db = getDB();

    const user = await db.collection("user").findOne(
      { _id: new ObjectId(authUser.id) },
      { projection: { password: 0 } }
    );

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Profile fetched successfully!",
      user,
    });
  } catch (error) {
    console.error("Get my profile error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch profile.",
    });
  }
};

// ==========================================
// Update My Profile
// ==========================================
export const updateMyProfile = async (req: Request, res: Response) => {
  try {
    const authUser = res.locals.user;

    if (!authUser?.id || !ObjectId.isValid(authUser.id)) {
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
      if (typeof image !== "string" || image.trim().length > 2048) {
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
      { projection: { password: 0 } }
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

// ==========================================
// Update User Role (Admin only)
// ==========================================
export const updateUserRole = async (req: Request, res: Response) => {
  try {
    const userId = req.params.userId;
    const { role } = req.body;
    const authUser = res.locals.user;

    if (
      typeof userId !== "string" ||
      !ObjectId.isValid(userId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
      return;
    }

    if (userId === authUser.id) {
      res.status(403).json({
        success: false,
        message: "You cannot change your own role.",
      });
      return;
    }

    const allowedRoles = ["customer", "store_manager"];

    if (
      typeof role !== "string" ||
      !allowedRoles.includes(role)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid role.",
      });
      return;
    }

    const db = getDB();

    const result = await db.collection("user").updateOne(
      { _id: new ObjectId(userId) },
      {
        $set: {
          role,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      res.status(404).json({
        success: false,
        message: "User not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "User role updated successfully!",
    });
  } catch (error) {
    console.error("Update user role error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update user role.",
    });
  }
};

// ==========================================
// Block / Unblock User (Admin only)
// ==========================================
export const toggleUserBlock = async (req: Request, res: Response) => {
  try {
    const userId = req.params.userId;
    const { isBlocked } = req.body;
    const authUser = res.locals.user;

    if (
      typeof userId !== "string" ||
      !ObjectId.isValid(userId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
      return;
    }

    if (userId === authUser.id) {
      res.status(403).json({
        success: false,
        message: "You cannot block your own account.",
      });
      return;
    }

    if (typeof isBlocked !== "boolean") {
      res.status(400).json({
        success: false,
        message: "isBlocked must be true or false.",
      });
      return;
    }

    const db = getDB();

    const result = await db.collection("user").updateOne(
      { _id: new ObjectId(userId) },
      {
        $set: {
          isBlocked,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      res.status(404).json({
        success: false,
        message: "User not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: isBlocked
        ? "User blocked successfully!"
        : "User unblocked successfully!",
    });
  } catch (error) {
    console.error("Toggle user block error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update user status.",
    });
  }
};

// Delete User (Admin only)
export const deleteUser = async (req: Request, res: Response) => {
  const userId = req.params.userId;

  if (typeof userId !== "string" || !ObjectId.isValid(userId)) {
    res.status(400).json({
      success: false,
      message: "Invalid user ID.",
    });
    return;
  }

  const currentUserId = res.locals.user?.id;

  if (userId === currentUserId) {
    res.status(400).json({
      success: false,
      message: "You cannot delete your own account.",
    });
    return;
  }

  const session = getMongoSession();

  try {
    const db = getDB();
    const targetUserId = new ObjectId(userId);

    const targetUser = await db.collection("user").findOne({
      _id: targetUserId,
    });

    if (!targetUser) {
      res.status(404).json({
        success: false,
        message: "User not found.",
      });
      return;
    }

    // Prevent deleting another admin account
    if (targetUser.role === "admin") {
      res.status(403).json({
        success: false,
        message: "Admin accounts cannot be deleted through this action.",
      });
      return;
    }

    await session.withTransaction(async () => {
      await db.collection("session").deleteMany(
        { userId: targetUserId },
        { session }
      );

      await db.collection("account").deleteMany(
        { userId: targetUserId },
        { session }
      );

      const result = await db.collection("user").deleteOne(
        { _id: targetUserId },
        { session }
      );

      if (result.deletedCount !== 1) {
        throw new Error("Failed to delete user.");
      }
    });

    res.status(200).json({
      success: true,
      message: "User and related authentication records deleted successfully.",
    });
  } catch (error) {
    console.error("Delete user error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete user.",
    });
  } finally {
    await session.endSession();
  }
};
