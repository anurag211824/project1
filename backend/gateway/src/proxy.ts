import type { ClientRequest, IncomingMessage, ServerResponse } from "http";
import type { Socket } from "net";
import type { Request } from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import { INSTANCE, SERVICES, type ServiceName } from "./config.js";

/**
 * Builds a proxy for one service. The full original path is forwarded unchanged
 * (pathFilter instead of app.use(prefix) keeps "/api/auth/..." intact).
 */
export const proxyTo = (service: ServiceName, paths: string[], ws = false) =>
  createProxyMiddleware<Request, ServerResponse>({
    target: SERVICES[service],
    pathFilter: paths,
    changeOrigin: true,
    ws,
    // Long-poll / websocket friendly, and generous for image uploads.
    proxyTimeout: 60_000,
    on: {
      proxyReq: (proxyReq: ClientRequest, req: Request) => {
        proxyReq.setHeader("x-gateway-instance", INSTANCE);
        if (req.user) {
          proxyReq.setHeader("x-user-id", req.user._id);
          if (req.user.role) proxyReq.setHeader("x-user-role", req.user.role);
        }
      },
      proxyRes: (proxyRes: IncomingMessage) => {
        // Lets you see which gateway (behind nginx) served a response.
        proxyRes.headers["x-gateway-instance"] = INSTANCE;
      },
      error: (err: Error, _req: IncomingMessage, res: ServerResponse | Socket) => {
        console.error(`[${INSTANCE}] ${service} unreachable: ${err.message}`);
        if ("writeHead" in res && !res.headersSent) {
          res.writeHead(502, {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          });
          res.end(JSON.stringify({ message: `${service} service is unavailable` }));
        } else if ("destroy" in res) {
          res.destroy();
        }
      },
    },
  });
