import { fetchAssistants } from "../lib/api";
import HomepageClient from "./HomepageClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  // 1. Fetch initial assistants list and metadata from Express backend
  let initialAssistants: any[] = [];
  let initialCategories: string[] = [];
  let initialTotal = 0;

  try {
    const data = await fetchAssistants();
    initialAssistants = data.assistants;
    initialCategories = data.categories;
    initialTotal = data.total;
  } catch (err) {
    console.error("Failed to load initial data in page.tsx SSR:", err);
  }

  // 2. Feed data props into HomepageClient component
  return (
    <HomepageClient
      initialAssistants={initialAssistants}
      initialCategories={initialCategories}
      initialTotal={initialTotal}
    />
  );
}
