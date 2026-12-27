import { useQuery } from "@tanstack/react-query";
import { authClient } from "@/lib/auth-client";

export const useSubscription = (enabled: boolean) => {
   return useQuery({
      queryKey : ["subscription"],
      enabled,
      queryFn : async () => {
         const {data } = await authClient.customer.state();

         return data;
      }
   })
}; // useSubscription is my custom hook

export const useHasActiveSubscription = (enabled: boolean) => {
   const { data : customerState, isLoading, ...rest} = useSubscription(enabled); // ... rest means rest of the things

   const hasActiveSubscription =  customerState?.activeSubscriptions && customerState.activeSubscriptions.length > 0;

   return {
      hasActiveSubscription,
      subscription : customerState?.activeSubscriptions?.[0],
      isLoading,
      ...rest
   };
};
