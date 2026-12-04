import { useEffect, useRef, useState } from "react";
import type { IOrder } from "../types";
import { useSocket } from "../context/SocketContext";
import audio from "../assets/quack.mp3";
import axios from "axios";
import { motion } from "motion/react";
import { LuChefHat, LuHistory } from "react-icons/lu";
import { restaurantService } from "../main";
import OrderCard from "./OrderCard";
import SoundBanner from "./SoundBanner";
import Skeleton from "./ui/Skeleton";
import { authHeaders } from "../lib/auth";
import { isActiveStatus } from "../lib/format";
import { stagger } from "../lib/motion";

interface RestaurantOrdersProps {
  restaurantId: string;
  /** Lets the dashboard reuse the fetched orders for stats and sales. */
  onOrdersChange?: (orders: IOrder[]) => void;
}

const RestaurantOrders = ({ restaurantId, onOrdersChange }: RestaurantOrdersProps) => {
  const [orders, setOrders] = useState<IOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const { socket } = useSocket();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    audioRef.current = new Audio(audio);
    audioRef.current.load();
  }, []);

  const unlockAudio = () => {
    if (audioRef.current) {
      audioRef.current
        .play()
        .then(() => {
          audioRef.current!.pause();
          audioRef.current!.currentTime = 0;
          setAudioUnlocked(true);
          console.log("Audio unlocked");
        })
        .catch((err) => {
          console.log("Failed to unlock audio: ", err);
        });
    }
  };

  const fetchOrders = async () => {
    try {
      const { data } = await axios.get(`${restaurantService}/api/order/restaurant/${restaurantId}`, authHeaders());

      setOrders(data.orders || []);
      onOrdersChange?.(data.orders || []);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [restaurantId]);

  useEffect(() => {
    if (!socket) return;

    const onNewOrder = () => {
      console.log("New Order recived socket");

      if (audioUnlocked && audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch((err) => {
          console.error("Audio play failed:", err);
        });
      }

      fetchOrders();
    };

    socket.on("order:new", onNewOrder);

    return () => {
      socket.off("order:new", onNewOrder);
    };
  }, [socket, audioUnlocked]);

  useEffect(() => {
    if (!socket) return;

    const onUpdateOrder = () => {
      fetchOrders();
    };

    socket.on("order:rider_assigned", onUpdateOrder);

    return () => {
      socket.off("order:rider_assigned", onUpdateOrder);
    };
  }, [socket]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Skeleton className="h-56" />
        <Skeleton className="h-56" />
      </div>
    );
  }

  const activeOrders = orders.filter((o) => isActiveStatus(o.status));
  const completedOrders = orders.filter((o) => !isActiveStatus(o.status));

  return (
    <div className="space-y-6">
      {!audioUnlocked && <SoundBanner onEnable={unlockAudio} />}

      {/* Active orders */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-900">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-400 opacity-70" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brand-500" />
            </span>
            Active Orders
          </h3>
          <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-ink-700 ring-1 ring-line">
            {activeOrders.length}
          </span>
        </div>

        {activeOrders.length === 0 ? (
          <div className="flex items-center gap-4 rounded-3xl border-2 border-dashed border-ink-200 p-6 text-sm text-ink-500">
            <LuChefHat className="h-8 w-8 shrink-0 text-ink-300" />
            No active orders right now. New orders appear here instantly.
          </div>
        ) : (
          <motion.div
            variants={stagger(0.05)}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            {activeOrders.map((order) => (
              <OrderCard key={order._id} order={order} onStatusUpdate={fetchOrders} />
            ))}
          </motion.div>
        )}
      </section>

      <section>
        <button
          type="button"
          onClick={() => setShowHistory((s) => !s)}
          aria-expanded={showHistory}
          className="mb-3 flex w-full items-center justify-between rounded-2xl bg-white px-4 py-3 text-left ring-1 ring-line transition-colors hover:bg-cream-50"
        >
          <span className="flex items-center gap-2 font-semibold text-ink-800">
            <LuHistory className="h-4 w-4 text-ink-400" /> Completed Orders
          </span>
          <span className="text-sm text-ink-500">
            {completedOrders.length} · {showHistory ? "Hide" : "Show"}
          </span>
        </button>

        {showHistory &&
          (completedOrders.length === 0 ? (
            <p className="text-sm text-ink-500">No completed orders</p>
          ) : (
            <motion.div
              variants={stagger(0.04)}
              initial="hidden"
              animate="show"
              className="grid grid-cols-1 gap-4 md:grid-cols-2"
            >
              {completedOrders.map((order) => (
                <OrderCard key={order._id} order={order} onStatusUpdate={fetchOrders} />
              ))}
            </motion.div>
          ))}
      </section>
    </div>
  );
};

export default RestaurantOrders;
