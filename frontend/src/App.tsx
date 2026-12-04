import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";
import { MotionConfig, motion } from "motion/react";
import Home from "./pages/Home";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import ProtectedRoute from "./components/protectedRote";
import PublicRoute from "./components/publicRoute";
import Navbar from "./components/navbar";
import { useAppData } from "./context/AppContext";
import RestaurantPage from "./pages/RestaurantPage";
import Cart from "./pages/Cart";
import MobileNav, { useMobileNavVisible } from "./components/layout/MobileNav";
import CartBar from "./components/layout/CartBar";
import { LogoMark } from "./components/ui/Logo";
import { pageTransition } from "./lib/motion";
import { PageLoader } from "./components/layout/Page";

// Split screens that are rarely the first visit (maps, payments, partner apps) out of the main bundle.
const Restaurant = lazy(() => import("./pages/Restaurant"));
const RiderDashboard = lazy(() => import("./pages/RiderDashboard"));
const Admin = lazy(() => import("./pages/Admin"));
const AddAddressPage = lazy(() => import("./pages/Address"));
const Checkout = lazy(() => import("./pages/Checkout"));
const OrderPage = lazy(() => import("./pages/OrderPage"));
const Orders = lazy(() => import("./pages/Orders"));
const PaymentSuccess = lazy(() => import("./pages/PaymentSuccess"));
const OrderSuccess = lazy(() => import("./pages/OrderSuccess"));
const Account = lazy(() => import("./pages/Account"));
const SelectRole = lazy(() => import("./pages/SelectRole"));
const NotFound = lazy(() => import("./pages/NotFound"));

const Splash = () => (
  <div className="grid min-h-dvh place-items-center bg-cream-50" role="status" aria-label="Loading">
    <motion.div
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: [0.85, 1.04, 1] }}
      transition={{ duration: 0.8 }}
      className="flex flex-col items-center gap-4"
    >
      <LogoMark className="h-16 w-16 animate-pulse" />
      <span className="font-display text-2xl font-bold tracking-tight text-ink-900">
        Savor<span className="text-brand-500">ly</span>
      </span>
    </motion.div>
  </div>
);

/** "/" is the public landing page for guests and the discovery feed once signed in. */
const RootRoute = () => {
  const { isAuth, user, loading } = useAppData();
  if (loading) return null;
  if (!isAuth) return <Landing />;
  if (user?.role === null) return <Navigate to="/select-role" replace />;
  return <Home />;
};

/** Browsable by guests; signed-in users without a role still finish onboarding first. */
const BrowseRoute = () => {
  const { isAuth, user, loading } = useAppData();
  if (loading) return null;
  if (isAuth && user?.role === null) return <Navigate to="/select-role" replace />;
  return <Outlet />;
};

const Shell = () => {
  const { user } = useAppData();
  const location = useLocation();
  const navVisible = useMobileNavVisible();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [location.pathname]);

  return (
    <>
      <Navbar />
      <main className={navVisible ? "pb-24 md:pb-0" : ""}>
        {/*
          Enter-only page transition. No exit animation on purpose: an exiting page would keep
          its route guards mounted, and they could redirect when auth state changes (login/logout).
        */}
        <motion.div key={location.pathname} initial={pageTransition.initial} animate={pageTransition.animate}>
            <Suspense fallback={<PageLoader />}>
            <Routes location={location}>
              <Route path="/" element={<RootRoute />} />
              <Route element={<BrowseRoute />}>
                <Route path="/restaurant/:id" element={<RestaurantPage />} />
              </Route>
              <Route element={<PublicRoute />}>
                <Route path="/login" element={<Login />} />
              </Route>
              <Route element={<ProtectedRoute />}>
                <Route path="/paymentsuccess/:paymentId" element={<PaymentSuccess />} />
                <Route path="/orders" element={<Orders />} />
                <Route path="/order/:id" element={<OrderPage />} />
                <Route path="/ordersuccess" element={<OrderSuccess />} />
                <Route path="/address" element={<AddAddressPage />} />
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/select-role" element={<SelectRole />} />
                <Route path="/account" element={<Account />} />
                <Route
                  path="/admin"
                  element={user?.role === "admin" ? <Admin /> : <Navigate to="/" replace />}
                />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
            </Suspense>
        </motion.div>
      </main>
      <CartBar />
      <MobileNav />
    </>
  );
};

const App = () => {
  const { user, loading } = useAppData();

  if (loading) {
    return <Splash />;
  }

  // Sellers and riders get their own apps (rendered outside the router, as before).
  if (user && user.role === "seller") {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<Splash />}>
          <Restaurant />
        </Suspense>
      </MotionConfig>
    );
  }
  if (user && user.role === "rider") {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<Splash />}>
          <RiderDashboard />
        </Suspense>
      </MotionConfig>
    );
  }

  // Customers and admins (admins also get the /admin dashboard).
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Shell />
      </BrowserRouter>
    </MotionConfig>
  );
};

export default App;
