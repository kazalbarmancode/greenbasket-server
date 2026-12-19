
import type { ObjectId } from "mongodb";

export interface Store {
  _id?: ObjectId;

  name: string;
  slug: string;
  description: string;

  logo?: string;
  banner?: string;

  // Better Auth user ID of the assigned store manager
  managerId: string | null;

  address: {
    street: string;
    city: string;
    postalCode?: string;
    country: string;
  };

  phone: string;
  email?: string;

  isActive: boolean;

  createdAt: Date;
  updatedAt: Date;
}
