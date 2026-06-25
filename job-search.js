'use strict';
/* ═══════════════════════════════════════════════════════════════
   NEXARISE — AI RECRUITER JOB SEARCH ENGINE v1.1
   • Google Search Grounding via Gemini 2.0 Flash (Real Vacancies)
   • Alternative AI recruitment model via DeepSeek
   • Clickable real-world application links (LinkedIn, Indeed, etc.)
   • Cross-integrates with Mock Interviews and Motivation Letters
   ═══════════════════════════════════════════════════════════════ */

const JobSearchEngine = (() => {

  const DS_KEY  = 'sk-f848439efe7943c0801343d0e9de4def';
  const DS_URL  = 'https://api.deepseek.com/chat/completions';
  const GM_BASE = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  let S = {
    method: 'gemini',
    gemKey: '',
  };

  const loadKeys = () => {
    S.gemKey = localStorage.getItem('nx_gemini_key') || '';
    const gk = $('jsGeminiKey');
    if (gk && S.gemKey) gk.value = S.gemKey;
  };

  const saveKey = (key) => {
    if (key) {
      S.gemKey = key;
      localStorage.setItem('nx_gemini_key', key);
      // Synchronize with Smart Library key field
      const lgk = $('libGeminiKey');
      if (lgk) lgk.value = key;
    }
  };

  /* ── REAL-TIME GOOGLE SEARCH VIA GEMINI ── */
  const genGeminiSearch = async (prompt, key) => {
    const url = `${GM_BASE}?key=${key}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        tools: [{ googleSearch: {} }], // Enable Real-Time Google Search Grounding!
        generationConfig: {
          temperature: 0.15,
          responseMimeType: "application/json",
          responseSchema: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                title: { type: "STRING" },
                company: { type: "STRING" },
                location: { type: "STRING" },
                salary: { type: "STRING" },
                type: { type: "STRING" },
                description: { type: "STRING" },
                requirements: { type: "ARRAY", items: { type: "STRING" } },
                skillsNeeded: { type: "ARRAY", items: { type: "STRING" } },
                applyUrl: { type: "STRING" },
                companyLogo: { type: "STRING" }
              },
              required: ["title", "company", "location", "salary", "type", "description", "requirements", "skillsNeeded", "applyUrl"]
            }
          }
        }
      })
    });
    
    const d = await response.json();
    if (d.error) throw new Error(d.error.message || 'Gemini error');
    return d.candidates?.[0]?.content?.parts?.[0]?.text || '';
  };

  /* ── AI ACCURATE GENERATION VIA DEEPSEEK ── */
  const genDeepSeekSearch = async (prompt) => {
    const response = await fetch(DS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + DS_KEY },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { 
            role: 'system', 
            content: 'You are a professional recruiting database. Search and match active vacancies. Return strictly a valid JSON array of 5 jobs. Properties: "title", "company", "location", "salary", "type", "description", "requirements" (array of 3), "skillsNeeded" (array of 3), "applyUrl" (placeholder or realistic link), "companyLogo" (emoji).' 
          },
          { role: 'user', content: prompt }
        ],
        max_tokens: 2200,
        temperature: 0.7
      })
    });
    const d = await response.json();
    if (d.error) throw new Error(d.error.message || 'DeepSeek error');
    return d.choices?.[0]?.message?.content || '';
  };

  return {
    open() {
      const overlay = $('jobSearchOverlay');
      if (overlay) overlay.classList.add('show');
      loadKeys();
      this.setMethod(S.method);
    },

    close() {
      $('jobSearchOverlay')?.classList.remove('show');
    },

    setMethod(m) {
      S.method = m;
      const gRadio = $('jsMethodGemini');
      const dRadio = $('jsMethodDeepseek');
      if (gRadio) gRadio.checked = m === 'gemini';
      if (dRadio) dRadio.checked = m === 'deepseek';

      // Toggle active states on custom parent cards
      document.querySelectorAll('input[name="jsMethod"]').forEach(rad => {
        const card = rad.closest('.lib-provider-card');
        if (card) {
          card.style.borderColor = rad.checked ? 'rgba(236,72,153,.5)' : 'rgba(255,255,255,.08)';
          card.style.background = rad.checked ? 'rgba(236,72,153,.07)' : 'rgba(255,255,255,.02)';
        }
      });

      const kr = $('jsKeyRow');
      if (kr) kr.style.display = m === 'gemini' ? 'block' : 'none';
    },

    async search() {
      const query = $('jsQuery')?.value?.trim();
      const location = $('jsLocation')?.value?.trim() || 'Remote';
      const level = $('jsLevel')?.value || 'All Levels';

      if (!query) {
        alert('⚠️ Please enter a job title or keyword!');
        return;
      }

      if (typeof NexaTokens !== 'undefined') {
        if (!NexaTokens.check('job_search')) {
          return;
        }
        NexaTokens.consume('job_search');
      }

      const gemKey = $('jsGeminiKey')?.value?.trim() || S.gemKey;
      if (S.method === 'gemini' && !gemKey) {
        alert('⚠️ Real-time Google Search requires a Gemini API Key. Please enter your key on the right!');
        return;
      }

      const btn = $('jsSearchBtn');
      const loader = $('jsLoader');
      const results = $('jsResultsList');

      if (btn) btn.disabled = true;
      if (loader) {
        loader.style.display = 'block';
        const ptext = loader.querySelector('div:last-child');
        if (ptext) {
          ptext.textContent = S.method === 'gemini' 
            ? `🌐 Querying Google Search & Grounding active vacancies for "${query}"…`
            : `🤖 Querying AI recruitment model for matched vacancies…`;
        }
      }
      if (results) results.style.display = 'none';

      try {
        const prompt = `Search the live web for active and real-world job vacancies matching the following query:
Job Title/Keywords: "${query}"
Location: "${location}"
Experience Level: "${level}"

Find 5 active job openings. Return ONLY a valid JSON array of objects. Do not include markdown ticks. Keep the properties exactly matching:
- title: exact job title
- company: real hiring company name
- location: exact work location
- salary: realistic salary range or "Competitive"
- type: Full-time/Part-time/Contract/Remote
- description: 2-sentence summary of the active opening
- requirements: array of 3 key qualifications/skills
- skillsNeeded: array of 3 short technical keywords
- applyUrl: actual live URL (e.g. LinkedIn job link, Indeed job link, or company career page link found during search)
- companyLogo: a single relevant emoji (e.g. "💻" for tech, "📊" for finance)`;

        let rawJSON = '';
        if (S.method === 'gemini') {
          saveKey(gemKey);
          rawJSON = await genGeminiSearch(prompt, gemKey);
        } else {
          rawJSON = await genDeepSeekSearch(prompt);
        }

        const m = rawJSON.match(/\[[\s\S]+\]/);
        if (m) {
          const jobs = JSON.parse(m[0]);
          this.renderJobs(jobs);
        } else {
          throw new Error("Unable to parse structured job data.");
        }

      } catch (e) {
        alert('❌ Job search failed: ' + e.message);
        if (results) {
          results.innerHTML = `
            <div class="lib-empty">
              <span class="lib-empty-icon" style="color:#f87171">⚠️</span>
              <div class="lib-empty-title">Search Failed</div>
              <div class="lib-empty-sub">${esc(e.message || 'Unable to connect to search gateway. Please verify your API key.')}</div>
            </div>`;
          results.style.display = 'block';
        }
      } finally {
        if (btn) btn.disabled = false;
        if (loader) loader.style.display = 'none';
      }
    },

    renderJobs(jobs) {
      const results = $('jsResultsList');
      if (!results) return;

      if (!jobs.length) {
        results.innerHTML = `
          <div class="lib-empty">
            <span class="lib-empty-icon">🔍</span>
            <div class="lib-empty-title">No active vacancies found</div>
            <div class="lib-empty-sub">We couldn't find any active listings on the web. Try expanding your search queries.</div>
          </div>`;
        results.style.display = 'block';
        return;
      }

      results.innerHTML = jobs.map(j => {
        const reqs = (j.requirements || []).map(r => `<li style="padding: 3px 0 3px 14px; position: relative; font-size: .8rem; color: rgba(255,255,255,.75);"><span style="position: absolute; left: 0; color: #ec4899;">▸</span>${esc(r)}</li>`).join('');
        const skills = (j.skillsNeeded || []).map(s => `<span class="rec-skill" style="font-size: .65rem; font-weight: 600; padding: 3px 9px; border-radius: 6px; background: rgba(236,72,153,.08); color: rgba(236,72,153,.8); border: 1px solid rgba(236,72,153,.15); margin-right: 4px; margin-bottom: 4px; display: inline-block;">${esc(s)}</span>`).join('');
        
        const hash = j.company.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        const hue = hash % 360;
        const grad = `linear-gradient(135deg, hsl(${hue}, 70%, 60%), hsl(${(hue+40)%360}, 80%, 45%))`;

        const applyTarget = (j.applyUrl && j.applyUrl.startsWith('http')) ? j.applyUrl : '#';

        return `
          <div class="rec-card" style="margin: 0; background: rgba(255,255,255,.015); border-color: rgba(255,255,255,.06); padding: 24px; border-radius: 20px; transition: all .3s; display: flex; flex-direction: column; gap: 12px; border: 1px solid rgba(255,255,255,.06)">
            <div class="rec-top" style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;">
              <div class="rec-company" style="display: flex; align-items: center; gap: 12px;">
                <div class="rec-company-avatar" style="width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 1.15rem; font-weight: 800; color: #fff; box-shadow: 0 4px 16px rgba(0,0,0,.2); flex-shrink: 0; background: ${grad}">${j.companyLogo || '🏢'}</div>
                <div>
                  <div class="rec-company-name" style="font-size: .88rem; font-weight: 700; color: #fff;">${esc(j.company)}</div>
                  <div class="rec-company-sector" style="font-size: .75rem; color: #ec4899; font-weight: 700;">📍 ${esc(j.location)}</div>
                </div>
              </div>
              <span class="rec-badge format" style="font-size: .63rem; font-weight: 600; padding: 4px 10px; border-radius: 8px; background: rgba(236,72,153,.1); color: #ec4899; border: 1px solid rgba(236,72,153,.25)">${esc(j.type)}</span>
            </div>

            <div class="rec-title" style="font-size: 1.15rem; font-weight: 800; color: #fff; margin: 4px 0 0; letter-spacing: -.2px;">${esc(j.title)}</div>
            <div class="rec-desc" style="font-size: .82rem; color: rgba(255,255,255,.5); line-height: 1.7; margin-bottom: 4px;">${esc(j.description)}</div>
            <div style="font-size: .78rem; color: #10b981; font-weight: 600;">💰 Salary: ${esc(j.salary)}</div>

            <div class="rec-reasons" style="background: rgba(255,255,255,.02); border: 1px solid rgba(255,255,255,.05); border-radius: 12px; padding: 12px 14px;">
              <div class="rec-reasons-title" style="font-size: .62rem; font-weight: 700; color: rgba(255,255,255,.4); text-transform: uppercase; letter-spacing: .8px; margin-bottom: 8px;">Key Requirements</div>
              <ul style="list-style: none; padding: 0; margin: 4px 0; display: flex; flex-direction: column; gap: 4px;">
                ${reqs}
              </ul>
            </div>

            <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,.05); margin-top: 4px;">
              <div class="rec-skills" style="margin: 0; display: flex; flex-wrap: wrap; gap: 4px;">${skills}</div>
              
              <div style="display: flex; gap: 8px;">
                <button class="rec-btn email" onclick="JOB_SEARCH.prepareInterview('${esc(j.company)}', '${esc(j.title)}')" style="font-size: .7rem; font-weight: 700; padding: 7px 15px; border-radius: 10px; cursor: pointer; transition: all .3s; background: rgba(167,139,250,.1); color: #c4b5fd; border: 1px solid rgba(167,139,250,.2);">
                  🎤 Prep Interview
                </button>
                <button class="rec-btn web" onclick="JOB_SEARCH.tailorResume('${esc(j.title)}', '${esc(j.description)}')" style="font-size: .7rem; font-weight: 700; padding: 7px 15px; border-radius: 10px; cursor: pointer; transition: all .3s; background: rgba(6,182,212,.1); color: #67e8f9; border: 1px solid rgba(6,182,212,.2);">
                  📝 Tailor CV
                </button>
                <button class="rec-btn phone" onclick="window.open('${esc(applyTarget)}', '_blank')" style="font-size: .7rem; font-weight: 700; padding: 7px 15px; border-radius: 10px; cursor: pointer; transition: all .3s; background: rgba(16,185,129,.1); color: #34d399; border: 1px solid rgba(16,185,129,.2);">
                  ⚡ Apply Online
                </button>
              </div>
            </div>
          </div>
        `;
      }).join('');

      results.style.display = 'block';
    },

    prepareInterview(company, title) {
      sessionStorage.setItem('nx_prep_company', company);
      sessionStorage.setItem('nx_prep_title', title);
      alert(`🎯 AI Recruiter prepared for ${company}!\nRedirecting you to the interview prep arena...`);
      window.location.href = 'company-interview.html';
    },

    tailorResume(title, desc) {
      sessionStorage.setItem('nx_tailor_title', title);
      sessionStorage.setItem('nx_tailor_desc', desc);
      alert(`📝 Target job profile loaded!\nRedirecting to Motivation Letter Generator...`);
      window.location.href = 'motivation-letter.html';
    }
  };

})();

window.JOB_SEARCH = JobSearchEngine;
