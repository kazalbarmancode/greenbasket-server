
import { getActiveCategoriesModel } from "../models/category.model.js";

// Get Active Categories
export const getActiveCategoriesService = async () => {
  const categories = await getActiveCategoriesModel();

  return categories;
};
