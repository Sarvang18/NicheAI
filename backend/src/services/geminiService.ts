import { GoogleGenerativeAI } from "@google/generative-ai";
import { Message } from "../types";

// Initialize the Google Generative AI client lazily
let genAI: GoogleGenerativeAI | null = null;

const getGenAIClient = (): GoogleGenerativeAI | null => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_key_here") {
    return null;
  }
  if (!genAI) {
    genAI = new GoogleGenerativeAI(apiKey);
  }
  return genAI;
};

/**
 * Streams the chat conversation with Gemini 1.5 Flash.
 * Yields each text chunk as it arrives. Fallback to high-quality
 * domain-scoped simulated stream in sandbox mode (if key is empty/placeholder).
 */
export async function* streamChat(
  systemPrompt: string,
  messages: Message[]
): AsyncGenerator<string> {
  const client = getGenAIClient();

  // 1. Sandbox Mode Fallback
  if (!client) {
    const userQuery = messages[messages.length - 1]?.content || "";
    let responseText = "";

    if (systemPrompt.includes("Data Structures") || systemPrompt.includes("DSA Helper")) {
      responseText = `Hello! I am your **DSA Helper**. Since a valid \`GEMINI_API_KEY\` is not set in the backend \`.env\` file, I am running in **Interactive Sandbox Mode**.

Here is a quick overview of how you can optimize a standard search or traversal task. For instance, when implementing a **Binary Search**:

\`\`\`typescript
function binarySearch(arr: number[], target: number): number {
  let left = 0;
  let right = arr.length - 1;

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }
  return -1; // Not found
}
\`\`\`

### Time & Space Complexity:
- **Time Complexity:** $O(\\log n)$
- **Space Complexity:** $O(1)$ auxiliary space.

*Note: Please configure a valid \`GEMINI_API_KEY\` in your \`backend/.env\` file to unlock live, dynamic responses for any algorithmic questions you have!*`;
    } else if (systemPrompt.includes("SQL") || systemPrompt.includes("database")) {
      responseText = `Greetings! I am your **SQL Tutor**. Since no \`GEMINI_API_KEY\` is configured in your backend \`.env\` file, I've loaded a premium **SQL Sandbox Response**.

Let's look at how to optimize a database query using a CTE (Common Table Expression) and indexing:

\`\`\`sql
-- Filter records inside a CTE before performing heavy JOIN operations
WITH TopCustomers AS (
  SELECT id, name
  FROM customers
  WHERE signup_date >= '2026-01-01'
)
SELECT tc.name, COUNT(o.id) as total_orders
FROM TopCustomers tc
LEFT JOIN orders o ON tc.id = o.customer_id
GROUP BY tc.name
ORDER BY total_orders DESC;
\`\`\`

### Essential SQL Optimization Rules:
1. **Indexing:** Ensure all foreign key columns (e.g., \`orders.customer_id\`) have active b-tree indexes.
2. **Avoid SELECT *:** Retrieve only the specific columns you need to optimize memory bandwidth.

*Note: To analyze your own custom schemas and optimize specific SQL queries in real-time, please define a valid \`GEMINI_API_KEY\` in the backend configuration!*`;
    } else if (systemPrompt.includes("JavaScript") || systemPrompt.includes("Mentor")) {
      responseText = `Hey there! I'm your **JavaScript Mentor**, running in **Developer Demo Mode** (no \`GEMINI_API_KEY\` detected).

Let's discuss one of the most elegant async patterns in modern JavaScript: **retrying a failed fetch request with exponential backoff**.

\`\`\`javascript
async function fetchWithRetry(url, options = {}, retries = 3, delay = 1000) {
  try {
    const response = await fetch(url, options);
    if (!response.ok) throw new Error(\`HTTP \${response.status}\`);
    return await response.json();
  } catch (error) {
    if (retries <= 0) throw error;
    console.warn(\`Retrying in \${delay}ms... (\${retries} attempts left)\`);
    await new Promise(resolve => setTimeout(resolve, delay));
    return fetchWithRetry(url, options, retries - 1, delay * 2);
  }
}
\`\`\`

### Key Features of this pattern:
- **Dynamic Delay:** Multiplying the delay by 2 on each try prevents overwhelming the server during outages.
- **Graceful Termination:** Returns the final error once all retries are exhausted.

*Note: Configure your \`GEMINI_API_KEY\` in \`backend/.env\` to review and debug your actual JS/TS files dynamically!*`;
    } else if (systemPrompt.includes("regex") || systemPrompt.includes("Regex")) {
      responseText = `Hello! I'm your **Regex Helper**. Since your backend lacks a \`GEMINI_API_KEY\` in the configuration, I am providing an **Interactive Sandbox Response**.

You asked about: *"${userQuery}"*

Here is the standard, highly efficient regular expression pattern to validate **email addresses** along with a clear visual breakdown:

\`\`\`regex
/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$/
\`\`\`

### Pattern Breakdown:
- \`^\` : Asserts the start of the string.
- \`[a-zA-Z0-9._%+-]+\` : Matches one or more alphanumeric characters plus specific special characters like dots or hyphens (the username part).
- \`@\` : Matches the literal "@" symbol.
- \`[a-zA-Z0-9.-]+\` : Matches the domain name label.
- \`\\.\` : Matches the literal dot character.
- \`[a-zA-Z]{2,}\` : Matches a Top-Level Domain (TLD) of at least 2 characters (e.g. \`com\`, \`org\`, \`de\`).
- \`$\` : Asserts the end of the string.

*Note: Add your \`GEMINI_API_KEY\` in the backend environment file to build, test, and explain complex regular expressions for any custom engine dynamically!*`;
    } else {
      responseText = `Hello! I am your domain-scoped assistant. Since a valid \`GEMINI_API_KEY\` is not set in the backend \`.env\` file, I am running in **Sandbox Mode**.

I am fully scoped according to the following custom system instruction:
> *${systemPrompt.slice(0, 160)}...*

To chat dynamically and access open-ended diagnostic solutions, please configure a valid \`GEMINI_API_KEY\` in your \`backend/.env\` file! Let me know if you would like me to show you standard syntax structures or patterns in this field.`;
    }

    // Stream the words to simulate active AI writing!
    const words = responseText.split(" ");
    for (let i = 0; i < words.length; i += 3) {
      const chunk = words.slice(i, i + 3).join(" ") + " ";
      yield chunk;
      await new Promise((resolve) => setTimeout(resolve, 45));
    }
    return;
  }

  // 2. Production Gemini Flow
  try {
    const model = client.getGenerativeModel({
      model: "gemini-1.5-flash",
      systemInstruction: systemPrompt,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 2048,
      },
    });

    const contents = messages.map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }],
    }));

    const result = await model.generateContentStream({
      contents: contents,
    });

    for await (const chunk of result.stream) {
      const text = chunk.text();
      if (text) {
        yield text;
      }
    }
  } catch (error) {
    console.error("Error streaming chat with Gemini:", error);
    yield "[ERROR: AI unavailable]";
  }
}
