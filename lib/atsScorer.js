'use strict';

const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'also', 'am', 'an', 'and', 'any',
  'are', 'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both',
  'but', 'by', 'can', 'could', 'did', 'do', 'does', 'doing', 'down', 'during', 'each', 'either',
  'etc', 'few', 'for', 'from', 'further', 'get', 'had', 'has', 'have', 'having', 'he', 'her',
  'here', 'hers', 'herself', 'him', 'himself', 'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it',
  'its', 'itself', 'just', 'like', 'may', 'me', 'more', 'most', 'must', 'my', 'myself', 'need',
  'new', 'no', 'nor', 'not', 'now', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'our',
  'ours', 'ourselves', 'out', 'over', 'own', 'per', 'same', 'she', 'should', 'so', 'some',
  'such', 'than', 'that', 'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there',
  'these', 'they', 'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 'use',
  'using', 'very', 'was', 'we', 'well', 'were', 'what', 'when', 'where', 'which', 'while',
  'who', 'whom', 'why', 'will', 'with', 'would', 'you', 'your', 'yours', 'yourself',
  // Common JD filler words
  'ability', 'across', 'along', 'already', 'among', 'apply', 'around', 'available', 'based',
  'best', 'better', 'candidate', 'company', 'competitive', 'consider', 'day', 'degree',
  'demonstrated', 'depend', 'description', 'desired', 'different', 'diverse', 'drive',
  'driven', 'duties', 'employee', 'employer', 'employment', 'end', 'ensure', 'environment',
  'equal', 'excellent', 'experience', 'experienced', 'fast', 'field', 'first', 'following',
  'full', 'good', 'great', 'high', 'highly', 'ideal', 'include', 'including', 'industry',
  'internal', 'job', 'join', 'key', 'knowledge', 'large', 'least', 'level', 'looking',
  'make', 'making', 'many', 'minimum', 'multiple', 'national', 'nice', 'one', 'open',
  'opportunity', 'organization', 'paced', 'part', 'people', 'plus', 'position', 'preferred',
  'proven', 'provide', 'qualifications', 'qualified', 'related', 'relevant', 'required',
  'requirements', 'responsibilities', 'responsible', 'role', 'salary', 'seeking', 'self',
  'several', 'skills', 'solid', 'strong', 'success', 'successful', 'team', 'teams', 'time',
  'together', 'understanding', 'various', 'way', 'within', 'work', 'working', 'world', 'year',
  'years'
]);

const ACTION_VERBS = [
  'accelerated', 'achieved', 'architected', 'automated', 'built', 'championed', 'collaborated',
  'configured', 'consolidated', 'created', 'decreased', 'delivered', 'deployed', 'designed',
  'developed', 'directed', 'drove', 'eliminated', 'engineered', 'enhanced', 'established',
  'executed', 'expanded', 'expedited', 'facilitated', 'forecasted', 'formulated', 'generated',
  'grew', 'guided', 'implemented', 'improved', 'increased', 'initiated', 'innovated',
  'integrated', 'launched', 'led', 'maintained', 'managed', 'mentored', 'migrated',
  'modernized', 'monitored', 'negotiated', 'optimized', 'orchestrated', 'organized',
  'overhauled', 'owned', 'partnered', 'pioneered', 'planned', 'produced', 'programmed',
  'published', 'reduced', 'reengineered', 'refactored', 'resolved', 'restructured',
  'revamped', 'scaled', 'secured', 'shaped', 'simplified', 'solved', 'spearheaded',
  'standardized', 'streamlined', 'strengthened', 'supervised', 'supported', 'tested',
  'trained', 'transformed', 'troubleshot', 'upgraded', 'validated'
];

const CURATED_TECH_SKILLS = [
  'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'golang', 'go', 'rust', 'ruby',
  'php', 'swift', 'kotlin', 'scala', 'r', 'sql', 'nosql', 'html', 'css', 'sass', 'tailwind',
  'react', 'next.js', 'nextjs', 'angular', 'vue', 'svelte', 'node.js', 'nodejs', 'express',
  'fastapi', 'django', 'flask', 'spring boot', 'spring', '.net', 'asp.net', 'graphql', 'rest',
  'rest api', 'restful', 'microservices', 'postgresql', 'postgres', 'mysql', 'mongodb', 'redis',
  'elasticsearch', 'dynamodb', 'snowflake', 'bigquery', 'aws', 'azure', 'gcp', 'google cloud',
  'docker', 'kubernetes', 'k8s', 'terraform', 'ansible', 'jenkins', 'github actions', 'ci/cd',
  'git', 'linux', 'bash', 'agile', 'scrum', 'jira', 'figma', 'tableau', 'power bi', 'excel',
  'pandas', 'numpy', 'scikit-learn', 'tensorflow', 'pytorch', 'llm', 'machine learning',
  'deep learning', 'nlp', 'data analysis', 'data engineering', 'etl', 'spark', 'kafka',
  'airflow', 'playwright', 'selenium', 'cypress', 'jest', 'pytest', 'oauth', 'jwt', 'sso',
  'salesforce', 'hubspot', 'sap', 'product management', 'roadmap', 'a/b testing', 'seo'
];

/**
 * Normalize text for consistent token matching while keeping +, #, ., / in tech terms.
 */
function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^a-z0-9+#./\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Lightweight stemmer so "developed"/"developing"/"develop" or "apis"/"api" match cleanly.
 */
function stemToken(token) {
  if (token.length <= 3) return token;
  if (token.endsWith('ies') && token.length > 4) return token.slice(0, -3) + 'y';
  if (token.endsWith('ing') && token.length > 5) return token.slice(0, -3);
  if (token.endsWith('ed') && token.length > 4) return token.slice(0, -2);
  if (token.endsWith('es') && token.length > 4) return token.slice(0, -2);
  if (token.endsWith('s') && !token.endsWith('ss') && token.length > 3) return token.slice(0, -1);
  return token;
}

function tokenize(text) {
  const norm = normalizeText(text);
  return norm
    .split(/[\s,/]+/)
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ''))
    .filter((t) => t.length >= 2 && !/^\d+$/.test(t));
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsPhrase(normalizedHaystack, phrase) {
  const escaped = escapeRegExp(phrase.toLowerCase());
  const re = new RegExp(`(?:^|\\s|/|\\()${escaped}(?:$|\\s|/|\\)|,|\\.)`, 'i');
  return re.test(` ${normalizedHaystack} `);
}

/**
 * Extract ranked keywords & skills from a Job Description.
 */
function extractJobKeywords(jobDescription) {
  const normJD = normalizeText(jobDescription);
  const rawTokens = tokenize(jobDescription);

  const termScores = new Map();

  // 1. Detect curated multi-word & special skills first (higher signal)
  for (const skill of CURATED_TECH_SKILLS) {
    if (containsPhrase(normJD, skill)) {
      termScores.set(skill, (termScores.get(skill) || 0) + 5);
    }
  }

  // 2. Detect meaningful unigrams from JD
  for (const token of rawTokens) {
    if (STOP_WORDS.has(token) || token.length < 3) continue;
    const stemmed = stemToken(token);
    if (STOP_WORDS.has(stemmed)) continue;

    // Prefer keeping readable surface form; group by stemmed key
    const existing = termScores.get(token);
    if (existing) {
      termScores.set(token, existing + 1.5);
    } else {
      termScores.set(token, 1.5);
    }
  }

  // 3. Detect frequent 2-word domain phrases (bigrams)
  for (let i = 0; i < rawTokens.length - 1; i++) {
    const a = rawTokens[i];
    const b = rawTokens[i + 1];
    if (STOP_WORDS.has(a) || STOP_WORDS.has(b)) continue;
    if (a.length < 3 || b.length < 3) continue;
    const bigram = `${a} ${b}`;
    if (termScores.has(bigram)) {
      termScores.set(bigram, termScores.get(bigram) + 2);
    } else {
      // Only add bigram if it appears 2+ times in JD
      const occurrences = normJD.split(bigram).length - 1;
      if (occurrences >= 2) {
        termScores.set(bigram, 3 + occurrences);
      }
    }
  }

  // Deduplicate stemmed variants so we don't list both "engineer" and "engineering" separately
  const deduped = new Map();
  for (const [term, score] of termScores.entries()) {
    const key = term.includes(' ') ? term : stemToken(term);
    const prev = deduped.get(key);
    if (!prev || score > prev.score) {
      deduped.set(key, { term, score, stem: key });
    } else {
      prev.score += score * 0.5;
    }
  }

  return Array.from(deduped.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 40);
}

/**
 * Evaluate standard ATS sections and contact details.
 */
function evaluateSections(resumeText) {
  const lower = resumeText.toLowerCase();
  const checks = {
    email: /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(resumeText),
    phone: /(\+?\d[\d\s\-().]{7,}\d)/.test(resumeText),
    linkedinOrPortfolio: /(linkedin\.com|github\.com|portfolio|behance\.net|dribbble\.com)/i.test(resumeText),
    summary: /\b(summary|profile|objective|about me)\b/i.test(lower),
    experience: /\b(experience|employment|work history|career history|professional experience)\b/i.test(lower),
    skills: /\b(skills|technical skills|core competencies|technologies|tech stack)\b/i.test(lower),
    education: /\b(education|academic|university|college|bachelor|master|b\.sc|m\.sc|b\.tech|m\.tech)\b/i.test(lower)
  };

  const total = Object.keys(checks).length;
  const passed = Object.values(checks).filter(Boolean).length;
  return {
    checks,
    passed,
    total,
    score: Math.round((passed / total) * 100)
  };
}

/**
 * Evaluate measurable impact (numbers, percentages, currency) and action verbs.
 */
function evaluateImpact(resumeText) {
  const metricMatches = resumeText.match(/(\d+(?:\.\d+)?%|\$\d[\d,.]*[kmb]?|\b\d{1,4}\+\b|\b\d+x\b)/gi) || [];
  const lower = resumeText.toLowerCase();
  const matchedVerbs = ACTION_VERBS.filter((verb) => new RegExp(`\\b${verb}\\b`, 'i').test(lower));

  const metricScore = Math.min(50, metricMatches.length * 10);
  const verbScore = Math.min(50, matchedVerbs.length * 5);
  return {
    metricCount: metricMatches.length,
    sampleMetrics: [...new Set(metricMatches)].slice(0, 8),
    actionVerbCount: matchedVerbs.length,
    sampleVerbs: matchedVerbs.slice(0, 10),
    score: Math.round(metricScore + verbScore)
  };
}

/**
 * Evaluate role/title alignment between the top of the JD and the resume.
 */
function evaluateRoleAlignment(resumeText, jobDescription, jobTitleInput) {
  const jdTitleSource = jobTitleInput && jobTitleInput.trim()
    ? jobTitleInput
    : jobDescription.split('\n').slice(0, 3).join(' ');

  const titleTokens = tokenize(jdTitleSource).filter((t) => !STOP_WORDS.has(t) && t.length >= 2);
  if (titleTokens.length === 0) {
    return { score: 70, matchedTitleTerms: [], missingTitleTerms: [] };
  }

  const resumeStems = new Set(tokenize(resumeText).map(stemToken));
  const matched = [];
  const missing = [];

  for (const t of [...new Set(titleTokens)].slice(0, 8)) {
    if (resumeStems.has(stemToken(t))) {
      matched.push(t);
    } else {
      missing.push(t);
    }
  }

  const ratio = matched.length / Math.max(1, matched.length + missing.length);
  return {
    score: Math.round(ratio * 100),
    matchedTitleTerms: matched,
    missingTitleTerms: missing
  };
}

/**
 * Evaluate readability, length, and bullet structure.
 */
function evaluateReadability(resumeText) {
  const words = resumeText.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lines = resumeText.split('\n').map((l) => l.trim()).filter(Boolean);
  const bulletLines = lines.filter((l) => /^([-•*]|\d+\.)\s+/.test(l)).length;

  let lengthScore = 100;
  let lengthFeedback = 'Optimal resume length for ATS parsing.';
  if (wordCount < 200) {
    lengthScore = 45;
    lengthFeedback = 'Resume is too short (< 200 words). Add more detail on projects, impact, and skills.';
  } else if (wordCount < 350) {
    lengthScore = 75;
    lengthFeedback = 'Resume is slightly brief. Aim for 400–850 words for strong keyword coverage.';
  } else if (wordCount > 1200) {
    lengthScore = 70;
    lengthFeedback = 'Resume is quite long (> 1,200 words). Tighten bullets to keep the most relevant experience prominent.';
  }

  const bulletScore = bulletLines >= 6 ? 100 : Math.min(100, bulletLines * 16);
  const score = Math.round(lengthScore * 0.65 + bulletScore * 0.35);

  return {
    wordCount,
    lineCount: lines.length,
    bulletLines,
    lengthFeedback,
    score
  };
}

/**
 * Main ATS scoring function.
 * @param {string} resumeText
 * @param {string} jobDescription
 * @param {{ jobTitle?: string }} [options]
 */
function analyzeATS(resumeText, jobDescription, options = {}) {
  const cleanResume = String(resumeText || '').trim();
  const cleanJD = String(jobDescription || '').trim();

  if (!cleanResume) {
    throw new Error('Resume text is empty. Please upload a readable PDF/DOCX/TXT or paste your resume.');
  }
  if (!cleanJD) {
    throw new Error('Job description is empty. Please paste the target job description.');
  }

  const normResume = normalizeText(cleanResume);
  const resumeTokens = tokenize(cleanResume);
  const resumeStemSet = new Set(resumeTokens.map(stemToken));

  const jdKeywords = extractJobKeywords(cleanJD);
  const matchedKeywords = [];
  const missingKeywords = [];

  let earnedWeight = 0;
  let totalWeight = 0;

  for (const item of jdKeywords) {
    totalWeight += item.score;
    const isPhrase = item.term.includes(' ') || /[+#.]/.test(item.term);
    const matched = isPhrase
      ? containsPhrase(normResume, item.term)
      : resumeStemSet.has(item.stem) || containsPhrase(normResume, item.term);

    if (matched) {
      earnedWeight += item.score;
      matchedKeywords.push(item.term);
    } else {
      missingKeywords.push(item.term);
    }
  }

  const keywordScore = totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 0;
  const roleAlignment = evaluateRoleAlignment(cleanResume, cleanJD, options.jobTitle);
  const sections = evaluateSections(cleanResume);
  const impact = evaluateImpact(cleanResume);
  const readability = evaluateReadability(cleanResume);

  // Weighted ATS score
  const overallScore = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        keywordScore * 0.45 +
        roleAlignment.score * 0.15 +
        sections.score * 0.15 +
        impact.score * 0.15 +
        readability.score * 0.10
      )
    )
  );

  let grade = 'Low Match';
  if (overallScore >= 80) grade = 'Strong Match';
  else if (overallScore >= 65) grade = 'Good Match';
  else if (overallScore >= 45) grade = 'Needs Tailoring';

  const actionableTips = [];
  if (missingKeywords.length > 0) {
    actionableTips.push(
      `Add high-priority missing keywords naturally into your Skills or Experience bullets: ${missingKeywords.slice(0, 8).join(', ')}.`
    );
  }
  if (roleAlignment.missingTitleTerms.length > 0) {
    actionableTips.push(
      `Align your headline/summary with the target role terms: ${roleAlignment.missingTitleTerms.join(', ')}.`
    );
  }
  if (!sections.checks.summary) {
    actionableTips.push('Add a 2–3 line Professional Summary at the top tailored to this role.');
  }
  if (!sections.checks.skills) {
    actionableTips.push('Include a dedicated "Skills" section with comma-separated keywords for clean ATS parsing.');
  }
  if (!sections.checks.linkedinOrPortfolio) {
    actionableTips.push('Include your LinkedIn profile URL (or GitHub/portfolio) in the header.');
  }
  if (impact.metricCount < 3) {
    actionableTips.push('Quantify at least 3–5 achievements with numbers, percentages, or scale (e.g., "Reduced latency by 35%").');
  }
  if (impact.actionVerbCount < 5) {
    actionableTips.push('Start experience bullets with strong action verbs (e.g., Built, Architected, Automated, Improved).');
  }
  if (readability.bulletLines < 5) {
    actionableTips.push('Use concise bullet points instead of long paragraphs so recruiters and ATS parsers scan faster.');
  }
  if (readability.wordCount < 350 || readability.wordCount > 1200) {
    actionableTips.push(readability.lengthFeedback);
  }

  const scoreDeductions = buildScoreDeductions({
    keywordScore,
    missingKeywords,
    roleAlignment,
    sections,
    impact,
    readability
  });

  const claudePrompt = buildClaudePrompt({
    resumeText: cleanResume,
    jobDescription: cleanJD,
    jobTitle: options.jobTitle,
    company: options.company,
    overallScore,
    grade,
    missingKeywords,
    scoreDeductions
  });

  return {
    overallScore,
    grade,
    breakdown: {
      keywordMatch: { score: keywordScore, weight: 45, label: 'Keyword & Skill Match' },
      roleAlignment: { score: roleAlignment.score, weight: 15, label: 'Role & Title Alignment' },
      sectionCompleteness: { score: sections.score, weight: 15, label: 'ATS Sections & Contact' },
      measurableImpact: { score: impact.score, weight: 15, label: 'Metrics & Action Verbs' },
      readability: { score: readability.score, weight: 10, label: 'Formatting & Length' }
    },
    matchedKeywords,
    missingKeywords,
    sections: sections.checks,
    impact: {
      metricCount: impact.metricCount,
      sampleMetrics: impact.sampleMetrics,
      actionVerbCount: impact.actionVerbCount,
      sampleVerbs: impact.sampleVerbs
    },
    resumeStats: {
      wordCount: readability.wordCount,
      bulletLines: readability.bulletLines,
      lengthFeedback: readability.lengthFeedback
    },
    scoreDeductions,
    claudePrompt,
    actionableTips
  };
}

/**
 * Explain exactly why points were deducted and where each mistake is in the resume.
 */
function buildScoreDeductions({ keywordScore, missingKeywords, roleAlignment, sections, impact, readability }) {
  const deductions = [];

  const keywordLoss = Math.round((100 - keywordScore) * 0.45);
  if (keywordLoss > 0 && missingKeywords.length > 0) {
    deductions.push({
      category: 'Keyword & Skill Match',
      pointsLost: keywordLoss,
      where: 'Skills Section & Experience Bullets',
      mistake: `${missingKeywords.length} job-description keywords are missing from your resume (e.g., ${missingKeywords.slice(0, 8).join(', ')}).`,
      fix: `Add the relevant missing skills you actually know into your Skills list and weave them into 2–3 Experience bullet points.`
    });
  }

  const roleLoss = Math.round((100 - roleAlignment.score) * 0.15);
  if (roleLoss > 0 && roleAlignment.missingTitleTerms.length > 0) {
    deductions.push({
      category: 'Role & Title Alignment',
      pointsLost: roleLoss,
      where: 'Resume Headline / Top Summary',
      mistake: `Your resume header or summary does not match key target role words: ${roleAlignment.missingTitleTerms.join(', ')}.`,
      fix: `Update your resume title/headline and first summary sentence to reflect the exact target role terminology.`
    });
  }

  const sectionLoss = Math.round((100 - sections.score) * 0.15);
  if (sectionLoss > 0) {
    const missingSections = [];
    if (!sections.checks.email) missingSections.push('Email');
    if (!sections.checks.phone) missingSections.push('Phone');
    if (!sections.checks.linkedinOrPortfolio) missingSections.push('LinkedIn/GitHub URL');
    if (!sections.checks.summary) missingSections.push('Summary');
    if (!sections.checks.experience) missingSections.push('Experience');
    if (!sections.checks.skills) missingSections.push('Skills');
    if (!sections.checks.education) missingSections.push('Education');

    deductions.push({
      category: 'ATS Sections & Contact',
      pointsLost: sectionLoss,
      where: 'Header & Section Headings',
      mistake: `Missing or non-standard ATS headings/contact fields: ${missingSections.join(', ')}.`,
      fix: `Use standard ATS headings ("Summary", "Experience", "Skills", "Education") and include Email, Phone, and LinkedIn URL in plain text.`
    });
  }

  const impactLoss = Math.round((100 - impact.score) * 0.15);
  if (impactLoss > 0) {
    const reasons = [];
    if (impact.metricCount < 5) reasons.push(`only ${impact.metricCount} quantified metric(s) found (aim for 5+)`);
    if (impact.actionVerbCount < 10) reasons.push(`only ${impact.actionVerbCount} strong action verb(s) found (aim for 10+)`);
    deductions.push({
      category: 'Metrics & Action Verbs',
      pointsLost: impactLoss,
      where: 'Experience & Project Bullet Points',
      mistake: `Weak impact phrasing: ${reasons.join(' and ')}.`,
      fix: `Rewrite experience bullets using the "Action Verb + What You Built + Measurable Result (%, $, time saved, scale)" formula.`
    });
  }

  const readabilityLoss = Math.round((100 - readability.score) * 0.10);
  if (readabilityLoss > 0) {
    const reasons = [];
    if (readability.wordCount < 350 || readability.wordCount > 1200) reasons.push(readability.lengthFeedback);
    if (readability.bulletLines < 6) reasons.push(`only ${readability.bulletLines} bullet lines detected (use concise bullets instead of paragraphs)`);
    deductions.push({
      category: 'Formatting & Length',
      pointsLost: readabilityLoss,
      where: 'Overall Resume Structure',
      mistake: reasons.join(' '),
      fix: `Format each role with 3–5 concise bullet points and keep total length between 400 and 850 words.`
    });
  }

  return deductions.sort((a, b) => b.pointsLost - a.pointsLost);
}

/**
 * Generate a ready-to-copy Claude AI prompt listing exact mistakes and where to fix them.
 */
function buildClaudePrompt({
  resumeText,
  jobDescription,
  jobTitle,
  company,
  overallScore,
  grade,
  missingKeywords,
  scoreDeductions
}) {
  const roleLabel = [jobTitle, company].filter(Boolean).join(' at ') || 'the target role';
  const mistakeLines = scoreDeductions.length
    ? scoreDeductions
        .map(
          (d, i) =>
            `${i + 1}. [-${d.pointsLost} pts] ${d.where} (${d.category}): ${d.mistake} -> Fix: ${d.fix}`
        )
        .join('\n')
    : 'No major structural deductions; focus on sharpening impact and tailoring phrasing.';

  const missingList = missingKeywords.length ? missingKeywords.slice(0, 15).join(', ') : 'None';

  return `You are an expert ATS Resume Writer and Technical Recruiter.
I am applying for ${roleLabel}. My current resume scored ${overallScore}/100 (${grade}) on an ATS check.

Below are the EXACT mistakes and point deductions found in my resume and WHERE they occurred:
${mistakeLines}

Missing high-priority keywords from the Job Description:
${missingList}

Please update my resume to fix ONLY these weak areas for this specific job description:
1. Keep all my real job titles, companies, dates, and education 100% truthful (do NOT invent fake experience or fake skills).
2. Fix the exact mistakes listed above in their respective sections (Headline/Summary, Skills, Experience bullets, Formatting).
3. Naturally integrate the missing keywords that fit my actual background.
4. Rewrite weak Experience bullets using "Strong Action Verb + Technical Scope + Quantified Result".
5. Output the complete, ATS-friendly updated resume as **ready-to-compile Overleaf LaTeX code** inside a single \`\`\`latex code block:
   - Use a clean, professional single-column layout (\`\\documentclass[letterpaper,10.5pt]{article}\`) with standard Overleaf packages (\`geometry\`, \`titlesec\`, \`enumitem\`, \`hyperref\`, \`tabularx\` if needed) — NO multi-column sidebars, NO icons/images, NO custom fonts that break ATS PDF parsers.
   - Properly escape all LaTeX special characters (\`&\`, \`%\`, \`$\`, \`#\`, \`_\`) so it compiles in Overleaf with zero errors and fits cleanly on 1–2 pages ready to download as a PDF.
   - Use standard ATS section headings: Summary, Technical Skills, Experience, Projects, Education.
6. After the LaTeX code block, provide a short summary of what you changed and why.

--- MY CURRENT RESUME ---
${resumeText}

--- TARGET JOB DESCRIPTION ---
${jobDescription}`;
}

module.exports = { analyzeATS };
