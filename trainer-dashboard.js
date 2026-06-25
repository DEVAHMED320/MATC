/* ── AUTH GUARD ── */
const session = JSON.parse(localStorage.getItem('nx_trainer_session') || 'null');
if (!session) { window.location.href = 'trainer-auth.html'; }
else {
  document.getElementById('avatarInit').textContent = (session.company || '?').charAt(0).toUpperCase();
  document.getElementById('companyName').textContent = session.company || session.email;
}
function logout() { localStorage.removeItem('nx_trainer_session'); window.location.href = 'trainer-auth.html'; }

/* ── HELPERS ── */
function getTrainers() { return JSON.parse(localStorage.getItem('nx_trainers') || '[]'); }
function saveTrainers(t) { localStorage.setItem('nx_trainers', JSON.stringify(t)); }
function getCurrentTrainer() {
  const trainers = getTrainers();
  const idx = trainers.findIndex(t => t.id === session.id);
  if (idx >= 0) {
    const t = trainers[idx];
    let dirty = false;
    if (t.plan === undefined) { t.plan = 'free'; dirty = true; }
    if (t.tokens === undefined) { t.tokens = 500; dirty = true; }
    if (t.tokensUsed === undefined) { t.tokensUsed = 0; dirty = true; }
    if (t.createdAt === undefined) { t.createdAt = new Date().toISOString(); dirty = true; }
    if (dirty) {
      saveTrainers(trainers);
      Object.assign(session, t);
      localStorage.setItem('nx_trainer_session', JSON.stringify(session));
    }
    return t;
  }
  
  if (session.plan === undefined) session.plan = 'free';
  if (session.tokens === undefined) session.tokens = 500;
  if (session.tokensUsed === undefined) session.tokensUsed = 0;
  if (session.createdAt === undefined) session.createdAt = new Date().toISOString();
  return session;
}
function updateCurrentTrainer(data) {
  const trainers = getTrainers();
  const idx = trainers.findIndex(t => t.id === session.id);
  if (idx >= 0) { 
    Object.assign(trainers[idx], data); 
    saveTrainers(trainers);
    // Also sync to session
    Object.assign(session, trainers[idx]);
    localStorage.setItem('nx_trainer_session', JSON.stringify(session));
  }
}
function showToast(msg) {
  const t = document.getElementById('toast');
  document.getElementById('toastMsg').textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

/* ── LOAD COMPANY INFO ── */
function loadCompanyInfo() {
  const t = getCurrentTrainer();
  document.getElementById('ci-name').value = t.company || '';
  document.getElementById('ci-sector').value = t.sector || '';
  document.getElementById('ci-location').value = t.location || '';
  document.getElementById('ci-website').value = t.website || '';
  document.getElementById('ci-phone').value = t.phone || '';
  document.getElementById('ci-email').value = t.email || '';
  document.getElementById('ci-desc').value = t.companyDesc || '';
  document.getElementById('ci-certs').value = t.certifications || '';
  document.getElementById('ci-methodology').value = t.methodology || '';
  document.getElementById('ci-schedule').value = t.scheduleType || '';

  const perks = t.advantages || [];
  document.getElementById('perk-job').checked = perks.includes('job');
  document.getElementById('perk-mentor').checked = perks.includes('mentor');
  document.getElementById('perk-retake').checked = perks.includes('retake');
  document.getElementById('perk-intern').checked = perks.includes('intern');
  document.getElementById('perk-network').checked = perks.includes('network');
  document.getElementById('perk-lms').checked = perks.includes('lms');

  document.getElementById('ci-pledge').checked = t.pledgeSigned || false;
}

function saveCompany() {
  const perks = [];
  if (document.getElementById('perk-job').checked) perks.push('job');
  if (document.getElementById('perk-mentor').checked) perks.push('mentor');
  if (document.getElementById('perk-retake').checked) perks.push('retake');
  if (document.getElementById('perk-intern').checked) perks.push('intern');
  if (document.getElementById('perk-network').checked) perks.push('network');
  if (document.getElementById('perk-lms').checked) perks.push('lms');

  const pledgeSigned = document.getElementById('ci-pledge').checked;

  const data = {
    company: document.getElementById('ci-name').value.trim(),
    sector: document.getElementById('ci-sector').value,
    location: document.getElementById('ci-location').value.trim(),
    website: document.getElementById('ci-website').value.trim(),
    phone: document.getElementById('ci-phone').value.trim(),
    email: document.getElementById('ci-email').value.trim(),
    companyDesc: document.getElementById('ci-desc').value.trim(),
    certifications: document.getElementById('ci-certs').value.trim(),
    methodology: document.getElementById('ci-methodology').value,
    scheduleType: document.getElementById('ci-schedule').value,
    advantages: perks,
    pledgeSigned: pledgeSigned,
    verified: pledgeSigned // Auto-verified if pledge is signed!
  };
  updateCurrentTrainer(data);
  document.getElementById('companyName').textContent = data.company;
  document.getElementById('avatarInit').textContent = (data.company || '?').charAt(0).toUpperCase();
  showToast('Company info saved!');
}

/* ── SKILLS TAG INPUT ── */
let currentSkills = [];
const skillsInput = document.getElementById('t-skills-input');
skillsInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    const val = skillsInput.value.trim();
    if (val && !currentSkills.includes(val)) {
      currentSkills.push(val);
      renderSkills();
    }
    skillsInput.value = '';
  }
});

function renderSkills() {
  const container = document.getElementById('skillsContainer');
  container.querySelectorAll('.skill-tag').forEach(el => el.remove());
  currentSkills.forEach((s, i) => {
    const tag = document.createElement('span');
    tag.className = 'skill-tag';
    tag.innerHTML = `${s} <span class="remove" onclick="removeSkill(${i})">×</span>`;
    container.insertBefore(tag, skillsInput);
  });
}

function removeSkill(i) {
  currentSkills.splice(i, 1);
  renderSkills();
}

/* ── MODAL ── */
function openAddModal(editId) {
  document.getElementById('modalOverlay').classList.add('show');
  document.getElementById('t-edit-id').value = editId || '';
  if (editId) {
    document.getElementById('modalTitle').textContent = 'Edit Training';
    document.getElementById('btnSaveTraining').textContent = '✅ Update Training';
    const trainer = getCurrentTrainer();
    const tr = (trainer.trainings || []).find(t => t.id === editId);
    if (tr) {
      document.getElementById('t-title').value = tr.title || '';
      document.getElementById('t-domain').value = tr.domain || '';
      document.getElementById('t-level').value = tr.level || '';
      document.getElementById('t-format').value = tr.format || '';
      document.getElementById('t-duration').value = tr.duration || '';
      document.getElementById('t-price').value = tr.price || '';
      document.getElementById('t-lang').value = tr.language || '';
      document.getElementById('t-desc').value = tr.description || '';
      document.getElementById('t-prereq').value = tr.prerequisites || '';
      document.getElementById('t-cert').value = tr.certification || '';
      document.getElementById('t-cert-body').value = tr.accreditationBody || '';
      document.getElementById('t-cert-rate').value = tr.recognitionRate || '';
      document.getElementById('t-cert-verify').value = tr.verificationUrl || '';
      document.getElementById('t-installments-allow').value = tr.allowInstallments || 'No';
      document.getElementById('t-installments-count').value = tr.installmentsCount || '';
      document.getElementById('t-discount-allow').value = tr.allowDiscount || 'No';
      document.getElementById('t-discount-rate').value = tr.discountRate || '';
      document.getElementById('t-pitch').value = tr.customPitch || '';
      document.getElementById('t-ai-extra').value = tr.aiExtraData || '';
      document.getElementById('t-audience').value = tr.targetAudience || '';
      document.getElementById('t-outcomes').value = tr.careerOutcomes || '';
      document.getElementById('t-projects').value = tr.portfolioProjects || '';
      document.getElementById('t-instructor').value = tr.instructorBio || '';
      document.getElementById('t-start').value = tr.startDate || '';
      currentSkills = [...(tr.skills || [])];
      renderSkills();
    }
  } else {
    document.getElementById('modalTitle').textContent = 'Add New Training';
    document.getElementById('btnSaveTraining').textContent = '✅ Publish Training';
    ['t-title','t-domain','t-level','t-format','t-duration','t-price','t-lang','t-desc','t-prereq','t-cert','t-cert-body','t-cert-rate','t-cert-verify','t-installments-count','t-discount-rate','t-pitch','t-ai-extra','t-audience','t-outcomes','t-projects','t-instructor','t-start'].forEach(id => {
      const el = document.getElementById(id);
      if (el.tagName === 'SELECT') el.selectedIndex = 0;
      else el.value = '';
    });
    document.getElementById('t-installments-allow').value = 'No';
    document.getElementById('t-discount-allow').value = 'No';
    currentSkills = [];
    renderSkills();
  }
}

/* ── TRAINER TOKEN UI & MODALS ── */
function updateTokenUI() {
  const t = getCurrentTrainer();
  const pill = document.getElementById('tokenPill');
  const pillText = document.getElementById('tokenPillText');
  
  if (!pill || !pillText) return;
  
  if (t.plan === 'pro') {
    pillText.innerHTML = '👑 Pro';
    pillText.style.color = '#fbbf24';
    pill.style.borderColor = 'rgba(245,158,11,0.4)';
    pill.style.background = 'rgba(245,158,11,0.1)';
  } else {
    pillText.innerHTML = `⚡ ${t.tokens} Tokens`;
    if (t.tokens <= 100) {
      pillText.style.color = '#f87171';
      pill.style.borderColor = 'rgba(239,68,68,0.3)';
      pill.style.background = 'rgba(239,68,68,0.08)';
    } else {
      pillText.style.color = '#fbbf24';
      pill.style.borderColor = 'rgba(245,158,11,0.25)';
      pill.style.background = 'rgba(245,158,11,0.06)';
    }
  }
}

function openTokenModal() {
  const t = getCurrentTrainer();
  const modal = document.getElementById('tokenDetailsModal');
  if (!modal) return;
  
  const remainingText = document.getElementById('tdRemainingText');
  const progressBar = document.getElementById('tdProgressBar');
  const statusText = document.getElementById('tdStatusText');
  const usedText = document.getElementById('tdUsedText');
  const upgradeBtn = document.getElementById('btnUpgradeFromDetails');
  
  if (t.plan === 'pro') {
    remainingText.innerHTML = '∞ Pro';
    remainingText.style.color = '#fbbf24';
    progressBar.style.width = '100%';
    progressBar.style.background = 'linear-gradient(90deg, #f59e0b, #fbbf24)';
    statusText.innerHTML = 'Pro Plan Active';
    statusText.style.color = '#fbbf24';
    usedText.innerHTML = t.tokensUsed || 0;
    if (upgradeBtn) upgradeBtn.style.display = 'none';
  } else {
    remainingText.innerHTML = t.tokens;
    const pct = Math.max(0, (t.tokens / 500) * 100);
    progressBar.style.width = `${pct}%`;
    usedText.innerHTML = t.tokensUsed || 0;
    if (upgradeBtn) upgradeBtn.style.display = 'block';
    
    if (pct <= 20) {
      progressBar.style.background = 'linear-gradient(90deg, #ef4444, #f87171)';
      statusText.innerHTML = 'Critical — Upgrade Now!';
      statusText.style.color = '#f87171';
      remainingText.style.color = '#f87171';
    } else if (pct <= 50) {
      progressBar.style.background = 'linear-gradient(90deg, #f59e0b, #fbbf24)';
      statusText.innerHTML = 'Running Low';
      statusText.style.color = '#fbbf24';
      remainingText.style.color = '#fbbf24';
    } else {
      progressBar.style.background = 'linear-gradient(90deg, #10b981, #34d399)';
      statusText.innerHTML = 'Healthy';
      statusText.style.color = '#34d399';
      remainingText.style.color = '#fbbf24';
    }
  }
  
  modal.classList.add('show');
}

function closeTokenModal() {
  document.getElementById('tokenDetailsModal').classList.remove('show');
}

function openPaywallModal() {
  closeTokenModal();
  document.getElementById('paywallModal').classList.add('show');
}

function closePaywallModal() {
  document.getElementById('paywallModal').classList.remove('show');
}

function getTrainingCost(price) {
  if (price === 0) return 100;
  if (price < 100) return 250;
  return 500;
}

function activateProDemo() {
  const trainers = getTrainers();
  const idx = trainers.findIndex(t => t.id === session.id);
  if (idx >= 0) {
    trainers[idx].plan = 'pro';
    trainers[idx].tokens = Infinity;
    saveTrainers(trainers);
    
    // Sync session
    Object.assign(session, trainers[idx]);
    localStorage.setItem('nx_trainer_session', JSON.stringify(session));
    
    closePaywallModal();
    updateTokenUI();
    refreshPortalTab();
    showToast('👑 Pro Account Activated (Demo Mode)!');
  }
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('show');
}

/* ── SAVE TRAINING ── */
function saveTraining() {
  const title = document.getElementById('t-title').value.trim();
  const domain = document.getElementById('t-domain').value;
  const level = document.getElementById('t-level').value;
  if (!title || !domain || !level) {
    alert('Please fill in at least Title, Domain, and Level.');
    return;
  }
  const trainingData = {
    title,
    domain,
    level,
    format: document.getElementById('t-format').value,
    duration: document.getElementById('t-duration').value.trim(),
    price: parseInt(document.getElementById('t-price').value) || 0,
    language: document.getElementById('t-lang').value,
    description: document.getElementById('t-desc').value.trim(),
    skills: [...currentSkills],
    prerequisites: document.getElementById('t-prereq').value.trim(),
    certification: document.getElementById('t-cert').value,
    accreditationBody: document.getElementById('t-cert-body').value.trim(),
    recognitionRate: parseInt(document.getElementById('t-cert-rate').value) || 0,
    verificationUrl: document.getElementById('t-cert-verify').value.trim(),
    allowInstallments: document.getElementById('t-installments-allow').value,
    installmentsCount: parseInt(document.getElementById('t-installments-count').value) || 0,
    allowDiscount: document.getElementById('t-discount-allow').value,
    discountRate: parseInt(document.getElementById('t-discount-rate').value) || 0,
    customPitch: document.getElementById('t-pitch').value.trim(),
    aiExtraData: document.getElementById('t-ai-extra').value.trim(),
    targetAudience: document.getElementById('t-audience').value.trim(),
    careerOutcomes: document.getElementById('t-outcomes').value.trim(),
    portfolioProjects: document.getElementById('t-projects').value.trim(),
    instructorBio: document.getElementById('t-instructor').value.trim(),
    startDate: document.getElementById('t-start').value,
    views: 0,
    clicks: 0
  };

  const editId = document.getElementById('t-edit-id').value;
  const trainer = getCurrentTrainer();
  let trainings = trainer.trainings || [];

  if (editId) {
    const idx = trainings.findIndex(t => t.id === editId);
    if (idx >= 0) {
      trainingData.id = editId;
      trainingData.views = trainings[idx].views || 0;
      trainingData.clicks = trainings[idx].clicks || 0;
      trainingData.createdAt = trainings[idx].createdAt;
      trainings[idx] = trainingData;
    }
    showToast('Training updated!');
    updateCurrentTrainer({ trainings });
  } else {
    // Check tokens
    const cost = getTrainingCost(trainingData.price);
    if (trainer.plan !== 'pro') {
      if (trainer.tokens < cost) {
        showToast('⚠️ Insufficient tokens!');
        openPaywallModal();
        return;
      }
      trainer.tokens -= cost;
      trainer.tokensUsed = (trainer.tokensUsed || 0) + cost;
    }
    
    trainingData.id = 'tr_' + Date.now();
    trainingData.createdAt = new Date().toISOString();
    trainings.push(trainingData);
    showToast('Training published!');
    
    updateCurrentTrainer({ 
      trainings,
      tokens: trainer.tokens,
      tokensUsed: trainer.tokensUsed
    });
  }

  closeModal();
  renderTrainings();
  updateStats();
  updateTokenUI();
}

/* ── DELETE TRAINING ── */
function deleteTraining(id) {
  if (!confirm('Delete this training?')) return;
  const trainer = getCurrentTrainer();
  const trainings = (trainer.trainings || []).filter(t => t.id !== id);
  updateCurrentTrainer({ trainings });
  renderTrainings();
  updateStats();
  showToast('Training deleted.');
}

/* ── RENDER TRAININGS ── */
function renderTrainings() {
  const trainer = getCurrentTrainer();
  const trainings = trainer.trainings || [];
  const list = document.getElementById('trainingList');
  const empty = document.getElementById('emptyState');

  if (trainings.length === 0) {
    list.innerHTML = '';
    list.appendChild(empty);
    empty.style.display = '';
    return;
  }

  empty.style.display = 'none';
  list.innerHTML = trainings.map(t => `
    <div class="training-card">
      <div class="tc-top">
        <div class="tc-title">${t.title}</div>
        <div class="tc-badges">
          <span class="tc-badge domain">${t.domain}</span>
          <span class="tc-badge level">${t.level}</span>
          ${t.format ? `<span class="tc-badge format">${t.format}</span>` : ''}
        </div>
      </div>
      <div class="tc-desc">${t.description || 'No description provided.'}</div>
      <div class="tc-meta" style="margin-bottom:8px">
        ${t.duration ? `<span>⏱ ${t.duration}</span>` : ''}
        <span>💰 ${t.price > 0 ? t.price + ' DZD' : 'Free'}</span>
        ${t.language ? `<span>🌐 ${t.language}</span>` : ''}
        ${t.certification ? `<span>📜 Cert: ${t.certification} ${t.accreditationBody ? '(' + t.accreditationBody + ')' : ''}</span>` : ''}
        ${t.startDate ? `<span>📅 ${t.startDate}</span>` : ''}
      </div>
      <div style="font-size:0.75rem; color:rgba(255,255,255,0.4); border-top:1px dashed rgba(255,255,255,0.08); padding-top:8px; display:flex; flex-direction:column; gap:4px">
        ${t.allowInstallments === 'Yes' ? `<span>💳 Installments: <strong>${t.installmentsCount || 2} tranches</strong></span>` : ''}
        ${t.allowDiscount === 'Yes' ? `<span>🏷️ Special Discount: <strong>${t.discountRate || 0}%</strong></span>` : ''}
        ${t.customPitch ? `<span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis">📢 Pitch: <em>"${t.customPitch}"</em></span>` : ''}
        ${t.aiExtraData ? `<span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis">🧠 AI Data: <em>${t.aiExtraData.substring(0, 60)}${t.aiExtraData.length > 60 ? '...' : ''}</em></span>` : ''}
      </div>
      <div class="tc-stats">
        <div class="tc-stat"><div class="tc-stat-val">${t.views || 0}</div><div class="tc-stat-label">Views</div></div>
        <div class="tc-stat"><div class="tc-stat-val">${t.clicks || 0}</div><div class="tc-stat-label">Clicks</div></div>
      </div>
      <div class="tc-actions">
        <button class="btn-save" style="padding:8px 18px;font-size:.78rem;margin-top:0" onclick="openAddModal('${t.id}')">✏️ Edit</button>
        <button class="btn-delete" onclick="deleteTraining('${t.id}')">🗑 Delete</button>
      </div>
    </div>
  `).join('');
}

/* ── UPDATE STATS ── */
function updateStats() {
  const trainer = getCurrentTrainer();
  const trainings = trainer.trainings || [];
  document.getElementById('statTrainings').textContent = trainings.length;
  const totalViews = trainings.reduce((s, t) => s + (t.views || 0), 0);
  const totalClicks = trainings.reduce((s, t) => s + (t.clicks || 0), 0);
  document.getElementById('statViews').textContent = totalViews;
  document.getElementById('statClicks').textContent = totalClicks;
  // Calculate average match from all ads data
  const allAds = JSON.parse(localStorage.getItem('nx_training_ads') || '[]');
  const myAds = allAds.filter(a => a.trainerId === session.id);
  if (myAds.length > 0) {
    const avgMatch = Math.round(myAds.reduce((s, a) => s + (a.matchScore || 0), 0) / myAds.length);
    document.getElementById('statAvgMatch').textContent = avgMatch + '%';
  }
}

/* ── TAB SWITCHING ── */
let dashboardTrialInterval = null;
function switchTab(tabId, btn) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.dash-tab').forEach(b => b.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
  btn.classList.add('active');

  if (tabId !== 'tab-portal' && dashboardTrialInterval) {
    clearInterval(dashboardTrialInterval);
  }

  // Refresh tab data
  if (tabId === 'tab-portal') refreshPortalTab();
  if (tabId === 'tab-students') { renderStudents(); renderCertificates(); }
  if (tabId === 'tab-materials') { populateTrainingFilters(); renderMaterials(); }
  if (tabId === 'tab-schedules') { renderSchedules(); populateNotifStudents(); }
}

/* ── PORTAL TAB ── */
function refreshPortalTab() {
  const t = getCurrentTrainer();
  const baseUrl = window.location.origin + window.location.pathname.replace(/[^/]*$/, '');
  const landingUrl = baseUrl + 'company-landing.html?trainer=' + t.id;
  const studentUrl = baseUrl + 'student-portal.html?trainer=' + t.id;
  
  document.getElementById('portalUrl').value = landingUrl;
  document.getElementById('portalPreviewLink').href = landingUrl;
  document.getElementById('studentPortalLink').href = studentUrl;
  
  // Stats
  const students = getStudents().filter(s => s.trainerId === session.id);
  const materials = getMaterials().filter(m => m.trainerId === session.id);
  const certs = getCertificates().filter(c => c.trainerId === session.id);
  document.getElementById('portalStatStudents').textContent = students.length;
  document.getElementById('portalStatMaterials').textContent = materials.length;
  document.getElementById('portalStatCerts').textContent = certs.length;

  // Trial Box logic
  const trialBox = document.getElementById('dashboardTrialBox');
  const trialTitle = document.getElementById('dashboardTrialTitle');
  const trialText = document.getElementById('dashboardTrialText');
  const trialTimer = document.getElementById('dashboardTrialTimer');

  if (trialBox) {
    if (t.plan === 'free') {
      trialBox.style.display = 'block';
      const createdAt = t.createdAt ? new Date(t.createdAt).getTime() : Date.now();
      const oneHourMs = 60 * 60 * 1000;
      const expiryTime = createdAt + oneHourMs;

      if (dashboardTrialInterval) clearInterval(dashboardTrialInterval);

      function updateDashboardTrialTimer() {
        const now = Date.now();
        const diff = expiryTime - now;
        if (diff <= 0) {
          clearInterval(dashboardTrialInterval);
          trialBox.style.background = 'rgba(239,68,68,.08)';
          trialBox.style.borderColor = 'rgba(239,68,68,.25)';
          trialTitle.style.color = '#ef4444';
          trialTitle.innerHTML = '❌ TRIAL EXPIRED (PORTAL DISABLED)';
          trialText.innerHTML = 'Your public landing page and student portal are now disabled because the 1-hour trial has expired. Upgrade to Pro to reactivate them instantly.';
          if (trialTimer) trialTimer.textContent = 'Expired';
          return;
        }
        trialBox.style.background = 'rgba(245,158,11,.04)';
        trialBox.style.borderColor = 'rgba(245,158,11,.15)';
        trialTitle.style.color = '#fbbf24';
        trialTitle.innerHTML = '⚠️ DEMO TRIAL MODE (1 HOUR LIMIT)';
        trialText.innerHTML = `Your public landing page and student portal are active in demo mode. Remaining time: <strong id="dashboardTrialTimer" style="color:#fbbf24; font-family:monospace">--:--</strong>.`;
        const m = Math.floor(diff / (60 * 1000));
        const s = Math.floor((diff % (60 * 1000)) / 1000);
        const timerEl = document.getElementById('dashboardTrialTimer');
        if (timerEl) timerEl.textContent = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
      }
      updateDashboardTrialTimer();
      dashboardTrialInterval = setInterval(updateDashboardTrialTimer, 1000);
    } else {
      trialBox.style.display = 'none';
      if (dashboardTrialInterval) clearInterval(dashboardTrialInterval);
    }
  }
}

function copyPortalUrl() {
  const input = document.getElementById('portalUrl');
  navigator.clipboard.writeText(input.value).then(() => showToast('📋 URL copied!'));
}

/* ── STUDENTS ── */
function getStudents() { return JSON.parse(localStorage.getItem('nx_students') || '[]'); }
function saveStudents(s) { localStorage.setItem('nx_students', JSON.stringify(s)); }

function generateAccessCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

function openStudentModal() {
  const modal = document.getElementById('studentModal');
  modal.classList.add('show');
  document.getElementById('s-name').value = '';
  document.getElementById('s-email').value = '';
  const code = generateAccessCode();
  document.getElementById('s-access-code').textContent = code;
  
  // Populate trainings checkboxes
  const trainer = getCurrentTrainer();
  const container = document.getElementById('s-trainings-check');
  const trainings = trainer.trainings || [];
  if (trainings.length === 0) {
    container.innerHTML = '<div style="font-size:.75rem;color:rgba(255,255,255,.3)">No trainings available. Create trainings first.</div>';
  } else {
    container.innerHTML = trainings.map(tr => `
      <label style="display:flex;align-items:center;gap:8px;font-size:.75rem;color:rgba(255,255,255,.7);cursor:pointer">
        <input type="checkbox" value="${tr.id}" style="width:auto;cursor:pointer"> ${tr.title}
      </label>
    `).join('');
  }
}

function closeStudentModal() { document.getElementById('studentModal').classList.remove('show'); }

function saveStudent() {
  const name = document.getElementById('s-name').value.trim();
  const email = document.getElementById('s-email').value.trim();
  if (!name || !email) { alert('Please fill in name and email.'); return; }
  
  const code = document.getElementById('s-access-code').textContent;
  const checkedTrainings = [...document.querySelectorAll('#s-trainings-check input:checked')].map(c => c.value);
  
  const students = getStudents();
  const student = {
    id: 'stu_' + Date.now(),
    name,
    email,
    accessCode: code,
    trainerId: session.id,
    enrolledTrainings: checkedTrainings,
    createdAt: new Date().toISOString()
  };
  students.push(student);
  saveStudents(students);
  
  closeStudentModal();
  renderStudents();
  showToast('✅ Student created! Code: ' + code);
}

function deleteStudent(id) {
  if (!confirm('Delete this student?')) return;
  const students = getStudents().filter(s => s.id !== id);
  saveStudents(students);
  renderStudents();
  showToast('Student deleted.');
}

function renderStudents() {
  const students = getStudents().filter(s => s.trainerId === session.id);
  const list = document.getElementById('studentList');
  const empty = document.getElementById('emptyStudents');
  
  if (students.length === 0) {
    list.innerHTML = '';
    list.appendChild(empty);
    empty.style.display = '';
    return;
  }
  
  const trainer = getCurrentTrainer();
  const trainings = trainer.trainings || [];
  
  empty.style.display = 'none';
  list.innerHTML = students.map(s => {
    const enrolled = (s.enrolledTrainings || []).map(tid => {
      const tr = trainings.find(t => t.id === tid);
      return tr ? `<span style="font-size:.65rem;padding:3px 8px;background:rgba(99,102,241,.1);color:#a78bfa;border:1px solid rgba(99,102,241,.2);border-radius:6px">${tr.title}</span>` : '';
    }).join(' ');
    
    return `
      <div class="student-card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
          <div style="display:flex;align-items:center;gap:12px">
            <div style="width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,var(--orange),var(--amber));display:flex;align-items:center;justify-content:center;font-size:.85rem;font-weight:700;box-shadow:0 0 12px rgba(245,158,11,.4)">${(s.name||'?').charAt(0).toUpperCase()}</div>
            <div>
              <div style="font-size:.92rem;font-weight:700">${s.name}</div>
              <div style="font-size:.72rem;color:rgba(255,255,255,.35)">${s.email}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            <span style="font-size:.68rem;padding:4px 10px;background:rgba(16,185,129,.08);color:#34d399;border:1px solid rgba(16,185,129,.2);border-radius:8px;font-family:monospace;font-weight:700">🔑 ${s.accessCode}</span>
            <button class="btn-delete" onclick="deleteStudent('${s.id}')" style="padding:6px 12px;font-size:.7rem">🗑</button>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:4px">${enrolled || '<span style="font-size:.7rem;color:rgba(255,255,255,.2)">No enrollments</span>'}</div>
      </div>
    `;
  }).join('');
}

/* ── CERTIFICATES ── */
function getCertificates() { return JSON.parse(localStorage.getItem('nx_certificates') || '[]'); }
function saveCertificates(c) { localStorage.setItem('nx_certificates', JSON.stringify(c)); }

function openCertModal() {
  const modal = document.getElementById('certModal');
  modal.classList.add('show');
  
  // Generate cert code
  const code = 'CERT-' + Math.random().toString(36).substring(2, 8).toUpperCase();
  document.getElementById('cert-code-preview').textContent = code;
  
  // Populate dropdowns
  const students = getStudents().filter(s => s.trainerId === session.id);
  const trainer = getCurrentTrainer();
  const trainings = trainer.trainings || [];
  
  const studentSelect = document.getElementById('cert-student');
  studentSelect.innerHTML = '<option value="">Select student...</option>' + 
    students.map(s => `<option value="${s.id}">${s.name} (${s.email})</option>`).join('');
  
  const trainingSelect = document.getElementById('cert-training');
  trainingSelect.innerHTML = '<option value="">Select training...</option>' + 
    trainings.map(t => `<option value="${t.id}">${t.title}</option>`).join('');
}

function closeCertModal() { document.getElementById('certModal').classList.remove('show'); }

function issueCertificate() {
  const studentId = document.getElementById('cert-student').value;
  const trainingId = document.getElementById('cert-training').value;
  if (!studentId || !trainingId) { alert('Please select both student and training.'); return; }
  
  const students = getStudents();
  const student = students.find(s => s.id === studentId);
  const trainer = getCurrentTrainer();
  const training = (trainer.trainings || []).find(t => t.id === trainingId);
  
  if (!student || !training) { alert('Invalid selection.'); return; }
  
  const code = document.getElementById('cert-code-preview').textContent;
  const certs = getCertificates();
  certs.push({
    id: 'cert_' + Date.now(),
    code,
    studentId: student.id,
    studentName: student.name,
    trainingId: training.id,
    trainingTitle: training.title,
    trainerId: session.id,
    trainerCompany: trainer.company || '',
    issueDate: new Date().toISOString()
  });
  saveCertificates(certs);
  
  closeCertModal();
  renderCertificates();
  showToast('🏆 Certificate issued: ' + code);
}

function deleteCert(id) {
  if (!confirm('Delete this certificate?')) return;
  const certs = getCertificates().filter(c => c.id !== id);
  saveCertificates(certs);
  renderCertificates();
  showToast('Certificate deleted.');
}

function renderCertificates() {
  const certs = getCertificates().filter(c => c.trainerId === session.id);
  const list = document.getElementById('certList');
  const empty = document.getElementById('emptyCerts');
  
  if (certs.length === 0) {
    list.innerHTML = '';
    list.appendChild(empty);
    empty.style.display = '';
    return;
  }
  
  empty.style.display = 'none';
  list.innerHTML = certs.map(c => `
    <div class="cert-card">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div style="display:flex;align-items:center;gap:12px">
          <div style="width:42px;height:42px;border-radius:12px;background:linear-gradient(135deg,rgba(16,185,129,.15),rgba(6,182,212,.1));border:1px solid rgba(16,185,129,.2);display:flex;align-items:center;justify-content:center;font-size:1.2rem">🏆</div>
          <div>
            <div style="font-size:.88rem;font-weight:700">${c.studentName}</div>
            <div style="font-size:.72rem;color:rgba(255,255,255,.35)">${c.trainingTitle}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-size:.68rem;padding:4px 10px;background:rgba(245,158,11,.08);color:#fbbf24;border:1px solid rgba(245,158,11,.15);border-radius:8px;font-family:monospace;font-weight:700">${c.code}</span>
          <span style="font-size:.65rem;color:rgba(255,255,255,.25)">${new Date(c.issueDate).toLocaleDateString()}</span>
          <button class="btn-delete" onclick="deleteCert('${c.id}')" style="padding:6px 12px;font-size:.7rem">🗑</button>
        </div>
      </div>
    </div>
  `).join('');
}

/* ── COURSE MATERIALS ── */
function getMaterials() { return JSON.parse(localStorage.getItem('nx_course_materials') || '[]'); }
function saveMaterialsData(m) { localStorage.setItem('nx_course_materials', JSON.stringify(m)); }

function openMaterialModal() {
  document.getElementById('materialModal').classList.add('show');
  document.getElementById('m-title').value = '';
  document.getElementById('m-url').value = '';
  document.getElementById('m-desc').value = '';
  document.getElementById('m-type').selectedIndex = 0;
  
  const trainer = getCurrentTrainer();
  const trainings = trainer.trainings || [];
  const sel = document.getElementById('m-training');
  sel.innerHTML = '<option value="">Select training...</option>' + 
    trainings.map(t => `<option value="${t.id}">${t.title}</option>`).join('');
}

function closeMaterialModal() { document.getElementById('materialModal').classList.remove('show'); }

function saveMaterial() {
  const trainingId = document.getElementById('m-training').value;
  const type = document.getElementById('m-type').value;
  const title = document.getElementById('m-title').value.trim();
  const url = document.getElementById('m-url').value.trim();
  if (!trainingId || !title || !url) { alert('Please fill in training, title, and URL.'); return; }
  
  const materials = getMaterials();
  materials.push({
    id: 'mat_' + Date.now(),
    trainerId: session.id,
    trainingId,
    type,
    title,
    url,
    description: document.getElementById('m-desc').value.trim(),
    createdAt: new Date().toISOString()
  });
  saveMaterialsData(materials);
  
  closeMaterialModal();
  renderMaterials();
  showToast('✅ Material added!');
}

function deleteMaterial(id) {
  if (!confirm('Delete this material?')) return;
  const materials = getMaterials().filter(m => m.id !== id);
  saveMaterialsData(materials);
  renderMaterials();
  showToast('Material deleted.');
}

function populateTrainingFilters() {
  const trainer = getCurrentTrainer();
  const trainings = trainer.trainings || [];
  
  const sel = document.getElementById('materialFilterTraining');
  sel.innerHTML = '<option value="all">All Trainings</option>' + 
    trainings.map(t => `<option value="${t.id}">${t.title}</option>`).join('');
}

function renderMaterials() {
  const filter = document.getElementById('materialFilterTraining').value;
  let materials = getMaterials().filter(m => m.trainerId === session.id);
  if (filter !== 'all') materials = materials.filter(m => m.trainingId === filter);
  
  const list = document.getElementById('materialList');
  const empty = document.getElementById('emptyMaterials');
  
  if (materials.length === 0) {
    list.innerHTML = '';
    list.appendChild(empty);
    empty.style.display = '';
    return;
  }
  
  const trainer = getCurrentTrainer();
  const trainings = trainer.trainings || [];
  
  const typeIcons = { video: '🎬', document: '📄', support: '📦' };
  const typeColors = { video: '#a78bfa', document: '#fbbf24', support: '#34d399' };
  
  empty.style.display = 'none';
  list.innerHTML = materials.map(m => {
    const tr = trainings.find(t => t.id === m.trainingId);
    return `
      <div class="material-card">
        <div style="display:flex;align-items:center;justify-content:space-between">
          <div style="display:flex;align-items:center;gap:12px">
            <div style="width:42px;height:42px;border-radius:12px;background:rgba(${m.type==='video'?'167,139,250':m.type==='document'?'245,158,11':'16,185,129'},.1);border:1px solid rgba(${m.type==='video'?'167,139,250':m.type==='document'?'245,158,11':'16,185,129'},.2);display:flex;align-items:center;justify-content:center;font-size:1.2rem">${typeIcons[m.type] || '📁'}</div>
            <div>
              <div style="font-size:.88rem;font-weight:700">${m.title}</div>
              <div style="font-size:.72rem;color:rgba(255,255,255,.35)">${tr ? tr.title : 'Unknown Training'} · <span style="color:${typeColors[m.type]}">${m.type}</span></div>
              ${m.description ? `<div style="font-size:.7rem;color:rgba(255,255,255,.25);margin-top:2px">${m.description}</div>` : ''}
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            <a href="${m.url}" target="_blank" style="padding:6px 14px;background:rgba(99,102,241,.08);border:1px solid rgba(99,102,241,.2);border-radius:8px;color:#a78bfa;font-size:.72rem;font-weight:600;text-decoration:none;transition:all .3s" onmouseenter="this.style.background='rgba(99,102,241,.15)'" onmouseleave="this.style.background='rgba(99,102,241,.08)'">🔗 Open</a>
            <button class="btn-delete" onclick="deleteMaterial('${m.id}')" style="padding:6px 12px;font-size:.7rem">🗑</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

/* ── SCHEDULES ── */
function getSchedules() { return JSON.parse(localStorage.getItem('nx_schedules') || '[]'); }
function saveSchedulesData(s) { localStorage.setItem('nx_schedules', JSON.stringify(s)); }

function openScheduleModal() {
  document.getElementById('scheduleModal').classList.add('show');
  document.getElementById('ev-title').value = '';
  document.getElementById('ev-date').value = '';
  document.getElementById('ev-time').value = '';
  document.getElementById('ev-desc').value = '';
  
  const trainer = getCurrentTrainer();
  const trainings = trainer.trainings || [];
  const sel = document.getElementById('ev-training');
  sel.innerHTML = '<option value="">Select training...</option>' + 
    trainings.map(t => `<option value="${t.id}">${t.title}</option>`).join('');
}

function closeScheduleModal() { document.getElementById('scheduleModal').classList.remove('show'); }

function saveSchedule() {
  const trainingId = document.getElementById('ev-training').value;
  const type = document.getElementById('ev-type').value;
  const title = document.getElementById('ev-title').value.trim();
  const date = document.getElementById('ev-date').value;
  if (!trainingId || !title || !date) { alert('Please fill in training, title, and date.'); return; }
  
  const schedules = getSchedules();
  schedules.push({
    id: 'sch_' + Date.now(),
    trainerId: session.id,
    trainingId,
    type,
    title,
    date,
    time: document.getElementById('ev-time').value,
    description: document.getElementById('ev-desc').value.trim(),
    createdAt: new Date().toISOString()
  });
  saveSchedulesData(schedules);
  
  closeScheduleModal();
  renderSchedules();
  showToast('✅ Event added!');
}

function deleteSchedule(id) {
  if (!confirm('Delete this event?')) return;
  const schedules = getSchedules().filter(s => s.id !== id);
  saveSchedulesData(schedules);
  renderSchedules();
  showToast('Event deleted.');
}

function renderSchedules() {
  const schedules = getSchedules().filter(s => s.trainerId === session.id).sort((a, b) => new Date(a.date) - new Date(b.date));
  const list = document.getElementById('scheduleList');
  const empty = document.getElementById('emptySchedules');
  
  if (schedules.length === 0) {
    list.innerHTML = '';
    list.appendChild(empty);
    empty.style.display = '';
    return;
  }
  
  const trainer = getCurrentTrainer();
  const trainings = trainer.trainings || [];
  const typeIcons = { session: '📚', deadline: '⏰', announcement: '📢' };
  const typeColors = { session: '#a78bfa', deadline: '#f87171', announcement: '#fbbf24' };
  
  empty.style.display = 'none';
  list.innerHTML = schedules.map(s => {
    const tr = trainings.find(t => t.id === s.trainingId);
    const isPast = new Date(s.date) < new Date();
    return `
      <div class="schedule-card" style="${isPast ? 'opacity:.5' : ''}">
        <div style="display:flex;align-items:center;justify-content:space-between">
          <div style="display:flex;align-items:center;gap:14px">
            <div style="text-align:center;min-width:50px">
              <div style="font-size:1.4rem;font-weight:900;color:${typeColors[s.type]}">${new Date(s.date).getDate()}</div>
              <div style="font-size:.6rem;color:rgba(255,255,255,.3);text-transform:uppercase">${new Date(s.date).toLocaleDateString('en', {month:'short',year:'numeric'})}</div>
            </div>
            <div>
              <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">
                <span style="font-size:.9rem">${typeIcons[s.type]}</span>
                <span style="font-size:.88rem;font-weight:700">${s.title}</span>
                <span style="font-size:.6rem;padding:2px 8px;background:rgba(${s.type==='session'?'167,139,250':s.type==='deadline'?'248,113,113':'245,158,11'},.1);color:${typeColors[s.type]};border-radius:6px;font-weight:700;text-transform:uppercase">${s.type}</span>
              </div>
              <div style="font-size:.72rem;color:rgba(255,255,255,.35)">${tr ? tr.title : ''} ${s.time ? '· ' + s.time : ''}</div>
              ${s.description ? `<div style="font-size:.7rem;color:rgba(255,255,255,.25);margin-top:2px">${s.description}</div>` : ''}
            </div>
          </div>
          <button class="btn-delete" onclick="deleteSchedule('${s.id}')" style="padding:6px 12px;font-size:.7rem">🗑</button>
        </div>
      </div>
    `;
  }).join('');
}

/* ── NOTIFICATIONS ── */
function getNotifications() { return JSON.parse(localStorage.getItem('nx_notifications') || '[]'); }
function saveNotifications(n) { localStorage.setItem('nx_notifications', JSON.stringify(n)); }

function populateNotifStudents() {
  const students = getStudents().filter(s => s.trainerId === session.id);
  const sel = document.getElementById('notif-student');
  sel.innerHTML = '<option value="all">📣 All Students</option>' + 
    students.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
}

function sendNotification() {
  const title = document.getElementById('notif-title').value.trim();
  const message = document.getElementById('notif-message').value.trim();
  const type = document.getElementById('notif-type').value;
  const targetStudent = document.getElementById('notif-student').value;
  
  if (!title || !message) { alert('Please fill in title and message.'); return; }
  
  const notifs = getNotifications();
  
  if (targetStudent === 'all') {
    const students = getStudents().filter(s => s.trainerId === session.id);
    students.forEach(s => {
      notifs.push({
        id: 'notif_' + Date.now() + '_' + s.id,
        trainerId: session.id,
        studentId: s.id,
        title, message, type,
        read: false,
        createdAt: new Date().toISOString()
      });
    });
  } else {
    notifs.push({
      id: 'notif_' + Date.now(),
      trainerId: session.id,
      studentId: targetStudent,
      title, message, type,
      read: false,
      createdAt: new Date().toISOString()
    });
  }
  
  saveNotifications(notifs);
  document.getElementById('notif-title').value = '';
  document.getElementById('notif-message').value = '';
  showToast('📤 Notification sent!');
}

/* ── PARTICLE CANVAS ── */
const cvs = document.getElementById('canvas'), ctx = cvs.getContext('2d');
let W, H, pts = [];
function resize() { W = cvs.width = innerWidth; H = cvs.height = innerHeight; }
resize(); window.addEventListener('resize', resize);
for (let i = 0; i < 60; i++) pts.push({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, vx: (Math.random() - .5) * .2, vy: (Math.random() - .5) * .2, r: Math.random() * 1.5 + .5, a: Math.random() * .3 + .05 });
(function draw() {
  ctx.clearRect(0, 0, W, H);
  pts.forEach(p => {
    p.x += p.vx; p.y += p.vy;
    if (p.x < 0) p.x = W; if (p.x > W) p.x = 0; if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(245,158,11,${p.a})`; ctx.fill();
  });
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 120) { ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[j].x, pts[j].y); ctx.strokeStyle = `rgba(245,158,11,${.12 * (1 - d / 120)})`; ctx.lineWidth = .5; ctx.stroke(); }
  }
  requestAnimationFrame(draw);
})();

/* ── INIT ── */
if (typeof TrainingAdsEngine !== 'undefined') {
  TrainingAdsEngine.cleanExpiredTrainings();
}
loadCompanyInfo();
renderTrainings();
updateStats();
updateTokenUI();

