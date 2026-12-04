// Mirrors the bill rules used by the backend when an order is created.
export const FREE_DELIVERY_THRESHOLD = 250;
export const DELIVERY_FEE = 49;
export const PLATFORM_FEE = 7;

export const computeBill = (subTotal: number) => {
  const deliveryFee = subTotal < FREE_DELIVERY_THRESHOLD ? DELIVERY_FEE : 0;
  const platformFee = PLATFORM_FEE;
  return {
    subTotal,
    deliveryFee,
    platformFee,
    grandTotal: subTotal + deliveryFee + platformFee,
    amountToFreeDelivery: Math.max(0, FREE_DELIVERY_THRESHOLD - subTotal),
  };
};
