# ATS Score Finder & Job Application Tracker

A full-stack **ATS (Applicant Tracking System) Score Finder**, **Resume Tailor**, and **Job Application Tracker** built with **Node.js**, **Express**, and **Google Gemini AI** (`@google/genai`).

Designed to help job seekers analyze their resume against any job description, pinpoint exact ATS score deductions, generate ready-to-compile **Overleaf LaTeX** prompts for Claude AI, craft HR outreach messages, and track daily application goals.

---

## Features

- **Weighted ATS Scoring Engine (0–100)**:
  - **Keyword & Skill Match (45%)**: Extracts technical skills, tools, and multi-word phrases from the job description and highlights matched vs. missing keywords.
  - **Role & Title Alignment (15%)**: Compares the target job title with your resume headline and summary.
  - **ATS Sections & Contact (15%)**: Verifies Email, Phone, LinkedIn/GitHub URL, Summary, Experience, Skills, and Education sections.
  - **Metrics & Action Verbs (15%)**: Evaluates quantified impact (`%`, `$`, numbers) and strong action verbs.
  - **Formatting & Length (10%)**: Checks word count and bullet-point structure.
- **Exact Score Deductions & Locations**: Shows exactly how many points were lost, which resume section caused each deduction, and how to fix it.
- **Live 4-Step Analysis Progress**: Streams real-time progress updates (`Pending` → `Working...` → `Completed`) from the backend via NDJSON.
- **Claude AI Overleaf LaTeX Prompt**: Automatically generates a copy-paste prompt with your exact mistakes and missing keywords so Claude outputs ready-to-compile Overleaf LaTeX code for an ATS-friendly PDF.
- **Gemini AI Coach & HR Outreach**: Uses `gemini-helium` to generate a tailored summary, bullet rewrites, a LinkedIn Recruiter DM (`<280 chars`), and an HR cold email.
- **Job Application Tracker**: Saves scored jobs, tracks statuses (`Saved`, `Tailoring`, `Applied`, `Interview`, `Offer`, `Rejected`), and monitors a **Daily 20-Job Target** in your local timezone.
- **Quick Fresh-Job Search**: 1-click links for **LinkedIn (Past 24h)** and **Naukri** filtered by role and city.

---

## Tech Stack

- **Backend**: Node.js, Express, Multer, `pdf-parse`, `mammoth`, `@google/genai`
- **Frontend**: HTML5, CSS3, Vanilla JavaScript (White & Emerald Green UI)
- **Storage**: Local JSON (`data/applications.json`)

---

## Project Structure

```text
ats-score-finder/
├── lib/
│   ├── atsScorer.js       # Weighted ATS scoring engine, deductions & Claude Overleaf prompt
│   └── aiAdvisor.js       # Optional Gemini AI integration (gemini-helium)
├── public/
│   ├── index.html         # UI layout (ATS Analyzer, Job Tracker, Playbook)
│   ├── styles.css         # White & Emerald Green theme + stepper styles
│   └── app.js             # Frontend logic, NDJSON stream reader & tracker UI
├── server.js              # Express server, PDF/DOCX extraction & REST API
├── Makefile               # Convenient run, test, and clean targets
├── package.json
└── .gitignore
```

---

## Quick Start

### 1. Install Dependencies

```bash
npm install
# or
make install
```

### 2. Configure Environment (Optional for Gemini AI)

Create a `.env` file in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key_here
PORT=3456
```

_(If `GEMINI_API_KEY` is omitted, local ATS scoring and Claude Overleaf prompt generation still work 100% offline/free.)_

### 3. Run the Application

```bash
make run
# or
npm start
# or
npm run dev
```

Open **http://localhost:3456** in your browser.

---

## Makefile Commands

| Command          | Description                                                           |
| :--------------- | :-------------------------------------------------------------------- |
| `make run`       | Install dependencies (if missing) and start the server on port `3456` |
| `make install`   | Run `npm install`                                                     |
| `make test`      | Run the ATS scorer smoke test                                         |
| `make clean`     | Remove `node_modules` (preserves `data/applications.json`)            |
| `make clean-all` | Remove both `node_modules` and `data/`                                |
| `make help`      | Show all available targets                                            |

---

## Deploying to Render

1. Push this repository to GitHub (`.env`, `node_modules/`, and `data/` are excluded via `.gitignore`).
2. On [Render](https://render.com), create a **New Web Service** connected to your repository.
3. Configure:
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Add `GEMINI_API_KEY` under **Environment Variables** and deploy.
