// Seed script for the Tomato app. Run with mongosh against the Zomato_Clone DB:
//
//   docker cp scripts/seed.js tomato-mongo:/tmp/seed.js
//   docker exec tomato-mongo mongosh --quiet Zomato_Clone /tmp/seed.js
//
// Creates (or updates, if already seeded):
//   - 1 customer, 1 rider (verified + online), 10 sellers  -> all can log in with email/password
//   - 10 verified, open restaurants with different cuisines and 4-8 menu items each
//
// Safe to re-run: seeded documents are tagged with `seedKey`, menu items are
// upserted by name (IDs stay stable), so nothing is duplicated.
//
// Env overrides: SEED_LAT, SEED_LNG (centre point; restaurants are spread within ~3 km),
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
const summary = [];

RESTAURANTS.forEach((r, i) => {
  const n = i + 1;
  const seller = upsertUser(`seller-${n}`, {
    name: `${r.name} Owner`,
    email: `seller${n}@tomato.test`,
    role: "seller",
    phone: `98000000${String(n).padStart(2, "0")}`,
  });

  const lat = +(LAT + r.offset[0]).toFixed(6);
  const lng = +(LNG + r.offset[1]).toFixed(6);

  db.restaurants.updateOne(
    { seedKey: `restaurant-${n}` },
    {
      $set: {
        name: r.name,
        description: r.description,
        image: img(r.cover),
        ownerId: seller._id.toString(),
        phone: 9800000000 + n,
        isVerified: true,
        isOpen: true,
        autoLocation: {
          type: "Point",
          coordinates: [lng, lat], // GeoJSON: [longitude, latitude]
          formattedAddress: `${r.name}, Phulwari Sharif, Patna, Bihar 801505`,
        },
        updatedAt: now,
      },
      $setOnInsert: { createdAt: now, __v: 0 },
    },
    { upsert: true }
  );
  const restaurant = db.restaurants.findOne({ seedKey: `restaurant-${n}` });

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

  summary.push({ n, name: r.name, email: seller.email, items: names.length, lat, lng });
});

// ---------- Rider profile (verified, online, next to restaurant #1) ----------
const first = RESTAURANTS[0].offset;
db.riders.updateOne(
  { seedKey: "rider" },
  {
    $set: {
      userId: riderUser._id.toString(),
      picture: img("1500648767791-00dcc994a43e"),
      phoneNumber: "9000000002",
      aadharNumber: "123412341234",
      drivingLicenseNumber: "BR0120260001234",
      isVerified: true,
      isAvailble: true, // (sic) field name used by the rider service
      location: { type: "Point", coordinates: [LNG + first[1] + 0.001, LAT + first[0] + 0.001] },
      lastActiveAt: now,
      updatedAt: now,
    },
    $setOnInsert: { createdAt: now, __v: 0 },
  },
  { upsert: true }
);

// Indexes the services rely on (Mongoose also creates them on startup).
db.restaurants.createIndex({ autoLocation: "2dsphere" });
db.riders.createIndex({ location: "2dsphere" });
db.riders.createIndex({ userId: 1 }, { unique: true });
db.users.createIndex({ email: 1 }, { unique: true });

// ---------- Summary ----------
print(`\nSeed complete (DB: ${db.getName()}) — centre [${LAT}, ${LNG}]`);
print(`Password for all @tomato.test accounts: ${PASSWORD}\n`);
print(`  ${customer.role.padEnd(8)}  ${customer.email}  (customer app + /admin)`);
print(`  rider     ${riderUser.email}  (verified, online)`);
summary.forEach((s) =>
  print(`  #${String(s.n).padEnd(2)} ${s.name.padEnd(17)} ${s.email.padEnd(22)} ${s.items} items`)
);
print(`\nTotal: ${db.restaurants.countDocuments({ seedKey: /^restaurant-/ })} seeded restaurants, ` +
  `${db.menuitems.countDocuments({ restaurantId: { $in: db.restaurants.find({ seedKey: /^restaurant-/ }).toArray().map((r) => r._id) } })} menu items`);
