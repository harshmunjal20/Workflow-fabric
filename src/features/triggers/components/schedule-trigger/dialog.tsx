"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { scheduleSchema, weekdays, type ScheduleValues } from "./schema";

export function ScheduleTriggerDialog({ defaults, onClose, onSave }: {
  defaults: Partial<ScheduleValues>;
  onClose: () => void;
  onSave: (values: ScheduleValues) => void;
}) {
  const { register, handleSubmit, watch, formState: { errors } } = useForm<ScheduleValues>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: {
      frequency: defaults.frequency ?? "daily",
      time: defaults.time ?? "09:00",
      timeZone: defaults.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
      weekday: defaults.weekday ?? "Mon",
    },
  });

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Schedule Trigger</DialogTitle>
          <DialogDescription>Run this workflow daily or weekly at a local time. The schedule starts when you save the workflow.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit(onSave)}>
          <div className="space-y-2">
            <Label htmlFor="schedule-frequency">Frequency</Label>
            <select id="schedule-frequency" className="h-9 w-full rounded-md border bg-background px-3 text-sm" {...register("frequency")}>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>
          {watch("frequency") === "weekly" && (
            <div className="space-y-2">
              <Label htmlFor="schedule-day">Day</Label>
              <select id="schedule-day" className="h-9 w-full rounded-md border bg-background px-3 text-sm" {...register("weekday")}>
                {weekdays.map((day) => <option key={day} value={day}>{day}</option>)}
              </select>
              {errors.weekday && <p role="alert" className="text-sm text-destructive">{errors.weekday.message}</p>}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="schedule-time">Local time</Label>
            <Input id="schedule-time" type="time" {...register("time")} aria-invalid={!!errors.time} />
            {errors.time && <p role="alert" className="text-sm text-destructive">{errors.time.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="schedule-zone">Time zone</Label>
            <Input id="schedule-zone" placeholder="Asia/Kolkata" {...register("timeZone")} aria-invalid={!!errors.timeZone} />
            {errors.timeZone && <p role="alert" className="text-sm text-destructive">{errors.timeZone.message}</p>}
          </div>
          <DialogFooter><Button type="submit">Save</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
