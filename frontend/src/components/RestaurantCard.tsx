import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { LuMapPin, LuNavigation } from "react-icons/lu";
import type { IRestaurant } from "../types";
import { cuisineTags } from "../lib/format";
import { formatKm } from "../lib/geo";
import { fadeUp } from "../lib/motion";
import SmartImage from "./ui/SmartImage";
import Badge from "./ui/Badge";

type props = {
  restaurant: IRestaurant;
  distanceKm?: number | null;
};

const RestaurantCard = ({ restaurant, distanceKm }: props) => {
  const { _id, name, image, isOpen, description, autoLocation } = restaurant;
  const tags = cuisineTags(description);
  const distance = formatKm(distanceKm ?? restaurant.distanceKm);

  return (
    <motion.div variants={fadeUp} layout="position">
      <Link
        to={`/restaurant/${_id}`}
        className="group block rounded-[1.75rem] bg-white p-2 shadow-card ring-1 ring-line transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-lift"
      >
        <div className="relative aspect-4/3 overflow-hidden rounded-[1.35rem] bg-cream-200">
          <SmartImage
            src={image}
            alt={name}
            className={`h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06] ${
              !isOpen ? "grayscale-[0.85]" : ""
            }`}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-ink-950/55 to-transparent" />

          <div className="absolute left-3 top-3">
            {isOpen ? (
              <Badge tone="white" dot pulse className="text-basil-700!">
                Open now
              </Badge>
            ) : (
              <Badge tone="white" className="text-ink-700!">
                Closed
              </Badge>
            )}
          </div>

          {distance && (
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-ink-950/55 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
              <LuNavigation className="h-3 w-3" /> {distance}
            </span>
          )}
        </div>

        <div className="px-2.5 pb-2.5 pt-3.5">
          <h3 className="truncate font-display text-[17px] font-semibold text-ink-900">{name}</h3>
          {tags.length > 0 ? (
            <p className="mt-1 truncate text-[13px] text-ink-500">{tags.join(" · ")}</p>
          ) : (
            <p className="mt-1 text-[13px] text-ink-400">Freshly listed</p>
          )}
          {autoLocation?.formattedAddress && (
            <p className="mt-2.5 flex items-center gap-1.5 border-t border-dashed border-line pt-2.5 text-xs text-ink-400">
              <LuMapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{autoLocation.formattedAddress}</span>
            </p>
          )}
        </div>
      </Link>
    </motion.div>
  );
};

export default RestaurantCard;
