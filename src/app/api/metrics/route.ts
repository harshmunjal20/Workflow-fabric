import prisma from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (process.env.METRICS_ENABLED !== "1") {
    return new Response(null, { status: 404 });
  }

  const startedAt = performance.now();
  const databaseUp = await prisma.$queryRaw`SELECT 1`.then(
    () => 1,
    () => 0,
  );
  const databaseDuration = (performance.now() - startedAt) / 1000;
  const { rss, heapUsed } = process.memoryUsage();
  const { user, system } = process.cpuUsage();

  const metrics = [
    ["workflow_fabric_database_up", "gauge", "Whether the PostgreSQL check succeeded.", databaseUp],
    ["workflow_fabric_database_probe_duration_seconds", "gauge", "Duration of the latest PostgreSQL check in seconds.", databaseDuration],
    ["workflow_fabric_process_uptime_seconds", "gauge", "Seconds since the Node.js process started.", process.uptime()],
    ["workflow_fabric_process_resident_memory_bytes", "gauge", "Resident memory of the Node.js process in bytes.", rss],
    ["workflow_fabric_process_heap_used_bytes", "gauge", "Used V8 heap memory in bytes.", heapUsed],
    ["workflow_fabric_process_cpu_seconds_total", "counter", "Total Node.js user and system CPU time in seconds.", (user + system) / 1e6],
  ];
  const body = metrics.map(([name, type, help, value]) =>
    `# HELP ${name} ${help}\n# TYPE ${name} ${type}\n${name} ${value}\n`
  ).join("");

  return new Response(body, {
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "text/plain; version=0.0.4; charset=utf-8",
    },
  });
}
