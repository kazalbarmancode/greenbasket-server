
import type { Request, Response } from "express";

import {
  getAllStoresService,
  getActiveStoresService,
  getStoreByIdService,
  getStoreByManagerService,
  createStoreService,
  updateStoreService,
  deactivateStoreService,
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
const store = await getStoreByIdService(
  String(req.params.id)
);
    return res.status(200).json({
      success: true,
      message: "Store fetched successfully.",
      data: store,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch store.";

    return res.status(message === "Store not found." ? 404 : 400).json({
      success: false,
      message,
    });
  }
};

// Get store by manager
export const getStoreByManagerController = async (
  req: Request,
  res: Response
) => {
  try {
    const managerId = res.locals.user.id;

    const store = await getStoreByManagerService(managerId);

    return res.status(200).json({
      success: true,
      message: "Manager store fetched successfully.",
      data: store,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to fetch manager store.",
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
    return res.status(400).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Failed to create store.",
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
    const message =
      error instanceof Error ? error.message : "Failed to update store.";

    return res.status(message === "Store not found." ? 404 : 400).json({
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
      error instanceof Error ? error.message : "Failed to deactivate store.";

    return res.status(message === "Store not found." ? 404 : 400).json({
      success: false,
      message,
    });
  }
};
