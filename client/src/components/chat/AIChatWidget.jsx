import { useEffect, useRef, useState } from "react";
import { getChatStatusApi, sendChatMessageApi } from "../../api/chat.js";

const MAX_MESSAGE_LENGTH = 2000;

const SUGGESTIONS = [
  "How can I improve my CV for a developer job?",
  "Give me 5 common interview questions and tips.",
  "How do I apply for a job on JobHub?",
  "Write a short cover letter outline.",
];

const INITIAL_ASSISTANT_MESSAGE = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi! I'm JobHub AI, your career assistant. Ask me about job searching, improving your CV, interview prep, cover letters, or how to use JobHub.",
};

export function openAIChat() {
  window.dispatchEvent(new CustomEvent("jobhub:open-chat"));
}

function AIChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_ASSISTANT_MESSAGE]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [aiStatus, setAiStatus] = useState({
    checked: false,
    configured: null,
    model: "openai/gpt-4o-mini",
  });

  const scrollEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    function handleOpenEvent() {
      setIsOpen(true);
    }
    window.addEventListener("jobhub:open-chat", handleOpenEvent);
    return () => window.removeEventListener("jobhub:open-chat", handleOpenEvent);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e) {
      if (e.key === "Escape") setIsOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    inputRef.current?.focus();

    if (!aiStatus.checked) {
      let active = true;
      getChatStatusApi()
        .then((data) => {
          if (active) {
            setAiStatus({
              checked: true,
              configured: Boolean(data.configured),
              model: data.model || "openai/gpt-4o-mini",
            });
          }
        })
        .catch(() => {
          if (active) {
            setAiStatus((prev) => ({ ...prev, checked: true }));
          }
        });
      return () => {
        active = false;
      };
    }
  }, [isOpen, aiStatus.checked]);

  useEffect(() => {
    if (isOpen && (messages.length > 1 || sending)) {
      scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, sending, isOpen]);

  async function handleSend(textOverride) {
    const raw = typeof textOverride === "string" ? textOverride : input;
    const trimmed = raw.trim();
    setError("");

    if (!trimmed) {
      setError("Please type a message before sending.");
      return;
    }

    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setError(`Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`);
      return;
    }

    if (sending) return;

    // Exclude the static welcome message from API history
    const historyForApi = messages
      .filter((m) => m.id !== "welcome")
      .slice(-12)
      .map(({ role, content }) => ({ role, content }));

    const userMsg = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const data = await sendChatMessageApi(trimmed, historyForApi);
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: data.reply,
        },
      ]);
      setAiStatus((prev) => ({
        ...prev,
        checked: true,
        configured: true,
        model: data.model || prev.model,
      }));
    } catch (err) {
      const message =
        err.message || "Could not get a response from the AI assistant.";
      setError(message);
      if (err.status === 503) {
        setAiStatus((prev) => ({
          ...prev,
          checked: true,
          configured: false,
        }));
      }
    } finally {
      setSending(false);
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    handleSend();
  }

  function handleTextareaKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function handleClearChat() {
    setMessages([INITIAL_ASSISTANT_MESSAGE]);
    setError("");
    setInput("");
  }

  const showSuggestions = messages.length === 1 && !sending;

  return (
    <>
      {/* Floating launcher button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open JobHub AI Career Assistant"
          className="fixed right-4 bottom-4 z-40 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition-all hover:bg-indigo-700 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:right-6 sm:bottom-6 cursor-pointer"
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
            <path d="M19 3v4" />
            <path d="M21 5h-4" />
          </svg>
          <span className="hidden sm:inline">AI Assistant</span>
        </button>
      )}

      {/* Chat panel */}
      {isOpen && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="JobHub AI Career Assistant"
          className="fixed right-3 bottom-3 left-3 z-50 flex h-[min(78vh,560px)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:right-6 sm:bottom-6 sm:left-auto sm:w-[400px]"
        >
          {/* Header */}
          <header className="flex items-center justify-between gap-2 bg-indigo-600 px-4 py-3.5 text-white">
            <div className="min-w-0">
              <h2 className="text-sm font-bold tracking-tight">
                JobHub AI Career Assistant
              </h2>
              <p className="truncate text-[11px] text-indigo-100">
                {aiStatus.configured === false
                  ? "API key not configured on server"
                  : `Powered by OpenRouter · ${aiStatus.model}`}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleClearChat}
                disabled={sending || messages.length <= 1}
                title="Clear conversation"
                className="rounded-lg px-2 py-1 text-xs font-semibold text-indigo-100 hover:bg-white/15 hover:text-white disabled:opacity-50 cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close AI chat"
                className="rounded-lg px-2 py-1 text-sm font-bold text-indigo-100 hover:bg-white/15 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
          </header>

          {/* Config notice when OPENROUTER_API_KEY is missing */}
          {aiStatus.configured === false && (
            <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
              <strong>Setup required:</strong> Add{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                OPENROUTER_API_KEY
              </code>{" "}
              in <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">server/.env</code>{" "}
              and restart the backend to enable live AI responses.
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 px-4 py-4">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                      isUser
                        ? "rounded-br-sm bg-indigo-600 text-white"
                        : "rounded-bl-sm border border-slate-200 bg-white text-slate-800 shadow-xs"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              );
            })}

            {showSuggestions && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Quick prompts
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTIONS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleSend(prompt)}
                      className="rounded-xl border border-indigo-200 bg-white px-2.5 py-1.5 text-left text-xs font-medium text-indigo-700 hover:bg-indigo-50 transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {sending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-3.5 py-3 shadow-xs">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.2s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.1s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-indigo-500" />
                  <span className="sr-only">JobHub AI is thinking...</span>
                </div>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Error banner */}
          {error && (
            <div
              role="alert"
              className="border-t border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700"
            >
              {error}
            </div>
          )}

          {/* Input form */}
          <form
            onSubmit={handleFormSubmit}
            className="border-t border-slate-200 bg-white p-3"
          >
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label htmlFor="ai-chat-input" className="sr-only">
                  Ask JobHub AI a question
                </label>
                <textarea
                  ref={inputRef}
                  id="ai-chat-input"
                  rows={2}
                  maxLength={MAX_MESSAGE_LENGTH}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleTextareaKeyDown}
                  placeholder="Ask about CVs, interviews, jobs, or JobHub..."
                  disabled={sending}
                  className="w-full resize-none rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
                />
              </div>
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 transition-colors cursor-pointer"
              >
                {sending ? "..." : "Send"}
              </button>
            </div>
            <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
              <span>Enter to send · Shift+Enter for new line</span>
              <span>
                {input.length}/{MAX_MESSAGE_LENGTH}
              </span>
            </div>
          </form>
        </section>
      )}
    </>
  );
}

export default AIChatWidget;
