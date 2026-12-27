import { NodeType } from "@/generated/prisma/enums";

export const aiTextNodes = {
  [NodeType.GEMINI]: {
    label: "Gemini",
    description: "Generate text with Google Gemini",
    icon: "/logos/gemini.svg",
    model: "gemini-helium",
    apiKey: "GOOGLE_GENERATIVE_AI_API_KEY",
  },
  [NodeType.OPENAI]: {
    label: "OpenAI",
    description: "Generate text with OpenAI",
    icon: "/logos/openai.svg",
    model: "gpt-5-mini",
    apiKey: "OPENAI_API_KEY",
  },
  [NodeType.ANTHROPIC]: {
    label: "Anthropic",
    description: "Generate text with Claude",
    icon: "/logos/anthropic.svg",
    model: "claude-sonnet-5-6",
    apiKey: "ANTHROPIC_API_KEY",
  },
  [NodeType.SARVAM]: {
    label: "Sarvam",
    description: "Generate text with Sarvam AI",
    icon: "/logos/sarvam.svg",
    model: "sarvam-105b-conversations",
    apiKey: "SARVAM_API_KEY",
  },
  [NodeType.GROQ]: {
    label: "Groq",
    description: "Generate text with Groq",
    icon: "/logos/groq.svg",
    model: "openai/gpt-oss-120b",
    apiKey: "GROQ_API_KEY",
  },
};

export type AiTextNodeType = keyof typeof aiTextNodes;
