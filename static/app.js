(() => {
  const state = {
    sessionId: null,
    data: null,
    quizScore: 0,
    quizIndex: 0,
    quizQuestions: [],
    backendOnline: false,
    pipelineAvailable: false,
  };

  const $ = (id) => document.getElementById(id);
  const backendBadge = $("backendBadge");
  const backendBadgeText = $("backendBadgeText");
  const exportMdBtn = $("exportMdBtn");
  const newSessionBtn = $("newSessionBtn");

  const processForm = $("processForm");
  const sourceInput = $("sourceInput");
  const sampleBtn = $("sampleBtn");
  const languageSelect = $("languageSelect");
  const demoToggle = $("demoToggle");
  const runBtn = $("runBtn");
  const runSpinner = $("runSpinner");
  const runBtnText = $("runBtnText");
  const quickDemoBtn = $("quickDemoBtn");

  const headerTitle = $("headerTitle");
  const headerMeta = $("headerMeta");
  const ytPreview = $("ytPreview");
  const ytThumb = $("ytThumb");
  const resultTitle = $("resultTitle");

  const kpiWords = $("kpiWords");
  const kpiActions = $("kpiActions");
  const kpiDecisions = $("kpiDecisions");
  const kpiQuestions = $("kpiQuestions");
  const badgeActions = $("badgeActions");

  const summaryText = $("summaryText");
  const actionList = $("actionList");
  const actionProgress = $("actionProgress");
  const newActionInput = $("newActionInput");
  const addActionBtn = $("addActionBtn");
  const decisionsList = $("decisionsList");
  const questionsList = $("questionsList");
  const transcriptBox = $("transcriptBox");
  const transcriptSearch = $("transcriptSearch");
  const keywordCloud = $("keywordCloud");

  const chatMessages = $("chatMessages");
  const chatEmpty = $("chatEmpty");
  const chatForm = $("chatForm");
  const chatInput = $("chatInput");
  const chatSendBtn = $("chatSendBtn");
  const clearChatBtn = $("clearChatBtn");

  const quizScoreEl = $("quizScore");
  const quizQuestionEl = $("quizQuestion");
  const quizOptionsEl = $("quizOptions");
  const quizFeedbackEl = $("quizFeedback");
  const nextQuizBtn = $("nextQuizBtn");

  function extractYouTubeId(url) {
    const match = url.match(
      /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
    );
    return match ? match[1] : null;
  }

  function normalizeList(val) {
    if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
    if (typeof val === "string") {
      return val
        .split(/\r?\n/)
        .map((line) => line.replace(/^[-*•\d.)\s]+/, "").trim())
        .filter(Boolean);
    }
    return [];
  }

  function escapeHtml(str) {
    return str
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  }

  function switchView(name) {
    document.querySelectorAll(".nav-item").forEach((n) => {
      n.classList.toggle("active", n.dataset.view === name);
    });
    document.querySelectorAll(".view").forEach((v) => {
      v.classList.toggle("active", v.id === `view-${name}`);
    });
  }

  async function checkBackend() {
    try {
      const res = await fetch("/api/health");
      if (!res.ok) throw new Error("Unhealthy");
      const data = await res.json();
      state.backendOnline = true;
      state.pipelineAvailable = Boolean(data.pipeline_available);

      if (state.pipelineAvailable) {
        backendBadge.className = "status-row live";
        backendBadgeText.textContent = "Live Python Pipeline";
      } else {
        backendBadge.className = "status-row demo";
        backendBadgeText.textContent = "Demo Mode (FastAPI)";
        demoToggle.checked = true;
      }
    } catch {
      state.backendOnline = false;
      backendBadge.className = "status-row demo";
      backendBadgeText.textContent = "Offline Demo Mode";
      demoToggle.checked = true;
    }
  }

  function setStepper(activeStep) {
    document.querySelectorAll("#pipelineStepper .p-step").forEach((el) => {
      const stepNum = Number(el.dataset.step);
      el.classList.remove("active", "done");
      if (stepNum < activeStep) el.classList.add("done");
      else if (stepNum === activeStep) el.classList.add("active");
    });
  }

  async function animatePipelineSteps() {
    for (let s = 1; s <= 4; s++) {
      setStepper(s);
      await new Promise((r) => setTimeout(r, 200));
    }
  }

  function localDemoFallback(source, language) {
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
        ? "Is session mein audio chunking, transcription, action-item extraction aur RAG chat ka workflow cover kiya gaya hai."
        : "This session covers modular audio chunking, transcription, structured extraction of action items, key decisions, and open questions, plus interactive RAG Q&A.",
      transcript:
        "[00:00] Welcome to the AI YouTube Processor walkthrough.\n" +
        "[00:45] Step 1: process_input() splits the YouTube video or local file into audio chunks.\n" +
        "[01:30] Step 2: transcribe_all() converts audio to text in English or Hinglish.\n" +
        "[02:15] Decision: Keep 2-second chunk overlap for cleaner sentence boundaries.\n" +
        "[03:00] Action item: Connect the RAG chain to the dashboard.",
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

  async function runPipeline(source, language, forceDemo) {
    runBtn.disabled = true;
    runSpinner.hidden = false;
    runBtnText.textContent = "Processing...";
    const animPromise = animatePipelineSteps();

    try {
      let payload;
      if (state.backendOnline) {
        const res = await fetch("/api/process", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ source, language, demo_mode: forceDemo }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.detail || "Pipeline request failed");
        }
        payload = await res.json();
      } else {
        payload = localDemoFallback(source, language);
      }

      await animPromise;
      setStepper(6);
      renderResults(payload);
    } catch (err) {
      setStepper(0);
      appendChat("ai", `Error: ${err.message}`);
    } finally {
      runBtn.disabled = false;
      runSpinner.hidden = true;
      runBtnText.textContent = "Process Source";
    }
  }

  function renderResults(data) {
    state.sessionId = data.session_id;
    state.data = data;

    exportMdBtn.disabled = false;
    chatInput.disabled = false;
    chatSendBtn.disabled = false;

    headerTitle.textContent = data.title || "Processed Session";
    headerMeta.textContent = `${data.language === "hinglish" ? "Hinglish" : "English"} · ${
      data.demo ? "Demo" : "Live RAG"
    } · ${data.elapsed_seconds ?? 0}s`;

    const ytId = extractYouTubeId(data.source || "");
    if (ytId) {
      ytThumb.src = `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
      ytPreview.hidden = false;
    } else {
      ytPreview.hidden = true;
    }

    resultTitle.textContent = data.title || "Processed Session";

    const transcript = data.transcript || "";
    const actions = normalizeList(data.action_items);
    const decisions = normalizeList(data.key_decisions);
    const questions = normalizeList(data.open_questions);

    state.data._actions = actions;
    state.data._decisions = decisions;
    state.data._questions = questions;

    const words = transcript.trim() ? transcript.trim().split(/\s+/).length : 0;
    kpiWords.textContent = words;
    kpiActions.textContent = actions.length;
    kpiDecisions.textContent = decisions.length;
    kpiQuestions.textContent = questions.length;
    badgeActions.textContent = actions.length;

    summaryText.textContent = data.summary || "No summary generated.";
    renderActionList(actions);
    renderDecisions(decisions);
    renderQuestions(questions);
    renderTranscript(transcript, "");
    renderKeywordCloud(transcript);
    buildQuiz(data);

    chatEmpty.hidden = true;
    appendChat(
      "ai",
      `Processed "${data.title}". You can now ask questions about the transcript, inspect extracted insights in the sidebar, or run creative prompts.`
    );
  }

  function renderActionList(items) {
    actionList.innerHTML = "";
    items.forEach((item, idx) => {
      const li = document.createElement("li");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.id = `act-${idx}`;
      cb.addEventListener("change", () => {
        li.classList.toggle("checked", cb.checked);
        updateActionProgress();
      });
      const span = document.createElement("span");
      span.textContent = item;
      li.append(cb, span);
      actionList.appendChild(li);
    });
    updateActionProgress();
  }

  function updateActionProgress() {
    const total = actionList.querySelectorAll("li").length;
    const done = actionList.querySelectorAll("li.checked").length;
    actionProgress.textContent = `${done} / ${total} completed`;
  }

  function renderDecisions(items) {
    decisionsList.innerHTML = "";
    if (!items.length) {
      decisionsList.innerHTML = `<p class="muted-text">No key decisions extracted.</p>`;
      return;
    }
    items.forEach((text) => {
      const div = document.createElement("div");
      div.className = "clean-item";
      div.textContent = text;
      decisionsList.appendChild(div);
    });
  }

  function renderQuestions(items) {
    questionsList.innerHTML = "";
    if (!items.length) {
      questionsList.innerHTML = `<p class="muted-text">No open questions extracted.</p>`;
      return;
    }
    items.forEach((q) => {
      const div = document.createElement("div");
      div.className = "clean-item";
      const span = document.createElement("span");
      span.textContent = q;
      const btn = document.createElement("button");
      btn.className = "btn-ghost-sm";
      btn.textContent = "Ask in Chat";
      btn.addEventListener("click", () => {
        switchView("chat");
        sendChatQuestion(q);
      });
      div.append(span, btn);
      questionsList.appendChild(div);
    });
  }

  function renderTranscript(text, query) {
    if (!query.trim()) {
      transcriptBox.textContent = text;
      return;
    }
    const safeText = escapeHtml(text);
    const safeQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(${safeQuery})`, "gi");
    transcriptBox.innerHTML = safeText.replace(regex, "<mark>$1</mark>");
  }

  function renderKeywordCloud(text) {
    const stop = new Set([
      "the", "and", "for", "that", "with", "this", "from", "are", "was", "have",
      "will", "into", "your", "about", "what", "when", "where", "which", "hain",
      "mein", "aur", "kiya", "karne", "hum", "aaj", "step",
    ]);
    const freq = {};
    (text.toLowerCase().match(/[a-z]{4,}/g) || []).forEach((w) => {
      if (!stop.has(w)) freq[w] = (freq[w] || 0) + 1;
    });
    const top = Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    keywordCloud.innerHTML = "";
    top.forEach(([word]) => {
      const pill = document.createElement("button");
      pill.className = "topic-pill";
      pill.type = "button";
      pill.textContent = word;
      pill.addEventListener("click", () => {
        switchView("transcript");
        transcriptSearch.value = word;
        renderTranscript(state.data.transcript || "", word);
      });
      keywordCloud.appendChild(pill);
    });
  }

  function appendChat(role, text) {
    chatEmpty.hidden = true;
    const row = document.createElement("div");
    row.className = `msg-row ${role === "user" ? "user" : "assistant"}`;

    if (role !== "user") {
      const avatar = document.createElement("div");
      avatar.className = "msg-avatar";
      avatar.textContent = "AI";
      row.appendChild(avatar);
    }

    const content = document.createElement("div");
    content.className = "msg-content";
    content.textContent = text;
    row.appendChild(content);

    chatMessages.appendChild(row);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  async function sendChatQuestion(question) {
    if (!state.data || !question.trim()) return;
    appendChat("user", question);
    chatInput.value = "";
    chatSendBtn.disabled = true;

    const thinkingRow = document.createElement("div");
    thinkingRow.className = "msg-row assistant";
    thinkingRow.innerHTML = `<div class="msg-avatar">AI</div><div class="msg-content">Thinking...</div>`;
    chatMessages.appendChild(thinkingRow);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    try {
      let answer;
      if (state.backendOnline && state.sessionId !== "local-demo") {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_id: state.sessionId, question }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Chat error");
        answer = data.answer;
      } else {
        await new Promise((r) => setTimeout(r, 200));
        answer = `Based on "${state.data.title}": ${state.data.summary}`;
      }
      thinkingRow.remove();
      appendChat("ai", answer);
    } catch (err) {
      thinkingRow.remove();
      appendChat("ai", `Error: ${err.message}`);
    } finally {
      chatSendBtn.disabled = false;
      chatInput.focus();
    }
  }

  function buildQuiz(data) {
    const actions = normalizeList(data.action_items);
    const decisions = normalizeList(data.key_decisions);
    const questions = normalizeList(data.open_questions);

    state.quizScore = 0;
    state.quizIndex = 0;
    quizScoreEl.textContent = "Score: 0";

    state.quizQuestions = [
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
    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    const item = state.quizQuestions[state.quizIndex];
    if (!item) return;
    quizQuestionEl.textContent = `Question ${state.quizIndex + 1} of ${state.quizQuestions.length}: ${item.q}`;
    quizOptionsEl.innerHTML = "";
    quizFeedbackEl.textContent = "";
    nextQuizBtn.hidden = true;

    item.options.forEach((opt, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-opt";
      btn.textContent = opt;
      btn.addEventListener("click", () => {
        const allBtns = quizOptionsEl.querySelectorAll(".quiz-opt");
        allBtns.forEach((b) => (b.disabled = true));
        if (idx === item.answer) {
          btn.classList.add("correct");
          quizFeedbackEl.textContent = "Correct.";
          state.quizScore += 1;
          quizScoreEl.textContent = `Score: ${state.quizScore}`;
        } else {
          btn.classList.add("wrong");
          allBtns[item.answer].classList.add("correct");
          quizFeedbackEl.textContent = "Incorrect. The correct answer is highlighted.";
        }
        nextQuizBtn.hidden = state.quizIndex >= state.quizQuestions.length - 1;
      });
      quizOptionsEl.appendChild(btn);
    });
  }

  // Events
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  sampleBtn.addEventListener("click", () => {
    sourceInput.value = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
  });

  processForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const src = sourceInput.value.trim();
    if (!src) return;
    runPipeline(src, languageSelect.value, demoToggle.checked);
  });

  quickDemoBtn.addEventListener("click", () => {
    const sample = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
    sourceInput.value = sample;
    demoToggle.checked = true;
    runPipeline(sample, languageSelect.value, true);
  });

  newSessionBtn.addEventListener("click", () => {
    sourceInput.value = "";
    chatMessages.querySelectorAll(".msg-row").forEach((m) => m.remove());
    chatEmpty.hidden = false;
    switchView("chat");
    sourceInput.focus();
  });

  addActionBtn.addEventListener("click", () => {
    const val = newActionInput.value.trim();
    if (!val || !state.data) return;
    state.data._actions.push(val);
    newActionInput.value = "";
    renderActionList(state.data._actions);
    kpiActions.textContent = state.data._actions.length;
    badgeActions.textContent = state.data._actions.length;
  });

  transcriptSearch.addEventListener("input", () => {
    if (!state.data) return;
    renderTranscript(state.data.transcript || "", transcriptSearch.value);
  });

  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    sendChatQuestion(chatInput.value);
  });

  document.querySelectorAll(".prompt-chip, .remix-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!state.data) return;
      switchView("chat");
      sendChatQuestion(btn.dataset.prompt);
    });
  });

  clearChatBtn.addEventListener("click", () => {
    chatMessages.querySelectorAll(".msg-row").forEach((m) => m.remove());
    if (!state.data) chatEmpty.hidden = false;
  });

  nextQuizBtn.addEventListener("click", () => {
    state.quizIndex += 1;
    renderQuizQuestion();
  });

  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!state.data) return;
      const type = btn.dataset.copy;
      const text =
        type === "summary"
          ? state.data.summary
          : type === "decisions"
          ? state.data._decisions.join("\n")
          : state.data.transcript;
      await navigator.clipboard.writeText(text || "");
      const orig = btn.textContent;
      btn.textContent = "Copied";
      setTimeout(() => (btn.textContent = orig), 1200);
    });
  });

  exportMdBtn.addEventListener("click", () => {
    if (!state.data) return;
    const md = [
      `# ${state.data.title}`,
      `**Source:** ${state.data.source}`,
      `**Language:** ${state.data.language}`,
      "",
      "## Summary",
      state.data.summary,
      "",
      "## Action Items",
      ...state.data._actions.map((a) => `- [ ] ${a}`),
      "",
      "## Key Decisions",
      ...state.data._decisions.map((d) => `- ${d}`),
      "",
      "## Open Questions",
      ...state.data._questions.map((q) => `- ${q}`),
      "",
      "## Transcript",
      "```",
      state.data.transcript,
      "```",
    ].join("\n");

    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "youtube-ai-report.md";
    a.click();
    URL.revokeObjectURL(url);
  });

  checkBackend();
})();
