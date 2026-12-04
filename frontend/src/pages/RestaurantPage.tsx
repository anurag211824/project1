import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { motion } from "motion/react";
import { LuArrowLeft, LuLock, LuSearch, LuSearchX, LuStore, LuTruck } from "react-icons/lu";
import type { IMenuItem, IRestaurant } from "../types";
import { restaurantService } from "../main";
import { useAppData } from "../context/AppContext";
import RestaurantProfile from "../components/RestaurantProfile";
import MenuItems from "../components/MenuItems";
import EmptyState from "../components/ui/EmptyState";
import Skeleton from "../components/ui/Skeleton";
import Button from "../components/ui/Button";
import { authHeaders } from "../lib/auth";
import { getDistanceKm } from "../lib/geo";
import { formatINR } from "../lib/format";
import { FREE_DELIVERY_THRESHOLD } from "../lib/pricing";

/** Only attach the bearer token when there is one (guests may browse). */
const optionalAuth = () => (localStorage.getItem("token") ? authHeaders() : {});

const RestaurantPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuth, location } = useAppData();

  const [restaurant, setRestaurant] = useState<IRestaurant | null>(null);
  const [menuItems, setMenuItems] = useState<IMenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [menuQuery, setMenuQuery] = useState("");

  const fetchRestaurant = async () => {
    try {
      const { data } = await axios.get(`${restaurantService}/api/restaurant/${id}`, optionalAuth());

      setRestaurant(data || null);
    } catch (error: any) {
      console.log(error);
      if (error?.response?.status === 401 || error?.response?.status === 403) setNeedsLogin(true);
    } finally {
      setLoading(false);
    }
  };

  const fetchMenuItems = async () => {
    try {
      const { data } = await axios.get(`${restaurantService}/api/item/all/${id}`, optionalAuth());

      setMenuItems(data);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    if (id) {
      fetchRestaurant();
      fetchMenuItems();
    }
  }, [id]);

  const filteredItems = useMemo(() => {
    const q = menuQuery.trim().toLowerCase();
    if (!q) return menuItems;
    return menuItems.filter((i) => `${i.name} ${i.description || ""}`.toLowerCase().includes(q));
  }, [menuItems, menuQuery]);

  const distanceKm = useMemo(() => {
    if (!restaurant || !location) return null;
    const [lng, lat] = restaurant.autoLocation.coordinates;
    return getDistanceKm(location.latitude, location.longitude, lat, lng);
  }, [restaurant, location]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl sm:px-6 sm:pt-6 lg:px-8">
        <Skeleton className="h-56 rounded-none sm:h-72 sm:rounded-4xl" />
        <div className="mx-4 -mt-16 space-y-3 rounded-[1.75rem] bg-white p-6 shadow-card sm:mx-6">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
        <div className="mt-8 grid gap-5 px-4 sm:px-0 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-36" />
          ))}
        </div>
      </div>
    );
  }

  if (!restaurant) {
    if (needsLogin && !isAuth) {
      return (
        <EmptyState
          className="min-h-[60vh] justify-center"
          icon={<LuLock />}
          title="Sign in to view this menu"
          description="Log in or create a free account to see live menus and prices."
          action={
            <Button onClick={() => navigate("/login", { state: { from: `/restaurant/${id}` } })}>
              Sign in to continue
            </Button>
          }
        />
      );
    }
    return (
      <EmptyState
        className="min-h-[60vh] justify-center"
        icon={<LuSearchX />}
        title="No Restaurant with this id"
        description="It may have been removed or the link is incorrect."
        action={
          <Button variant="secondary" onClick={() => navigate("/")}>
            Back to home
          </Button>
        }
      />
    );
  }

  return (
    <div className="mx-auto max-w-6xl pb-32 sm:px-6 sm:pt-6 lg:px-8">
      <div className="relative">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))}
          aria-label="Go back"
          className="absolute left-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-ink-900 shadow-card backdrop-blur transition-transform hover:-translate-y-0.5"
        >
          <LuArrowLeft className="h-5 w-5" />
        </button>
        <RestaurantProfile
          restaurant={restaurant}
          onUpdate={setRestaurant}
          isSeller={false}
          distanceKm={distanceKm}
        />
      </div>

      <div className="px-4 sm:px-0">
        {!restaurant.isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 flex items-start gap-3 rounded-2xl bg-saffron-50 p-4 text-sm text-saffron-700 ring-1 ring-saffron-100"
          >
            <LuStore className="mt-0.5 h-4 w-4 shrink-0" />
            This kitchen is closed right now. You can still browse the menu; checkout opens when they're back.
          </motion.div>
        )}

        <div className="mt-6 flex items-center gap-3 rounded-2xl bg-basil-50 p-3.5 text-sm font-semibold text-basil-700 ring-1 ring-basil-100">
          <LuTruck className="h-5 w-5 shrink-0" />
          Free delivery on orders over {formatINR(FREE_DELIVERY_THRESHOLD)}
        </div>

        <div className="mb-5 mt-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">Menu</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-ink-950">
              {menuItems.length} {menuItems.length === 1 ? "dish" : "dishes"}
            </h2>
          </div>
          {menuItems.length > 4 && (
            <label className="flex w-full items-center gap-2 rounded-full bg-white px-4 shadow-card ring-1 ring-line focus-within:ring-2 focus-within:ring-brand-300 sm:w-72">
              <LuSearch className="h-4 w-4 text-ink-400" />
              <input
                value={menuQuery}
                onChange={(e) => setMenuQuery(e.target.value)}
                placeholder="Search this menu"
                className="h-11 min-w-0 flex-1 bg-transparent text-sm focus:outline-none"
              />
            </label>
          )}
        </div>

        {menuQuery && filteredItems.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-500">No dishes match “{menuQuery}”.</p>
        ) : (
          <MenuItems isSeller={false} items={filteredItems} onItemDeleted={() => {}} />
        )}
      </div>
    </div>
  );
};

export default RestaurantPage;
