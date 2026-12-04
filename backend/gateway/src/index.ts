import express, { type NextFunction, type Request, type Response } from "express";
import http from "http";
import { BLOCKED_PREFIXES, INSTANCE, PORT, ROUTES, SERVICES, type ServiceName } from "./config.js";
import { attachUser } from "./middlewares/auth.js";
import { proxyTo } from "./proxy.js";

const app = express();
app.disable("x-powered-by");

// Responses the gateway itself produces (health, 404, blocked) need CORS headers.
// Proxied responses keep the CORS headers set by each service.
const allowedOrigins = (
  process.env.CORS_ORIGINS ??
  process.env.FRONTEND_URL ??
  ""
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const cors = (req: Request, res: Response, next: NextFunction) => {
  const origin = req.headers.origin;

  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");

    // Enable only if your authentication uses cross-origin cookies.
    res.setHeader("Access-Control-Allow-Credentials", "true");
  }

  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS"
  );

  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-Requested-With"
  );

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  next();
};

// ---------- Request log ----------
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    if (req.path === "/health") return;
    console.log(
      `[${INSTANCE}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms)`
    );
  });
  next();
});

// ---------- Health ----------
app.get("/health", cors, (_req, res) => {
  res.json({ status: "ok", instance: INSTANCE, services: SERVICES,name:"My name is Anurag Kumar" });
});

// ---------- Block internal-only endpoints ----------
app.use((req, res, next) => {
  if (BLOCKED_PREFIXES.some((p) => req.path.startsWith(p))) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    return res.status(404).json({ message: "Not found" });
  }
  next();
});

// ---------- Identify the user (optional, never blocks) ----------
app.use(attachUser);

// ---------- Proxies ----------
// Group prefixes per service so each service gets one proxy instance.
const byService = new Map<ServiceName, string[]>();
for (const { prefix, service } of ROUTES) {
  byService.set(service, [...(byService.get(service) ?? []), prefix]);
}
for (const [service, prefixes] of byService) {
  app.use(proxyTo(service, prefixes));
}

// Socket.IO (realtime). HTTP polling goes through app.use; WebSocket upgrades are
// handled on the raw server below.
const socketProxy = proxyTo("realtime", ["/socket.io"], true);
app.use(socketProxy);

// ---------- Fallback ----------
app.use(cors, (req, res) => {
  res.status(404).json({ message: `No route for ${req.method} ${req.path}` });
});

const server = http.createServer(app);
server.on("upgrade", (req, socket, head) => {
  if (req.url?.startsWith("/socket.io")) {
    socketProxy.upgrade(req, socket as any, head);
  } else {
    socket.destroy();
  }
});

server.listen(PORT, () => {
  console.log(`API gateway "${INSTANCE}" running on port ${PORT}`);
  for (const { prefix, service } of ROUTES) {
    console.log(`  ${prefix.padEnd(20)} -> ${service} (${SERVICES[service]})`);
  }
  console.log(`  ${"/socket.io".padEnd(20)} -> realtime (${SERVICES.realtime}) [ws]`);
});
