"use strict";

const express = require("express");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// Load .env if present
const envPath = path.join(__dirname, ".env");
if (fs.existsSync(envPath)) {
  const envLines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of envLines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx > 0) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

const { analyzeATS } = require("./lib/atsScorer");
const { getAiSuggestions } = require("./lib/aiAdvisor");

const app = express();
const PORT = process.env.PORT || 3456;

const DATA_DIR = path.join(__dirname, "data");
const APPS_FILE = path.join(DATA_DIR, "applications.json");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(APPS_FILE)) {
  fs.writeFileSync(APPS_FILE, "[]", "utf8");
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }, // 8 MB max
});

app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

async function extractResumeText(file, fallbackText) {
  if (file) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const mime = (file.mimetype || "").toLowerCase();

    if (ext === ".pdf" || mime === "application/pdf") {
      const parsed = await pdfParse(file.buffer);
      return parsed.text || "";
    }
    if (
      ext === ".docx" ||
      mime ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      const result = await mammoth.extractRawText({ buffer: file.buffer });
      return result.value || "";
    }
    if (ext === ".txt" || ext === ".md" || mime.startsWith("text/")) {
      return file.buffer.toString("utf8");
    }
    throw new Error(
      "Unsupported file format. Please upload a PDF, DOCX, or TXT file.",
    );
  }

  return String(fallbackText || "");
}

function readApplications() {
  try {
    const raw = fs.readFileSync(APPS_FILE, "utf8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeApplications(apps) {
  fs.writeFileSync(APPS_FILE, JSON.stringify(apps, null, 2), "utf8");
}

const RESUME_LIBRARY_ROOT = "/home/ragul/Documents/RAGUL M";

function scanResumes(dir, results = [], depth = 0) {
  if (depth > 3 || !fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanResumes(full, results, depth + 1);
    } else if (/\.(pdf|docx|txt)$/i.test(entry.name)) {
      results.push({
        label: path.relative(RESUME_LIBRARY_ROOT, full),
        path: full,
      });
    }
  }
  return results;
}

app.get("/api/config", (req, res) => {
  res.json({ hasServerApiKey: Boolean(process.env.GEMINI_API_KEY) });
});

app.get("/api/local-resumes", (req, res) => {
  const chennai = scanResumes(path.join(RESUME_LIBRARY_ROOT, "ChennaiResume"));
  const general = scanResumes(path.join(RESUME_LIBRARY_ROOT, "NewResume"));
  res.json({
    rootExists: fs.existsSync(RESUME_LIBRARY_ROOT),
    resumes: [...chennai, ...general],
  });
});

app.post("/api/local-resumes/extract", async (req, res) => {
  try {
    const targetPath = path.resolve(String(req.body.path || ""));
    if (!targetPath.startsWith(path.resolve(RESUME_LIBRARY_ROOT) + path.sep)) {
      return res.status(403).json({ error: "Access denied." });
    }
    if (!fs.existsSync(targetPath)) {
      return res.status(404).json({ error: "Resume file not found." });
    }
    const buffer = fs.readFileSync(targetPath);
    const text = await extractResumeText(
      { originalname: path.basename(targetPath), mimetype: "", buffer },
      "",
    );
    return res.json({ text, fileName: path.basename(targetPath) });
  } catch (err) {
    return res
      .status(400)
      .json({ error: err.message || "Could not extract resume text." });
  }
});

app.post("/api/analyze", upload.single("resume"), async (req, res) => {
  const isStream = req.body.stream === "true";
  const sendEvent = (obj) => {
    if (isStream) {
      res.write(JSON.stringify(obj) + "\n");
    }
  };

  if (isStream) {
    res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("X-Accel-Buffering", "no");
  }

  try {
    const {
      resumeText: pastedResume,
      jobDescription,
      jobTitle,
      company,
      useAi,
      apiKey,
    } = req.body;

    sendEvent({
      type: "step",
      step: 1,
      status: "active",
      detail: "Parsing PDF/DOCX/Text resume...",
    });
    const resumeText = await extractResumeText(req.file, pastedResume);

    if (!resumeText.trim()) {
      const msg =
        "Could not extract text from the resume. If it is a scanned image PDF, please paste the text directly.";
      if (isStream) {
        sendEvent({ type: "step", step: 1, status: "error", detail: msg });
        sendEvent({ type: "error", error: msg });
        return res.end();
      }
      return res.status(400).json({ error: msg });
    }
    if (!jobDescription || !jobDescription.trim()) {
      const msg = "Please paste a job description to compare against.";
      if (isStream) {
        sendEvent({ type: "step", step: 1, status: "error", detail: msg });
        sendEvent({ type: "error", error: msg });
        return res.end();
      }
      return res.status(400).json({ error: msg });
    }
    sendEvent({
      type: "step",
      step: 1,
      status: "done",
      detail: `Extracted ${resumeText.trim().split(/\s+/).length} words from resume`,
    });

    sendEvent({
      type: "step",
      step: 2,
      status: "active",
      detail:
        "Matching JD keywords, sections, metrics & detecting exact mistakes...",
    });
    const atsResult = analyzeATS(resumeText, jobDescription, {
      jobTitle,
      company,
    });
    sendEvent({
      type: "step",
      step: 2,
      status: "done",
      detail: `Calculated ATS Score: ${atsResult.overallScore}/100 (${atsResult.grade})`,
    });

    let aiSuggestions = null;
    if (useAi === "true" || useAi === true) {
      sendEvent({
        type: "step",
        step: 3,
        status: "active",
        detail:
          "Running Gemini AI for tailored summary, bullet rewrites & HR DM...",
      });
      aiSuggestions = await getAiSuggestions({
        resumeText,
        jobDescription,
        atsResult,
        apiKey,
      });
      sendEvent({
        type: "step",
        step: 3,
        status: aiSuggestions.available ? "done" : "skipped",
        detail: aiSuggestions.available
          ? "Generated AI tailored summary, bullet rewrites & HR outreach"
          : aiSuggestions.reason,
      });
    } else {
      sendEvent({
        type: "step",
        step: 3,
        status: "skipped",
        detail: "Skipped (Gemini AI checkbox unchecked)",
      });
    }

    sendEvent({
      type: "step",
      step: 4,
      status: "done",
      detail: "Report & Claude AI update prompt ready",
    });

    const payload = {
      ats: atsResult,
      ai: aiSuggestions,
      extractedLength: resumeText.length,
    };

    if (isStream) {
      sendEvent({ type: "result", data: payload });
      return res.end();
    }
    return res.json(payload);
  } catch (err) {
    const msg = err.message || "Analysis failed.";
    if (isStream) {
      sendEvent({ type: "error", error: msg });
      return res.end();
    }
    return res.status(400).json({ error: msg });
  }
});

app.get("/api/applications", (req, res) => {
  const apps = readApplications();
  res.json(apps);
});

app.post("/api/applications", (req, res) => {
  const {
    jobTitle,
    company,
    jobUrl,
    atsScore,
    grade,
    missingKeywords,
    status,
    notes,
  } = req.body;
  if (!jobTitle || !company) {
    return res
      .status(400)
      .json({ error: "Job Title and Company are required." });
  }

  const now = new Date().toISOString();
  const initialStatus = status || "Saved";
  const appliedStatuses = ["Applied", "Interview", "Offer"];

  const apps = readApplications();
  const entry = {
    id: crypto.randomUUID(),
    jobTitle: String(jobTitle).trim(),
    company: String(company).trim(),
    jobUrl: String(jobUrl || "").trim(),
    atsScore: Number(atsScore) || 0,
    grade: String(grade || ""),
    missingKeywords: Array.isArray(missingKeywords)
      ? missingKeywords.slice(0, 12)
      : [],
    status: initialStatus,
    notes: String(notes || "").trim(),
    appliedAt: appliedStatuses.includes(initialStatus) ? now : null,
    createdAt: now,
    updatedAt: now,
  };

  apps.unshift(entry);
  writeApplications(apps);
  res.status(201).json(entry);
});

app.patch("/api/applications/:id", (req, res) => {
  const { id } = req.params;
  const apps = readApplications();
  const idx = apps.findIndex((a) => a.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: "Application not found." });
  }

  const allowed = [
    "status",
    "notes",
    "atsScore",
    "grade",
    "jobTitle",
    "company",
    "jobUrl",
  ];
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      apps[idx][key] = req.body[key];
    }
  }
  const now = new Date().toISOString();
  const appliedStatuses = ["Applied", "Interview", "Offer"];
  if (req.body.status !== undefined) {
    if (appliedStatuses.includes(req.body.status)) {
      if (!apps[idx].appliedAt) {
        apps[idx].appliedAt = apps[idx].updatedAt || now;
        if (req.body.status === "Applied") {
          apps[idx].appliedAt = now;
        }
      }
    } else if (["Saved", "Tailoring"].includes(req.body.status)) {
      apps[idx].appliedAt = null;
    }
  }
  apps[idx].updatedAt = now;
  writeApplications(apps);
  res.json(apps[idx]);
});

app.delete("/api/applications/:id", (req, res) => {
  const { id } = req.params;
  const apps = readApplications();
  const filtered = apps.filter((a) => a.id !== id);
  if (filtered.length === apps.length) {
    return res.status(404).json({ error: "Application not found." });
  }
  writeApplications(filtered);
  res.json({ deleted: true });
});

app.use((err, req, res, next) => {
  if (err && err.code === "LIMIT_FILE_SIZE") {
    return res
      .status(400)
      .json({ error: "File is too large. Maximum allowed size is 8 MB." });
  }
  if (err) {
    return res.status(400).json({ error: err.message || "Request failed." });
  }
  next();
});

app.listen(PORT, () => {
  console.log(`ATS Score Finder running at http://localhost:${PORT}`);
});
