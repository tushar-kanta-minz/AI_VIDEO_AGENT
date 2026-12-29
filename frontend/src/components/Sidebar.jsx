import {
  Check,
  CheckSquare,
  Download,
  FileText,
  HelpCircle,
  Loader2,
  MessageSquare,
  Plus,
  ScrollText,
  X,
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
  { id: "summary", label: "Summary", icon: FileText },
  { id: "actions", label: "Action Items", icon: CheckSquare },
  { id: "decisions", label: "Decisions & Questions", icon: HelpCircle },
  { id: "transcript", label: "Transcript", icon: ScrollText },
];

export default function Sidebar({
  isOpen,
  onClose,
  source,
  setSource,
  language,
  setLanguage,
  isProcessing,
  pipelineStep,
  activeView,
  setActiveView,
  actionsCount,
  hasData,
  onProcess,
  onNewSession,
  onExport,
}) {
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!source.trim() || isProcessing) return;
    onProcess(source.trim(), language);
  };

  const handleNav = (id) => {
    setActiveView(id);
    onClose();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs md:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[270px] shrink-0 flex-col gap-4 border-r border-white/10 bg-[#171717] p-3.5 transition-transform duration-200 ease-out md:static md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Top Row */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onNewSession();
              onClose();
            }}
            className="flex flex-1 items-center justify-between rounded-lg px-2.5 py-2 text-[13px] font-medium text-[#ececec] transition hover:bg-[#2a2a2a]"
          >
            <span>New analysis</span>
            <Plus className="h-4 w-4 text-[#9b9b9b]" />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="grid h-8 w-8 place-items-center rounded-lg text-[#9b9b9b] hover:bg-[#2a2a2a] hover:text-[#ececec] md:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Source Form */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-2.5 border-b border-white/10 pb-4"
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
              placeholder="Paste URL or local path..."
              required
              className="w-full rounded-lg border border-white/10 bg-[#2f2f2f] px-3 py-2 text-[13px] text-[#ececec] placeholder-[#7a7a7a] outline-none focus:border-white/30"
            />
          </div>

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
              className="w-full rounded-lg border border-white/10 bg-[#2f2f2f] px-3 py-2 text-[13px] text-[#ececec] outline-none focus:border-white/30"
            >
              <option value="english">English</option>
              <option value="hinglish">Hinglish</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={isProcessing}
            className="mt-0.5 flex items-center justify-center gap-2 rounded-lg bg-white px-3 py-2 text-[13px] font-semibold text-[#171717] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isProcessing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{isProcessing ? "Processing..." : "Analyze"}</span>
          </button>
        </form>

        {/* Animated Workflow Steps */}
        <div className="flex flex-col gap-2 border-b border-white/10 pb-3.5">
          {PIPELINE_STEPS.map((label, index) => {
            const stepNum = index + 1;
            const isDone = pipelineStep > stepNum;
            const isActive = pipelineStep === stepNum;
            return (
              <div
                key={label}
                className={`flex items-center gap-2.5 text-xs transition-colors duration-300 ${
                  isDone
                    ? "text-[#10a37f]"
                    : isActive
                    ? "font-medium text-[#ececec]"
                    : "text-[#8e8e8e]"
                }`}
              >
                <span className="grid h-4 w-4 shrink-0 place-items-center">
                  {isDone ? (
                    <Check className="h-3.5 w-3.5 text-[#10a37f]" />
                  ) : isActive ? (
                    <span className="h-2 w-2 animate-pulse rounded-full bg-white ring-4 ring-white/15" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
                  )}
                </span>
                <span>{label}</span>
              </div>
            );
          })}
        </div>

        {/* Navigation */}
        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto" aria-label="Views">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeView === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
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
                {id === "actions" && hasData && (
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px]">
                    {actionsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={onExport}
            disabled={!hasData}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs text-[#9b9b9b] transition hover:bg-[#2a2a2a] hover:text-[#ececec] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Export Markdown
          </button>
        </div>
      </aside>
    </>
  );
}
