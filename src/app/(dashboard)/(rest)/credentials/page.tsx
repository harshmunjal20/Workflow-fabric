import { requireAuth } from "@/lib/auth-utils";
import { Credentials } from "@/features/credentials/components/credentials";

const Page = async () => {
   await requireAuth();
   
   return <Credentials />;
};

export default Page;
