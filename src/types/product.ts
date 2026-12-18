
import type { ObjectId } from "mongodb";

export interface Product {
  _id?: ObjectId;

  name: string;
  slug: string;
  description: string;

  image: string;

  categoryId: ObjectId;
  storeId: ObjectId;

  price: number;
  discountPrice?: number | null;

  unit: string;

  stock: number;

  isActive: boolean;
  isFeatured: boolean;

  createdAt: Date;
  updatedAt: Date;
}

export interface FeaturedProductResponse {
  _id: ObjectId;
  name: string;
  slug: string;
  description: string;
  image: string;

  storeName: string;
  categoryName: string;

  price: number;
  discountPrice: number | null;

  unit: string;
  stock: number;
  availability: boolean;
}
