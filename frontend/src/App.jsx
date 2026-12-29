import { useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import ChatView from "./components/ChatView";
import {
  ActionsView,
  CreativeView,
  DecisionsView,
  SummaryView,
  TranscriptView,
} from "./components/InsightsViews";
import {
  buildQuizQuestions,
  exportAsMarkdown,
  localDemoFallback,
  normalizeList,
} from "./utils/helpers";

const API_URL = import.meta.env.VITE_API_URL;

export default function App() {
  const [source, setSource] = useState("");
  const [language, setLanguage] = useState("english");
  const [demoMode, setDemoMode] = useState(false);
  const [backendStatus, setBackendStatus] = useState("checking"); // live | demo | offline
  const [isProcessing, setIsProcessing] = useState(false);
  const [pipelineStep, setPipelineStep] = useState(0);

  const [activeView, setActiveView] = useState("chat");
  const [sessionId, setSessionId] = useState(null);
  const [data, setData] = useState(null);
  const [actions, setActions] = useState([]);
  const [decisions, setDecisions] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [transcriptSearch, setTranscriptSearch] = useState("");

  const [messages, setMessages] = useState([]);
  const [isThinking, setIsThinking] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/health`);
        if (!res.ok) throw new Error();
        const health = await res.json();
        if (health.pipeline_available) {
          setBackendStatus("live");
        } else {
          setBackendStatus("demo");
          setDemoMode(true);
        }
      } catch {
        setBackendStatus("offline");
        setDemoMode(true);
      }
    })();
  }, []);

  const handleProcess = async (src, lang, forceDemo) => {
    setIsProcessing(true);
    setPipelineStep(1);

    const stepTimer = setInterval(() => {
      setPipelineStep((s) => (s < 4 ? s + 1 : s));
    }, 220);

    try {
      let payload;
      if (backendStatus !== "offline") {
        const res = await fetch(`${API_URL}/api/process`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ source: src, language: lang, demo_mode: forceDemo }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.detail || "Pipeline request failed");
        }
        payload = await res.json();
      } else {
        await new Promise((r) => setTimeout(r, 750));
        payload = localDemoFallback(src, lang);
      }

      clearInterval(stepTimer);
      setPipelineStep(6);

      const parsedActions = normalizeList(payload.action_items).map((text) => ({
        text,
        done: false,
      }));
      const parsedDecisions = normalizeList(payload.key_decisions);
      const parsedQuestions = normalizeList(payload.open_questions);

      setSessionId(payload.session_id);
      setData(payload);
      setActions(parsedActions);
      setDecisions(parsedDecisions);
      setQuestions(parsedQuestions);
      setQuizQuestions(buildQuizQuestions(payload));

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          role: "assistant",
          text: `Processed "${payload.title}". Ask me anything about the transcript, inspect extracted insights in the sidebar, or run creative prompts.`,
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
      if (backendStatus !== "offline" && sessionId && sessionId !== "local-demo") {
        const res = await fetch(`${API_URL}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_id: sessionId, question }),
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.detail || "Chat request failed");
        answer = body.answer;
      } else {
        await new Promise((r) => setTimeout(r, 200));
        answer = `Based on "${data.title}": ${data.summary}`;
      }
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, role: "assistant", text: answer },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, role: "assistant", text: `Error: ${err.message}` },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleQuickDemo = () => {
    const sample = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
    setSource(sample);
    setDemoMode(true);
    handleProcess(sample, language, true);
  };

  const handleNewSession = () => {
    setSource("");
    setMessages([]);
    setActiveView("chat");
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#212121] text-[#ececec] md:h-screen md:flex-row md:overflow-hidden">
      <Sidebar
        source={source}
        setSource={setSource}
        language={language}
        setLanguage={setLanguage}
        demoMode={demoMode}
        setDemoMode={setDemoMode}
        isProcessing={isProcessing}
        pipelineStep={pipelineStep}
        activeView={activeView}
        setActiveView={setActiveView}
        actionsCount={actions.length}
        backendStatus={backendStatus}
        hasData={Boolean(data)}
        onProcess={handleProcess}
        onNewSession={handleNewSession}
        onExport={() =>
          data && exportAsMarkdown(data, actions, decisions, questions)
        }
      />

      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="flex h-[52px] shrink-0 items-center justify-between border-b border-white/10 px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="truncate text-sm font-semibold text-[#ececec]">
              {data?.title || "New analysis"}
            </span>
            {data && (
              <span className="hidden text-xs text-[#9b9b9b] sm:inline">
                {data.language === "hinglish" ? "Hinglish" : "English"} ·{" "}
                {data.demo ? "Demo" : "Live RAG"} · {data.elapsed_seconds ?? 0}s
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMessages([])}
            className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-[#9b9b9b] transition hover:bg-[#2a2a2a] hover:text-[#ececec]"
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
            onQuickDemo={handleQuickDemo}
          />
        ) : (
          <div className="flex-1 overflow-y-auto px-6 py-7">
            {activeView === "summary" && (
              <SummaryView
                data={data}
                actionsCount={actions.length}
                decisionsCount={decisions.length}
                questionsCount={questions.length}
                onTopicClick={(word) => {
                  setTranscriptSearch(word);
                  setActiveView("transcript");
                }}
              />
            )}
            {activeView === "actions" && (
              <ActionsView
                actions={actions}
                onToggle={(idx) =>
                  setActions((prev) =>
                    prev.map((a, i) => (i === idx ? { ...a, done: !a.done } : a))
                  )
                }
                onAdd={(text) =>
                  setActions((prev) => [...prev, { text, done: false }])
                }
              />
            )}
            {activeView === "decisions" && (
              <DecisionsView
                decisions={decisions}
                questions={questions}
                onAskInChat={(q) => {
                  setActiveView("chat");
                  handleSendChat(q);
                }}
              />
            )}
            {activeView === "transcript" && (
              <TranscriptView
                transcript={data?.transcript || ""}
                search={transcriptSearch}
                setSearch={setTranscriptSearch}
              />
            )}
            {activeView === "creative" && (
              <CreativeView
                key={sessionId || "empty"}
                hasData={Boolean(data)}
                quizQuestions={quizQuestions}
                onRemix={(prompt) => {
                  setActiveView("chat");
                  handleSendChat(prompt);
                }}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
