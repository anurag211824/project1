import { useEffect, useState } from "react";
import { useAppData } from "../context/AppContext";
import axios from "axios";
import { restaurantService, utilsService } from "../main";
import { Link, useNavigate } from "react-router-dom";
import type { ICart, IMenuItem, IRestaurant } from "../types";
import toast from "react-hot-toast";
import { loadStripe } from "@stripe/stripe-js";
import { motion } from "motion/react";
import {
  LuArrowRight,
  LuCheck,
  LuCreditCard,
  LuLock,
  LuMapPin,
  LuPhone,
  LuPlus,
  LuReceiptText,
  LuShoppingBag,
  LuStore,
} from "react-icons/lu";
import { authHeaders, BRAND } from "../lib/auth";
import { computeBill } from "../lib/pricing";
import { formatINR } from "../lib/format";
import { Page, PageHeader } from "../components/layout/Page";
import BillSummary from "../components/cart/BillSummary";
import Card from "../components/ui/Card";
import Button, { buttonClass } from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import Skeleton from "../components/ui/Skeleton";

interface Address {
  _id: string;
  formattedAddress: string;
  mobile: number;
}

type PaymentMethod = "razorpay" | "stripe";

const PAYMENT_OPTIONS: { value: PaymentMethod; title: string; subtitle: string }[] = [
  { value: "razorpay", title: "Razorpay", subtitle: "UPI, cards, netbanking & wallets" },
  { value: "stripe", title: "Stripe", subtitle: "International cards" },
];

const Checkout = () => {
  const { cart, subTotal, quauntity } = useAppData();

  const [addresses, setAddresses] = useState<Address[]>([]);

  const [selectedAddressId, setselectedAddressId] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("razorpay");

  const [loadingAddress, setLoadingAddress] = useState(true);

  const [loadingRazorpay, setLoadingRazorpay] = useState(false);
  const [loadingStripe, setLoadingStripe] = useState(false);
  const [creatingOrder, setCreatingOrder] = useState(false);

  useEffect(() => {
    const fetchAddresses = async () => {
      if (!cart || cart.length === 0) {
        setLoadingAddress(false);
        return;
      }

      try {
        const { data } = await axios.get(`${restaurantService}/api/address/all`, authHeaders());

        setAddresses(data || []);
      } catch (error) {
        console.log(error);
      } finally {
        setLoadingAddress(false);
      }
    };

    fetchAddresses();
  }, [cart]);

  // Preselect the only saved address.
  useEffect(() => {
    if (!selectedAddressId && addresses.length === 1) setselectedAddressId(addresses[0]._id);
  }, [addresses]);

  const navigate = useNavigate();

  if (!cart || cart.length === 0) {
    return (
      <EmptyState
        className="min-h-[65vh] justify-center"
        icon={<LuShoppingBag />}
        title="Your cart is empty"
        description="Add a few dishes before heading to checkout."
        action={
          <Link to="/" className={buttonClass("primary", "md")}>
            Browse restaurants
          </Link>
        }
      />
    );
  }

  const restaurant = cart[0].restaurantId as IRestaurant;
  const { grandTotal } = computeBill(subTotal);

  const createOrder = async (paymentMethod: "razorpay" | "stripe") => {
    if (!selectedAddressId) return null;

    setCreatingOrder(true);
    try {
      const { data } = await axios.post(
        `${restaurantService}/api/order/new`,
        {
          paymentMethod,
          addressId: selectedAddressId,
        },
        authHeaders()
      );

      return data;
    } catch (error) {
      toast.error("Failed to create Order");
    } finally {
      setCreatingOrder(false);
    }
  };

  const payWithRazorpay = async () => {
    try {
      setLoadingRazorpay(true);

      const order = await createOrder("razorpay");
      if (!order) return;

      const { orderId, amount } = order;

      const { data } = await axios.post(`${utilsService}/api/payment/create`, {
        orderId,
      });

      const { razorpayOrderId, key } = data;

      const options = {
        key,
        amount: amount * 100,
        currency: "INR",
        name: BRAND.name, //your business name
        description: "Food Order Payment",
        order_id: razorpayOrderId,

        handler: async (response: any) => {
          try {
            await axios.post(`${utilsService}/api/payment/verify`, {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              orderId,
            });

            toast.success("Payment successfull 🎉");
            navigate("/paymentsuccess/" + response.razorpay_payment_id);
          } catch (error) {
            toast.error("Payment verification failed");
          }
        },
        theme: {
          color: "#f2602d",
        },
      };

      const razorpay = new (window as any).Razorpay(options);
      razorpay.open();
    } catch (error) {
      console.log(error);
      toast.error("Payment Failed please refresh page");
    } finally {
      setLoadingRazorpay(false);
    }
  };

  const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

  const payWithStripe = async () => {
    try {
      setLoadingStripe(true);
      const order = await createOrder("stripe");
      if (!order) return;

      const { orderId } = order;

      try {
        await stripePromise;

        const { data } = await axios.post(`${utilsService}/api/payment/stripe/create`, {
          orderId,
        });

        if (data.url) {
          window.location.href = data.url;
        } else {
          toast.error("failed to create payment session");
        }
      } catch (error) {
        toast.error("Payment Failed");
      }
    } catch (error) {
      console.log(error);
      toast.error("Payment failed");
    } finally {
      setLoadingStripe(false);
    }
  };

  const paying = loadingRazorpay || loadingStripe || creatingOrder;
  const canPay = !!selectedAddressId && !paying;
  const pay = () => (paymentMethod === "razorpay" ? payWithRazorpay() : payWithStripe());

  const payLabel = !selectedAddressId ? "Select an address" : `Pay ${formatINR(grandTotal)}`;

  return (
    <Page width="lg" className="pb-36 lg:pb-12">
      <PageHeader eyebrow="Almost there" title="Checkout" back="/cart" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
        <div className="space-y-6">
          {/* Address */}
          <Card
            title="Delivery address"
            icon={<LuMapPin className="h-4 w-4" />}
            action={
              <Link to="/address" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700">
                <LuPlus className="h-4 w-4" /> Add new
              </Link>
            }
          >
            {loadingAddress ? (
              <div className="space-y-3">
                <Skeleton className="h-20" />
                <Skeleton className="h-20" />
              </div>
            ) : addresses.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-ink-200 p-6 text-center">
                <p className="text-sm text-ink-500">No address found. Please add one</p>
                <Link to="/address" className={buttonClass("outline", "sm", "mt-4")}>
                  <LuPlus className="h-4 w-4" /> Add address
                </Link>
              </div>
            ) : (
              <div className="space-y-3" role="radiogroup" aria-label="Delivery address">
                {addresses.map((add) => {
                  const selected = selectedAddressId === add._id;
                  return (
                    <label
                      key={add._id}
                      className={`relative flex cursor-pointer gap-3 rounded-2xl p-4 transition-all ${
                        selected ? "bg-brand-50 ring-2 ring-brand-400" : "bg-cream-50 ring-1 ring-line hover:ring-ink-200"
                      }`}
                    >
                      <input
                        type="radio"
                        name="address"
                        className="sr-only"
                        checked={selected}
                        onChange={() => setselectedAddressId(add._id)}
                      />
                      <span
                        className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ring-2 transition-colors ${
                          selected ? "bg-brand-500 ring-brand-500" : "bg-white ring-ink-300"
                        }`}
                      >
                        {selected && <LuCheck className="h-3 w-3 text-white" />}
                      </span>
                      <span className="min-w-0">
                        <span className="line-clamp-2 text-sm font-semibold text-ink-900">{add.formattedAddress}</span>
                        <span className="mt-1 flex items-center gap-1.5 text-xs text-ink-500">
                          <LuPhone className="h-3 w-3" /> {add.mobile}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Payment */}
          <Card title="Payment method" icon={<LuCreditCard className="h-4 w-4" />}>
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment method">
              {PAYMENT_OPTIONS.map((opt) => {
                const selected = paymentMethod === opt.value;
                return (
                  <label
                    key={opt.value}
                    className={`relative flex cursor-pointer items-center gap-3 rounded-2xl p-4 transition-all ${
                      selected ? "bg-brand-50 ring-2 ring-brand-400" : "bg-cream-50 ring-1 ring-line hover:ring-ink-200"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      className="sr-only"
                      checked={selected}
                      onChange={() => setPaymentMethod(opt.value)}
                    />
                    <span
                      className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl font-display text-lg font-bold ${
                        opt.value === "razorpay" ? "bg-[#0c2451] text-white" : "bg-[#635bff] text-white"
                      }`}
                    >
                      {opt.title.charAt(0)}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-ink-900">Pay with {opt.title}</span>
                      <span className="block text-xs text-ink-500">{opt.subtitle}</span>
                    </span>
                    {selected && (
                      <motion.span
                        layoutId="pay-check"
                        className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full bg-brand-500"
                      >
                        <LuCheck className="h-3 w-3 text-white" />
                      </motion.span>
                    )}
                  </label>
                );
              })}
            </div>
            <p className="mt-4 flex items-center gap-1.5 text-xs text-ink-400">
              <LuLock className="h-3.5 w-3.5" /> Payments are processed securely. We never store your card details.
            </p>
          </Card>
        </div>

        {/* Summary */}
        <div className="space-y-4 lg:sticky lg:top-24">
          <Card title="Order summary" icon={<LuReceiptText className="h-4 w-4" />}>
            <p className="mb-4 flex items-center gap-2 rounded-2xl bg-cream-100 px-3 py-2.5 text-sm font-semibold text-ink-800">
              <LuStore className="h-4 w-4 text-brand-500" /> {restaurant.name}
            </p>
            <ul className="mb-4 space-y-2.5 border-b border-dashed border-line pb-4">
              {cart.map((cartItem: ICart) => {
                const item = cartItem.itemId as IMenuItem;

                return (
                  <li className="flex justify-between gap-3 text-sm" key={cartItem._id}>
                    <span className="min-w-0 text-ink-700">
                      <span className="mr-1.5 font-semibold text-ink-900">{cartItem.quauntity}×</span>
                      {item.name}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums text-ink-900">
                      {formatINR(item.price * cartItem.quauntity)}
                    </span>
                  </li>
                );
              })}
            </ul>
            <BillSummary subTotal={subTotal} itemCount={quauntity} />
            <div className="mt-6 hidden lg:block">
              <Button size="lg" block disabled={!canPay} loading={paying} onClick={pay}>
                {payLabel} {selectedAddressId && !paying && <LuArrowRight className="h-4 w-4" />}
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Mobile pay bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-4 py-3 pb-safe backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-3xl items-center gap-4">
          <div className="leading-tight">
            <p className="text-xs text-ink-500">Total</p>
            <p className="font-display text-xl font-bold tabular-nums text-ink-950">{formatINR(grandTotal)}</p>
          </div>
          <Button size="lg" className="flex-1" disabled={!canPay} loading={paying} onClick={pay}>
            {payLabel}
          </Button>
        </div>
      </div>
    </Page>
  );
};

export default Checkout;
