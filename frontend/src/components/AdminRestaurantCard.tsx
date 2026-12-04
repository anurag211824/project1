import axios from "axios";
import { useState } from "react";
import { motion } from "motion/react";
import { LuBadgeCheck, LuMapPin, LuPhone } from "react-icons/lu";
import { adminService } from "../main";
import toast from "react-hot-toast";
import { authHeaders } from "../lib/auth";
import { cuisineTags } from "../lib/format";
import { fadeUp } from "../lib/motion";
import SmartImage from "./ui/SmartImage";
import Badge from "./ui/Badge";
import Button from "./ui/Button";

const AdminRestaurantCard = ({ restaurant, onVerify }: { restaurant: any; onVerify: () => void }) => {
  const [verifying, setVerifying] = useState(false);

  const verify = async () => {
    try {
      setVerifying(true);
      await axios.patch(`${adminService}/api/v1/verify/restaurant/${restaurant._id}`, {}, authHeaders());
      toast.success("Restaurant verified");
      onVerify();
    } catch (error) {
      toast.error("Failed to verify restaurant");
    } finally {
      setVerifying(false);
    }
  };

  const tags = cuisineTags(restaurant.description);

  return (
    <motion.article
      variants={fadeUp}
      layout="position"
      className="overflow-hidden rounded-[1.75rem] bg-white p-2 shadow-card ring-1 ring-line"
    >
      <div className="relative aspect-16/9 overflow-hidden rounded-[1.35rem] bg-cream-200">
        <SmartImage src={restaurant.image} alt={restaurant.name} className="h-full w-full object-cover" />
        <span className="absolute left-3 top-3">
          <Badge tone="saffron" className="bg-saffron-50/95!">
            Pending review
          </Badge>
        </span>
      </div>
      <div className="space-y-2 p-3">
        <h3 className="font-display text-lg font-semibold text-ink-900">{restaurant.name}</h3>
        {tags.length > 0 && <p className="text-sm text-ink-500">{tags.join(" · ")}</p>}
        <p className="flex items-center gap-2 text-sm text-ink-600">
          <LuPhone className="h-4 w-4 text-ink-400" /> {restaurant.phone}
        </p>
        <p className="flex items-start gap-2 text-sm text-ink-600">
          <LuMapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
          <span className="line-clamp-2">{restaurant.autoLocation?.formattedAddress}</span>
        </p>
        <Button
          variant="success"
          block
          className="mt-2"
          loading={verifying}
          onClick={verify}
          icon={<LuBadgeCheck className="h-4 w-4" />}
        >
          Verify Restaurant
        </Button>
      </div>
    </motion.article>
  );
};

export default AdminRestaurantCard;
