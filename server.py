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
IMPORT_ERROR= None

try:
    from utils.audio_processor import process_input
    print("SUCCESS: audio_processor imported")
    from core.transcriber import transcribe_all
    print("SUCCESS: transcriber imported")
    from core.summarize import summarize, generate_title
    print("SUCCESS: summarize imported")
    from core.extractor import (
        extract_action_items,
        extract_key_decisions,
        extract_questions,
    )
    print("SUCCESS: extractor imported")
    from core.rag_engine import build_rag_chain, ask_question
    print("SUCCESS: rag_engine imported")
    PIPELINE_AVAILABLE = True
except Exception as exc:  # pragma: no cover - depends on user's local modules
    IMPORT_ERROR = f"{type(exc).__name__}: {exc}"
    print("PIPELINE IMPORT FAILED:", IMPORT_ERROR)

app = FastAPI(
    title="AI YouTube & Meeting Processor Dashboard",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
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
    


class ChatRequest(BaseModel):
    session_id: str
    question: str = Field(..., min_length=1)




@app.get("/api/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "pipeline_available": PIPELINE_AVAILABLE,
        "import_error": IMPORT_ERROR,
    }


@app.post("/api/process")
def process_source(req: ProcessRequest) -> Dict[str, Any]:
    if not PIPELINE_AVAILABLE:
        raise HTTPException(
            status_code=503,
            detail=f"Pipeline modules unavailable: {IMPORT_ERROR}"
        )
    started = time.time()
    session_id = str(uuid.uuid4())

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
        SESSIONS[session_id] = result

        elapsed = round(time.time() - started, 2)

        return {
            "session_id": session_id,
            "elapsed_seconds": elapsed,
            "demo": False,
            "title": title,
            "transcript": transcript,
            "summary": summary,
            "action_items": action_items,
            "key_decisions": decisions,
            "open_questions": questions,
            "source": req.source,
            "language": req.language,
        }
    except Exception as exc:
        import traceback
        traceback.print_exc()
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
