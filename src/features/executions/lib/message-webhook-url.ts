import type { WebhookMessageType } from "../components/webhook-message/config";

export function parseMessageWebhookUrl(type: WebhookMessageType, value: string) {
  if (!URL.canParse(value)) return undefined;
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.port || url.hash) {
    return undefined;
  }
  if (type === "DISCORD") {
    if (!["discord.com", "discordapp.com"].includes(url.hostname) ||
        !/^\/api\/(?:v\d+\/)?webhooks\/\d+\/[\w-]+$/.test(url.pathname)) return undefined;
    return { url, messageField: "content" as const };
  }
  if (!["hooks.slack.com", "hooks.slack-gov.com"].includes(url.hostname)) return undefined;
  if (/^\/services\/[\w-]+\/[\w-]+\/[\w-]+$/.test(url.pathname)) {
    return { url, messageField: "text" as const };
  }
  if (/^\/triggers\/[\w-]+(?:\/[\w-]+)*$/.test(url.pathname)) {
    return { url, messageField: "content" as const };
  }
  return undefined;
}
