
import type { ObjectId } from "mongodb";

export interface Category {
  _id?: ObjectId;

  name: string;
  slug: string;
  description: string;
  image: string;

  // null means this is a main category
  parentCategoryId: ObjectId | null;

  isActive: boolean;
  sortOrder: number;

  createdAt: Date;
  updatedAt: Date;
}
