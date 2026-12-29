import { useEffect, useState } from "react";
import { Menu } from "lucide-react";
import Sidebar from "./components/Sidebar";
import ChatView from "./components/ChatView";
import {
  ActionsView,
  DecisionsView,
  SummaryView,
  TranscriptView,
} from "./components/InsightsViews";
import {
  exportAsMarkdown,
  localFallbackAnswer,
  localFallbackProcess,
  normalizeList,
} from "./utils/helpers";
const API_URL = import.meta.env.VITE_API_URL;
export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [source, setSource] = useState("");
  const [language, setLanguage] = useState("english");
  const [backendOnline, setBackendOnline] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [pipelineStep, setPipelineStep] = useState(0);

  const [activeView, setActiveView] = useState("chat");
  const [sessionId, setSessionId] = useState(null);
  const [data, setData] = useState(null);
  const [actions, setActions] = useState([]);
  const [decisions, setDecisions] = useState([]);
  const [questions, setQuestions] = useState([]);

  const [messages, setMessages] = useState([]);
  const [isThinking, setIsThinking] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/health`);
        if (res.ok) setBackendOnline(true);
      } catch {
        setBackendOnline(false);
      }
    })();
  }, []);

  const handleProcess = async (src, lang) => {
    setIsProcessing(true);
    setPipelineStep(1);

    const stepTimer = setInterval(() => {
      setPipelineStep((s) => (s < 5 ? s + 1 : s));
    }, 260);

    try {
      let payload;
      if (backendOnline) {
        const res = await fetch(`${API_URL}/api/process`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ source: src, language: lang }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.detail || "Failed to process source");
        }
        payload = await res.json();
      } else {
        await new Promise((r) => setTimeout(r, 1300));
        payload = localFallbackProcess(src, lang);
      }

      clearInterval(stepTimer);
      setPipelineStep(6);

      const parsedActions = normalizeList(payload.action_items);
      const parsedDecisions = normalizeList(payload.key_decisions);
      const parsedQuestions = normalizeList(payload.open_questions);

      setSessionId(payload.session_id);
      setData(payload);
      setActions(parsedActions);
      setDecisions(parsedDecisions);
      setQuestions(parsedQuestions);

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          role: "assistant",
          text: `Ready: "${payload.title}". Ask any question about the transcript.`,
        },
      ]);
    } catch (err) {
      clearInterval(stepTimer);
      setPipelineStep(0);
      setMessages((prev) => [
        ...prev,
        { id: Date.now(), role: "assistant", text: `Error: ${err.message}` },
      ]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSendChat = async (question) => {
    if (!data || !question.trim()) return;
    setMessages((prev) => [
      ...prev,
      { id: Date.now(), role: "user", text: question },
    ]);
    setIsThinking(true);

    try {
      let answer;
      if (backendOnline && sessionId && sessionId !== "local-session") {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_id: sessionId, question }),
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.detail || "Chat request failed");
        answer = body.answer;
      } else {
        await new Promise((r) => setTimeout(r, 150));
        answer = localFallbackAnswer(data, question);
      }
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, role: "assistant", text: answer },
      ]);
    } catch (err) {
      clearInterval(stepTimer);
      setPipelineStep(0);
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, role: "assistant", text: `Error: ${err.message}` },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleNewSession = () => {
    setSource("");
    setMessages([]);
    setPipelineStep(0);
    setActiveView("chat");
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#212121] text-[#ececec]">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        source={source}
        setSource={setSource}
        language={language}
        setLanguage={setLanguage}
        isProcessing={isProcessing}
        pipelineStep={pipelineStep}
        activeView={activeView}
        setActiveView={setActiveView}
        actionsCount={actions.length}
        hasData={Boolean(data)}
        onProcess={handleProcess}
        onNewSession={handleNewSession}
        onExport={() =>
          data && exportAsMarkdown(data, actions, decisions, questions)
        }
      />

      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Header */}
        <header className="flex h-[52px] shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[#9b9b9b] hover:bg-[#2a2a2a] hover:text-[#ececec] md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <span className="truncate text-sm font-semibold text-[#ececec]">
              {data?.title || "New analysis"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setMessages([])}
            className="shrink-0 rounded-lg border border-white/10 px-2.5 py-1 text-xs text-[#9b9b9b] transition hover:bg-[#2a2a2a] hover:text-[#ececec]"
          >
            Clear chat
          </button>
        </header>

        {/* Active View */}
        {activeView === "chat" ? (
          <ChatView
            messages={messages}
            hasData={Boolean(data)}
            isThinking={isThinking}
            onSend={handleSendChat}
          />
        ) : (
          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
            {activeView === "summary" && (
              <SummaryView
                data={data}
                actionsCount={actions.length}
                decisionsCount={decisions.length}
                questionsCount={questions.length}
              />
            )}
            {activeView === "actions" && <ActionsView actions={actions} />}
            {activeView === "decisions" && (
              <DecisionsView decisions={decisions} questions={questions} />
            )}
            {activeView === "transcript" && (
              <TranscriptView transcript={data?.transcript || ""} />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
