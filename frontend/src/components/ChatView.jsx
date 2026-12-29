import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";

export default function ChatView({ messages, hasData, isThinking, onSend }) {
  const [input, setInput] = useState("");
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

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        {messages.length === 0 ? (
          <div className="mx-auto flex h-full max-w-[600px] flex-col items-center justify-center text-center">
            <h2 className="mb-2 text-xl font-semibold tracking-tight text-[#ececec] sm:text-2xl">
              What would you like to analyze?
            </h2>
            <p className="text-sm text-[#9b9b9b]">
              Paste a YouTube URL or local audio/video path in the sidebar to begin.
            </p>
          </div>
        ) : (
          <div className="mx-auto flex max-w-[740px] flex-col gap-5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex items-start gap-3 ${
                  msg.role === "user" ? "justify-end" : ""
                }`}
              >
                {msg.role !== "user" && (
                  <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/10 bg-[#171717] text-[11px] font-semibold text-[#ececec]">
                    AI
                  </div>
                )}

                <div
                  className={`max-w-[88%] whitespace-pre-wrap text-[14.5px] leading-relaxed sm:max-w-[82%] sm:text-[15px] ${
                    msg.role === "user"
                      ? "rounded-2xl bg-[#2f2f2f] px-4 py-2.5 text-[#ececec]"
                      : "text-[#ececec]"
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {isThinking && (
              <div className="flex items-start gap-3">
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

      {/* Bottom Pill Composer */}
      <div className="mx-auto w-full max-w-[760px] px-3 pt-2 pb-4 sm:px-6">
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
              hasData ? "Ask anything..." : "Analyze a source first to chat..."
            }
            className="min-w-0 flex-1 bg-transparent text-[14.5px] text-[#ececec] placeholder-[#8e8e8e] outline-none disabled:cursor-not-allowed sm:text-[15px]"
          />
          <button
            type="submit"
            disabled={!hasData || !input.trim() || isThinking}
            aria-label="Send message"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-[#171717] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ArrowUp className="h-4 w-4 stroke-[2.5]" />
          </button>
        </form>
      </div>
    </div>
  );
}
