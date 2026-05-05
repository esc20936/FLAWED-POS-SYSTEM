import "server-only";
import {
  Counter,
  Gauge,
  Histogram,
  Registry,
  collectDefaultMetrics,
} from "prom-client";

type MetricsBundle = {
  registry: Registry;
  httpRequestsTotal: Counter<"method" | "route" | "status">;
  httpDuration: Histogram<"method" | "route" | "status">;
  inFlight: Gauge;
  defaultMetricsRegistered: boolean;
};

const GLOBAL_KEY = "__POS_METRICS__";

declare global {
  // eslint-disable-next-line no-var
  var __POS_METRICS__: MetricsBundle | undefined;
}

function buildBundle(): MetricsBundle {
  const registry = new Registry();
  registry.setDefaultLabels({ app: "flawed-pos" });

  const httpRequestsTotal = new Counter({
    name: "http_requests_total",
    help: "Total number of HTTP requests handled by the app, labeled by method/route/status",
    labelNames: ["method", "route", "status"] as const,
    registers: [registry],
  });

  const httpDuration = new Histogram({
    name: "http_request_duration_seconds",
    help: "HTTP request latency in seconds, labeled by method/route/status",
    labelNames: ["method", "route", "status"] as const,
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
    registers: [registry],
  });

  const inFlight = new Gauge({
    name: "http_requests_in_flight",
    help: "Number of HTTP requests currently being processed",
    registers: [registry],
  });

  // Default Node.js process metrics (event loop lag, GC, memory, etc).
  collectDefaultMetrics({ register: registry });

  return {
    registry,
    httpRequestsTotal,
    httpDuration,
    inFlight,
    defaultMetricsRegistered: true,
  };
}

const bundle: MetricsBundle =
  globalThis[GLOBAL_KEY as keyof typeof globalThis] ??
  (globalThis[GLOBAL_KEY as keyof typeof globalThis] = buildBundle() as never);

export const registry = bundle.registry;

type RouteCtx = unknown;
type RouteHandler = (req: Request, ctx: RouteCtx) => Promise<Response> | Response;

export function withMetrics<H extends RouteHandler>(
  handler: H,
  opts: { route: string },
): H {
  return (async (req: Request, ctx: RouteCtx) => {
    const method = req.method;
    bundle.inFlight.inc();
    const endTimer = bundle.httpDuration.startTimer({
      method,
      route: opts.route,
    });
    try {
      const res = await handler(req, ctx);
      const status = String(res.status);
      bundle.httpRequestsTotal.inc({ method, route: opts.route, status });
      endTimer({ status });
      return res;
    } catch (err) {
      bundle.httpRequestsTotal.inc({
        method,
        route: opts.route,
        status: "500",
      });
      endTimer({ status: "500" });
      throw err;
    } finally {
      bundle.inFlight.dec();
    }
  }) as H;
}
