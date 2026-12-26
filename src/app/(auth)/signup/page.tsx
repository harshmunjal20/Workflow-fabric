import RegisterForm from '@/features/auth/components/register-form';
import { requireUnAuth } from '@/lib/auth-utils';
import { getEnabledSocialProviders } from "@/lib/social-providers";

const Page = async ({ searchParams }: { searchParams: Promise<{ error?: string }> }) => {
   await requireUnAuth();
   const { error } = await searchParams;
   
   return (
      <RegisterForm providers={getEnabledSocialProviders()} socialFailed={!!error} />
   )
}

export default Page;
