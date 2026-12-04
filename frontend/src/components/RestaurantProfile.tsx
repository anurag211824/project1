import { useState } from "react";
import type { IRestaurant } from "../types";
import axios from "axios";
import { motion } from "motion/react";
import { restaurantService } from "../main";
import toast from "react-hot-toast";
import { LuCalendar, LuCheck, LuLogOut, LuMapPin, LuPencil, LuPhone, LuX } from "react-icons/lu";
import { useLogout } from "../hooks/useLogout";
import { authHeaders } from "../lib/auth";
import { apiError, cuisineTags, formatDate } from "../lib/format";
import { formatKm } from "../lib/geo";
import SmartImage from "./ui/SmartImage";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import { Field, Input, Textarea } from "./ui/Field";

interface props {
  restaurant: IRestaurant;
  isSeller: boolean;
  onUpdate: (restaurant: IRestaurant) => void;
  /** Customer view only: distance from the user. */
  distanceKm?: number | null;
}

/* ---------------- Customer hero ---------------- */

const RestaurantHero = ({ restaurant, distanceKm }: { restaurant: IRestaurant; distanceKm?: number | null }) => {
  const tags = cuisineTags(restaurant.description);
  const distance = formatKm(distanceKm);
  return (
    <section className="relative">
      <div className="relative h-56 overflow-hidden bg-cream-200 sm:h-72 sm:rounded-4xl lg:h-80">
        <motion.div
          initial={{ scale: 1.08 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          className="h-full w-full"
        >
          <SmartImage src={restaurant.image} alt={restaurant.name} className="h-full w-full object-cover" />
        </motion.div>
        <div className="absolute inset-0 bg-linear-to-t from-ink-950/70 via-ink-950/10 to-transparent" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-4 -mt-16 rounded-[1.75rem] bg-white p-5 shadow-lift ring-1 ring-line sm:mx-6 sm:-mt-20 sm:p-7"
      >
        <div className="flex flex-wrap items-center gap-2">
          {restaurant.isOpen ? (
            <Badge tone="basil" dot pulse>
              Open now
            </Badge>
          ) : (
            <Badge tone="ink">Closed right now</Badge>
          )}
          {restaurant.isVerified && <Badge tone="brand">Verified kitchen</Badge>}
        </div>
        <h1 className="mt-3 font-display text-[1.9rem] font-bold leading-tight tracking-tight text-ink-950 sm:text-4xl">
          {restaurant.name}
        </h1>
        {tags.length > 0 && <p className="mt-1.5 text-[15px] text-ink-500">{tags.join(" · ")}</p>}

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-dashed border-line pt-4 text-sm text-ink-600">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <LuMapPin className="h-4 w-4 shrink-0 text-brand-500" />
            <span className="line-clamp-1">
              {restaurant.autoLocation?.formattedAddress || "Location unavailable"}
            </span>
          </span>
          {distance && <span className="font-semibold text-ink-800">{distance} away</span>}
          {restaurant.phone ? (
            <a href={`tel:${restaurant.phone}`} className="inline-flex items-center gap-1.5 hover:text-ink-900">
              <LuPhone className="h-4 w-4 text-brand-500" /> {restaurant.phone}
            </a>
          ) : null}
        </div>
      </motion.div>
    </section>
  );
};

/* ---------------- Seller management card ---------------- */

const RestaurantProfile = ({ restaurant, isSeller, onUpdate, distanceKm }: props) => {
  const [editMode, setEditMode] = useState(false);
  const [name, setName] = useState(restaurant.name);
  const [description, setDescription] = useState(restaurant.description);
  const [isOpen, setIsOpen] = useState(restaurant.isOpen);
  const [loading, setLoading] = useState(false);
  const [toggling, setToggling] = useState(false);
  const logout = useLogout();

  if (!isSeller) return <RestaurantHero restaurant={restaurant} distanceKm={distanceKm} />;

  const toggleOpenStatus = async () => {
    try {
      setToggling(true);
      const { data } = await axios.put(
        `${restaurantService}/api/restaurant/status`,
        { status: !isOpen },
        authHeaders()
      );

      toast.success(data.message);
      setIsOpen(data.restaurant.isOpen);
    } catch (error: any) {
      console.log(error);
      toast.error(apiError(error));
    } finally {
      setToggling(false);
    }
  };

  const saveChanges = async () => {
    try {
      setLoading(true);
      const { data } = await axios.put(
        `${restaurantService}/api/restaurant/edit`,
        { name, description },
        authHeaders()
      );

      toast.success(data.message);
      onUpdate(data.restaurant);
      setEditMode(false);
    } catch (error) {
      console.log(error);
      toast.error("Failed to update");
    } finally {
      setLoading(false);
    }
  };

  const cancelEdit = () => {
    setName(restaurant.name);
    setDescription(restaurant.description);
    setEditMode(false);
  };

  return (
    <section className="overflow-hidden rounded-4xl bg-white shadow-card ring-1 ring-line">
      <div className="relative h-40 bg-cream-200">
        {restaurant.image && (
          <SmartImage src={restaurant.image} alt={restaurant.name} className="h-full w-full object-cover" />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-ink-950/60 to-transparent" />
        <div className="absolute left-4 top-4 flex gap-2">
          {isOpen ? (
            <Badge tone="white" dot pulse className="text-basil-700!">
              Accepting orders
            </Badge>
          ) : (
            <Badge tone="white">Closed</Badge>
          )}
          {!restaurant.isVerified && (
            <Badge tone="saffron" className="bg-saffron-50/95!">
              Pending verification
            </Badge>
          )}
        </div>
        {!editMode && (
          <button
            type="button"
            onClick={() => setEditMode(true)}
            aria-label="Edit restaurant details"
            className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink-700 backdrop-blur transition-colors hover:bg-white"
          >
            <LuPencil className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="space-y-4 p-5">
        {editMode ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
            <Field label="Restaurant name" htmlFor="r-name">
              <Input id="r-name" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Description" htmlFor="r-desc" hint="Cuisines separated by •, e.g. Pizza • Pasta">
              <Textarea id="r-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
            </Field>
            <div className="flex gap-2">
              <Button size="sm" onClick={saveChanges} loading={loading} icon={<LuCheck className="h-4 w-4" />}>
                Save
              </Button>
              <Button size="sm" variant="ghost" onClick={cancelEdit} icon={<LuX className="h-4 w-4" />}>
                Cancel
              </Button>
            </div>
          </motion.div>
        ) : (
          <div>
            <h2 className="font-display text-2xl font-bold text-ink-950">{restaurant.name}</h2>
            <p className="mt-1 text-sm text-ink-500">{restaurant.description || "No description added"}</p>
          </div>
        )}

        <div className="space-y-2 text-sm text-ink-600">
          <p className="flex items-start gap-2">
            <LuMapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
            {restaurant.autoLocation.formattedAddress || "Location unavalable"}
          </p>
          <p className="flex items-center gap-2 text-xs text-ink-400">
            <LuCalendar className="h-3.5 w-3.5" /> Created on {formatDate(restaurant.createdAt)}
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-cream-100 p-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-ink-900">{isOpen ? "You're open" : "You're closed"}</p>
            <p className="text-xs text-ink-500">
              {isOpen ? "Customers can order from you now." : "Open up to start receiving orders."}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isOpen}
            aria-label={isOpen ? "Close Restaurant" : "Open Restaurant"}
            onClick={toggleOpenStatus}
            disabled={toggling}
            className={`relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-60 ${
              isOpen ? "bg-basil-500" : "bg-ink-300"
            }`}
          >
            <motion.span
              layout
              transition={{ type: "spring", stiffness: 600, damping: 34 }}
              className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow ${isOpen ? "right-1" : "left-1"}`}
            />
          </button>
        </div>

        <Button
          variant="ghost"
          block
          onClick={() => logout({ closeRestaurant: true, message: "loggedOut successfully" })}
          icon={<LuLogOut className="h-4 w-4" />}
          className="text-ink-500"
        >
          Log out
        </Button>
      </div>
    </section>
  );
};

export default RestaurantProfile;
