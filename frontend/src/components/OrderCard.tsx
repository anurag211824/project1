import { useEffect, useState } from "react";
import type { IOrder } from "../types";
import { ORDER_ACTIONS } from "../utils/orderflow";
import axios from "axios";
import { motion } from "motion/react";
import { LuArrowRight, LuBike, LuClock, LuRotateCw } from "react-icons/lu";
import { restaurantService } from "../main";
import toast from "react-hot-toast";
import { authHeaders } from "../lib/auth";
import { apiError, formatDateTime, formatINR, humanize, riderDisplay, shortId } from "../lib/format";
import { fadeUp } from "../lib/motion";
import StatusBadge from "./order/StatusBadge";
import Badge from "./ui/Badge";
import Button from "./ui/Button";

interface props {
  order: IOrder;
  onStatusUpdate?: () => void;
}

const OrderCard = ({ order, onStatusUpdate }: props) => {
  const [loading, setLoading] = useState(false);
  const [retryVisible, setRetryVisible] = useState(false);

  const actions = ORDER_ACTIONS[order.status] || [];

  useEffect(() => {
    if (order.status !== "ready_for_rider") {
      setRetryVisible(false);
      return;
    }

    const timer = setTimeout(() => {
      setRetryVisible(true);
    }, 10000);

    return () => clearTimeout(timer);
  }, [order.status]);

  const updateStatus = async (status: string) => {
    try {
      setLoading(true);
      setRetryVisible(false);
      await axios.put(`${restaurantService}/api/order/${order._id}`, { status }, authHeaders());

      toast.success("Order updated");
      onStatusUpdate?.();
    } catch (error: any) {
      toast.error(apiError(error));
    } finally {
      setLoading(false);
    }
  };

  const isNew = order.status === "placed" && order.paymentStatus === "paid";

  return (
    <motion.article
      variants={fadeUp}
      layout="position"
      className={`relative overflow-hidden rounded-3xl bg-white p-5 shadow-card ring-1 ${
        isNew ? "ring-2 ring-brand-300" : "ring-line"
      }`}
    >
      {isNew && <span className="absolute inset-y-0 left-0 w-1 bg-brand-500" />}
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-lg font-semibold text-ink-900">Order {shortId(order._id)}</p>
          <p className="flex items-center gap-1 text-xs text-ink-400">
            <LuClock className="h-3 w-3" /> {formatDateTime(order.createdAt)}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <ul className="mt-4 space-y-1.5 rounded-2xl bg-cream-50 p-3 text-sm">
        {order.items.map((item, i) => (
          <li key={i} className="flex justify-between gap-2 text-ink-700">
            <span>
              <b className="font-semibold text-ink-900">{item.quauntity}×</b> {item.name}
            </span>
            <span className="tabular-nums text-ink-500">{formatINR(item.price * item.quauntity)}</span>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex items-center justify-between text-sm">
        <Badge tone={order.paymentStatus === "paid" ? "basil" : order.paymentStatus === "failed" ? "danger" : "saffron"}>
          Payment: {order.paymentStatus}
        </Badge>
        <span className="font-display text-lg font-bold tabular-nums text-ink-950">{formatINR(order.totalAmount)}</span>
      </div>

      {(order.riderName || order.riderPhone) && (
        <p className="mt-3 flex min-w-0 items-center gap-2 text-sm text-ink-600">
          {riderDisplay(order.riderName).photo ? (
            <img src={riderDisplay(order.riderName).photo!} alt="" className="h-6 w-6 shrink-0 rounded-full object-cover" />
          ) : (
            <LuBike className="h-4 w-4 shrink-0 text-brand-500" />
          )}
          <span className="truncate">
            {riderDisplay(order.riderName).name || "Rider assigned"}
            {order.riderPhone ? ` · ${order.riderPhone}` : ""}
          </span>
        </p>
      )}

      {order.paymentStatus === "paid" && actions.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {actions.map((status) => (
            <Button
              key={status}
              block
              loading={loading}
              onClick={() => updateStatus(status)}
              className={status === "accepted" ? "" : "bg-ink-900! shadow-none! hover:bg-ink-800!"}
            >
              Mark as {humanize(status).toLowerCase()} <LuArrowRight className="h-4 w-4" />
            </Button>
          ))}
        </div>
      )}

      {order.status === "ready_for_rider" && (
        <div className="mt-4">
          {retryVisible ? (
            <Button
              variant="outline"
              block
              disabled={loading}
              onClick={() => updateStatus("ready_for_rider")}
              icon={<LuRotateCw className="h-4 w-4" />}
            >
              Retry Ready for Rider
            </Button>
          ) : (
            <p className="flex items-center gap-2 rounded-2xl bg-brand-50 p-3 text-sm font-medium text-brand-700">
              <span className="h-2 w-2 animate-pulse rounded-full bg-brand-500" /> Looking for a nearby rider…
            </p>
          )}
        </div>
      )}
    </motion.article>
  );
};

export default OrderCard;
