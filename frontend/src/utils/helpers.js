export function normalizeList(val) {
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  if (typeof val === "string") {
    return val
      .split(/\r?\n/)
      .map((line) => line.replace(/^[-*•\d.)\s]+/, "").trim())
      .filter(Boolean);
  }
  return [];
}

export function localFallbackProcess(source, language) {
  const isHinglish = language === "hinglish";
  return {
    session_id: "local-session",
    source,
    language,
    title: isHinglish
      ? "AI Video & Meeting Analysis (Hinglish)"
      : "AI Video & Meeting Analysis",
    summary: isHinglish
      ? "Is session mein audio chunking, transcription, summary generation, action items, key decisions aur open questions extract kiye gaye hain, aur RAG Q&A ready hai."
      : "This session covers audio chunking, transcription, title and summary generation, extraction of action items, key decisions, and open questions, and RAG-based Q&A.",
    transcript:
      "[00:00] Welcome everyone. Let's review the video and meeting notes.\n" +
      "[00:45] Audio input is split into clean chunks and transcribed.\n" +
      "[01:30] Summary, action items, decisions, and open questions are extracted.\n" +
      "[02:15] The RAG chain is ready for follow-up questions.",
    action_items: [
      "Review extracted summary and share notes with the team",
      "Confirm owners and deadlines for open tasks",
      "Follow up on unresolved questions in the next sync",
    ],
    key_decisions: [
      "Standardize ingestion for both YouTube URLs and local recordings",
      "Support English and Hinglish language output",
    ],
    open_questions: [
      "Which embedding configuration gives the best retrieval accuracy for Hinglish?",
      "Should long recordings be processed with streaming chunks?",
    ],
  };
}

export function localFallbackAnswer(data, question) {
  const q = question.toLowerCase();
  const actions = normalizeList(data.action_items);
  const decisions = normalizeList(data.key_decisions);
  const questions = normalizeList(data.open_questions);

  if (q.includes("action") || q.includes("task") || q.includes("todo")) {
    return actions.length
      ? actions.map((item) => `• ${item}`).join("\n")
      : "No action items were extracted.";
  }
  if (q.includes("decision")) {
    return decisions.length
      ? decisions.map((item) => `• ${item}`).join("\n")
      : "No key decisions were extracted.";
  }
  if (q.includes("question") || q.includes("open")) {
    return questions.length
      ? questions.map((item) => `• ${item}`).join("\n")
      : "No open questions were extracted.";
  }
  if (q.includes("transcript")) {
    return data.transcript || "No transcript available.";
  }
  return data.summary || "No summary available.";
}

export function exportAsMarkdown(data, actions, decisions, questions) {
  const md = [
    `# ${data.title}`,
    `**Source:** ${data.source}`,
    `**Language:** ${data.language}`,
    "",
    "## Summary",
    data.summary,
    "",
    "## Action Items",
    ...actions.map((a) => `- ${a}`),
    "",
    "## Key Decisions",
    ...decisions.map((d) => `- ${d}`),
    "",
    "## Open Questions",
    ...questions.map((q) => `- ${q}`),
    "",
    "## Transcript",
    "```",
    data.transcript,
    "```",
  ].join("\n");

  const blob = new Blob([md], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "analysis-report.md";
  a.click();
  URL.revokeObjectURL(url);
}
