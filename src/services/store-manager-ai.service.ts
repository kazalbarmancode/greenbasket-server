
import { ObjectId } from "mongodb";

import { gemini, GEMINI_MODEL } from "../config/gemini.js";
import { getDB } from "../config/database.js";
import { getStoreByManagerModel } from "../models/store.model.js";

const MAX_MESSAGE_LENGTH = 2000;
const LOW_STOCK_THRESHOLD = 5;

const SYSTEM_INSTRUCTION = `
You are GreenBasket Store Manager AI, a business analytics assistant
for an authorized GreenBasket store manager.

Your responsibilities:
1. Explain the manager's assigned store information.
2. Analyze products and inventory.
3. Identify low-stock and out-of-stock products.
4. Analyze orders and order statuses.
5. Explain store sales and paid revenue.
6. Analyze payment statuses and payment methods.
7. Provide practical inventory and business suggestions.

IMPORTANT SECURITY RULES:
- You can access ONLY the assigned store's aggregated analytics.
- Never request or reveal another store's information.
- Use ONLY the analytics provided in the prompt.
- Never invent products, orders, stock, sales, or revenue.
- Never reveal customer names, phone numbers, addresses, emails,
  customer IDs, or individual customer records.
- Never reveal Stripe IDs or payment credentials.
- You are READ-ONLY.
- Never create, update, delete, activate, or deactivate anything.
- Never change order status or process refunds.
- Revenue must be calculated only from paid orders.
- Clearly distinguish total orders from paid orders.
- Do not claim daily, weekly, or monthly trends when only lifetime
  analytics are provided.
- If information is unavailable, explain that limitation.
- Keep answers friendly, professional, and concise.
- Use simple language and formatted lists when helpful.
- For unrelated questions, guide the manager back to store management.
`;

interface CountByValue {
  _id: string | null;
  count: number;
}

interface StoreAnalytics {
  name: string;
  city: string;
  isActive: boolean;
}

interface ProductAnalytics {
  total: number;
  active: number;
  inactive: number;
  outOfStock: number;
  lowStock: number;
  totalStock: number;
}

interface OrderAnalytics {
  total: number;
  paidOrders: number;
  revenue: number;
  orderStatuses: CountByValue[];
  paymentStatuses: CountByValue[];
  paymentMethods: CountByValue[];
  totalItemsSold: number;
}

interface TopSellingProduct {
  productName: string;
  quantitySold: number;
  revenue: number;
}

// Get assigned store information.
const getManagerStore = async (managerId: string) => {
  const store = await getStoreByManagerModel(managerId);

  if (!store || !store._id) {
    throw new Error(
      "No store is assigned to this manager."
    );
  }

  return store;
};

// Get only this store's product analytics.
const getProductAnalytics = async (
  storeId: ObjectId
): Promise<ProductAnalytics> => {
  const db = getDB();

  const products = await db.collection("products")
    .aggregate<ProductAnalytics>([
      {
        $match: {
          storeId,
        },
      },
      {
        $group: {
          _id: null,

          total: {
            $sum: 1,
          },

          active: {
            $sum: {
              $cond: [
                { $eq: ["$isActive", true] },
                1,
                0,
              ],
            },
          },

          inactive: {
            $sum: {
              $cond: [
                { $eq: ["$isActive", true] },
                0,
                1,
              ],
            },
          },

          outOfStock: {
            $sum: {
              $cond: [
                {
                  $lte: [
                    { $ifNull: ["$stock", 0] },
                    0,
                  ],
                },
                1,
                0,
              ],
            },
          },

          lowStock: {
            $sum: {
              $cond: [
                {
                  $and: [
                    {
                      $gt: [
                        { $ifNull: ["$stock", 0] },
                        0,
                      ],
                    },
                    {
                      $lte: [
                        "$stock",
                        LOW_STOCK_THRESHOLD,
                      ],
                    },
                  ],
                },
                1,
                0,
              ],
            },
          },

          totalStock: {
            $sum: {
              $ifNull: ["$stock", 0],
            },
          },
        },
      },
    ])
    .toArray();

  return products[0] ?? {
    total: 0,
    active: 0,
    inactive: 0,
    outOfStock: 0,
    lowStock: 0,
    totalStock: 0,
  };
};

// Get grouped order/payment counts for this store.
const getGroupedCounts = async (
  storeId: ObjectId,
  fieldName: string
): Promise<CountByValue[]> => {
  const db = getDB();

  return db.collection("orders")
    .aggregate<CountByValue>([
      {
        $match: {
          storeId,
        },
      },
      {
        $group: {
          _id: {
            $ifNull: [
              `$${fieldName}`,
              "unknown",
            ],
          },
          count: {
            $sum: 1,
          },
        },
      },
      {
        $sort: {
          count: -1,
        },
      },
    ])
    .toArray();
};

// Get top-selling products from paid orders only.
const getTopSellingProducts = async (
  storeId: ObjectId
): Promise<TopSellingProduct[]> => {
  const db = getDB();

  return db.collection("orders")
    .aggregate<TopSellingProduct>([
      {
        $match: {
          storeId,
          paymentStatus: "paid",
        },
      },
      {
        $unwind: "$items",
      },
      {
        $group: {
          _id: "$items.productName",

          quantitySold: {
            $sum: "$items.quantity",
          },

          revenue: {
            $sum: "$items.subtotal",
          },
        },
      },
      {
        $project: {
          _id: 0,
          productName: "$_id",
          quantitySold: 1,
          revenue: 1,
        },
      },
      {
        $sort: {
          quantitySold: -1,
        },
      },
      {
        $limit: 5,
      },
    ])
    .toArray();
};

// Get order analytics for this store only.
const getOrderAnalytics = async (
  storeId: ObjectId
): Promise<OrderAnalytics> => {
  const db = getDB();

  const orders = await db.collection("orders")
    .aggregate<{
      total: number;
      paidOrders: number;
      revenue: number;
      totalItemsSold: number;
    }>([
      {
        $match: {
          storeId,
        },
      },
      {
        $group: {
          _id: null,

          total: {
            $sum: 1,
          },

          paidOrders: {
            $sum: {
              $cond: [
                { $eq: ["$paymentStatus", "paid"] },
                1,
                0,
              ],
            },
          },

          revenue: {
            $sum: {
              $cond: [
                { $eq: ["$paymentStatus", "paid"] },
                { $ifNull: ["$totalAmount", 0] },
                0,
              ],
            },
          },

          totalItemsSold: {
            $sum: {
              $cond: [
                { $eq: ["$paymentStatus", "paid"] },
                {
                  $reduce: {
                    input: {
                      $ifNull: ["$items", []],
                    },
                    initialValue: 0,
                    in: {
                      $add: [
                        "$$value",
                        {
                          $ifNull: [
                            "$$this.quantity",
                            0,
                          ],
                        },
                      ],
                    },
                  },
                },
                0,
              ],
            },
          },
        },
      },
    ])
    .toArray();

  const [
    orderStatuses,
    paymentStatuses,
    paymentMethods,
  ] = await Promise.all([
    getGroupedCounts(storeId, "orderStatus"),
    getGroupedCounts(storeId, "paymentStatus"),
    getGroupedCounts(storeId, "paymentMethod"),
  ]);

  return {
    total: orders[0]?.total ?? 0,
    paidOrders: orders[0]?.paidOrders ?? 0,
    revenue: orders[0]?.revenue ?? 0,
    totalItemsSold: orders[0]?.totalItemsSold ?? 0,
    orderStatuses,
    paymentStatuses,
    paymentMethods,
  };
};

// Collect assigned store analytics.
const getStoreBusinessAnalytics = async (
  managerId: string
) => {
  const store = await getManagerStore(managerId);

  const storeId = store._id!;

  const [
    products,
    orders,
    topSellingProducts,
  ] = await Promise.all([
    getProductAnalytics(storeId),
    getOrderAnalytics(storeId),
    getTopSellingProducts(storeId),
  ]);

  const storeInfo: StoreAnalytics = {
    name: store.name,
    city: store.address.city,
    isActive: store.isActive,
  };

  return {
    reportType: "Assigned store lifetime analytics",
    generatedAt: new Date().toISOString(),
    store: storeInfo,
    products,
    orders,
    topSellingProducts,
    lowStockThreshold: LOW_STOCK_THRESHOLD,
  };
};

// Generate Store Manager AI response.
export const generateStoreManagerAIResponseService = async (
  managerId: string,
  message: string
) => {
  const trimmedMessage = message.trim();

  if (!trimmedMessage) {
    throw new Error("Please enter a message.");
  }

  if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
    throw new Error(
      `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`
    );
  }

  try {
    // Never accept storeId from the client.
    // Always identify the assigned store using the authenticated manager.
    const analytics = await getStoreBusinessAnalytics(managerId);

    const prompt = `
GREENBASKET ASSIGNED STORE BUSINESS ANALYTICS:

${JSON.stringify(analytics, null, 2)}

STORE MANAGER MESSAGE:

${trimmedMessage}

Answer using only the supplied assigned-store analytics.
Do not invent missing information.
`;

    const response = await gemini.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.3,
        maxOutputTokens: 1500,
      },
    });

    const answer = response.text?.trim();

    if (!answer) {
      throw new Error("Gemini returned an empty response.");
    }

    return {
      answer,
      analyticsGeneratedAt: analytics.generatedAt,
      storeName: analytics.store.name,
    };
  } catch (error) {
    console.error(
      "Store Manager AI generation failed:",
      error
    );

    throw new Error(
      "Store Manager AI assistant is temporarily unavailable. Please try again later."
    );
  }
};
