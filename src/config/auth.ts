
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { getDB } from "./database.js";

const createBetterAuth = () => {
  return betterAuth({
    database: mongodbAdapter(getDB()),

    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,

    trustedOrigins: [
      process.env.CLIENT_URL || "http://localhost:3000",
    ],

    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },

    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "customer",
          input: false,
        },
      },
    },
  });
};

type AuthInstance = ReturnType<typeof createBetterAuth>;

let authInstance: AuthInstance | null = null;

export const initializeAuth = () => {
  if (!authInstance) {
    authInstance = createBetterAuth();
  }

  return authInstance;
};

export const getAuth = () => {
  if (!authInstance) {
    throw new Error(
      "Better Auth is not initialized. Connect MongoDB first."
    );
  }

  return authInstance;
};
