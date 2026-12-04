import { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "motion/react";
import { LuLock, LuMapPinOff } from "react-icons/lu";
import { restaurantService } from "../../main";
import { useAppData } from "../../context/AppContext";
import type { IRestaurant } from "../../types";
import { stagger } from "../../lib/motion";
import RestaurantCard from "../RestaurantCard";
import { RestaurantCardSkeleton } from "../ui/Skeleton";
import Button from "../ui/Button";
import { SectionHeading } from "./LandingSections";

type State = "loading" | "ready" | "locked" | "no-location" | "empty";

/**
 * Real restaurants near the visitor. Uses the same /api/restaurant/all endpoint as Home.
 * If the API requires sign-in for browsing, a sign-in prompt is shown instead.
 */
const NearbyPreview = ({ onSignIn }: { onSignIn: () => void }) => {
  const { location, loadingLocation } = useAppData();
  const [state, setState] = useState<State>("loading");
  const [restaurants, setRestaurants] = useState<IRestaurant[]>([]);

  useEffect(() => {
    if (!location) {
      setState(loadingLocation ? "loading" : "no-location");
      return;
    }
    let cancelled = false;
    setState("loading");
    axios
      .get(`${restaurantService}/api/restaurant/all`, {
        params: { latitude: location.latitude, longitude: location.longitude, search: "" },
      })
      .then(({ data }) => {
        if (cancelled) return;
        const list: IRestaurant[] = data.restaurants ?? [];
        setRestaurants(list.slice(0, 8));
        setState(list.length ? "ready" : "empty");
      })
      .catch(() => !cancelled && setState("locked"));
    return () => {
      cancelled = true;
    };
  }, [location, loadingLocation]);

  return (
    <section className="mx-auto max-w-7xl px-4 pb-4 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Popular near you"
        title="Kitchens around you"
        description="Verified restaurants close to where you are, open ones first."
      />

      {state === "loading" && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <RestaurantCardSkeleton key={i} />
          ))}
        </div>
      )}

      {state === "ready" && (
        <motion.div
          variants={stagger(0.06)}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {restaurants.map((r) => (
            <RestaurantCard key={r._id} restaurant={r} />
          ))}
        </motion.div>
      )}

      {(state === "locked" || state === "no-location" || state === "empty") && (
        <div className="relative overflow-hidden rounded-4xl ring-1 ring-line">
          <div className="grid grid-cols-1 gap-5 p-5 opacity-60 blur-[3px] sm:grid-cols-2 lg:grid-cols-4" aria-hidden>
            {Array.from({ length: 4 }).map((_, i) => (
              <RestaurantCardSkeleton key={i} />
            ))}
          </div>
          <div className="absolute inset-0 grid place-items-center bg-cream-50/40 p-6">
            <div className="max-w-md rounded-[1.75rem] bg-white p-7 text-center shadow-lift ring-1 ring-line">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-2xl text-brand-600">
                {state === "no-location" ? <LuMapPinOff /> : <LuLock />}
              </span>
              <h3 className="mt-4 font-display text-xl font-semibold text-ink-900">
                {state === "no-location"
                  ? "Turn on location to see kitchens near you"
                  : state === "empty"
                    ? "We're not in your area just yet"
                    : "Sign in to see what's cooking nearby"}
              </h3>
              <p className="mt-2 text-sm text-ink-500">
                {state === "no-location"
                  ? "We use your location only to find restaurants that deliver to you."
                  : state === "empty"
                    ? "New kitchens join every week. Create an account and we'll be ready when they are."
                    : "Live menus, prices and open kitchens around you are one tap away."}
              </p>
              <Button className="mt-5" onClick={onSignIn}>
                {state === "locked" ? "Sign in to explore" : "Create a free account"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default NearbyPreview;
