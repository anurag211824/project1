import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { LuCheck, LuPackage } from "react-icons/lu";
import { riderService } from "../main";
import axios from "axios";
import toast from "react-hot-toast";
import { authHeaders } from "../lib/auth";
import { apiError, shortId } from "../lib/format";
import Button from "./ui/Button";

interface Props {
  orderId: string;
  onAccepted: () => void;
}

const WINDOW = 10;

const RiderOrderRequest = ({ orderId, onAccepted }: Props) => {
  const [accepting, setAccepting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(WINDOW);

  // Keep the latest callback without restarting the countdown on every parent render.
  const onAcceptedRef = useRef(onAccepted);
  onAcceptedRef.current = onAccepted;

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onAcceptedRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const acceptOrder = async () => {
    try {
      setAccepting(true);
      await axios.post(`${riderService}/api/rider/accept/${orderId}`, {}, authHeaders());

      toast.success("Order Accepted");
      onAccepted();
    } catch (error: any) {
      toast.error(apiError(error));
      onAccepted();
    } finally {
      setAccepting(false);
    }
  };

  const radius = 20;
  const circumference = 2 * Math.PI * radius;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 60 }}
      className="relative overflow-hidden rounded-3xl bg-white p-5 shadow-lift ring-2 ring-basil-200"
    >
      <div className="flex items-center gap-4">
        <div className="relative h-14 w-14 shrink-0">
          <svg viewBox="0 0 48 48" className="h-14 w-14 -rotate-90">
            <circle cx="24" cy="24" r={radius} fill="none" stroke="var(--color-basil-100)" strokeWidth="4" />
            <circle
              cx="24"
              cy="24"
              r={radius}
              fill="none"
              stroke="var(--color-basil-500)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - secondsLeft / WINDOW)}
              style={{ transition: "stroke-dashoffset 1s linear" }}
            />
          </svg>
          <span className="absolute inset-0 grid place-items-center font-sans text-lg font-semibold text-ink-900">
            {secondsLeft}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-basil-600">
            <LuPackage className="h-3.5 w-3.5" /> New Delivery Request
          </p>
          <p className="mt-0.5 font-display text-lg font-semibold text-ink-900">Order {shortId(orderId)}</p>
          <p className="text-xs text-ink-500">Accept within {secondsLeft}s</p>
        </div>
      </div>

      <Button
        variant="success"
        size="lg"
        block
        className="mt-4"
        loading={accepting}
        onClick={acceptOrder}
        icon={!accepting && <LuCheck className="h-5 w-5" />}
      >
        {accepting ? "Accepting..." : "Accept order"}
      </Button>
    </motion.div>
  );
};

export default RiderOrderRequest;
