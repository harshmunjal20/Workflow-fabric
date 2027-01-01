'use client';

import { 
   AlertDialog,
   AlertDialogAction,
   AlertDialogCancel,
   AlertDialogDescription,
   AlertDialogFooter,
   AlertDialogHeader,
   AlertDialogContent,
   AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { authClient } from "@/lib/auth-client";
import { toast } from "sonner";

interface UpgradeModalProps {
   open : boolean,
   onOpenChange : (open : boolean) => void,
};

export const UpgradeModal = ({ open, onOpenChange } : UpgradeModalProps) => {
   return (
      <AlertDialog open = {open} onOpenChange = {onOpenChange}>
         <AlertDialogContent>
            <AlertDialogHeader>
               <AlertDialogTitle>Upgrade to Pro</AlertDialogTitle>

               <AlertDialogDescription>
                  Your 30-day trial has ended. Upgrade to Pro to add new credentials. Creating workflows stays free.
               </AlertDialogDescription>
            </AlertDialogHeader>

            <AlertDialogFooter>
               <AlertDialogCancel>Cancel</AlertDialogCancel>
               <AlertDialogAction 
                  onClick={async () => {
                     try {
                        const result = await authClient.checkout({ slug: "pro" });
                        if (!result?.error) return;
                     } catch {
                        // Keep provider errors out of the user-facing message.
                     }
                     toast.error("Couldn’t open checkout.");
                  }}
               >
                  Upgrade Now
               </AlertDialogAction>              
            </AlertDialogFooter>
         </AlertDialogContent>

      </AlertDialog>
   )
}



