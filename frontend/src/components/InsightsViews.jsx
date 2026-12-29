import { useState } from "react";
import { Check, Copy, Search } from "lucide-react";
import { extractTopKeywords, extractYouTubeId } from "../utils/helpers";

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text || "");
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };
  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-xs text-[#9b9b9b] transition hover:bg-[#2a2a2a] hover:text-[#ececec]"
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export function SummaryView({ data, actionsCount, decisionsCount, questionsCount, onTopicClick }) {
  if (!data) {
    return (
      <EmptyDocState message="Process a YouTube URL or local file to view the summary and metrics." />
    );
  }

  const ytId = extractYouTubeId(data.source);
  const words = data.transcript?.trim() ? data.transcript.trim().split(/\s+/).length : 0;
  const keywords = extractTopKeywords(data.transcript);

  return (
    <div className="mx-auto flex w-full max-w-[800px] flex-col gap-5">
      {ytId && (
        <div className="flex flex-col items-start gap-4 rounded-xl border border-white/10 bg-[#2f2f2f] p-4 sm:flex-row sm:items-center">
          <img
            src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
            alt="YouTube thumbnail"
            className="h-24 w-44 rounded-lg object-cover"
          />
          <div>
            <span className="text-[11px] font-medium tracking-wider text-[#9b9b9b] uppercase">
              YouTube Source
            </span>
            <h3 className="mt-0.5 mb-2 text-base font-semibold text-[#ececec]">
              {data.title}
            </h3>
            <div className="flex flex-wrap gap-4 text-xs text-[#9b9b9b]">
              <span><strong className="text-[#ececec]">{words}</strong> words</span>
              <span><strong className="text-[#ececec]">{actionsCount}</strong> actions</span>
              <span><strong className="text-[#ececec]">{decisionsCount}</strong> decisions</span>
              <span><strong className="text-[#ececec]">{questionsCount}</strong> questions</span>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold text-[#ececec]">Executive Summary</h3>
          <CopyButton text={data.summary} />
        </div>
        <p className="whitespace-pre-wrap text-[14.5px] leading-relaxed text-[#ececec]">
          {data.summary}
        </p>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
        <h3 className="mb-3 text-base font-semibold text-[#ececec]">Key Topics</h3>
        <div className="flex flex-wrap gap-2">
          {keywords.map((word) => (
            <button
              key={word}
              type="button"
              onClick={() => onTopicClick(word)}
              className="rounded-full border border-white/10 bg-[#2f2f2f] px-3 py-1 text-xs text-[#ececec] transition hover:border-white/30"
            >
              {word}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ActionsView({ actions, onToggle, onAdd }) {
  const [draft, setDraft] = useState("");
  const doneCount = actions.filter((a) => a.done).length;

  const handleAdd = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onAdd(draft.trim());
    setDraft("");
  };

  return (
    <div className="mx-auto w-full max-w-[800px] rounded-xl border border-white/10 bg-white/[0.02] p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-base font-semibold text-[#ececec]">Action Items</h3>
        <span className="text-xs text-[#9b9b9b]">
          {doneCount} / {actions.length} completed
        </span>
      </div>

      {actions.length === 0 ? (
        <p className="mb-4 text-sm text-[#9b9b9b]">No action items yet.</p>
      ) : (
        <ul className="mb-4 flex flex-col gap-2">
          {actions.map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-3 rounded-lg bg-[#2f2f2f] px-3.5 py-2.5 text-sm"
            >
              <input
                type="checkbox"
                checked={item.done}
                onChange={() => onToggle(idx)}
                className="mt-1 cursor-pointer accent-[#10a37f]"
              />
              <span className={item.done ? "text-[#8e8e8e] line-through" : "text-[#ececec]"}>
                {item.text}
              </span>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a custom action item..."
          className="flex-1 rounded-lg border border-white/10 bg-[#2f2f2f] px-3 py-2 text-sm text-[#ececec] placeholder-[#7a7a7a] outline-none focus:border-white/30"
        />
        <button
          type="submit"
          className="rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-[#ececec] transition hover:bg-[#2f2f2f]"
        >
          Add
        </button>
      </form>
    </div>
  );
}

export function DecisionsView({ decisions, questions, onAskInChat }) {
  return (
    <div className="mx-auto flex w-full max-w-[800px] flex-col gap-5">
      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold text-[#ececec]">Key Decisions</h3>
          <CopyButton text={decisions.join("\n")} />
        </div>
        {decisions.length === 0 ? (
          <p className="text-sm text-[#9b9b9b]">No key decisions extracted.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {decisions.map((d, i) => (
              <div key={i} className="rounded-lg bg-[#2f2f2f] px-3.5 py-2.5 text-sm text-[#ececec]">
                {d}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
        <h3 className="mb-3 text-base font-semibold text-[#ececec]">Open Questions</h3>
        {questions.length === 0 ? (
          <p className="text-sm text-[#9b9b9b]">No open questions extracted.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {questions.map((q, i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-3 rounded-lg bg-[#2f2f2f] px-3.5 py-2.5 text-sm text-[#ececec]"
              >
                <span>{q}</span>
                <button
                  type="button"
                  onClick={() => onAskInChat(q)}
                  className="shrink-0 rounded-lg border border-white/10 px-2.5 py-1 text-xs text-[#9b9b9b] transition hover:bg-[#3a3a3a] hover:text-[#ececec]"
                >
                  Ask in Chat
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function TranscriptView({ transcript, search, setSearch }) {
  const renderHighlighted = () => {
    if (!transcript) return "Process a source to view the transcript.";
    if (!search.trim()) return transcript;

    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const parts = transcript.split(new RegExp(`(${escaped})`, "gi"));
    return parts.map((part, i) =>
      part.toLowerCase() === search.toLowerCase() ? (
        <mark key={i} className="rounded bg-white/25 px-0.5 text-white">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  return (
    <div className="mx-auto w-full max-w-[800px] rounded-xl border border-white/10 bg-white/[0.02] p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-[#ececec]">Transcript</h3>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[#8e8e8e]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search transcript..."
              className="w-48 rounded-lg border border-white/10 bg-[#2f2f2f] py-1.5 pr-2.5 pl-8 text-xs text-[#ececec] placeholder-[#7a7a7a] outline-none focus:border-white/30"
            />
          </div>
          <CopyButton text={transcript} />
        </div>
      </div>
      <div className="max-h-[460px] overflow-y-auto rounded-lg border border-white/10 bg-[#171717] p-4 font-mono text-[13px] leading-relaxed whitespace-pre-wrap text-[#ececec]">
        {renderHighlighted()}
      </div>
    </div>
  );
}

const CREATIVE_PROMPTS = [
  {
    title: "ELI5 Explanation",
    desc: "Plain-language breakdown",
    prompt: "Explain this entire video like I'm 5 years old (ELI5).",
  },
  {
    title: "Witty Roast",
    desc: "Lighthearted critique of the session",
    prompt: "Roast this video or meeting in a witty, lighthearted way based on the transcript.",
  },
  {
    title: "Tweet Thread",
    desc: "3-part social summary",
    prompt: "Turn the key takeaways into a punchy 3-tweet thread.",
  },
  {
    title: "Hinglish Rap",
    desc: "Rhythmic Hinglish recap",
    prompt: "Write a short fun Hinglish rap summarizing this video.",
  },
];

export function CreativeView({ hasData, quizQuestions, onRemix }) {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState(null);

  const current = quizQuestions[index];

  const handleSelect = (optIdx) => {
    if (selected !== null) return;
    setSelected(optIdx);
    if (optIdx === current.answer) setScore((s) => s + 1);
  };

  const handleNext = () => {
    setSelected(null);
    setIndex((i) => i + 1);
  };

  return (
    <div className="mx-auto flex w-full max-w-[800px] flex-col gap-5">
      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
        <h3 className="mb-1 text-base font-semibold text-[#ececec]">Creative Prompts</h3>
        <p className="mb-3.5 text-xs text-[#9b9b9b]">
          Run one-click transformations against the current video in Chat.
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {CREATIVE_PROMPTS.map((item) => (
            <button
              key={item.title}
              type="button"
              disabled={!hasData}
              onClick={() => onRemix(item.prompt)}
              className="flex flex-col gap-1 rounded-xl border border-white/10 p-3.5 text-left transition hover:bg-[#2f2f2f] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <strong className="text-[13px] font-semibold text-[#ececec]">
                {item.title}
              </strong>
              <span className="text-xs text-[#9b9b9b]">{item.desc}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold text-[#ececec]">Knowledge Check</h3>
          <span className="text-xs text-[#9b9b9b]">Score: {score}</span>
        </div>

        {!current ? (
          <p className="text-sm text-[#9b9b9b]">
            Process a source to unlock the knowledge check.
          </p>
        ) : (
          <div>
            <p className="mb-3 text-sm font-medium text-[#ececec]">
              Question {index + 1} of {quizQuestions.length}: {current.q}
            </p>
            <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {current.options.map((opt, idx) => {
                const isSelected = selected === idx;
                const isCorrect = idx === current.answer;
                let style = "border-white/10 bg-[#2f2f2f] hover:border-white/30";
                if (selected !== null) {
                  if (isCorrect) style = "border-[#10a37f] bg-[#10a37f]/15";
                  else if (isSelected) style = "border-red-500 bg-red-500/15";
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={selected !== null}
                    onClick={() => handleSelect(idx)}
                    className={`rounded-lg border p-3 text-left text-xs text-[#ececec] transition ${style}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {selected !== null && (
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#9b9b9b]">
                  {selected === current.answer
                    ? "Correct."
                    : "Incorrect. The correct answer is highlighted."}
                </span>
                {index < quizQuestions.length - 1 && (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-[#ececec] hover:bg-[#2f2f2f]"
                  >
                    Next Question
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyDocState({ message }) {
  return (
    <div className="mx-auto w-full max-w-[800px] rounded-xl border border-white/10 bg-white/[0.02] p-8 text-center text-sm text-[#9b9b9b]">
      {message}
    </div>
  );
}
