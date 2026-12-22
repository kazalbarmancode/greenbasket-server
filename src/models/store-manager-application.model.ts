
import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";

import type {
  StoreManagerApplication,
  StoreManagerApplicationStatus,
} from "../types/store-manager-application.js";

const COLLECTION = "store_manager_applications";

// Create application
export const createStoreManagerApplicationModel = async (
  application: StoreManagerApplication
) => {
  const db = getDB();

  return db
    .collection<StoreManagerApplication>(COLLECTION)
    .insertOne(application);
};

// Get all applications (Admin)
export const getAllStoreManagerApplicationsModel = async () => {
  const db = getDB();

  return db
    .collection<StoreManagerApplication>(COLLECTION)
    .find()
    .sort({ createdAt: -1 })
    .toArray();
};

// Get application by ID
export const getStoreManagerApplicationByIdModel = async (
  applicationId: ObjectId
) => {
  const db = getDB();

  return db
    .collection<StoreManagerApplication>(COLLECTION)
    .findOne({ _id: applicationId });
};

// Get applications by applicant
export const getStoreManagerApplicationsByApplicantModel = async (
  applicantId: string
) => {
  const db = getDB();

  return db
    .collection<StoreManagerApplication>(COLLECTION)
    .find({ applicantId })
    .sort({ createdAt: -1 })
    .toArray();
};

// Get pending application by applicant
export const getPendingStoreManagerApplicationModel = async (
  applicantId: string
) => {
  const db = getDB();

  return db
    .collection<StoreManagerApplication>(COLLECTION)
    .findOne({
      applicantId,
      status: "pending",
    });
};

// Update application status
export const updateStoreManagerApplicationStatusModel = async (
  applicationId: ObjectId,
  status: StoreManagerApplicationStatus,
  reviewedBy: string,
  rejectionReason?: string
) => {
  const db = getDB();

  return db
    .collection<StoreManagerApplication>(COLLECTION)
    .updateOne(
      {
        _id: applicationId,
        status: "pending",
      },
      {
        $set: {
          status,
          reviewedBy,
          reviewedAt: new Date(),
          updatedAt: new Date(),
          ...(rejectionReason !== undefined
            ? { rejectionReason }
            : {}),
        },
      }
    );
};
