import LoginForm from '@/features/auth/components/login-form'
import { requireUnAuth } from '@/lib/auth-utils';
import { getEnabledSocialProviders } from "@/lib/social-providers";

const Page = async ({ searchParams }: { searchParams: Promise<{ error?: string }> }) => {
   await requireUnAuth();
   const { error } = await searchParams;

   return (
      <LoginForm providers={getEnabledSocialProviders()} socialFailed={!!error} />
   )
}

export default Page;
// (auth) folder is used for organising pages
