import { useState } from "react";
import { useAppData } from "../context/AppContext";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { motion } from "motion/react";
import toast from "react-hot-toast";
import { LuArrowRight, LuBike, LuCheck, LuShoppingBag, LuStore } from "react-icons/lu";
import { authService } from "../main";
import { authHeaders } from "../lib/auth";
import { fadeUp, stagger } from "../lib/motion";
import { firstName } from "../lib/format";
import Logo from "../components/ui/Logo";
import Button from "../components/ui/Button";

type Role = "customer" | "rider" | "seller" | null;

const ROLE_INFO: Record<Exclude<Role, null>, { title: string; body: string; Icon: typeof LuStore }> = {
  customer: { title: "Customer", body: "Discover kitchens and order food to your door.", Icon: LuShoppingBag },
  seller: { title: "Restaurant partner", body: "List your restaurant, manage menus and accept orders.", Icon: LuStore },
  rider: { title: "Delivery rider", body: "Go online, pick up nearby orders and earn per delivery.", Icon: LuBike },
};

const SelectRole = () => {
  const [role, setRole] = useState<Role>(null);
  const [saving, setSaving] = useState(false);
  const { setUser, user } = useAppData();
  const navigate = useNavigate();

  const roles: Exclude<Role, null>[] = ["customer", "rider", "seller"];

  const addRole = async () => {
    try {
      setSaving(true);
      const { data } = await axios.put(`${authService}/api/auth/add/role`, { role }, authHeaders());

      localStorage.setItem("token", data.token);
      setUser(data.user);

      navigate("/", { replace: true });
    } catch (error) {
      toast.error("something went wrong");
      console.log(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-cream-50 px-4 py-10">
      <motion.div variants={stagger(0.08)} initial="hidden" animate="show" className="w-full max-w-md">
        <motion.div variants={fadeUp} className="mb-8 flex justify-center">
          <Logo />
        </motion.div>
        <motion.h1 variants={fadeUp} className="text-center font-display text-3xl font-bold tracking-tight text-ink-950">
          Choose your role
        </motion.h1>
        <motion.p variants={fadeUp} className="mt-2 text-center text-[15px] text-ink-500">
          Hi {firstName(user?.name)}, how will you be using the app?
        </motion.p>

        <div className="mt-8 space-y-3" role="radiogroup" aria-label="Role">
          {roles.map((r) => {
            const { title, body, Icon } = ROLE_INFO[r];
            const active = role === r;
            return (
              <motion.button
                variants={fadeUp}
                key={r}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setRole(r)}
                whileTap={{ scale: 0.98 }}
                className={`flex w-full items-center gap-4 rounded-3xl p-4 text-left transition-all ${
                  active ? "bg-brand-50 ring-2 ring-brand-400" : "bg-white shadow-card ring-1 ring-line hover:ring-ink-200"
                }`}
              >
                <span
                  className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl transition-colors ${
                    active ? "bg-brand-500 text-white" : "bg-cream-100 text-brand-500"
                  }`}
                >
                  <Icon className="h-6 w-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-ink-900">Continue as {title.toLowerCase()}</span>
                  <span className="block text-sm text-ink-500">{body}</span>
                </span>
                <span
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ring-2 transition-colors ${
                    active ? "bg-brand-500 ring-brand-500" : "ring-ink-200"
                  }`}
                >
                  {active && <LuCheck className="h-3.5 w-3.5 text-white" />}
                </span>
              </motion.button>
            );
          })}
        </div>

        <motion.div variants={fadeUp}>
          <Button size="lg" block className="mt-8" disabled={!role} loading={saving} onClick={addRole}>
            Next <LuArrowRight className="h-4 w-4" />
          </Button>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default SelectRole;
