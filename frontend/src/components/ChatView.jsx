import { useEffect, useRef, useState } from "react";
import { ArrowUp, Check, Copy } from "lucide-react";

const STARTER_PROMPTS = [
  {
    title: "Summarize takeaways",
    desc: "Get the core points in 3 concise bullets",
    prompt: "Summarize the top 3 takeaways in bullet points.",
  },
  {
    title: "List action items",
    desc: "Extract tasks and assigned owners",
    prompt: "What are all the action items and who owns them?",
  },
  {
    title: "ELI5 breakdown",
    desc: "Simplify the discussion in plain language",
    prompt: "Explain this entire video like I'm 5 years old (ELI5).",
  },
];

export default function ChatView({
  messages,
  hasData,
  isThinking,
  onSend,
  onQuickDemo,
}) {
  const [input, setInput] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || !hasData || isThinking) return;
    onSend(input.trim());
    setInput("");
  };

  const handleCopy = async (id, text) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1200);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Scrollable Thread */}
      <div className="flex-1 overflow-y-auto px-5 py-6">
        {messages.length === 0 ? (
          <div className="mx-auto flex h-full max-w-[680px] flex-col items-center justify-center text-center">
            <h2 className="mb-2 text-2xl font-semibold tracking-tight text-[#ececec]">
              What would you like to analyze?
            </h2>
            <p className="mb-6 text-sm text-[#9b9b9b]">
              Enter a YouTube URL or local audio/video path in the sidebar, or launch an instant demo.
            </p>
            <div className="grid w-full grid-cols-1 gap-2.5 text-left sm:grid-cols-2">
              <button
                type="button"
                onClick={onQuickDemo}
                className="flex flex-col gap-1 rounded-xl border border-white/10 p-3.5 transition hover:bg-[#2f2f2f]"
              >
                <strong className="text-[13px] font-semibold text-[#ececec]">
                  Run instant demo
                </strong>
                <span className="text-xs text-[#9b9b9b]">
                  Simulate the full pipeline and test RAG Q&amp;A
                </span>
              </button>

              {STARTER_PROMPTS.map((item) => (
                <button
                  key={item.title}
                  type="button"
                  disabled={!hasData}
                  onClick={() => onSend(item.prompt)}
                  className="flex flex-col gap-1 rounded-xl border border-white/10 p-3.5 transition hover:bg-[#2f2f2f] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <strong className="text-[13px] font-semibold text-[#ececec]">
                    {item.title}
                  </strong>
                  <span className="text-xs text-[#9b9b9b]">{item.desc}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto flex max-w-[760px] flex-col gap-6">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`group flex items-start gap-3.5 ${
                  msg.role === "user" ? "justify-end" : ""
                }`}
              >
                {msg.role !== "user" && (
                  <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/10 bg-[#171717] text-[11px] font-semibold text-[#ececec]">
                    AI
                  </div>
                )}

                <div
                  className={`max-w-[85%] whitespace-pre-wrap text-[15px] leading-relaxed ${
                    msg.role === "user"
                      ? "rounded-2xl bg-[#2f2f2f] px-4 py-2.5 text-[#ececec]"
                      : "text-[#ececec]"
                  }`}
                >
                  {msg.text}
                  {msg.role !== "user" && (
                    <div className="mt-1.5 opacity-0 transition group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.id, msg.text)}
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-[#9b9b9b] hover:bg-[#2f2f2f] hover:text-[#ececec]"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="h-3 w-3" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isThinking && (
              <div className="flex items-start gap-3.5">
                <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/10 bg-[#171717] text-[11px] font-semibold">
                  AI
                </div>
                <div className="text-sm text-[#9b9b9b]">Thinking...</div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Bottom Floating Pill Composer */}
      <div className="mx-auto w-full max-w-[780px] px-4 pt-2 pb-4">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 rounded-3xl border border-white/10 bg-[#2f2f2f] py-2 pr-2 pl-4"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={!hasData || isThinking}
            placeholder={
              hasData
                ? "Ask anything..."
                : "Process a YouTube URL or file to start chatting..."
            }
            className="flex-1 bg-transparent text-[15px] text-[#ececec] placeholder-[#8e8e8e] outline-none disabled:cursor-not-allowed"
          />
          <button
            type="submit"
            disabled={!hasData || !input.trim() || isThinking}
            title="Send message"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-[#171717] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ArrowUp className="h-4 w-4 stroke-[2.5]" />
          </button>
        </form>
        <p className="mt-2 text-center text-[11px] text-[#8e8e8e]">
          Answers are grounded in your processed transcript via RAG.
        </p>
      </div>
    </div>
  );
}
