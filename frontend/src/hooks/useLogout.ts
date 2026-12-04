import axios from "axios";
import toast from "react-hot-toast";
import { useAppData } from "../context/AppContext";
import { restaurantService } from "../main";
import { authHeaders } from "../lib/auth";

/**
 * Clears the session exactly like the existing logout handlers
 * (empty token, user null, isAuth false). Sellers close their restaurant first.
 */
export const useLogout = () => {
  const { setUser, setIsAuth } = useAppData();

  return async (options: { closeRestaurant?: boolean; message?: string } = {}) => {
    if (options.closeRestaurant) {
      try {
        await axios.put(`${restaurantService}/api/restaurant/status`, { status: false }, authHeaders());
      } catch (error) {
        console.log(error);
      }
    }
    localStorage.setItem("token", "");
    setUser(null);
    setIsAuth(false);
    toast.success(options.message || "Logged out successfully");
  };
};
