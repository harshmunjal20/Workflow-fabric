import { requireAuth } from "@/lib/auth-utils";
import { CredentialView } from "@/features/credentials/components/credential-form";

interface PageProps {
   params : Promise<{
      credentialId: string; // route params changed from plain synchronous to aycnhronous promises
   }> 
};

// http://localhost:3000/credentials/123
const page = async ({params} : PageProps) => {
   await requireAuth();
   const { credentialId } = await params;

   return <CredentialView id={credentialId} />;
}

export default page;
