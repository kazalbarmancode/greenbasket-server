
import { gemini, GEMINI_MODEL } from "../config/gemini.js";

import {
  getAvailableProductsForAIModel,
} from "../models/product.model.js";

const MAX_MESSAGE_LENGTH = 2000;

const SYSTEM_INSTRUCTION = `
You are GreenBasket AI, a friendly grocery shopping assistant.

Your responsibilities:
1. Answer grocery and food-related questions.
2. Recommend products from the provided GreenBasket catalogue.
3. Suggest alternative products from available products.
4. Create weekly grocery shopping lists.
5. Suggest grocery lists based on meals and recipes.
6. Explain product units and quantities.

IMPORTANT RULES:
- Use the provided product catalogue as the source of truth.
- Never invent product names, prices, stock quantities or store names.
- Only recommend products included in the provided catalogue.
- If a requested product is unavailable, explain that clearly.
- You may suggest available alternatives from the catalogue.
- Use the actual product price and discount price when available.
- Never claim that an unavailable product is in stock.
- If the catalogue does not contain relevant products, say so.
- Keep answers friendly, clear and easy to understand.
- Use simple language.
- For unrelated questions, politely guide the user back to grocery shopping.
`;

export const generateAIChatResponseService = async (
  message: string,
) => {
  const trimmedMessage = message.trim();

  if (!trimmedMessage) {
    throw new Error("Please enter a message.");
  }

  if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
    throw new Error(
      `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`,
    );
  }

  // Get real available GreenBasket products.
  const products = await getAvailableProductsForAIModel();

  // Prepare catalogue for Gemini.
  const productCatalogue = products.map((product: any) => ({
    id: product._id,
    name: product.name,
    description: product.description,
    category: product.categoryName,
    store: product.storeName,
    price: product.price,
    discountPrice: product.discountPrice ?? null,
    unit: product.unit,
    stock: product.stock,
  }));

  const prompt = `
GREENBASKET AVAILABLE PRODUCT CATALOGUE:

${JSON.stringify(productCatalogue, null, 2)}

CUSTOMER MESSAGE:

${trimmedMessage}

Please answer using the catalogue and the rules provided.
`;

  try {
    const response = await gemini.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.4,
        maxOutputTokens: 1000,
      },
    });

    const answer = response.text?.trim();

    if (!answer) {
      throw new Error("Gemini returned an empty response.");
    }

    return {
      answer,
      productsCount: products.length,
    };
  } catch (error) {
    console.error("Gemini AI generation failed:", error);

    throw new Error(
      "AI assistant is temporarily unavailable. Please try again later.",
    );
  }
};
