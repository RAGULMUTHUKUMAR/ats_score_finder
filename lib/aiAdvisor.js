'use strict';

const { GoogleGenAI } = require('@google/genai');

/**
 * Generates tailored resume improvements using Gemini API (optional).
 * @param {{ resumeText: string, jobDescription: string, atsResult: object, apiKey?: string }} params
 */
async function getAiSuggestions({ resumeText, jobDescription, atsResult, apiKey }) {
  const resolvedKey = (apiKey || process.env.GEMINI_API_KEY || '').trim();
  if (!resolvedKey) {
    return {
      available: false,
      reason: 'No Gemini API key provided. Enter a key in the UI or set GEMINI_API_KEY in your environment for AI rewrite suggestions.'
    };
  }

  try {
    const client = new GoogleGenAI({ apiKey: resolvedKey });
    const missingTop = (atsResult.missingKeywords || []).slice(0, 15).join(', ');

    const prompt = [
      'You are an expert technical recruiter and ATS resume coach.',
      'Analyze the candidate resume against the target job description and local ATS findings.',
      'Provide concise, high-impact, honest advice (never invent fake experience).',
      '',
      `Current Local ATS Score: ${atsResult.overallScore}/100 (${atsResult.grade})`,
      `Missing Keywords Detected: ${missingTop || 'None'}`,
      '',
      'Return a clean JSON object with exactly these keys:',
      '{',
      '  "tailoredSummary": "A 2-3 sentence tailored professional summary matching this JD",',
      '  "bulletRewrites": ["3-4 improved, quantified resume bullet examples based on their actual background"],',
      '  "keywordIntegration": ["3 specific places/ways to naturally add missing skills they likely have or should highlight"],',
      '  "recruiterVerdict": "2-sentence honest assessment of interview-call likelihood and top 1 fix",',
      '  "linkedinRecruiterNote": "Under 280 characters: punchy LinkedIn connection/DM note to the HR or hiring manager mentioning exact matching skills for this role",',
      '  "hrColdEmail": "Short 4-5 line HR cold email / Naukri message highlighting top matching experience and asking for an interview call"',
      '}',
      '',
      '--- RESUME ---',
      resumeText.slice(0, 6000),
      '',
      '--- JOB DESCRIPTION ---',
      jobDescription.slice(0, 5000)
    ].join('\n');

    const interaction = await client.interactions.create({
      model: 'gemini-helium',
      input: prompt
    });

    const rawText = (interaction.output_text || '').trim();
    // Extract JSON if wrapped in markdown fences
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        available: true,
        model: 'gemini-helium',
        data: parsed
      };
    }

    return {
      available: true,
      model: 'gemini-helium',
      data: {
        tailoredSummary: '',
        bulletRewrites: [],
        keywordIntegration: [],
        recruiterVerdict: rawText
      }
    };
  } catch (err) {
    return {
      available: false,
      reason: `Gemini AI request failed: ${err.message || 'Unknown error'}`
    };
  }
}

module.exports = { getAiSuggestions };
