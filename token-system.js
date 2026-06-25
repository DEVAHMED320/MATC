/* ═══════════════════════════════════════════════════════════════
   NEXARISE — TOKEN SYSTEM v1.0
   • Free users: 1000 tokens total
   • Pro users: Unlimited
   • Each AI call costs tokens (configurable per tool)
   • When tokens exhausted → show upgrade paywall modal
   ═══════════════════════════════════════════════════════════════ */

'use strict';

const NexaTokens = (() => {

  const FREE_QUOTA = 1000;

  // Cost per operation (in tokens)
  const COSTS = {
    cv_build:        80,   // CV Builder AI generation
    cv_analyze:      120,  // CV Analyzer full report
    motivation:      100,  // Motivation letter
    gap_analysis:    150,  // Gap analysis session message
    mock_interview:  60,   // Mock interview message
    company_interview: 60, // Company interview message
    skill_assessment: 180, // Full skill assessment
    ai_training:     200,  // AI Training generation
    career_strategist: 250,// Career strategist session
    job_search:      80,   // Job search AI query
    work_coach:      90,   // Work Coach case study generation + coaching
    library_generate: 120, // Library AI doc generation
    library_classify: 20,  // Library file classify
    chat_message:    40,   // Generic AI chat message
    cert_prep:       150,  // Dynamic study plan / questions / info generation
    diagnostic_report: 300,// Comprehensive diagnostic report generation
  };

  // ── Helpers ──
  const getSession = () => JSON.parse(localStorage.getItem('nx_session') || 'null');
  const saveSession = (s) => localStorage.setItem('nx_session', JSON.stringify(s));

  const getTokenState = () => {
    const s = getSession();
    if (!s) return null;
    // Pro users have unlimited tokens
    if (s.plan === 'pro') return { plan: 'pro', tokens: Infinity, used: 0, quota: Infinity };
    // Free users
    const used = s.tokensUsed || 0;
    return {
      plan: 'free',
      tokens: Math.max(0, FREE_QUOTA - used),
      used,
      quota: FREE_QUOTA
    };
  };

  const deductTokens = (amount) => {
    const s = getSession();
    if (!s) return false;
    if (s.plan === 'pro') return true; // Pro: always succeeds
    const used = (s.tokensUsed || 0) + amount;
    s.tokensUsed = used;
    saveSession(s);
    // Sync to users list
    try {
      const users = JSON.parse(localStorage.getItem('nx_users') || '[]');
      const idx = users.findIndex(u => u.email === s.email);
      if (idx !== -1) { users[idx].tokensUsed = used; localStorage.setItem('nx_users', JSON.stringify(users)); }
    } catch(_) {}
    return true;
  };

  // ── Check before AI call ──
  // Returns true if OK, false if blocked (and shows paywall)
  const check = (operationType) => {
    const state = getTokenState();
    if (!state) return false;
    if (state.plan === 'pro') return true;
    const cost = COSTS[operationType] || 50;
    if (state.tokens < cost) {
      showPaywall(operationType, cost, state.tokens);
      return false;
    }
    return true;
  };

  // ── Consume tokens (call AFTER successful AI response) ──
  const consume = (operationType) => {
    const state = getTokenState();
    if (!state || state.plan === 'pro') return;
    const cost = COSTS[operationType] || 50;
    deductTokens(cost);
    refreshUI();
  };

  // ── UPGRADE to Pro (redirects to contact admin) ──
  const upgradeToPro = () => {
    showContactAdminModal();
  };

  // ── CONTACT ADMIN TO UPGRADE ──
  const showContactAdminModal = () => {
    hidePaywall();
    hideTokenDetails();

    let modal = document.getElementById('nxContactAdminModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'nxContactAdminModal';
      modal.style.cssText = `
        position:fixed;inset:0;z-index:999999;
        background:rgba(0,0,0,.92);backdrop-filter:blur(24px);
        display:none;align-items:center;justify-content:center;
        opacity:0;transition:opacity .3s;
      `;
      modal.onclick = (e) => { if (e.target === modal) hideContactAdminModal(); };
      modal.innerHTML = `
        <div style="
          width:92%;max-width:520px;
          background:linear-gradient(160deg,#08061c,#0f0a2a);
          border:1px solid rgba(167,139,250,.3);
          border-radius:28px;padding:0;overflow:hidden;
          box-shadow:0 40px 100px rgba(0,0,0,.8),0 0 60px rgba(167,139,250,.1);
          animation:pwIn .35s cubic-bezier(.2,1,.4,1);
        ">
          <div id="nxContactAdminContent"></div>
        </div>
      `;
      document.body.appendChild(modal);
    }

    const lang = localStorage.getItem('nx_lang') || 'en';
    const content = document.getElementById('nxContactAdminContent');
    
    let closeBtnText = lang === 'ar' ? 'إغلاق' : lang === 'fr' ? 'Fermer' : 'Close';
    
    const contactEmail = 'admin@nexarise.com';
    const contactPhone = '+213 555 00 00 00';

    const labels = {
      ar: {
        icon: '💳',
        title: 'للترقية إلى Pro — تواصل معنا للدفع',
        subtitle: 'لا تتم الترقية تلقائياً. يرجى التواصل مع المسؤول لمعرفة تفاصيل الخلاص والبلانات المتاحة.',
        plansTitle: '📋 البلانات المتاحة',
        plan1: '<strong style="color:#a78bfa">Pro Monthly</strong> — وصول غير محدود لشهر واحد',
        plan2: '<strong style="color:#fbbf24">Pro Annual</strong> — وصول غير محدود لسنة كاملة (خصم 30%)',
        plan3: '<strong style="color:#34d399">Pro Lifetime</strong> — وصول دائم بدفعة واحدة',
        payTitle: '💰 طرق الدفع المتاحة',
        pay1: 'CCP / Baridimob',
        pay2: 'تحويل بنكي',
        pay3: 'Paysera / Wise',
        pay4: 'الدفع نقداً (في المكتب)',
        contactTitle: '📞 تواصل مع المسؤول',
        contactMsg: 'للحصول على تفاصيل الأسعار والعروض الحالية والدفع:',
        emailLabel: '📧 البريد الإلكتروني:',
        phoneLabel: '📞 الهاتف:',
        note: '✅ بعد تأكيد الدفع، سيتم تفعيل حسابك Pro خلال دقائق.'
      },
      fr: {
        icon: '💳',
        title: 'Pour passer au Pro — Contactez-nous pour le paiement',
        subtitle: 'La mise à niveau ne se fait pas automatiquement. Veuillez contacter le responsable pour connaître les détails de paiement et les forfaits disponibles.',
        plansTitle: '📋 Forfaits Disponibles',
        plan1: '<strong style="color:#a78bfa">Pro Mensuel</strong> — Accès illimité pour 1 mois',
        plan2: '<strong style="color:#fbbf24">Pro Annuel</strong> — Accès illimité pour 1 an (-30%)',
        plan3: '<strong style="color:#34d399">Pro À Vie</strong> — Accès permanent en un seul paiement',
        payTitle: '💰 Modes de Paiement',
        pay1: 'CCP / Baridimob',
        pay2: 'Virement bancaire',
        pay3: 'Paysera / Wise',
        pay4: 'Espèces (au bureau)',
        contactTitle: '📞 Contactez le Responsable',
        contactMsg: 'Pour les tarifs, offres en cours et modalités de paiement :',
        emailLabel: '📧 Email :',
        phoneLabel: '📞 Téléphone :',
        note: '✅ Après confirmation du paiement, votre compte Pro sera activé en quelques minutes.'
      },
      en: {
        icon: '💳',
        title: 'To Upgrade to Pro — Contact Us to Pay',
        subtitle: 'Upgrades are not automatic. Please contact the platform administrator for pricing details, available plans, and payment options.',
        plansTitle: '📋 Available Plans',
        plan1: '<strong style="color:#a78bfa">Pro Monthly</strong> — Unlimited access for 1 month',
        plan2: '<strong style="color:#fbbf24">Pro Annual</strong> — Unlimited access for 1 year (30% off)',
        plan3: '<strong style="color:#34d399">Pro Lifetime</strong> — Permanent access, one-time payment',
        payTitle: '💰 Payment Methods',
        pay1: 'CCP / Baridimob',
        pay2: 'Bank Transfer',
        pay3: 'Paysera / Wise',
        pay4: 'Cash (at office)',
        contactTitle: '📞 Contact the Administrator',
        contactMsg: 'For pricing, current offers, and payment instructions:',
        emailLabel: '📧 Email:',
        phoneLabel: '📞 Phone:',
        note: '✅ After payment confirmation, your Pro account will be activated within minutes.'
      }
    };

    const L = labels[lang] || labels.en;

    content.innerHTML = `
      <!-- Header -->
      <div style="background:linear-gradient(135deg,rgba(99,102,241,.12),rgba(167,139,250,.08),rgba(236,72,153,.05));padding:30px 28px 22px;text-align:center;border-bottom:1px solid rgba(255,255,255,.06)">
        <div style="font-size:2.8rem;margin-bottom:12px">${L.icon}</div>
        <h3 style="font-size:1.2rem;font-weight:900;color:#fff;margin-bottom:8px;letter-spacing:-.5px;line-height:1.3">${L.title}</h3>
        <p style="font-size:.78rem;color:rgba(255,255,255,.45);line-height:1.6;max-width:380px;margin:0 auto">${L.subtitle}</p>
      </div>

      <div style="padding:22px 28px 28px">
        <!-- Plans -->
        <div style="margin-bottom:16px">
          <div style="font-size:.65rem;font-weight:800;text-transform:uppercase;letter-spacing:1.5px;color:rgba(255,255,255,.25);margin-bottom:8px">${L.plansTitle}</div>
          <div style="display:flex;flex-direction:column;gap:6px">
            <div style="background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06);border-radius:10px;padding:10px 14px;font-size:.75rem;color:rgba(255,255,255,.6)">${L.plan1}</div>
            <div style="background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06);border-radius:10px;padding:10px 14px;font-size:.75rem;color:rgba(255,255,255,.6)">${L.plan2}</div>
            <div style="background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06);border-radius:10px;padding:10px 14px;font-size:.75rem;color:rgba(255,255,255,.6)">${L.plan3}</div>
          </div>
        </div>

        <!-- Payment Methods -->
        <div style="margin-bottom:16px">
          <div style="font-size:.65rem;font-weight:800;text-transform:uppercase;letter-spacing:1.5px;color:rgba(255,255,255,.25);margin-bottom:8px">${L.payTitle}</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            <span style="font-size:.68rem;font-weight:600;padding:5px 12px;border-radius:8px;background:rgba(99,102,241,.08);color:#a78bfa;border:1px solid rgba(99,102,241,.15)">${L.pay1}</span>
            <span style="font-size:.68rem;font-weight:600;padding:5px 12px;border-radius:8px;background:rgba(16,185,129,.08);color:#34d399;border:1px solid rgba(16,185,129,.15)">${L.pay2}</span>
            <span style="font-size:.68rem;font-weight:600;padding:5px 12px;border-radius:8px;background:rgba(245,158,11,.08);color:#fbbf24;border:1px solid rgba(245,158,11,.15)">${L.pay3}</span>
            <span style="font-size:.68rem;font-weight:600;padding:5px 12px;border-radius:8px;background:rgba(236,72,153,.08);color:#f472b6;border:1px solid rgba(236,72,153,.15)">${L.pay4}</span>
          </div>
        </div>

        <!-- Contact Info -->
        <div style="background:linear-gradient(135deg,rgba(167,139,250,.06),rgba(236,72,153,.04));border:1px solid rgba(167,139,250,.2);border-radius:14px;padding:16px;margin-bottom:16px">
          <div style="font-size:.65rem;font-weight:800;text-transform:uppercase;letter-spacing:1.5px;color:rgba(167,139,250,.6);margin-bottom:6px">${L.contactTitle}</div>
          <p style="font-size:.75rem;color:rgba(255,255,255,.5);margin-bottom:10px;line-height:1.5">${L.contactMsg}</p>
          <div style="display:flex;flex-direction:column;gap:6px">
            <a href="mailto:${contactEmail}" style="display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:10px 14px;text-decoration:none;transition:all .2s" onmouseenter="this.style.borderColor='rgba(167,139,250,.3)';this.style.background='rgba(167,139,250,.06)'" onmouseleave="this.style.borderColor='rgba(255,255,255,.08)';this.style.background='rgba(255,255,255,.04)'">
              <span style="font-size:.7rem;color:rgba(255,255,255,.4)">${L.emailLabel}</span>
              <strong style="font-size:.8rem;color:#c4b5fd;font-family:monospace">${contactEmail}</strong>
            </a>
            <a href="tel:${contactPhone.replace(/\s/g,'')}" style="display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:10px 14px;text-decoration:none;transition:all .2s" onmouseenter="this.style.borderColor='rgba(16,185,129,.3)';this.style.background='rgba(16,185,129,.06)'" onmouseleave="this.style.borderColor='rgba(255,255,255,.08)';this.style.background='rgba(255,255,255,.04)'">
              <span style="font-size:.7rem;color:rgba(255,255,255,.4)">${L.phoneLabel}</span>
              <strong style="font-size:.8rem;color:#34d399;font-family:monospace">${contactPhone}</strong>
            </a>
          </div>
        </div>

        <!-- Note -->
        <div style="font-size:.7rem;color:rgba(16,185,129,.6);text-align:center;margin-bottom:16px;line-height:1.5">${L.note}</div>

        <!-- Close Button -->
        <button onclick="NexaTokens.hideContactAdminModal()" style="
          width:100%;padding:13px;border:none;border-radius:12px;
          background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);
          color:rgba(255,255,255,.6);font-family:'Inter',sans-serif;font-size:.85rem;
          font-weight:700;cursor:pointer;transition:.2s;
        " onmouseenter="this.style.background='rgba(255,255,255,.1)';this.style.color='#fff'" onmouseleave="this.style.background='rgba(255,255,255,.05)';this.style.color='rgba(255,255,255,.6)'">
          ${closeBtnText}
        </button>
      </div>
    `;

    modal.style.display = 'flex';
    requestAnimationFrame(() => modal.style.opacity = '1');
  };

  const hideContactAdminModal = () => {
    const el = document.getElementById('nxContactAdminModal');
    if (!el) return;
    el.style.opacity = '0';
    setTimeout(() => el.style.display = 'none', 300);
  };

  // ── UI: Token Bar in Navbar ──
  const injectNavbarWidget = () => {
    const navRight = document.querySelector('.nav-right');
    if (!navRight || document.getElementById('nxTokenBar')) return;

    const widget = document.createElement('div');
    widget.id = 'nxTokenBar';
    widget.style.cssText = `
      display:flex;align-items:center;gap:10px;
      background:rgba(255,255,255,.04);
      border:1px solid rgba(255,255,255,.08);
      border-radius:50px;padding:6px 16px 6px 10px;
      cursor:pointer;transition:all .3s;
      position:relative;
    `;
    widget.onclick = () => showTokenDetails();
    widget.innerHTML = `
      <div id="nxTokenIcon" style="width:26px;height:26px;border-radius:50%;background:linear-gradient(135deg,#6366f1,#a78bfa);display:flex;align-items:center;justify-content:center;font-size:.75rem;font-weight:800;color:#fff;flex-shrink:0">⚡</div>
      <div style="min-width:100px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:3px">
          <span id="nxTokenLabel" style="font-size:.62rem;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:rgba(255,255,255,.4)">AI Tokens</span>
          <span id="nxTokenCount" style="font-size:.72rem;font-weight:800;color:#a78bfa">…</span>
        </div>
        <div style="height:3px;border-radius:3px;background:rgba(255,255,255,.06);overflow:hidden;width:100px">
          <div id="nxTokenFill" style="height:100%;border-radius:3px;transition:width .6s cubic-bezier(.2,1,.3,1);background:linear-gradient(90deg,#6366f1,#a78bfa)"></div>
        </div>
      </div>
    `;

    // Insert before the first child in nav-right
    navRight.insertBefore(widget, navRight.firstChild);
    refreshUI();
  };

  const refreshUI = () => {
    const state = getTokenState();
    if (!state) return;

    const count = document.getElementById('nxTokenCount');
    const fill = document.getElementById('nxTokenFill');
    const icon = document.getElementById('nxTokenIcon');
    const bar = document.getElementById('nxTokenBar');
    const label = document.getElementById('nxTokenLabel');

    if (!count) return;

    if (state.plan === 'pro') {
      count.textContent = '∞ Pro';
      count.style.color = '#fbbf24';
      fill.style.width = '100%';
      fill.style.background = 'linear-gradient(90deg,#f59e0b,#fbbf24)';
      icon.textContent = '👑';
      icon.style.background = 'linear-gradient(135deg,#f59e0b,#d97706)';
      if (label) label.textContent = 'Pro Plan';
      bar.style.borderColor = 'rgba(245,158,11,.3)';
    } else {
      const pct = Math.max(0, (state.tokens / FREE_QUOTA) * 100);
      count.textContent = state.tokens + ' / ' + FREE_QUOTA;

      let fillColor, textColor;
      if (pct > 50) {
        fillColor = 'linear-gradient(90deg,#6366f1,#a78bfa)';
        textColor = '#a78bfa';
      } else if (pct > 20) {
        fillColor = 'linear-gradient(90deg,#f59e0b,#fbbf24)';
        textColor = '#fbbf24';
      } else {
        fillColor = 'linear-gradient(90deg,#ef4444,#f87171)';
        textColor = '#f87171';
        bar.style.borderColor = 'rgba(239,68,68,.3)';
      }

      count.style.color = textColor;
      fill.style.width = pct + '%';
      fill.style.background = fillColor;
      icon.textContent = '⚡';
      icon.style.background = 'linear-gradient(135deg,#6366f1,#a78bfa)';
      if (label) label.textContent = 'AI Tokens';
    }
  };

  // ── PAYWALL MODAL ──
  const injectPaywallModal = () => {
    if (document.getElementById('nxPaywall')) return;
    const el = document.createElement('div');
    el.id = 'nxPaywall';
    el.style.cssText = `
      position:fixed;inset:0;z-index:99999;
      background:rgba(0,0,0,.92);backdrop-filter:blur(24px);
      display:none;align-items:center;justify-content:center;
      opacity:0;transition:opacity .4s;
    `;
    el.innerHTML = `
      <div id="nxPaywallBox" style="
        width:96%;max-width:540px;
        background:linear-gradient(160deg,#08061c,#0f0a2a);
        border:1px solid rgba(167,139,250,.3);
        border-radius:28px;padding:0;overflow:hidden;
        box-shadow:0 60px 120px rgba(0,0,0,.9),0 0 80px rgba(167,139,250,.12);
        animation:pwIn .45s cubic-bezier(.2,1,.4,1);
        position:relative;
      ">
        <style>
          @keyframes pwIn{from{opacity:0;transform:translateY(28px) scale(.96)}to{opacity:1;transform:none}}
          @keyframes pwShimmer{0%{background-position:200% center}100%{background-position:-200% center}}
          @keyframes pwPulse{0%,100%{box-shadow:0 0 0 0 rgba(167,139,250,.3)}50%{box-shadow:0 0 30px 8px rgba(167,139,250,.15)}}
          @keyframes pwBadge{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
        </style>

        <!-- TOP GRADIENT HEADER -->
        <div style="background:linear-gradient(135deg,rgba(99,102,241,.15),rgba(167,139,250,.1),rgba(236,72,153,.08));padding:36px 36px 28px;text-align:center;border-bottom:1px solid rgba(255,255,255,.06);position:relative;overflow:hidden">
          <div style="position:absolute;inset:0;background:linear-gradient(90deg,transparent 0%,rgba(255,255,255,.04) 50%,transparent 100%);background-size:200% 100%;animation:pwShimmer 3s linear infinite"></div>
          
          <!-- Token depleted icon -->
          <div id="nxPwIcon" style="width:72px;height:72px;border-radius:20px;background:linear-gradient(135deg,#6366f1,#a78bfa,#ec4899);margin:0 auto 18px;display:flex;align-items:center;justify-content:center;font-size:2rem;box-shadow:0 12px 40px rgba(99,102,241,.5);animation:pwPulse 2s ease-in-out infinite;position:relative;z-index:1">⚡</div>
          
          <div id="nxPwBadge" style="display:inline-flex;align-items:center;gap:6px;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.3);border-radius:50px;padding:5px 16px;font-size:.68rem;font-weight:800;color:#f87171;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:16px;position:relative;z-index:1">
            ⚠ AI Tokens Depleted
          </div>
          
          <h2 id="nxPwTitle" style="font-size:1.7rem;font-weight:900;color:#fff;letter-spacing:-1px;margin-bottom:10px;line-height:1.2;position:relative;z-index:1">
            You've used all your<br><span style="background:linear-gradient(135deg,#a78bfa,#ec4899);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent">Free AI Tokens</span>
          </h2>
          <p id="nxPwSub" style="font-size:.88rem;color:rgba(255,255,255,.45);line-height:1.6;position:relative;z-index:1">
            Upgrade to <strong style="color:#c4b5fd">NexaRise Pro</strong> and get unlimited AI access to all tools — forever.
          </p>
        </div>

        <!-- PRO BENEFITS -->
        <div style="padding:24px 36px">
          
          <!-- Price badge -->
          <div style="text-align:center;margin-bottom:22px">
            <div style="display:inline-block;background:linear-gradient(135deg,rgba(167,139,250,.12),rgba(236,72,153,.08));border:1px solid rgba(167,139,250,.3);border-radius:16px;padding:12px 28px;animation:pwBadge 2s ease-in-out infinite">
              <span style="font-size:2.2rem;font-weight:900;color:#fff;letter-spacing:-2px">Pro</span>
              <span style="font-size:.8rem;color:rgba(255,255,255,.4);margin-left:8px">Unlimited Access</span>
            </div>
          </div>

          <!-- Features list -->
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:24px">
            ${[
              ['♾️','Unlimited AI Tokens'],
              ['🚀','All Tools Unlocked'],
              ['📄','Unlimited CV Builder'],
              ['🎤','Unlimited Interviews'],
              ['🧪','Unlimited Assessments'],
              ['🎓','Full Training Academy'],
              ['🧠','Career Strategist AI'],
              ['📊','Advanced Analytics'],
            ].map(([icon, text]) => `
              <div style="display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06);border-radius:10px;padding:8px 12px">
                <span style="font-size:1rem">${icon}</span>
                <span style="font-size:.75rem;font-weight:600;color:rgba(255,255,255,.65)">${text}</span>
              </div>
            `).join('')}
          </div>

          <!-- CTA Buttons -->
          <button id="nxPwUpgradeBtn" onclick="NexaTokens.upgradeToPro()" style="
            width:100%;padding:16px;border:none;border-radius:16px;
            background:linear-gradient(135deg,#6366f1 0%,#a78bfa 50%,#ec4899 100%);
            background-size:200% 100%;
            color:#fff;font-family:'Inter',sans-serif;font-size:1rem;font-weight:800;
            cursor:pointer;transition:all .4s;letter-spacing:.3px;
            box-shadow:0 12px 40px rgba(99,102,241,.5);
            margin-bottom:10px;
            position:relative;overflow:hidden;
          " onmouseenter="this.style.backgroundPosition='100% 0';this.style.transform='translateY(-2px)';this.style.boxShadow='0 18px 50px rgba(99,102,241,.7)'" onmouseleave="this.style.backgroundPosition='0% 0';this.style.transform='';this.style.boxShadow='0 12px 40px rgba(99,102,241,.5)'">
            👑 Upgrade to Pro — Unlimited Access
          </button>
          
          <button onclick="NexaTokens.hidePaywall()" style="
            width:100%;padding:12px;border:1px solid rgba(255,255,255,.08);
            border-radius:12px;background:transparent;
            color:rgba(255,255,255,.3);font-family:'Inter',sans-serif;font-size:.82rem;
            cursor:pointer;transition:all .3s;letter-spacing:.3px;
          " onmouseenter="this.style.color='rgba(255,255,255,.55)';this.style.borderColor='rgba(255,255,255,.15)'" onmouseleave="this.style.color='rgba(255,255,255,.3)';this.style.borderColor='rgba(255,255,255,.08)'">
            Maybe later
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(el);
  };

  // ── TOKEN DETAILS MODAL (click on token bar) ──
  const injectDetailsModal = () => {
    if (document.getElementById('nxTokenDetails')) return;
    const el = document.createElement('div');
    el.id = 'nxTokenDetails';
    el.style.cssText = `
      position:fixed;inset:0;z-index:99998;
      background:rgba(0,0,0,.85);backdrop-filter:blur(16px);
      display:none;align-items:center;justify-content:center;
      opacity:0;transition:opacity .3s;
    `;
    el.onclick = (e) => { if(e.target === el) hideTokenDetails(); };
    el.innerHTML = `
      <div id="nxTDBox" style="
        width:96%;max-width:440px;
        background:linear-gradient(160deg,#08061c,#0f0a2a);
        border:1px solid rgba(99,102,241,.25);
        border-radius:24px;padding:32px;
        box-shadow:0 40px 100px rgba(0,0,0,.8);
        animation:pwIn .35s cubic-bezier(.2,1,.4,1);
      ">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px">
          <div style="display:flex;align-items:center;gap:12px">
            <div style="width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,#6366f1,#a78bfa);display:flex;align-items:center;justify-content:center;font-size:1.1rem">⚡</div>
            <div>
              <div style="font-size:1rem;font-weight:800;color:#fff;letter-spacing:-.3px">AI Token Balance</div>
              <div style="font-size:.7rem;color:rgba(255,255,255,.3)">Your usage & plan details</div>
            </div>
          </div>
          <button onclick="NexaTokens.hideTokenDetails()" style="background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);color:rgba(255,255,255,.5);width:32px;height:32px;border-radius:9px;cursor:pointer;font-size:1rem;display:flex;align-items:center;justify-content:center;transition:.2s" onmouseenter="this.style.background='rgba(255,255,255,.1)'" onmouseleave="this.style.background='rgba(255,255,255,.05)'">✕</button>
        </div>
        
        <div id="nxTDContent"></div>
        
        <div id="nxTDProBtn" style="margin-top:18px"></div>
      </div>
    `;
    document.body.appendChild(el);
  };

  const showTokenDetails = () => {
    injectDetailsModal();
    const state = getTokenState();
    if (!state) return;

    const content = document.getElementById('nxTDContent');
    const proBtn = document.getElementById('nxTDProBtn');

    if (state.plan === 'pro') {
      content.innerHTML = `
        <div style="text-align:center;padding:16px 0">
          <div style="font-size:3rem;margin-bottom:12px">👑</div>
          <div style="font-size:1.4rem;font-weight:900;color:#fbbf24;letter-spacing:-1px;margin-bottom:6px">Pro Plan Active</div>
          <div style="font-size:.85rem;color:rgba(255,255,255,.4);line-height:1.6">You have <strong style="color:#fbbf24">unlimited</strong> AI tokens.<br>Enjoy all tools without any restrictions.</div>
        </div>
        <div style="background:rgba(245,158,11,.06);border:1px solid rgba(245,158,11,.15);border-radius:14px;padding:16px;margin-top:16px;text-align:center">
          <div style="font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:rgba(245,158,11,.7);margin-bottom:4px">Status</div>
          <div style="font-size:.9rem;color:#fbbf24;font-weight:700">✅ Unlimited Access — All tools unlocked</div>
        </div>
      `;
      proBtn.innerHTML = '';
    } else {
      const pct = Math.max(0, (state.tokens / FREE_QUOTA) * 100);
      let barColor = '#a78bfa', statusColor = '#a78bfa', statusText = 'Healthy';
      if (pct <= 20) { barColor = '#ef4444'; statusColor = '#f87171'; statusText = 'Critical — Upgrade Now!'; }
      else if (pct <= 50) { barColor = '#f59e0b'; statusColor = '#fbbf24'; statusText = 'Running Low'; }

      content.innerHTML = `
        <div style="background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);border-radius:16px;padding:20px;margin-bottom:16px">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
            <span style="font-size:.75rem;font-weight:700;color:rgba(255,255,255,.5)">Remaining Tokens</span>
            <span style="font-size:1.5rem;font-weight:900;color:${statusColor}">${state.tokens}</span>
          </div>
          <div style="height:8px;border-radius:8px;background:rgba(255,255,255,.06);overflow:hidden;margin-bottom:8px">
            <div style="height:100%;border-radius:8px;width:${pct}%;background:linear-gradient(90deg,${barColor},${barColor}aa);transition:width .6s ease"></div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:.68rem;color:rgba(255,255,255,.3)">
            <span>0</span><span>Status: <strong style="color:${statusColor}">${statusText}</strong></span><span>${FREE_QUOTA}</span>
          </div>
        </div>
        
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px">
          <div style="background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06);border-radius:12px;padding:14px;text-align:center">
            <div style="font-size:1.3rem;font-weight:900;color:#fff">${state.used}</div>
            <div style="font-size:.65rem;color:rgba(255,255,255,.3);text-transform:uppercase;letter-spacing:.8px;margin-top:2px">Used</div>
          </div>
          <div style="background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06);border-radius:12px;padding:14px;text-align:center">
            <div style="font-size:1.3rem;font-weight:900;color:#fff">${FREE_QUOTA}</div>
            <div style="font-size:.65rem;color:rgba(255,255,255,.3);text-transform:uppercase;letter-spacing:.8px;margin-top:2px">Free Quota</div>
          </div>
        </div>
        
        <div style="background:rgba(99,102,241,.05);border:1px solid rgba(99,102,241,.15);border-radius:12px;padding:12px 16px">
          <div style="font-size:.72rem;font-weight:700;color:#a78bfa;margin-bottom:6px">💡 Token Cost Guide</div>
          <div style="display:flex;flex-wrap:wrap;gap:5px">
            ${Object.entries(COSTS).slice(0, 8).map(([k, v]) => `
              <div style="display:flex;align-items:center;gap:4px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.05);border-radius:7px;padding:3px 8px;font-size:.62rem;color:rgba(255,255,255,.45)">
                <span style="color:#a78bfa;font-weight:700">${v}⚡</span> ${k.replace(/_/g,' ')}
              </div>
            `).join('')}
          </div>
        </div>
      `;

      proBtn.innerHTML = `
        <button onclick="NexaTokens.upgradeToPro();NexaTokens.hideTokenDetails();" style="
          width:100%;padding:14px;border:none;border-radius:14px;
          background:linear-gradient(135deg,#6366f1,#a78bfa,#ec4899);
          color:#fff;font-family:'Inter',sans-serif;font-size:.9rem;font-weight:800;
          cursor:pointer;transition:all .4s;
          box-shadow:0 8px 28px rgba(99,102,241,.4);letter-spacing:.3px;
        " onmouseenter="this.style.transform='translateY(-2px)';this.style.boxShadow='0 14px 40px rgba(99,102,241,.6)'" onmouseleave="this.style.transform='';this.style.boxShadow='0 8px 28px rgba(99,102,241,.4)'">
          👑 Upgrade to Pro — Unlimited Tokens
        </button>
      `;
    }

    const overlay = document.getElementById('nxTokenDetails');
    overlay.style.display = 'flex';
    requestAnimationFrame(() => overlay.style.opacity = '1');
  };

  const hideTokenDetails = () => {
    const el = document.getElementById('nxTokenDetails');
    if (!el) return;
    el.style.opacity = '0';
    setTimeout(() => el.style.display = 'none', 300);
  };

  const showPaywall = (op, cost, remaining) => {
    injectPaywallModal();
    const pw = document.getElementById('nxPaywall');
    const title = document.getElementById('nxPwTitle');
    const sub = document.getElementById('nxPwSub');
    const badge = document.getElementById('nxPwBadge');
    const icon = document.getElementById('nxPwIcon');

    if (remaining === 0) {
      badge.innerHTML = '⚠ AI Tokens Depleted';
      badge.style.background = 'rgba(239,68,68,.12)';
      badge.style.borderColor = 'rgba(239,68,68,.3)';
      badge.style.color = '#f87171';
      icon.textContent = '⚡';
      title.innerHTML = `You've used all your<br><span style="background:linear-gradient(135deg,#a78bfa,#ec4899);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent">Free AI Tokens</span>`;
      sub.innerHTML = `Upgrade to <strong style="color:#c4b5fd">NexaRise Pro</strong> and get unlimited AI access to all tools — forever.`;
    } else {
      badge.innerHTML = `⚡ ${remaining} tokens left — need ${cost}`;
      badge.style.background = 'rgba(245,158,11,.12)';
      badge.style.borderColor = 'rgba(245,158,11,.3)';
      badge.style.color = '#fbbf24';
      icon.textContent = '⚠️';
      title.innerHTML = `Not enough tokens for<br><span style="background:linear-gradient(135deg,#f59e0b,#ec4899);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent">this AI operation</span>`;
      sub.innerHTML = `This action costs <strong style="color:#fbbf24">${cost} tokens</strong> but you only have <strong style="color:#f87171">${remaining}</strong>. Upgrade to Pro for unlimited access.`;
    }

    pw.style.display = 'flex';
    requestAnimationFrame(() => pw.style.opacity = '1');
  };

  const hidePaywall = () => {
    const el = document.getElementById('nxPaywall');
    if (!el) return;
    el.style.opacity = '0';
    setTimeout(() => el.style.display = 'none', 400);
  };

  const showUpgradeSuccess = () => {
    const toast = document.createElement('div');
    toast.style.cssText = `
      position:fixed;top:28px;right:28px;z-index:999999;
      background:linear-gradient(135deg,rgba(245,158,11,.2),rgba(167,139,250,.15));
      border:1px solid rgba(245,158,11,.4);border-radius:16px;padding:16px 24px;
      color:#fbbf24;font-family:'Inter',sans-serif;font-size:.88rem;font-weight:700;
      backdrop-filter:blur(20px);
      display:flex;align-items:center;gap:10px;
      animation:pwIn .5s cubic-bezier(.2,1,.4,1);
      box-shadow:0 16px 48px rgba(0,0,0,.5);
    `;
    toast.innerHTML = `<span style="font-size:1.3rem">👑</span> Pro activated! Unlimited AI access unlocked.`;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity .5s'; setTimeout(() => toast.remove(), 500); }, 4000);
  };

  // ── Public API ──
  return {
    COSTS,
    FREE_QUOTA,
    getState: getTokenState,
    check,
    consume,
    upgradeToPro,
    showContactAdminModal,
    hideContactAdminModal,
    showPaywall,
    hidePaywall,
    showTokenDetails,
    hideTokenDetails,
    refreshUI,
    init() {
      injectNavbarWidget();
      injectPaywallModal();
    }
  };

})();

// Auto-init when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => NexaTokens.init());
} else {
  NexaTokens.init();
}
