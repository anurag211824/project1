import type { ReactNode } from "react";
import { motion } from "motion/react";
import { LuTruck } from "react-icons/lu";
import { computeBill, FREE_DELIVERY_THRESHOLD } from "../../lib/pricing";
import { formatINR } from "../../lib/format";

const Row = ({ label, value, muted }: { label: string; value: ReactNode; muted?: boolean }) => (
  <div className={`flex items-center justify-between text-sm ${muted ? "text-ink-500" : "text-ink-700"}`}>
    <span>{label}</span>
    <span className="font-semibold tabular-nums text-ink-900">{value}</span>
  </div>
);

export const FreeDeliveryMeter = ({ subTotal }: { subTotal: number }) => {
  const { amountToFreeDelivery } = computeBill(subTotal);
  const pct = Math.min(100, Math.round((subTotal / FREE_DELIVERY_THRESHOLD) * 100));
  const unlocked = amountToFreeDelivery === 0;
  return (
    <div className={`rounded-2xl p-4 ${unlocked ? "bg-basil-50 ring-1 ring-basil-100" : "bg-brand-50 ring-1 ring-brand-100"}`}>
      <p className={`flex items-center gap-2 text-sm font-semibold ${unlocked ? "text-basil-700" : "text-brand-700"}`}>
        <LuTruck className="h-4 w-4 shrink-0" />
        {unlocked
          ? "You've unlocked free delivery!"
          : `Add items worth ${formatINR(amountToFreeDelivery)} more to get free delivery`}
      </p>
      <div
        className={`mt-3 h-2 overflow-hidden rounded-full ${unlocked ? "bg-basil-100" : "bg-brand-100"}`}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={FREE_DELIVERY_THRESHOLD}
        aria-valuenow={Math.min(subTotal, FREE_DELIVERY_THRESHOLD)}
        aria-label="Progress to free delivery"
      >
        <motion.div
          className={`h-full rounded-full ${unlocked ? "bg-basil-500" : "bg-brand-500"}`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 22 }}
        />
      </div>
    </div>
  );
};

interface BillSummaryProps {
  subTotal: number;
  itemCount?: number;
}

const BillSummary = ({ subTotal, itemCount }: BillSummaryProps) => {
  const { deliveryFee, platformFee, grandTotal } = computeBill(subTotal);
  return (
    <div className="space-y-3">
      <Row label={itemCount != null ? `Item total (${itemCount})` : "Item total"} value={formatINR(subTotal)} />
      <Row
        label="Delivery fee"
        value={
          deliveryFee === 0 ? (
            <span className="text-basil-600">Free</span>
          ) : (
            formatINR(deliveryFee)
          )
        }
      />
      <Row label="Platform fee" value={formatINR(platformFee)} />
      <div className="flex items-center justify-between border-t border-dashed border-line pt-3">
        <span className="font-display text-base font-bold text-ink-950">To pay</span>
        <span className="font-display text-xl font-bold tabular-nums text-ink-950">{formatINR(grandTotal)}</span>
      </div>
    </div>
  );
};

export default BillSummary;
