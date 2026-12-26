export const socialProviderNames = ["github", "google"] as const;
export type SocialProviderName = (typeof socialProviderNames)[number];

type ProviderConfig = { clientId: string; clientSecret: string };

export function getSocialProviders(env: NodeJS.ProcessEnv = process.env) {
  const providers: Partial<Record<SocialProviderName, ProviderConfig>> = {};

  for (const provider of socialProviderNames) {
    const prefix = provider.toUpperCase();
    const clientId = env[`${prefix}_CLIENT_ID`]?.trim();
    const clientSecret = env[`${prefix}_CLIENT_SECRET`]?.trim();
    if (clientId && clientSecret) providers[provider] = { clientId, clientSecret };
  }

  return providers;
}

export function getEnabledSocialProviders() {
  const providers = getSocialProviders();
  return socialProviderNames.filter((provider) => providers[provider]);
}
