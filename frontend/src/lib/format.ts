import type { IOrder } from "../types";

/** ₹1,249 style rupee formatting (whole rupees, Indian digit grouping). */
export const formatINR = (value: number | null | undefined) =>
  `₹${Math.round(Number(value) || 0).toLocaleString("en-IN")}`;

/** "ready_for_rider" -> "Ready for rider" */
export const humanize = (value: string) => {
  const text = value.replaceAll("_", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** Seeded descriptions look like "Pizza • Pasta • Italian". */
export const cuisineTags = (description?: string) =>
  (description || "")
    .split(/[•,|·]/)
    .map((t) => t.trim())
    .filter(Boolean);

export const shortId = (id: string) => `#${id.slice(-6).toUpperCase()}`;

export const formatDateTime = (value: Date | string) =>
  new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

export const formatDate = (value: Date | string) =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export const firstName = (name?: string) => (name || "").trim().split(/\s+/)[0] || "there";

export const initials = (name?: string) =>
  (name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("");

export const greeting = () => {
  const h = new Date().getHours();
  if (h < 5) return "Late-night cravings";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
};

/* ---------------- Order status ---------------- */

export type StatusTone = "brand" | "saffron" | "basil" | "ink" | "danger";

export const ACTIVE_STATUSES: IOrder["status"][] = [
  "placed",
  "accepted",
  "preparing",
  "ready_for_rider",
  "rider_assigned",
  "picked_up",
];

export const isActiveStatus = (status: string) =>
  (ACTIVE_STATUSES as string[]).includes(status);

const STATUS_META: Record<IOrder["status"], { label: string; tone: StatusTone }> = {
  placed: { label: "Placed", tone: "saffron" },
  accepted: { label: "Accepted", tone: "brand" },
  preparing: { label: "Preparing", tone: "brand" },
  ready_for_rider: { label: "Ready for pickup", tone: "brand" },
  rider_assigned: { label: "Rider assigned", tone: "brand" },
  picked_up: { label: "On the way", tone: "brand" },
  delivered: { label: "Delivered", tone: "basil" },
  cancelled: { label: "Cancelled", tone: "danger" },
};

export const statusMeta = (status: string) =>
  STATUS_META[status as IOrder["status"]] ?? { label: humanize(status), tone: "ink" as StatusTone };

/** Customer-facing progress steps (the backend has more granular states). */
export const ORDER_STEPS = [
  { key: "placed", label: "Order placed", states: ["placed"] },
  { key: "kitchen", label: "Preparing", states: ["accepted", "preparing", "ready_for_rider"] },
  { key: "rider", label: "On the way", states: ["rider_assigned", "picked_up"] },
  { key: "delivered", label: "Delivered", states: ["delivered"] },
] as const;

export const orderStepIndex = (status: string) =>
  ORDER_STEPS.findIndex((s) => (s.states as readonly string[]).includes(status));

export const statusHeadline = (status: string) => {
  switch (status) {
    case "placed":
      return "Waiting for the restaurant to accept";
    case "accepted":
      return "The kitchen has accepted your order";
    case "preparing":
      return "Your food is being prepared";
    case "ready_for_rider":
      return "Packed and waiting for a rider";
    case "rider_assigned":
      return "A rider is heading to the restaurant";
    case "picked_up":
      return "Your order is on the way";
    case "delivered":
      return "Delivered. Enjoy your meal!";
    case "cancelled":
      return "This order was cancelled";
    default:
      return humanize(status);
  }
};

/** Pulls a readable message out of an axios error. */
export const apiError = (error: any, fallback = "Something went wrong") =>
  error?.response?.data?.message ||
  (error?.response
    ? fallback
    : "Server not reachable. Please make sure the backend service is running.");

/**
 * The rider service currently stores the rider's photo URL in `riderName`.
 * Show a URL as a photo, and only real text as a name.
 */
export const riderDisplay = (riderName?: string | null) => {
  const value = (riderName || "").trim();
  const isUrl = /^https?:\/\//i.test(value);
  return { name: value && !isUrl ? value : null, photo: isUrl ? value : null };
};
