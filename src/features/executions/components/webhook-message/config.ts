import { NodeType } from "@/generated/prisma/enums";

export const webhookMessageNodes = {
  [NodeType.DISCORD]: {
    label: "Discord",
    description: "Send a message to Discord",
    icon: "/logos/discord.svg",
  },
  [NodeType.SLACK]: {
    label: "Slack",
    description: "Send a message to Slack",
    icon: "/logos/slack.svg",
  },
};

export type WebhookMessageType = keyof typeof webhookMessageNodes;
