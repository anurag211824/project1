import { useNavigate, useParams } from "react-router-dom";
import { useAppData } from "../context/AppContext";
import { useEffect } from "react";
import { LuArrowRight, LuReceiptText } from "react-icons/lu";
import SuccessCard from "../components/order/SuccessCard";
import Button from "../components/ui/Button";

const PaymentSuccess = () => {
  const { paymentId } = useParams<{ paymentId: string }>();
  const navigate = useNavigate();

  const { fetchCart } = useAppData();

  useEffect(() => {
    fetchCart();
  }, []);

  return (
    <SuccessCard
      title="Payment successful"
      description="Your order has been placed. The kitchen will confirm it in a moment 🎉"
    >
      {paymentId && (
        <div className="mb-6 rounded-2xl bg-cream-100 p-3 text-left">
          <p className="text-xs font-semibold text-ink-400">Payment ID</p>
          <p className="break-all font-mono text-sm text-ink-700">{paymentId}</p>
        </div>
      )}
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

export default PaymentSuccess;
