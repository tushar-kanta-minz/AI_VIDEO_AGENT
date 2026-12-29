"""
FastAPI backend for the AI YouTube & Meeting Processor Dashboard.
Integrates directly with the user's `utils` and `core` modules when available,
and falls back to an interactive Demo Mode if those modules are not present yet.
"""

from __future__ import annotations

import os
import time
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

load_dotenv()

# Try importing the user's existing pipeline modules.
PIPELINE_AVAILABLE = False
IMPORT_ERROR: Optional[str] = None

try:
    from utils.audio_processor import process_input
    from core.transcriber import transcribe_all
    from core.summarize import summarize, generate_title
    from core.extractor import (
        extract_action_items,
        extract_key_decisions,
        extract_questions,
    )
    from core.rag_engine import build_rag_chain, ask_question

    PIPELINE_AVAILABLE = True
except Exception as exc:  # pragma: no cover - depends on user's local modules
    IMPORT_ERROR = str(exc)

app = FastAPI(
    title="AI YouTube & Meeting Processor Dashboard",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://your-frontend.vercel.app",
        "https://ai-video-agent-peach.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory session store mapping session_id -> pipeline result & rag_chain
SESSIONS: Dict[str, Dict[str, Any]] = {}

STATIC_DIR = Path(__file__).parent / "static"
FRONTEND_DIST = Path(__file__).parent / "frontend" / "dist"


class ProcessRequest(BaseModel):
    source: str = Field(..., min_length=1, description="YouTube URL or local file path")
    language: str = Field(default="english", description="english or hinglish")
    demo_mode: bool = Field(default=False, description="Force demo simulation mode")


class ChatRequest(BaseModel):
    session_id: str
    question: str = Field(..., min_length=1)


def _build_demo_result(source: str, language: str) -> Dict[str, Any]:
    """Generate realistic demo output so the dashboard is immediately testable."""
    is_hinglish = language.lower() == "hinglish"
    if is_hinglish:
        title = "AI Agent Architecture & YouTube RAG Pipeline — Deep Dive (Hinglish)"
        summary = (
            "Is session mein humne dekha ki kaise ek YouTube video ya local audio file ko "
            "chunks mein split karke transcribe kiya jata hai, aur phir LLM ki madad se "
            "action items, key decisions, aur open questions extract kiye jate hain. "
            "Last mein vector store + RAG chain build karke real-time Q&A enable kiya gaya."
        )
        transcript = (
            "[00:00] Welcome everyone! Aaj hum apna AI YouTube Processor pipeline review kar rahe hain.\n"
            "[00:42] Step 1 hai audio_processor.py jo YouTube URL ya local file ko clean chunks mein todta hai.\n"
            "[01:35] Step 2 mein transcribe_all() har chunk ko text mein convert karta hai, English aur Hinglish dono support ke saath.\n"
            "[02:20] Rahul ne suggest kiya ki hum Whisper chunk overlap 2 seconds rakhein taaki words cut na hon.\n"
            "[03:10] Priya ne confirm kiya ki RAG engine ke liye FAISS + recursive text splitter best kaam kar raha hai.\n"
            "[04:05] Open question: Kya humein long 2-hour podcasts ke liye streaming transcription add karni chahiye?\n"
            "[04:55] Next sprint mein hum interactive web dashboard aur fun quiz mode bhi ship karenge!"
        )
    else:
        title = "Building an End-to-End AI YouTube & Meeting RAG Assistant"
        summary = (
            "The video walks through a modular AI pipeline that ingests YouTube URLs or local audio/video files, "
            "splits them into manageable chunks, and transcribes them into text. It then generates a concise title "
            "and executive summary, extracts structured action items, key decisions, and open questions, and builds "
            "a Retrieval-Augmented Generation (RAG) chain for interactive Q&A."
        )
        transcript = (
            "[00:00] Welcome everyone! Today we are reviewing our AI YouTube Processor pipeline end-to-end.\n"
            "[00:42] First, process_input() downloads or loads the media source and splits it into audio chunks.\n"
            "[01:35] Next, transcribe_all() converts each chunk into clean text supporting both English and Hinglish.\n"
            "[02:20] Alex suggested keeping a 2-second overlap between audio chunks so sentences are never clipped.\n"
            "[03:10] Maya confirmed that our RAG engine with chunked embeddings answers follow-up questions accurately.\n"
            "[04:05] Open question: Should we add streaming transcription for 2+ hour podcasts and livestreams?\n"
            "[04:55] By next Friday, we will launch the interactive dashboard with chat, exports, and a fun quiz mode!"
        )

    action_items = [
        "Add 2-second overlap in audio chunking inside utils/audio_processor.py (Owner: Alex)",
        "Benchmark Hinglish transcription accuracy on 3 sample YouTube videos (Owner: Priya)",
        "Deploy interactive dashboard and connect RAG chat endpoint (Owner: Team)",
        "Evaluate streaming transcription support for 2+ hour videos",
    ]
    key_decisions = [
        "Use modular pipeline stages: process_input -> transcribe_all -> summarize/extract -> build_rag_chain",
        "Support both English and Hinglish language modes at ingestion time",
        "Expose RAG Q&A via persistent session state for low-latency follow-up questions",
    ]
    open_questions = [
        "Should we add streaming transcription for 2+ hour podcasts?",
        "Which embedding model gives the best recall for mixed Hinglish transcripts?",
        "Do we want automatic speaker diarization in v2?",
    ]

    return {
        "title": title,
        "transcript": transcript,
        "summary": summary,
        "action_items": action_items,
        "key_decisions": key_decisions,
        "open_questions": open_questions,
        "rag_chain": None,
        "demo": True,
        "source": source,
        "language": language,
    }


def _demo_answer(session: Dict[str, Any], question: str) -> str:
    q = question.lower()
    if "action" in q or "todo" in q or "task" in q:
        items = session.get("action_items", [])
        if isinstance(items, list):
            return "Here are the extracted action items:\n" + "\n".join(f"• {x}" for x in items)
        return str(items)
    if "decision" in q:
        decs = session.get("key_decisions", [])
        if isinstance(decs, list):
            return "Key decisions made:\n" + "\n".join(f"• {x}" for x in decs)
        return str(decs)
    if "question" in q or "open" in q:
        qs = session.get("open_questions", [])
        if isinstance(qs, list):
            return "Open questions still to resolve:\n" + "\n".join(f"• {x}" for x in qs)
        return str(qs)
    if "eli5" in q or "like i'm 5" in q or "simple" in q:
        return (
            "🧒 ELI5: Imagine a super-fast robot ear that listens to a YouTube video, "
            "writes down everything said, highlights the important homework (action items) and big choices (decisions), "
            "and then lets you text it any question about the video!"
        )
    if "roast" in q:
        return (
            "🔥 Roast Mode: Another meeting/video that could have been a 3-bullet Slack message — "
            "good thing the AI extracted the actual action items so nobody has to rewatch it at 2x speed!"
        )
    if "tweet" in q or "thread" in q:
        return (
            f"🧵 1/3 Just processed \"{session.get('title', 'this video')}\" with our AI YouTube Processor!\n"
            f"2/3 Key takeaway: {session.get('summary', '')[:180]}...\n"
            "3/3 Built with modular chunking + transcription + RAG chat. Try asking it anything!"
        )
    if "rap" in q or "hinglish" in q:
        return (
            "🎤 Hinglish Rap Summary:\n"
            "YouTube ka link daala, audio ko chunks mein baanta,\n"
            "Transcriber ne likha sab, koi word na chhoota kaanta!\n"
            "Summary aur action items nikle ekdum clean,\n"
            "RAG chain se poochho kuch bhi — best AI machine!"
        )
    return (
        f"Based on \"{session.get('title', 'the processed source')}\": "
        f"{session.get('summary', '')} "
        "(Running in Demo Mode — connect your `core/` and `utils/` modules for live RAG answers.)"
    )


@app.get("/api/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "pipeline_available": PIPELINE_AVAILABLE,
        "import_error": IMPORT_ERROR,
    }


@app.post("/api/process")
def process_source(req: ProcessRequest) -> Dict[str, Any]:
    started = time.time()
    session_id = str(uuid.uuid4())

    use_demo = req.demo_mode or not PIPELINE_AVAILABLE
    if use_demo:
        result = _build_demo_result(req.source, req.language)
    else:
        try:
            chunks = process_input(req.source)
            transcript = transcribe_all(chunks)
            title = generate_title(transcript)
            summary = summarize(transcript)
            action_items = extract_action_items(transcript)
            decisions = extract_key_decisions(transcript)
            questions = extract_questions(transcript)
            rag_chain = build_rag_chain(transcript)

            result = {
                "title": title,
                "transcript": transcript,
                "summary": summary,
                "action_items": action_items,
                "key_decisions": decisions,
                "open_questions": questions,
                "rag_chain": rag_chain,
                "demo": False,
                "source": req.source,
                "language": req.language,
            }
        except Exception as exc:
            raise HTTPException(status_code=500, detail=f"Pipeline failed: {exc}") from exc

    SESSIONS[session_id] = result
    elapsed = round(time.time() - started, 2)

    return {
        "session_id": session_id,
        "elapsed_seconds": elapsed,
        "demo": result["demo"],
        "title": result["title"],
        "transcript": result["transcript"],
        "summary": result["summary"],
        "action_items": result["action_items"],
        "key_decisions": result["key_decisions"],
        "open_questions": result["open_questions"],
        "source": result["source"],
        "language": result["language"],
    }


@app.post("/api/chat")
def chat_with_video(req: ChatRequest) -> Dict[str, Any]:
    session = SESSIONS.get(req.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found. Process a video or file first.")

    if session.get("demo") or session.get("rag_chain") is None:
        answer = _demo_answer(session, req.question)
    else:
        try:
            answer = ask_question(session["rag_chain"], req.question)
        except Exception as exc:
            raise HTTPException(status_code=500, detail=f"RAG query failed: {exc}") from exc

    return {"answer": answer, "demo": bool(session.get("demo"))}


if (FRONTEND_DIST / "assets").exists():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIST / "assets")), name="assets")
elif STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


@app.get("/")
def serve_index() -> FileResponse:
    dist_index = FRONTEND_DIST / "index.html"
    if dist_index.exists():
        return FileResponse(str(dist_index))
    index_path = STATIC_DIR / "index.html"
    if not index_path.exists():
        raise HTTPException(status_code=404, detail="Dashboard UI not found.")
    return FileResponse(str(index_path))


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", "8000"))

    uvicorn.run(
        "server:app",
        host="0.0.0.0",
        port=port,
        reload=False
    )
