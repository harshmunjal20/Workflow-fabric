import { useRouter } from 'next/navigation';
import { useTRPC  } from "@/trpc/client";
import { useSuspenseQuery , useQueryClient, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useWorkflowsParams } from './use-workflows-params';

/** Hook to fetch all workflows by suspense */

export const useSuspenseWorkflows = () => {
   const trpc = useTRPC();
   const [params, setParams] = useWorkflowsParams(); // due to its reactivity, like changing setParams changes state of url, so we will use it in pagination while moving to next page or previous page.
   return useSuspenseQuery(trpc.workflows.getMany.queryOptions(params));
}

/* Hook to create a new workflow  */
// no unexpected side effects now, useCreateWorkflow was having previously side effectes like pushing router to other page
export const useCreateWorkflow = () => {
   const trpc = useTRPC();
   const queryClient = useQueryClient();

   return useMutation(trpc.workflows.create.mutationOptions({
      onSuccess : (data) => {
         toast.success(`Workflow ${data.name} created successfully `);
         queryClient.invalidateQueries(trpc.workflows.getMany.queryOptions({})); // This tells TanStack Query: "The cached workflow list may be outdated—refresh it." Invalidating a cache usually marks it as stale
         // empty object passed to this getMany params, because we are not invalidating for specifiic state of params, we are invalidating for all of them
      }, // we get the data we just created , here names were generated randomly
      onError : (error) => {
         switch (error.data?.code) {
            case "UNAUTHORIZED":
               toast.error("Please sign in to create a workflow.");
               break;
            case "FORBIDDEN":
               break; // The create button opens the upgrade dialog.
            case "SERVICE_UNAVAILABLE":
               toast.error("We couldn’t verify your subscription. Please try again later.");
               break;
            case "PRECONDITION_FAILED":
               toast.error("Creating workflows requires billing to be configured on this app.");
               break;
            default:
               toast.error("Couldn’t create the workflow. Please try again.");
         }
      },
   }));
};

// const state = dehydrate(queryClient);
// This creates a transferable snapshot containing query data and metadata. It doesn’t fetch anything or delete the server cache. Your framework carries that snapshot to the browser

// queryClient is the object that manages TanStack Query’s cache. It keeps track of fetched data, loading states, errors, and whether data needs refreshing. Think of queryClient as the cache manager, useSuspenseQuery is how your components asks that manager for data.

//Hook to remove a workflow
export const useRemoveWorkflow = () => {
   const trpc = useTRPC();
   const queryClient = useQueryClient();

   return useMutation(
      trpc.workflows.remove.mutationOptions({
         onSuccess : (data) => {
            toast.success(`Workflow "${data.name}" removed successfully`);
            queryClient.invalidateQueries(trpc.workflows.getMany.queryFilter());
         },
         onError : () => {
            toast.error("Failed to remove workflow");
         }
      })
   )
}

// Hook to fetch a single workflow using suspense
export const useSuspenseWorkflow = (id : string) => {
   const trpc = useTRPC();
   return useSuspenseQuery(trpc.workflows.getOne.queryOptions({id}));
}

// Hook to update a workflow name
export const useUpdateWorkflowName = () => {
   const queryClient = useQueryClient();
   const trpc = useTRPC();

   return useMutation(
      trpc.workflows.updateName.mutationOptions({
         onSuccess : (data) => {
            toast.success(`Workflow "${data.name}" updated successfully`);
            queryClient.invalidateQueries( // invalidation marks matching queries stale
               trpc.workflows.getMany.queryFilter() // refreshes the list so that the updated name is visible
            );
            queryClient.invalidateQueries(
               trpc.workflows.getOne.queryFilter({id : data.id}) // getOne refreshes the workflow's details
            );
         },
         onError : (error) => {
            toast.error(`Failed to update workflow: ${error.message}`);
         }
      })
   );
};

// Hook to update a workflow
export const useUpdateWorkflow = () => {
   const queryClient = useQueryClient();
   const trpc = useTRPC();

   return useMutation(
      trpc.workflows.update.mutationOptions({
         onSuccess : (data) => {
            toast.success(`Workflow "${data.name}" saved successfully`);
            queryClient.invalidateQueries( // invalidation marks matching queries stale
               trpc.workflows.getMany.queryFilter() // refreshes the list so that the updated name is visible
            );
            queryClient.invalidateQueries(
               trpc.workflows.getOne.queryFilter({id : data.id}) // getOne refreshes the workflow's details
            );
         },
         onError : (error) => {
            toast.error(`Failed to save workflow: ${error.message}`);
         }
      })
   );
};
   /*
   * Hook to execute a workflow
   */
export const useExecuteWorkflow = () => {
  const trpc = useTRPC();

  return useMutation(
    trpc.workflows.execute.mutationOptions({
      onSuccess: (data) => {
        toast.success(`Workflow "${data.name}" queued`);
      },
      onError: (error) => {
        toast.error(`Failed to execute workflow: ${error.message}`);
      },
    }),
  );
};
