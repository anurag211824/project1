import { Link, useNavigate } from "react-router-dom";
import { useAppData } from "../context/AppContext";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { ICart, IMenuItem, IRestaurant } from "../types";
import axios from "axios";
import { restaurantService } from "../main";
import toast from "react-hot-toast";
import { LuArrowRight, LuMapPin, LuShoppingBag, LuStore, LuTrash2 } from "react-icons/lu";
import { useCartActions } from "../hooks/useCartActions";
import { authHeaders } from "../lib/auth";
import { computeBill } from "../lib/pricing";
import { formatINR } from "../lib/format";
import { fadeUp, stagger } from "../lib/motion";
import { Page, PageHeader } from "../components/layout/Page";
import { useMobileNavVisible } from "../components/layout/MobileNav";
import BillSummary, { FreeDeliveryMeter } from "../components/cart/BillSummary";
import QuantityStepper from "../components/ui/QuantityStepper";
import SmartImage from "../components/ui/SmartImage";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import Button, { buttonClass } from "../components/ui/Button";
import Card from "../components/ui/Card";

const Cart = () => {
  const { cart, subTotal, quauntity, fetchCart } = useAppData();
  const navigate = useNavigate();
  const navVisible = useMobileNavVisible();
  const { busyId, increase, decrease } = useCartActions();

  const [clearingCart, setClearingCart] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!cart || cart.length === 0) {
    return (
      <EmptyState
        className="min-h-[65vh] justify-center"
        icon={<LuShoppingBag />}
        title="Your cart is empty"
        description="Good food is always cooking. Explore kitchens near you and add something delicious."
        action={
          <Link to="/" className={buttonClass("primary", "md")}>
            Browse restaurants <LuArrowRight className="h-4 w-4" />
          </Link>
        }
      />
    );
  }

  const restaurant = cart[0].restaurantId as IRestaurant;
  const { grandTotal } = computeBill(subTotal);

  const clearCart = async () => {
    try {
      setClearingCart(true);
      await axios.delete(`${restaurantService}/api/cart/clear`, authHeaders());

      await fetchCart();
    } catch (error) {
      toast.error("something went wrong");
    } finally {
      setClearingCart(false);
      setConfirmClear(false);
    }
  };

  const checkout = () => {
    navigate("/checkout");
  };

  const checkoutDisabled = !restaurant.isOpen;

  return (
    <Page width="lg" className="pb-40 md:pb-12">
      <PageHeader
        eyebrow="Your cart"
        title="Review your order"
        action={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConfirmClear(true)}
            disabled={clearingCart}
            icon={<LuTrash2 className="h-4 w-4" />}
          >
            Clear cart
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
        <div className="space-y-4">
          <Link
            to={`/restaurant/${restaurant._id}`}
            className="flex items-center gap-4 rounded-3xl bg-white p-4 shadow-card ring-1 ring-line transition-shadow hover:shadow-lift"
          >
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-cream-200">
              <SmartImage src={restaurant.image} alt="" className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-400">
                <LuStore className="h-3.5 w-3.5" /> Ordering from
              </p>
              <h2 className="truncate font-display text-lg font-semibold text-ink-900">{restaurant.name}</h2>
              <p className="flex items-center gap-1 truncate text-xs text-ink-500">
                <LuMapPin className="h-3 w-3 shrink-0" />
                <span className="truncate">{restaurant.autoLocation.formattedAddress}</span>
              </p>
            </div>
          </Link>

          <Card className="p-2! sm:p-3!">
            <motion.ul variants={stagger(0.05)} initial="hidden" animate="show" className="divide-y divide-line">
              <AnimatePresence initial={false}>
                {cart.map((cartItem: ICart) => {
                  const item = cartItem.itemId as IMenuItem;

                  return (
                    <motion.li
                      key={item._id}
                      variants={fadeUp}
                      layout
                      exit={{ opacity: 0, x: -30, transition: { duration: 0.2 } }}
                      className="flex items-center gap-3 p-3 sm:gap-4"
                    >
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-cream-200 sm:h-18 sm:w-18">
                        <SmartImage src={item.image} alt="" className="h-full w-full object-cover" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-semibold text-ink-900">{item.name}</h3>
                        <p className="text-sm text-ink-500">{formatINR(item.price)}</p>
                      </div>
                      <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-5">
                        <QuantityStepper
                          size="sm"
                          value={cartItem.quauntity}
                          loading={busyId === item._id}
                          onIncrease={() => increase(item._id)}
                          onDecrease={() => decrease(item._id)}
                        />
                        <p className="w-16 text-right text-sm font-bold tabular-nums text-ink-900">
                          {formatINR(item.price * cartItem.quauntity)}
                        </p>
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </motion.ul>
          </Card>

          <FreeDeliveryMeter subTotal={subTotal} />
        </div>

        <Card title="Bill details" className="lg:sticky lg:top-24">
          <BillSummary subTotal={subTotal} itemCount={quauntity} />
          <div className="mt-6 hidden lg:block">
            <Button size="lg" block onClick={checkout} disabled={checkoutDisabled}>
              {checkoutDisabled ? "Restaurant is Closed" : "Proceed to Checkout"}
              {!checkoutDisabled && <LuArrowRight className="h-4 w-4" />}
            </Button>
          </div>
        </Card>
      </div>

      {/* Mobile / tablet action bar */}
      <div
        className={`fixed inset-x-0 z-40 border-t border-line bg-white/95 px-4 py-3 backdrop-blur-xl lg:hidden ${
          navVisible ? "bottom-[calc(4.35rem+env(safe-area-inset-bottom))] md:bottom-0" : "bottom-0 pb-safe"
        }`}
      >
        <div className="mx-auto flex max-w-3xl items-center gap-4">
          <div className="leading-tight">
            <p className="text-xs text-ink-500">To pay</p>
            <p className="font-display text-xl font-bold tabular-nums text-ink-950">{formatINR(grandTotal)}</p>
          </div>
          <Button size="lg" className="flex-1" onClick={checkout} disabled={checkoutDisabled}>
            {checkoutDisabled ? "Restaurant is Closed" : "Checkout"}
            {!checkoutDisabled && <LuArrowRight className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear your cart?"
        description={`All ${quauntity} item${quauntity === 1 ? "" : "s"} from ${restaurant.name} will be removed.`}
        confirmLabel="Clear cart"
        icon={<LuTrash2 />}
        loading={clearingCart}
        onConfirm={clearCart}
        onClose={() => !clearingCart && setConfirmClear(false)}
      />
    </Page>
  );
};

export default Cart;
