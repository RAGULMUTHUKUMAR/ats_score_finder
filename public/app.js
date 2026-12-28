"use strict";

const state = {
  selectedFile: null,
  lastAnalysis: null,
};

const $ = (id) => document.getElementById(id);

// --- Tabs ---
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".tab-btn")
      .forEach((b) => b.classList.remove("active"));
    document
      .querySelectorAll(".tab-panel")
      .forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    $(`tab-${btn.dataset.tab}`).classList.add("active");
    if (btn.dataset.tab === "tracker") {
      loadApplications();
    }
  });
});

// --- File Upload / Drag & Drop ---
const dropZone = $("drop-zone");
const fileInput = $("resume-file");
const fileBadge = $("file-badge");
const fileNameEl = $("file-name");

dropZone.addEventListener("click", (e) => {
  if (e.target.id !== "clear-file-btn") {
    fileInput.click();
  }
});

dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("dragover");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("dragover");
});

dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("dragover");
  if (e.dataTransfer.files.length > 0) {
    setSelectedFile(e.dataTransfer.files[0]);
  }
});

fileInput.addEventListener("change", () => {
  if (fileInput.files.length > 0) {
    setSelectedFile(fileInput.files[0]);
  }
});

$("clear-file-btn").addEventListener("click", (e) => {
  e.stopPropagation();
  state.selectedFile = null;
  fileInput.value = "";
  fileBadge.classList.add("hidden");
});

function setSelectedFile(file) {
  state.selectedFile = file;
  fileNameEl.textContent = `${file.name} (${Math.round(file.size / 1024)} KB)`;
  fileBadge.classList.remove("hidden");
}

// --- AI Toggle & Local Key Storage ---
const useAiCheckbox = $("use-ai");
const apiKeyRow = $("api-key-row");
const apiKeyInput = $("gemini-api-key");
const serverAiStatus = $("server-ai-status");
let hasServerApiKey = false;

const savedKey = localStorage.getItem("ats_gemini_key");
if (savedKey) apiKeyInput.value = savedKey;

function syncAiKeyVisibility() {
  if (hasServerApiKey) {
    serverAiStatus.classList.remove("hidden");
    apiKeyRow.classList.add("hidden");
  } else {
    serverAiStatus.classList.add("hidden");
    apiKeyRow.classList.toggle("hidden", !useAiCheckbox.checked);
  }
}

useAiCheckbox.addEventListener("change", syncAiKeyVisibility);

apiKeyInput.addEventListener("input", () => {
  localStorage.setItem("ats_gemini_key", apiKeyInput.value.trim());
});

fetch("/api/config")
  .then((r) => r.json())
  .then((cfg) => {
    hasServerApiKey = Boolean(cfg && cfg.hasServerApiKey);
    syncAiKeyVisibility();
  })
  .catch(() => {
    syncAiKeyVisibility();
  });

// --- Quick Job Search Links (Chennai Priority 1 / Bengaluru Priority 2) ---
function updateSearchLinks() {
  const role = $("search-role-select").value;
  const city = $("search-city-select").value;
  const linkedinUrl = `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(role)}&location=${encodeURIComponent(city + ", India")}&f_TPR=r86400&sortBy=DD`;
  const naukriSlug = role
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const citySlug = city.toLowerCase();
  const naukriUrl = `https://www.naukri.com/${naukriSlug}-jobs-in-${citySlug}?jobAge=1`;
  $("linkedin-search-link").href = linkedinUrl;
  $("naukri-search-link").href = naukriUrl;
}
$("search-role-select").addEventListener("change", updateSearchLinks);
$("search-city-select").addEventListener("change", updateSearchLinks);
updateSearchLinks();

// --- Local Resume Library Loader ---
fetch("/api/local-resumes")
  .then((r) => r.json())
  .then((data) => {
    if (
      data &&
      data.rootExists &&
      Array.isArray(data.resumes) &&
      data.resumes.length > 0
    ) {
      const select = $("local-resume-select");
      select.innerHTML = data.resumes
        .map(
          (r) =>
            `<option value="${escapeHtml(r.path)}">${escapeHtml(r.label)}</option>`,
        )
        .join("");
      $("local-resume-row").classList.remove("hidden");
    }
  })
  .catch(() => {});

$("load-local-resume-btn").addEventListener("click", async () => {
  const selectedPath = $("local-resume-select").value;
  if (!selectedPath) return;
  const btn = $("load-local-resume-btn");
  btn.disabled = true;
  btn.textContent = "Loading...";
  try {
    const res = await fetch("/api/local-resumes/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: selectedPath }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not load resume.");
    state.selectedFile = null;
    fileBadge.classList.add("hidden");
    $("resume-text").value = data.text || "";
    btn.textContent = "Loaded ✓";
    setTimeout(() => {
      btn.textContent = "Load Resume";
    }, 1500);
  } catch (err) {
    showError(err.message);
    btn.textContent = "Load Resume";
  } finally {
    btn.disabled = false;
  }
});

// --- Sample Loader ---
$("load-sample-btn").addEventListener("click", () => {
  state.selectedFile = null;
  fileBadge.classList.add("hidden");
  $("resume-text").value = `Alex Rivera
alex.rivera@email.com | +1 (555) 234-5678 | linkedin.com/in/alexrivera | github.com/alexrivera

SUMMARY
Full-Stack Software Engineer with 4+ years of experience building scalable Node.js, TypeScript, React, and PostgreSQL web applications on AWS.

EXPERIENCE
Software Engineer | FinFlow Inc. | 2022 - Present
- Built REST API microservices in Node.js and Express handling 1.2M+ daily requests, reducing p95 latency by 38%.
- Designed React and TypeScript dashboards with automated Jest & Playwright tests, increasing release confidence by 45%.
- Migrated legacy SQL queries to indexed PostgreSQL schemas and Redis caching, cutting database CPU usage by 30%.

Junior Developer | CloudNest | 2020 - 2022
- Implemented CI/CD pipelines using GitHub Actions and Docker, reducing deployment time from 25 mins to 4 mins.
- Collaborated with Agile Scrum teams to deliver 18+ customer-facing features.

SKILLS
JavaScript, TypeScript, Node.js, Express, React, PostgreSQL, Redis, Docker, AWS, GitHub Actions, CI/CD, REST API, Jest, Git

EDUCATION
B.S. in Computer Science, State University`;

  $("job-title").value = "Senior Full Stack Engineer";
  $("company-name").value = "Acme Cloud";
  $("job-url").value = "https://www.linkedin.com/jobs/";
  $("job-description").value = `Senior Full Stack Engineer - Acme Cloud
We are seeking a Senior Full Stack Engineer to design and scale our cloud platform.

Requirements:
- 4+ years of experience with TypeScript, Node.js, React, and PostgreSQL
- Strong experience building REST APIs and microservices
- Hands-on experience with Docker, Kubernetes, AWS, and CI/CD (GitHub Actions)
- Experience with Redis caching, automated testing (Jest / Playwright), and Agile Scrum
- Bonus: GraphQL, Terraform, Next.js`;
});

// --- Progress Stepper Helpers ---
let progressTimerId = null;

function resetProgressStepper() {
  const defaults = {
    1: "Waiting to parse PDF, DOCX, or text...",
    2: "Waiting to match job description keywords and detect deductions...",
    3: "Waiting to generate tailored summary, bullet rewrites & LinkedIn HR DM...",
    4: "Waiting to assemble final ATS report...",
  };
  for (let i = 1; i <= 4; i++) {
    const row = $(`step-row-${i}`);
    row.className = "step-row pending";
    row.querySelector(".step-dot").textContent = String(i);
    $(`step-badge-${i}`).textContent = "Pending";
    $(`step-detail-${i}`).textContent = defaults[i];
  }
  $("progress-subtitle").textContent =
    "Running step-by-step ATS & AI pipeline...";
  $("progress-timer").textContent = "0.0s";
  $("progress-card").classList.remove("hidden");
}

function updateStepState(step, status, detail) {
  const row = $(`step-row-${step}`);
  if (!row) return;
  row.className = `step-row ${status}`;
  const dot = row.querySelector(".step-dot");
  const badge = $(`step-badge-${step}`);
  const detailEl = $(`step-detail-${step}`);

  if (status === "active") {
    dot.textContent = "•••";
    badge.textContent = "Working...";
  } else if (status === "done") {
    dot.textContent = "✓";
    badge.textContent = "Completed";
  } else if (status === "skipped") {
    dot.textContent = "—";
    badge.textContent = "Skipped";
  } else if (status === "error") {
    dot.textContent = "!";
    badge.textContent = "Error";
  }
  if (detail) {
    detailEl.textContent = detail;
  }
}

// --- Analyze ---
$("analyze-btn").addEventListener("click", async () => {
  const errorBanner = $("error-banner");
  errorBanner.classList.add("hidden");

  const jobDescription = $("job-description").value.trim();
  const resumeText = $("resume-text").value.trim();

  if (!state.selectedFile && !resumeText) {
    showError(
      "Please upload a resume file (PDF/DOCX/TXT), load a saved resume, or paste your resume text.",
    );
    return;
  }
  if (!jobDescription) {
    showError("Please paste a target job description.");
    return;
  }

  const formData = new FormData();
  if (state.selectedFile) {
    formData.append("resume", state.selectedFile);
  }
  formData.append("resumeText", resumeText);
  formData.append("jobDescription", jobDescription);
  formData.append("jobTitle", $("job-title").value.trim());
  formData.append("company", $("company-name").value.trim());
  formData.append("useAi", String(useAiCheckbox.checked));
  formData.append("stream", "true");
  if (useAiCheckbox.checked && apiKeyInput.value.trim()) {
    formData.append("apiKey", apiKeyInput.value.trim());
  }

  resetProgressStepper();
  $("results-section").classList.add("hidden");
  $("progress-card").scrollIntoView({ behavior: "smooth", block: "nearest" });

  const startTime = Date.now();
  clearInterval(progressTimerId);
  progressTimerId = setInterval(() => {
    const secs = ((Date.now() - startTime) / 1000).toFixed(1);
    $("progress-timer").textContent = `${secs}s`;
  }, 100);

  setLoading(true);
  try {
    const res = await fetch("/api/analyze", { method: "POST", body: formData });
    if (!res.ok || !res.body) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || "Failed to analyze resume.");
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let finalData = null;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop();

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        const evt = JSON.parse(trimmed);
        if (evt.type === "step") {
          updateStepState(evt.step, evt.status, evt.detail);
        } else if (evt.type === "error") {
          throw new Error(evt.error || "Analysis failed.");
        } else if (evt.type === "result") {
          finalData = evt.data;
        }
      }
    }

    if (buffer.trim()) {
      const evt = JSON.parse(buffer.trim());
      if (evt.type === "step") {
        updateStepState(evt.step, evt.status, evt.detail);
      } else if (evt.type === "error") {
        throw new Error(evt.error || "Analysis failed.");
      } else if (evt.type === "result") {
        finalData = evt.data;
      }
    }

    if (!finalData) {
      throw new Error("Analysis ended without returning results.");
    }

    $("progress-subtitle").textContent = "All steps completed!";
    state.lastAnalysis = finalData;
    renderResults(finalData);
  } catch (err) {
    $("progress-subtitle").textContent = "Analysis stopped due to an error.";
    showError(err.message);
  } finally {
    clearInterval(progressTimerId);
    setLoading(false);
  }
});

function setLoading(isLoading) {
  $("analyze-btn").disabled = isLoading;
  $("analyze-spinner").classList.toggle("hidden", !isLoading);
}

function showError(msg) {
  const el = $("error-banner");
  el.textContent = msg;
  el.classList.remove("hidden");
}

function getScoreColor(score) {
  if (score >= 80) return "#15803d";
  if (score >= 65) return "#0d9488";
  if (score >= 45) return "#d97706";
  return "#dc2626";
}

function renderResults(payload) {
  const { ats, ai } = payload;
  $("results-section").classList.remove("hidden");

  // Gauge
  const score = ats.overallScore;
  const color = getScoreColor(score);
  const circumference = 2 * Math.PI * 52;
  const offset = circumference - (score / 100) * circumference;

  const gauge = $("gauge-circle");
  gauge.style.stroke = color;
  gauge.style.strokeDashoffset = offset;

  $("score-number").textContent = score;
  const badge = $("grade-badge");
  badge.textContent = ats.grade;
  badge.style.background = `${color}22`;
  badge.style.color = color;
  badge.style.border = `1px solid ${color}66`;

  $("score-summary-text").textContent =
    score >= 75
      ? "Great match! Ready to apply on LinkedIn."
      : "Tailor your resume with the missing keywords below before applying.";

  // Breakdown
  const breakdownEl = $("breakdown-list");
  breakdownEl.innerHTML = "";
  Object.values(ats.breakdown).forEach((item) => {
    const c = getScoreColor(item.score);
    const row = document.createElement("div");
    row.innerHTML = `
      <div class="breakdown-item-head">
        <span>${item.label} <small style="color:var(--muted)">(${item.weight}% weight)</small></span>
        <strong>${item.score}%</strong>
      </div>
      <div class="bar-track">
        <div class="bar-fill" style="width:${item.score}%; background:${c}"></div>
      </div>
    `;
    breakdownEl.appendChild(row);
  });

  // Mini stats
  $("stats-mini-grid").innerHTML = `
    <div class="stat-mini"><strong>${ats.resumeStats.wordCount}</strong><span>Words</span></div>
    <div class="stat-mini"><strong>${ats.impact.metricCount}</strong><span>Metrics Found</span></div>
    <div class="stat-mini"><strong>${ats.impact.actionVerbCount}</strong><span>Action Verbs</span></div>
  `;

  // Keywords
  $("matched-count").textContent = ats.matchedKeywords.length;
  $("missing-count").textContent = ats.missingKeywords.length;

  const matchedEl = $("matched-keywords");
  matchedEl.innerHTML = ats.matchedKeywords.length
    ? ats.matchedKeywords
        .map((k) => `<span class="chip chip-match">${escapeHtml(k)}</span>`)
        .join("")
    : '<span style="color:var(--muted);font-size:0.85rem">No direct keyword matches found.</span>';

  const missingEl = $("missing-keywords");
  missingEl.innerHTML = ats.missingKeywords.length
    ? ats.missingKeywords
        .map((k) => `<span class="chip chip-miss">${escapeHtml(k)}</span>`)
        .join("")
    : '<span style="color:#15803d;font-size:0.85rem;font-weight:600">All top JD keywords are covered!</span>';

  // Sections checklist
  const sectionLabels = {
    email: "Email Address Detected",
    phone: "Phone Number Detected",
    linkedinOrPortfolio: "LinkedIn / GitHub / Portfolio Link",
    summary: "Professional Summary Section",
    experience: "Work Experience Section",
    skills: "Dedicated Skills Section",
    education: "Education Section",
  };

  $("section-checks").innerHTML = Object.entries(ats.sections)
    .map(
      ([key, ok]) =>
        `<li><span>${ok ? "✅" : "⚠️"}</span><span>${sectionLabels[key] || key}</span></li>`,
    )
    .join("");

  // Tips
  $("actionable-tips").innerHTML = ats.actionableTips.length
    ? ats.actionableTips
        .map((t) => `<li><span>💡</span><span>${escapeHtml(t)}</span></li>`)
        .join("")
    : "<li><span>🎉</span><span>Your resume is well-structured and strongly aligned with this job!</span></li>";

  // Exact Score Deductions (Why Score Reduced & Where)
  const deductions = ats.scoreDeductions || [];
  const totalLost = deductions.reduce(
    (sum, d) => sum + (Number(d.pointsLost) || 0),
    0,
  );
  $("total-lost-badge").textContent = `${totalLost} pts deducted`;
  $("deductions-list").innerHTML = deductions.length
    ? deductions
        .map(
          (d) => `
          <div class="deduction-item">
            <div class="deduction-head">
              <div class="deduction-title">
                <span class="loss-badge">-${d.pointsLost} pts</span>
                <span>${escapeHtml(d.category)}</span>
              </div>
              <span class="where-tag">Where: ${escapeHtml(d.where)}</span>
            </div>
            <p class="deduction-mistake"><strong>Mistake:</strong> ${escapeHtml(d.mistake)}</p>
            <p class="deduction-fix"><strong>How to fix:</strong> ${escapeHtml(d.fix)}</p>
          </div>
        `,
        )
        .join("")
    : '<p style="color:#15803d;font-size:0.9rem;font-weight:600">No major point deductions detected!</p>';

  // Claude AI Prompt
  $("claude-prompt-box").value = ats.claudePrompt || "";

  // AI Results
  const aiCard = $("ai-results-card");
  const aiBody = $("ai-results-body");
  if (ai) {
    aiCard.classList.remove("hidden");
    if (!ai.available) {
      aiBody.innerHTML = `<p style="color:var(--muted);font-size:0.9rem">${escapeHtml(ai.reason)}</p>`;
    } else {
      const d = ai.data || {};
      aiBody.innerHTML = `
        ${d.recruiterVerdict ? `<div class="ai-block"><h4>Recruiter Verdict</h4><p>${escapeHtml(d.recruiterVerdict)}</p></div>` : ""}
        ${d.linkedinRecruiterNote ? `<div class="ai-block"><div class="card-header" style="margin-bottom:6px"><h4>LinkedIn Recruiter DM / Connection Note (&lt;280 chars)</h4><button type="button" class="btn-ghost btn-sm copy-ai-btn" data-copy="${escapeHtml(d.linkedinRecruiterNote)}">Copy DM</button></div><p>${escapeHtml(d.linkedinRecruiterNote)}</p></div>` : ""}
        ${d.hrColdEmail ? `<div class="ai-block"><div class="card-header" style="margin-bottom:6px"><h4>HR Cold Email / Naukri Message</h4><button type="button" class="btn-ghost btn-sm copy-ai-btn" data-copy="${escapeHtml(d.hrColdEmail)}">Copy Message</button></div><p style="white-space:pre-line">${escapeHtml(d.hrColdEmail)}</p></div>` : ""}
        ${d.tailoredSummary ? `<div class="ai-block"><h4>Tailored Summary (Copy & Use)</h4><p>${escapeHtml(d.tailoredSummary)}</p></div>` : ""}
        ${
          Array.isArray(d.bulletRewrites) && d.bulletRewrites.length
            ? `<div class="ai-block"><h4>Suggested Bullet Rewrites</h4><ul>${d.bulletRewrites.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}</ul></div>`
            : ""
        }
        ${
          Array.isArray(d.keywordIntegration) && d.keywordIntegration.length
            ? `<div class="ai-block"><h4>How to Add Missing Keywords</h4><ul>${d.keywordIntegration.map((k) => `<li>${escapeHtml(k)}</li>`).join("")}</ul></div>`
            : ""
        }
      `;
      aiBody.querySelectorAll(".copy-ai-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          await navigator.clipboard.writeText(btn.dataset.copy || "");
          const orig = btn.textContent;
          btn.textContent = "Copied ✓";
          setTimeout(() => {
            btn.textContent = orig;
          }, 1500);
        });
      });
    }
  } else {
    aiCard.classList.add("hidden");
  }

  $("results-section").scrollIntoView({ behavior: "smooth", block: "start" });
}

$("copy-missing-btn").addEventListener("click", async () => {
  if (!state.lastAnalysis) return;
  const list = state.lastAnalysis.ats.missingKeywords.join(", ");
  if (!list) return;
  await navigator.clipboard.writeText(list);
  $("copy-missing-btn").textContent = "Copied!";
  setTimeout(() => {
    $("copy-missing-btn").textContent = "Copy Missing";
  }, 1500);
});

$("copy-claude-btn").addEventListener("click", async () => {
  const promptText = $("claude-prompt-box").value;
  if (!promptText) return;
  await navigator.clipboard.writeText(promptText);
  $("copy-claude-btn").textContent = "Copied Prompt ✓";
  setTimeout(() => {
    $("copy-claude-btn").textContent = "Copy Claude Prompt";
  }, 1800);
});

// --- Save to Job Tracker ---
$("save-tracker-btn").addEventListener("click", async () => {
  if (!state.lastAnalysis) return;
  const jobTitle = $("job-title").value.trim() || "Target Role";
  const company = $("company-name").value.trim() || "Company";
  const jobUrl = $("job-url").value.trim();

  const res = await fetch("/api/applications", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jobTitle,
      company,
      jobUrl,
      atsScore: state.lastAnalysis.ats.overallScore,
      grade: state.lastAnalysis.ats.grade,
      missingKeywords: state.lastAnalysis.ats.missingKeywords,
      status: "Saved",
    }),
  });

  if (res.ok) {
    $("save-tracker-btn").textContent = "Saved ✓";
    setTimeout(() => {
      $("save-tracker-btn").textContent = "Save to Job Tracker";
    }, 2000);
    loadApplications();
  }
});

// --- Tracker ---
$("refresh-tracker-btn").addEventListener("click", loadApplications);

async function loadApplications() {
  const res = await fetch("/api/applications");
  const apps = await res.json();
  $("tracker-count").textContent = apps.length;

  const toLocalDateStr = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-CA");
  };
  const todayStr = toLocalDateStr(new Date().toISOString());

  const total = apps.length;
  const applied = apps.filter((a) =>
    ["Applied", "Interview", "Offer"].includes(a.status),
  ).length;
  const appliedToday = apps.filter(
    (a) =>
      ["Applied", "Interview", "Offer"].includes(a.status) &&
      toLocalDateStr(a.appliedAt || a.updatedAt) === todayStr,
  ).length;
  const goalPct = Math.min(100, Math.round((appliedToday / 20) * 100));
  $("daily-goal-text").textContent = `${appliedToday} / 20 Applied Today`;
  $("daily-goal-bar").style.width = `${goalPct}%`;
  const interviews = apps.filter((a) =>
    ["Interview", "Offer"].includes(a.status),
  ).length;
  const avgScore = total
    ? Math.round(
        apps.reduce((sum, a) => sum + (Number(a.atsScore) || 0), 0) / total,
      )
    : 0;

  $("tracker-stats").innerHTML = `
    <div class="tracker-stat-card"><strong>${total}</strong><span>Saved Jobs</span></div>
    <div class="tracker-stat-card"><strong>${applied}</strong><span>Total Applied</span></div>
    <div class="tracker-stat-card"><strong>${interviews}</strong><span>Interviews / Offers</span></div>
    <div class="tracker-stat-card"><strong>${avgScore}%</strong><span>Avg ATS Score</span></div>
  `;

  const tbody = $("tracker-tbody");
  const empty = $("tracker-empty");
  if (!apps.length) {
    tbody.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");

  const statuses = [
    "Saved",
    "Tailoring",
    "Applied",
    "Interview",
    "Offer",
    "Rejected",
  ];
  tbody.innerHTML = apps
    .map((app) => {
      const color = getScoreColor(app.atsScore);
      const linkHtml = app.jobUrl
        ? `<a href="${escapeHtml(app.jobUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(app.jobTitle)} ↗</a>`
        : `<strong>${escapeHtml(app.jobTitle)}</strong>`;
      const dateIso = app.appliedAt || app.updatedAt || app.createdAt;
      const dateLabel =
        toLocalDateStr(dateIso) === todayStr
          ? "Today"
          : dateIso
            ? new Date(dateIso).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })
            : "";

      return `
        <tr>
          <td>
            <div>${linkHtml}</div>
            <small style="color:var(--muted)">${escapeHtml(app.company)}${dateLabel ? ` • ${dateLabel}` : ""}</small>
          </td>
          <td>
            <span class="chip" style="background:${color}22;color:${color};border:1px solid ${color}55">
              ${app.atsScore}%
            </span>
          </td>
          <td>
            <select data-id="${app.id}" class="status-select">
              ${statuses.map((s) => `<option value="${s}" ${app.status === s ? "selected" : ""}>${s}</option>`).join("")}
            </select>
          </td>
          <td style="max-width:260px;color:var(--muted);font-size:0.8rem">
            ${escapeHtml((app.missingKeywords || []).slice(0, 5).join(", ") || "—")}
          </td>
          <td>
            <button class="btn-ghost btn-sm delete-app-btn" data-id="${app.id}">Delete</button>
          </td>
        </tr>
      `;
    })
    .join("");

  document.querySelectorAll(".status-select").forEach((sel) => {
    sel.addEventListener("change", async () => {
      await fetch(`/api/applications/${sel.dataset.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: sel.value }),
      });
      loadApplications();
    });
  });

  document.querySelectorAll(".delete-app-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await fetch(`/api/applications/${btn.dataset.id}`, { method: "DELETE" });
      loadApplications();
    });
  });
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Initial tracker count load
loadApplications();
