// Seed script for the Tomato app. Run with mongosh against the Zomato_Clone DB:
//
//   docker cp scripts/seed.js tomato-mongo:/tmp/seed.js
//   docker exec tomato-mongo mongosh --quiet Zomato_Clone /tmp/seed.js
//
// Creates (or updates, if already seeded):
//   - 1 customer, 1 rider (verified + online), 10 sellers  -> all can log in with email/password
//   - 10 verified, open "home" restaurants (Patna by default) with 4-8 menu items each
//   - 5 restaurants in each of 10 more cities (Delhi, Mumbai, Bengaluru, Chennai, Hyderabad,
//     Kolkata, Pune, Lucknow, Jaipur, Ahmedabad), each with its own seller, plus one online
//     rider per city. Restaurant names are made up; the neighbourhoods and dishes are real.
//
// Customers only see restaurants within 5 km, so each city is a cluster around one
// neighbourhood: open the app near it (or fake your browser location) to see them.
//
// Safe to re-run: seeded documents are tagged with `seedKey`, menu items are
// upserted by name (IDs stay stable), so nothing is duplicated.
//
// Env overrides: SEED_LAT, SEED_LNG (centre of the 10 home restaurants; spread within ~3 km),
//                SEED_CITIES ("all" by default, "none", or a list such as "delhi,mumbai"),
//                SEED_PASSWORD (default "tomato123"),
//                SEED_CUSTOMER_EMAIL, SEED_RIDER_EMAIL (use a real Google email to adopt that account)

const crypto = require("crypto");

const env = (k, d) => (process.env[k] && process.env[k].trim()) || d;

const LAT = Number(env("SEED_LAT", "25.5701")); // Phulwari, Patna
const LNG = Number(env("SEED_LNG", "85.0918"));
const PASSWORD = env("SEED_PASSWORD", "tomato123");

const now = new Date();
const img = (id) => `https://images.unsplash.com/photo-${id}?w=800&q=80`;
const avatar = (seed) =>
  `https://api.dicebear.com/9.x/initials/png?seed=${encodeURIComponent(seed)}`;

// Same format as services/auth/src/utils/password.ts -> scrypt$<salt>$<hash>
const hashPassword = (pw) => {
  const salt = crypto.randomBytes(16).toString("hex");
  return `scrypt$${salt}$${crypto.scryptSync(pw, salt, 64).toString("hex")}`;
};

// ---------- Migrate data from the first version of this script ----------
db.users.updateOne({ seedKey: "seller" }, { $set: { seedKey: "seller-1" } });
db.restaurants.updateOne({ seedKey: "restaurant" }, { $set: { seedKey: "restaurant-1" } });

// Upsert a user by seedKey. If a user with the target email already exists
// (e.g. a real Google account), adopt it instead of creating a duplicate.
// Passwords are only set for placeholder @tomato.test accounts.
function upsertUser(seedKey, { name, email, role, phone }) {
  const byEmail = db.users.findOne({ email });
  const bySeed = db.users.findOne({ seedKey });
  const fields = { role, seedKey, updatedAt: now };
  if (phone) fields.phone = phone;
  if (email.endsWith("@tomato.test")) fields.password = hashPassword(PASSWORD);

  let _id;
  if (byEmail) {
    if (bySeed && !bySeed._id.equals(byEmail._id)) db.users.deleteOne({ _id: bySeed._id });
    _id = byEmail._id;
    db.users.updateOne({ _id }, { $set: fields });
  } else if (bySeed) {
    _id = bySeed._id;
    db.users.updateOne({ _id }, { $set: { ...fields, name, email } });
  } else {
    _id = new ObjectId();
    db.users.insertOne({
      _id, name, email, image: avatar(name), ...fields, createdAt: now, __v: 0,
    });
  }
  return db.users.findOne({ _id });
}

// ---------- Restaurants & menus ----------
// [dLat, dLng] offsets keep every restaurant within ~3 km of the centre point.
const RESTAURANTS = [
  {
    name: "Spice Route",
    description: "North Indian • Mughlai • Tandoor",
    cover: "1565557623262-b51c2513a641",
    offset: [0.0034, 0.0021],
    menu: [
      ["Butter Chicken", "Smoky tandoori chicken in a rich tomato-butter gravy", 299, "1603894584373-5ac82b2ae398"],
      ["Paneer Tikka", "Char-grilled cottage cheese with peppers & onion", 249, "1567188040759-fb8a883dc6d8"],
      ["Dal Makhani", "Black lentils slow-cooked overnight with cream", 199, "1585937421612-70a008356fbe"],
      ["Kadai Chicken", "Chicken tossed with bell peppers & kadai masala", 279, "1596797038530-2c107229654b"],
      ["Tandoori Chicken (Half)", "Classic clay-oven chicken with mint chutney", 269, "1626074353765-517a681e40be"],
      ["Veg Thali", "Paneer, dal, chole, rice, 2 rotis, raita & sweet", 229, "1546833999-b9f581a1996d"],
    ],
  },
  {
    name: "Biryani Darbar",
    description: "Biryani • Kebabs • Hyderabadi",
    cover: "1589302168068-964664d93dc0",
    offset: [-0.0062, 0.0085],
    menu: [
      ["Chicken Dum Biryani", "Long-grain basmati layered with spiced chicken", 279, "1563379091339-03b21ab4a4f8"],
      ["Hyderabadi Mutton Biryani", "Slow-cooked mutton biryani with mirchi ka salan", 349, "1589302168068-964664d93dc0"],
      ["Leg Piece Biryani", "Chicken leg biryani with raita & boiled egg", 299, "1631515243349-e0cb75fb8d3a"],
      ["Seekh Kebab (6 pcs)", "Minced mutton skewers off the charcoal grill", 259, "1599487488170-d11ec9c172f0"],
      ["Tandoori Platter", "Tandoori chicken, naan & onion salad", 399, "1617692855027-33b14f061079"],
      ["Mutton Curry & Rice", "Home-style Bihari mutton curry with steamed rice", 329, "1606843046080-45bf7a23c39f"],
    ],
  },
  {
    name: "Napoli Slice",
    description: "Pizza • Pasta • Italian",
    cover: "1565299624946-b28f40a0ae38",
    offset: [0.0108, -0.0046],
    menu: [
      ["Margherita Pizza", "San Marzano tomato, fresh mozzarella & basil", 249, "1574071318508-1cdbab80d002"],
      ["Farmhouse Pizza", "Onion, capsicum, mushroom, tomato & corn", 329, "1565299624946-b28f40a0ae38"],
      ["Spicy Chicken Pizza", "Peri-peri chicken, jalapeño & red paprika", 379, "1513104890138-7c749659a591"],
      ["Creamy Alfredo Pasta", "Fettuccine in parmesan cream sauce", 289, "1645112411341-6c4fd023714a"],
      ["Classic Tiramisu", "Espresso-soaked ladyfingers & mascarpone", 199, "1571877227200-a0d98ea607e9"],
    ],
  },
  {
    name: "Burger Barn",
    description: "Burgers • Fries • Shakes",
    cover: "1551782450-a2132b4ba21d",
    offset: [-0.0021, -0.0097],
    menu: [
      ["Classic Cheeseburger", "Grilled patty, cheddar, lettuce & house sauce", 179, "1568901346375-23c9450c58cd"],
      ["Double Smash Burger", "Two smashed patties, double cheese, pickles", 249, "1586190848861-99aa4a171e90"],
      ["Crispy Veg Burger", "Crunchy veg patty, tomato, lettuce & mayo", 129, "1571091718767-18b5b1457add"],
      ["Pulled Chicken Burger", "Slow-cooked BBQ chicken with slaw", 219, "1606755962773-d324e0a13086"],
      ["Peri Peri Fries", "Crispy fries tossed in peri-peri spice", 119, "1573080496219-bb080dd4f877"],
      ["Chicken Strips (5 pcs)", "Golden fried chicken tenders with dip", 199, "1562967914-608f82629710"],
      ["Oreo Thick Shake", "Vanilla ice cream blended with Oreo cookies", 149, "1572490122747-3968b75cc699"],
    ],
  },
  {
    name: "Dragon Wok",
    description: "Chinese • Momos • Noodles",
    cover: "1534422298391-e4f8c172dddb",
    offset: [0.0152, 0.0113],
    menu: [
      ["Steamed Momos (8 pcs)", "Veg or chicken momos with spicy red chutney", 109, "1534422298391-e4f8c172dddb"],
      ["Pan-Fried Dumplings", "Crispy-bottomed pork-style chicken dumplings", 169, "1496116218417-1a781b1c416c"],
      ["Chicken Hakka Noodles", "Wok-tossed noodles with veggies & soy", 189, "1585032226651-759b368d7246"],
      ["Veg Fried Rice", "Wok-fried rice with spring onion & vegetables", 159, "1512058564366-18510be2db19"],
      ["Hot & Sour Noodle Soup", "Spicy, tangy broth with noodles & chicken", 149, "1555126634-323283e090fa"],
    ],
  },
  {
    name: "Dakshin Express",
    description: "South Indian • Dosa • Idli",
    cover: "1668236543090-82eba5ee5976",
    offset: [-0.0118, -0.0034],
    menu: [
      ["Masala Dosa", "Crispy dosa with potato masala, sambar & chutneys", 129, "1668236543090-82eba5ee5976"],
      ["Idli Sambar (4 pcs)", "Soft steamed idlis with coconut chutney", 89, "1589301760014-d929f3979dbc"],
      ["Idli Vada Combo", "2 idli + 1 medu vada with sambar", 109, "1630383249896-424e482df921"],
      ["South Indian Meals", "Rice, sambar, rasam, poriyal & payasam on banana leaf", 199, "1625398407796-82650a8c135f"],
      ["Cold Coffee", "Chilled coffee with milk and ice", 99, "1461023058943-07fcbe16d735"],
    ],
  },
  {
    name: "Chatkara Corner",
    description: "Street Food • Chaat • Snacks",
    cover: "1601050690117-94f5f6fa8bd7",
    offset: [0.0067, -0.0152],
    menu: [
      ["Samosa (2 pcs)", "Crispy samosas stuffed with spiced potato", 39, "1601050690597-df0568f70950"],
      ["Samosa Chaat Platter", "Samosas with chutneys, chana & sev", 89, "1601050690117-94f5f6fa8bd7"],
      ["Pav Bhaji", "Buttery bhaji with 2 toasted pavs", 119, "1606491956689-2ea866880c84"],
      ["Street Snack Platter", "Vada pav, kachori & chaat combo", 149, "1613292443284-8d10ef9383fe"],
      ["Chole Kulche", "Spicy chickpea curry with soft kulcha", 109, "1546833999-b9f581a1996d"],
    ],
  },
  {
    name: "Sushi Zen",
    description: "Japanese • Sushi • Ramen",
    cover: "1553621042-f6e147245754",
    offset: [-0.0145, 0.0128],
    menu: [
      ["Chef's Sushi Platter (16 pcs)", "Assorted nigiri & maki chosen by the chef", 899, "1553621042-f6e147245754"],
      ["Salmon California Roll", "Salmon, avocado & cucumber, 8 pcs", 549, "1579871494447-9811cf80d66c"],
      ["Shoyu Chicken Ramen", "Soy broth, chicken, soft egg & noodles", 449, "1569718212165-3a8278d5f624"],
      ["Salmon Poke Bowl", "Seared salmon, greens, edamame & sesame", 499, "1546069901-ba9599a7e63c"],
    ],
  },
  {
    name: "Sugar Rush",
    description: "Desserts • Cakes • Ice Cream",
    cover: "1578985545062-69928b1d9587",
    offset: [0.0189, -0.0021],
    menu: [
      ["Chocolate Truffle Cake (500g)", "Rich dark chocolate ganache cake", 549, "1578985545062-69928b1d9587"],
      ["Raspberry Cream Pastry", "Vanilla sponge with raspberry cream", 129, "1565958011703-44f9829ba187"],
      ["Assorted Donuts (3 pcs)", "Chocolate, sprinkles & glazed donuts", 179, "1551024601-bec78aea704b"],
      ["Oreo Brownie Sundae", "Brownie, ice cream, Oreo & chocolate sauce", 189, "1563805042-7684c019e1cb"],
      ["Strawberry Ice Cream Cone", "Two scoops of fresh strawberry ice cream", 99, "1497034825429-c343d7c6a68f"],
      ["Fluffy Pancakes", "Stack of 3 with maple syrup & butter", 169, "1567620905732-2d1ec7ab7445"],
      ["Banana French Toast", "Brioche toast with banana & blueberries", 189, "1484723091739-30a097e8f929"],
    ],
  },
  {
    name: "Green Bowl Café",
    description: "Healthy • Salads • Coffee",
    cover: "1512621776951-a57141f2eefd",
    offset: [-0.0081, -0.0176],
    menu: [
      ["Rainbow Buddha Bowl", "Quinoa, avocado, chickpeas & roasted veggies", 279, "1512621776951-a57141f2eefd"],
      ["Greek Salad", "Cucumber, tomato, olives, feta & oregano", 229, "1540189549336-e6e99c3679fe"],
      ["Mexican Burrito Bowl", "Rice, beans, salsa, corn & sour cream", 259, "1599020792689-9fde458e7e17"],
      ["Grilled Cheese Sandwich", "Triple-cheese grilled sandwich with dip", 159, "1528735602780-2552fd46c7af"],
      ["Cappuccino", "Double shot espresso with steamed milk", 129, "1509042239860-f550ce710b93"],
      ["Iced Caramel Latte", "Espresso, milk, caramel & ice", 169, "1461023058943-07fcbe16d735"],
    ],
  },
];

// ---------- More cities ----------
// Unsplash photo IDs, the same pool the home restaurants use.
const P = {
  biryani: "1563379091339-03b21ab4a4f8",
  muttonBiryani: "1589302168068-964664d93dc0",
  legBiryani: "1631515243349-e0cb75fb8d3a",
  seekh: "1599487488170-d11ec9c172f0",
  tandooriPlatter: "1617692855027-33b14f061079",
  tandooriChicken: "1626074353765-517a681e40be",
  butterChicken: "1603894584373-5ac82b2ae398",
  paneerTikka: "1567188040759-fb8a883dc6d8",
  dal: "1585937421612-70a008356fbe",
  kadai: "1596797038530-2c107229654b",
  thali: "1546833999-b9f581a1996d",
  muttonCurry: "1606843046080-45bf7a23c39f",
  curry: "1565557623262-b51c2513a641",
  dosa: "1668236543090-82eba5ee5976",
  idli: "1589301760014-d929f3979dbc",
  idliVada: "1630383249896-424e482df921",
  meals: "1625398407796-82650a8c135f",
  coldCoffee: "1461023058943-07fcbe16d735",
  samosa: "1601050690597-df0568f70950",
  chaat: "1601050690117-94f5f6fa8bd7",
  pavBhaji: "1606491956689-2ea866880c84",
  streetPlatter: "1613292443284-8d10ef9383fe",
  momos: "1534422298391-e4f8c172dddb",
  dumplings: "1496116218417-1a781b1c416c",
  noodles: "1585032226651-759b368d7246",
  friedRice: "1512058564366-18510be2db19",
  soup: "1555126634-323283e090fa",
  margherita: "1574071318508-1cdbab80d002",
  farmhouse: "1565299624946-b28f40a0ae38",
  spicyPizza: "1513104890138-7c749659a591",
  alfredo: "1645112411341-6c4fd023714a",
  tiramisu: "1571877227200-a0d98ea607e9",
  cheeseburger: "1568901346375-23c9450c58cd",
  smash: "1586190848861-99aa4a171e90",
  vegBurger: "1571091718767-18b5b1457add",
  pulledChicken: "1606755962773-d324e0a13086",
  fries: "1573080496219-bb080dd4f877",
  strips: "1562967914-608f82629710",
  shake: "1572490122747-3968b75cc699",
  burgerCover: "1551782450-a2132b4ba21d",
  sushi: "1553621042-f6e147245754",
  californiaRoll: "1579871494447-9811cf80d66c",
  ramen: "1569718212165-3a8278d5f624",
  poke: "1546069901-ba9599a7e63c",
  cake: "1578985545062-69928b1d9587",
  pastry: "1565958011703-44f9829ba187",
  donuts: "1551024601-bec78aea704b",
  sundae: "1563805042-7684c019e1cb",
  iceCream: "1497034825429-c343d7c6a68f",
  pancakes: "1567620905732-2d1ec7ab7445",
  frenchToast: "1484723091739-30a097e8f929",
  buddhaBowl: "1512621776951-a57141f2eefd",
  greekSalad: "1540189549336-e6e99c3679fe",
  burritoBowl: "1599020792689-9fde458e7e17",
  grilledCheese: "1528735602780-2552fd46c7af",
  cappuccino: "1509042239860-f550ce710b93",
};

// Where each city's 5 restaurants sit around its centre: all within ~2 km of it.
const CITY_SPREAD = [
  [0.0034, 0.0021],
  [-0.0062, 0.0085],
  [0.0108, -0.0046],
  [-0.0021, -0.0097],
  [0.0152, 0.0113],
];

// Restaurant names are invented (no real businesses or brands); areas and dishes are real.
// `centre` is [latitude, longitude] of a well-known neighbourhood.
const CITIES = [
  {
    key: "delhi",
    name: "Delhi",
    area: "Connaught Place, New Delhi, Delhi 110001",
    centre: [28.6315, 77.2167],
    restaurants: [
      {
        name: "Dilli Darbar Kitchen",
        description: "North Indian • Mughlai • Tandoor",
        cover: P.curry,
        menu: [
          ["Butter Chicken", "Tandoori chicken in a rich tomato-butter gravy", 349, P.butterChicken],
          ["Dal Makhani", "Black lentils slow-cooked overnight with cream", 249, P.dal],
          ["Paneer Tikka", "Char-grilled cottage cheese with peppers & onion", 299, P.paneerTikka],
          ["Punjabi Thali", "Paneer, dal, chole, rice, 2 rotis, raita & sweet", 299, P.thali],
          ["Tandoori Chicken (Half)", "Clay-oven chicken with mint chutney", 329, P.tandooriChicken],
        ],
      },
      {
        name: "Chandni Chowk Chaat House",
        description: "Street Food • Chaat • Snacks",
        cover: P.chaat,
        menu: [
          ["Aloo Tikki Chaat", "Crisp potato patties with chutneys, curd & sev", 99, P.chaat],
          ["Samosa (2 pcs)", "Crispy samosas stuffed with spiced potato", 49, P.samosa],
          ["Chaat Platter", "Kachori, tikki & papdi chaat to share", 159, P.streetPlatter],
          ["Pav Bhaji", "Buttery bhaji with 2 toasted pavs", 139, P.pavBhaji],
        ],
      },
      {
        name: "Old Delhi Kebab Co.",
        description: "Biryani • Kebabs • Mughlai",
        cover: P.muttonBiryani,
        menu: [
          ["Seekh Kebab (6 pcs)", "Minced mutton skewers off the charcoal grill", 299, P.seekh],
          ["Mutton Biryani", "Slow-cooked dum biryani with tender mutton", 379, P.muttonBiryani],
          ["Chicken Biryani", "Long-grain basmati layered with spiced chicken", 299, P.biryani],
          ["Kebab Platter", "Tandoori chicken, seekh, naan & onion salad", 449, P.tandooriPlatter],
        ],
      },
      {
        name: "Janpath Momo Point",
        description: "Chinese • Momos • Tibetan",
        cover: P.momos,
        menu: [
          ["Steamed Momos (8 pcs)", "Veg or chicken momos with spicy red chutney", 129, P.momos],
          ["Fried Dumplings", "Crispy pan-fried chicken dumplings", 169, P.dumplings],
          ["Thukpa", "Tibetan noodle soup with vegetables & chicken", 179, P.soup],
          ["Chilli Garlic Noodles", "Wok-tossed noodles with chilli & garlic", 189, P.noodles],
        ],
      },
      {
        name: "CP Café & Bakes",
        description: "Desserts • Café • Bakery",
        cover: P.pastry,
        menu: [
          ["Cappuccino", "Double shot espresso with steamed milk", 149, P.cappuccino],
          ["Raspberry Cream Pastry", "Vanilla sponge with raspberry cream", 139, P.pastry],
          ["Brownie Sundae", "Warm brownie, ice cream & chocolate sauce", 199, P.sundae],
          ["Fluffy Pancakes", "Stack of 3 with maple syrup & butter", 199, P.pancakes],
        ],
      },
    ],
  },
  {
    key: "mumbai",
    name: "Mumbai",
    area: "Bandra West, Mumbai, Maharashtra 400050",
    centre: [19.0607, 72.8362],
    restaurants: [
      {
        name: "Bandra Vada Pav Co.",
        description: "Street Food • Vada Pav • Pav Bhaji",
        cover: P.pavBhaji,
        menu: [
          ["Pav Bhaji", "Butter-loaded bhaji with 2 toasted pavs", 149, P.pavBhaji],
          ["Mumbai Snack Platter", "Vada pav, kachori & chaat combo", 179, P.streetPlatter],
          ["Samosa Pav", "Samosa in a soft pav with green & tamarind chutney", 59, P.samosa],
          ["Sev Puri Chaat", "Crisp puris with potato, chutneys & sev", 89, P.chaat],
        ],
      },
      {
        name: "Carter Road Burger Shack",
        description: "Burgers • Fries • Shakes",
        cover: P.burgerCover,
        menu: [
          ["Double Smash Burger", "Two smashed patties, double cheese, pickles", 279, P.smash],
          ["Classic Cheeseburger", "Grilled patty, cheddar, lettuce & house sauce", 219, P.cheeseburger],
          ["Peri Peri Fries", "Crispy fries tossed in peri-peri spice", 139, P.fries],
          ["Oreo Thick Shake", "Vanilla ice cream blended with Oreo cookies", 179, P.shake],
        ],
      },
      {
        name: "Hill Road Pizzeria",
        description: "Pizza • Pasta • Italian",
        cover: P.farmhouse,
        menu: [
          ["Margherita Pizza", "Tomato, fresh mozzarella & basil", 299, P.margherita],
          ["Spicy Chicken Pizza", "Peri-peri chicken, jalapeño & red paprika", 429, P.spicyPizza],
          ["Creamy Alfredo Pasta", "Fettuccine in parmesan cream sauce", 329, P.alfredo],
          ["Classic Tiramisu", "Espresso-soaked ladyfingers & mascarpone", 229, P.tiramisu],
        ],
      },
      {
        name: "Konkan Coast Kitchen",
        description: "Malvani • Coastal • Thali",
        cover: P.thali,
        menu: [
          ["Malvani Veg Thali", "Usal, amti, bhakri, rice, solkadhi & sweet", 349, P.thali],
          ["Kolhapuri Chicken", "Fiery chicken curry with Kolhapuri masala", 329, P.kadai],
          ["Mutton Sukka & Rice", "Dry-roasted coastal mutton with steamed rice", 379, P.muttonCurry],
          ["Dal Tadka", "Yellow dal tempered with garlic & cumin", 199, P.dal],
        ],
      },
      {
        name: "Bandstand Sushi Bar",
        description: "Sushi • Japanese • Ramen",
        cover: P.sushi,
        menu: [
          ["Chef's Sushi Platter (16 pcs)", "Assorted nigiri & maki chosen by the chef", 999, P.sushi],
          ["Salmon California Roll", "Salmon, avocado & cucumber, 8 pcs", 599, P.californiaRoll],
          ["Shoyu Chicken Ramen", "Soy broth, chicken, soft egg & noodles", 479, P.ramen],
          ["Salmon Poke Bowl", "Seared salmon, greens, edamame & sesame", 549, P.poke],
        ],
      },
    ],
  },
  {
    key: "bengaluru",
    name: "Bengaluru",
    area: "Koramangala, Bengaluru, Karnataka 560034",
    centre: [12.9352, 77.6245],
    restaurants: [
      {
        name: "Benne Dosa Corner",
        description: "South Indian • Dosa • Filter Coffee",
        cover: P.dosa,
        menu: [
          ["Benne Masala Dosa", "Butter-roasted dosa with potato palya & chutney", 119, P.dosa],
          ["Idli Vada Combo", "2 idli + 1 medu vada with sambar", 89, P.idliVada],
          ["Thatte Idli", "Soft plate-sized idli with ghee & chutney", 79, P.idli],
          ["Filter Coffee", "Strong decoction coffee with frothed milk", 49, P.cappuccino],
        ],
      },
      {
        name: "Koramangala Brew Café",
        description: "Healthy • Salads • Coffee",
        cover: P.buddhaBowl,
        menu: [
          ["Rainbow Buddha Bowl", "Quinoa, avocado, chickpeas & roasted veggies", 299, P.buddhaBowl],
          ["Greek Salad", "Cucumber, tomato, olives, feta & oregano", 249, P.greekSalad],
          ["Mexican Burrito Bowl", "Rice, beans, salsa, corn & sour cream", 279, P.burritoBowl],
          ["Iced Latte", "Espresso, cold milk & ice", 179, P.coldCoffee],
        ],
      },
      {
        name: "Forum Burger Co.",
        description: "Burgers • Fries • Shakes",
        cover: P.smash,
        menu: [
          ["Double Smash Burger", "Two smashed patties, double cheese, pickles", 269, P.smash],
          ["Pulled Chicken Burger", "Slow-cooked BBQ chicken with slaw", 239, P.pulledChicken],
          ["Crispy Veg Burger", "Crunchy veg patty, tomato, lettuce & mayo", 149, P.vegBurger],
          ["Classic Fries", "Golden fries with house seasoning", 129, P.fries],
        ],
      },
      {
        name: "Nandi Biryani House",
        description: "Biryani • Donne Biryani • Kebabs",
        cover: P.biryani,
        menu: [
          ["Donne Chicken Biryani", "Bengaluru-style green masala biryani in a leaf cup", 299, P.legBiryani],
          ["Chicken Dum Biryani", "Long-grain basmati layered with spiced chicken", 289, P.biryani],
          ["Mutton Biryani", "Slow-cooked dum biryani with tender mutton", 369, P.muttonBiryani],
          ["Seekh Kebab (6 pcs)", "Minced chicken skewers off the grill", 279, P.seekh],
        ],
      },
      {
        name: "Sugar & Spice Patisserie",
        description: "Desserts • Cakes • Bakery",
        cover: P.cake,
        menu: [
          ["Chocolate Truffle Cake (500g)", "Rich dark chocolate ganache cake", 599, P.cake],
          ["Assorted Donuts (3 pcs)", "Chocolate, sprinkles & glazed donuts", 199, P.donuts],
          ["Strawberry Ice Cream Cone", "Two scoops of fresh strawberry ice cream", 119, P.iceCream],
          ["Banana French Toast", "Brioche toast with banana & blueberries", 209, P.frenchToast],
        ],
      },
    ],
  },
  {
    key: "chennai",
    name: "Chennai",
    area: "T. Nagar, Chennai, Tamil Nadu 600017",
    centre: [13.0418, 80.2341],
    restaurants: [
      {
        name: "Mylapore Tiffin Centre",
        description: "South Indian • Tiffin • Filter Coffee",
        cover: P.idliVada,
        menu: [
          ["Ghee Roast Dosa", "Paper-thin dosa roasted in ghee, with sambar", 129, P.dosa],
          ["Idli Sambar (4 pcs)", "Soft steamed idlis with coconut chutney", 79, P.idli],
          ["Pongal Vada Combo", "Ven pongal with a crisp medu vada", 99, P.idliVada],
          ["Filter Coffee", "Strong decoction coffee with frothed milk", 49, P.cappuccino],
        ],
      },
      {
        name: "Chettinad Spice Kitchen",
        description: "South Indian • Chettinad • Meals",
        cover: P.meals,
        menu: [
          ["Chettinad Chicken Curry", "Pepper-and-fennel spiced chicken curry", 299, P.kadai],
          ["Mutton Chukka & Rice", "Dry-roasted mutton with steamed rice", 349, P.muttonCurry],
          ["Banana Leaf Meals", "Rice, sambar, rasam, kootu, poriyal & payasam", 229, P.meals],
          ["Dindigul Chicken Biryani", "Seeraga samba rice biryani with chicken", 279, P.biryani],
        ],
      },
      {
        name: "Marina Wok & Momos",
        description: "Chinese • Momos • Noodles",
        cover: P.noodles,
        menu: [
          ["Steamed Momos (8 pcs)", "Veg or chicken momos with spicy red chutney", 119, P.momos],
          ["Schezwan Fried Rice", "Wok-fried rice in fiery Schezwan sauce", 179, P.friedRice],
          ["Hakka Noodles", "Wok-tossed noodles with veggies & soy", 179, P.noodles],
          ["Hot & Sour Soup", "Spicy, tangy broth with vegetables", 139, P.soup],
        ],
      },
      {
        name: "Pondy Bazaar Pizza",
        description: "Pizza • Pasta • Italian",
        cover: P.margherita,
        menu: [
          ["Farmhouse Pizza", "Onion, capsicum, mushroom, tomato & corn", 329, P.farmhouse],
          ["Margherita Pizza", "Tomato, fresh mozzarella & basil", 259, P.margherita],
          ["Creamy Alfredo Pasta", "Fettuccine in parmesan cream sauce", 289, P.alfredo],
          ["Classic Tiramisu", "Espresso-soaked ladyfingers & mascarpone", 199, P.tiramisu],
        ],
      },
      {
        name: "T. Nagar Sweets & Creams",
        description: "Desserts • Ice Cream • Cakes",
        cover: P.sundae,
        menu: [
          ["Strawberry Ice Cream Cone", "Two scoops of fresh strawberry ice cream", 99, P.iceCream],
          ["Oreo Brownie Sundae", "Brownie, ice cream, Oreo & chocolate sauce", 189, P.sundae],
          ["Raspberry Cream Pastry", "Vanilla sponge with raspberry cream", 129, P.pastry],
          ["Chocolate Truffle Cake (500g)", "Rich dark chocolate ganache cake", 549, P.cake],
        ],
      },
    ],
  },
  {
    key: "hyderabad",
    name: "Hyderabad",
    area: "Banjara Hills, Hyderabad, Telangana 500034",
    centre: [17.4138, 78.44],
    restaurants: [
      {
        name: "Nizami Biryani Mahal",
        description: "Biryani • Hyderabadi • Mughlai",
        cover: P.muttonBiryani,
        menu: [
          ["Hyderabadi Chicken Dum Biryani", "Kacchi-style biryani with mirchi ka salan", 299, P.biryani],
          ["Kacchi Mutton Biryani", "Raw-marinated mutton slow-cooked with rice", 389, P.muttonBiryani],
          ["Special Leg Piece Biryani", "Chicken leg biryani with raita & boiled egg", 329, P.legBiryani],
          ["Tandoori Platter", "Tandoori chicken, naan & onion salad", 449, P.tandooriPlatter],
        ],
      },
      {
        name: "Charminar Kebab Corner",
        description: "Kebabs • Tandoor • North Indian",
        cover: P.seekh,
        menu: [
          ["Seekh Kebab (6 pcs)", "Minced mutton skewers off the charcoal grill", 289, P.seekh],
          ["Tandoori Chicken (Half)", "Clay-oven chicken with mint chutney", 319, P.tandooriChicken],
          ["Paneer Tikka", "Char-grilled cottage cheese with peppers & onion", 269, P.paneerTikka],
          ["Butter Chicken", "Tandoori chicken in a rich tomato-butter gravy", 329, P.butterChicken],
        ],
      },
      {
        name: "Hitech City Burger Hub",
        description: "Burgers • Fries • Shakes",
        cover: P.cheeseburger,
        menu: [
          ["Classic Cheeseburger", "Grilled patty, cheddar, lettuce & house sauce", 199, P.cheeseburger],
          ["Chicken Strips (5 pcs)", "Golden fried chicken tenders with dip", 219, P.strips],
          ["Peri Peri Fries", "Crispy fries tossed in peri-peri spice", 129, P.fries],
          ["Oreo Thick Shake", "Vanilla ice cream blended with Oreo cookies", 169, P.shake],
        ],
      },
      {
        name: "Golconda Dosa Café",
        description: "South Indian • Dosa • Tiffin",
        cover: P.dosa,
        menu: [
          ["Masala Dosa", "Crispy dosa with potato masala, sambar & chutneys", 109, P.dosa],
          ["Idli Sambar (4 pcs)", "Soft steamed idlis with coconut chutney", 79, P.idli],
          ["Idli Vada Combo", "2 idli + 1 medu vada with sambar", 99, P.idliVada],
          ["Andhra Meals", "Rice, pappu, rasam, curd & spicy pickles", 209, P.meals],
        ],
      },
      {
        name: "Jubilee Hills Green Kitchen",
        description: "Healthy • Salads • Bowls",
        cover: P.poke,
        menu: [
          ["Rainbow Buddha Bowl", "Quinoa, avocado, chickpeas & roasted veggies", 299, P.buddhaBowl],
          ["Salmon Poke Bowl", "Seared salmon, greens, edamame & sesame", 449, P.poke],
          ["Greek Salad", "Cucumber, tomato, olives, feta & oregano", 239, P.greekSalad],
          ["Cappuccino", "Double shot espresso with steamed milk", 139, P.cappuccino],
        ],
      },
    ],
  },
  {
    key: "kolkata",
    name: "Kolkata",
    area: "Park Street, Kolkata, West Bengal 700016",
    centre: [22.553, 88.352],
    restaurants: [
      {
        name: "Park Street Biryani Co.",
        description: "Biryani • Kolkata Biryani • Mughlai",
        cover: P.biryani,
        menu: [
          ["Kolkata Chicken Biryani", "Fragrant biryani with chicken, potato & egg", 279, P.biryani],
          ["Kolkata Mutton Biryani", "Mutton, potato & egg in light, fragrant rice", 359, P.muttonBiryani],
          ["Mutton Rezala & Rice", "Mutton in a white, mildly spiced yogurt gravy", 349, P.muttonCurry],
          ["Kebab Platter", "Tandoori chicken, seekh, naan & onion salad", 429, P.tandooriPlatter],
        ],
      },
      {
        name: "Tangra Wok House",
        description: "Chinese • Indo-Chinese • Momos",
        cover: P.dumplings,
        menu: [
          ["Hakka Noodles", "Wok-tossed noodles with veggies & soy", 189, P.noodles],
          ["Mixed Fried Rice", "Wok-fried rice with chicken, egg & vegetables", 169, P.friedRice],
          ["Steamed Momos (8 pcs)", "Veg or chicken momos with spicy red chutney", 119, P.momos],
          ["Pan-Fried Dumplings", "Crispy-bottomed chicken dumplings", 179, P.dumplings],
          ["Hot & Sour Soup", "Spicy, tangy broth with chicken", 149, P.soup],
        ],
      },
      {
        name: "Esplanade Street Bites",
        description: "Street Food • Chaat • Snacks",
        cover: P.streetPlatter,
        menu: [
          ["Aloo Chaat", "Spiced potatoes with tamarind & green chutney", 79, P.chaat],
          ["Singara (2 pcs)", "Bengali samosas with a spiced potato filling", 39, P.samosa],
          ["Street Snack Platter", "Kachori, singara & chaat to share", 139, P.streetPlatter],
          ["Pav Bhaji", "Buttery bhaji with 2 toasted pavs", 129, P.pavBhaji],
        ],
      },
      {
        name: "Camac Street Patisserie",
        description: "Desserts • Cakes • Ice Cream",
        cover: P.cake,
        menu: [
          ["Chocolate Truffle Cake (500g)", "Rich dark chocolate ganache cake", 549, P.cake],
          ["Raspberry Cream Pastry", "Vanilla sponge with raspberry cream", 129, P.pastry],
          ["Oreo Brownie Sundae", "Brownie, ice cream, Oreo & chocolate sauce", 189, P.sundae],
          ["Assorted Donuts (3 pcs)", "Chocolate, sprinkles & glazed donuts", 179, P.donuts],
        ],
      },
      {
        name: "Salt Lake Pizza Co.",
        description: "Pizza • Pasta • Italian",
        cover: P.spicyPizza,
        menu: [
          ["Margherita Pizza", "Tomato, fresh mozzarella & basil", 249, P.margherita],
          ["Farmhouse Pizza", "Onion, capsicum, mushroom, tomato & corn", 319, P.farmhouse],
          ["Spicy Chicken Pizza", "Peri-peri chicken, jalapeño & red paprika", 389, P.spicyPizza],
          ["Classic Tiramisu", "Espresso-soaked ladyfingers & mascarpone", 199, P.tiramisu],
        ],
      },
    ],
  },
  {
    key: "pune",
    name: "Pune",
    area: "Koregaon Park, Pune, Maharashtra 411001",
    centre: [18.53, 73.895],
    restaurants: [
      {
        name: "Peth Misal & Snacks",
        description: "Street Food • Maharashtrian • Snacks",
        cover: P.streetPlatter,
        menu: [
          ["Pav Bhaji", "Butter-loaded bhaji with 2 toasted pavs", 129, P.pavBhaji],
          ["Samosa (2 pcs)", "Crispy samosas stuffed with spiced potato", 45, P.samosa],
          ["Pune Snack Platter", "Vada pav, kachori & chaat combo", 149, P.streetPlatter],
          ["Bhel & Chaat", "Puffed rice, chutneys, onion & sev", 89, P.chaat],
        ],
      },
      {
        name: "Koregaon Grill House",
        description: "North Indian • Tandoor • Grill",
        cover: P.tandooriChicken,
        menu: [
          ["Butter Chicken", "Tandoori chicken in a rich tomato-butter gravy", 319, P.butterChicken],
          ["Tandoori Chicken (Half)", "Clay-oven chicken with mint chutney", 299, P.tandooriChicken],
          ["Paneer Tikka", "Char-grilled cottage cheese with peppers & onion", 259, P.paneerTikka],
          ["Dal Makhani", "Black lentils slow-cooked overnight with cream", 219, P.dal],
        ],
      },
      {
        name: "Lane 7 Bakehouse",
        description: "Desserts • Bakery • Coffee",
        cover: P.pancakes,
        menu: [
          ["Fluffy Pancakes", "Stack of 3 with maple syrup & butter", 189, P.pancakes],
          ["Banana French Toast", "Brioche toast with banana & blueberries", 199, P.frenchToast],
          ["Assorted Donuts (3 pcs)", "Chocolate, sprinkles & glazed donuts", 179, P.donuts],
          ["Cappuccino", "Double shot espresso with steamed milk", 139, P.cappuccino],
        ],
      },
      {
        name: "FC Road Burger Co.",
        description: "Burgers • Fries • Shakes",
        cover: P.vegBurger,
        menu: [
          ["Crispy Veg Burger", "Crunchy veg patty, tomato, lettuce & mayo", 139, P.vegBurger],
          ["Pulled Chicken Burger", "Slow-cooked BBQ chicken with slaw", 229, P.pulledChicken],
          ["Chicken Strips (5 pcs)", "Golden fried chicken tenders with dip", 199, P.strips],
          ["Oreo Thick Shake", "Vanilla ice cream blended with Oreo cookies", 159, P.shake],
        ],
      },
      {
        name: "Zen Garden Sushi",
        description: "Sushi • Japanese • Ramen",
        cover: P.californiaRoll,
        menu: [
          ["Chef's Sushi Platter (16 pcs)", "Assorted nigiri & maki chosen by the chef", 949, P.sushi],
          ["Salmon California Roll", "Salmon, avocado & cucumber, 8 pcs", 579, P.californiaRoll],
          ["Shoyu Chicken Ramen", "Soy broth, chicken, soft egg & noodles", 459, P.ramen],
          ["Salmon Poke Bowl", "Seared salmon, greens, edamame & sesame", 529, P.poke],
        ],
      },
    ],
  },
  {
    key: "lucknow",
    name: "Lucknow",
    area: "Lalbagh, Lucknow, Uttar Pradesh 226001",
    centre: [26.84, 80.944],
    restaurants: [
      {
        name: "Awadh Biryani Darbar",
        description: "Biryani • Awadhi • Kebabs",
        cover: P.muttonBiryani,
        menu: [
          ["Lucknowi Mutton Biryani", "Delicate dum-pukht biryani with tender mutton", 349, P.muttonBiryani],
          ["Awadhi Chicken Biryani", "Fragrant biryani with saffron & kewra", 279, P.biryani],
          ["Seekh Kebab (6 pcs)", "Melt-in-the-mouth minced mutton skewers", 279, P.seekh],
          ["Kebab Platter", "Tandoori chicken, seekh, naan & onion salad", 429, P.tandooriPlatter],
        ],
      },
      {
        name: "Nawabi Rasoi",
        description: "North Indian • Mughlai • Tandoor",
        cover: P.butterChicken,
        menu: [
          ["Murgh Makhani", "Tandoori chicken in a rich tomato-butter gravy", 319, P.butterChicken],
          ["Kadai Chicken", "Chicken tossed with bell peppers & kadai masala", 289, P.kadai],
          ["Paneer Tikka", "Char-grilled cottage cheese with peppers & onion", 259, P.paneerTikka],
          ["Dal Makhani", "Black lentils slow-cooked overnight with cream", 219, P.dal],
        ],
      },
      {
        name: "Hazratganj Chaat Bhandar",
        description: "Street Food • Chaat • Snacks",
        cover: P.chaat,
        menu: [
          ["Aloo Tikki Chaat", "Crisp potato patties with chutneys, curd & sev", 89, P.chaat],
          ["Samosa (2 pcs)", "Crispy samosas stuffed with spiced potato", 39, P.samosa],
          ["Chaat Platter", "Kachori, tikki & papdi chaat to share", 149, P.streetPlatter],
          ["Pav Bhaji", "Buttery bhaji with 2 toasted pavs", 119, P.pavBhaji],
        ],
      },
      {
        name: "Ganj Café & Desserts",
        description: "Desserts • Café • Shakes",
        cover: P.sundae,
        menu: [
          ["Oreo Brownie Sundae", "Brownie, ice cream, Oreo & chocolate sauce", 179, P.sundae],
          ["Oreo Thick Shake", "Vanilla ice cream blended with Oreo cookies", 149, P.shake],
          ["Cold Coffee", "Chilled coffee with milk and ice", 119, P.coldCoffee],
          ["Raspberry Cream Pastry", "Vanilla sponge with raspberry cream", 119, P.pastry],
        ],
      },
      {
        name: "Gomti Dragon House",
        description: "Chinese • Momos • Noodles",
        cover: P.momos,
        menu: [
          ["Steamed Momos (8 pcs)", "Veg or chicken momos with spicy red chutney", 109, P.momos],
          ["Chicken Hakka Noodles", "Wok-tossed noodles with veggies & soy", 179, P.noodles],
          ["Veg Fried Rice", "Wok-fried rice with spring onion & vegetables", 149, P.friedRice],
          ["Hot & Sour Soup", "Spicy, tangy broth with vegetables", 129, P.soup],
        ],
      },
    ],
  },
  {
    key: "jaipur",
    name: "Jaipur",
    area: "C-Scheme, Jaipur, Rajasthan 302001",
    centre: [26.9124, 75.7873],
    restaurants: [
      {
        name: "Rajputana Thali House",
        description: "North Indian • Rajasthani • Thali",
        cover: P.thali,
        menu: [
          ["Rajasthani Thali", "Dal, gatte ki sabzi, ker sangri, bajra roti & churma", 329, P.thali],
          ["Laal Maas & Rice", "Fiery red mutton curry with steamed rice", 389, P.muttonCurry],
          ["Dal Tadka", "Yellow dal tempered with garlic & cumin", 199, P.dal],
          ["Paneer Tikka", "Char-grilled cottage cheese with peppers & onion", 269, P.paneerTikka],
        ],
      },
      {
        name: "Pink City Chaat Corner",
        description: "Street Food • Kachori • Chaat",
        cover: P.streetPlatter,
        menu: [
          ["Kachori Chaat Platter", "Pyaaz kachori, tikki & chaat to share", 129, P.streetPlatter],
          ["Samosa (2 pcs)", "Crispy samosas stuffed with spiced potato", 45, P.samosa],
          ["Aloo Tikki Chaat", "Crisp potato patties with chutneys, curd & sev", 89, P.chaat],
          ["Pav Bhaji", "Buttery bhaji with 2 toasted pavs", 129, P.pavBhaji],
        ],
      },
      {
        name: "Amer Biryani & Kebabs",
        description: "Biryani • Kebabs • Mughlai",
        cover: P.legBiryani,
        menu: [
          ["Chicken Dum Biryani", "Long-grain basmati layered with spiced chicken", 279, P.biryani],
          ["Mutton Biryani", "Slow-cooked dum biryani with tender mutton", 359, P.muttonBiryani],
          ["Seekh Kebab (6 pcs)", "Minced mutton skewers off the charcoal grill", 279, P.seekh],
          ["Tandoori Chicken (Half)", "Clay-oven chicken with mint chutney", 299, P.tandooriChicken],
        ],
      },
      {
        name: "MI Road Pizza Co.",
        description: "Pizza • Pasta • Italian",
        cover: P.margherita,
        menu: [
          ["Margherita Pizza", "Tomato, fresh mozzarella & basil", 249, P.margherita],
          ["Farmhouse Pizza", "Onion, capsicum, mushroom, tomato & corn", 319, P.farmhouse],
          ["Creamy Alfredo Pasta", "Fettuccine in parmesan cream sauce", 279, P.alfredo],
          ["Classic Tiramisu", "Espresso-soaked ladyfingers & mascarpone", 199, P.tiramisu],
        ],
      },
      {
        name: "Jaipur Scoops & Cakes",
        description: "Desserts • Ice Cream • Cakes",
        cover: P.iceCream,
        menu: [
          ["Strawberry Ice Cream Cone", "Two scoops of fresh strawberry ice cream", 99, P.iceCream],
          ["Oreo Brownie Sundae", "Brownie, ice cream, Oreo & chocolate sauce", 179, P.sundae],
          ["Chocolate Truffle Cake (500g)", "Rich dark chocolate ganache cake", 529, P.cake],
          ["Assorted Donuts (3 pcs)", "Chocolate, sprinkles & glazed donuts", 169, P.donuts],
        ],
      },
    ],
  },
  {
    key: "ahmedabad",
    name: "Ahmedabad",
    area: "Navrangpura, Ahmedabad, Gujarat 380009",
    centre: [23.0367, 72.56],
    restaurants: [
      {
        name: "Gujarati Rasoi",
        description: "Gujarati • Thali • Vegetarian",
        cover: P.thali,
        menu: [
          ["Gujarati Thali", "Dal, kadhi, 2 sabzis, rotli, rice, farsan & sweet", 279, P.thali],
          ["Dal Fry & Rice", "Sweet-and-tangy Gujarati dal with steamed rice", 169, P.dal],
          ["Paneer Tikka", "Char-grilled cottage cheese with peppers & onion", 249, P.paneerTikka],
          ["Pav Bhaji", "Buttery bhaji with 2 toasted pavs", 139, P.pavBhaji],
        ],
      },
      {
        name: "Manek Chowk Street Eats",
        description: "Street Food • Chaat • Snacks",
        cover: P.chaat,
        menu: [
          ["Samosa Chaat", "Samosas with chutneys, chana & sev", 89, P.chaat],
          ["Samosa (2 pcs)", "Crispy samosas stuffed with spiced potato", 39, P.samosa],
          ["Street Snack Platter", "Kachori, dabeli & chaat to share", 139, P.streetPlatter],
          ["Butter Pav Bhaji", "Extra-butter bhaji with 2 toasted pavs", 149, P.pavBhaji],
        ],
      },
      {
        name: "Law Garden Pizzeria",
        description: "Pizza • Pasta • Italian",
        cover: P.farmhouse,
        menu: [
          ["Margherita Pizza", "Tomato, fresh mozzarella & basil", 239, P.margherita],
          ["Farmhouse Pizza", "Onion, capsicum, mushroom, tomato & corn", 309, P.farmhouse],
          ["Creamy Alfredo Pasta", "Fettuccine in parmesan cream sauce", 269, P.alfredo],
          ["Classic Tiramisu", "Espresso-soaked ladyfingers & mascarpone", 189, P.tiramisu],
        ],
      },
      {
        name: "CG Road Burger Co.",
        description: "Burgers • Fries • Shakes",
        cover: P.vegBurger,
        menu: [
          ["Crispy Veg Burger", "Crunchy veg patty, tomato, lettuce & mayo", 129, P.vegBurger],
          ["Classic Cheeseburger", "Grilled patty, cheddar, lettuce & house sauce", 189, P.cheeseburger],
          ["Peri Peri Fries", "Crispy fries tossed in peri-peri spice", 119, P.fries],
          ["Oreo Thick Shake", "Vanilla ice cream blended with Oreo cookies", 149, P.shake],
        ],
      },
      {
        name: "Sabarmati Green Café",
        description: "Healthy • Salads • Coffee",
        cover: P.greekSalad,
        menu: [
          ["Rainbow Buddha Bowl", "Quinoa, avocado, chickpeas & roasted veggies", 279, P.buddhaBowl],
          ["Mexican Burrito Bowl", "Rice, beans, salsa, corn & sour cream", 259, P.burritoBowl],
          ["Grilled Cheese Sandwich", "Triple-cheese grilled sandwich with dip", 159, P.grilledCheese],
          ["Cold Coffee", "Chilled coffee with milk and ice", 119, P.coldCoffee],
        ],
      },
    ],
  },
];

const citiesWanted = env("SEED_CITIES", "all").toLowerCase();
const SEED_CITIES =
  citiesWanted === "all"
    ? CITIES
    : CITIES.filter((c) => citiesWanted.split(",").map((s) => s.trim()).includes(c.key));

// ---------- Users ----------
// Admin role: gets the full customer app plus the /admin dashboard.
const customer = upsertUser("customer", {
  name: "Test Customer",
  email: env("SEED_CUSTOMER_EMAIL", "customer@tomato.test"),
  role: env("SEED_CUSTOMER_ROLE", "admin"),
  phone: "9000000001",
});

const riderUser = upsertUser("rider", {
  name: "Test Rider",
  email: env("SEED_RIDER_EMAIL", "rider@tomato.test"),
  role: "rider",
  phone: "9000000002",
});

// ---------- Restaurants + sellers + menus ----------
// Upserts one restaurant, its seller account and its menu. Returns a summary line.
function seedRestaurant({ key, sellerKey, sellerEmail, phone, r, lat, lng, address }) {
  const seller = upsertUser(sellerKey, {
    name: `${r.name} Owner`,
    email: sellerEmail,
    role: "seller",
    phone,
  });

  db.restaurants.updateOne(
    { seedKey: key },
    {
      $set: {
        name: r.name,
        description: r.description,
        image: img(r.cover),
        ownerId: seller._id.toString(),
        phone: Number(phone),
        isVerified: true,
        isOpen: true,
        autoLocation: {
          type: "Point",
          coordinates: [lng, lat], // GeoJSON: [longitude, latitude]
          formattedAddress: address,
        },
        updatedAt: now,
      },
      $setOnInsert: { createdAt: now, __v: 0 },
    },
    { upsert: true }
  );
  const restaurant = db.restaurants.findOne({ seedKey: key });

  // Upsert menu items by name so their IDs (used by carts) stay stable.
  const names = r.menu.map((m) => m[0]);
  r.menu.forEach(([name, description, price, photo]) => {
    db.menuitems.updateOne(
      { restaurantId: restaurant._id, name },
      {
        $set: { description, price, image: img(photo), isAvailable: true, updatedAt: now },
        $setOnInsert: { createdAt: now, __v: 0 },
      },
      { upsert: true }
    );
  });

  // Remove items from earlier seed versions, and any cart lines pointing at them.
  const stale = db.menuitems
    .find({ restaurantId: restaurant._id, name: { $nin: names } }, { _id: 1 })
    .toArray()
    .map((d) => d._id);
  if (stale.length) {
    db.carts.deleteMany({ itemId: { $in: stale } });
    db.menuitems.deleteMany({ _id: { $in: stale } });
  }

  return { name: r.name, email: seller.email, items: names.length };
}

// A verified rider who is online at [lat, lng]. Riders are offered orders from
// restaurants within 500 m, so each one is placed next to a restaurant.
function seedRider({ key, user, phone, aadhaar, licence, lat, lng }) {
  db.riders.updateOne(
    { seedKey: key },
    {
      $set: {
        userId: user._id.toString(),
        picture: img("1500648767791-00dcc994a43e"),
        phoneNumber: phone,
        aadharNumber: aadhaar,
        drivingLicenseNumber: licence,
        isVerified: true,
        isAvailble: true, // (sic) field name used by the rider service
        location: { type: "Point", coordinates: [lng, lat] },
        lastActiveAt: now,
        updatedAt: now,
      },
      $setOnInsert: { createdAt: now, __v: 0 },
    },
    { upsert: true }
  );
}

// The 10 home restaurants (Patna, or SEED_LAT/SEED_LNG). Keys and emails are unchanged
// from earlier versions of this script, so re-running it updates existing data.
const summary = [];
RESTAURANTS.forEach((r, i) => {
  const n = i + 1;
  const line = seedRestaurant({
    key: `restaurant-${n}`,
    sellerKey: `seller-${n}`,
    sellerEmail: `seller${n}@tomato.test`,
    phone: `98000000${String(n).padStart(2, "0")}`,
    r,
    lat: +(LAT + r.offset[0]).toFixed(6),
    lng: +(LNG + r.offset[1]).toFixed(6),
    address: `${r.name}, Phulwari Sharif, Patna, Bihar 801505`,
  });
  summary.push({ n, ...line });
});

// Home rider: next to restaurant #1.
const first = RESTAURANTS[0].offset;
seedRider({
  key: "rider",
  user: riderUser,
  phone: "9000000002",
  aadhaar: "123412341234",
  licence: "BR0120260001234",
  lat: LAT + first[0] + 0.001,
  lng: LNG + first[1] + 0.001,
});

// ---------- Other cities: 5 restaurants + 1 rider each ----------
const citySummary = [];
SEED_CITIES.forEach((city) => {
  // Position in CITIES (not in SEED_CITIES), so phone numbers don't change with the filter.
  const cc = String(CITIES.indexOf(city) + 1).padStart(2, "0");
  const [cLat, cLng] = city.centre;

  city.restaurants.forEach((r, i) => {
    const n = i + 1;
    const [dLat, dLng] = CITY_SPREAD[i % CITY_SPREAD.length];
    seedRestaurant({
      key: `restaurant-${city.key}-${n}`,
      sellerKey: `seller-${city.key}-${n}`,
      sellerEmail: `seller.${city.key}${n}@tomato.test`,
      phone: `97${cc}0000${String(n).padStart(2, "0")}`,
      r,
      lat: +(cLat + dLat).toFixed(6),
      lng: +(cLng + dLng).toFixed(6),
      address: `${r.name}, ${city.area}`,
    });
  });

  const cityRider = upsertUser(`rider-${city.key}`, {
    name: `${city.name} Rider`,
    email: `rider.${city.key}@tomato.test`,
    role: "rider",
    phone: `96${cc}000000`,
  });
  // Next to the city's first restaurant.
  seedRider({
    key: `rider-${city.key}`,
    user: cityRider,
    phone: `96${cc}000000`,
    aadhaar: `1234123412${cc}`,
    licence: `DL${cc}20260001234`,
    lat: +(cLat + CITY_SPREAD[0][0] + 0.001).toFixed(6),
    lng: +(cLng + CITY_SPREAD[0][1] + 0.001).toFixed(6),
  });

  citySummary.push({ city, count: city.restaurants.length, rider: cityRider.email });
});

// Indexes the services rely on (Mongoose also creates them on startup).
db.restaurants.createIndex({ autoLocation: "2dsphere" });
db.riders.createIndex({ location: "2dsphere" });
db.riders.createIndex({ userId: 1 }, { unique: true });
db.users.createIndex({ email: 1 }, { unique: true });

// ---------- Summary ----------
print(`\nSeed complete (DB: ${db.getName()}). Home restaurants centred on [${LAT}, ${LNG}]`);
print(`Password for all @tomato.test accounts: ${PASSWORD}\n`);
print(`  ${customer.role.padEnd(8)}  ${customer.email}  (${customer.role === "admin" ? "customer app + /admin" : "customer app, not an admin"})`);
print(`  rider     ${riderUser.email}  (verified, online)`);
summary.forEach((s) =>
  print(`  #${String(s.n).padEnd(2)} ${s.name.padEnd(17)} ${s.email.padEnd(22)} ${s.items} items`)
);
if (citySummary.length) {
  print(`\nOther cities (sellers: seller.<city>1@tomato.test ... seller.<city>5@tomato.test):`);
  citySummary.forEach(({ city, count, rider }) =>
    print(
      `  ${city.name.padEnd(10)} ${city.area.split(",")[0].padEnd(16)} ` +
        `[${city.centre.join(", ")}]`.padEnd(20) +
        ` ${count} restaurants   ${rider}`
    )
  );
}
print(`\nTotal: ${db.restaurants.countDocuments({ seedKey: /^restaurant-/ })} seeded restaurants, ` +
  `${db.menuitems.countDocuments({ restaurantId: { $in: db.restaurants.find({ seedKey: /^restaurant-/ }).toArray().map((r) => r._id) } })} menu items`);
