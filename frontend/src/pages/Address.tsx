import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import L from "leaflet";
import { motion, AnimatePresence } from "motion/react";
import { LuLocateFixed, LuMapPin, LuMapPinned, LuPhone, LuPlus, LuTrash2 } from "react-icons/lu";
import { restaurantService } from "../main";
import { useAppData } from "../context/AppContext";
import { authHeaders } from "../lib/auth";
import { fadeUp, stagger } from "../lib/motion";
import { Page, PageHeader } from "../components/layout/Page";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import { Field, Input } from "../components/ui/Field";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import { ListRowSkeleton } from "../components/ui/Skeleton";

// Fix leaflet marker icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",

  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",

  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

interface Address {
  _id: string;
  formattedAddress: string;
  mobile: number;
}

// Click-to-select location
const LocationPicker = ({ setLocation }: { setLocation: (lat: number, lng: number) => void }) => {
  useMapEvents({
    click(e) {
      setLocation(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

// Locate me button
const LocateMeButton = ({ onLocate }: { onLocate: (lat: number, lng: number) => void }) => {
  const map = useMap();
  const locateUser = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation not supported");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        map.flyTo([latitude, longitude], 16, { animate: true });
        onLocate(latitude, longitude);
      },
      () => toast.error("Location permission denied")
    );
  };
  return (
    <button
      type="button"
      onClick={locateUser}
      className="absolute right-3 top-3 z-1000 flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-ink-800 shadow-float transition-colors hover:bg-cream-100"
    >
      <LuLocateFixed className="h-4 w-4 text-brand-500" />
      Use current location
    </button>
  );
};

/** Re-centres the map once the user's location becomes known. */
const RecenterOnce = ({ center }: { center: [number, number] | null }) => {
  const map = useMap();
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (center && !done) {
      map.setView(center, 15);
      setDone(true);
    }
  }, [center, done, map]);
  return null;
};

const AddAddressPage = () => {
  const { location } = useAppData();
  const [addresses, setAddresses] = useState<Address[]>([]);

  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Address | null>(null);
  // Form state
  const [mobile, setMobile] = useState("");
  const [formattedAddress, setFormattedAddress] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [resolving, setResolving] = useState(false);

  // Reverse geocoding
  const fetchFormattedAddress = async (lat: number, lng: number) => {
    try {
      setResolving(true);
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
      const data = await res.json();
      setFormattedAddress(data.display_name || "");
    } catch {
      toast.error("Failed to fetch address");
    } finally {
      setResolving(false);
    }
  };
  const setLocation = (lat: number, lng: number) => {
    setLatitude(lat);
    setLongitude(lng);
    fetchFormattedAddress(lat, lng);
  };
  // Fetch addresses
  const fetchAddresses = async () => {
    try {
      const { data } = await axios.get(`${restaurantService}/api/address/all`, authHeaders());
      setAddresses(data || []);
    } catch {
      toast.error("Failed to load addresses");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchAddresses();
  }, []);
  // Add address
  const addAddress = async () => {
    if (!mobile || !formattedAddress || latitude === null || longitude === null) {
      toast.error("Please select location on map");
      return;
    }
    try {
      setAdding(true);
      await axios.post(
        `${restaurantService}/api/address/new`,
        {
          formattedAddress,
          mobile,
          latitude,
          longitude,
        },
        authHeaders()
      );
      toast.success("Address added");
      setMobile("");
      setFormattedAddress("");

      setLatitude(null);
      setLongitude(null);
      fetchAddresses();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed");
    } finally {
      setAdding(false);
    }
  };
  // Delete address
  const deleteAddress = async (id: string) => {
    try {
      setDeletingId(id);
      await axios.delete(`${restaurantService}/api/address/${id}`, authHeaders());
      toast.success("Address deleted");
      fetchAddresses();
    } catch {
      toast.error("Failed to delete address");
    } finally {
      setDeletingId(null);
      setPendingDelete(null);
    }
  };

  const userCenter: [number, number] | null = location ? [location.latitude, location.longitude] : null;

  return (
    <Page width="lg">
      <PageHeader
        back
        eyebrow="Delivery"
        title="Select Delivery Address"
        description="Tap the map to drop a pin, or use your current location."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <div className="space-y-4">
          <div className="relative h-80 w-full overflow-hidden rounded-4xl shadow-card ring-1 ring-line sm:h-105">
            <MapContainer
              center={[latitude || userCenter?.[0] || 28.6139, longitude || userCenter?.[1] || 77.209]}
              zoom={13}
              className="h-full w-full"
              style={{ height: "100%", width: "100%" }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              />
              <LocationPicker setLocation={setLocation} />
              <LocateMeButton onLocate={setLocation} />
              <RecenterOnce center={latitude ? null : userCenter} />
              {latitude && longitude && <Marker position={[latitude, longitude]} />}
            </MapContainer>
          </div>

          <Card title="New address" icon={<LuMapPinned className="h-4 w-4" />}>
            <AnimatePresence mode="wait">
              {formattedAddress || resolving ? (
                <motion.div
                  key="addr"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mb-4 flex gap-3 rounded-2xl bg-basil-50 p-3.5 text-sm text-basil-700 ring-1 ring-basil-100"
                >
                  <LuMapPin className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{resolving ? "Finding address…" : formattedAddress}</span>
                </motion.div>
              ) : (
                <motion.p key="hint" className="mb-4 rounded-2xl bg-cream-100 p-3.5 text-sm text-ink-500">
                  No location selected yet. Tap anywhere on the map.
                </motion.p>
              )}
            </AnimatePresence>
            <div className="space-y-4">
              <Field label="Mobile number" htmlFor="mobile">
                <Input
                  id="mobile"
                  type="number"
                  inputMode="numeric"
                  placeholder="Mobile number"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  leading={<LuPhone className="h-4 w-4" />}
                />
              </Field>
              <Button block size="lg" loading={adding} onClick={addAddress} icon={<LuPlus className="h-4 w-4" />}>
                Save Address
              </Button>
            </div>
          </Card>
        </div>

        <section>
          <h2 className="mb-3 font-display text-lg font-semibold text-ink-900">Saved Addresses</h2>
          {loading ? (
            <div className="space-y-3">
              <ListRowSkeleton />
              <ListRowSkeleton />
            </div>
          ) : addresses.length === 0 ? (
            <p className="rounded-3xl bg-white p-6 text-center text-sm text-ink-500 ring-1 ring-line">
              No addresses saved
            </p>
          ) : (
            <motion.ul variants={stagger(0.05)} initial="hidden" animate="show" className="space-y-3">
              {addresses.map((addr) => (
                <motion.li
                  variants={fadeUp}
                  key={addr._id}
                  className="flex items-start gap-3 rounded-3xl bg-white p-4 shadow-card ring-1 ring-line"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600">
                    <LuMapPin className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-semibold text-ink-900">{addr.formattedAddress}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-500">
                      <LuPhone className="h-3 w-3" /> {addr.mobile}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingDelete(addr)}
                    disabled={deletingId === addr._id}
                    aria-label="Delete address"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                  >
                    <LuTrash2 className="h-4 w-4" />
                  </button>
                </motion.li>
              ))}
            </motion.ul>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete this address?"
        description={pendingDelete?.formattedAddress}
        confirmLabel="Delete"
        icon={<LuTrash2 />}
        loading={!!deletingId}
        onConfirm={() => pendingDelete && deleteAddress(pendingDelete._id)}
        onClose={() => !deletingId && setPendingDelete(null)}
      />
    </Page>
  );
};

export default AddAddressPage;
