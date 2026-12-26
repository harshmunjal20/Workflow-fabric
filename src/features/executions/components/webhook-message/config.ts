import { HashIcon, MessageCircleIcon } from "lucide-react";
import { NodeType } from "@/generated/prisma/enums";

export const webhookMessageNodes = {
  [NodeType.DISCORD]: {
    label: "Discord",
    description: "Send a message to Discord",
    icon: MessageCircleIcon,
  },
  [NodeType.SLACK]: {
    label: "Slack",
    description: "Send a message to Slack",
    icon: HashIcon,
  },
};

export type WebhookMessageType = keyof typeof webhookMessageNodes;
