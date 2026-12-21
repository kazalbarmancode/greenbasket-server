
import jwt, { type SignOptions } from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is missing from environment variables");
}

export interface AccessTokenPayload {
  sub: string;
}

export const signAccessToken = (userId: string): string => {
  const options: SignOptions = {
    expiresIn: "15m",
    issuer: "greenbasket-api",
    audience: "greenbasket-client",
  };

  return jwt.sign(
    { sub: userId },
    JWT_SECRET,
    options
  );
};

export const verifyAccessToken = (
  token: string
): AccessTokenPayload => {
  const decoded = jwt.verify(token, JWT_SECRET, {
    issuer: "greenbasket-api",
    audience: "greenbasket-client",
  });

  if (
    typeof decoded === "string" ||
    typeof decoded.sub !== "string"
  ) {
    throw new Error("Invalid access token payload");
  }

  return {
    sub: decoded.sub,
  };
};
