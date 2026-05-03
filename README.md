# GitHub Maturity Tracker

A web application for measuring and tracking GitHub customer adoption maturity across a five-stage model. Built for GitHub Expert Services to score, manage, and visualize customer progress through capability domains.

## Maturity Model

The tracker uses a five-stage maturity pipeline:

| Stage | Timeframe | Description |
|-------|-----------|-------------|
| 🚀 **Onboard** | 0–30 Days | Initial platform setup and learning |
| 📈 **Adopt** | 30–60 Days | Core feature adoption and configuration |
| ⚙️ **Optimize** | 60–120 Days | Workflow refinement and best practices |
| 🔒 **Sustain** | 120–240 Days | Governance, compliance, and scaling |
| ⭐ **Elevate** | 240+ Days | Advanced capabilities and maturity |

Each capability area matures independently across these domains: Enterprise & Platform, Developer Platform, Identity & Access Control, Migrations, Code Security & Compliance, CI/CD & DevOps, and Copilot.

## Features

- **Upload OKRs** — Load OKR data from a JSON file via drag-and-drop or file picker
- **Dashboard** — Radar charts, bar charts, and maturity pipeline overview with per-category breakdowns
- **Scoring** — Score key results with quick buttons (0 / 0.5 / 1 / N/A), manual input, category filtering, and text search
- **Manage OKRs** — Full CRUD for key results: create, edit, delete, move between phases, and drag-and-drop reordering within categories
- **Search** — Global cross-phase search with phase, category, and score filters with match highlighting
- **Maturity Visualization** — Circular gauges, trend charts, per-phase radar charts, and heatmaps
- **Export** — Download scored data as JSON or Markdown; copy to clipboard. Markdown export includes progress bars, status emojis, and category summaries
- **Persistence** — All changes are saved to `localStorage` and survive page refreshes and browser restarts
- **Documentation Links** — Attach reference URLs to any key result for quick access to docs

## Prerequisites

- **Node.js** v22.12.0+ (or v20.19+)
- **npm** v10+

> ⚠️ Node v21.x is not supported due to Vite 8 native binding compatibility.

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## OKR JSON Format

The app expects a JSON file with the following structure:

```json
{
  "okrs": [
    {
      "phase": "Onboard (0-30 Days)",
      "overall_score": 0,
      "key_results": [
        {
          "score": null,
          "key_result": "Description of the key result",
          "category": "Enterprise Onboarding",
          "notes": "Optional notes",
          "link": "https://docs.github.com/..."
        }
      ]
    }
  ]
}
```

**Score values:** `0.0`–`1.0` float, or `null` for N/A.

## Tech Stack

- **React 19** with TypeScript
- **Vite 8** for build tooling
- **Tailwind CSS 4** for styling (GitHub dark theme)
- **Recharts** for data visualization
- **React Router** for navigation
- **Lucide React** for icons

## Project Structure

```
src/
├── types/okr.ts          # Type definitions, constants, utility functions
├── context/OKRContext.tsx # Global state management with localStorage persistence
├── components/Layout.tsx  # Sidebar navigation and header
└── pages/
    ├── UploadPage.tsx     # JSON file upload with session restore
    ├── DashboardPage.tsx  # Charts and maturity pipeline overview
    ├── ScoringPage.tsx    # Score key results with quick buttons
    ├── ManagePage.tsx     # CRUD, drag-and-drop reorder, phase moves
    ├── SearchPage.tsx     # Global cross-phase search and filtering
    ├── MaturityPage.tsx   # Gauges, radars, heatmap visualizations
    └── ExportPage.tsx     # JSON and Markdown export with preview
```
