import { NodeType } from "@/generated/prisma/enums";
import { useReactFlow, type Edge, type Node } from "@xyflow/react";
import { useState } from "react";
import { FlaskConicalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { useExecuteWorkflow, useSuspenseWorkflow, useUpdateWorkflow } from "@/features/workflows/hooks/use-workflows";

function graphSnapshot(nodes: Node[], edges: Edge[]) {
  return JSON.stringify({
    nodes: nodes.map(({ id, type, position, data }) => ({ id, type, position, data })),
    edges: edges.map(({ source, target, sourceHandle, targetHandle }) =>
      [source, target, sourceHandle || "main", targetHandle || "main"]),
  });
}

export const ExecuteWorkflowButton = ({
  workflowId,
  trigger,
}: {
  workflowId: string;
  trigger: Node;
}) => {
  const execute = useExecuteWorkflow();
  const save = useUpdateWorkflow();
  const { data: saved } = useSuspenseWorkflow(workflowId);
  const { getNodes, getEdges } = useReactFlow();
  const pending = save.isPending || execute.isPending;
  const [open, setOpen] = useState(false);
  const isForm = trigger.type === NodeType.GOOGLE_FORM_TRIGGER;
  const isSchedule = trigger.type === NodeType.SCHEDULE_TRIGGER;
  const isStripe = trigger.type === NodeType.STRIPE_TRIGGER;
  const label = isForm ? "Google Form answers" : isStripe ? "Stripe event" : "Webhook body";
  const [responses, setResponses] = useState(() => {
    if (isSchedule) return "{}";
    if (isStripe) return JSON.stringify({
      eventType: "payment_intent.succeeded",
      amount: 2500,
      currency: "inr",
      customerId: "cus_example",
      raw: { id: "pi_example", object: "payment_intent" },
    }, null, 2);
    return isForm ? '{"Name": "Alex", "Email": "alex@example.com"}' : '{"name": "Alex"}';
  });
  const [error, setError] = useState("");

  async function run(triggerTest?: { triggerId: string; responses: string }) {
    if (pending) return;
    const nodes = getNodes();
    const edges = getEdges();
    if (graphSnapshot(nodes, edges) !== graphSnapshot(saved.nodes, saved.edges)) {
      try {
        await save.mutateAsync({ id: workflowId, nodes, edges });
      } catch {
        // The save hook displays the error. Never queue the previous graph.
        return;
      }
    }
    execute.mutate({ id: workflowId, triggerTest }, { onSuccess: () => setOpen(false) });
  }

  if (trigger.type === NodeType.MANUAL_TRIGGER) {
    return (
      <Button size="lg" onClick={() => run()} disabled={pending}>
        <FlaskConicalIcon className="size-4" />
        Execute workflow
      </Button>
    );
  }

  function runTest(triggerId: string) {
    try {
      const answers = JSON.parse(responses);
      if (!answers || typeof answers !== "object" || Array.isArray(answers)) throw new Error();
    } catch {
      setError("Enter a valid JSON object.");
      return;
    }
    setError("");
    void run({ triggerId, responses });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg"><FlaskConicalIcon className="size-4" />Execute workflow</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Execute workflow</DialogTitle>
          <DialogDescription>
            {isSchedule ? "Run now using the configured time zone." : "Edit the sample data to match your workflow."}
            {" "}Changes will be saved first. This run can send real requests, messages, and spreadsheet rows.
          </DialogDescription>
        </DialogHeader>
        <div hidden={isSchedule} className="grid gap-2">
          <label htmlFor="sample-answers">{label} (JSON)</label>
          <textarea id="sample-answers" className="min-h-28 rounded-md border p-3 font-mono text-sm"
          maxLength={16000} value={responses} onChange={event => setResponses(event.target.value)} />
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button disabled={pending} onClick={() => runTest(trigger.id)}>{save.isPending ? "Saving..." : execute.isPending ? "Queuing..." : "Save and run"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
