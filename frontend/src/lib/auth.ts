/** Same header every authenticated call already sent: `Bearer <token from localStorage>`. */
export const authHeaders = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  },
});

export const BRAND = {
  name: "Savorly",
  tagline: "Food you'll crave, delivered",
} as const;
