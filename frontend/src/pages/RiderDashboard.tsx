import { useEffect, useRef, useState } from "react";
import { useAppData } from "../context/AppContext";
import { useSocket } from "../context/SocketContext";
import axios from "axios";
import { AnimatePresence, motion } from "motion/react";
import { riderService } from "../main";
import toast from "react-hot-toast";
import {
  LuBadgeCheck,
  LuBike,
  LuCamera,
  LuCircleDashed,
  LuHourglass,
  LuIdCard,
  LuInfo,
  LuPhone,
  LuPower,
  LuRadar,
} from "react-icons/lu";
import type { IOrder } from "../types";
import audio from "../assets/faaah.mp3";
import RiderOrderRequest from "../components/RiderOrderRequest";
import RiderCurrentOrder from "../components/RiderCurrentOrder";
import RiderOrderMap from "../components/RiderOrderMap";
import DashboardHeader from "../components/layout/DashboardHeader";
import { PageLoader } from "../components/layout/Page";
import SoundBanner from "../components/SoundBanner";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import { Field, FileDrop, Input } from "../components/ui/Field";
import { useLogout } from "../hooks/useLogout";
import { authHeaders } from "../lib/auth";
import { apiError, firstName } from "../lib/format";
import { fadeUp, stagger } from "../lib/motion";

interface IRider {
  _id: string;
  phoneNumber: string;
  aadharNumber: string;
  drivingLicenseNumber: string;
  picture: string;
  isVerified: boolean;
  isAvailble: boolean;
}

const RiderDashboard = () => {
  const { user } = useAppData();
  const { socket } = useSocket();
  const logout = useLogout();

  const [profile, setProfile] = useState<IRider | null>(null);
  const [loading, setLoading] = useState(true);

  const [toggling, setToggling] = useState(false);

  const [incomingOrders, setIncomingOrders] = useState<string[]>([]);
  const [currentOrder, setCurrentOrder] = useState<IOrder | null>(null);

  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    audioRef.current = new Audio(audio);
    audioRef.current.preload = "auto";
  }, []);

  const unlockAudio = async () => {
    try {
      if (!audioRef.current) return;
      await audioRef.current.play();
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setAudioUnlocked(true);
      toast.success("Sound Enabled");
    } catch (error) {
      toast.error("Tap again to enable sound");
    }
  };

  useEffect(() => {
    if (!socket) return;

    const onOrderAvailable = ({ orderId }: { orderId: string }) => {
      setIncomingOrders((prev) => (prev.includes(orderId) ? prev : [...prev, orderId]));

      if (audioUnlocked && audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
      }

      setTimeout(() => {
        setIncomingOrders((prev) => prev.filter((id) => id !== orderId));
      }, 10000);
    };

    socket.on("order:available", onOrderAvailable);

    return () => {
      socket.off("order:available", onOrderAvailable);
    };
  }, [socket, audioUnlocked]);

  const fetchProfile = async () => {
    try {
      const { data } = await axios.get(`${riderService}/api/rider/myprofile`, authHeaders());

      setProfile(data || null);
    } catch (error) {
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === "rider") fetchProfile();
    else setLoading(false);
  }, [user]);

  const fetchCurrentOrder = async () => {
    try {
      const { data } = await axios.get(`${riderService}/api/rider/order/current`, authHeaders());

      setCurrentOrder(data.order);
    } catch (error) {
      console.log(error);
      setCurrentOrder(null);
    }
  };

  useEffect(() => {
    fetchCurrentOrder();
  }, []);

  const toggleAvailiblity = async () => {
    if (!navigator.geolocation) {
      toast.error("Location Access Required");
      return;
    }

    setToggling(true);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await axios.patch(
            `${riderService}/api/rider/toggle`,
            {
              isAvailble: !profile?.isAvailble,
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
            },
            authHeaders()
          );

          toast.success(profile?.isAvailble ? "You are offline" : "You are online");
          fetchProfile();
        } catch (error: any) {
          toast.error(apiError(error));
        } finally {
          setToggling(false);
        }
      },
      () => {
        toast.error("Location Access Required");
        setToggling(false);
      }
    );
  };

  const [phoneNumber, setPhoneNumber] = useState("");
  const [aadharNumber, setaadharNumber] = useState("");
  const [drivingLicenseNumber, setDrivingLicenseNumber] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!navigator.geolocation) {
      toast.error("Location Access Required");
      return;
    }

    setSubmitting(true);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const formData = new FormData();

        formData.append("phoneNumber", phoneNumber);
        formData.append("aadharNumber", aadharNumber);
        formData.append("drivingLicenseNumber", drivingLicenseNumber);
        formData.append("latitude", pos.coords.latitude.toString());
        formData.append("longitude", pos.coords.longitude.toString());

        if (image) {
          formData.append("file", image);
        }

        try {
          const { data } = await axios.post(`${riderService}/api/rider/new`, formData, authHeaders());

          toast.success(data.message);
          fetchProfile();
        } catch (error: any) {
          toast.error(apiError(error));
        } finally {
          setSubmitting(false);
        }
      },
      () => {
        toast.error("Location Access Required");
        setSubmitting(false);
      }
    );
  };

  const header = <DashboardHeader user={user} roleLabel="Rider" onLogout={() => logout()} />;

  if (user?.role !== "rider") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-ink-500">You are not registered as a rider</div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-dvh bg-cream-50">
        {header}
        <PageLoader label="Loading rider details..." />
      </div>
    );
  }

  if (!profile)
    return (
      <div className="min-h-dvh bg-cream-50">
        {header}
        <div className="mx-auto max-w-lg px-4 py-8 sm:py-12">
          <motion.div variants={stagger(0.08)} initial="hidden" animate="show">
            <motion.span
              variants={fadeUp}
              className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-500 text-white shadow-brand"
            >
              <LuBike className="h-7 w-7" />
            </motion.span>
            <motion.h1 variants={fadeUp} className="mt-5 font-display text-3xl font-bold tracking-tight text-ink-950">
              Add Your Profile
            </motion.h1>
            <motion.p variants={fadeUp} className="mt-2 text-[15px] text-ink-500">
              A few details so we can verify you. Once approved, you can go online and start earning.
            </motion.p>

            <motion.div
              variants={fadeUp}
              className="mt-8 space-y-4 rounded-4xl bg-white p-5 shadow-card ring-1 ring-line sm:p-7"
            >
              <Field label="Aadhar number" htmlFor="aadhar">
                <Input
                  id="aadhar"
                  type="number"
                  inputMode="numeric"
                  placeholder="Aadhar number"
                  value={aadharNumber}
                  onChange={(e) => setaadharNumber(e.target.value)}
                  leading={<LuIdCard className="h-4 w-4" />}
                />
              </Field>
              <Field label="Contact number" htmlFor="rider-phone">
                <Input
                  id="rider-phone"
                  type="number"
                  inputMode="numeric"
                  placeholder="Contact Number"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  leading={<LuPhone className="h-4 w-4" />}
                />
              </Field>
              <Field label="Driving licence" htmlFor="dl">
                <Input
                  id="dl"
                  type="text"
                  placeholder="driving Licence"
                  value={drivingLicenseNumber}
                  onChange={(e) => setDrivingLicenseNumber(e.target.value)}
                  leading={<LuIdCard className="h-4 w-4" />}
                />
              </Field>
              <Field label="Your photo">
                <FileDrop
                  file={image}
                  onChange={setImage}
                  label="Upload your image"
                  hint="A clear, front-facing photo"
                  icon={<LuCamera />}
                />
              </Field>
              <Button size="lg" block loading={submitting} onClick={handleSubmit}>
                {submitting ? "Submitting..." : "Add Profile"}
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </div>
    );

  const online = profile.isAvailble;

  return (
    <div className="min-h-dvh bg-cream-50">
      {header}
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_1fr] lg:items-start">
          {/* Profile + availability */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4 lg:sticky lg:top-24"
          >
            <div className="rounded-4xl bg-white p-5 text-center shadow-card ring-1 ring-line">
              <div className="relative mx-auto h-24 w-24">
                <img src={profile.picture} className="h-24 w-24 rounded-full object-cover ring-4 ring-cream-100" alt="" />
                <span
                  className={`absolute bottom-1 right-1 h-5 w-5 rounded-full ring-4 ring-white ${
                    online ? "bg-basil-500" : "bg-ink-300"
                  }`}
                />
              </div>
              <p className="mt-3 font-display text-xl font-semibold text-ink-950">{user?.name}</p>
              <p className="text-sm text-ink-500">{profile.phoneNumber}</p>

              <div className="mt-3 flex justify-center gap-2">
                {profile.isVerified ? (
                  <Badge tone="basil" icon={<LuBadgeCheck className="h-3.5 w-3.5" />}>
                    Verified
                  </Badge>
                ) : (
                  <Badge tone="saffron" icon={<LuHourglass className="h-3.5 w-3.5" />}>
                    Pending
                  </Badge>
                )}
                <Badge tone={online ? "basil" : "ink"} dot pulse={online}>
                  {online ? "Online" : "Offline"}
                </Badge>
              </div>

              {profile.isVerified && !currentOrder && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={toggleAvailiblity}
                  disabled={toggling}
                  className={`mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-full text-[15px] font-bold text-white transition-colors disabled:opacity-60 ${
                    online ? "bg-ink-900 hover:bg-ink-800" : "bg-basil-500 shadow-[0_12px_28px_-12px_rgb(31_157_99/0.8)] hover:bg-basil-600"
                  }`}
                >
                  <LuPower className="h-5 w-5" />
                  {toggling ? "Updating..." : online ? "Go Offline" : "Go Online"}
                </motion.button>
              )}
            </div>

            <p className="flex gap-2.5 rounded-2xl bg-white p-4 text-sm text-ink-600 ring-1 ring-line">
              <LuInfo className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
              Please be within a 500 m radius of any restaurant (which we call a hotspot) before going online as a rider
              to receive orders.
            </p>
          </motion.section>

          {/* Work area */}
          <div className="min-w-0 space-y-5">
            <div>
              <p className="text-sm font-semibold text-ink-500">Hi {firstName(user?.name)}</p>
              <h1 className="font-display text-3xl font-bold tracking-tight text-ink-950">
                {currentOrder ? "Delivery in progress" : online ? "You're online" : "You're offline"}
              </h1>
            </div>

            {!audioUnlocked && <SoundBanner onEnable={unlockAudio} />}

            {online && incomingOrders.length > 0 && (
              <section className="space-y-3">
                <h3 className="font-semibold text-ink-700">Incoming Orders</h3>
                <AnimatePresence>
                  {incomingOrders.map((id) => (
                    <RiderOrderRequest
                      key={id}
                      orderId={id}
                      onAccepted={() => {
                        fetchProfile();
                        fetchCurrentOrder();
                      }}
                    />
                  ))}
                </AnimatePresence>
              </section>
            )}

            {currentOrder ? (
              <div className="space-y-5">
                <RiderCurrentOrder order={currentOrder} onStatusUpdate={fetchCurrentOrder} />
                <RiderOrderMap order={currentOrder} />
              </div>
            ) : (
              incomingOrders.length === 0 && (
                <div className="flex flex-col items-center rounded-4xl border-2 border-dashed border-ink-200 px-6 py-14 text-center">
                  {online ? (
                    <span className="relative grid h-16 w-16 place-items-center rounded-full bg-basil-500 text-white">
                      <span className="absolute inset-0 animate-pulse-ring rounded-full bg-basil-400" />
                      <LuRadar className="relative h-7 w-7" />
                    </span>
                  ) : (
                    <span className="grid h-16 w-16 place-items-center rounded-full bg-ink-100 text-ink-400">
                      <LuCircleDashed className="h-7 w-7" />
                    </span>
                  )}
                  <p className="mt-5 font-display text-lg font-semibold text-ink-900">
                    {!profile.isVerified
                      ? "Waiting for verification"
                      : online
                        ? "Looking for nearby orders"
                        : "Go online to receive orders"}
                  </p>
                  <p className="mt-1 max-w-sm text-sm text-ink-500">
                    {!profile.isVerified
                      ? "An admin is reviewing your documents. You'll be able to go online once approved."
                      : online
                        ? "Keep this screen open. New delivery requests pop up here with a sound."
                        : "Turn on availability when you're near a restaurant hotspot."}
                  </p>
                </div>
              )
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default RiderDashboard;
