
import type { ObjectId } from "mongodb";

export type StoreManagerApplicationStatus =
  | "pending"
  | "approved"
  | "rejected";

export interface StoreManagerApplication {
  _id?: ObjectId;

  applicantId: string;
  applicantName: string;
  applicantEmail: string;

  storeName: string;
  storeSlug: string;
  storeDescription: string;

  logo?: string;
  banner?: string;

  address: {
    street: string;
    city: string;
    country: string;
    postalCode?: string;
  };

  phone: string;
  email?: string;

  status: StoreManagerApplicationStatus;

  rejectionReason?: string;

  reviewedBy?: string;
  reviewedAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}
