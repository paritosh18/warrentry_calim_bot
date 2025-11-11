import dotenv from "dotenv";
import readlineSync from "readline-sync";
// import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatGroq } from "@langchain/groq"
import { createAgent } from "langchain";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import {
  claimWarranty,
  getProductbyNumber,
  refundProduct,
  requestRefund,
} from "./tool.js";

dotenv.config();

async function main() {
  console.log("🤖 Bot: Hi! Type 'hii' to start chatting.");
  const greeting = readlineSync.question("You: ").trim().toLowerCase();

  if (greeting !== "hii") {
    console.log("🤖 Bot: Please type 'hii' to start the chatbot.");
    process.exit(0);
  }

  // Step 1: Initialize Gemini LLM
  const llm = new ChatGroq({
    model: "llama-3.3-70b-versatile",
    temperature: 0,
    maxTokens: undefined,
    maxRetries: 2,
    // other params...
})

  // Step 2: Define tools
  const tools = [
    tool(
      async ({ regNo }) => {
        const result = await getProductbyNumber(regNo);
        return result;
      },
      {
        name: "getProductByNumber",
        description:
          "Fetch user's product list using their registered number. Returns products with active warranties.",
        schema: z.object({
          regNo: z.string().describe("Registered phone number of the user"),
        }),
      }
    ),

    tool(
      async ({ regNo, productId }) => {
        const result = await claimWarranty(regNo, productId);
        return result;
      },
      {
        name: "claimWarranty",
        description:
          "Claim warranty for a specific product. User must provide registration number and product ID.",
        schema: z.object({
          regNo: z.string().describe("Registered phone number of the user"),
          productId: z.string().describe("Product ID to claim warranty for"),
        }),
      }
    ),

    tool(
      async ({ regNo, productId }) => {
        const result = await requestRefund(regNo, productId);
        return result;
      },
      {
        name: "requestRefund",
        description:
          "Request a refund for a product. This requires manual approval before processing.",
        schema: z.object({
          regNo: z.string().describe("Registered phone number of the user"),
          productId: z.string().describe("Product ID to request refund for"),
        }),
      }
    ),

    tool(
      async ({ regNo, productId }) => {
        const result = await refundProduct(regNo, productId);
        return result;
      },
      {
        name: "refundProduct",
        description:
          "Approve and process a refund for a product. This is used after manual approval.",
        schema: z.object({
          regNo: z.string().describe("Registered phone number of the user"),
          productId: z.string().describe("Product ID to refund"),
        }),
      }
    ),
  ];

  // Step 3: Create agent with system prompt
  const agent = await createAgent({
    model: llm,
    tools,
    systemPrompt: `You are a helpful and friendly customer service bot. You help users with:
- Product inquiries (viewing their registered products)
- Warranty claims
- Refund requests

Guidelines:
- Always be polite and professional
- Ask for registration number when needed for any action
- When listing products, show them clearly with IDs so users can reference them
- For warranty claims, confirm the action was successful
- For refund requests, explain that they require approval
- If a tool returns an error or "not found" message, explain it clearly to the user`,
  });

  console.log(
    "🤖 Bot: You can now chat with me about products, warranty, and refunds.\n"
  );

  // Step 4: Chat loop with conversation history
  let messages = [];

  while (true) {
    const userInput = readlineSync.question("You: ");

    if (["exit", "quit", "bye"].includes(userInput.toLowerCase())) {
      console.log("🤖 Bot: Goodbye! Have a great day! 👋");
      break;
    }

    try {
      // Add user message to history
      messages.push({ role: "user", content: userInput });

      // Invoke agent with message history
      const response = await agent.invoke({
        messages,
      });

      // Extract bot response from the last message
      const lastMessage = response.messages[response.messages.length - 1];
      const botResponse =
        typeof lastMessage.content === "string"
          ? lastMessage.content
          : "I couldn't generate a response. Please try again.";

      console.log("\n🤖 Bot:", botResponse);

      // Add bot response to message history
      messages.push({ role: "assistant", content: botResponse });

      // Keep history reasonable (last 20 messages = 10 user + 10 bot)
      if (messages.length > 20) {
        messages = messages.slice(-20);
      }

      console.log("");
    } catch (err) {
      console.error("\n❌ Error:", err.message);
      console.log("🤖 Bot: Sorry, I encountered an error. Please try again.\n");
    }
  }
}

main();