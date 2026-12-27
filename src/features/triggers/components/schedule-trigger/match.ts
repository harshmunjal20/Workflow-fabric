import { scheduleSchema } from "./schema";

export function findScheduledWorkflows(
  nodes: { id: string; workflowId: string; data: unknown }[],
  scheduledAt: Date,
) {
  const localTimes = new Map<string, Record<string, string>>();
  const due = [];

  for (const node of nodes) {
    const parsed = scheduleSchema.safeParse(node.data);
    if (!parsed.success) continue;
    const { timeZone, time, frequency, weekday } = parsed.data;
    let local = localTimes.get(timeZone);
    if (!local) {
      const formatter = new Intl.DateTimeFormat("en-GB", {
        timeZone, year: "numeric", month: "2-digit", day: "2-digit",
        weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
      });
      local = Object.fromEntries(formatter.formatToParts(scheduledAt).map(({ type, value }) => [type, value]));
      localTimes.set(timeZone, local);
    }
    if (`${local.hour}:${local.minute}` !== time ||
      (frequency === "weekly" && local.weekday !== weekday)) continue;

    due.push({
      workflowId: node.workflowId,
      nodeId: node.id,
      localDate: `${local.year}-${local.month}-${local.day}`,
      timeZone,
      time,
    });
  }
  return due;
}
