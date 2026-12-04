import { useMemo } from "react";
import { motion } from "motion/react";
import { LuChartColumn, LuCircleCheck, LuIndianRupee, LuReceiptText } from "react-icons/lu";
import type { IOrder } from "../../types";
import { formatINR } from "../../lib/format";
import { stagger } from "../../lib/motion";
import StatTile from "./StatTile";
import EmptyState from "../ui/EmptyState";

/** Sales computed from the restaurant's real orders (paid, not cancelled). */
const SalesSummary = ({ orders }: { orders: IOrder[] }) => {
  const stats = useMemo(() => {
    const paid = orders.filter((o) => o.paymentStatus === "paid" && o.status !== "cancelled");
    const delivered = paid.filter((o) => o.status === "delivered");
    const itemSales = paid.reduce((sum, o) => sum + (o.subtotal || 0), 0);

    const byItem = new Map<string, { name: string; qty: number; revenue: number }>();
    paid.forEach((o) =>
      o.items.forEach((it) => {
        const key = it.itemId || it.name;
        const prev = byItem.get(key) || { name: it.name, qty: 0, revenue: 0 };
        prev.qty += it.quauntity;
        prev.revenue += it.price * it.quauntity;
        byItem.set(key, prev);
      })
    );
    const top = [...byItem.values()].sort((a, b) => b.qty - a.qty).slice(0, 6);

    return {
      paidCount: paid.length,
      deliveredCount: delivered.length,
      itemSales,
      avg: paid.length ? itemSales / paid.length : 0,
      top,
    };
  }, [orders]);

  if (stats.paidCount === 0) {
    return (
      <EmptyState
        icon={<LuChartColumn />}
        title="No sales yet"
        description="Once customers pay for orders, your sales and best sellers will appear here."
      />
    );
  }

  const max = Math.max(...stats.top.map((t) => t.qty), 1);

  return (
    <div className="space-y-6">
      <motion.div
        variants={stagger(0.06)}
        initial="hidden"
        animate="show"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <StatTile label="Item sales" value={formatINR(stats.itemSales)} icon={<LuIndianRupee className="h-4 w-4" />} note="Paid orders, before fees" />
        <StatTile label="Paid orders" value={stats.paidCount} icon={<LuReceiptText className="h-4 w-4" />} />
        <StatTile label="Delivered" value={stats.deliveredCount} icon={<LuCircleCheck className="h-4 w-4" />} />
        <StatTile label="Average order" value={formatINR(stats.avg)} icon={<LuChartColumn className="h-4 w-4" />} />
      </motion.div>

      <section className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-line sm:p-6">
        <h3 className="font-display text-[17px] font-semibold text-ink-900">Best sellers</h3>
        <p className="text-xs text-ink-400">Units sold across paid orders</p>
        <ul className="mt-5 space-y-3.5">
          {stats.top.map((t, i) => (
            <li
              key={t.name}
              className="grid grid-cols-[minmax(0,8.5rem)_1fr_auto] items-center gap-3 sm:grid-cols-[minmax(0,12rem)_1fr_auto]"
              title={`${t.name}: ${t.qty} sold · ${formatINR(t.revenue)}`}
            >
              <span className="truncate text-sm font-medium text-ink-700">{t.name}</span>
              <span className="h-5 rounded-r bg-transparent">
                <motion.span
                  className="block h-full rounded-r-[4px] bg-brand-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${(t.qty / max) * 100}%` }}
                  transition={{ duration: 0.7, delay: 0.1 + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                />
              </span>
              <span className="w-24 text-right text-sm tabular-nums text-ink-900">
                <b className="font-semibold">{t.qty}</b>
                <span className="text-ink-400"> · {formatINR(t.revenue)}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};

export default SalesSummary;
