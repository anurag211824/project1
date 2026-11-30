import axios from "axios";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { authService } from "../main";
import toast from "react-hot-toast";
import { useGoogleLogin } from "@react-oauth/google";
import { FcGoogle } from "react-icons/fc";
import { BiShoppingBag, BiStore, BiCycling } from "react-icons/bi";
import { useAppData } from "../context/AppContext";

type Mode = "login" | "signup";
type Role = "customer" | "seller" | "rider";

const ROLES: { value: Role; label: string; hint: string; Icon: typeof BiStore }[] = [
  { value: "customer", label: "Customer", hint: "Order food", Icon: BiShoppingBag },
  { value: "seller", label: "Restaurant", hint: "Sell food", Icon: BiStore },
  { value: "rider", label: "Rider", hint: "Deliver orders", Icon: BiCycling },
];

const inputClass =
  "w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-[#E23744] focus:ring-2 focus:ring-[#E23744]/20";

const Login = () => {
  const [mode, setMode] = useState<Mode>("login");
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("customer");
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();
  const { setUser, setIsAuth } = useAppData();

  const onAuthSuccess = (data: { token: string; user: any; message?: string }) => {
    localStorage.setItem("token", data.token);
    toast.success(data.message || "Welcome!");
    setUser(data.user);
    setIsAuth(true);
    navigate("/");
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

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10">
      <div className="w-full max-w-md space-y-6 rounded-2xl bg-white p-6 shadow-sm sm:p-8">
        <div className="space-y-1 text-center">
          <h1 className="text-3xl font-bold text-[#E23744]">Tomato</h1>
          <p className="text-sm text-gray-500">
            {mode === "login"
              ? "Welcome back! Log in to continue"
              : "Create your account to get started"}
          </p>
        </div>

        {/* Login / Sign up toggle */}
        <div className="grid grid-cols-2 rounded-xl bg-gray-100 p-1 text-sm font-medium">
          {(["login", "signup"] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              className={`rounded-lg py-2 transition ${
                mode === m ? "bg-white text-[#E23744] shadow-sm" : "text-gray-500"
              }`}
            >
              {m === "login" ? "Log in" : "Sign up"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <input
              type="text"
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
              autoComplete="name"
              required
            />
          )}

          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
            autoComplete="email"
            required
          />

          {mode === "signup" && (
            <div className="flex">
              <span className="flex items-center rounded-l-xl border border-r-0 border-gray-300 bg-gray-50 px-3 text-sm text-gray-500">
                +91
              </span>
              <input
                type="tel"
                placeholder="10-digit mobile number"
                value={phone}
                onChange={(e) =>
                  setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                }
                className={`${inputClass} rounded-l-none`}
                autoComplete="tel-national"
                inputMode="numeric"
                pattern="[6-9][0-9]{9}"
                title="Enter a valid 10-digit Indian mobile number"
                required
              />
            </div>
          )}

          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder={mode === "signup" ? "Password (min 6 characters)" : "Password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${inputClass} pr-16`}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              minLength={mode === "signup" ? 6 : undefined}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-500 hover:text-[#E23744]"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          {mode === "signup" && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-700">I want to join as</p>
              <div className="grid grid-cols-3 gap-2">
                {ROLES.map(({ value, label, hint, Icon }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setRole(value)}
                    className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-3 text-center transition ${
                      role === value
                        ? "border-[#E23744] bg-[#E23744]/5 text-[#E23744]"
                        : "border-gray-200 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    <Icon className="h-6 w-6" />
                    <span className="text-sm font-semibold">{label}</span>
                    <span className="text-[11px] text-gray-400">{hint}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#E23744] py-3 text-sm font-semibold text-white transition hover:bg-[#d32f3a] disabled:opacity-60"
          >
            {loading
              ? "Please wait..."
              : mode === "login"
              ? "Log in"
              : "Create account"}
          </button>
        </form>

        <div className="flex items-center gap-3 text-xs text-gray-400">
          <div className="h-px flex-1 bg-gray-200" />
          OR
          <div className="h-px flex-1 bg-gray-200" />
        </div>

        <button
          type="button"
          onClick={() => googleLogin()}
          disabled={loading}
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-medium hover:bg-gray-50 disabled:opacity-60"
        >
          <FcGoogle size={20} />
          Continue with Google
        </button>

        <p className="text-center text-sm text-gray-500">
          {mode === "login" ? "New to Tomato? " : "Already have an account? "}
          <button
            type="button"
            onClick={() => switchMode(mode === "login" ? "signup" : "login")}
            className="font-semibold text-[#E23744] hover:underline"
          >
            {mode === "login" ? "Create an account" : "Log in"}
          </button>
        </p>

        <p className="text-center text-xs text-gray-400">
          By continuing, you agree with our{" "}
          <span className="text-[#E23744]">Terms of Service</span> &{" "}
          <span className="text-[#E23744]">Privacy Policy</span>
        </p>
      </div>
    </div>
  );
};

export default Login;
