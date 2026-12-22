
import { ClientSession, ObjectId } from "mongodb";

import { getDB } from "../config/database.js";
import type { Product } from "../types/product.js";

const COLLECTION = "products";

export interface GetAllProductsParams {
  page: number;
  limit: number;
  search?: string | undefined;
  category?: string | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
  inStockOnly?: boolean | undefined;
  sortBy?: string | undefined;
  includeInactive?: boolean;
}

// Create Product
export const createProductModel = async (product: Product) => {
  const db = getDB();

  return db.collection<Product>(COLLECTION).insertOne(product);
};

// Get Featured Products
export const getFeaturedProductsModel = async () => {
  const db = getDB();

  return db
    .collection(COLLECTION)
    .aggregate([
      {
        $match: {
          isActive: true,
          isFeatured: true,
        },
      },
      {
        $lookup: {
          from: "stores",
          localField: "storeId",
          foreignField: "_id",
          as: "store",
        },
      },
      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "category",
        },
      },
      {
        $unwind: {
          path: "$store",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $match: {
          "store.isActive": true,
        },
      },

      {
        $unwind: {
          path: "$category",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $sort: {
          createdAt: -1,
        },
      },
      {
        $limit: 4,
      },
      {
        $project: {
          _id: 1,
          name: 1,
          slug: 1,
          description: 1,
          image: 1,
          price: 1,
          discountPrice: 1,
          unit: 1,
          stock: 1,
          isFeatured: 1,
          isActive: 1,
          storeName: "$store.name",
          categoryName: "$category.name",
          availability: {
            $gt: ["$stock", 0],
          },
        },
      },
    ])
    .toArray();
};// Get All Products
export const getAllProductsModel = async (
  params: GetAllProductsParams
) => {
  const db = getDB();

  const {
    page,
    limit,
    search,
    category,
    minPrice,
    maxPrice,
    inStockOnly,
    sortBy,
    includeInactive,
  } = params;

  const skip = (page - 1) * limit;

  const pipeline: any[] = [];

  // Public users see only active products.
  // Admin can request both active and inactive products.
  if (!includeInactive) {
    pipeline.push({
      $match: {
        isActive: true,
      },
    });
  }

  pipeline.push(
    {
      $lookup: {
        from: "stores",
        localField: "storeId",
        foreignField: "_id",
        as: "store",
      },
    },
    {
      $lookup: {
        from: "categories",
        localField: "categoryId",
        foreignField: "_id",
        as: "category",
      },
    },
    {
      $unwind: {
        path: "$store",
        preserveNullAndEmptyArrays: true,
      },
    },

    // Public users can only see products from active stores.
    // Admin can see products from inactive stores too.
    ...(includeInactive
      ? []
      : [
          {
            $match: {
              "store.isActive": true,
            },
          },
        ]),

    {
      $unwind: {
        path: "$category",
        preserveNullAndEmptyArrays: true,
      },
    }
  );

  const match: Record<string, any> = {};

  // Search
  if (search?.trim()) {
    const safeSearch = search
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const regex = {
      $regex: safeSearch,
      $options: "i",
    };

    match.$or = [
      { name: regex },
      { slug: regex },
      { description: regex },
      { unit: regex },
      { "store.name": regex },
      { "category.name": regex },
    ];
  }

  // Category filter
  if (category && category !== "all") {
    const safeCategory = category.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    match["category.name"] = {
      $regex: `^${safeCategory}$`,
      $options: "i",
    };
  }

  // Price filter
  if (minPrice !== undefined || maxPrice !== undefined) {
    match.price = {};

    if (minPrice !== undefined) {
      match.price.$gte = minPrice;
    }

    if (maxPrice !== undefined) {
      match.price.$lte = maxPrice;
    }
  }

  // Stock filter
  if (inStockOnly) {
    match.stock = {
      $gt: 0,
    };
  }

  if (Object.keys(match).length > 0) {
    pipeline.push({
      $match: match,
    });
  }

  // Calculate effective price
  pipeline.push({
    $addFields: {
      effectivePrice: {
        $ifNull: ["$discountPrice", "$price"],
      },
    },
  });

  // Sorting
  let sort: Record<string, 1 | -1> = {
    createdAt: -1,
  };

  switch (sortBy) {
    case "price-low":
      sort = { effectivePrice: 1 };
      break;

    case "price-high":
      sort = { effectivePrice: -1 };
      break;

    case "name-asc":
      sort = { name: 1 };
      break;

    case "newest":
    default:
      sort = { createdAt: -1 };
      break;
  }

  // Pagination and total count
  pipeline.push({
    $facet: {
      products: [
        { $sort: sort },
        { $skip: skip },
        { $limit: limit },
        {
          $project: {
            _id: 1,
            name: 1,
            slug: 1,
            description: 1,
            image: 1,
            price: 1,
            discountPrice: 1,
            unit: 1,
            stock: 1,
            isActive: 1,
            isFeatured: 1,
            createdAt: 1,
            storeName: "$store.name",
            categoryName: "$category.name",
            availability: {
              $gt: ["$stock", 0],
            },
          },
        },
      ],
      metadata: [
        { $count: "total" },
      ],
    },
  });

  const [result] = await db
    .collection(COLLECTION)
    .aggregate(pipeline)
    .toArray();

  const total = result?.metadata?.[0]?.total ?? 0;

  return {
    products: result?.products ?? [],
    total,
  };
};
// Get Product Details By Slug
export const getProductBySlugModel = async (slug: string) => {
  const db = getDB();

  const products = await db
    .collection(COLLECTION)
    .aggregate([
      {
        $match: {
          slug,
          isActive: true,
        },
      },
      {
        $lookup: {
          from: "stores",
          localField: "storeId",
          foreignField: "_id",
          as: "store",
        },
      },
      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "category",
        },
      },
      {
        $unwind: {
          path: "$store",
          preserveNullAndEmptyArrays: true,
        },
      },

      // Only show products from active stores
      {
        $match: {
          "store.isActive": true,
        },
      },

      {
        $unwind: {
          path: "$category",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 1,
          name: 1,
          slug: 1,
          description: 1,
          image: 1,
          price: 1,
          discountPrice: 1,
          unit: 1,
          stock: 1,
          isFeatured: 1,
          isActive: 1,
          createdAt: 1,
          storeName: "$store.name",
          categoryName: "$category.name",
          availability: {
            $gt: ["$stock", 0],
          },
        },
      },
    ])
    .toArray();

  return products[0] ?? null;
};
// Get Product By ID (Admin)
export const getProductByIdModel = async (
  productId: ObjectId
) => {
  const db = getDB();

  return db.collection<Product>(COLLECTION).findOne({
    _id: productId,
  });
};

// Update Product (Admin)
export const updateProductModel = async (
  productId: ObjectId,
  updateData: Partial<Product>
) => {
  const db = getDB();

  return db.collection<Product>(COLLECTION).updateOne(
    {
      _id: productId,
    },
    {
      $set: {
        ...updateData,
        updatedAt: new Date(),
      },
    }
  );
};
// Get Products By Store ID (Store Manager)
export const getProductsByStoreModel = async (
  storeId: ObjectId,
  includeInactive = true
) => {
  const db = getDB();

  const match: Record<string, unknown> = {
    storeId,
  };

  if (!includeInactive) {
    match.isActive = true;
  }

  return db
    .collection<Product>(COLLECTION)
    .aggregate([
      // Filter products belonging to manager's store
      {
        $match: match,
      },

      // Join categories collection
      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "category",
        },
      },

      // Join stores collection
      {
        $lookup: {
          from: "stores",
          localField: "storeId",
          foreignField: "_id",
          as: "store",
        },
      },

      // Convert category array into object
      {
        $unwind: {
          path: "$category",
          preserveNullAndEmptyArrays: true,
        },
      },

      // Convert store array into object
      {
        $unwind: {
          path: "$store",
          preserveNullAndEmptyArrays: true,
        },
      },

      // Latest products first
      {
        $sort: {
          createdAt: -1,
        },
      },

      // Return product information with category and store names
      {
        $project: {
          _id: 1,
          name: 1,
          slug: 1,
          description: 1,
          image: 1,

          categoryId: 1,
          storeId: 1,

          categoryName: {
            $ifNull: ["$category.name", "Uncategorized"],
          },

          storeName: "$store.name",

          price: 1,
          discountPrice: 1,
          unit: 1,
          stock: 1,

          isActive: 1,
          isFeatured: 1,

          createdAt: 1,
          updatedAt: 1,

          availability: {
            $gt: ["$stock", 0],
          },
        },
      },
    ])
    .toArray();
};

// Get Product By ID And Store ID (Store Manager)
export const getProductByStoreModel = async (
  productId: ObjectId,
  storeId: ObjectId
) => {
  const db = getDB();

  return db.collection<Product>(COLLECTION).findOne({
    _id: productId,
    storeId,
  });
};
export const getProductsByIdsModel = async (
  productIds: ObjectId[],
  session?: ClientSession
) => {
  const db = getDB();

  return db
    .collection<Product>(COLLECTION)
    .find(
      {
        _id: { $in: productIds },
      },
      {
        ...(session ? { session } : {}),
      }
    )
    .toArray();
};

// Update Product Stock (Checkout)
export const updateProductStockModel = async (
  productId: ObjectId,
  quantity: number,
  session?: ClientSession
) => {
  const db = getDB();

  return db.collection<Product>(COLLECTION).updateOne(
    {
      _id: productId,
      isActive: true,
      stock: { $gte: quantity },
    },
    {
      $inc: {
        stock: -quantity,
      },
      $set: {
        updatedAt: new Date(),
      },
    },
    {
      ...(session ? { session } : {}),
    }
  );
};

// Restore Product Stock (Stripe Payment Failed / Expired)
export const restoreProductStockModel = async (
  productId: ObjectId,
  quantity: number,
  session?: ClientSession
) => {
  const db = getDB();

  return db.collection<Product>(COLLECTION).updateOne(
    {
      _id: productId,
    },
    {
      $inc: {
        stock: quantity,
      },
      $set: {
        updatedAt: new Date(),
      },
    },
    {
      ...(session ? { session } : {}),
    }
  );
};
// Update Manager Product (Only Own Store)
export const updateManagerProductModel = async (
  productId: ObjectId,
  storeId: ObjectId,
  updateData: Partial<Product>,
) => {
  const db = getDB();

  const result = await db.collection<Product>(COLLECTION).updateOne(
    {
      _id: productId,
      storeId,
    },
    {
      $set: {
        ...updateData,
        updatedAt: new Date(),
      },
    },
  );

  if (result.matchedCount === 0) {
    return null;
  }

  return db.collection<Product>(COLLECTION).findOne({
    _id: productId,
    storeId,
  });
};

// Get Available Product Catalogue For AI Assistant
export const getAvailableProductsForAIModel = async (
  search?: string,
) => {
  const db = getDB();

  const pipeline: any[] = [
    {
      $match: {
        isActive: true,
        stock: { $gt: 0 },
      },
    },
    {
      $lookup: {
        from: "stores",
        localField: "storeId",
        foreignField: "_id",
        as: "store",
      },
    },
    {
      $unwind: "$store",
    },
    {
      $match: {
        "store.isActive": true,
      },
    },
    {
      $lookup: {
        from: "categories",
        localField: "categoryId",
        foreignField: "_id",
        as: "category",
      },
    },
    {
      $unwind: {
        path: "$category",
        preserveNullAndEmptyArrays: true,
      },
    },
  ];

  // Optional product search
  if (search?.trim()) {
    const safeSearch = search
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    pipeline.push({
      $match: {
        $or: [
          { name: { $regex: safeSearch, $options: "i" } },
          { description: { $regex: safeSearch, $options: "i" } },
          { "category.name": { $regex: safeSearch, $options: "i" } },
        ],
      },
    });
  }

  pipeline.push(
    {
      $sort: {
        createdAt: -1,
      },
    },
    {
      $limit: 50,
    },
    {
      $project: {
        _id: { $toString: "$_id" },
        name: 1,
        description: 1,
        image: 1,
        price: 1,
        discountPrice: 1,
        unit: 1,
        stock: 1,
        categoryName: {
          $ifNull: ["$category.name", "Uncategorized"],
        },
        storeName: "$store.name",
      },
    },
  );

  return db
    .collection(COLLECTION)
    .aggregate(pipeline)
    .toArray();
};
