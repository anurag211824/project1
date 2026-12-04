import axios from "axios";
import { useState } from "react";
import type { IOrder } from "../types";
import { LuCircleCheck, LuMapPin, LuPhone, LuStore } from "react-icons/lu";
import { riderService } from "../main";
import toast from "react-hot-toast";
import { authHeaders } from "../lib/auth";
import { apiError, formatINR, shortId } from "../lib/format";
import StatusBadge from "./order/StatusBadge";
import Button from "./ui/Button";

interface Props {
  order: IOrder;
  onStatusUpdate: () => void;
}

const RiderCurrentOrder = ({ order, onStatusUpdate }: Props) => {
  const [updating, setUpdating] = useState(false);

  const updateStatus = async () => {
    try {
      setUpdating(true);
      await axios.put(`${riderService}/api/rider/order/update/${order._id}`, {}, authHeaders());

      toast.success("Order status updated");
      onStatusUpdate();
    } catch (error: any) {
      toast.error(apiError(error));
    } finally {
      setUpdating(false);
    }
  };

  const pickedUp = order.status === "picked_up";

  return (
    <section className="overflow-hidden rounded-4xl bg-white shadow-card ring-1 ring-line">
      <div className="flex items-center justify-between gap-3 bg-ink-950 px-5 py-4 text-white">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">Current Order</p>
          <p className="font-display text-lg font-semibold">{shortId(order._id)}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="p-5">
        {/* Route */}
        <ol className="relative space-y-5 pl-9">
          <span className="absolute bottom-3 left-[15px] top-3 w-0.5 bg-linear-to-b from-brand-400 to-basil-400" />
          <li className="relative">
            <span
              className={`absolute -left-9 grid h-8 w-8 place-items-center rounded-full ${
                pickedUp ? "bg-brand-100 text-brand-600" : "bg-brand-500 text-white"
              }`}
            >
              <LuStore className="h-4 w-4" />
            </span>
            <p className="text-xs font-semibold text-ink-400">Pickup</p>
            <p className="font-semibold text-ink-900">{order.restaurantName}</p>
          </li>
          <li className="relative">
            <span
              className={`absolute -left-9 grid h-8 w-8 place-items-center rounded-full ${
                pickedUp ? "bg-basil-500 text-white" : "bg-basil-100 text-basil-600"
              }`}
            >
              <LuMapPin className="h-4 w-4" />
            </span>
            <p className="text-xs font-semibold text-ink-400">Drop</p>
            <p className="text-sm text-ink-800">{order.deliveryAddress.fromattedAddress}</p>
          </li>
        </ol>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-cream-100 p-3">
            <p className="text-xs text-ink-500">Order total</p>
            <p className="font-sans text-lg font-semibold text-ink-900">{formatINR(order.totalAmount)}</p>
          </div>
          <div className="rounded-2xl bg-basil-50 p-3 ring-1 ring-basil-100">
            <p className="text-xs text-basil-700">Your Earning</p>
            <p className="font-sans text-lg font-semibold text-basil-700">{formatINR(order.riderAmount)}</p>
          </div>
        </div>

        {order.deliveryAddress.mobile && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl p-3 ring-1 ring-line">
            <div className="text-sm">
              <p className="text-ink-500">Customer Phone</p>
              <p className="font-semibold text-ink-900">{order.deliveryAddress.mobile}</p>
            </div>
            <a
              href={`tel:${order.deliveryAddress.mobile}`}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-ink-900 px-4 text-sm font-semibold text-white"
            >
              <LuPhone className="h-4 w-4" /> Call
            </a>
          </div>
        )}

        <div className="mt-5">
          {order.status === "rider_assigned" && (
            <Button size="lg" block loading={updating} onClick={() => updateStatus()} icon={<LuStore className="h-5 w-5" />}>
              Reached Restaurant
            </Button>
          )}

          {order.status === "picked_up" && (
            <Button
              variant="success"
              size="lg"
              block
              loading={updating}
              onClick={() => updateStatus()}
              icon={<LuCircleCheck className="h-5 w-5" />}
            >
              Mark as delivered
            </Button>
          )}
        </div>
      </div>
    </section>
  );
};

export default RiderCurrentOrder;
