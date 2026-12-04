import { useEffect, useState } from "react";
import type { IOrder } from "../types";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import axios from "axios";
import { LuChevronRight, LuReceiptText, LuStore } from "react-icons/lu";
import { useSocket } from "../context/SocketContext";
import { restaurantService } from "../main";
import { authHeaders } from "../lib/auth";
import { formatDateTime, formatINR, isActiveStatus, shortId, statusHeadline } from "../lib/format";
import { fadeUp, stagger } from "../lib/motion";
import { Page, PageHeader } from "../components/layout/Page";
import StatusBadge from "../components/order/StatusBadge";
import OrderProgress from "../components/order/OrderProgress";
import EmptyState from "../components/ui/EmptyState";
import { ListRowSkeleton } from "../components/ui/Skeleton";
import { buttonClass } from "../components/ui/Button";

const Orders = () => {
  const [orders, setOrders] = useState<IOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { socket } = useSocket();

  const fetchOrders = async () => {
    try {
      const { data } = await axios.get(`${restaurantService}/api/order/myorder`, authHeaders());

      setOrders(data.orders || []);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    if (!socket) return;

    const onOrderUpdate = () => {
      fetchOrders();
    };

    socket.on("order:update", onOrderUpdate);
    socket.on("order:rider_assigned", onOrderUpdate);

    return () => {
      socket.off("order:update", onOrderUpdate);
      socket.off("order:rider_assigned", onOrderUpdate);
    };
  }, [socket]);

  if (loading) {
    return (
      <Page width="md">
        <PageHeader eyebrow="Your orders" title="Orders" />
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <ListRowSkeleton key={i} />
          ))}
        </div>
      </Page>
    );
  }

  if (orders.length === 0) {
    return (
      <EmptyState
        className="min-h-[65vh] justify-center"
        icon={<LuReceiptText />}
        title="No orders yet"
        description="When you place an order, you'll be able to track it live right here."
        action={
          <Link to="/" className={buttonClass("primary", "md")}>
            Find something tasty
          </Link>
        }
      />
    );
  }

  const activeOrders = orders.filter((o) => isActiveStatus(o.status));
  const completedOrders = orders.filter((o) => !isActiveStatus(o.status));

  return (
    <Page width="md">
      <PageHeader eyebrow="Your orders" title="Orders" description="Live updates appear here automatically." />

      {activeOrders.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.14em] text-ink-500">
            <span className="h-2 w-2 animate-pulse rounded-full bg-brand-500" /> In progress
          </h2>
          <motion.div variants={stagger(0.06)} initial="hidden" animate="show" className="space-y-4">
            {activeOrders.map((order) => (
              <motion.button
                variants={fadeUp}
                key={order._id}
                type="button"
                onClick={() => navigate(`/order/${order._id}`)}
                className="block w-full rounded-[1.75rem] bg-white p-5 text-left shadow-card ring-1 ring-line transition-shadow hover:shadow-lift"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg font-semibold text-ink-900">{order.restaurantName}</p>
                    <p className="text-sm text-ink-500">{statusHeadline(order.status)}</p>
                  </div>
                  <StatusBadge status={order.status} />
                </div>
                <div className="mt-5">
                  <OrderProgress status={order.status} compact />
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-dashed border-line pt-4 text-sm">
                  <span className="text-ink-500">
                    {shortId(order._id)} · {formatINR(order.totalAmount)}
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-brand-600">
                    Track order <LuChevronRight className="h-4 w-4" />
                  </span>
                </div>
              </motion.button>
            ))}
          </motion.div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-[0.14em] text-ink-500">Past orders</h2>
        {completedOrders.length === 0 ? (
          <p className="rounded-3xl bg-white p-6 text-center text-sm text-ink-500 ring-1 ring-line">
            No Completed orders
          </p>
        ) : (
          <motion.div variants={stagger(0.04)} initial="hidden" animate="show" className="space-y-3">
            {completedOrders.map((order) => (
              <OrderRow key={order._id} order={order} onClick={() => navigate(`/order/${order._id}`)} />
            ))}
          </motion.div>
        )}
      </section>
    </Page>
  );
};

export default Orders;

// component Order row
const OrderRow = ({ order, onClick }: { order: IOrder; onClick: () => void }) => {
  return (
    <motion.button
      variants={fadeUp}
      type="button"
      className="flex w-full items-center gap-4 rounded-3xl bg-white p-4 text-left shadow-card ring-1 ring-line transition-shadow hover:shadow-lift"
      onClick={onClick}
    >
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-cream-100 text-brand-500">
        <LuStore className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="truncate font-semibold text-ink-900">{order.restaurantName}</span>
          <span className="shrink-0 font-bold tabular-nums text-ink-900">{formatINR(order.totalAmount)}</span>
        </span>
        <span className="mt-0.5 block truncate text-sm text-ink-500">
          {order.items.map((item) => `${item.name} × ${item.quauntity}`).join(", ")}
        </span>
        <span className="mt-2 flex items-center justify-between gap-2">
          <span className="text-xs text-ink-400">
            {shortId(order._id)} · {formatDateTime(order.createdAt)}
          </span>
          <StatusBadge status={order.status} />
        </span>
      </span>
    </motion.button>
  );
};
