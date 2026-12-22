
import { ClientSession, ObjectId } from "mongodb";
import { getDB } from "../config/database.js";
import type { Store } from "../types/store.js";

const COLLECTION = "stores";
// Create Store
export const createStoreModel = async (
  store: Store,
  session?: ClientSession
) => {
  const db = getDB();

  return db.collection<Store>(COLLECTION).insertOne(
    store,
    session ? { session } : {}
  );
};

// Get All Stores
export const getAllStoresModel = async () => {
  const db = getDB();

  return db.collection<Store>(COLLECTION)
    .find()
    .sort({ createdAt: -1 })
    .toArray();
};

// Get Active Stores
export const getActiveStoresModel = async () => {
  const db = getDB();

  return db.collection<Store>(COLLECTION)
    .find({ isActive: true })
    .sort({ createdAt: -1 })
    .toArray();
};
// Get Store By ID
export const getStoreByIdModel = async (
  storeId: ObjectId,
  session?: ClientSession
) => {
  const db = getDB();

  return db.collection<Store>(COLLECTION).findOne(
    {
      _id: storeId,
    },
    {
      ...(session ? { session } : {}),
    }
  );
};
// Get Store By Manager
export const getStoreByManagerModel = async (managerId: string) => {
  const db = getDB();

  return db.collection<Store>(COLLECTION).findOne({
    managerId,
  });
};
// Update Store
export const updateStoreModel = async (
  storeId: ObjectId,
  updateData: Partial<Store>
) => {
  const db = getDB();

  return db.collection<Store>(COLLECTION).updateOne(
    { _id: storeId },
    {
      $set: {
        ...updateData,
        updatedAt: new Date(),
      },
    }
  );
};

// Deactivate Store
export const deactivateStoreModel = async (storeId: ObjectId) => {
  const db = getDB();

  return db.collection<Store>(COLLECTION).updateOne(
    { _id: storeId },
    {
      $set: {
        isActive: false,
        updatedAt: new Date(),
      },
    }
  );
};
// Activate store
export const activateStoreModel = async (storeId: ObjectId) => {
  return getDB()
    .collection<Store>(COLLECTION)
    .updateOne(
      { _id: storeId },
      {
        $set: {
          isActive: true,
          updatedAt: new Date(),
        },
      }
    );
};
// Update own store by manager
export const updateStoreByManagerModel = async (
  managerId: string,
  updateData: Partial<Store>
) => {
  const db = getDB();

  return db.collection<Store>(COLLECTION).updateOne(
    { managerId },
    {
      $set: {
        ...updateData,
        updatedAt: new Date(),
      },
    }
  );
};