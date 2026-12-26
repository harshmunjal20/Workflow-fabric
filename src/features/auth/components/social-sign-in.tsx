"use client";

import Image from "next/image";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import type { SocialProviderName } from "@/lib/social-providers";

const labels: Record<SocialProviderName, string> = { github: "GitHub", google: "Google" };

export function SocialSignIn({ providers, disabled, failed, errorCallbackURL }: {
  providers: readonly SocialProviderName[];
  disabled: boolean;
  failed: boolean;
  errorCallbackURL: "/login" | "/signup";
}) {
  const [pending, setPending] = useState<SocialProviderName | null>(null);

  async function signIn(provider: SocialProviderName) {
    setPending(provider);
    try {
      const result = await authClient.signIn.social({
        provider,
        callbackURL: "/",
        errorCallbackURL,
      });
      if (result.error) toast.error(`Could not sign in with ${labels[provider]}.`);
    } catch {
      toast.error(`Could not sign in with ${labels[provider]}.`);
    } finally {
      setPending(null);
    }
  }

  if (!providers.length && !failed) return null;

  return (
    <div className="flex flex-col gap-4">
      {failed && <p role="alert" className="text-sm text-destructive">
        Social sign-in didn&apos;t complete. Try again or continue with email.
      </p>}
      {providers.map((provider) => (
        <Button key={provider} type="button" variant="outline" className="w-full"
          disabled={disabled || pending !== null} onClick={() => void signIn(provider)}>
          <Image src={`/logos/${provider}.svg`} alt="" width={20} height={20} />
          {pending === provider ? `Connecting to ${labels[provider]}…` : `Continue with ${labels[provider]}`}
        </Button>
      ))}
    </div>
  );
}
