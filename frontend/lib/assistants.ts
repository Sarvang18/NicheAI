import { Assistant } from "../types";

export const ASSISTANTS: Assistant[] = [
  {
    slug: "dsa-helper",
    name: "DSA Helper",
    category: "Programming",
    description: "Solves DSA problems, explains algorithms, reviews code with complexity analysis.",
    avatar: "🧠",
    model: "gemini-1.5-flash",
    redirectUrls: {
      claude: "https://claude.ai/new?q=Help me with a Data Structures and Algorithms question",
      chatgpt: "https://chatgpt.com/?q=Help me with a Data Structures and Algorithms question",
      gemini: "https://gemini.google.com/app"
    }
  },
  {
    slug: "sql-tutor",
    name: "SQL Tutor",
    category: "Data",
    description: "Teaches SQL, writes optimized queries, and explains complex database execution plans.",
    avatar: "🗄️",
    model: "gemini-1.5-flash",
    redirectUrls: {
      claude: "https://claude.ai/new?q=Help me write and optimize this SQL query",
      chatgpt: "https://chatgpt.com/?q=Help me write and optimize this SQL query",
      gemini: "https://gemini.google.com/app"
    }
  },
  {
    slug: "js-mentor",
    name: "JavaScript Mentor",
    category: "Programming",
    description: "Explains JS/TS concepts, debugs asynchronous code, and guides modern ES2024 patterns.",
    avatar: "💛",
    model: "gemini-1.5-flash",
    redirectUrls: {
      claude: "https://claude.ai/new?q=Help me debug this JavaScript/TypeScript code",
      chatgpt: "https://chatgpt.com/?q=Help me debug this JavaScript/TypeScript code",
      gemini: "https://gemini.google.com/app"
    }
  },
  {
    slug: "system-design-prep",
    name: "System Design Prep",
    category: "Programming",
    description: "Helps you master system design interviews, scalability, and microservice architectures.",
    avatar: "🏗️",
    model: "gemini-1.5-flash",
    redirectUrls: {
      claude: "https://claude.ai/new?q=Let's practice a system design interview question",
      chatgpt: "https://chatgpt.com/?q=Let's practice a system design interview question",
      gemini: "https://gemini.google.com/app"
    }
  },
  {
    slug: "german-tutor",
    name: "German Tutor",
    category: "Language",
    description: "Teaches German grammar, vocabulary, pronunciation tips, and conversational skills.",
    avatar: "🇩🇪",
    model: "gemini-1.5-flash",
    redirectUrls: {
      claude: "https://claude.ai/new?q=Help me practice German grammar and conversation",
      chatgpt: "https://chatgpt.com/?q=Help me practice German grammar and conversation",
      gemini: "https://gemini.google.com/app"
    }
  },
  {
    slug: "resume-reviewer",
    name: "Resume Reviewer",
    category: "Career",
    description: "Reviews resumes, suggests bullet-point improvements, and optimizes for tech ATS parsers.",
    avatar: "📝",
    model: "gemini-1.5-flash",
    redirectUrls: {
      claude: "https://claude.ai/new?q=Review my resume bullet points for a tech job",
      chatgpt: "https://chatgpt.com/?q=Review my resume bullet points for a tech job",
      gemini: "https://gemini.google.com/app"
    }
  },
  {
    slug: "regex-helper",
    name: "Regex Helper",
    category: "Programming",
    description: "Builds, tests, and explains complex regular expressions for any engine or language.",
    avatar: "🔍",
    model: "gemini-1.5-flash",
    redirectUrls: {
      claude: "https://claude.ai/new?q=Help me write a regular expression for a specific pattern",
      chatgpt: "https://chatgpt.com/?q=Help me write a regular expression for a specific pattern",
      gemini: "https://gemini.google.com/app"
    }
  },
  {
    slug: "linux-cli",
    name: "Linux CLI Guide",
    category: "DevOps",
    description: "Explains shell commands, scripts, workflows, and system administration best practices.",
    avatar: "🐚",
    model: "gemini-1.5-flash",
    redirectUrls: {
      claude: "https://claude.ai/new?q=Help me write a bash shell script or understand a Linux command",
      chatgpt: "https://chatgpt.com/?q=Help me write a bash shell script or understand a Linux command",
      gemini: "https://gemini.google.com/app"
    }
  }
];

export const getAssistantBySlug = (slug: string): Assistant | null => {
  return ASSISTANTS.find((a) => a.slug === slug) || null;
};

export const getCategoryStyles = (category: string) => {
  switch (category) {
    case "Programming":
      return "bg-blue-50 text-blue-700 border-blue-200/60 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20";
    case "Data":
      return "bg-purple-50 text-purple-700 border-purple-200/60 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20";
    case "Language":
      return "bg-green-50 text-green-700 border-green-200/60 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/20";
    case "Career":
      return "bg-orange-50 text-orange-700 border-orange-200/60 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/20";
    case "DevOps":
      return "bg-red-50 text-red-700 border-red-200/60 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20";
    default:
      return "bg-slate-50 text-slate-700 border-slate-200/60 dark:bg-slate-500/10 dark:text-slate-400 dark:border-slate-500/20";
  }
};
