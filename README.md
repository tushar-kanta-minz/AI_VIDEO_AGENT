# TubeMind AI — Interactive YouTube & Meeting Processor Dashboard

An interactive web dashboard for your Python AI YouTube / Meeting RAG pipeline (`process_input`, `transcribe_all`, `generate_title`, `summarize`, `extract_action_items`, `extract_key_decisions`, `extract_questions`, `build_rag_chain`, and `ask_question`).

## Features
- **Live Pipeline Runner + Stepper**: Enter a YouTube URL or local file path, choose `English` or `Hinglish`, and watch each stage progress.
- **Auto YouTube Thumbnail Preview**: Detects YouTube URLs and displays the video thumbnail & KPIs.
- **Interactive Insights Hub**:
  - **Summary & Vibe Pulse**: Executive summary, clickable topic keyword pills, and vibe bars.
  - **Action Items Checklist**: Check off tasks (earn XP!) or add custom action items.
  - **Key Decisions & Open Questions**: One-click **"Ask AI →"** on any open question to investigate it in the RAG chat.
  - **Searchable Transcript**: Live keyword highlighting.
- **Persistent RAG Chat**: Chat with the processed video/meeting with quick-prompt chips.
- **🎮 Fun Zone**:
  - **AI Remix Studio**: One-click *ELI5 Mode*, *Roast Mode*, *Tweet Thread*, and *Hinglish Rap* prompts.
  - **Content Trivia Quiz**: Auto-generated quiz from the processed session with streak tracking and confetti!
  - **XP & Streak System** + **Markdown Export (`.md`)**.
- **Built-in Demo Mode**: Works immediately even before you connect your `utils/` and `core/` folders.

## Quick Start

1. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

2. (Optional) Copy your `utils/` and `core/` folders and `.env` file into this directory (or copy `server.py`, `static/`, and `requirements.txt` into your existing project root).

3. Start the dashboard server:
   ```bash
   python server.py
   ```

4. Open `http://127.0.0.1:8000` in your browser.
