import { useEffect, useMemo, useState } from "react";
import type { IMenuItem, IOrder, IRestaurant } from "../types";
import axios from "axios";
import { motion } from "motion/react";
import { LuChartColumn, LuClock, LuIndianRupee, LuList, LuPlus, LuReceiptText, LuUtensils } from "react-icons/lu";
import { restaurantService } from "../main";
import { useAppData } from "../context/AppContext";
import { useLogout } from "../hooks/useLogout";
import AddRestaurant from "../components/AddRestaurant";
import RestaurantProfile from "../components/RestaurantProfile";
import MenuItems from "../components/MenuItems";
import AddMenuItem from "../components/AddMenuItem";
import RestaurantOrders from "../components/RestaurantOrders";
import DashboardHeader from "../components/layout/DashboardHeader";
import { PageLoader } from "../components/layout/Page";
import StatTile from "../components/seller/StatTile";
import SalesSummary from "../components/seller/SalesSummary";
import { authHeaders } from "../lib/auth";
import { firstName, formatINR, isActiveStatus } from "../lib/format";
import { stagger } from "../lib/motion";

type SellerTab = "menu" | "add-item" | "sales";

const TABS: { key: SellerTab; label: string; Icon: typeof LuList }[] = [
  { key: "menu", label: "Menu Items", Icon: LuList },
  { key: "add-item", label: "Add Item", Icon: LuPlus },
  { key: "sales", label: "Sales", Icon: LuChartColumn },
];

const isToday = (d: Date | string) => new Date(d).toDateString() === new Date().toDateString();

const Restaurant = () => {
  const { user } = useAppData();
  const logout = useLogout();
  const [restaurant, setRestaurant] = useState<IRestaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<SellerTab>("menu");
  const [orders, setOrders] = useState<IOrder[]>([]);

  const fetchMyRestaurant = async () => {
    try {
      const { data } = await axios.get(`${restaurantService}/api/restaurant/my`, authHeaders());

      setRestaurant(data.restaurant || null);

      if (data.token) {
        localStorage.setItem("token", data.token);
        window.location.reload();
      }
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyRestaurant();
  }, []);

  const [menuItems, setMenuItems] = useState<IMenuItem[]>([]);

  const fetchMenuItems = async (restaurantId: string) => {
    try {
      const { data } = await axios.get(`${restaurantService}/api/item/all/${restaurantId}`, authHeaders());

      setMenuItems(data);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    if (restaurant?._id) {
      fetchMenuItems(restaurant._id);
    }
  }, [restaurant]);

  const today = useMemo(() => {
    const todays = orders.filter((o) => isToday(o.createdAt) && o.paymentStatus === "paid" && o.status !== "cancelled");
    return {
      count: todays.length,
      sales: todays.reduce((s, o) => s + (o.subtotal || 0), 0),
      active: orders.filter((o) => isActiveStatus(o.status)).length,
    };
  }, [orders]);

  if (loading) return <PageLoader label="Loading your restaurant..." />;

  if (!restaurant) {
    return <AddRestaurant fetchMyRestaurant={fetchMyRestaurant} />;
  }

  const available = menuItems.filter((i) => i.isAvailable).length;

  return (
    <div className="min-h-dvh bg-cream-50">
      <DashboardHeader
        user={user}
        roleLabel="Partner"
        onLogout={() => logout({ closeRestaurant: true, message: "loggedOut successfully" })}
      />

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
        <div>
          <p className="text-sm font-semibold text-ink-500">Welcome back, {firstName(user?.name)}</p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink-950">Kitchen dashboard</h1>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
          <div className="min-w-0 space-y-6">
            <motion.div
              variants={stagger(0.06)}
              initial="hidden"
              animate="show"
              className="grid grid-cols-2 gap-3 xl:grid-cols-4"
            >
              <StatTile label="Active orders" value={today.active} icon={<LuClock className="h-4 w-4" />} />
              <StatTile label="Paid orders today" value={today.count} icon={<LuReceiptText className="h-4 w-4" />} />
              <StatTile label="Item sales today" value={formatINR(today.sales)} icon={<LuIndianRupee className="h-4 w-4" />} />
              <StatTile
                label="Dishes available"
                value={`${available}/${menuItems.length}`}
                icon={<LuUtensils className="h-4 w-4" />}
              />
            </motion.div>

            <RestaurantOrders restaurantId={restaurant._id} onOrdersChange={setOrders} />
          </div>

          <div className="lg:sticky lg:top-24">
            <RestaurantProfile restaurant={restaurant} onUpdate={setRestaurant} isSeller={true} />
          </div>
        </div>

        <section className="rounded-4xl bg-white p-2 shadow-card ring-1 ring-line">
          <div className="relative flex gap-1 overflow-x-auto rounded-[1.6rem] bg-cream-100 p-1 scrollbar-none" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`relative flex min-w-fit flex-1 items-center justify-center gap-2 rounded-[1.3rem] px-4 py-3 text-sm font-semibold transition-colors ${
                  tab === t.key ? "text-ink-950" : "text-ink-500 hover:text-ink-800"
                }`}
              >
                {tab === t.key && (
                  <motion.span
                    layoutId="seller-tab"
                    className="absolute inset-0 rounded-[1.3rem] bg-white shadow-card"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                )}
                <t.Icon className="relative h-4 w-4" />
                <span className="relative">{t.label}</span>
              </button>
            ))}
          </div>

          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="p-3 sm:p-5"
          >
            {tab === "menu" && (
              <MenuItems items={menuItems} onItemDeleted={() => fetchMenuItems(restaurant._id)} isSeller={true} />
            )}
            {tab === "add-item" && <AddMenuItem onItemAdded={() => fetchMenuItems(restaurant._id)} />}
            {tab === "sales" && <SalesSummary orders={orders} />}
          </motion.div>
        </section>
      </main>
    </div>
  );
};

export default Restaurant;
