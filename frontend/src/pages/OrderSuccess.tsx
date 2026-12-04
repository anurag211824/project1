import axios from "axios";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { LuArrowRight, LuCircleAlert, LuReceiptText } from "react-icons/lu";
import { utilsService } from "../main";
import { useAppData } from "../context/AppContext";
import SuccessCard from "../components/order/SuccessCard";
import Button from "../components/ui/Button";
import { PageLoader } from "../components/layout/Page";

const OrderSuccess = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { fetchCart } = useAppData();

  const sessionId = params.get("session_id");
  const [state, setState] = useState<"verifying" | "done" | "failed">(sessionId ? "verifying" : "done");

  useEffect(() => {
    const verifyPayment = async () => {
      if (!sessionId) return;

      try {
        await axios.post(`${utilsService}/api/payment/stripe/verify`, {
          sessionId,
        });

        toast.success("Payment successfull 🎉");
        setState("done");
        fetchCart();
      } catch (error) {
        toast.error("Stripe verification faild");
        console.log(error);
        setState("failed");
      }
    };

    verifyPayment();
  }, [sessionId]);

  if (state === "verifying") return <PageLoader label="Confirming your payment" />;

  if (state === "failed") {
    return (
      <SuccessCard
        tone="neutral"
        icon={<LuCircleAlert className="h-11 w-11 text-ink-500" />}
        title="We couldn't confirm the payment"
        description="If money was deducted, your order will update automatically once Stripe confirms it."
      >
        <div className="grid gap-3">
          <Button size="lg" onClick={() => navigate("/orders")} icon={<LuReceiptText className="h-4 w-4" />}>
            Check your orders
          </Button>
          <Button size="lg" variant="secondary" onClick={() => navigate("/cart")}>
            Back to cart
          </Button>
        </div>
      </SuccessCard>
    );
  }

  return (
    <SuccessCard title="Payment successful 🎉" description="Your order is confirmed and on its way to the kitchen.">
      <div className="grid gap-3">
        <Button size="lg" onClick={() => navigate("/orders")} icon={<LuReceiptText className="h-4 w-4" />}>
          Track your order
        </Button>
        <Button size="lg" variant="secondary" onClick={() => navigate("/")}>
          Order more <LuArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </SuccessCard>
  );
};

export default OrderSuccess;
