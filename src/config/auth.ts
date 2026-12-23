
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { getDB } from "./database.js";

const createBetterAuth = () => {
  console.log("Google OAuth Config:", {
    clientIdLoaded: Boolean(process.env.GOOGLE_CLIENT_ID),
    clientSecretLoaded: Boolean(process.env.GOOGLE_CLIENT_SECRET),
  });

  return betterAuth({
    database: mongodbAdapter(getDB()),

    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,

    trustedOrigins: [
      "http://localhost:3000",
      "https://greenbasket-client-chi.vercel.app",
      process.env.CLIENT_URL,
    ].filter((origin): origin is string => Boolean(origin)),

    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },

    // Account Linking
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ["google"],
      },
    },

    // Google Login
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID as string,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        prompt: "select_account",
      },
    },

    // Cookie Configuration
    advanced: {
      defaultCookieAttributes: {
        sameSite: "none",
        secure: true,
        httpOnly: true,
      },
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
