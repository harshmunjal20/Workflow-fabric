import { Inngest } from "inngest";
import { realtimeMiddleware } from "@inngest/realtime/middleware";

export const inngest = new Inngest({
   id: "Workflow-fabric",
   middleware: [realtimeMiddleware()],
});
