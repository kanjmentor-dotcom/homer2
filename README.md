# ScholarFlow AI — High School Homework Copilot & Multi-Agent Swarm

> **Target Audience**: High School Students (Grades 9–12), AP/Honors Scholars, Academic Advisors  
> **Status**: Completed & Production Deployed (Offline & Local Execution Ready)

ScholarFlow AI is an autonomous 4-agent homework management system engineered to eliminate executive function overload in high school students. Rather than generating answers or functioning as a generic to-do list, ScholarFlow coordinates a sequential agent swarm to decompose unstructured assignments into atomic micro-tasks, protect sleep through bedtime boundary enforcement, and generate active recall retrieval aids while strictly upholding academic integrity.

---

## ⚡ Quick Launch (Zero Build / Zero Friction)

In compliance with **NFR-1**, ScholarFlow runs directly in any modern desktop browser (Chrome, Edge, Firefox, Safari) with zero `npm`, zero bundlers, and zero server latency.

Simply open [`index.html`](./index.html) in your browser:
* Double-click `index.html` or open it with your preferred browser.
* Or run in terminal:
  ```powershell
  Start-Process "C:\Users\Anand private\.gemini\antigravity\scratch\scholarflow-ai\index.html"
  ```

---

## 🐝 4-Agent Swarm Architecture

```
[Student Prompt / Syllabus Blurb]
                 │
                 ▼
    ┌───────────────────────────┐
    │  1. Task Architect        │  • Cognitive deconstruction (15–35 min micro-tasks)
    │  (FR-1)                   │  • Energy load classification (High, Medium, Low)
    └────────────┬──────────────┘  • Pedagogical pitfalls & misconception alerts
                 │
                 ▼
    ┌───────────────────────────┐
    │  2. Temporal Strategist   │  • Extracurricular schedule collision defense
    │  (FR-2)                   │  • Bedtime hard-stop enforcement (e.g. 10:30 PM)
    └────────────┬──────────────┘  • Anti-cramming proportional evening distribution
                 │
                 ▼
    ┌───────────────────────────┐
    │  3. Socratic Concept Coach│  • Interactive 3D Active Recall Flashcards
    │  (FR-3)                   │  • Diagnostic Mastery Quizzes with feedback
    └────────────┬──────────────┘  • Socratic Unstuck Assistant (Anti-cheating guardrail)
                 │
                 ▼
    ┌───────────────────────────┐
    │  4. Standup Coach         │  • "Tonight's Priority Focus Queue"
    │  (FR-4)                   │  • Pomodoro timer + Web Audio binaural Pink Noise
    └───────────────────────────┘  • Level XP (+30 XP/task, +100 XP/assignment) & Streaks
```

---

## 🌟 Core Feature Matrix

### 1. Ingestion & Cognitive Deconstruction (Task Architect - FR-1)
* Deconstructs raw assignments (10+ words) into 3+ sequenced atomic steps.
* Each step is labeled with estimated duration (15–35 min) and cognitive load (`High`, `Medium`, `Low`).
* Identifies course-specific traps (e.g., summarizing rather than HIPP sourcing in DBQs; linear vs. log plotting in gel electrophoresis).

### 2. Extracurricular Balancing & Bedtime Defense (Temporal Strategist - FR-2)
* Integrates student commitments (e.g., Track Practice 3:30–5:30 PM, Robotics Club, Family Dinner).
* Automatically shifts heavy analytical tasks to lighter evenings.
* **Bedtime Boundary Enforcement**: Prevents study time from pushing past the student's designated bedtime (default: 10:30 PM), safeguarding adolescent sleep.

### 3. Socratic Study Hall & Active Recall (Concept Coach - FR-3)
* **3D Flashcards**: Interactive front-back flipping cards testing mechanistic conceptual retrieval rather than surface definitions.
* **Diagnostic Mastery Quizzes**: Multiple-choice diagnostic checks providing immediate pedagogical explanations for every option.
* **Socratic Unstuck Assistant**: Built-in academic integrity guardrail that refuses to ghostwrite or solve homework, providing scaffolding questions and analogies instead.

### 4. Daily Standup & Focus Zone (Standup Coach - FR-4)
* **Tonight's Priority Queue**: Displays immediate evening deliverables.
* **Web Audio Pomodoro Engine**: 25-minute sprint timer with gentle synthesized acoustic bells and an algorithmic binaural **Pink Noise (1/f)** sound generator.
* **Gamification Ledger**: +30 XP per completed micro-task, +100 XP per completed assignment, level progression, and streak tracking.

### 5. Multi-Agent Workflow Transparency & Telemetry (FR-5)
* Live visual topology showing node states (`IDLE`, `THINKING`, `DONE`).
* Streaming telemetry terminal displaying timestamped thoughts, handoff payloads, and latency metrics.

### 6. Dual Engine Flexibility (NFR-3)
* **Heuristic Engine**: 100% offline, zero-cost knowledge base with pre-configured AP course heuristics (APUSH, AP Bio, AP Calc, AP Lit).
* **Live Gemini Engine**: Optional API key input for Google Gemini 2.5 Flash inference with JSON schema output.

---

## 🔒 Privacy & Local Storage (NFR-2)
All assignments, schedules, progress metrics, and API keys are stored strictly in browser `localStorage`. No homework data is ever transmitted to external databases.
