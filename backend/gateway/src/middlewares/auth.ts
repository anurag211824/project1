import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { JWT_SEC } from "../config.js";

export interface GatewayUser {
  _id: string;
  role: string | null;
  email?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: GatewayUser;
    }
  }
}

// Headers only the gateway is allowed to set. Strip any copies a client sends,
// so nobody can spoof them.
export const TRUSTED_HEADERS = ["x-user-id", "x-user-role", "x-gateway-instance"];

/**
 * Optional auth: if a valid Bearer token is present, attach the user to the request
 * so the proxy can forward x-user-id / x-user-role downstream.
 * It never rejects. Each service still verifies the JWT itself and returns 401.
 */
export const attachUser = (req: Request, _res: Response, next: NextFunction) => {
  for (const h of TRUSTED_HEADERS) delete req.headers[h];

  const header = req.headers.authorization;
  if (JWT_SEC && header?.startsWith("Bearer ")) {
    try {
      const decoded = jwt.verify(header.slice(7), JWT_SEC) as JwtPayload;
      if (decoded?.user?._id) {
        req.user = {
          _id: String(decoded.user._id),
          role: decoded.user.role ?? null,
          email: decoded.user.email,
        };
      }
    } catch {
      // Invalid/expired token: let the service respond with its own 401.
    }
  }
  next();
};
