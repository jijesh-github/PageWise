# PageWise

AI assistant side panel for Chrome — ask questions about the current webpage.

## Load in Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select this folder (`PageWise`)
5. Click the extension icon or pin it, then open the **side panel** from the toolbar

Requires Chrome 114+ for the Side Panel API.

## Structure

| File | Purpose |
|------|---------|
| `manifest.json` | Extension manifest (MV3) |
| `background.js` | Opens side panel on action click |
| `sidepanel.html` | Main UI shell |
| `styles.css` | Dark theme, glassmorphism, animations |
| `sidepanel.js` | Chat flow, navigation, tab context |

## UI

- Inter typography, generous whitespace, conversation-first layout (~80% viewport)
- Minimal top bar; ChatGPT-style composer; premium empty state with orb animation
- Markdown rendering (headings, lists, tables, code blocks with copy)
- Settings slide-over (no bottom nav or dashboard cards)

Demo responses are simulated in `sidepanel.js` until you wire a real AI backend.
