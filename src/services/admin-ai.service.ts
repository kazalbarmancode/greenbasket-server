import { gemini, GEMINI_MODEL } from "../config/gemini.js";
import { getDB } from "../config/database.js";

const MAX_MESSAGE_LENGTH = 2000;

const SYSTEM_INSTRUCTION = `
You are GreenBasket Admin AI, an intelligent business analytics assistant
for the GreenBasket grocery marketplace.

Your responsibilities:
1. Explain overall platform statistics.
2. Analyze users, customers, and store managers.
3. Analyze stores and their active/inactive status.
4. Analyze products, inventory, and stock.
5. Analyze order statuses and order trends.
6. Explain payment statuses and revenue.
7. Help the administrator understand business performance.
8. Give practical, data-based business suggestions.

IMPORTANT RULES:
- You are assisting an authorized GreenBasket administrator.
- Use ONLY the business analytics data provided in the prompt.
- Never invent numbers, users, stores, products, orders, or revenue.
- Never claim to have accessed individual user profiles.
- Never reveal passwords, emails, phone numbers, addresses, or private customer information.
- Never execute or suggest that you have executed database changes.
- You are READ-ONLY. You cannot create, update, block, unblock, or delete anything.
- Revenue must be interpreted using the supplied paid-order revenue data.
- Clearly distinguish total orders from paid orders.
- If a statistic is unavailable, say that the information is not available.
- If a question requires individual records or detailed information not provided,
  explain that limitation.
- Do not pretend to know daily, weekly, or monthly trends when only lifetime
  statistics are provided.
- Keep answers friendly, professional, clear, and concise.
- Use simple language and formatted lists when helpful.
- For unrelated questions, politely guide the administrator back to GreenBasket
  business management.
`;

interface CountByValue {
  _id: string | null;
  count: number;
}

interface UserAnalytics {
  total: number;
  admins: number;
  customers: number;
  storeManagers: number;
  blocked: number;
  unblocked: number;
}

interface StoreAnalytics {
  total: number;
  active: number;
  inactive: number;
}

interface CategoryAnalytics {
  total: number;
  active: number;
  inactive: number;
}

interface ProductAnalytics {
  total: number;
  active: number;
  inactive: number;
  outOfStock: number;
  totalStock: number;
}

interface OrderAnalytics {
  total: number;
  revenue: number;
  paidOrders: number;
  orderStatuses: CountByValue[];
  paymentStatuses: CountByValue[];
}

const getUserAnalytics = async (): Promise<UserAnalytics> => {
  const db = getDB();

  const users = await db.collection("user").aggregate<{
    total: number;
    admins: number;
    customers: number;
    storeManagers: number;
    blocked: number;
    unblocked: number;
  }>([
    {
      $group: {
        _id: null,
        total: { $sum: 1 },

        admins: {
          $sum: {
            $cond: [{ $eq: ["$role", "admin"] }, 1, 0],
          },
        },

        customers: {
          $sum: {
            $cond: [{ $eq: ["$role", "customer"] }, 1, 0],
          },
        },

        storeManagers: {
          $sum: {
            $cond: [{ $eq: ["$role", "store_manager"] }, 1, 0],
          },
        },

        blocked: {
          $sum: {
            $cond: [{ $eq: ["$isBlocked", true] }, 1, 0],
          },
        },

        unblocked: {
          $sum: {
            $cond: [{ $ne: ["$isBlocked", true] }, 1, 0],
          },
        },
      },
    },
  ]).toArray();

  return (
    users[0] ?? {
      total: 0,
      admins: 0,
      customers: 0,
      storeManagers: 0,
      blocked: 0,
      unblocked: 0,
    }
  );
};

const getStoreAnalytics = async (): Promise<StoreAnalytics> => {
  const db = getDB();

  const stores = await db.collection("stores").aggregate<{
    total: number;
    active: number;
    inactive: number;
  }>([
    {
      $group: {
        _id: null,
        total: { $sum: 1 },

        active: {
          $sum: {
            $cond: [{ $eq: ["$isActive", true] }, 1, 0],
          },
        },

        inactive: {
          $sum: {
            $cond: [{ $eq: ["$isActive", true] }, 0, 1],
          },
        },
      },
    },
  ]).toArray();

  return (
    stores[0] ?? {
      total: 0,
      active: 0,
      inactive: 0,
    }
  );
};

const getCategoryAnalytics = async (): Promise<CategoryAnalytics> => {
  const db = getDB();

  const categories = await db.collection("categories").aggregate<{
    total: number;
    active: number;
    inactive: number;
  }>([
    {
      $group: {
        _id: null,
        total: { $sum: 1 },

        active: {
          $sum: {
            $cond: [{ $eq: ["$isActive", true] }, 1, 0],
          },
        },

        inactive: {
          $sum: {
            $cond: [{ $eq: ["$isActive", true] }, 0, 1],
          },
        },
      },
    },
  ]).toArray();

  return (
    categories[0] ?? {
      total: 0,
      active: 0,
      inactive: 0,
    }
  );
};

const getProductAnalytics = async (): Promise<ProductAnalytics> => {
  const db = getDB();

  const products = await db.collection("products").aggregate<{
    total: number;
    active: number;
    inactive: number;
    outOfStock: number;
    totalStock: number;
  }>([
    {
      $group: {
        _id: null,
        total: { $sum: 1 },

        active: {
          $sum: {
            $cond: [{ $eq: ["$isActive", true] }, 1, 0],
          },
        },

        inactive: {
          $sum: {
            $cond: [{ $eq: ["$isActive", true] }, 0, 1],
          },
        },

        outOfStock: {
          $sum: {
            $cond: [{ $lte: [{ $ifNull: ["$stock", 0] }, 0] }, 1, 0],
          },
        },

        totalStock: {
          $sum: {
            $ifNull: ["$stock", 0],
          },
        },
      },
    },
  ]).toArray();

  return (
    products[0] ?? {
      total: 0,
      active: 0,
      inactive: 0,
      outOfStock: 0,
      totalStock: 0,
    }
  );
};

const getGroupedCounts = async (
  collectionName: string,
  fieldName: string
): Promise<CountByValue[]> => {
  const db = getDB();

  return db.collection(collectionName).aggregate<CountByValue>([
    {
      $group: {
        _id: {
          $ifNull: [`$${fieldName}`, "unknown"],
        },
        count: { $sum: 1 },
      },
    },
    {
      $sort: { count: -1 },
    },
  ]).toArray();
};

const getOrderAnalytics = async (): Promise<OrderAnalytics> => {
  const db = getDB();

  const orders = await db.collection("orders").aggregate<{
    total: number;
    revenue: number;
    paidOrders: number;
  }>([
    {
      $group: {
        _id: null,
        total: { $sum: 1 },

        paidOrders: {
          $sum: {
            $cond: [{ $eq: ["$paymentStatus", "paid"] }, 1, 0],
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
      },
    },
  ]).toArray();

  const [orderStatuses, paymentStatuses] = await Promise.all([
    getGroupedCounts("orders", "orderStatus"),
    getGroupedCounts("orders", "paymentStatus"),
  ]);

  return {
    total: orders[0]?.total ?? 0,
    revenue: orders[0]?.revenue ?? 0,
    paidOrders: orders[0]?.paidOrders ?? 0,
    orderStatuses,
    paymentStatuses,
  };
};

// Get read-only platform analytics for Admin AI.
const getAdminBusinessAnalytics = async () => {
  const [
    users,
    stores,
    categories,
    products,
    orders,
  ] = await Promise.all([
    getUserAnalytics(),
    getStoreAnalytics(),
    getCategoryAnalytics(),
    getProductAnalytics(),
    getOrderAnalytics(),
  ]);

  return {
    reportType: "Lifetime platform analytics",
    generatedAt: new Date().toISOString(),

    users,
    stores,
    categories,
    products,
    orders,
  };
};

// Generate Admin AI response.
export const generateAdminAIResponseService = async (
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
    // Collect only authorized, read-only business statistics.
    const analytics = await getAdminBusinessAnalytics();

    const prompt = `
GREENBASKET PLATFORM BUSINESS ANALYTICS:

${JSON.stringify(analytics, null, 2)}

ADMIN MESSAGE:

${trimmedMessage}

Answer the administrator using only the supplied analytics.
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
    };
  } catch (error) {
    console.error("Admin AI generation failed:", error);

    throw new Error(
      "Admin AI assistant is temporarily unavailable. Please try again later."
    );
  }
};