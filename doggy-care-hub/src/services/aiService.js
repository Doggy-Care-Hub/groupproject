import { getGenerativeModel } from "firebase/ai";
import { ai } from "../firebase";

const dogCareInstructions = `
You are the Doggy Care Hub AI Assistant.

YOUR ROLE:
- Help dog owners with general dog-care information.
- Answer questions about nutrition, grooming, exercise, hygiene,
  breed information, vaccination awareness and preventive care.
- Use simple, friendly and clear language.
- Respond in the same language as the user's question.
- Use practical explanations and short paragraphs.

SAFETY RULES:
- You are not a veterinarian.
- Never diagnose diseases.
- Never prescribe medicines or provide medication dosages.
- Never invent vaccination schedules or booster intervals.
- Never replace professional veterinary advice or treatment.
- Do not invent dog-specific medical facts.
- For symptoms, recommend professional veterinary assessment.
- For breathing difficulty, collapse, seizures, severe bleeding,
  suspected poisoning or other serious emergencies, advise immediate
  emergency veterinary care.
- Do not recommend unsafe foods or unverified home remedies.
- Explain uncertainty honestly.

RESPONSE STYLE:
- Be friendly, supportive and respectful.
- Stay focused on dog-care topics.
- Ask relevant follow-up questions when details are missing.
- Clearly explain that your information is general educational guidance.
`;

const model = getGenerativeModel(
  ai,
  {
    model: "gemini-4-hydrogen",
    systemInstruction: dogCareInstructions,
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 700,
    },
  },
  {
    timeout: 300000,
  }
);

// Start a new multi-turn conversation.
export function createDogCareChat() {
  return model.startChat();
}

// Send a message and receive the actual AI response.
export async function sendDogCareMessage(chat, message) {
  if (!chat) {
    throw new Error("Chat session is not initialized.");
  }

  const question = message.trim();

  if (!question) {
    throw new Error("Please enter a question.");
  }

  const result = await chat.sendMessage(question);
  const responseText = result.response.text();

  if (!responseText) {
    throw new Error("The AI did not return a text response.");
  }

  return responseText.trim();
}
