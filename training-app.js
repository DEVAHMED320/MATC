const NxCareer = {
  saveModule(id, data) {
    const career = JSON.parse(localStorage.getItem('nx_career_data') || '{}');
    career['module' + id] = { ...data, savedAt: new Date().toISOString() };
    if (!career.completedModules) career.completedModules = [];
    if (!career.completedModules.includes(id)) career.completedModules.push(id);
    localStorage.setItem('nx_career_data', JSON.stringify(career));
  },
  getAll() { return JSON.parse(localStorage.getItem('nx_career_data') || '{}'); },
  isComplete(id) { return (this.getAll().completedModules || []).includes(id); },
  getModule(id) { return this.getAll()['module' + id] || null; },
  backToDashboard() {
    const fromDash = localStorage.getItem('nx_from_dashboard') === 'true';
    const s = JSON.parse(localStorage.getItem('nx_session') || 'null');
    const isPro = s?.plan === 'pro' || s?.plan === 'enterprise';
    if (fromDash || isPro) {
      localStorage.removeItem('nx_from_dashboard');
      window.location.href = 'pro-dashboard.html';
    } else {
      window.location.href = 'tools.html';
    }
  }
};

const GEMINI_API_KEY = 'AIzaSyC-iEceNhSZ-h1O_4KRDJvai-43dePmP7Y';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

let config={},syllabus=[],currentUnit=0,unitScores=[],totalExDone=0,totalExCount=0,chatHistory=[],activeCompetencies=[];

// Gamification & Voice & Pre-test global variables
let userXP = 0;
let userStreak = 1;
let unlockedBadges = [];
let pretestQuestions = [];
let currentPretestIndex = 0;
let pretestAnswers = [];
let activeRecognition = null;
let currentUtterance = null;

window.onload = () => {
  let baseCV = null, profileData = null, onboardingData = null;
  try { baseCV = JSON.parse(localStorage.getItem('nexaCV') || 'null'); } catch(e){}
  try { profileData = JSON.parse(localStorage.getItem('nx_profile_data') || 'null'); } catch(e){}
  try { onboardingData = JSON.parse(localStorage.getItem('nx_onboarding_data') || 'null'); } catch(e){}

  // Pre-fill values
  if (baseCV) {
    if (baseCV.jt) document.getElementById('i_topic').value = baseCV.jt;
  }
  if (profileData) {
    if (profileData.jobTitle) document.getElementById('i_topic').value = profileData.jobTitle;
  }
  if (onboardingData) {
    if (onboardingData.targetRole) document.getElementById('i_topic').value = onboardingData.targetRole;
    if (onboardingData.experienceLevel) {
      const lvl = onboardingData.experienceLevel.toLowerCase();
      if (lvl.includes('junior')) document.getElementById('i_level').value = 'Basic Knowledge';
      else if (lvl.includes('mid') || lvl.includes('inter')) document.getElementById('i_level').value = 'Intermediate';
      else if (lvl.includes('senior')) document.getElementById('i_level').value = 'Advanced';
      else if (lvl.includes('expert') || lvl.includes('lead')) document.getElementById('i_level').value = 'Expert (Refresh)';
    }
    if (onboardingData.industry) {
      const ind = onboardingData.industry.toLowerCase();
      if (ind.includes('software') || ind.includes('it') || ind.includes('tech') || ind.includes('web') || ind.includes('computer')) document.getElementById('i_domain').value = 'IT / Software Development';
      else if (ind.includes('safety') || ind.includes('qhse') || ind.includes('environment')) document.getElementById('i_domain').value = 'QHSE / Safety';
      else if (ind.includes('marketing') || ind.includes('digital') || ind.includes('pub')) document.getElementById('i_domain').value = 'Marketing / Digital';
      else if (ind.includes('finance') || ind.includes('bank') || ind.includes('account')) document.getElementById('i_domain').value = 'Finance / Accounting';
      else if (ind.includes('engineer') || ind.includes('industr') || ind.includes('manufactur')) document.getElementById('i_domain').value = 'Engineering / Industrial';
      else if (ind.includes('hr') || ind.includes('human')) document.getElementById('i_domain').value = 'Human Resources';
      else if (ind.includes('proj')) document.getElementById('i_domain').value = 'Project Management';
      else if (ind.includes('data') || ind.includes('ai') || ind.includes('intell')) document.getElementById('i_domain').value = 'Data Science / AI';
      else if (ind.includes('design') || ind.includes('ux') || ind.includes('ui') || ind.includes('creative')) document.getElementById('i_domain').value = 'Design / UX';
      else if (ind.includes('sale') || ind.includes('biz') || ind.includes('business')) document.getElementById('i_domain').value = 'Sales / Business Dev';
      else if (ind.includes('health') || ind.includes('medic') || ind.includes('care')) document.getElementById('i_domain').value = 'Healthcare';
      else if (ind.includes('educ') || ind.includes('teach') || ind.includes('school')) document.getElementById('i_domain').value = 'Education';
      else document.getElementById('i_domain').value = 'Other';
    }
  }

  // Auto set default training type if not selected
  if (!document.getElementById('i_type').value) {
    document.getElementById('i_type').value = 'mixed';
  }

  // Dynamic back button label
  const backBtn = document.getElementById('backBtn');
  const fromDash = localStorage.getItem('nx_from_dashboard') === 'true';
  const s = JSON.parse(localStorage.getItem('nx_session') || 'null');
  if (fromDash || s?.plan === 'pro' || s?.plan === 'enterprise') {
    if (backBtn) backBtn.innerHTML = '&#8592; Dashboard';
  }

  // Load Gamification stats
  try {
    userXP = parseInt(localStorage.getItem('nx_training_xp') || '0');
    unlockedBadges = JSON.parse(localStorage.getItem('nx_training_badges') || '[]');
    
    // Streak calculation
    const lastActiveStr = localStorage.getItem('nx_training_last_active');
    userStreak = parseInt(localStorage.getItem('nx_training_streak') || '1');
    if (lastActiveStr) {
      const lastActive = new Date(lastActiveStr);
      const today = new Date();
      lastActive.setHours(0,0,0,0);
      today.setHours(0,0,0,0);
      const diffTime = today - lastActive;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 1) {
        userStreak++;
        localStorage.setItem('nx_training_streak', userStreak);
        if (userStreak >= 3) {
          setTimeout(() => unlockBadge('streak_3'), 2000);
        }
      } else if (diffDays > 1) {
        userStreak = 1;
        localStorage.setItem('nx_training_streak', '1');
      }
    }
    localStorage.setItem('nx_training_last_active', new Date().toISOString());
  } catch(e) {
    console.error("Error loading gamification stats:", e);
  }

  // Update UI stats initially
  document.getElementById('sbXP').textContent = `${userXP} XP`;
  document.getElementById('sbStreak').textContent = `🔥 ${userStreak} Day${userStreak > 1 ? 's' : ''}`;
  renderBadges();

  // Check active training session
  checkActiveSession();
};

async function fetchAI(msgs, jsonMode=false, operationType=null){
  if (operationType && typeof NexaTokens !== 'undefined') {
    if (!NexaTokens.check(operationType)) {
      throw new Error('TOKEN_LIMIT');
    }
  }

  let prompt = "";
  msgs.forEach(m => {
    const role = m.role === 'system' ? 'SYSTEM' : m.role === 'user' ? 'USER' : 'AI';
    prompt += `[${role}]: ${m.content}\n\n`;
  });
  if (jsonMode) {
    prompt += "\nResponse must be valid JSON.";
  }

  try {
    const payload = {
      contents: [{ parts: [{ text: prompt }] }]
    };
    if (jsonMode) {
      payload.generationConfig = { responseMimeType: "application/json" };
    }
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
    if (operationType && typeof NexaTokens !== 'undefined') {
      NexaTokens.consume(operationType);
    }
    return text;
  } catch (geminiError) {
    if (geminiError.message === 'TOKEN_LIMIT') throw geminiError;
    console.warn("Gemini API call failed, falling back to DeepSeek: ", geminiError);

    try {
      const deepseekMsgs = msgs.map(m => {
        let role = m.role;
        if (role === 'model' || role === 'ai' || role === 'assistant') role = 'assistant';
        if (role === 'system') role = 'system';
        if (role === 'user') role = 'user';
        return { role: role, content: m.content };
      });
      if (jsonMode && deepseekMsgs.length > 0 && deepseekMsgs[0].role === 'system') {
        deepseekMsgs[0].content += "\nResponse must be valid JSON.";
      }
      const res = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json', 
          'Authorization': 'Bearer sk-f848439efe7943c0801343d0e9de4def' 
        },
        body: JSON.stringify({ 
          model: 'deepseek-chat', 
          messages: deepseekMsgs, 
          temperature: jsonMode ? 0.2 : 0.7, 
          max_tokens: 1500 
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
      if (operationType && typeof NexaTokens !== 'undefined') {
        NexaTokens.consume(operationType);
      }
      return text;
    } catch (deepseekError) {
      console.error("DeepSeek API call also failed: ", deepseekError);
      alert(`AI Error:\n- Gemini: ${geminiError.message}\n- DeepSeek: ${deepseekError.message}`);
      return null;
    }
  }
}

// Phase Indices:
// 0: phase0 (Setup)
// 1: phase0b (Pre-test)
// 2: phase1 (Syllabus)
// 3: phase2 (Unit Training)
// 4: phase3 (Report)
function setPhase(n){
  document.querySelectorAll('.phase').forEach((p,i)=>p.classList.toggle('active',i===n));
  if(n>=3) {
    const liveEl = document.getElementById('liveBadge');
    if (liveEl) liveEl.classList.add('active');
  } else {
    const liveEl = document.getElementById('liveBadge');
    if (liveEl) liveEl.classList.remove('active');
  }
}

function updateProgress(){
  const done=syllabus.filter(u=>u.completed).length;
  const pct=syllabus.length?Math.round(done/syllabus.length*100):0;
  document.getElementById('progVal').textContent=pct+'%';
  document.getElementById('progCircle').setAttribute('stroke-dashoffset',213.6*(1-pct/100));
  document.getElementById('sbUnit').textContent=done+'/'+syllabus.length;
  document.getElementById('sbExercises').textContent=totalExDone+'/'+totalExCount;
  const avg=unitScores.length?Math.round(unitScores.reduce((a,b)=>a+b,0)/unitScores.length):0;
  document.getElementById('sbScore').textContent=avg?avg+'/100':'—';
  
  if (activeCompetencies && activeCompetencies.length > 0) {
    document.getElementById('sbSkillsBox').style.display = 'block';
    const skillScores = [0, 0, 0, 0];
    const skillCounts = [0, 0, 0, 0];
    syllabus.forEach((u, i) => {
      const skillIdx = i % 4;
      if (u.completed && u.score !== null) {
        skillScores[skillIdx] += u.score;
        skillCounts[skillIdx]++;
      }
    });
    
    const skillProgressHTML = activeCompetencies.map((skillName, index) => {
      const score = skillCounts[index] > 0 ? Math.round(skillScores[index] / skillCounts[index]) : 0;
      return `<div class="skill-progress-row">
        <div class="skill-lbl-row">
          <span class="skill-lbl">${skillName}</span>
          <span class="skill-val font-bold cyan" style="color:#67e8f9">${score}%</span>
        </div>
        <div class="skill-bar-outer">
          <div class="skill-bar-inner" style="width: ${score}%"></div>
        </div>
      </div>`;
    }).join('');
    document.getElementById('sbSkills').innerHTML = skillProgressHTML;
  } else {
    document.getElementById('sbSkillsBox').style.display = 'none';
  }

  const box=document.getElementById('sbUnitsBox');box.style.display='block';
  document.getElementById('sbUnits').innerHTML=syllabus.map((u,i)=>{
    const cls=u.completed?'done':i===currentUnit?'active':'';
    return `<div class="sb-unit-item ${cls}"><div class="sb-unit-dot"></div>${u.title}</div>`;
  }).join('');
  
  updateTrainerAvatar();
}

// GENERATE TRAINING
async function generateTraining(){
  const domain=document.getElementById('i_domain').value;
  const topic=document.getElementById('i_topic').value.trim();
  const level=document.getElementById('i_level').value;
  const type=document.getElementById('i_type').value;
  const trainer=document.getElementById('i_trainer').value;
  if(!domain||!topic||!level||!type||!trainer)return alert('Please fill all required fields.');
  config={domain,topic,level,type,trainer,goals:document.getElementById('i_goals').value.trim()};
  document.getElementById('sbDomain').textContent=domain;
  document.getElementById('sbTopic').textContent=topic;
  document.getElementById('sbLevel').textContent=level;
  const typeNames={fundamentals:'Fundamentals',theoretical:'Theoretical',practical:'Practical',mixed:'Complete'};
  document.getElementById('sbType').textContent=typeNames[type]||type;
  document.getElementById('trainerStatus').textContent='Building your training program...';
  setPhase(2);
  document.getElementById('syllabusArea').innerHTML='<div class="loading-state"><span class="loader"></span><p>AI is designing your personalized training program...</p><p class="sub">This may take a moment — building modules, exercises, and assessments</p></div>';

  const typeInstr={fundamentals:'Focus on core concepts, definitions, and foundational theory. Keep it accessible.',theoretical:'Deep academic understanding with concepts, frameworks, methodologies, and theoretical models.',practical:'Hands-on applied training with code examples, real tools, step-by-step procedures, and practical workflows.',mixed:'Complete balanced training combining theory foundations with practical application and real examples.'};

  const prompt=[{role:'system',content:`You are an expert training architect. Create a professional training syllabus.
Domain: ${domain}. Topic: ${topic}. Level: ${level}. Type: ${type}.
${config.goals?'Goals: '+config.goals:''}
Training approach: ${typeInstr[type]}

Return ONLY valid JSON:
{
  "title":"Training program title",
  "description":"2-sentence program overview",
  "duration":"estimated total duration",
  "skills":["Skill 1", "Skill 2", "Skill 3", "Skill 4"],
  "units":[
    {
      "id":1,
      "title":"Unit title",
      "description":"What this unit covers",
      "topics":["topic1","topic2","topic3"],
      "duration":"estimated time",
      "exercises_count":2
    }
  ]
}
Create 4-6 units that progressively build knowledge. Each unit should have 2-3 exercises. Design exactly 4 key competencies/skills that will be developed in this training and return them in the "skills" field.`}];

  try {
    const r=await fetchAI(prompt,true,'ai_training');
    if(!r){document.getElementById('syllabusArea').innerHTML='<p style="color:#f87171">Error generating syllabus. Please try again.</p>';return;}
    try{
      const data=JSON.parse(r.replace(/```json/g,'').replace(/```/g,'').trim());
      syllabus=data.units.map(u=>({...u,completed:false,score:null,lessonContent:null,exercises:null}));
      activeCompetencies=data.skills || ["Theoretical Understanding", "Practical Execution", "Problem Solving", "Professional Ethics"];
      totalExCount=syllabus.reduce((a,u)=>a+u.exercises_count,0);
      
      // Unlock novice badge when program is successfully built
      unlockBadge('novice');
      
      // Check domain specific badges
      const lowerDomain = domain.toLowerCase();
      if (lowerDomain.includes('safety') || lowerDomain.includes('qhse')) {
        unlockBadge('safety_hero');
      } else if (lowerDomain.includes('finance') || lowerDomain.includes('account')) {
        unlockBadge('finance_guru');
      }
      
      saveSessionState();
      renderSyllabus(data);
    }catch(e){document.getElementById('syllabusArea').innerHTML='<p style="color:#f87171">Parse error. Retrying...</p>';setTimeout(generateTraining,1000);}
  } catch(tokenErr) {
    if (tokenErr.message === 'TOKEN_LIMIT') {
      setPhase(0);
      document.getElementById('syllabusArea').innerHTML='';
    } else {
      document.getElementById('syllabusArea').innerHTML='<p style="color:#f87171">Error generating syllabus. Please try again.</p>';
    }
  }
}

function renderSyllabus(data){
  document.getElementById('syllabusTitle').innerHTML=data.title;
  document.getElementById('syllabusSub').textContent=data.description;
  document.getElementById('syllabusStats').innerHTML=`
    <div class="sh-stat"><span>📚</span> ${syllabus.length} Units</div>
    <div class="sh-stat"><span>⏱</span> ${data.duration || 'Flexible'}</div>
    <div class="sh-stat"><span>✏️</span> ${totalExCount} Exercises</div>
    <div class="sh-stat"><span>🎓</span> Certificate</div>`;

  const colors=['#6366f1','#06b6d4','#f59e0b','#10b981','#ef4444','#a78bfa'];
  const icons=['📖','🔬','⚡','🎯','🏆','🚀'];
  
  let html='<div class="syllabus-timeline-path">';
  syllabus.forEach((u,i)=>{
    const c=colors[i%colors.length];
    const icon=icons[i%icons.length];
    const isCompleted = u.completed;
    const isActive = i === currentUnit;
    const isLocked = i > currentUnit;
    
    const statusBadge = isCompleted ? 'Completed' : isActive ? 'Active' : 'Locked';
    const itemClass = isCompleted ? 'completed' : isActive ? 'active' : 'locked';
    
    html+=`<div class="timeline-item ${itemClass}">
      <div class="timeline-node">
        <div class="timeline-dot">${isCompleted ? '✓' : i+1}</div>
        <div class="timeline-connector"></div>
      </div>
      <div class="timeline-content">
        <div class="timeline-content-top">
          <h4 class="timeline-title">${u.title}</h4>
          <span class="timeline-status-badge">${statusBadge}</span>
        </div>
        <p style="font-size:0.78rem; color:rgba(255,255,255,0.4); line-height:1.5; margin-bottom:8px;">${u.description}</p>
        <div class="syl-topics" style="display:flex; flex-wrap:wrap; gap:5px;">
          ${u.topics.map(t=>`<span class="syl-topic" style="border-color:${c}33; background:${c}0a; color:${c}aa; font-size:0.65rem; font-weight:600; padding:3px 10px; border-radius:6px; border:1px solid;">${t}</span>`).join('')}
        </div>
      </div>
    </div>`;
  });
  html+='</div>';
  
  document.getElementById('syllabusArea').innerHTML=html;
  
  const beginBtnText = currentUnit === 0 ? 'Begin Training — Unit 1' : `Resume Training — Unit ${currentUnit + 1}`;
  document.getElementById('btnBegin').innerHTML = `<span class="btn-icon">🎓</span> ${beginBtnText}`;
  document.getElementById('btnBegin').style.display='flex';
  document.getElementById('btnBegin').onclick = () => startUnit(currentUnit);
  document.getElementById('trainerStatus').textContent='Program ready! Click Begin to start.';
  updateProgress();
}

// START UNIT
async function startUnit(idx){
  currentUnit=idx;
  if(idx>=syllabus.length){generateReport();return;}
  setPhase(3);
  chatHistory=[];
  const u=syllabus[idx];
  document.getElementById('trainerStatus').textContent=`Teaching Unit ${idx+1}...`;
  document.getElementById('unitHeader').innerHTML=`
    <div class="uh-icon">${['📖','🔬','⚡','🎯','🏆','🚀'][idx%6]}</div>
    <div class="uh-info"><h3>Unit ${idx+1}: ${u.title}</h3><p>${u.description}</p></div>
    <div class="uh-progress"><div class="uval">${idx+1}/${syllabus.length}</div><div class="usub">Current Unit</div></div>`;
  document.getElementById('unitContent').innerHTML='<div class="loading-state"><span class="loader"></span><p>Your AI instructor is preparing the lesson...</p><p class="sub">Building comprehensive content with examples</p></div>';
  document.getElementById('unitChat').style.display='none';
  document.getElementById('exerciseArea').style.display='none';
  updateProgress();
  saveSessionState();

  const typeInstr={fundamentals:'Focus on clear explanations of core concepts with simple examples.',theoretical:'Provide deep theoretical analysis with academic frameworks and methodologies.',practical:'Give hands-on instructions, code examples, step-by-step procedures, and tool usage.',mixed:'Balance theory with practical application, include both concepts and hands-on examples.'};

  const trainerPersonas = {
    pragmatic: `Write in the persona of "Coach Jack", a pragmatic Bootcamp Lead. Your tone is direct, encouraging, and highly practical. Use bullet points, checklists, clean code snippets, and cheat sheets. Avoid long history or theoretical filler. Focus on "how to build" and practical application.`,
    socratic: `Write in the persona of "Prof. Socratic", an intellectual AI Guide. Do not give direct answers immediately. Explain concepts by asking guiding questions and raising reflection points. End sections with thought-provoking questions. Your tone is wise, patient, and highly interactive.`,
    corporate: `Write in the persona of "Elena Vance", a Senior Corporate Advisor. Use formal business language. Focus on corporate compliance, industry standards (like ISO, GAAP, SOC2, Agile, etc.), business ROI, stakeholder management, and project governance. Show how this topic applies to large organization success.`,
    academic: `Write in the persona of "Dr. Harrison", an Academic Scholar and Research Fellow. Use precise academic terminology, define formal methodologies, reference structural models, and show mathematical formulas or structural architectures if relevant. Focus on theoretical rigor, formal definitions, and historical context.`
  };

  const prompt=[{role:'system',content:`You are a world-class professional trainer delivering a live training session. You must teach this unit thoroughly.
Domain: ${config.domain}. Topic: ${config.topic}. Level: ${config.level}. Type: ${config.type}.
Unit: ${u.title}. Topics to cover: ${u.topics.join(', ')}.

TRAINER PERSONA INSTRUCTIONS:
${trainerPersonas[config.trainer] || trainerPersonas.pragmatic}

TRAINING METHODOLOGY:
${typeInstr[config.type]}

Write a COMPLETE, DETAILED lesson covering all topics. Structure your lesson with:
- Clear headings (use <h2> or <h3> for main sections)
- Detailed explanations
- Real-world professional examples (wrap in <div class="example">...</div>)
- Pro tips (wrap in <div class="tip">...</div>)
- Code examples if relevant (use <pre><code>...</code></pre>)
- Key definitions and concepts
- Visual Mermaid diagrams if relevant: illustrative flowcharts, architecture diagrams, sequence diagrams, or mind maps using Mermaid.js syntax. Wrap the code in <div class="mermaid">graph TD...</div> structure.

Write at least 600 words. Make it feel like a premium in-person training session with a world-class instructor. Be engaging, professional, and thorough.

KNOWLEDGE CHECK MINI-QUIZ:
At the very end of your lesson, you MUST append a single multiple-choice question inside a div with class 'knowledge-check' and the following attributes:
- data-question: The question text testing a core concept from this lesson.
- data-opt-a: Option A text.
- data-opt-b: Option B text.
- data-opt-c: Option C text.
- data-opt-d: Option D text.
- data-correct: The correct letter ('a', 'b', 'c', or 'd').
- data-explanation: A detailed explanation of why the correct option is right.
Example: <div class="knowledge-check" data-question="What is the main advantage of X?" data-opt-a="Option A" data-opt-b="Option B" data-opt-c="Option C" data-opt-d="Option D" data-correct="c" data-explanation="Option C is correct because..."></div>

CRITICAL: Do NOT include any <style> tags, <link> tags, or inline 'style' attributes in the HTML. Do NOT set any backgrounds or text colors. Use only structural HTML tags (e.g., <h2>, <h3>, <p>, <ul>, <li>, <pre>, <code>) and the CSS classes 'example', 'tip', 'mermaid', and 'knowledge-check' as specified. The website already has a premium dark theme configured.
Return the lesson as formatted HTML (no markdown, use HTML tags).`}];

  const r=await fetchAI(prompt,false,'chat_message');
  if(!r){document.getElementById('unitContent').innerHTML='<p style="color:#f87171">Error loading lesson.</p>';return;}
  syllabus[idx].lessonContent=r;
  
  let cleaned=r.replace(/```html/g,'').replace(/```/g,'').trim();
  cleaned = cleaned.replace(/style\s*=\s*['"][^'"]*['"]/gi, '');
  cleaned = cleaned.replace(/<style[^>]*>([\s\S]*?)<\/style>/gi, '');
  
  document.getElementById('unitContent').innerHTML=`
    <div class="lesson-card">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:8px;">
        <h3 style="margin-bottom:0;">📖 Lesson: ${u.title}</h3>
        <div style="display:flex; gap:8px;">
          <button class="speaker-header-btn" onclick="speakLessonContent(this)">🔊 Read Lesson</button>
          <button class="speaker-header-btn" style="background:rgba(6, 182, 212, 0.1); border-color:rgba(6, 182, 212, 0.2); color:#67e8f9;" onclick="downloadCheatSheet(${idx})">📥 Download Summary</button>
        </div>
      </div>
      ${cleaned}
    </div>`;
  
  // Render knowledge check if present
  const kcEl = document.querySelector('.knowledge-check');
  let hasQuiz = false;
  if (kcEl) {
    hasQuiz = true;
    try {
      const q = kcEl.getAttribute('data-question');
      const optA = kcEl.getAttribute('data-opt-a');
      const optB = kcEl.getAttribute('data-opt-b');
      const optC = kcEl.getAttribute('data-opt-c');
      const optD = kcEl.getAttribute('data-opt-d');
      const correct = kcEl.getAttribute('data-correct').toLowerCase().trim();
      const explanation = kcEl.getAttribute('data-explanation');
      
      const quizHTML = `
        <div class="knowledge-check-card">
          <div class="kc-header">⚡ Knowledge Check — Test Your Understanding</div>
          <div class="kc-question">${q}</div>
          <div class="kc-options">
            <button class="kc-option-btn" onclick="submitKCAnswer(this, 'a', '${correct}', '${escapeJS(explanation)}')">A) ${optA}</button>
            <button class="kc-option-btn" onclick="submitKCAnswer(this, 'b', '${correct}', '${escapeJS(explanation)}')">B) ${optB}</button>
            <button class="kc-option-btn" onclick="submitKCAnswer(this, 'c', '${correct}', '${escapeJS(explanation)}')">C) ${optC}</button>
            <button class="kc-option-btn" onclick="submitKCAnswer(this, 'd', '${correct}', '${escapeJS(explanation)}')">D) ${optD}</button>
          </div>
          <div class="kc-explanation" id="kcExplanation" style="display:none"></div>
        </div>
      `;
      kcEl.outerHTML = quizHTML;
    } catch(err) {
      console.error("Error creating quiz layout:", err);
      hasQuiz = false;
    }
  }

  document.getElementById('unitChat').style.display='block';
  document.getElementById('chatMessages').innerHTML='';
  addChatMsg('ai',`Welcome to Unit ${idx+1}! I've prepared your lesson on "${u.title}". Read through the material above, and feel free to ask me anything you don't understand. When you're ready, we'll move on to the practical exercises! 💪`);
  document.getElementById('trainerStatus').textContent=`Unit ${idx+1} — Lesson ready`;

  // Render Mermaid diagrams
  setTimeout(() => {
    if (typeof mermaid !== 'undefined') {
      try {
        mermaid.run({ nodes: document.querySelectorAll('.mermaid') });
      } catch(e) { console.error("Mermaid fail:", e); }
    }
  }, 100);

  // Show button to go to exercises (hidden if there's a quiz, revealed after answering)
  document.getElementById('unitContent').innerHTML+=`<button class="btn-main btn-exercise" id="btnStartEx" onclick="loadExercises(${idx})" style="margin-top:16px; ${hasQuiz ? 'display:none;' : ''}"><span class="btn-icon">✏️</span> Start Exercises for Unit ${idx+1}</button>`;
  document.getElementById('mainArea').scrollTop=0;
  saveSessionState();
}

// CHAT WITH TRAINER
async function sendChat(){
  const inp=document.getElementById('chatInput');
  const msg=inp.value.trim();if(!msg)return;
  inp.value='';
  addChatMsg('user',msg);
  chatHistory.push({role:'user',content:msg});

  const u=syllabus[currentUnit];
  const trainerPersonasChat = {
    pragmatic: `You are "Coach Jack", a pragmatic Bootcamp Lead. Your tone is direct, encouraging, and practical. Explain using quick tips, actionable advice, templates, and short code snippets. Avoid long historical or academic definitions.`,
    socratic: `You are "Prof. Socratic", a wise AI Guide. NEVER give direct answers immediately in the chat. Respond with guided questions, hints, and Socratic prompts that lead the student to discover the answers themselves. Be patient, polite, and intellectual.`,
    corporate: `You are "Elena Vance", a Senior Corporate Advisor. Use formal business English/Arabic. Focus on compliance, business ROI, industry standards, project lifecycle, and corporate implementation.`,
    academic: `You are "Dr. Harrison", an Academic Scholar. Use precise academic vocabulary, refer to formal frameworks, structural models, and methodologies. Be deep, rigorous, and scholarly.`
  };
  
  const sysMsg={role:'system',content:`You are an expert AI trainer teaching "${u.title}" in the domain of ${config.domain}. The student's level is ${config.level}. The lesson content covered: ${u.topics.join(', ')}.
  
  CHAT PERSONA PROFILE:
  ${trainerPersonasChat[config.trainer] || trainerPersonasChat.pragmatic}
  
  Answer the student's questions clearly, keeping within your persona. Keep responses concise but thorough (2-4 paragraphs max). Use examples when helpful.`};
  const msgs=[sysMsg,...chatHistory];
  
  const typing=addChatMsg('ai','<span class="loader"></span> Thinking...');
  try {
    const r=await fetchAI(msgs,false,'chat_message');
    const escapedResponse = escapeJS(r || '');
    typing.innerHTML=`
      <div class="sender" style="display:flex; justify-content:space-between; align-items:center;">
        <span>${document.querySelector('.trainer-name')?.textContent || 'AI Instructor'}</span>
        <button class="voice-btn" style="width:20px; height:20px; font-size:0.55rem; padding:0;" onclick="speakText('${escapedResponse.replace(/<[^>]*>/g, '')}')">🔊</button>
      </div>
      ${r || 'Sorry, I couldn\'t process that. Please try again.'}
    `;
    chatHistory.push({role:'assistant',content:r||''});
    saveSessionState();
  } catch(err) {
    typing.innerHTML=`<div class="sender">${document.querySelector('.trainer-name')?.textContent || 'AI Instructor'}</div>${err.message==='TOKEN_LIMIT'?'🔒 Token limit reached. Contact admin@nexarise.com to upgrade to Pro and get unlimited access.':'Sorry, I couldn\'t process that. Please try again.'}`;
  }
  document.getElementById('chatMessages').scrollTop=99999;
}

function addChatMsg(who,text){
  const d=document.createElement('div');
  d.className='chat-msg '+who;
  if (who === 'ai') {
    const cleanText = text.replace(/<[^>]*>/g, '');
    const escapedResponse = escapeJS(cleanText);
    d.innerHTML = `
      <div class="sender" style="display:flex; justify-content:space-between; align-items:center;">
        <span>${document.querySelector('.trainer-name')?.textContent || 'AI Instructor'}</span>
        <button class="voice-btn" style="width:20px; height:20px; font-size:0.55rem; padding:0;" onclick="speakText('${escapedResponse}')">🔊</button>
      </div>
      ${text}
    `;
  } else {
    d.innerHTML = `<div class="sender">You</div>${text}`;
  }
  document.getElementById('chatMessages').appendChild(d);
  document.getElementById('chatMessages').scrollTop=99999;
  return d;
}

// LOAD EXERCISES
async function loadExercises(idx){
  const u=syllabus[idx];
  document.getElementById('exerciseArea').style.display='block';
  document.getElementById('exerciseArea').innerHTML='<div class="loading-state"><span class="loader"></span><p>Creating exercises for this unit...</p></div>';

  const prompt=[{role:'system',content:`Create ${u.exercises_count} exercises for this training unit.
Domain: ${config.domain}. Topic: ${config.topic}. Unit: ${u.title}. Topics: ${u.topics.join(', ')}. Level: ${config.level}. Type: ${config.type}.

Return ONLY valid JSON:
{
  "exercises":[
    {
      "type":"practical|quiz",
      "question":"detailed exercise question or task",
      "hint":"a helpful hint",
      "expected_answer":"what a good answer should contain (key points)",
      "points":25
    }
  ]
}
Make exercises progressively harder. For practical type, ask for hands-on tasks. For quiz, ask knowledge questions. Total points should equal 100.`}];

  const r=await fetchAI(prompt,true,'chat_message');
  if(!r){document.getElementById('exerciseArea').innerHTML='<p style="color:#f87171">Error loading exercises.</p>';return;}
  try{
    const data=JSON.parse(r.replace(/```json/g,'').replace(/```/g,'').trim());
    syllabus[idx].exercises=data.exercises;
    renderExercises(idx,data.exercises);
    saveSessionState();
  }catch(e){document.getElementById('exerciseArea').innerHTML='<p style="color:#f87171">Parse error.</p>';}
  document.getElementById('mainArea').scrollTop=document.getElementById('exerciseArea').offsetTop-100;
}

function renderExercises(unitIdx,exercises){
  let html='<h3 style="font-size:1.1rem;font-weight:800;margin-bottom:16px;display:flex;align-items:center;gap:8px">✏️ Practical Exercises</h3>';
  
  const isCodingTopic = ['it / software development', 'data science / ai', 'cybersecurity', 'cloud computing'].includes(config.domain.toLowerCase());
  
  exercises.forEach((ex,i)=>{
    const isCoding = isCodingTopic && ex.type === 'practical';
    
    html+=`<div class="exercise-card" id="ex_${unitIdx}_${i}">
      <div class="ex-header">
        <span class="ex-badge ${ex.type}">${isCoding ? '💻 Code Sandbox' : ex.type==='practical'?'⚡ Practical':'📝 Quiz'}</span>
        <span style="font-size:.7rem;color:rgba(255,255,255,.3);margin-left:auto">${ex.points} points</span>
      </div>
      <div class="ex-question">${ex.question}</div>
      <div style="font-size:.72rem;color:rgba(255,255,255,.25);margin-bottom:10px">💡 Hint: ${ex.hint}</div>`;
      
    if (isCoding) {
      const defaultCode = `<!DOCTYPE html>\n<html>\n<head>\n<style>\n  body {\n    background: #020208;\n    color: #a78bfa;\n    font-family: sans-serif;\n    padding: 20px;\n  }\n</style>\n</head>\n<body>\n  <h1>My Solution</h1>\n  <p>Write your HTML/CSS/JS here...</p>\n  \n  <script>\n    // JavaScript code goes here\n  </script>\n</body>\n</html>`;
      html += `
        <div class="sandbox-split">
          <div class="sandbox-editor-panel">
            <div class="sandbox-panel-header">
              <span>INDEX.HTML</span>
              <button class="sandbox-run-btn" onclick="runSandboxCode(${unitIdx}, ${i})">▶ Run Code</button>
            </div>
            <textarea class="sandbox-editor" id="sandbox_code_${unitIdx}_${i}" oninput="syncSandboxAnswer(${unitIdx}, ${i})">${defaultCode}</textarea>
          </div>
          <div class="sandbox-preview-panel">
            <div class="sandbox-panel-header" style="background:#0b0b1e; border-bottom:1px solid rgba(255,255,255,0.08); color:rgba(255,255,255,0.4);">
              <span>LIVE OUTPUT</span>
            </div>
            <iframe class="sandbox-iframe" id="sandbox_iframe_${unitIdx}_${i}"></iframe>
          </div>
        </div>
        <input type="hidden" id="exans_${unitIdx}_${i}" value="${escapeJS(defaultCode)}">
        <button class="btn-main btn-next" onclick="submitExercise(${unitIdx},${i})" id="exbtn_${unitIdx}_${i}" style="font-size:.82rem;padding:12px;margin-top:16px;">
          Submit Solution
        </button>
      `;
    } else {
      html += `
        <div style="position:relative;">
          <textarea class="ex-textarea" id="exans_${unitIdx}_${i}" placeholder="Write your answer here..." style="padding-right: 48px;"></textarea>
          <button class="voice-btn mic-btn" id="exmic_${unitIdx}_${i}" onclick="toggleSpeechInput('exans_${unitIdx}_${i}', 'exmic_${unitIdx}_${i}')" style="position:absolute; right:10px; bottom:15px; top:auto; transform:none; z-index:10;">🎙️</button>
        </div>
        <button class="btn-main btn-next" onclick="submitExercise(${unitIdx},${i})" id="exbtn_${unitIdx}_${i}" style="font-size:.82rem;padding:12px">
          Submit Answer
        </button>
      `;
    }
      
    html += `<div id="exfb_${unitIdx}_${i}"></div></div>`;
  });
  
  html+=`<button class="btn-main btn-begin" onclick="finishUnit(${unitIdx})" id="finishBtn_${unitIdx}" style="display:none;margin-top:10px">
    <span class="btn-icon">→</span> ${unitIdx<syllabus.length-1?'Next Unit →':'Finish Training & Get Report'}
  </button>`;
  document.getElementById('exerciseArea').innerHTML=html;
  
  // Initialize sandbox if any
  exercises.forEach((ex, i) => {
    if (isCodingTopic && ex.type === 'practical') {
      setTimeout(() => runSandboxCode(unitIdx, i), 100);
    }
  });
}

async function submitExercise(unitIdx,exIdx){
  const ans=document.getElementById(`exans_${unitIdx}_${exIdx}`).value.trim();
  if(!ans)return alert('Please write your answer first.');
  const btn=document.getElementById(`exbtn_${unitIdx}_${exIdx}`);
  btn.disabled=true;btn.innerHTML='<span class="loader"></span> AI is evaluating...';
  const ex=syllabus[unitIdx].exercises[exIdx];

  const trainerGrades = {
    pragmatic: `Evaluate as "Coach Jack", a bootcamp coach. Be constructive, direct, and focus on practical correctness. Highlight code errors or workflow oversights directly.`,
    socratic: `Evaluate as "Prof. Socratic". Highlight the gaps in their thinking. Challenge them to think about edge cases. Ask a follow-up question in the feedback to prompt further reflection.`,
    corporate: `Evaluate as "Elena Vance". Frame your feedback around corporate standards, compliance, safety risk, ROI, or stakeholder satisfaction.`,
    academic: `Evaluate as "Dr. Harrison". Focus on conceptual precision, proper use of terminology, and theoretical accuracy.`
  };

  const isCodingTopic = ['it / software development', 'data science / ai', 'cybersecurity', 'cloud computing'].includes(config.domain.toLowerCase());
  const roleplayGuidelines = !isCodingTopic ? 
    `If the exercise is a non-technical case study or scenario (like QHSE, management, HR), act as a Roleplay Simulator. Evaluate the student's decision/answer and simulate the direct real-world consequences of their action in the scenario. Tell them what happened as a direct result of their choices.` : '';

  const prompt=[{role:'system',content:`You are evaluating a student's exercise answer.
Exercise: ${ex.question}
Expected answer key points: ${ex.expected_answer}
Student's answer: ${ans}
Max points: ${ex.points}

TRAINER EVALUATOR PERSONA:
${trainerGrades[config.trainer] || trainerGrades.pragmatic}

ROLEPLAY SCENARIO GUIDELINES:
${roleplayGuidelines}

Return ONLY valid JSON:
{"score":0-${ex.points},"feedback":"detailed constructive feedback reflecting your persona","correct_answer":"the ideal answer in 2-3 sentences","grade":"excellent|good|partial|insufficient"}`}];

  const r=await fetchAI(prompt,true,'chat_message');
  if(!r){btn.innerHTML='Submit Answer';btn.disabled=false;return;}
  try{
    const data=JSON.parse(r.replace(/```json/g,'').replace(/```/g,'').trim());
    const cls=data.grade==='excellent'||data.grade==='good'?'correct':data.grade==='partial'?'partial':'incorrect';
    const emoji=cls==='correct'?'✅':cls==='partial'?'⚠️':'❌';
    document.getElementById(`exfb_${unitIdx}_${exIdx}`).innerHTML=`
      <div class="ex-feedback ${cls}">
        <div class="ex-score">${emoji} Score: ${data.score}/${ex.points}</div>
        <p><strong>Feedback:</strong> ${data.feedback}</p>
        <p style="margin-top:8px"><strong>Ideal Answer:</strong> ${data.correct_answer}</p>
      </div>`;
    btn.style.display='none';
    totalExDone++;
    
    addXP(data.score * 3);
    
    if(!syllabus[unitIdx]._exScores)syllabus[unitIdx]._exScores=[];
    syllabus[unitIdx]._exScores.push(data.score);
    syllabus[unitIdx]._exMax=(syllabus[unitIdx]._exMax||0)+ex.points;
    updateProgress();
    
    const allDone=syllabus[unitIdx].exercises.every((_,i)=>document.getElementById(`exbtn_${unitIdx}_${i}`).style.display==='none');
    if(allDone) {
      document.getElementById(`finishBtn_${unitIdx}`).style.display='flex';
    }
    saveSessionState();
  }catch(e){btn.innerHTML='Submit Answer';btn.disabled=false;}
}

function finishUnit(idx){
  const scores=syllabus[idx]._exScores||[];
  const max=syllabus[idx]._exMax||100;
  const pct=max > 0 ? Math.round(scores.reduce((a,b)=>a+b,0)/max*100) : 100;
  syllabus[idx].completed=true;
  syllabus[idx].score=pct;
  unitScores.push(pct);
  updateProgress();
  
  addXP(200);
  
  if (pct === 100) {
    unlockBadge('perfect_quiz');
  }
  
  const isFinal = idx === syllabus.length - 1;
  if (isFinal) {
    unlockBadge('diligent');
    addXP(300);
  }
  
  addChatMsg('ai',`Great job completing Unit ${idx+1}! You scored ${pct}% on the exercises. ${pct>=70?'Excellent work! 🎉':'Keep practicing to improve! 💪'} ${!isFinal ? 'Let\'s move on to the next unit.' : 'Time to see your final report!'}`);
  saveSessionState();
  setTimeout(()=>startUnit(idx+1),2000);
}

// REPORT
async function generateReport(){
  setPhase(4);
  document.getElementById('liveBadge').classList.remove('active');
  document.getElementById('trainerStatus').textContent='Generating your training report...';
  document.getElementById('reportArea').innerHTML='<div class="loading-state"><span class="loader"></span><p>AI is analyzing your performance...</p><p class="sub">Building detailed training report and certificate</p></div>';

  const unitSummary=syllabus.map((u,i)=>({unit:u.title,score:u.score,topics:u.topics}));
  const avgScore=unitScores.length?Math.round(unitScores.reduce((a,b)=>a+b,0)/unitScores.length):0;

  const prompt=[{role:'system',content:`Generate a comprehensive training completion report.
Training: ${config.topic} in ${config.domain}. Level: ${config.level}. Type: ${config.type}.
Unit Results: ${JSON.stringify(unitSummary)}
Average Score: ${avgScore}%
Total exercises completed: ${totalExDone}/${totalExCount}

Return ONLY valid JSON:
{
  "overall_score":${avgScore},
  "level_achieved":"Beginner|Junior|Intermediate|Advanced|Expert",
  "strengths":["strength1","strength2","strength3"],
  "areas_to_improve":["area1","area2"],
  "recommendations":["rec1","rec2","rec3"],
  "unit_grades":[{"unit":"name","grade":"A|B|C|D","comment":"brief comment"}],
  "next_steps":"What the trainee should do next (2-3 sentences)",
  "certificate_title":"Certificate title for this training"
}`}];

  const r=await fetchAI(prompt,true,'chat_message');
  if(!r){document.getElementById('reportArea').innerHTML='<p style="color:#f87171">Error generating report.</p>';return;}
  try{
    const d=JSON.parse(r.replace(/```json/g,'').replace(/```/g,'').trim());
    renderReport(d);
  }catch(e){document.getElementById('reportArea').innerHTML='<p style="color:#f87171">Parse error.</p>';}
}

function renderReport(d){
  const lvlColor=d.overall_score>=80?'#34d399':d.overall_score>=60?'#67e8f9':d.overall_score>=40?'#fbbf24':'#fb7185';
  let html=`<div class="rep-score-big"><div class="val" style="color:${lvlColor}">${d.overall_score}</div><div class="lbl">Overall Training Score /100</div><div class="level" style="background:${lvlColor}22;color:${lvlColor};border:1px solid ${lvlColor}44">${d.level_achieved}</div></div>`;
  
  html+=`<div class="rep-grid">`;
  (d.unit_grades||[]).forEach(u=>{
    const gc=u.grade==='A'?'#34d399':u.grade==='B'?'#67e8f9':u.grade==='C'?'#fbbf24':'#fb7185';
    html+=`<div class="rep-card"><h5 style="color:${gc}">${u.unit}</h5><div class="sc" style="color:${gc}">Grade ${u.grade}</div><div class="pct">${u.comment}</div></div>`;
  });
  html+=`</div>`;

  if(d.strengths?.length){
    html+=`<div class="rep-card" style="margin-bottom:14px"><h5 style="color:#34d399">✅ Strengths Demonstrated</h5>`;
    d.strengths.forEach(s=>html+=`<div class="stat-row"><span class="sl">${s}</span><span class="sv green">✓</span></div>`);
    html+=`</div>`;
  }
  if(d.areas_to_improve?.length){
    html+=`<div class="rep-card" style="margin-bottom:14px"><h5 style="color:#fbbf24">⚠️ Areas to Improve</h5>`;
    d.areas_to_improve.forEach(s=>html+=`<div class="stat-row"><span class="sl">${s}</span><span class="sv amber">→</span></div>`);
    html+=`</div>`;
  }
  if(d.recommendations?.length){
    html+=`<div class="rep-card" style="margin-bottom:14px"><h5 style="color:#67e8f9">💡 Recommendations</h5>`;
    d.recommendations.forEach(s=>html+=`<div class="stat-row"><span class="sl">${s}</span></div>`);
    html+=`</div>`;
  }
  if(d.next_steps){
    html+=`<div style="padding:16px;background:rgba(16,185,129,.06);border:1px solid rgba(16,185,129,.15);border-radius:14px;font-size:.85rem;color:rgba(255,255,255,.7);line-height:1.7;margin-bottom:14px">🚀 <strong>Next Steps:</strong> ${d.next_steps}</div>`;
  }
  document.getElementById('reportArea').innerHTML=html;

  const now=new Date();
  const certId='NXR-TR-'+now.getFullYear()+'-'+Math.random().toString(36).substr(2,8).toUpperCase();
  
  const trainerSignatures = {
    pragmatic: 'Coach Jack, Bootcamp Lead',
    socratic: 'Prof. Socratic, Chief AI Mentor',
    corporate: 'Elena Vance, Senior Consultant',
    academic: 'Dr. Harrison, Academic Chair'
  };
  const signature = trainerSignatures[config.trainer] || trainerSignatures.pragmatic;

  document.getElementById('attestation').style.display='block';
  document.getElementById('attestation').innerHTML=`
    <div class="attest-card">
      <div class="attest-seal">🏆</div>
      <div class="attest-title">${d.certificate_title||'Training Certificate'}</div>
      <div class="attest-sub">NexaRise AI Training Academy</div>
      <div class="attest-detail">
        <strong>Domain:</strong> ${config.domain}<br>
        <strong>Topic:</strong> ${config.topic}<br>
        <strong>Level:</strong> ${config.level} → ${d.level_achieved}<br>
        <strong>Score:</strong> ${d.overall_score}/100<br>
        <strong>Units Completed:</strong> ${syllabus.length}/${syllabus.length}<br>
        <strong>Exercises:</strong> ${totalExDone}/${totalExCount}<br>
        <strong>Date:</strong> ${now.toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'})}<br>
      </div>
      <div class="attest-signature" style="margin-top: 20px; font-family: 'Georgia', serif; font-style: italic; border-top: 1px dashed rgba(255,255,255,0.15); padding-top: 10px; width: 220px; margin-left: auto; margin-right: auto; font-size:0.8rem;">
        ${signature}
        <div style="font-size: 0.65rem; color: rgba(255,255,255,0.3); font-style: normal; margin-top: 2px;">Authorized Signature</div>
      </div>
      <div class="attest-id" style="margin-top:15px;">Certificate ID: ${certId}</div>
    </div>`;

  document.getElementById('certActions').style.display = 'flex';
  document.getElementById('trainerStatus').textContent='Training complete! 🎉';
  
  NxCareer.saveModule(8, {
    score: d.overall_score || 0,
    topic: config.topic || '',
    domain: config.domain || '',
    level: d.level_achieved || '',
    certificateTitle: d.certificate_title || '',
    certificateId: certId || '',
    certEarned: true
  });

  saveToAdmin(d,certId);
  saveSessionState();
}

function saveToAdmin(d,certId){
  const subs=JSON.parse(localStorage.getItem('nx_tool_submissions')||'[]');
  subs.push({
    id:Date.now().toString(),tool:'ai-training',
    userName:(JSON.parse(localStorage.getItem('nx_session')||'{}')).name||'Trainee',
    userEmail:(JSON.parse(localStorage.getItem('nx_session')||'{}')).email||'training@nexarise',
    timestamp:new Date().toISOString(),
    fileName:`Training: ${config.topic}`,
    cvText:JSON.stringify({config,unitScores,totalExDone,totalExCount,overallScore:d.overall_score}),
    report:{
      score:d.overall_score,
      strengths:d.strengths||[],
      weaknesses:d.areas_to_improve||[],
      improvements:d.recommendations||[]
    },
    certId
  });
  localStorage.setItem('nx_tool_submissions',JSON.stringify(subs));
}

// PARTICLES
const cvs=document.getElementById('cvs'),ctx=cvs.getContext('2d');let W,H,pts=[];
function resize(){W=cvs.width=innerWidth;H=cvs.height=innerHeight;}resize();window.addEventListener('resize',resize);
for(let i=0;i<40;i++)pts.push({x:Math.random()*innerWidth,y:Math.random()*innerHeight,vx:(Math.random()-.5)*.2,vy:(Math.random()-.5)*.2,r:Math.random()*1.5+.5,a:Math.random()*.2+.05});
(function draw(){ctx.clearRect(0,0,W,H);pts.forEach(p=>{p.x+=p.vx;p.y+=p.vy;if(p.x<0)p.x=W;if(p.x>W)p.x=0;if(p.y<0)p.y=H;if(p.y>H)p.y=0;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fillStyle=`rgba(16,185,129,${p.a})`;ctx.fill();});requestAnimationFrame(draw);})();

// STATE PERSISTENCE
function saveSessionState() {
  const sessionState = {
    config,
    syllabus,
    currentUnit,
    unitScores,
    totalExDone,
    totalExCount,
    activeCompetencies,
    chatHistory
  };
  localStorage.setItem('nx_training_active_session', JSON.stringify(sessionState));
}

function checkActiveSession() {
  const saved = localStorage.getItem('nx_training_active_session');
  if (saved) {
    try {
      const state = JSON.parse(saved);
      if (state && state.config && state.syllabus && state.syllabus.length > 0) {
        document.getElementById('resumeCard').style.display = 'flex';
        const uLabel = state.currentUnit >= state.syllabus.length ? 'Completed' : `Unit ${state.currentUnit + 1} of ${state.syllabus.length}`;
        document.getElementById('resumeDetails').textContent = `Topic: ${state.config.topic} | Level: ${state.config.level} | (${uLabel})`;
      }
    } catch (e) {
      localStorage.removeItem('nx_training_active_session');
    }
  }
}

function resumeActiveSession() {
  const saved = localStorage.getItem('nx_training_active_session');
  if (saved) {
    try {
      const state = JSON.parse(saved);
      config = state.config;
      syllabus = state.syllabus;
      currentUnit = state.currentUnit;
      unitScores = state.unitScores;
      totalExDone = state.totalExDone;
      totalExCount = state.totalExCount;
      activeCompetencies = state.activeCompetencies || ["Theoretical Understanding", "Practical Execution", "Problem Solving", "Professional Ethics"];
      chatHistory = state.chatHistory || [];
      
      document.getElementById('sbDomain').textContent = config.domain;
      document.getElementById('sbTopic').textContent = config.topic;
      document.getElementById('sbLevel').textContent = config.level;
      const typeNames = {fundamentals:'Fundamentals',theoretical:'Theoretical',practical:'Practical',mixed:'Complete'};
      document.getElementById('sbType').textContent = typeNames[config.type] || config.type;
      
      updateTrainerAvatar();
      
      if (currentUnit >= syllabus.length) {
        generateReport();
      } else {
        setPhase(2);
        renderSyllabus({
          title: `Training: ${config.topic}`,
          description: `Personalized program in ${config.domain} configured at level ${config.level}.`,
          duration: `${syllabus.length * 2} hours`
        });
      }
    } catch (e) {
      alert("Error loading session. Starting new.");
      clearActiveSession();
    }
  }
}

function clearActiveSession() {
  localStorage.removeItem('nx_training_active_session');
  document.getElementById('resumeCard').style.display = 'none';
  config = {};
  syllabus = [];
  currentUnit = 0;
  unitScores = [];
  totalExDone = 0;
  totalExCount = 0;
  activeCompetencies = [];
  chatHistory = [];
  
  document.getElementById('sbDomain').textContent = '—';
  document.getElementById('sbTopic').textContent = '—';
  document.getElementById('sbLevel').textContent = '—';
  document.getElementById('sbType').textContent = '—';
  document.getElementById('sbUnit').textContent = '—';
  document.getElementById('sbExercises').textContent = '0/0';
  document.getElementById('sbScore').textContent = '—';
  document.getElementById('sbUnitsBox').style.display = 'none';
  document.getElementById('sbSkillsBox').style.display = 'none';
  document.getElementById('certActions').style.display = 'none';
  document.getElementById('attestation').style.display = 'none';
  
  setPhase(0);
}

function updateTrainerAvatar() {
  const avatars = {
    pragmatic: { name: 'Coach Jack (Bootcamp Lead)', avatar: '⚡', status: 'Hands-on, fast-paced coding & practical checklists' },
    socratic: { name: 'Prof. Socratic (AI Guide)', avatar: '🦉', status: "Let's discover the answers together." },
    corporate: { name: 'Elena Vance (Senior Advisor)', avatar: '💼', status: 'Focusing on compliance, QHSE standards & ROI' },
    academic: { name: 'Dr. Harrison (Research Fellow)', avatar: '🎓', status: 'Rigorous theoretical structures & models' }
  };
  
  const trainerConfig = avatars[config.trainer] || avatars.pragmatic;
  
  const avDiv = document.querySelector('.trainer-avatar');
  if (avDiv) avDiv.textContent = trainerConfig.avatar;
  const nameDiv = document.querySelector('.trainer-name');
  if (nameDiv) nameDiv.textContent = trainerConfig.name;
  
  const statusDiv = document.getElementById('trainerStatus');
  if (statusDiv && (statusDiv.textContent.includes('Waiting') || statusDiv.textContent.includes('ready') || statusDiv.textContent.includes('complete'))) {
    statusDiv.textContent = trainerConfig.status;
  }
}

function submitKCAnswer(btn, chosen, correct, explanation) {
  const container = btn.closest('.knowledge-check-card');
  const buttons = container.querySelectorAll('.kc-option-btn');
  
  buttons.forEach((b, idx) => {
    b.disabled = true;
    const letter = ['a', 'b', 'c', 'd'][idx];
    if (letter === correct) {
      b.classList.add('correct');
    } else if (letter === chosen) {
      b.classList.add('incorrect');
    }
  });
  
  const expDiv = container.querySelector('#kcExplanation');
  expDiv.style.display = 'block';
  expDiv.innerHTML = `<strong>${chosen === correct ? '✅ Correct Answer!' : '❌ Incorrect.'}</strong> ${explanation}`;
  
  const exBtn = document.getElementById('btnStartEx');
  if (exBtn) {
    exBtn.style.display = 'flex';
    exBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  
  saveSessionState();
}

function escapeJS(str) {
  if (!str) return '';
  return str.replace(/'/g, "\\'").replace(/"/g, '&quot;').replace(/\n/g, ' ').replace(/\r/g, ' ');
}

function printCertificate() {
  window.print();
}

function shareCertificate() {
  const certId = document.querySelector('.attest-id')?.textContent || 'NXR-TR-CERT';
  const shareText = `🎓 I successfully completed my AI Training in "${config.topic}" at NexaRise AI Training Academy! Certificate ID: ${certId}`;
  
  navigator.clipboard.writeText(shareText).then(() => {
    alert("Certificate verification and share text copied to clipboard! You can share it anywhere.");
  }).catch(() => {
    alert("Verification ID: " + certId);
  });
}

function addToLinkedIn() {
  const certId = document.querySelector('.attest-id')?.textContent.replace('Certificate ID: ', '') || 'NXR-TR-CERT';
  const url = `https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=AI+Training+Academy%3A+${encodeURIComponent(config.topic)}&organizationName=NexaRise&certId=${encodeURIComponent(certId)}`;
  window.open(url, '_blank');
}

// ═══════════════════ NEW EXTENDED UPGRADE FUNCTIONS ═══════════════════

// PRE-TEST ASSESSMENT
async function startPreTest() {
  const domain = document.getElementById('i_domain').value;
  const topic = document.getElementById('i_topic').value.trim();
  const type = document.getElementById('i_type').value;
  const trainer = document.getElementById('i_trainer').value;
  
  if (!domain || !topic || !type || !trainer) {
    alert('Please fill all required fields before starting the level test.');
    return;
  }
  
  config = { domain, topic, type, trainer, goals: document.getElementById('i_goals').value.trim() };
  
  document.getElementById('sbDomain').textContent = domain;
  document.getElementById('sbTopic').textContent = topic;
  const typeNames = { fundamentals: 'Fundamentals', theoretical: 'Theoretical', practical: 'Practical', mixed: 'Complete' };
  document.getElementById('sbType').textContent = typeNames[type] || type;
  
  setPhase(1); // Set to index 1, which is Phase 0B (Diagnostic Pre-test)
  
  const questionArea = document.getElementById('pretestQuestionArea');
  questionArea.innerHTML = `
    <div class="loading-state">
      <span class="loader"></span>
      <p>AI is generating diagnostic questions to test your knowledge...</p>
      <p class="sub">This will customize the difficulty of your training modules.</p>
    </div>
  `;
  
  const prompt = [{
    role: 'system',
    content: `You are a diagnostic examiner. Create exactly 3 multiple-choice questions to assess a student's level on:
Domain: ${domain}. Topic: ${topic}.
The questions must vary in difficulty:
- Question 1: Beginner/Easy level
- Question 2: Intermediate/Medium level
- Question 3: Advanced/Hard level

Return ONLY valid JSON in this format:
{
  "questions": [
    {
      "question": "Question text testing a core concept...",
      "options": {
        "a": "Option A text",
        "b": "Option B text",
        "c": "Option C text",
        "d": "Option D text"
      },
      "correct": "a|b|c|d",
      "level": "beginner|intermediate|advanced"
    }
  ]
}
Do NOT include markdown formatting or extra text outside the JSON. Return valid JSON only.`
  }];
  
  try {
    const r = await fetchAI(prompt, true, 'ai_training');
    if (!r) {
      questionArea.innerHTML = '<p style="color:#f87171">Error generating questions. Please try again or skip the test.</p>';
      return;
    }
    const data = JSON.parse(r.replace(/```json/g, '').replace(/```/g, '').trim());
    pretestQuestions = data.questions;
    currentPretestIndex = 0;
    pretestAnswers = [];
    renderPreTestQuestion();
  } catch(e) {
    console.error(e);
    questionArea.innerHTML = `
      <p style="color:#f87171">Failed to parse diagnostic questions. Retrying...</p>
      <button class="btn-main" onclick="startPreTest()" style="margin-top:10px;">Retry</button>
    `;
  }
}

function renderPreTestQuestion() {
  const q = pretestQuestions[currentPretestIndex];
  const area = document.getElementById('pretestQuestionArea');
  const progressText = document.getElementById('pretestProgress');
  
  progressText.textContent = `Question ${currentPretestIndex + 1} of ${pretestQuestions.length} (${q.level.toUpperCase()})`;
  
  area.innerHTML = `
    <h3 style="font-size:1.1rem; font-weight:700; margin-bottom:18px; line-height:1.4;">${q.question}</h3>
    <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:20px;">
      <button class="pretest-opt-btn" onclick="selectPreTestOption('a')">A) ${q.options.a}</button>
      <button class="pretest-opt-btn" onclick="selectPreTestOption('b')">B) ${q.options.b}</button>
      <button class="pretest-opt-btn" onclick="selectPreTestOption('c')">C) ${q.options.c}</button>
      <button class="pretest-opt-btn" onclick="selectPreTestOption('d')">D) ${q.options.d}</button>
    </div>
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <button class="btn-main" id="btnSubmitPretest" onclick="submitPreTestAnswer()" style="margin-top:0; padding:10px 20px;" disabled>
        ${currentPretestIndex === pretestQuestions.length - 1 ? 'Finish Assessment' : 'Next Question'}
      </button>
    </div>
  `;
}

let selectedPretestOptionCode = null;

function selectPreTestOption(optionCode) {
  selectedPretestOptionCode = optionCode;
  const btns = document.querySelectorAll('.pretest-opt-btn');
  btns.forEach((btn, idx) => {
    const code = ['a', 'b', 'c', 'd'][idx];
    btn.classList.toggle('selected', code === optionCode);
  });
  document.getElementById('btnSubmitPretest').removeAttribute('disabled');
}

function submitPreTestAnswer() {
  if (!selectedPretestOptionCode) return;
  
  pretestAnswers.push(selectedPretestOptionCode);
  selectedPretestOptionCode = null;
  
  if (currentPretestIndex < pretestQuestions.length - 1) {
    currentPretestIndex++;
    renderPreTestQuestion();
  } else {
    evaluatePretest();
  }
}

function evaluatePretest() {
  const area = document.getElementById('pretestQuestionArea');
  const progressText = document.getElementById('pretestProgress');
  progressText.textContent = 'Analyzing results...';
  
  area.innerHTML = `
    <div class="loading-state">
      <span class="loader"></span>
      <p>Analyzing your diagnostic score to determine your level...</p>
    </div>
  `;
  
  let correctCount = 0;
  pretestQuestions.forEach((q, idx) => {
    if (pretestAnswers[idx] === q.correct.toLowerCase().trim()) {
      correctCount++;
    }
  });
  
  let determinedLevel = 'Intermediate';
  if (correctCount === 0) {
    determinedLevel = 'Complete Beginner';
  } else if (correctCount === 1) {
    determinedLevel = 'Basic Knowledge';
  } else if (correctCount === 2) {
    determinedLevel = 'Intermediate';
  } else if (correctCount === 3) {
    determinedLevel = 'Advanced';
  }
  
  document.getElementById('i_level').value = determinedLevel;
  config.level = determinedLevel;
  
  unlockBadge('growth_mindset');
  addXP(150);
  
  setTimeout(() => {
    area.innerHTML = `
      <div style="text-align:center; padding:10px;">
        <div style="font-size:3rem; margin-bottom:10px;">🧠</div>
        <h3 style="font-size:1.3rem; color:#10b981; margin-bottom:8px;">Diagnostic Complete!</h3>
        <p style="font-size:0.85rem; color:rgba(255,255,255,0.6); margin-bottom:16px;">
          You answered <strong>${correctCount} of 3</strong> questions correctly.<br>
          We have configured your training level to: <strong>${determinedLevel}</strong>
        </p>
        <button class="btn-main" onclick="generateTraining()" style="margin:0 auto; padding:12px 24px;">
          🚀 Generate My Custom Program
        </button>
      </div>
    `;
    progressText.textContent = '';
  }, 1500);
}

// VOICE & TTS/STT CONTROLS
function speakText(text) {
  if ('speechSynthesis' in window) {
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      if (currentUtterance && currentUtterance.text === text) {
        currentUtterance = null;
        return;
      }
    }
    
    const cleanText = text.replace(/<[^>]*>/g, '').trim();
    if (!cleanText) return;
    
    const utterance = new SpeechSynthesisUtterance(cleanText);
    currentUtterance = utterance;
    
    const lang = localStorage.getItem('nx_lang') || 'en';
    utterance.lang = lang === 'ar' ? 'ar-AE' : lang === 'fr' ? 'fr-FR' : 'en-US';
    
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang.startsWith(lang));
    if (voice) {
      utterance.voice = voice;
    }
    
    window.speechSynthesis.speak(utterance);
  } else {
    alert("Speech Synthesis is not supported in this browser.");
  }
}

function speakLessonContent(btn) {
  const lessonEl = btn.closest('.lesson-card');
  const clone = lessonEl.cloneNode(true);
  const btns = clone.querySelectorAll('.speaker-header-btn');
  btns.forEach(b => b.remove());
  const quizEl = clone.querySelector('.knowledge-check-card');
  if (quizEl) quizEl.remove();
  
  const text = clone.textContent || clone.innerText;
  
  if (window.speechSynthesis && window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
    btn.innerHTML = '🔊 Read Lesson';
    btn.classList.remove('active');
  } else {
    speakText(text);
    btn.innerHTML = '⏹ Stop Reading';
    btn.classList.add('active');
    
    currentUtterance.onend = () => {
      btn.innerHTML = '🔊 Read Lesson';
      btn.classList.remove('active');
    };
    currentUtterance.onerror = () => {
      btn.innerHTML = '🔊 Read Lesson';
      btn.classList.remove('active');
    };
  }
}

function toggleSpeechInput(inputId, btnId) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    alert("Speech recognition is not supported in this browser. Try Google Chrome.");
    return;
  }
  
  const btn = document.getElementById(btnId);
  const input = document.getElementById(inputId);
  
  if (activeRecognition) {
    activeRecognition.stop();
    activeRecognition = null;
    btn.classList.remove('recording');
    return;
  }
  
  const recognition = new SpeechRecognition();
  activeRecognition = recognition;
  
  const lang = localStorage.getItem('nx_lang') || 'en';
  recognition.lang = lang === 'ar' ? 'ar-AE' : lang === 'fr' ? 'fr-FR' : 'en-US';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  
  recognition.onstart = () => {
    btn.classList.add('recording');
  };
  
  recognition.onresult = (event) => {
    const speechResult = event.results[0][0].transcript;
    input.value = (input.value ? input.value + ' ' : '') + speechResult;
    input.dispatchEvent(new Event('input'));
  };
  
  recognition.onerror = (err) => {
    console.error("Speech recognition error:", err);
    btn.classList.remove('recording');
    activeRecognition = null;
  };
  
  recognition.onend = () => {
    btn.classList.remove('recording');
    activeRecognition = null;
  };
  
  recognition.start();
}

// CODE SANDBOX LOGIC
function runSandboxCode(unitIdx, exIdx) {
  const code = document.getElementById(`sandbox_code_${unitIdx}_${exIdx}`).value;
  const iframe = document.getElementById(`sandbox_iframe_${unitIdx}_${exIdx}`);
  if (iframe) {
    const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
    iframeDoc.open();
    iframeDoc.write(code);
    iframeDoc.close();
    
    unlockBadge('code_wizard');
    addXP(15);
  }
}

function syncSandboxAnswer(unitIdx, exIdx) {
  const code = document.getElementById(`sandbox_code_${unitIdx}_${exIdx}`).value;
  const targetInput = document.getElementById(`exans_${unitIdx}_${exIdx}`);
  if (targetInput) {
    targetInput.value = code;
  }
}

// GAMIFICATION CONTROLS
function renderBadges() {
  const badgeDetails = {
    'novice': { emoji: '🌱', name: 'Fast Learner', desc: 'Started your first training session' },
    'perfect_quiz': { emoji: '💯', name: 'Quiz Master', desc: 'Scored 100% on a lesson quiz' },
    'code_wizard': { emoji: '🧙‍♂️', name: 'Code Wizard', desc: 'Successfully executed sandbox code' },
    'safety_hero': { emoji: '🛡️', name: 'Safety Officer', desc: 'Completed QHSE related training' },
    'growth_mindset': { emoji: '🚀', name: 'Growth Mindset', desc: 'Completed diagnostic pre-test' },
    'diligent': { emoji: '📚', name: 'Diligent Student', desc: 'Completed all units in a training' },
    'streak_3': { emoji: '🔥', name: 'On Fire', desc: 'Maintained a 3-day learning streak' },
    'finance_guru': { emoji: '💼', name: 'Finance Guru', desc: 'Completed Finance related training' }
  };
  
  if (unlockedBadges.length > 0) {
    document.getElementById('sbBadgesBox').style.display = 'block';
    document.getElementById('sbBadges').innerHTML = unlockedBadges.map(bId => {
      const b = badgeDetails[bId] || { emoji: '🏅', name: bId, desc: 'Achievement unlocked!' };
      return `
        <div class="badge-item">
          ${b.emoji}
          <div class="tooltip"><strong>${b.name}</strong><br>${b.desc}</div>
        </div>
      `;
    }).join('');
  } else {
    document.getElementById('sbBadgesBox').style.display = 'none';
  }
}

function unlockBadge(badgeId) {
  if (!unlockedBadges.includes(badgeId)) {
    unlockedBadges.push(badgeId);
    localStorage.setItem('nx_training_badges', JSON.stringify(unlockedBadges));
    renderBadges();
    showAchievementToast(badgeId);
  }
}

function showAchievementToast(badgeId) {
  const badgeDetails = {
    'novice': { emoji: '🌱', name: 'Fast Learner' },
    'perfect_quiz': { emoji: '💯', name: 'Quiz Master' },
    'code_wizard': { emoji: '🧙‍♂️', name: 'Code Wizard' },
    'safety_hero': { emoji: '🛡️', name: 'Safety Officer' },
    'growth_mindset': { emoji: '🚀', name: 'Growth Mindset' },
    'diligent': { emoji: '📚', name: 'Diligent Student' },
    'streak_3': { emoji: '🔥', name: 'On Fire' },
    'finance_guru': { emoji: '💼', name: 'Finance Guru' }
  };
  const b = badgeDetails[badgeId] || { emoji: '🏅', name: 'Achievement' };
  
  const toast = document.createElement('div');
  toast.style.position = 'fixed';
  toast.style.bottom = '24px';
  toast.style.right = '24px';
  toast.style.background = 'rgba(11, 11, 30, 0.95)';
  toast.style.border = '1px solid #f59e0b';
  toast.style.boxShadow = '0 0 20px rgba(245, 158, 11, 0.3)';
  toast.style.borderRadius = '12px';
  toast.style.padding = '16px';
  toast.style.display = 'flex';
  toast.style.alignItems = 'center';
  toast.style.gap = '12px';
  toast.style.zIndex = '999999';
  toast.style.transform = 'translateY(100px)';
  toast.style.opacity = '0';
  toast.style.transition = 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
  
  toast.innerHTML = `
    <div style="font-size:2rem;">${b.emoji}</div>
    <div>
      <div style="font-size:0.65rem; color:#f59e0b; text-transform:uppercase; font-weight:800; letter-spacing:1px;">New Achievement!</div>
      <div style="font-size:0.9rem; color:#fff; font-weight:700;">${b.name}</div>
    </div>
  `;
  document.body.appendChild(toast);
  
  setTimeout(() => {
    toast.style.transform = 'translateY(0)';
    toast.style.opacity = '1';
  }, 100);
  
  setTimeout(() => {
    toast.style.transform = 'translateY(100px)';
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}

function addXP(amount) {
  userXP += amount;
  localStorage.setItem('nx_training_xp', userXP);
  document.getElementById('sbXP').textContent = `${userXP} XP`;
  
  const xpEl = document.getElementById('sbXP');
  xpEl.style.color = '#34d399';
  xpEl.style.textShadow = '0 0 10px #34d399';
  setTimeout(() => {
    xpEl.style.color = '';
    xpEl.style.textShadow = '';
  }, 1000);
}

// CHEAT SHEET GENERATION & DOWNLOAD
function downloadCheatSheet(idx) {
  const u = syllabus[idx];
  if (!u || !u.lessonContent) return;
  
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = u.lessonContent;
  
  let markdown = `========================================================\n`;
  markdown += `   NEXARISE TRAINING ACADEMY | UNIT SUMMARY\n`;
  markdown += `========================================================\n\n`;
  markdown += `DOMAIN: ${config.domain}\n`;
  markdown += `TOPIC: ${config.topic}\n`;
  markdown += `LEVEL: ${config.level}\n`;
  markdown += `UNIT ${idx + 1}: ${u.title}\n\n`;
  markdown += `--------------------------------------------------------\n\n`;
  
  const nodes = tempDiv.childNodes;
  nodes.forEach(node => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const tag = node.tagName.toLowerCase();
      const text = node.textContent.trim();
      if (!text) return;
      
      if (tag.startsWith('h')) {
        markdown += `\n# ${text.toUpperCase()}\n\n`;
      } else if (tag === 'p') {
        markdown += `${text}\n\n`;
      } else if (tag === 'ul' || tag === 'ol') {
        node.querySelectorAll('li').forEach(li => {
          markdown += `* ${li.textContent.trim()}\n`;
        });
        markdown += `\n`;
      } else if (node.classList.contains('example')) {
        markdown += `>>> PROFESSIONAL EXAMPLE:\n${text}\n<<<\n\n`;
      } else if (node.classList.contains('tip')) {
        markdown += `>>> PRO TIP:\n${text}\n<<<\n\n`;
      } else if (tag === 'pre') {
        markdown += `\`\`\`\n${text}\n\`\`\`\n\n`;
      } else if (!node.classList.contains('knowledge-check') && !node.classList.contains('knowledge-check-card')) {
        markdown += `${text}\n\n`;
      }
    }
  });
  
  markdown += `\n--------------------------------------------------------\n`;
  markdown += `Generated on ${new Date().toLocaleDateString()} | NexaRise AI Academy\n`;
  
  const blob = new Blob([markdown], { type: 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  
  const safeTopic = config.topic.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  link.download = `NexaRise_${safeTopic}_unit_${idx + 1}_summary.txt`;
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  
  addXP(15);
}
