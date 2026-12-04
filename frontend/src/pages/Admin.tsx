import axios from "axios";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { LuBike, LuShieldCheck, LuStore } from "react-icons/lu";
import { adminService } from "../main";
import AdminRestaurantCard from "../components/AdminRestaurantCard";
import RiderAdmin from "../components/RiderAdmin";
import { Page, PageHeader } from "../components/layout/Page";
import StatTile from "../components/seller/StatTile";
import EmptyState from "../components/ui/EmptyState";
import { RestaurantCardSkeleton } from "../components/ui/Skeleton";
import { authHeaders } from "../lib/auth";
import { stagger } from "../lib/motion";

const Admin = () => {
  const [restaurant, setRestaurant] = useState<any[]>([]);
  const [riders, setRiders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"restaurant" | "rider">("restaurant");

  const fetchData = async () => {
    try {
      const { data } = await axios.get(`${adminService}/api/v1/admin/restaurant/pending`, authHeaders());

      const response = await axios.get(`${adminService}/api/v1/admin/rider/pending`, authHeaders());

      setRestaurant(data.restaurants);
      setRiders(response.data.riders);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const tabs = [
    { key: "restaurant" as const, label: "Restaurants", count: restaurant.length, Icon: LuStore },
    { key: "rider" as const, label: "Riders", count: riders.length, Icon: LuBike },
  ];

  return (
    <Page width="xl">
      <PageHeader
        eyebrow="Admin"
        title="Admin Dashboard"
        description="Review new partners before they go live on the platform."
      />

      <motion.div variants={stagger(0.06)} initial="hidden" animate="show" className="mb-8 grid grid-cols-2 gap-3 sm:max-w-md">
        <StatTile label="Restaurants pending" value={loading ? "…" : restaurant.length} icon={<LuStore className="h-4 w-4" />} />
        <StatTile label="Riders pending" value={loading ? "…" : riders.length} icon={<LuBike className="h-4 w-4" />} />
      </motion.div>

      <div className="mb-6 inline-flex rounded-full bg-cream-200 p-1" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`relative flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
              tab === t.key ? "text-ink-950" : "text-ink-500"
            }`}
          >
            {tab === t.key && (
              <motion.span
                layoutId="admin-tab"
                className="absolute inset-0 rounded-full bg-white shadow-card"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            <t.Icon className="relative h-4 w-4" />
            <span className="relative">{t.label}</span>
            <span className="relative rounded-full bg-ink-900 px-1.5 text-[11px] font-bold text-white">{t.count}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <RestaurantCardSkeleton key={i} />
          ))}
        </div>
      ) : tab === "restaurant" ? (
        restaurant.length === 0 ? (
          <EmptyState icon={<LuShieldCheck />} title="No pending restaurants" description="You're all caught up." />
        ) : (
          <motion.div
            key="restaurants"
            variants={stagger(0.05)}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {restaurant.map((r) => (
              <AdminRestaurantCard key={r._id} restaurant={r} onVerify={fetchData} />
            ))}
          </motion.div>
        )
      ) : riders.length === 0 ? (
        <EmptyState icon={<LuShieldCheck />} title="No pending riders" description="You're all caught up." />
      ) : (
        <motion.div
          key="riders"
          variants={stagger(0.05)}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {riders.map((r) => (
            <RiderAdmin key={r._id} rider={r} onVerify={fetchData} />
          ))}
        </motion.div>
      )}
    </Page>
  );
};

export default Admin;
