// Editorial food photography for marketing surfaces (landing, empty states).
// Real restaurant and dish images always come from the API.
export const unsplash = (id: string, w = 800, q = 75) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=${q}`;

export const PHOTOS = {
  bowl: "1546069901-ba9599a7e63c",
  biryani: "1563379091339-03b21ab4a4f8",
  pizza: "1513104890138-7c749659a591",
  burger: "1568901346375-23c9450c58cd",
  spread: "1504674900247-0877df9cc836",
  table: "1466978913421-dad2ebd01d17",
  curry: "1565557623262-b51c2513a641",
  momos: "1534422298391-e4f8c172dddb",
  margherita: "1574071318508-1cdbab80d002",
  northIndian: "1585937421612-70a008356fbe",
  dosa: "1668236543090-82eba5ee5976",
  chaat: "1601050690117-94f5f6fa8bd7",
  sushi: "1553621042-f6e147245754",
  cake: "1578985545062-69928b1d9587",
  buddha: "1512621776951-a57141f2eefd",
  coffee: "1509042239860-f550ce710b93",
  interior: "1517248135467-4c7edcad34c4",
} as const;

/** Cuisine shortcuts. `keyword` is matched against real restaurant names and cuisine tags. */
export const CATEGORIES = [
  { label: "Biryani", keyword: "Biryani", photo: PHOTOS.biryani },
  { label: "Pizza", keyword: "Pizza", photo: PHOTOS.margherita },
  { label: "Burgers", keyword: "Burger", photo: PHOTOS.burger },
  { label: "North Indian", keyword: "North Indian", photo: PHOTOS.northIndian },
  { label: "Chinese", keyword: "Chinese", photo: PHOTOS.momos },
  { label: "South Indian", keyword: "South Indian", photo: PHOTOS.dosa },
  { label: "Street food", keyword: "Street Food", photo: PHOTOS.chaat },
  { label: "Sushi", keyword: "Sushi", photo: PHOTOS.sushi },
  { label: "Desserts", keyword: "Dessert", photo: PHOTOS.cake },
  { label: "Healthy", keyword: "Healthy", photo: PHOTOS.buddha },
] as const;

/** Fallback when an API image is missing or fails to load. */
export const FALLBACK_FOOD = unsplash(PHOTOS.spread, 600);
