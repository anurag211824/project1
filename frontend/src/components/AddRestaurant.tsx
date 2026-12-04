import { useState } from "react";
import { useAppData } from "../context/AppContext";
import toast from "react-hot-toast";
import axios from "axios";
import { motion } from "motion/react";
import { LuImagePlus, LuLoaderCircle, LuMapPin, LuPhone, LuStore } from "react-icons/lu";
import { restaurantService } from "../main";
import { useLogout } from "../hooks/useLogout";
import { authHeaders } from "../lib/auth";
import { apiError } from "../lib/format";
import { fadeUp, stagger } from "../lib/motion";
import { Field, FileDrop, Input, Textarea } from "./ui/Field";
import Button from "./ui/Button";
import DashboardHeader from "./layout/DashboardHeader";

interface props {
  fetchMyRestaurant: () => Promise<void>;
}

const AddRestaurant = ({ fetchMyRestaurant }: props) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { loadingLocation, location, user } = useAppData();
  const logout = useLogout();

  const handleSubmit = async () => {
    if (!name || !image || !location) {
      toast.error("All field are required");
      return;
    }

    const formData = new FormData();

    formData.append("name", name);
    formData.append("description", description);
    formData.append("latitude", String(location.latitude));
    formData.append("longitude", String(location.longitude));
    formData.append("formattedAddress", location.formattedAddress);
    formData.append("file", image);
    formData.append("phone", phone);

    try {
      setSubmitting(true);
      await axios.post(`${restaurantService}/api/restaurant/new`, formData, authHeaders());

      toast.success("Restaurant Added successfully");
      fetchMyRestaurant();
    } catch (error: any) {
      toast.error(apiError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-cream-50">
      <DashboardHeader user={user} roleLabel="Partner" onLogout={() => logout()} />
      <div className="mx-auto max-w-xl px-4 py-8 sm:py-12">
        <motion.div variants={stagger(0.08)} initial="hidden" animate="show">
          <motion.span
            variants={fadeUp}
            className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-500 text-white shadow-brand"
          >
            <LuStore className="h-7 w-7" />
          </motion.span>
          <motion.h1 variants={fadeUp} className="mt-5 font-display text-3xl font-bold tracking-tight text-ink-950">
            Add Your Restaurant
          </motion.h1>
          <motion.p variants={fadeUp} className="mt-2 text-[15px] text-ink-500">
            Tell customers about your kitchen. Once an admin verifies it, you'll appear in search near you.
          </motion.p>

          <motion.div
            variants={fadeUp}
            className="mt-8 space-y-4 rounded-4xl bg-white p-5 shadow-card ring-1 ring-line sm:p-7"
          >
            <Field label="Restaurant name" htmlFor="rest-name">
              <Input id="rest-name" placeholder="e.g. Spice Route" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Contact number" htmlFor="rest-phone">
              <Input
                id="rest-phone"
                type="number"
                inputMode="numeric"
                placeholder="Contact Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                leading={<LuPhone className="h-4 w-4" />}
              />
            </Field>
            <Field label="Description" htmlFor="rest-desc" hint="Tip: list cuisines separated by •, e.g. North Indian • Biryani">
              <Textarea
                id="rest-desc"
                placeholder="Restaurant Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Field>
            <Field label="Cover photo">
              <FileDrop
                file={image}
                onChange={setImage}
                label="Upload restaurant image"
                hint="Landscape photos look best"
                icon={<LuImagePlus />}
              />
            </Field>

            <div className="flex items-start gap-3 rounded-2xl bg-cream-100 p-4">
              {loadingLocation ? (
                <LuLoaderCircle className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-brand-500" />
              ) : (
                <LuMapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-500" />
              )}
              <div className="text-sm">
                <p className="font-semibold text-ink-800">Restaurant location</p>
                <p className="text-ink-500">
                  {loadingLocation
                    ? "Fetching you location..."
                    : location?.formattedAddress || "Location not available"}
                </p>
              </div>
            </div>

            <Button size="lg" block loading={submitting} onClick={handleSubmit}>
              {submitting ? "Submitting..." : "Add Restaurant"}
            </Button>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

export default AddRestaurant;
