import z from "zod";

export const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export const scheduleSchema = z.object({
  frequency: z.enum(["daily", "weekly"]),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a time in HH:MM format."),
  timeZone: z.string().trim().min(1).refine((zone) => {
    try {
      new Intl.DateTimeFormat("en-GB", { timeZone: zone });
      return true;
    } catch {
      return false;
    }
  }, "Enter a valid time zone, such as Asia/Kolkata."),
  weekday: z.enum(weekdays).optional(),
}).refine(({ frequency, weekday }) => frequency !== "weekly" || !!weekday, {
  path: ["weekday"],
  message: "Select a day of the week.",
});

export type ScheduleValues = z.infer<typeof scheduleSchema>;
