
import type { RequestHandler } from "express";

import {
  applyForStoreManagerService,
  getMyStoreManagerApplicationsService,
  getAllStoreManagerApplicationsService,
  getStoreManagerApplicationDetailsService,
  updateStoreManagerApplicationStatusService,
} from "../services/store-manager-application.service.js";

import {
  storeManagerApplicationSchema,
  updateStoreManagerApplicationStatusSchema,
} from "../validators/store-manager-application.validation.js";

// Submit application (Customer)
export const applyForStoreManager: RequestHandler = async (
  req,
  res
) => {
  try {
    const user = res.locals.user;

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const validation =
      storeManagerApplicationSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid application information.",
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    const application = await applyForStoreManagerService(
      user.id,
      user.name,
      user.email,
      validation.data
    );

    res.status(201).json({
      success: true,
      message: "Store Manager application submitted successfully.",
      data: application,
    });
  } catch (error) {
    console.error("Apply for Store Manager error:", error);

    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to submit application.",
    });
  }
};

// Get own applications (Customer)
export const getMyStoreManagerApplications: RequestHandler =
  async (_req, res) => {
    try {
      const user = res.locals.user;

      if (!user) {
        res.status(401).json({
          success: false,
          message: "Authentication required.",
        });
        return;
      }

      const applications =
        await getMyStoreManagerApplicationsService(user.id);

      res.status(200).json({
        success: true,
        message: "Your applications retrieved successfully.",
        data: applications,
      });
    } catch (error) {
      console.error("Get my applications error:", error);

      res.status(500).json({
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to retrieve applications.",
      });
    }
  };

// Get all applications (Admin)
export const getAllStoreManagerApplications: RequestHandler =
  async (_req, res) => {
    try {
      const applications =
        await getAllStoreManagerApplicationsService();

      res.status(200).json({
        success: true,
        message: "Applications retrieved successfully.",
        data: applications,
      });
    } catch (error) {
      console.error("Get all applications error:", error);

      res.status(500).json({
        success: false,
        message: "Failed to retrieve applications.",
      });
    }
  };

// Get application details (Admin)
export const getStoreManagerApplicationDetails: RequestHandler =
  async (req, res) => {
    try {
      const { applicationId } = req.params;

      if (typeof applicationId !== "string") {
        res.status(400).json({
          success: false,
          message: "Invalid application ID.",
        });
        return;
      }

      const application =
        await getStoreManagerApplicationDetailsService(
          applicationId
        );

      res.status(200).json({
        success: true,
        message: "Application details retrieved successfully.",
        data: application,
      });
    } catch (error) {
      console.error("Get application details error:", error);

      res.status(404).json({
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Application not found.",
      });
    }
  };

// Approve or reject application (Admin)
export const reviewStoreManagerApplication: RequestHandler =
  async (req, res) => {
    try {
      const user = res.locals.user;

      if (!user) {
        res.status(401).json({
          success: false,
          message: "Authentication required.",
        });
        return;
      }

      const { applicationId } = req.params;

      if (typeof applicationId !== "string") {
        res.status(400).json({
          success: false,
          message: "Invalid application ID.",
        });
        return;
      }

      const validation =
        updateStoreManagerApplicationStatusSchema.safeParse(
          req.body
        );

      if (!validation.success) {
        res.status(400).json({
          success: false,
          message: "Invalid application review information.",
          errors: validation.error.flatten().fieldErrors,
        });
        return;
      }

      const { status, rejectionReason } = validation.data;

      const result =
        await updateStoreManagerApplicationStatusService(
          applicationId,
          status,
          user.id,
          rejectionReason
        );

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      console.error("Review application error:", error);

      res.status(400).json({
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Failed to review application.",
      });
    }
  };
