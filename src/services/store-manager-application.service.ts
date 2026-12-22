
import { ObjectId } from "mongodb";

import {
  getDB,
  getMongoSession,
} from "../config/database.js";

import type { Store } from "../types/store.js";

import type {
  StoreManagerApplication,
  StoreManagerApplicationStatus,
} from "../types/store-manager-application.js";

import {
  createStoreManagerApplicationModel,
  getAllStoreManagerApplicationsModel,
  getStoreManagerApplicationsByApplicantModel,
  getStoreManagerApplicationByIdModel,
  getPendingStoreManagerApplicationModel,
  updateStoreManagerApplicationStatusModel,
} from "../models/store-manager-application.model.js";

import { createStoreModel } from "../models/store.model.js";

// Application input type
type ApplyForStoreManagerInput = {
  storeName: string;
  storeSlug: string;
  storeDescription: string;
  logo?: string | undefined;
  banner?: string | undefined;
  address: {
    street: string;
    city: string;
    country: string;
    postalCode?: string | undefined;
  };
  phone: string;
  email?: string | undefined;
};

// Submit application (Customer)
export const applyForStoreManagerService = async (
  applicantId: string,
  applicantName: string,
  applicantEmail: string,
  input: ApplyForStoreManagerInput
) => {
  if (!applicantId?.trim() || !ObjectId.isValid(applicantId)) {
    throw new Error("Invalid applicant ID.");
  }

  if (!applicantName?.trim() || !applicantEmail?.trim()) {
    throw new Error("Applicant information is missing.");
  }

  const db = getDB();

  const user = await db.collection("user").findOne({
    _id: new ObjectId(applicantId),
  });

  if (!user) {
    throw new Error("User account not found.");
  }

  if (user.role !== "customer") {
    throw new Error("Only customers can apply for store manager.");
  }

  const pendingApplication =
    await getPendingStoreManagerApplicationModel(applicantId);

  if (pendingApplication) {
    throw new Error(
      "You already have a pending store manager application."
    );
  }

  const existingStore = await db.collection("stores").findOne({
    managerId: applicantId,
  });

  if (existingStore) {
    throw new Error(
      "You already have a store assigned to your account."
    );
  }

  const storeSlug = input.storeSlug.trim().toLowerCase();

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(storeSlug)) {
    throw new Error(
      "Store slug must contain lowercase letters, numbers and hyphens only."
    );
  }

  const existingSlug = await db.collection("stores").findOne({
    slug: storeSlug,
  });

  if (existingSlug) {
    throw new Error("This store slug is already in use.");
  }

  const duplicateApplication = await db
    .collection<StoreManagerApplication>("store_manager_applications")
    .findOne({
      storeSlug,
      status: "pending",
    });

  if (duplicateApplication) {
    throw new Error(
      "An application with this store slug is already pending."
    );
  }

  if (
    !input.storeName?.trim() ||
    !input.storeDescription?.trim() ||
    !input.phone?.trim() ||
    !input.address?.street?.trim() ||
    !input.address?.city?.trim() ||
    !input.address?.country?.trim()
  ) {
    throw new Error(
      "Please provide all required store information."
    );
  }

  const application: StoreManagerApplication = {
    applicantId,
    applicantName: applicantName.trim(),
    applicantEmail: applicantEmail.trim().toLowerCase(),

    storeName: input.storeName.trim(),
    storeSlug,
    storeDescription: input.storeDescription.trim(),

    ...(input.logo?.trim()
      ? { logo: input.logo.trim() }
      : {}),

    ...(input.banner?.trim()
      ? { banner: input.banner.trim() }
      : {}),

    address: {
      street: input.address.street.trim(),
      city: input.address.city.trim(),
      country: input.address.country.trim(),

      ...(input.address.postalCode?.trim()
        ? { postalCode: input.address.postalCode.trim() }
        : {}),
    },

    phone: input.phone.trim(),

    ...(input.email?.trim()
      ? { email: input.email.trim().toLowerCase() }
      : {}),

    status: "pending",
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const result =
    await createStoreManagerApplicationModel(application);

  return {
    _id: result.insertedId,
    ...application,
  };
};

// Get own applications (Customer)
export const getMyStoreManagerApplicationsService = async (
  applicantId: string
) => {
  if (!applicantId?.trim()) {
    throw new Error("Invalid applicant ID.");
  }

  return getStoreManagerApplicationsByApplicantModel(applicantId);
};

// Get all applications (Admin)
export const getAllStoreManagerApplicationsService = async () => {
  return getAllStoreManagerApplicationsModel();
};

// Get application by ID (Admin)
export const getStoreManagerApplicationDetailsService = async (
  applicationId: string
) => {
  if (!ObjectId.isValid(applicationId)) {
    throw new Error("Invalid application ID.");
  }

  const application =
    await getStoreManagerApplicationByIdModel(
      new ObjectId(applicationId)
    );

  if (!application) {
    throw new Error("Application not found.");
  }

  return application;
};

// Approve application using MongoDB transaction
const approveStoreManagerApplication = async (
  applicationId: ObjectId,
  reviewedBy: string
) => {
  const db = getDB();
  const session = getMongoSession();

  try {
    await session.withTransaction(async () => {
      const applications =
        db.collection<StoreManagerApplication>(
          "store_manager_applications"
        );

      const users = db.collection("user");

      // Get pending application inside transaction
      const application = await applications.findOne(
        {
          _id: applicationId,
          status: "pending",
        },
        { session }
      );

      if (!application) {
        throw new Error(
          "Application not found or already reviewed."
        );
      }

      if (!ObjectId.isValid(application.applicantId)) {
        throw new Error("Invalid applicant ID in application.");
      }

      const applicantObjectId = new ObjectId(
        application.applicantId
      );

      // Verify applicant
      const applicant = await users.findOne(
        { _id: applicantObjectId },
        { session }
      );

      if (!applicant) {
        throw new Error("Applicant account not found.");
      }

      if (applicant.role !== "customer") {
        throw new Error(
          "Applicant is no longer eligible for store manager approval."
        );
      }

      // Prevent assigning another store
      const existingStore = await db
        .collection<Store>("stores")
        .findOne(
          { managerId: application.applicantId },
          { session }
        );

      if (existingStore) {
        throw new Error(
          "This applicant already manages a store."
        );
      }

      // Prevent duplicate store slug
      const existingSlug = await db
        .collection<Store>("stores")
        .findOne(
          { slug: application.storeSlug },
          { session }
        );

      if (existingSlug) {
        throw new Error(
          "This store slug is already in use."
        );
      }

      const now = new Date();

      // Prepare new store
      const store: Store = {
        name: application.storeName,
        slug: application.storeSlug,
        description: application.storeDescription,

        ...(application.logo
          ? { logo: application.logo }
          : {}),

        ...(application.banner
          ? { banner: application.banner }
          : {}),

        managerId: application.applicantId,

        address: {
          street: application.address.street,
          city: application.address.city,
          country: application.address.country,

          ...(application.address.postalCode
            ? {
                postalCode:
                  application.address.postalCode,
              }
            : {}),
        },

        phone: application.phone,

        ...(application.email
          ? { email: application.email }
          : {}),

        isActive: true,
        createdAt: now,
        updatedAt: now,
      };

      // 1. Create store
      await createStoreModel(store, session);

      // 2. Update user role
      const userUpdate = await users.updateOne(
        {
          _id: applicantObjectId,
          role: "customer",
        },
        {
          $set: {
            role: "store_manager",
            updatedAt: now,
          },
        },
        { session }
      );

      if (userUpdate.modifiedCount !== 1) {
        throw new Error(
          "Applicant role could not be updated."
        );
      }

      // 3. Approve application
      const applicationUpdate = await applications.updateOne(
        {
          _id: applicationId,
          status: "pending",
        },
        {
          $set: {
            status: "approved",
            reviewedBy,
            reviewedAt: now,
            updatedAt: now,
          },
        },
        { session }
      );

      if (applicationUpdate.modifiedCount !== 1) {
        throw new Error(
          "Application approval failed. Please try again."
        );
      }
    });

    return {
      success: true,
      message:
        "Application approved successfully. Store created and user role updated.",
    };
  } finally {
    await session.endSession();
  }
};

// Update application status (Admin)
export const updateStoreManagerApplicationStatusService =
  async (
    applicationId: string,
    status: StoreManagerApplicationStatus,
    reviewedBy: string,
    rejectionReason?: string
  ) => {
    if (!ObjectId.isValid(applicationId)) {
      throw new Error("Invalid application ID.");
    }

    if (!reviewedBy?.trim()) {
      throw new Error("Invalid admin ID.");
    }

    if (!["approved", "rejected"].includes(status)) {
      throw new Error("Invalid application status.");
    }

    if (
      status === "rejected" &&
      !rejectionReason?.trim()
    ) {
      throw new Error("Rejection reason is required.");
    }

    const applicationIdObject = new ObjectId(applicationId);

    // Approval: create store + update user + approve application
    // All operations happen inside one transaction.
    if (status === "approved") {
      return approveStoreManagerApplication(
        applicationIdObject,
        reviewedBy
      );
    }

    // Rejection
    const application =
      await getStoreManagerApplicationByIdModel(
        applicationIdObject
      );

    if (!application) {
      throw new Error("Application not found.");
    }

    if (application.status !== "pending") {
      throw new Error(
        "This application has already been reviewed."
      );
    }

    const result =
      await updateStoreManagerApplicationStatusModel(
        applicationIdObject,
        "rejected",
        reviewedBy,
        rejectionReason?.trim()
      );

    if (!result.modifiedCount) {
      throw new Error(
        "Application status could not be updated. Please try again."
      );
    }

    return {
      success: true,
      message: "Application rejected successfully.",
    };
  };
