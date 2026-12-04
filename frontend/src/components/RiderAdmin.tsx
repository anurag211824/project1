import toast from "react-hot-toast";
import { useState } from "react";
import { motion } from "motion/react";
import { LuBadgeCheck, LuIdCard, LuPhone } from "react-icons/lu";
import { adminService } from "../main";
import axios from "axios";
import { authHeaders } from "../lib/auth";
import { fadeUp } from "../lib/motion";
import SmartImage from "./ui/SmartImage";
import Badge from "./ui/Badge";
import Button from "./ui/Button";

const RiderAdmin = ({ rider, onVerify }: { rider: any; onVerify: () => void }) => {
  const [verifying, setVerifying] = useState(false);

  const verify = async () => {
    try {
      setVerifying(true);
      await axios.patch(`${adminService}/api/v1/verify/rider/${rider._id}`, {}, authHeaders());
      toast.success("Rider verified");
      onVerify();
    } catch (error) {
      toast.error("Failed to verify rider");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <motion.article
      variants={fadeUp}
      layout="position"
      className="rounded-[1.75rem] bg-white p-5 shadow-card ring-1 ring-line"
    >
      <div className="flex items-center gap-4">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-cream-200">
          <SmartImage src={rider.picture} alt="" className="h-full w-full object-cover" />
        </div>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-display text-lg font-semibold text-ink-900">
            <LuPhone className="h-4 w-4 text-ink-400" /> {rider.phoneNumber}
          </p>
          <Badge tone="saffron">Pending review</Badge>
        </div>
      </div>
      <dl className="mt-4 grid gap-2 rounded-2xl bg-cream-50 p-3 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="flex items-center gap-1.5 text-ink-500">
            <LuIdCard className="h-4 w-4" /> Aadhar
          </dt>
          <dd className="font-medium tabular-nums text-ink-900">{rider.aadharNumber}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="flex items-center gap-1.5 text-ink-500">
            <LuIdCard className="h-4 w-4" /> DL number
          </dt>
          <dd className="font-medium text-ink-900">{rider.drivingLicenseNumber}</dd>
        </div>
      </dl>
      <Button
        variant="success"
        block
        className="mt-4"
        loading={verifying}
        onClick={verify}
        icon={<LuBadgeCheck className="h-4 w-4" />}
      >
        Verify Rider
      </Button>
    </motion.article>
  );
};

export default RiderAdmin;
