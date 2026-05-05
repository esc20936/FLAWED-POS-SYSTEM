export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Eagerly initialize the metrics registry so Prometheus's first scrape
    // already finds default Node metrics + the histograms/counters declared
    // in lib/metrics.ts.
    await import("@/lib/metrics");
  }
}
