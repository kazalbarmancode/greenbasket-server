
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
}
// Create Product
export const createProductModel = async (product: Product) => {
  const db = getDB();

  return await db.collection(COLLECTION).insertOne(product);
};

// Get Featured Products
export const getFeaturedProductsModel = async () => {
  const db = getDB();

  return await db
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
          storeName: "$store.name",
          categoryName: "$category.name",
          availability: {
            $gt: ["$stock", 0],
          },
        },
      },
    ])
    .toArray();
};

// Get All Products with Server-side Pagination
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
  } = params;

  const skip = (page - 1) * limit;

  const pipeline: any[] = [
    {
      $match: {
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
    {
      $unwind: {
        path: "$category",
        preserveNullAndEmptyArrays: true,
      },
    },
  ];

  const match: Record<string, any> = {};

  if (search?.trim()) {
    const safeSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = { $regex: safeSearch, $options: "i" };

    match.$or = [
      { name: regex },
      { slug: regex },
      { description: regex },
      { unit: regex },
      { "store.name": regex },
      { "category.name": regex },
    ];
  }

  if (category && category !== "all") {
    const safeCategory = category.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    match["category.name"] = {
      $regex: `^${safeCategory}$`,
      $options: "i",
    };
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    match.price = {};

    if (minPrice !== undefined) {
      match.price.$gte = minPrice;
    }

    if (maxPrice !== undefined) {
      match.price.$lte = maxPrice;
    }
  }

  if (inStockOnly) {
    match.stock = { $gt: 0 };
  }

  if (Object.keys(match).length > 0) {
    pipeline.push({ $match: match });
  }

  pipeline.push({
    $addFields: {
      effectivePrice: {
        $ifNull: ["$discountPrice", "$price"],
      },
    },
  });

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
