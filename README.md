# TextKit AI

A simple BYOK (Bring Your Own Key) AI text toolkit.
Paste text, choose an action, and get a clean result in your browser.

## 🔗 Live Demo
👉 [Open TextKit AI](https://devany254.github.io/textkit-ai/)

## Features (v0.2)
- Summarize text
- Rewrite clearly
- Extract action items
- Change tone (6 tones: Professional, Friendly, Concise, Persuasive, Academic, Executive)
- Convert to key bullet points
- Generate clarifying questions
- Optional custom instruction
- Live word/char counters
- Loading spinner + Cancel request support
- Specific error messages (invalid key, insufficient balance, rate limit, server errors, network/CORS)
- Session history (restore previous runs)
- Copy and clear controls
- Memory-only key by default; optional `sessionStorage` for current tab only

## Architecture
- `prompts.js` — prompt construction and tone definitions
- `api.js` — DeepSeek API communication and error mapping
- `app.js` — UI state, interactions, history, clipboard
- `index.html` + `style.css` — responsive interface

## Security
By default, your API key is kept only in memory and disappears when you close/reload the page.
Optional session persistence uses `sessionStorage` (not `localStorage`) and clears when the tab closes.
No backend stores your text or key. Requests go directly from your browser to DeepSeek.

## License
MIT
