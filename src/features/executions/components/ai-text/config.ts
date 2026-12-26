import { BotIcon, SparklesIcon, StarIcon } from "lucide-react";
import { NodeType } from "@/generated/prisma/enums";

export const aiTextNodes = {
  [NodeType.GEMINI]: {
    label: "Gemini",
    description: "Generate text with Google Gemini",
    icon: SparklesIcon,
    model: "gemini-helium",
    apiKey: "GOOGLE_GENERATIVE_AI_API_KEY",
  },
  [NodeType.OPENAI]: {
    label: "OpenAI",
    description: "Generate text with OpenAI",
    icon: BotIcon,
    model: "gpt-5-mini",
    apiKey: "OPENAI_API_KEY",
  },
  [NodeType.ANTHROPIC]: {
    label: "Anthropic",
    description: "Generate text with Claude",
    icon: StarIcon,
    model: "claude-sonnet-5-6",
    apiKey: "ANTHROPIC_API_KEY",
  },
};

export type AiTextNodeType = keyof typeof aiTextNodes;
