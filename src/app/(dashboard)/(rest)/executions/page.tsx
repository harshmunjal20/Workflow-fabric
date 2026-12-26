import { requireAuth } from "@/lib/auth-utils";
import { Executions } from "@/features/executions/components/executions";

const Page = async () => {
   await requireAuth();
   return <Executions />;
};

export default Page;
