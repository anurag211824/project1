import { useSearchParams } from "react-router-dom";
import { useAppData } from "../context/AppContext";
import { useEffect, useMemo, useState } from "react";
import type { IRestaurant } from "../types";
import axios from "axios";
import { motion } from "motion/react";
import { LuMapPin, LuMapPinOff, LuSearch, LuSearchX, LuTruck, LuX } from "react-icons/lu";
import { restaurantService } from "../main";
import RestaurantCard from "../components/RestaurantCard";
import { RestaurantCardSkeleton } from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";
import Button from "../components/ui/Button";
import Footer from "../components/layout/Footer";
import { getDistanceKm } from "../lib/geo";
import { CATEGORIES, unsplash } from "../lib/media";
import { fadeUp, stagger } from "../lib/motion";
import { firstName, formatINR, greeting } from "../lib/format";
import { authHeaders } from "../lib/auth";
import { FREE_DELIVERY_THRESHOLD } from "../lib/pricing";

const Home = () => {
  const { location, loadingLocation, user, city } = useAppData();
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get("search") || "";
  const cuisine = searchParams.get("cuisine") || "";

  const [query, setQuery] = useState(search);
  const [openOnly, setOpenOnly] = useState(false);
  const [restaurants, setRestaurants] = useState<IRestaurant[]>([]);
  const [loading, setLoading] = useState(true);

  const updateParam = (key: string, value: string) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true }
    );

  // Debounce typing into the ?search= param (the API searches restaurant names).
  useEffect(() => {
    if (query.trim() === search) return;
    const timer = setTimeout(() => updateParam("search", query.trim()), 400);
    return () => clearTimeout(timer);
  }, [query]);

  // Keep the input in sync when the URL changes from elsewhere (back button, links).
  useEffect(() => {
    setQuery((current) => (current.trim() === search ? current : search));
  }, [search]);

  const fetchRestaurants = async () => {
    if (!location?.latitude || !location?.longitude) {
      return;
    }

    try {
      setLoading(true);

      const { data } = await axios.get(`${restaurantService}/api/restaurant/all`, {
        params: {
          latitude: location.latitude,
          longitude: location.longitude,
          search,
        },
        ...authHeaders(),
      });

      setRestaurants(data.restaurants ?? []);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRestaurants();
  }, [location, search]);

  const visible = useMemo(() => {
    const needle = cuisine.toLowerCase();
    return restaurants.filter((r) => {
      if (openOnly && !r.isOpen) return false;
      if (!needle) return true;
      return `${r.name} ${r.description || ""}`.toLowerCase().includes(needle);
    });
  }, [restaurants, cuisine, openOnly]);

  const openCount = restaurants.filter((r) => r.isOpen).length;

  const distanceFor = (r: IRestaurant) => {
    if (r.distanceKm != null) return r.distanceKm;
    if (!location) return null;
    const [lng, lat] = r.autoLocation.coordinates;
    return getDistanceKm(location.latitude, location.longitude, lat, lng);
  };

  const clearFilters = () => {
    setQuery("");
    setOpenOnly(false);
    setSearchParams({}, { replace: true });
  };

  const locationOff = !location && !loadingLocation;
  const showSkeleton = !locationOff && (loading || !location);

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
        {/* Greeting */}
        <motion.div variants={stagger(0.07)} initial="hidden" animate="show">
          <motion.p variants={fadeUp} className="text-sm font-semibold text-ink-500">
            {greeting()}, {firstName(user?.name)} 👋
          </motion.p>
          <motion.h1
            variants={fadeUp}
            className="mt-1 font-display text-[1.9rem] font-bold leading-tight tracking-tight text-ink-950 sm:text-[2.6rem]"
          >
            What are we eating today?
          </motion.h1>
          <motion.p variants={fadeUp} className="mt-2 flex items-center gap-1.5 text-sm text-ink-500 sm:hidden">
            <LuMapPin className="h-4 w-4 shrink-0 text-brand-500" />
            <span className="truncate font-medium">{loadingLocation ? "Locating…" : city}</span>
          </motion.p>
        </motion.div>

        {/* Search */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.45 }}
          className="mt-5 flex items-center gap-2 rounded-full bg-white p-1.5 pl-4 shadow-card ring-1 ring-line focus-within:ring-2 focus-within:ring-brand-300 sm:max-w-2xl"
          role="search"
        >
          <LuSearch className="h-5 w-5 shrink-0 text-ink-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for restaurants"
            aria-label="Search for restaurants"
            className="h-10 min-w-0 flex-1 bg-transparent text-[15px] text-ink-900 placeholder:text-ink-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="grid h-10 w-10 place-items-center rounded-full text-ink-400 hover:bg-ink-100 hover:text-ink-700"
            >
              <LuX className="h-4 w-4" />
            </button>
          )}
        </motion.div>

        {/* Promo */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.22, duration: 0.45 }}
          className="relative mt-6 flex items-center gap-4 overflow-hidden rounded-[1.75rem] bg-linear-to-r from-brand-500 to-brand-400 p-5 text-white sm:p-6"
        >
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/20">
            <LuTruck className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-lg font-bold leading-tight sm:text-xl">
              Free delivery over {formatINR(FREE_DELIVERY_THRESHOLD)}
            </p>
            <p className="text-sm text-white/85">Applied automatically at checkout.</p>
          </div>
          <img
            src={unsplash(CATEGORIES[1].photo, 300)}
            alt=""
            className="absolute -right-6 -top-6 hidden h-36 w-36 rounded-full object-cover ring-8 ring-white/15 sm:block"
          />
        </motion.div>

        {/* Cuisine chips */}
        <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ label: "All", keyword: "", photo: "" }, ...CATEGORIES].map((c) => {
            const active = cuisine === c.keyword;
            return (
              <button
                key={c.label}
                type="button"
                onClick={() => updateParam("cuisine", c.keyword)}
                aria-pressed={active}
                className={`relative flex h-11 shrink-0 items-center gap-2 rounded-full pl-1.5 pr-4 text-sm font-semibold transition-colors ${
                  active ? "text-white" : "bg-white text-ink-700 ring-1 ring-line hover:ring-ink-200"
                } ${c.photo ? "" : "pl-4"}`}
              >
                {active && (
                  <motion.span
                    layoutId="cuisine-pill"
                    className="absolute inset-0 rounded-full bg-ink-900"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                )}
                {c.photo && (
                  <img src={unsplash(c.photo, 80)} alt="" className="relative h-8 w-8 rounded-full object-cover" />
                )}
                <span className="relative">{c.label}</span>
              </button>
            );
          })}
        </div>

        {/* Results header */}
        <div className="mb-5 mt-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink-950">
              {search ? `Results for “${search}”` : cuisine ? `${cuisine} near you` : "Restaurants near you"}
            </h2>
            {!showSkeleton && !locationOff && (
              <p className="mt-0.5 text-sm text-ink-500">
                {visible.length} {visible.length === 1 ? "place" : "places"} · {openCount} open now
              </p>
            )}
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-white py-2 pl-4 pr-2 text-sm font-semibold text-ink-700 ring-1 ring-line">
            Open now
            <input
              type="checkbox"
              className="peer sr-only"
              checked={openOnly}
              onChange={(e) => setOpenOnly(e.target.checked)}
            />
            <span className="relative h-6 w-10 rounded-full bg-ink-200 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-basil-500 peer-checked:after:translate-x-4 peer-focus-visible:outline-2 peer-focus-visible:outline-brand-500" />
          </label>
        </div>

        {locationOff ? (
          <EmptyState
            icon={<LuMapPinOff />}
            title="We need your location"
            description="Allow location access in your browser so we can show restaurants that deliver to you."
            action={<Button onClick={() => window.location.reload()}>Try again</Button>}
          />
        ) : showSkeleton ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <RestaurantCardSkeleton key={i} />
            ))}
          </div>
        ) : visible.length > 0 ? (
          <motion.div
            key={`${search}|${cuisine}|${openOnly}`}
            variants={stagger(0.05)}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {visible.map((res) => (
              <RestaurantCard key={res._id} restaurant={res} distanceKm={distanceFor(res)} />
            ))}
          </motion.div>
        ) : (
          <EmptyState
            icon={<LuSearchX />}
            title="No restaurant found"
            description={
              search || cuisine || openOnly
                ? "Nothing matches these filters right now. Try a different search or clear the filters."
                : "There are no verified restaurants within delivery range yet."
            }
            action={
              (search || cuisine || openOnly) && (
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              )
            }
          />
        )}
      </div>
      <Footer />
    </>
  );
};

export default Home;
