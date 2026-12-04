import axios from "axios";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "motion/react";
import { authService } from "../main";
import toast from "react-hot-toast";
import { useGoogleLogin } from "@react-oauth/google";
import { FcGoogle } from "react-icons/fc";
import { LuBike, LuEye, LuEyeOff, LuLock, LuMail, LuShoppingBag, LuStore, LuUser } from "react-icons/lu";
import { useAppData } from "../context/AppContext";
import { useRedirectTarget } from "../components/publicRoute";
import Logo from "../components/ui/Logo";
import Button from "../components/ui/Button";
import { Field, Input } from "../components/ui/Field";
import { PHOTOS, unsplash } from "../lib/media";
import { BRAND } from "../lib/auth";
import { EASE_OUT } from "../lib/motion";

type Mode = "login" | "signup";
type Role = "customer" | "seller" | "rider";

const ROLES: { value: Role; label: string; hint: string; Icon: typeof LuStore }[] = [
  { value: "customer", label: "Customer", hint: "Order food", Icon: LuShoppingBag },
  { value: "seller", label: "Restaurant", hint: "Sell food", Icon: LuStore },
  { value: "rider", label: "Rider", hint: "Deliver orders", Icon: LuBike },
];

const isRole = (v: string | null): v is Role => v === "customer" || v === "seller" || v === "rider";

const Login = () => {
  const [params] = useSearchParams();
  const [mode, setMode] = useState<Mode>(params.get("mode") === "signup" ? "signup" : "login");
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>(isRole(params.get("role")) ? (params.get("role") as Role) : "customer");
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();
  const target = useRedirectTarget();
  const { setUser, setIsAuth } = useAppData();

  const onAuthSuccess = (data: { token: string; user: any; message?: string }) => {
    localStorage.setItem("token", data.token);
    toast.success(data.message || "Welcome!");
    setUser(data.user);
    setIsAuth(true);
    navigate(target, { replace: true });
  };

  const errorMessage = (error: any, fallback: string) =>
    error?.response?.data?.message ||
    (error?.response ? fallback : "Server not reachable. Is the auth service running?");

  // ---------- Email / password ----------
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } =
        mode === "login"
          ? await axios.post(`${authService}/api/auth/login/email`, {
              email,
              password,
            })
          : await axios.post(`${authService}/api/auth/register`, {
              name,
              email,
              phone,
              password,
              role,
            });
      onAuthSuccess(data);
    } catch (error) {
      toast.error(errorMessage(error, "Something went wrong"));
    } finally {
      setLoading(false);
    }
  };

  // ---------- Google ----------
  const responseGoogle = async (authResult: any) => {
    if (!authResult?.code) {
      toast.error("Google sign-in was cancelled");
      return;
    }
    setLoading(true);
    try {
      const { data } = await axios.post(`${authService}/api/auth/login`, {
        code: authResult.code,
      });
      onAuthSuccess(data);
    } catch (error) {
      console.log(error);
      toast.error(errorMessage(error, "Problem while login"));
    } finally {
      setLoading(false);
    }
  };

  const googleLogin = useGoogleLogin({
    onSuccess: responseGoogle,
    onError: responseGoogle,
    flow: "auth-code",
  });

  const switchMode = (next: Mode) => {
    setMode(next);
    setPassword("");
  };

  /** Fields that only exist in sign-up fade in when the mode switches. */
  const reveal = {
    initial: { opacity: 0, y: -6 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.25, ease: EASE_OUT },
  };
  const signup = mode === "signup";

  return (
    <div className="min-h-dvh bg-cream-50 lg:grid lg:h-dvh lg:grid-cols-[1.05fr_1fr] lg:overflow-hidden">
      {/* Visual panel: pinned to the viewport so its headline is always visible */}
      <aside className="relative hidden overflow-hidden bg-ink-950 lg:block">
        <motion.img
          initial={{ scale: 1.12, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.4, ease: EASE_OUT }}
          src={unsplash(PHOTOS.spread, 1400, 80)}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-t from-ink-950 via-ink-950/40 to-ink-950/20" />
        <div className="relative flex h-full flex-col justify-between p-10 xl:p-12">
          <Link to="/" aria-label="Back to home">
            <Logo light />
          </Link>
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3, ease: EASE_OUT }}
            className="max-w-md"
          >
            <h2 className="font-display text-4xl font-bold leading-[1.05] tracking-tight text-white xl:text-5xl">
              Great food is a few taps away.
            </h2>
            <p className="mt-4 text-base text-white/75 xl:text-lg">
              Order from kitchens you love, pay securely and follow your rider live to your door.
            </p>
          </motion.div>
        </div>
      </aside>

      {/* Form column: the only part that may scroll, and only on very short screens */}
      <main className="relative flex min-h-dvh flex-col lg:min-h-0 lg:overflow-y-auto">
        {/* Mobile banner */}
        <div className="relative h-24 shrink-0 overflow-hidden sm:h-40 lg:hidden">
          <img src={unsplash(PHOTOS.spread, 900)} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-linear-to-b from-ink-950/40 to-cream-50" />
          <Link to="/" aria-label="Back to home" className="absolute left-4 top-4">
            <Logo light />
          </Link>
        </div>

        <div className="-mt-6 flex flex-1 items-start justify-center px-4 pb-6 sm:-mt-10 sm:items-center sm:pb-8 lg:mt-0 lg:px-10 lg:py-5">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
            className="relative w-full max-w-lg sm:rounded-4xl sm:bg-white sm:p-8 sm:shadow-lift sm:ring-1 sm:ring-line lg:bg-transparent lg:p-0 lg:shadow-none lg:ring-0"
          >
            <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-ink-950 sm:text-3xl">
              {signup ? `Join ${BRAND.name}` : "Welcome back"}
            </h1>
            <p className="mt-1 text-sm text-ink-500 sm:text-[15px]">
              {signup ? "Create your account to get started" : "Log in to pick up right where you left off."}
            </p>

            {/* Login / Sign up toggle */}
            <div className="relative mt-4 grid grid-cols-2 rounded-full sm:mt-5 bg-cream-200 p-1 text-sm font-semibold">
              {(["login", "signup"] as Mode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => switchMode(m)}
                  className={`relative h-10 rounded-full transition-colors ${mode === m ? "text-ink-950" : "text-ink-500"}`}
                >
                  {mode === m && (
                    <motion.span
                      layoutId="auth-tab"
                      className="absolute inset-0 rounded-full bg-white shadow-card"
                      transition={{ type: "spring", stiffness: 500, damping: 38 }}
                    />
                  )}
                  <span className="relative">{m === "login" ? "Log in" : "Sign up"}</span>
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4 sm:mt-5">
              {/* Sign up: [name | email] (stacked on phones) and [mobile | password]. Log in: email over password. */}
              <div className="grid grid-cols-2 gap-x-3 gap-y-3.5">
                {signup && (
                  <motion.div key="name" {...reveal} className="col-span-2 min-w-0 sm:col-span-1">
                    <Field label="Full name" htmlFor="name">
                      <Input
                        id="name"
                        type="text"
                        placeholder="Your name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoComplete="name"
                        leading={<LuUser className="h-4.5 w-4.5" />}
                        required
                      />
                    </Field>
                  </motion.div>
                )}

                <Field label="Email" htmlFor="email" className={`min-w-0 ${signup ? "col-span-2 sm:col-span-1" : "col-span-2"}`}>
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    leading={<LuMail className="h-4.5 w-4.5" />}
                    required
                  />
                </Field>

                {signup && (
                  <motion.div key="phone" {...reveal} className="min-w-0">
                    <Field label="Mobile number" htmlFor="phone">
                      <div className="flex">
                        <span className="flex items-center rounded-l-2xl bg-cream-100 px-2.5 text-sm sm:px-3 font-semibold text-ink-500 ring-1 ring-inset ring-line">
                          +91
                        </span>
                        <div className="min-w-0 flex-1">
                          <Input
                            id="phone"
                            type="tel"
                            placeholder="10 digits"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                            className="rounded-l-none tabular-nums max-sm:px-3"
                            autoComplete="tel-national"
                            inputMode="numeric"
                            pattern="[6-9][0-9]{9}"
                            title="Enter a valid 10-digit Indian mobile number"
                            required
                          />
                        </div>
                      </div>
                    </Field>
                  </motion.div>
                )}

                <Field label="Password" htmlFor="password" className={`min-w-0 ${signup ? "" : "col-span-2"}`}>
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder={signup ? "6+ characters" : "Your password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={signup ? "new-password" : "current-password"}
                    minLength={signup ? 6 : undefined}
                    leading={<LuLock className={`h-4.5 w-4.5 ${signup ? "hidden sm:block" : ""}`} />}
                    className={signup ? "max-sm:pl-3.5" : ""}
                    trailing={
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="grid h-9 w-9 place-items-center rounded-full text-ink-400 hover:bg-ink-100 hover:text-ink-700"
                      >
                        {showPassword ? <LuEyeOff className="h-4.5 w-4.5" /> : <LuEye className="h-4.5 w-4.5" />}
                      </button>
                    }
                    required
                  />
                </Field>
              </div>

              {signup && (
                <motion.div key="roles" {...reveal}>
                  <p id="role-label" className="mb-1.5 text-[13px] font-semibold text-ink-700">
                    I want to join as
                  </p>
                  <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-labelledby="role-label">
                    {ROLES.map(({ value, label, hint, Icon }) => {
                      const active = role === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setRole(value)}
                          title={hint}
                          className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 py-1.5 text-center transition-all sm:min-h-11 sm:flex-row sm:gap-2 sm:px-2 sm:py-0 ${
                            active
                              ? "bg-brand-50 text-brand-700 ring-2 ring-brand-400"
                              : "bg-white text-ink-600 ring-1 ring-line hover:ring-ink-200"
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0 sm:h-4.5 sm:w-4.5" />
                          <span className="text-[13px] font-bold sm:text-sm">{label}</span>
                          <span className="sr-only">: {hint}</span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              <Button type="submit" size="lg" block loading={loading} className="mt-1">
                {loading ? "Please wait..." : signup ? "Create account" : "Log in"}
              </Button>
            </form>

            <div className="my-4 flex items-center gap-3 text-xs font-semibold text-ink-400">
              <div className="h-px flex-1 bg-line" />
              OR
              <div className="h-px flex-1 bg-line" />
            </div>

            <Button
              variant="secondary"
              size="lg"
              block
              onClick={() => googleLogin()}
              disabled={loading}
              icon={<FcGoogle size={20} />}
            >
              Continue with Google
            </Button>

            <p className="mt-4 text-center text-sm text-ink-500">
              {signup ? "Already have an account? " : `New to ${BRAND.name}? `}
              <button
                type="button"
                onClick={() => switchMode(signup ? "login" : "signup")}
                className="font-bold text-brand-600 hover:underline"
              >
                {signup ? "Log in" : "Create an account"}
              </button>
            </p>

            <p className="mt-2 text-center text-xs text-ink-400">
              By continuing, you agree with our <span className="text-ink-600 underline">Terms of Service</span> &{" "}
              <span className="text-ink-600 underline">Privacy Policy</span>
            </p>
          </motion.div>
        </div>
      </main>
    </div>
  );
};

export default Login;
