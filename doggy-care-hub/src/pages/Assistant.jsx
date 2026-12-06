import React, { useRef, useState } from "react";
import {
  Bot,
  Send,
  PawPrint,
  User,
  Plus,
  MessageCircle,
  ShieldAlert,
} from "lucide-react";

import {
  createDogCareChat,
  sendDogCareMessage,
} from "../services/aiService";

const quickQuestions = [
  "What should I feed my dog?",
  "How often should I groom my dog?",
  "How much exercise does a dog need?",
  "How can I maintain my dog's dental health?",
];

const welcomeMessage = {
  id: "welcome",
  sender: "assistant",
  text: "Hello! I'm your Doggy Care AI Assistant.\n\nYou can ask me questions about your dog's nutrition, grooming, exercise, breed information and preventive care. How can I help you today?",
};

function getFriendlyError(error) {
  const message = String(error?.message || "").toLowerCase();

  if (
    message.includes("app check") ||
    message.includes("attestation") ||
    message.includes("403") ||
    message.includes("permission_denied")
  ) {
    return "I couldn't access the AI service because Firebase App Check verification failed. Please check the App Check setup and registered debug token.";
  }

  if (
    message.includes("429") ||
    message.includes("quota") ||
    message.includes("resource_exhausted")
  ) {
    return "The AI service has reached its current usage limit. Please try again later.";
  }

  if (message.includes("404") || message.includes("not found")) {
    return "The selected AI model or service is currently unavailable. Please check the Firebase AI Logic configuration.";
  }

  if (
    message.includes("network") ||
    message.includes("fetch") ||
    message.includes("offline")
  ) {
    return "Unable to connect to the AI service. Please check your internet connection and try again.";
  }

  return "Sorry, I couldn't generate a response. Please try again.";
}

function Assistant() {
  const chatRef = useRef(null);

  if (!chatRef.current) {
    chatRef.current = createDogCareChat();
  }

  const [messages, setMessages] = useState([welcomeMessage]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);

  async function handleSend(text = input) {
    const question = text.trim();

    if (!question || isSending) return;

    const userMessageId = `user-${Date.now()}`;
    const assistantMessageId = `assistant-${Date.now() + 1}`;

    setMessages((previous) => [
      ...previous,
      {
        id: userMessageId,
        sender: "user",
        text: question,
      },
      {
        id: assistantMessageId,
        sender: "assistant",
        text: "Thinking...",
        loading: true,
      },
    ]);

    setInput("");
    setIsSending(true);

    try {
      const response = await sendDogCareMessage(
        chatRef.current,
        question
      );

      setMessages((previous) =>
        previous.map((message) =>
          message.id === assistantMessageId
            ? {
                ...message,
                text: response,
                loading: false,
              }
            : message
        )
      );
    } catch (error) {
      console.error("Doggy Care AI error:", error);

      setMessages((previous) =>
        previous.map((message) =>
          message.id === assistantMessageId
            ? {
                ...message,
                text: getFriendlyError(error),
                loading: false,
              }
            : message
        )
      );
    } finally {
      setIsSending(false);
    }
  }

  function handleNewChat() {
    if (isSending) return;

    chatRef.current = createDogCareChat();
    setMessages([
      {
        ...welcomeMessage,
        id: `welcome-${Date.now()}`,
      },
    ]);
    setInput("");
  }

  return (
    <div className="assistant-page">
      <div className="assistant-heading">
        <div>
          <span className="assistant-eyebrow">
            <PawPrint size={15} /> DOGGY CARE HUB
          </span>
          <h1>AI Care Assistant</h1>
          <p>
            Your companion for everyday dog-care information and guidance.
          </p>
        </div>

        <button
          className="assistant-new-chat"
          type="button"
          onClick={handleNewChat}
          disabled={isSending}
        >
          <Plus size={17} />
          New Chat
        </button>
      </div>

      <div className="assistant-chat-card">
        <div className="assistant-chat-header">
          <div className="assistant-profile">
            <div className="assistant-avatar">
              <Bot size={23} />
            </div>

            <div>
              <h3>Doggy Care AI Assistant</h3>
              <span>
                <span className="assistant-status-dot"></span>
                AI Assistant
              </span>
            </div>
          </div>

          <span className="assistant-chat-label">
            <MessageCircle size={15} />
            General Guidance
          </span>
        </div>

        <div
          className="assistant-messages"
          role="log"
          aria-live="polite"
          aria-label="Chat messages"
        >
          {messages.map((message) => (
            <div
              key={message.id}
              className={`assistant-message-row ${
                message.sender === "user" ? "user-message-row" : ""
              }`}
            >
              {message.sender === "assistant" && (
                <div className="message-avatar bot-message-avatar">
                  <Bot size={18} />
                </div>
              )}

              <div
                className={`assistant-message ${
                  message.sender === "user"
                    ? "user-message"
                    : "bot-message"
                }`}
              >
                <p>{message.text}</p>
              </div>

              {message.sender === "user" && (
                <div className="message-avatar user-message-avatar">
                  <User size={18} />
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="assistant-quick-questions">
          <p>Suggested questions</p>

          <div className="assistant-suggestions">
            {quickQuestions.map((question) => (
              <button
                type="button"
                key={question}
                disabled={isSending}
                onClick={() => handleSend(question)}
              >
                {question}
              </button>
            ))}
          </div>
        </div>

        <form
          className="assistant-input-area"
          onSubmit={(event) => {
            event.preventDefault();
            handleSend();
          }}
        >
          <input
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask a question about dog care..."
            aria-label="Type your dog care question"
            disabled={isSending}
            maxLength={2000}
          />

          <button
            type="submit"
            disabled={!input.trim() || isSending}
            aria-label="Send message"
          >
            <Send size={19} />
          </button>
        </form>

        <div className="assistant-input-note">
          {isSending
            ? "AI is preparing your answer..."
            : "Press Enter to send your message."}
        </div>
      </div>

      <div className="assistant-safety-notice">
        <ShieldAlert size={21} />
        <div>
          <h3>Important Notice</h3>
          <p>
            AI-generated responses provide general educational
            information only. They do not provide veterinary diagnosis,
            prescriptions or treatment. Always consult a qualified
            veterinarian for medical concerns. For emergencies, seek
            immediate veterinary care.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Assistant;
