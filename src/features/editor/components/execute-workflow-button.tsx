import { useState } from "react";
import { FlaskConicalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { useExecuteWorkflow } from "@/features/workflows/hooks/use-workflows";

export const ExecuteWorkflowButton = ({
  workflowId,
  formTriggerId,
}: {
  workflowId: string;
  formTriggerId?: string;
}) => {
  const execute = useExecuteWorkflow();
  const [open, setOpen] = useState(false);
  const [responses, setResponses] = useState('{"Name": "Alex", "Email": "alex@example.com"}');
  const [error, setError] = useState("");

  if (!formTriggerId) {
    return (
      <Button size="lg" onClick={() => execute.mutate({ id: workflowId })} disabled={execute.isPending}>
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
      setError("Enter a JSON object with question titles and answers.");
      return;
    }
    setError("");
    execute.mutate(
      { id: workflowId, formTest: { triggerId, responses } },
      { onSuccess: () => setOpen(false) },
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg"><FlaskConicalIcon className="size-4" />Test workflow</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Test Google Form submission</DialogTitle>
          <DialogDescription>
            This runs the saved workflow and can write real rows to Google Sheets.
            Match the question titles to your form.
          </DialogDescription>
        </DialogHeader>
        <label htmlFor="sample-answers">Sample answers (JSON)</label>
        <textarea id="sample-answers" className="min-h-28 rounded-md border p-3 font-mono text-sm"
          maxLength={16000} value={responses} onChange={event => setResponses(event.target.value)} />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button disabled={execute.isPending} onClick={() => runTest(formTriggerId)}>Run saved workflow</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
