import  { requireAuth }  from "@/lib/auth-utils"; 
import { ExecutionView } from "@/features/executions/components/execution";

interface PageProps {
   params : Promise<{
      executionId : string
   }>
};

// http://localhost:3000/executions/123

const page = async ({ params } : PageProps) => {
   await requireAuth();
   
   const { executionId } = await params;

   return <ExecutionView executionId={executionId} />;
}

export default page;
