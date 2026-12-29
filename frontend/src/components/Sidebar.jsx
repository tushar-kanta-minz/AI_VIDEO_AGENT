import {
  CheckSquare,
  Download,
  FileText,
  HelpCircle,
  Loader2,
  MessageSquare,
  Plus,
  Sparkles,
  ScrollText,
} from "lucide-react";

const PIPELINE_STEPS = [
  "Audio chunking",
  "Transcription",
  "Title & summary",
  "Insights extraction",
  "RAG index ready",
];

const NAV_ITEMS = [
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "summary", label: "Summary & Overview", icon: FileText },
  { id: "actions", label: "Action Items", icon: CheckSquare },
  { id: "decisions", label: "Decisions & Questions", icon: HelpCircle },
  { id: "transcript", label: "Transcript", icon: ScrollText },
  { id: "creative", label: "Creative & Quiz", icon: Sparkles },
];

export default function Sidebar({
  source,
  setSource,
  language,
  setLanguage,
  demoMode,
  setDemoMode,
  isProcessing,
  pipelineStep,
  activeView,
  setActiveView,
  actionsCount,
  backendStatus,
  hasData,
  onProcess,
  onNewSession,
  onExport,
}) {
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!source.trim() || isProcessing) return;
    onProcess(source.trim(), language, demoMode);
  };

  return (
    <aside className="flex w-full shrink-0 flex-col gap-3.5 border-b border-white/10 bg-[#171717] p-3.5 md:h-screen md:w-[280px] md:border-r md:border-b-0 md:overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onNewSession}
          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[13px] font-medium text-[#ececec] transition hover:bg-[#2a2a2a]"
        >
          <span>New analysis</span>
          <Plus className="h-4 w-4 text-[#9b9b9b]" />
        </button>
      </div>

      {/* Pipeline Form */}
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-2.5 border-b border-white/10 pb-3.5"
      >
        <div>
          <label
            htmlFor="sourceInput"
            className="mb-1 block text-[11px] font-medium text-[#9b9b9b]"
          >
            YouTube URL or File Path
          </label>
          <input
            id="sourceInput"
            type="text"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="https://youtube.com/watch?v=..."
            required
            className="w-full rounded-lg border border-white/10 bg-[#2f2f2f] px-2.5 py-2 text-[13px] text-[#ececec] placeholder-[#7a7a7a] outline-none focus:border-white/30"
          />
        </div>

        <div className="grid grid-cols-[1fr_auto] items-end gap-2">
          <div>
            <label
              htmlFor="languageSelect"
              className="mb-1 block text-[11px] font-medium text-[#9b9b9b]"
            >
              Language
            </label>
            <select
              id="languageSelect"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#2f2f2f] px-2.5 py-2 text-[13px] text-[#ececec] outline-none focus:border-white/30"
            >
              <option value="english">English</option>
              <option value="hinglish">Hinglish</option>
            </select>
          </div>

          <label className="flex h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-[#2f2f2f] px-2.5 text-xs text-[#ececec]">
            <input
              type="checkbox"
              checked={demoMode}
              onChange={(e) => setDemoMode(e.target.checked)}
              className="accent-[#10a37f]"
            />
            <span>Demo</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={isProcessing}
          className="flex items-center justify-center gap-2 rounded-lg bg-white px-3 py-2 text-[13px] font-semibold text-[#171717] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isProcessing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>{isProcessing ? "Processing..." : "Process Source"}</span>
        </button>

        <button
          type="button"
          onClick={() => setSource("https://www.youtube.com/watch?v=dQw4w9WgXcQ")}
          className="rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-[#9b9b9b] transition hover:bg-[#2a2a2a] hover:text-[#ececec]"
        >
          Load sample URL
        </button>
      </form>

      {/* Pipeline Steps */}
      <div className="flex flex-col gap-1.5 border-b border-white/10 pb-3.5">
        {PIPELINE_STEPS.map((label, index) => {
          const stepNum = index + 1;
          const isDone = pipelineStep > stepNum;
          const isActive = pipelineStep === stepNum;
          return (
            <div
              key={label}
              className={`flex items-center gap-2 text-xs transition ${
                isDone
                  ? "text-[#10a37f]"
                  : isActive
                  ? "font-medium text-[#ececec]"
                  : "text-[#8e8e8e]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isDone
                    ? "bg-[#10a37f]"
                    : isActive
                    ? "bg-white"
                    : "bg-white/20"
                }`}
              />
              <span>{label}</span>
            </div>
          );
        })}
      </div>

      {/* Navigation */}
      <nav className="flex flex-1 flex-col gap-0.5" aria-label="Views">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveView(id)}
              className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-left text-[13px] transition ${
                active
                  ? "bg-[#2f2f2f] font-medium text-[#ececec]"
                  : "text-[#9b9b9b] hover:bg-[#2a2a2a] hover:text-[#ececec]"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 opacity-80" />
                {label}
              </span>
              {id === "actions" && (
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px]">
                  {actionsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="flex flex-col gap-2 border-t border-white/10 pt-3">
        <div className="flex items-center gap-2 text-xs text-[#9b9b9b]">
          <span
            className={`h-2 w-2 rounded-full ${
              backendStatus === "live"
                ? "bg-[#10a37f]"
                : "bg-amber-400"
            }`}
          />
          <span>
            {backendStatus === "live"
              ? "Live Python Pipeline"
              : backendStatus === "demo"
              ? "Demo Mode (FastAPI)"
              : "Offline Demo Mode"}
          </span>
        </div>

        <button
          type="button"
          onClick={onExport}
          disabled={!hasData}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-[#9b9b9b] transition hover:bg-[#2a2a2a] hover:text-[#ececec] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Download className="h-3.5 w-3.5" />
          Export Markdown
        </button>
      </div>
    </aside>
  );
}
