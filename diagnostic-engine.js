/* ═══════════════════════════════════════════════════════════════
   NEXARISE — DIAGNOSTIC ENGINE v1.0
   • Central data collector, completeness evaluator & AI generator
   ═══════════════════════════════════════════════════════════════ */

'use strict';

const DiagnosticEngine = (() => {

  const GEMINI_API_KEY = 'AIzaSyC-iEceNhSZ-h1O_4KRDJvai-43dePmP7Y';
  const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${GEMINI_API_KEY}`;

  // ── Helpers ──
  const getSession = () => JSON.parse(localStorage.getItem('nx_session') || 'null');
  const getSupplementaryAnswers = (email) => {
    const all = JSON.parse(localStorage.getItem('nx_supplementary_answers') || '{}');
    return all[email] || null;
  };
  const saveSupplementaryAnswers = (email, answers) => {
    const all = JSON.parse(localStorage.getItem('nx_supplementary_answers') || '{}');
    all[email] = answers;
    localStorage.setItem('nx_supplementary_answers', JSON.stringify(all));
  };

  // ── Calculate profile completeness score (0-100) ──
  const calculateCompleteness = () => {
    const session = getSession();
    if (!session) return 0;
    const email = session.email;

    let score = 0;
    const details = {
      cv: false,
      onboarding: false,
      cv_analyzer: false,
      gap_analysis: false,
      mock_interview: false,
      company_interview: false,
      skill_assessment: false,
      supplementary: false
    };

    // 1. CV builder (nexaCV) - 20%
    const cv = JSON.parse(localStorage.getItem('nexaCV') || 'null');
    if (cv && (cv.fn || cv.ln) && (cv.skills && cv.skills.length > 0)) {
      score += 20;
      details.cv = true;
    }

    // 2. Onboarding data (nx_onboarding_data or nx_profile_data) - 10%
    const onboarding = JSON.parse(localStorage.getItem('nx_onboarding_data') || 'null');
    const profile = JSON.parse(localStorage.getItem('nx_profile_data') || 'null');
    if ((onboarding && onboarding.targetRole) || (profile && profile.targetRole)) {
      score += 10;
      details.onboarding = true;
    }

    // 3. Past tools saved modules (nx_career_data)
    const career = JSON.parse(localStorage.getItem('nx_career_data') || '{}');
    
    // CV Analyzer (Module 2) - 10%
    if (career.module2) {
      score += 10;
      details.cv_analyzer = true;
    }
    // Gap Analysis (Module 4) - 10%
    if (career.module4) {
      score += 10;
      details.gap_analysis = true;
    }
    // General Mock Interview (Module 6) - 15%
    if (career.module6) {
      score += 15;
      details.mock_interview = true;
    }
    // Company Interview (Module 5) - 15%
    if (career.module5) {
      score += 15;
      details.company_interview = true;
    }
    // Skill Assessment (Module 7) - 10%
    if (career.module7) {
      score += 10;
      details.skill_assessment = true;
    }

    // 4. Supplementary psychological/behavioral questions - 10%
    const supp = getSupplementaryAnswers(email);
    if (supp && Object.keys(supp).length >= 10) { // check if they answered most questions
      score += 10;
      details.supplementary = true;
    }

    return { score, details };
  };

  // ── Collect all data from localStorage ──
  const collectAllData = () => {
    const session = getSession();
    if (!session) return null;
    const email = session.email;

    const cv = JSON.parse(localStorage.getItem('nexaCV') || 'null');
    const career = JSON.parse(localStorage.getItem('nx_career_data') || '{}');
    const onboarding = JSON.parse(localStorage.getItem('nx_onboarding_data') || 'null');
    const profile = JSON.parse(localStorage.getItem('nx_profile_data') || 'null');
    const supp = getSupplementaryAnswers(email);

    // Filter tool submissions for current user
    const submissions = JSON.parse(localStorage.getItem('nx_tool_submissions') || '[]');
    const userSubmissions = submissions.filter(s => s.userEmail === email);

    return {
      session,
      cv,
      career,
      onboarding: onboarding || profile,
      supplementary: supp,
      submissionsCount: userSubmissions.length,
      recentSubmissions: userSubmissions.slice(-5) // last 5 submissions
    };
  };

  // ── Gemini API client ──
  const fetchAI = async (promptText) => {
    // Check tokens before calling
    if (typeof NexaTokens !== 'undefined') {
      if (!NexaTokens.check('diagnostic_report')) {
        throw new Error('TOKEN_LIMIT');
      }
    }

    try {
      const payload = {
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: { responseMimeType: "application/json" }
      };

      const res = await fetch(GEMINI_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (data.error) {
        throw new Error(`API Error ${data.error.code}: ${data.error.message}`);
      }
      if (!data.candidates || !data.candidates[0]) {
        throw new Error("No candidates returned from Gemini API.");
      }
      
      const text = data.candidates[0].content.parts[0].text;
      
      // Consume tokens on success
      if (typeof NexaTokens !== 'undefined') {
        NexaTokens.consume('diagnostic_report');
      }
      return text;

    } catch (geminiError) {
      if (geminiError.message === 'TOKEN_LIMIT') throw geminiError;
      console.warn("Gemini API call failed, falling back to DeepSeek: ", geminiError);

      try {
        const res = await fetch('https://api.deepseek.com/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer sk-f848439efe7943c0801343d0e9de4def'
          },
          body: JSON.stringify({
            model: 'deepseek-chat',
            messages: [
              { role: 'system', content: 'You are a senior career advisory agent. Return the requested JSON content.' },
              { role: 'user', content: promptText + "\nResponse must be valid JSON." }
            ],
            temperature: 0.2,
            max_tokens: 2500
          })
        });

        if (!res.ok) {
          throw new Error(`DeepSeek HTTP Error ${res.status}`);
        }
        
        const data = await res.json();
        if (data.error) {
          throw new Error(`DeepSeek API Error: ${data.error.message}`);
        }

        const text = data.choices[0].message.content;
        
        if (typeof NexaTokens !== 'undefined') {
          NexaTokens.consume('diagnostic_report');
        }
        return text;

      } catch (deepseekError) {
        console.error("DeepSeek API call also failed: ", deepseekError);
        throw new Error(`AI Engines both failed:\nGemini: ${geminiError.message}\nDeepSeek: ${deepseekError.message}`);
      }
    }
  };

  // ── Save report to LocalStorage ──
  const saveReport = (email, report) => {
    const all = JSON.parse(localStorage.getItem('nx_diagnostic_reports') || '{}');
    all[email] = {
      report,
      generatedAt: new Date().toISOString(),
      completenessScore: report.completenessScore || 0
    };
    localStorage.setItem('nx_diagnostic_reports', JSON.stringify(all));

    // Also register in nx_tool_submissions for general visibility
    const session = getSession();
    const submissions = JSON.parse(localStorage.getItem('nx_tool_submissions') || '[]');
    
    // Remove old diagnostic report submissions for this user to avoid clutter
    const filteredSubmissions = submissions.filter(s => !(s.userEmail === email && s.tool === 'diagnostic-report'));
    
    filteredSubmissions.push({
      id: 'diag_' + Date.now().toString(),
      tool: 'diagnostic-report',
      userName: session ? session.name : 'Unknown User',
      userEmail: email,
      timestamp: new Date().toISOString(),
      cvText: JSON.stringify(report, null, 2),
      fileName: 'NexaRise Diagnostic & Strategic Report',
      report: {
        score: report.completenessScore || 0,
        strengths: report.swotAnalysis ? report.swotAnalysis.strengths : [],
        weaknesses: report.swotAnalysis ? report.swotAnalysis.weaknesses : [],
        improvements: report.recommendations && report.recommendations.developmentPlan && report.recommendations.developmentPlan.shortTerm 
          ? report.recommendations.developmentPlan.shortTerm.map(t => t.action) 
          : ['Engage in platform modules to expand career metrics']
      }
    });

    localStorage.setItem('nx_tool_submissions', JSON.stringify(filteredSubmissions));
  };

  // ── Retrieve report from LocalStorage ──
  const getSavedReport = (email) => {
    const all = JSON.parse(localStorage.getItem('nx_diagnostic_reports') || '{}');
    return all[email] || null;
  };

  // ── Clear user report ──
  const clearReport = (email) => {
    const all = JSON.parse(localStorage.getItem('nx_diagnostic_reports') || '{}');
    delete all[email];
    localStorage.setItem('nx_diagnostic_reports', JSON.stringify(all));
  };

  // ── Generate report via Gemini API ──
  const generateReport = async (answers) => {
    const session = getSession();
    if (!session) throw new Error("No active user session.");
    const email = session.email;

    // Save supplementary answers first
    if (answers) {
      saveSupplementaryAnswers(email, answers);
    }

    const aggregatedData = collectAllData();
    const completeness = calculateCompleteness();

    // Build the prompt
    const prompt = `You are a world-class HR Director, Clinical Career Psychologist, Technical Advisory Expert, and Executive Career Strategist.
Your goal is to analyze the candidate's complete portfolio data from the NexaRise platform and generate an extremely professional, comprehensive, and detailed Career Diagnostic Report.

Candidate Name: ${aggregatedData.session.name}
Candidate Email: ${aggregatedData.session.email}
Profile Completeness Score: ${completeness.score}%

--- PLATFORM DATA COLLECTED ---

1. CV Details:
${JSON.stringify(aggregatedData.cv, null, 2)}

2. Onboarding Preferences & Target Role:
${JSON.stringify(aggregatedData.onboarding, null, 2)}

3. Completed Platform Tool Modules & Outputs:
${JSON.stringify(aggregatedData.career, null, 2)}

4. Supplementary Behavioral & Psycho-Social Answers:
${JSON.stringify(aggregatedData.supplementary, null, 2)}

5. Recent Tool Submissions Meta:
${JSON.stringify(aggregatedData.recentSubmissions, null, 2)}

--- GOAL ---
Synthesize all of this data. Write an executive-level diagnostic report that evaluates the candidate from 4 key standpoints:
- Technical/Functional (Hard skills, CV structure, ATS performance, skill assessments)
- Psychological/Behavioral (Stress management, motivators, work style, decision making)
- Social/Relational (Leadership capability, teamwork, communication style, conflict management)
- Strategic/Developmental (SWOT matrix, custom timeline milestones, certifications, job recommendations)

Your response must be a single, valid JSON object following the schema below. Do not wrap the JSON in markdown code blocks like \`\`\`json \`\`\`. Just return the raw JSON object.
Use the active interface language chosen by the candidate. Write the report content in Arabic if possible, or in English if the inputs are primary English, but ensure it is highly structured. Let's make it match the primary language of the candidate inputs: ${localStorage.getItem('nx_lang') || 'en'}.

JSON SCHEMA TO STICK TO EXACTLY:
{
  "reportId": "${Date.now()}",
  "generatedAt": "${new Date().toISOString()}",
  "candidateProfile": {
    "name": "string",
    "title": "string",
    "experience": "string (summary of years and depth)",
    "education": "string",
    "location": "string",
    "skills": ["array of key skills"],
    "languages": ["array of languages"],
    "certifications": ["array of certifications"]
  },
  "completenessScore": ${completeness.score},
  "modulesCompleted": ${JSON.stringify(aggregatedData.career.completedModules || [])},
  "professionalAssessment": {
    "atsScore": number (evaluate CV quality and calculate/simulate an ATS score between 0 and 100),
    "interviewScore": number (evaluate mock interview or company interview performance between 0 and 100, default to 60 if none completed),
    "skillAssessmentScore": number (evaluate skill assessment score, default to 60 if none completed),
    "gapAnalysisScore": number (evaluate credibility and gap severity between 0 and 100, default to 70 if none),
    "overallProfessionalScore": number (average of above),
    "keyFindings": ["3-4 major findings about their technical/functional capability"]
  },
  "psychoBehavioral": {
    "workStyle": "string (detailed style, e.g. DISC profile style like dominant, influencer, steady, compliant)",
    "motivationDrivers": ["3 drivers, e.g. Autonomy, Technical excellence, Social impact"],
    "stressManagement": "string (evaluation of how they handle deadlines/stress based on answers)",
    "decisionMaking": "string (analytical, intuitive, collaborative, etc.)",
    "emotionalIntelligence": "string (low, moderate, high with brief explanation)",
    "personalityInsights": "string (detailed paragraph summarizing psycho-behavioral profile)"
  },
  "socialCompetencies": {
    "teamwork": number (score 1-10),
    "leadership": number (score 1-10),
    "communication": number (score 1-10),
    "conflictResolution": number (score 1-10),
    "adaptability": number (score 1-10),
    "presentationSkills": number (score 1-10)
  },
  "swotAnalysis": {
    "strengths": ["4 detailed bullets"],
    "weaknesses": ["4 detailed bullets"],
    "opportunities": ["4 detailed bullets related to market trends"],
    "threats": ["4 detailed bullets related to skill gaps or industry changes"]
  },
  "recommendations": {
    "matchingJobs": [
      { "title": "string", "matchPct": number (0-100), "reason": "string" },
      { "title": "string", "matchPct": number (0-100), "reason": "string" },
      { "title": "string", "matchPct": number (0-100), "reason": "string" }
    ],
    "recommendedTrainings": [
      { "title": "string", "priority": "high/medium/low", "reason": "string" },
      { "title": "string", "priority": "high/medium/low", "reason": "string" }
    ],
    "suggestedCertifications": ["3 relevant certifications"],
    "developmentPlan": {
      "shortTerm": [
        { "action": "string", "timeline": "1-3 months" },
        { "action": "string", "timeline": "1-3 months" }
      ],
      "mediumTerm": [
        { "action": "string", "timeline": "3-12 months" },
        { "action": "string", "timeline": "3-12 months" }
      ],
      "longTerm": [
        { "action": "string", "timeline": "1-3 years" },
        { "action": "string", "timeline": "1-3 years" }
      ]
    }
  },
  "careerPathMap": {
    "currentPosition": { "title": "string", "level": "string" },
    "suggestedPaths": [
      {
        "pathName": "string (e.g. Technical Specialist Route)",
        "steps": [
          { "title": "string", "timeline": "string", "skillsNeeded": ["array of strings"] },
          { "title": "string", "timeline": "string", "skillsNeeded": ["array of strings"] }
        ]
      },
      {
        "pathName": "string (e.g. Management/Leadership Route)",
        "steps": [
          { "title": "string", "timeline": "string", "skillsNeeded": ["array of strings"] },
          { "title": "string", "timeline": "string", "skillsNeeded": ["array of strings"] }
        ]
      }
    ]
  },
  "executiveSummary": "string (Provide 3 rich paragraphs of deep advisory summary detailing the candidate's career health, potential, psychometric traits, and critical advice. Write in a highly encouraging yet authoritative expert tone.)"
}`;

    const rawResponse = await fetchAI(prompt);
    
    // Parse response
    let jsonStr = rawResponse.replace(/```json/g, '').replace(/```/g, '').trim();
    const reportData = JSON.parse(jsonStr);
    
    // Save report
    saveReport(email, reportData);
    
    return reportData;
  };

  return {
    calculateCompleteness,
    collectAllData,
    generateReport,
    getSavedReport,
    getSupplementaryAnswers,
    saveSupplementaryAnswers,
    clearReport
  };

})();

// Export globally
if (typeof module !== 'undefined' && module.exports) {
  module.exports = DiagnosticEngine;
} else {
  window.DiagnosticEngine = DiagnosticEngine;
}
