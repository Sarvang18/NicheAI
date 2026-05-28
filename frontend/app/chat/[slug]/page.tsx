import { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchAssistant } from "../../../lib/api";
import ChatWindow from "../../../components/ChatWindow";
import Navbar from "../../../components/Navbar";

interface ChatPageProps {
  params: {
    slug: string;
  };
}

export const dynamic = "force-dynamic";

// Dynamic SEO metadata
export async function generateMetadata({ params }: ChatPageProps): Promise<Metadata> {
  const assistant = await fetchAssistant(params.slug);
  if (!assistant) {
    return {
      title: "Chat - Assistant Not Found",
    };
  }

  return {
    title: `Chat with ${assistant.name} - NicheAI`,
    description: `Engage in a domain-scoped diagnostic chat with ${assistant.name}.`,
  };
}

export default async function ChatPage({ params }: ChatPageProps) {
  const { slug } = params;
  const assistant = await fetchAssistant(slug);

  // Validate slug on server side — redirect to home if not found
  if (!assistant) {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-300 text-slate-800 dark:text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 mx-auto max-w-4xl w-full px-4 sm:px-6 lg:px-8 py-6 flex flex-col justify-center">
        <ChatWindow assistant={assistant} />
      </main>
    </div>
  );
}
