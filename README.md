<p align="center">
  <img src="./assets/claritylearn-banner.png" alt="ClarityLearn — Explainer & Diagram Studio" width="100%" />
</p>

<h1 align="center">ClarityLearn</h1>

<p align="center">
  <strong>Turn any dense article, technical doc, or chapter into a super-simple visual explainer, executive brief, and interactive learning diagram — right on Windows.</strong>
</p>

<p align="center">
  <a href="https://github.com/mhsenam/clarity-learn/releases/latest">
    <img src="https://img.shields.io/github/v/release/mhsenam/clarity-learn?style=for-the-badge&color=FFF200&labelColor=0E0E0D" alt="Latest Release" />
  </a>
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-4ECDC4?style=for-the-badge&labelColor=0E0E0D" alt="MIT License" />
  </a>
  <img src="https://img.shields.io/badge/Platform-Windows%2011%2F10-F4F1E8?style=for-the-badge&labelColor=0E0E0D" alt="Windows" />
  <img src="https://img.shields.io/badge/Storage-Local%20SQLite-4ECDC4?style=for-the-badge&labelColor=0E0E0D" alt="SQLite" />
</p>

---

## Download for Windows

Grab the standalone portable executable directly from the [**Latest GitHub Release**](https://github.com/mhsenam/clarity-learn/releases/latest) (`ClarityLearn.exe`) — no installer required.

---

## Key Features

- **Super-Simple Explainer (Vox Editorial Style)**
  - Paste any long text or drag & drop `.txt` / `.md` files.
  - Choose between **Super Simple (ELI5)**, **Clear & Everyday**, or **First Principles** modes.
  - Breaks complex topics into numbered **Vox Card Stack** sections, *"Think Of It Like →"* everyday analogies, step-by-step flows, real-world examples, an executive brief, a plain-English glossary, and a quick-check mini-quiz.
- **Interactive Learning Diagram System**
  - Automatically generates **Flowcharts**, **Mind Maps**, **Sequence Diagrams**, and **Timelines** rendered with Mermaid.js.
  - Interactive drafting table with **scroll-to-zoom**, **drag-to-pan**, **SVG & PNG export**, Mermaid source inspector, numbered concept keys, and one-click generation of additional diagram views.
- **Multi-Part Learning Threads**
  - Add follow-up texts (`PT.01`, `PT.02`, `PT.03`...) directly inside the current lesson via the **`+ ADD TEXT HERE`** button or persistent bottom dock — keeping related chapters, diagrams, and Q&A in one thread.
- **Ask Desk (Persisted Q&A Tutor)**
  - Ask follow-up questions about any lesson with full Markdown rendering (**bold**, lists, inline code, fenced code blocks, blockquotes).
- **Multi-Engine Model Picker**
  - Uses your locally connected AI CLIs with zero API key storage inside the app:
    - **Claude Gateway** (`Claude Sonnet 5.6` default, `Opus`, `Sonnet 5.5`, `Haiku`)
    - **Gemini Helium** via Antigravity CLI (`agy` — `Low`, `Medium`, `High`, `XHigh`)
    - **Codex Gateway** (`Low`, `Medium`, `High` reasoning effort)
- **Local SQLite Database**
  - All lessons, multi-part additions, diagrams, Q&A chats, bookmarks, and settings are saved locally in `clarity-learn.db` with instant search, Markdown export (`.md`), and one-click `.db` backups.
- **2027 Editorial UI + System Dark / Light Theme**
  - Automatically follows Windows Dark/Light mode with a 3-way **System / Paper Light / Studio Dark** switcher and custom Windows titlebar overlay.

---

## Tech Stack

- **Desktop**: Electron 35 + TypeScript
- **Frontend**: React 19 + Vite + Tailwind CSS + Mermaid.js + Lucide Icons
- **Database**: Local SQLite via `sql.js` (WASM)
- **Packaging**: `electron-builder` (Windows portable `.exe`)

---

## Local Development

```bash
git clone https://github.com/mhsenam/clarity-learn.git
cd clarity-learn
npm install
npm run dev
```

### Build Windows Portable `.exe`

```bash
npm run build
npm run dist:win
```

The standalone executable will be generated in `release/ClarityLearn.exe`.

---

## Contributing

Contributions are welcome! Check out [CONTRIBUTING.md](./CONTRIBUTING.md) to get started, open an issue, or submit a pull request.

## License

Released under the [MIT License](./LICENSE).
