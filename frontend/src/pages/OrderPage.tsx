import { useParams } from "react-router-dom";
import { useSocket } from "../context/SocketContext";
import { useEffect, useState } from "react";
import type { IOrder } from "../types";
import axios from "axios";
import { motion } from "motion/react";
import { LuBike, LuCreditCard, LuMapPin, LuPhone, LuReceiptText, LuRadar, LuSearchX } from "react-icons/lu";
import { restaurantService } from "../main";
import UserOrderMap from "../components/UserOrderMap";
import { authHeaders } from "../lib/auth";
import {
  formatDateTime,
  formatINR,
  humanize,
  isActiveStatus,
  riderDisplay,
  shortId,
  statusHeadline,
} from "../lib/format";
import { fadeUp, stagger } from "../lib/motion";
import { Page, PageHeader, PageLoader } from "../components/layout/Page";
import OrderProgress from "../components/order/OrderProgress";
import StatusBadge from "../components/order/StatusBadge";
import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";

const OrderPage = () => {
  const { id } = useParams();
  const { socket } = useSocket();

  const [order, setOrder] = useState<IOrder | null>(null);

  const [loading, setLoading] = useState(true);

  const fetchOrder = async () => {
    try {
      const { data } = await axios.get(`${restaurantService}/api/order/${id}`, authHeaders());

      setOrder(data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  useEffect(() => {
    if (!socket) return;

    const onOrderUpdate = () => {
      fetchOrder();
    };

    socket.on("order:update", onOrderUpdate);
    socket.on("order:rider_assigned", onOrderUpdate);

    return () => {
      socket.off("order:update", onOrderUpdate);
      socket.off("order:rider_assigned", onOrderUpdate);
    };
  }, [socket]);

  useEffect(() => {
    if (!socket || !id) return;

    socket.emit("join", `user:${id}`);

    return () => {
      socket.emit("leave", `user:${id}`);
    };
  }, [socket, id]);

  const [riderLocation, setRiderLocation] = useState<[number, number] | null>(null);

  useEffect(() => {
    if (!socket) return;

    const onRiderLocation = ({ latitude, longitude }: any) => {
      console.log("Rider Location:", latitude, longitude);
      setRiderLocation([latitude, longitude]);
    };

    socket.on("rider:location", onRiderLocation);

    return () => {
      socket.off("rider:location", onRiderLocation);
    };
  }, [socket]);

  if (loading) {
    return <PageLoader label="Loading order" />;
  }

  if (!order) {
    return (
      <EmptyState
        className="min-h-[60vh] justify-center"
        icon={<LuSearchX />}
        title="No order Found"
        description="We couldn't find this order on your account."
      />
    );
  }

  const live = order.status === "rider_assigned" || order.status === "picked_up";
  const rider = riderDisplay(order.riderName);

  return (
    <Page width="lg">
      <PageHeader
        back="/orders"
        eyebrow={`Order ${shortId(order._id)}`}
        title={order.restaurantName}
        description={`Placed ${formatDateTime(order.createdAt)}`}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
        <motion.div variants={stagger(0.08)} initial="hidden" animate="show" className="space-y-6">
          {/* Status hero */}
          <motion.section
            variants={fadeUp}
            className={`relative overflow-hidden rounded-4xl p-6 sm:p-7 ${
              order.status === "delivered"
                ? "bg-basil-50 ring-1 ring-basil-100"
                : order.status === "cancelled"
                  ? "bg-ink-50 ring-1 ring-ink-200"
                  : "bg-white shadow-card ring-1 ring-line"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-400">Status</p>
                <h2 className="mt-1 font-display text-2xl font-bold leading-tight text-ink-950">
                  {statusHeadline(order.status)}
                </h2>
              </div>
              <StatusBadge status={order.status} />
            </div>
            {order.status !== "cancelled" && (
              <div className="mt-7">
                <OrderProgress status={order.status} />
              </div>
            )}
          </motion.section>

          {/* Live map */}
          {live && (
            <motion.section variants={fadeUp}>
              {riderLocation ? (
                <div className="overflow-hidden rounded-4xl bg-white p-2 shadow-card ring-1 ring-line">
                  <div className="flex items-center justify-between px-3 pb-2 pt-1">
                    <p className="flex items-center gap-2 text-sm font-bold text-ink-900">
                      <LuBike className="h-4 w-4 text-brand-500" /> Live rider location
                    </p>
                    <Badge tone="basil" dot pulse>
                      Live
                    </Badge>
                  </div>
                  <UserOrderMap
                    riderLocation={riderLocation}
                    deliveryLocation={[order.deliveryAddress.latitude!, order.deliveryAddress.longitude!]}
                  />
                </div>
              ) : (
                <div className="flex items-center gap-4 rounded-4xl bg-ink-950 p-6 text-white">
                  <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-500">
                    <span className="absolute inset-0 animate-pulse-ring rounded-2xl bg-brand-400" />
                    <LuRadar className="relative h-6 w-6" />
                  </span>
                  <div>
                    <p className="font-semibold">Waiting for rider location</p>
                    <p className="text-sm text-ink-300">The map appears as soon as your rider shares their position.</p>
                  </div>
                </div>
              )}
            </motion.section>
          )}

          {/* Rider */}
          {(order.riderName || order.riderPhone) && (
            <motion.div variants={fadeUp}>
              <Card>
                <div className="flex items-center gap-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-2xl bg-brand-50 text-brand-600">
                    {rider.photo ? (
                      <img src={rider.photo} alt="Your rider" className="h-full w-full object-cover" />
                    ) : (
                      <LuBike className="h-6 w-6" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-ink-400">Your rider</p>
                    <p className="truncate font-semibold text-ink-900">
                      {rider.name || (order.status === "delivered" ? "Delivered your order" : "On the way to you")}
                    </p>
                  </div>
                  {order.riderPhone && isActiveStatus(order.status) && (
                    <a
                      href={`tel:${order.riderPhone}`}
                      className="inline-flex h-10 items-center gap-2 rounded-full bg-ink-900 px-4 text-sm font-semibold text-white"
                    >
                      <LuPhone className="h-4 w-4" /> Call
                    </a>
                  )}
                </div>
              </Card>
            </motion.div>
          )}

          {/* Address */}
          <motion.div variants={fadeUp}>
            <Card title="Delivery address" icon={<LuMapPin className="h-4 w-4" />}>
              <p className="text-sm text-ink-700">{order.deliveryAddress.fromattedAddress}</p>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-500">
                <LuPhone className="h-3.5 w-3.5" /> Mobile: {order.deliveryAddress.mobile}
              </p>
            </Card>
          </motion.div>
        </motion.div>

        {/* Bill */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="lg:sticky lg:top-24"
        >
          <Card title="Items" icon={<LuReceiptText className="h-4 w-4" />}>
            <ul className="space-y-2.5 border-b border-dashed border-line pb-4">
              {order.items.map((item, i) => (
                <li className="flex justify-between gap-3 text-sm" key={i}>
                  <span className="text-ink-700">
                    <span className="mr-1.5 font-semibold text-ink-900">{item.quauntity}×</span>
                    {item.name}
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">{formatINR(item.price * item.quauntity)}</span>
                </li>
              ))}
            </ul>
            <div className="space-y-2.5 pt-4 text-sm">
              <div className="flex justify-between text-ink-600">
                <span>Subtotal</span> <span className="font-semibold text-ink-900">{formatINR(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-ink-600">
                <span>Delivery fee</span>
                <span className="font-semibold text-ink-900">
                  {order.deliveryFee === 0 ? "Free" : formatINR(order.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-ink-600">
                <span>Platform fee</span>{" "}
                <span className="font-semibold text-ink-900">{formatINR(order.platfromFee)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-dashed border-line pt-3">
                <span className="font-display font-bold text-ink-950">Total</span>
                <span className="font-display text-xl font-bold tabular-nums text-ink-950">
                  {formatINR(order.totalAmount)}
                </span>
              </div>
            </div>
            <div className="mt-5 flex items-center gap-3 rounded-2xl bg-cream-100 p-3 text-sm">
              <LuCreditCard className="h-4 w-4 shrink-0 text-ink-500" />
              <span className="flex-1 text-ink-700">Paid via {humanize(order.paymentMethod)}</span>
              <Badge
                tone={order.paymentStatus === "paid" ? "basil" : order.paymentStatus === "failed" ? "danger" : "saffron"}
              >
                {humanize(order.paymentStatus)}
              </Badge>
            </div>
          </Card>
        </motion.div>
      </div>
    </Page>
  );
};

export default OrderPage;
