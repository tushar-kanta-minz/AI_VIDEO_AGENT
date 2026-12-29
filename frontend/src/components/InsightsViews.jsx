function EmptyState({ message }) {
  return (
    <div className="mx-auto w-full max-w-[740px] rounded-xl border border-white/10 bg-white/[0.02] p-8 text-center text-sm text-[#9b9b9b]">
      {message}
    </div>
  );
}

export function SummaryView({
  data,
  actionsCount,
  decisionsCount,
  questionsCount,
}) {
  if (!data) {
    return (
      <EmptyState message="Analyze a YouTube URL or local file to view the summary." />
    );
  }

  const words = data.transcript?.trim()
    ? data.transcript.trim().split(/\s+/).length
    : 0;

  return (
    <div className="mx-auto flex w-full max-w-[740px] flex-col gap-5">
      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
        <h2 className="mb-3 text-base font-semibold text-[#ececec] sm:text-lg">
          {data.title}
        </h2>
        <div className="grid grid-cols-2 gap-3 text-xs text-[#9b9b9b] sm:grid-cols-4">
          <div className="rounded-lg bg-[#2f2f2f] px-3 py-2.5">
            <div className="text-base font-semibold text-[#ececec]">{words}</div>
            <div>Words</div>
          </div>
          <div className="rounded-lg bg-[#2f2f2f] px-3 py-2.5">
            <div className="text-base font-semibold text-[#ececec]">
              {actionsCount}
            </div>
            <div>Action Items</div>
          </div>
          <div className="rounded-lg bg-[#2f2f2f] px-3 py-2.5">
            <div className="text-base font-semibold text-[#ececec]">
              {decisionsCount}
            </div>
            <div>Decisions</div>
          </div>
          <div className="rounded-lg bg-[#2f2f2f] px-3 py-2.5">
            <div className="text-base font-semibold text-[#ececec]">
              {questionsCount}
            </div>
            <div>Questions</div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
        <h3 className="mb-2.5 text-sm font-semibold text-[#ececec]">Summary</h3>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#d4d4d4]">
          {data.summary}
        </p>
      </div>
    </div>
  );
}

export function ActionsView({ actions }) {
  if (!actions.length) {
    return <EmptyState message="No action items available yet." />;
  }

  return (
    <div className="mx-auto w-full max-w-[740px] rounded-xl border border-white/10 bg-white/[0.02] p-5">
      <h3 className="mb-3.5 text-sm font-semibold text-[#ececec]">Action Items</h3>
      <ul className="flex flex-col gap-2">
        {actions.map((item, idx) => (
          <li
            key={idx}
            className="rounded-lg bg-[#2f2f2f] px-3.5 py-2.5 text-sm text-[#ececec]"
          >
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DecisionsView({ decisions, questions }) {
  if (!decisions.length && !questions.length) {
    return <EmptyState message="No decisions or questions available yet." />;
  }

  return (
    <div className="mx-auto flex w-full max-w-[740px] flex-col gap-5">
      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
        <h3 className="mb-3 text-sm font-semibold text-[#ececec]">
          Key Decisions
        </h3>
        {decisions.length === 0 ? (
          <p className="text-sm text-[#9b9b9b]">None extracted.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {decisions.map((d, i) => (
              <li
                key={i}
                className="rounded-lg bg-[#2f2f2f] px-3.5 py-2.5 text-sm text-[#ececec]"
              >
                {d}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
        <h3 className="mb-3 text-sm font-semibold text-[#ececec]">
          Open Questions
        </h3>
        {questions.length === 0 ? (
          <p className="text-sm text-[#9b9b9b]">None extracted.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {questions.map((q, i) => (
              <li
                key={i}
                className="rounded-lg bg-[#2f2f2f] px-3.5 py-2.5 text-sm text-[#ececec]"
              >
                {q}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function TranscriptView({ transcript }) {
  if (!transcript) {
    return <EmptyState message="Analyze a source to view the transcript." />;
  }

  return (
    <div className="mx-auto w-full max-w-[740px] rounded-xl border border-white/10 bg-white/[0.02] p-5">
      <h3 className="mb-3 text-sm font-semibold text-[#ececec]">Transcript</h3>
      <div className="max-h-[65dvh] overflow-y-auto rounded-lg border border-white/10 bg-[#171717] p-4 font-mono text-[13px] leading-relaxed whitespace-pre-wrap text-[#d4d4d4]">
        {transcript}
      </div>
    </div>
  );
}
