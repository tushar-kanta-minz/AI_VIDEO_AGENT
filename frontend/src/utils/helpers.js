export function extractYouTubeId(url = "") {
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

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

export function extractTopKeywords(text = "", limit = 8) {
  const stop = new Set([
    "the", "and", "for", "that", "with", "this", "from", "are", "was", "have",
    "will", "into", "your", "about", "what", "when", "where", "which", "hain",
    "mein", "aur", "kiya", "karne", "hum", "aaj", "step", "they", "been",
  ]);
  const freq = {};
  (text.toLowerCase().match(/[a-z]{4,}/g) || []).forEach((w) => {
    if (!stop.has(w)) freq[w] = (freq[w] || 0) + 1;
  });
  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([word]) => word);
}

export function localDemoFallback(source, language) {
  const isHinglish = language === "hinglish";
  return {
    session_id: "local-demo",
    elapsed_seconds: 0.4,
    demo: true,
    source,
    language,
    title: isHinglish
      ? "AI YouTube Processor — RAG Pipeline (Hinglish)"
      : "AI YouTube & Meeting RAG Processor",
    summary: isHinglish
      ? "Is session mein audio chunking, transcription, action-item extraction aur RAG chat ka full workflow cover kiya gaya hai."
      : "This session covers modular audio chunking, transcription, structured extraction of action items, key decisions, and open questions, plus interactive RAG Q&A.",
    transcript:
      "[00:00] Welcome to the AI YouTube Processor walkthrough.\n" +
      "[00:45] Step 1: process_input() splits the YouTube video or local file into audio chunks.\n" +
      "[01:30] Step 2: transcribe_all() converts audio to text in English or Hinglish.\n" +
      "[02:15] Decision: Keep 2-second chunk overlap for cleaner sentence boundaries.\n" +
      "[03:00] Action item: Connect the RAG chain to the interactive dashboard.",
    action_items: [
      "Keep 2-second chunk overlap in audio_processor.py",
      "Test Hinglish transcription on 3 sample videos",
      "Connect RAG chain endpoint to the chat interface",
    ],
    key_decisions: [
      "Use modular pipeline stages from audio ingestion to RAG",
      "Support both English and Hinglish modes",
    ],
    open_questions: [
      "Should we add streaming transcription for 2+ hour podcasts?",
      "Which embedding model performs best for Hinglish?",
    ],
  };
}

export function buildQuizQuestions(data) {
  const actions = normalizeList(data.action_items);
  const decisions = normalizeList(data.key_decisions);
  const questions = normalizeList(data.open_questions);

  return [
    {
      q: "What is the primary topic of this processed session?",
      options: [
        data.title || "AI YouTube & Meeting RAG Pipeline",
        "Cooking a 5-course pasta dinner",
        "Configuring a Linux kernel driver",
        "Designing a 3D game engine",
      ],
      answer: 0,
    },
    {
      q: "Which of the following was extracted as an Action Item?",
      options: [
        "Order 100 mechanical keyboards",
        actions[0] || "Connect RAG chain to dashboard",
        "Cancel all future standups",
        "Rewrite everything in Assembly",
      ],
      answer: 1,
    },
    {
      q: "Which Key Decision was recorded?",
      options: [
        "Delete the transcript immediately",
        "Disable Q&A features",
        decisions[0] || "Use modular pipeline stages from audio to RAG",
        "Switch to fax machines",
      ],
      answer: 2,
    },
    {
      q: "Which Open Question remains unresolved?",
      options: [
        questions[0] || "Should we add streaming transcription for 2+ hour podcasts?",
        "What color is the sky?",
        "How many continents exist?",
        "What is 2 + 2?",
      ],
      answer: 0,
    },
  ];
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
    ...actions.map((a) => `- [ ] ${a.text}`),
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
  a.download = "youtube-ai-report.md";
  a.click();
  URL.revokeObjectURL(url);
}
