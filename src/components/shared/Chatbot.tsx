"use client";

import { useState, useRef, useEffect } from "react";
import { MessageCircle, X, Send, Loader2, ChevronRight } from "lucide-react";
import { SITE, CHATBOT_NAME } from "@/lib/constants";
import { useSpamProtection } from "@/hooks/useSpamProtection";

type Phase = "idle" | "form" | "chat";

interface UserInfo {
  name: string;
  phone: string;
  email: string;
  service: string;
}

interface Message {
  role: "user" | "assistant";
  content: string;
}

const SERVICES = [
  "Interior Painting",
  "Exterior Painting",
  "Kitchen Remodeling",
  "Bathroom Remodeling",
  "Flooring",
  "Basement Remodeling",
  "Home Remodeling",
  "Roofing",
  "Something else",
];

function openingMessage(name: string, service: string): Message {
  const first = name.split(" ")[0];
  const serviceMap: Record<string, string> = {
    "Interior Painting": "interior painting",
    "Exterior Painting": "exterior painting",
    "Kitchen Remodeling": "kitchen remodeling",
    "Bathroom Remodeling": "bathroom remodeling",
    "Flooring": "flooring",
    "Basement Remodeling": "basement remodeling",
    "Home Remodeling": "home remodeling",
    "Roofing": "roofing",
  };
  const project = serviceMap[service] || service.toLowerCase();
  return {
    role: "assistant",
    content: `Hey ${first}! Great choice — we do excellent work on ${project} projects throughout the Baltimore area. Are you looking to get started soon, or still in the planning phase?`,
  };
}

export function Chatbot() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [userInfo, setUserInfo] = useState<UserInfo>({ name: "", phone: "", email: "", service: "" });
  const [customService, setCustomService] = useState("");
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [leadId, setLeadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const { spamFields, HoneypotField } = useSpamProtection();

  useEffect(() => {
    if (phase === "form") setTimeout(() => nameRef.current?.focus(), 100);
    if (phase === "chat") setTimeout(() => inputRef.current?.focus(), 100);
  }, [phase]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    if (phase === "chat" && !chatLoading) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [messages, chatLoading, phase]);

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");

    const service = userInfo.service === "Something else" ? customService : userInfo.service;
    if (!userInfo.name.trim() || !userInfo.phone.trim() || !service.trim()) {
      setFormError("Please fill in your name, phone, and what you're interested in.");
      return;
    }

    setFormLoading(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: userInfo.name.trim(),
          phone: userInfo.phone.trim(),
          email: userInfo.email.trim() || "",
          service,
          source: `chatbot:${typeof window !== "undefined" ? window.location.pathname : "/"}`,
          cityOrZip: "From chatbot",
          description: `Chatbot lead — interested in: ${service}`,
          timeframe: "To be discussed",
          landingPage: typeof window !== "undefined" ? window.location.href : "",
          ...spamFields(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Something went wrong. Please try again.");
        return;
      }

      if (data.leadId) setLeadId(data.leadId);

      const resolvedInfo = { ...userInfo, service };
      setMessages([openingMessage(resolvedInfo.name, resolvedInfo.service)]);
      setUserInfo(resolvedInfo);
      setPhase("chat");
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      setFormLoading(false);
    }
  }

  async function sendMessage(e?: React.FormEvent) {
    e?.preventDefault();
    const text = input.trim();
    if (!text || chatLoading) return;

    const userMessage: Message = { role: "user", content: text };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setChatLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMessages,
          leadId,
          userInfo: {
            name: userInfo.name,
            phone: userInfo.phone,
            email: userInfo.email || undefined,
            service: userInfo.service,
          },
        }),
      });

      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Sorry, something went wrong. You can reach us directly at ${SITE.phone}.`,
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function close() {
    setPhase("idle");
  }

  const panelOpen = phase === "form" || phase === "chat";

  // The GoHighLevel text widget sits bottom right. On phones this panel is full
  // width, so globals.css hides that widget while the panel is open.
  useEffect(() => {
    document.documentElement.classList.toggle("alex-chat-open", panelOpen);
    return () => document.documentElement.classList.remove("alex-chat-open");
  }, [panelOpen]);

  return (
    <>
      {/* Panel */}
      {panelOpen && (
        <div
          className="fixed z-50 flex flex-col bg-white shadow-2xl border border-gray-200 overflow-hidden bottom-16 left-2 right-2 rounded-2xl sm:bottom-24 sm:left-4 sm:right-auto sm:rounded-2xl sm:w-[calc(100vw-2rem)] sm:max-w-sm"
          style={{ maxHeight: "min(520px, calc(100dvh - 6rem))" }}
        >
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 bg-brand text-brand-foreground shrink-0">
            <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center font-bold select-none">
              {CHATBOT_NAME.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm leading-tight">{CHATBOT_NAME}</p>
              <p className="text-xs text-brand-foreground/80 leading-tight">Elite Finishes Assistant</p>
            </div>
            {phase === "chat" && leadId && (
              <span className="text-xs bg-green-400 text-green-900 font-semibold px-2 py-0.5 rounded-full shrink-0">
                ✓ Team notified
              </span>
            )}
            <button
              onClick={close}
              className="p-1 hover:bg-white/20 rounded-lg transition-colors"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* PRE-CHAT FORM */}
          {phase === "form" && (
            <form onSubmit={handleFormSubmit} className="p-4 sm:p-4 space-y-4 overflow-y-auto flex-1 min-h-0">
              <HoneypotField />
              <p className="text-sm text-gray-600">
                Quick intro before we chat — our team will reach out to confirm your estimate.
              </p>

              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1.5">Your name *</label>
                <input
                  ref={nameRef}
                  type="text"
                  value={userInfo.name}
                  onChange={(e) => setUserInfo((p) => ({ ...p, name: e.target.value }))}
                  placeholder="First and last name"
                  required
                  className="w-full text-base sm:text-sm px-3 py-3 sm:py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1.5">Phone number *</label>
                <input
                  ref={phoneRef}
                  type="tel"
                  value={userInfo.phone}
                  onChange={(e) => setUserInfo((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="(443) 000-0000"
                  required
                  className="w-full text-base sm:text-sm px-3 py-3 sm:py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-1.5">
                  Email <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <input
                  type="email"
                  value={userInfo.email}
                  onChange={(e) => setUserInfo((p) => ({ ...p, email: e.target.value }))}
                  placeholder="you@email.com"
                  className="w-full text-base sm:text-sm px-3 py-3 sm:py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-600 mb-2">
                  What are you interested in? *
                </label>
                <div className="flex flex-wrap gap-2">
                  {SERVICES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setUserInfo((p) => ({ ...p, service: s }))}
                      className={`text-sm px-3.5 py-2.5 rounded-lg border font-medium transition-colors min-h-[44px] ${
                        userInfo.service === s
                          ? "bg-brand text-brand-foreground border-brand"
                          : "border-gray-200 text-gray-600 hover:border-brand/50 hover:text-brand"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                {userInfo.service === "Something else" && (
                  <input
                    type="text"
                    value={customService}
                    onChange={(e) => setCustomService(e.target.value)}
                    placeholder="Tell us what you have in mind..."
                    className="mt-2 w-full text-base sm:text-sm px-3 py-3 sm:py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand min-h-[44px]"
                    autoFocus
                  />
                )}
              </div>

              {formError && (
                <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2.5">{formError}</p>
              )}

              <button
                type="submit"
                disabled={formLoading}
                className="w-full flex items-center justify-center gap-2 py-3.5 bg-brand text-brand-foreground text-base font-semibold rounded-lg hover:bg-brand-dark transition-colors disabled:opacity-60 min-h-[48px]"
              >
                {formLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    Chat with {CHATBOT_NAME} <ChevronRight className="h-5 w-5" />
                  </>
                )}
              </button>

              <p className="text-center text-xs text-gray-400 safe-bottom">
                Free estimate · No obligation · Licensed {SITE.license}
              </p>
            </form>
          )}

          {/* CHAT */}
          {phase === "chat" && (
            <>
              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-gray-50">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "bg-brand text-brand-foreground rounded-br-sm"
                          : "bg-white text-gray-800 shadow-sm border border-gray-100 rounded-bl-sm"
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                ))}

                {chatLoading && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-gray-100 shadow-sm px-3 py-2.5 rounded-2xl rounded-bl-sm flex items-center gap-1">
                      <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce [animation-delay:0ms]" />
                      <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce [animation-delay:150ms]" />
                      <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce [animation-delay:300ms]" />
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              <form
                onSubmit={sendMessage}
                className="flex items-center gap-2 px-3 py-3 border-t border-gray-100 bg-white shrink-0"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type a message..."
                  disabled={chatLoading}
                  className="flex-1 text-base sm:text-sm px-3 py-3 sm:py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent disabled:opacity-50 bg-gray-50 min-h-[44px]"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || chatLoading}
                  className="p-3 sm:p-2.5 bg-brand text-brand-foreground rounded-xl hover:bg-brand-dark transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center"
                  aria-label="Send"
                >
                  {chatLoading ? (
                    <Loader2 className="h-5 w-5 sm:h-4 sm:w-4 animate-spin" />
                  ) : (
                    <Send className="h-5 w-5 sm:h-4 sm:w-4" />
                  )}
                </button>
              </form>

              <p className="text-center text-xs text-gray-400 pb-2 bg-white shrink-0 safe-bottom">
                Free estimate · No obligation · Licensed {SITE.license}
              </p>
            </>
          )}
        </div>
      )}

      {/* Floating button, bottom left (the GoHighLevel text widget has the right corner) */}
      <button
        onClick={() => setPhase((p) => (p === "idle" ? "form" : "idle"))}
        className="fixed bottom-[5.5rem] sm:bottom-6 left-4 z-50 flex min-h-[48px] items-center justify-center gap-1.5 bg-brand hover:bg-brand-dark text-brand-foreground font-semibold rounded-full shadow-lg hover:shadow-xl transition-all duration-200 active:scale-95 text-xs px-4 sm:text-sm sm:px-4"
        aria-label={panelOpen ? "Close chat" : "Chat with us"}
      >
        {panelOpen ? (
          <X className="h-4 w-4 sm:h-5 sm:w-5" />
        ) : (
          <MessageCircle className="h-4 w-4 sm:h-5 sm:w-5" />
        )}
        {!panelOpen && <span className="sm:hidden">Ask {CHATBOT_NAME}</span>}
        {!panelOpen && <span className="hidden sm:inline">Have a Question? Ask {CHATBOT_NAME}</span>}
      </button>
    </>
  );
}
