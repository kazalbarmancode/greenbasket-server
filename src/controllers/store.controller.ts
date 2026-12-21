
import type { Request, Response } from "express";
import { ZodError } from "zod";

import {
  getAllStoresService,
  getActiveStoresService,
  getStoreByIdService,
  getStoreByManagerService,
  createStoreService,
  updateStoreService,
  deactivateStoreService,
  activateStoreService,
  updateMyStoreService,
} from "../services/store.service.js";

// Get all stores (Admin)
export const getAllStoresController = async (
  _req: Request,
  res: Response
) => {
  try {
    const stores = await getAllStoresService();

    return res.status(200).json({
      success: true,
      message: "Stores fetched successfully.",
      data: stores,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to fetch stores.",
    });
  }
};

// Get active stores (Public)
export const getActiveStoresController = async (
  _req: Request,
  res: Response
) => {
  try {
    const stores = await getActiveStoresService();

    return res.status(200).json({
      success: true,
      message: "Active stores fetched successfully.",
      data: stores,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to fetch stores.",
    });
  }
};

// Get store by ID
export const getStoreByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const store = await getStoreByIdService(String(req.params.id));

    return res.status(200).json({
      success: true,
      message: "Store fetched successfully.",
      data: store,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch store.";

    const status =
      message === "Store not found." ? 404 : 400;

    return res.status(status).json({
      success: false,
      message,
    });
  }
};// 
// Get store by manager
export const getStoreByManagerController = async (
  _req: Request,
  res: Response
) => {
  try {
    const managerId = res.locals.user?.id;

    console.log("========== STORE DEBUG ==========");
    console.log("Logged in user:", res.locals.user);
    console.log("Logged in Manager ID:", managerId);

    const store = await getStoreByManagerService(managerId);

    console.log("Found Store:", store);
    console.log("=================================");

    return res.status(200).json({
      success: true,
      message: "Manager store fetched successfully.",
      data: store,
    });
  } catch (error) {
    console.error("Get Manager Store Error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch manager store.";

    const status =
      message === "No store assigned to this manager."
        ? 404
        : 400;

    return res.status(status).json({
      success: false,
      message,
    });
  }
};

// Create store (Admin)
export const createStoreController = async (
  req: Request,
  res: Response
) => {
  try {
    const store = await createStoreService(req.body);

    return res.status(201).json({
      success: true,
      message: "Store created successfully.",
      data: store,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        message: "Store validation failed.",
        errors: error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const message =
      error instanceof Error ? error.message : "Failed to create store.";

    const status = message.includes("already exists") ? 409 : 400;

    return res.status(status).json({
      success: false,
      message,
    });
  }
};

// Update store (Admin)
export const updateStoreController = async (
  req: Request,
  res: Response
) => {
  try {
    const store = await updateStoreService(
      String(req.params.id),
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Store updated successfully.",
      data: store,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        message: "Store validation failed.",
        errors: error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const message =
      error instanceof Error ? error.message : "Failed to update store.";

    const status =
      message === "Store not found."
        ? 404
        : message.includes("already exists")
          ? 409
          : 400;

    return res.status(status).json({
      success: false,
      message,
    });
  }
};

// Deactivate store (Admin)
export const deactivateStoreController = async (
  req: Request,
  res: Response
) => {
  try {
    const result = await deactivateStoreService(
      String(req.params.id)
    );

    return res.status(200).json(result);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to deactivate store.";

    const status =
      message === "Store not found." ? 404 : 400;

    return res.status(status).json({
      success: false,
      message,
    });
  }
};
// Activate Store
export const activateStoreController = async (
  req: Request,
  res: Response
) => {
  try {
    const result = await activateStoreService(
      String(req.params.id)
    );

    return res.status(200).json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to activate store.";

    const status =
      message === "Store not found." ? 404 :
      message === "Store is already active." ? 400 :
      message === "Invalid store ID." ? 400 : 500;

    return res.status(status).json({
      success: false,
      message,
    });
  }
};
// Update own store (Store Manager)
export const updateMyStoreController = async (
  req: Request,
  res: Response
) => {
  try {
    const managerId = res.locals.user.id;

    const store = await updateMyStoreService(
      managerId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Your store updated successfully.",
      data: store,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        message: "Store validation failed.",
        errors: error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const message =
      error instanceof Error
        ? error.message
        : "Failed to update your store.";

    const status =
      message === "No store assigned to this manager."
        ? 404
        : message.includes("already exists")
          ? 409
          : 400;

    return res.status(status).json({
      success: false,
      message,
    });
  }
};