import dotenv from "dotenv";

dotenv.config({ quiet: true });

const env = (key: string, fallback: string) => process.env[key] || fallback;

export const PORT = Number(env("PORT", "8000"));
export const INSTANCE = env("INSTANCE_NAME", "gateway");
export const JWT_SEC = process.env.JWT_SEC;

// Where each microservice lives. Locally these are localhost ports;
// docker-compose overrides them with container names (http://auth:5000, ...).
export const SERVICES = {
  auth: env("AUTH_SERVICE", "http://localhost:5000"),
  restaurant: env("RESTAURANT_SERVICE", "http://localhost:5001"),
  utils: env("UTILS_SERVICE", "http://localhost:5002"),
  realtime: env("REALTIME_SERVICE", "http://localhost:5004"),
  rider: env("RIDER_SERVICE", "http://localhost:5005"),
  admin: env("ADMIN_SERVICE", "http://localhost:5006"),
} as const;

export type ServiceName = keyof typeof SERVICES;

// Public route table: path prefix -> service. First match wins.
export const ROUTES: { prefix: string; service: ServiceName }[] = [
  { prefix: "/api/auth", service: "auth" },

  { prefix: "/api/restaurant", service: "restaurant" },
  { prefix: "/api/item", service: "restaurant" },
  { prefix: "/api/cart", service: "restaurant" },
  { prefix: "/api/address", service: "restaurant" },
  { prefix: "/api/order", service: "restaurant" },

  { prefix: "/api/payment", service: "utils" },

  { prefix: "/api/rider", service: "rider" },

  { prefix: "/api/v1/admin", service: "admin" },
  { prefix: "/api/v1/verify", service: "admin" },

  // Still called from the browser by the rider map (live location). Protected by
  // x-internal-key inside the realtime service. See LOCAL_SETUP.md "Known issues".
  { prefix: "/api/v1/internal", service: "realtime" },
];

// Service-to-service endpoints. Services call each other directly on the internal
// network, so the gateway never exposes these to the internet.
export const BLOCKED_PREFIXES = [
  "/api/upload", // utils: Cloudinary upload (used by restaurant + rider services)
  "/api/order/payment", // restaurant: order amount lookup (used by utils)
  "/api/order/assign/rider", // restaurant <- rider service
  "/api/order/current/rider", // restaurant <- rider service
  "/api/order/update/status/rider", // restaurant <- rider service
];
