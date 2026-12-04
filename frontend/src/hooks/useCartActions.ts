import { useMemo, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { restaurantService } from "../main";
import { useAppData } from "../context/AppContext";
import { authHeaders } from "../lib/auth";
import { apiError } from "../lib/format";
import type { IMenuItem } from "../types";

/** Same cart endpoints and payloads the menu and cart pages already used. */
export const useCartActions = () => {
  const { fetchCart } = useAppData();
  const [busyId, setBusyId] = useState<string | null>(null);

  const add = async (restaurantId: string, itemId: string) => {
    try {
      setBusyId(itemId);
      const { data } = await axios.post(
        `${restaurantService}/api/cart/add`,
        { restaurantId, itemId },
        authHeaders()
      );
      toast.success(data.message);
      await fetchCart();
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      setBusyId(null);
    }
  };

  const change = (direction: "inc" | "dec") => async (itemId: string) => {
    try {
      setBusyId(itemId);
      await axios.put(`${restaurantService}/api/cart/${direction}`, { itemId }, authHeaders());
      await fetchCart();
    } catch {
      toast.error("something went wrong");
    } finally {
      setBusyId(null);
    }
  };

  return { busyId, add, increase: change("inc"), decrease: change("dec") };
};

/** itemId -> quantity currently in the cart. */
export const useCartQuantities = () => {
  const { cart } = useAppData();
  return useMemo(() => {
    const map = new Map<string, number>();
    (cart || []).forEach((c) => {
      const id = typeof c.itemId === "string" ? c.itemId : (c.itemId as IMenuItem)?._id;
      if (id) map.set(id, c.quauntity);
    });
    return map;
  }, [cart]);
};
