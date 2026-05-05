// Tiny load generator for the demo. No deps — uses Node's global fetch.
//
// Usage:
//   pnpm loadgen
//   pnpm loadgen -- --rps 200 --duration 30 --target /api/orders/search?q=test
//
// Prints one line per second with running totals: req/ok/err/avg-ms.

type Args = {
  rps: number;
  duration: number;
  target: string;
  baseUrl: string;
};

function parseArgs(): Args {
  const argv = process.argv.slice(2);
  const get = (name: string, fallback: string): string => {
    const idx = argv.indexOf(`--${name}`);
    if (idx === -1 || idx === argv.length - 1) return fallback;
    return argv[idx + 1];
  };
  return {
    rps: parseInt(get("rps", "50"), 10),
    duration: parseInt(get("duration", "30"), 10),
    target: get("target", "/api/orders/search?q=test"),
    baseUrl: get("base", "http://localhost:3000"),
  };
}

async function main() {
  const args = parseArgs();
  const url = `${args.baseUrl}${args.target}`;

  console.log(
    `loadgen → ${url}  rps=${args.rps}  duration=${args.duration}s`,
  );

  let total = 0;
  let ok = 0;
  let err = 0;
  let totalLatencyMs = 0;
  let bucketStart = Date.now();
  let bucketCount = 0;

  const intervalMs = 1000 / args.rps;
  const stopAt = Date.now() + args.duration * 1000;

  // Print a stats line every second.
  const ticker = setInterval(() => {
    const elapsed = Math.round((Date.now() - bucketStart) / 1000);
    const avg = total > 0 ? Math.round(totalLatencyMs / total) : 0;
    process.stdout.write(
      `t=${elapsed}s  req=${total}  ok=${ok}  err=${err}  avg=${avg}ms\n`,
    );
    bucketCount = 0;
  }, 1000);

  // Drive requests at the target rate. We schedule by setTimeout per-request
  // (not setInterval) so the loop self-corrects when fetch takes longer.
  async function tick() {
    if (Date.now() >= stopAt) return;
    bucketCount++;
    total++;
    const started = Date.now();
    try {
      const res = await fetch(url);
      // Drain body so the server actually completes the response.
      await res.text();
      if (res.ok) ok++;
      else err++;
    } catch {
      err++;
    } finally {
      totalLatencyMs += Date.now() - started;
    }
  }

  await new Promise<void>((resolve) => {
    function schedule() {
      if (Date.now() >= stopAt) {
        clearInterval(ticker);
        resolve();
        return;
      }
      tick();
      setTimeout(schedule, intervalMs);
    }
    schedule();
  });

  // Final summary
  const avg = total > 0 ? Math.round(totalLatencyMs / total) : 0;
  console.log(
    `\ndone. total=${total}  ok=${ok}  err=${err}  avg=${avg}ms`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
