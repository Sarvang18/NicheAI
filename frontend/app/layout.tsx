import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "NicheAI - Specialized Domain Expert AI Assistants",
  description: "Browse and chat with highly domain-focused AI assistants in Programming, Data, Language Learning, Career, and DevOps. Features real-time streaming, prompt protection, and external client routing.",
  openGraph: {
    title: "NicheAI | Specialized Domain-Scoped AI Assistants",
    description: "Browse and chat with highly domain-focused AI assistants in Programming, Data, Language Learning, Career, and DevOps.",
    type: "website",
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 antialiased`}>
        {children}
      </body>
    </html>
  );
}
