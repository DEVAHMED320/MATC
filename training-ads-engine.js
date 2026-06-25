/* ══════════════════════════════════════════════════════════════
   NexaRise — Smart Training Ads Matching Engine
   Matches user profile data with available trainer programs
   ══════════════════════════════════════════════════════════════ */

const TrainingAdsEngine = {

  storedRecs: [],

  /* ── Clean expired trainings (older than 30 days) ── */
  cleanExpiredTrainings() {
    try {
      const trainers = JSON.parse(localStorage.getItem('nx_trainers') || '[]');
      const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
      let updated = false;

      trainers.forEach(trainer => {
        const initialLength = (trainer.trainings || []).length;
        trainer.trainings = (trainer.trainings || []).filter(t => {
          if (!t.createdAt) return true;
          const createdAtTime = new Date(t.createdAt).getTime();
          return createdAtTime > thirtyDaysAgo;
        });
        if ((trainer.trainings || []).length !== initialLength) {
          updated = true;
        }
      });

      if (updated) {
        localStorage.setItem('nx_trainers', JSON.stringify(trainers));
        
        // Update session if active trainer's trainings were cleaned
        const session = JSON.parse(localStorage.getItem('nx_trainer_session') || 'null');
        if (session) {
          const currentTrainer = trainers.find(t => t.id === session.id);
          if (currentTrainer) {
            session.trainings = currentTrainer.trainings;
            localStorage.setItem('nx_trainer_session', JSON.stringify(session));
          }
        }
      }
    } catch (e) {
      console.error('Error cleaning expired trainings:', e);
    }
  },

  /* ── Gather all user data from localStorage ── */
  getUserProfile() {
    const session = JSON.parse(localStorage.getItem('nx_session') || 'null');
    // CV Builder data
    const cvData = JSON.parse(localStorage.getItem('nx_cv_data') || 'null');
    // CV Analyzer reports
    const cvReports = JSON.parse(localStorage.getItem('nx_cv_reports') || '[]');
    // Skill assessment results
    const skillResults = JSON.parse(localStorage.getItem('nx_skill_results') || '[]');
    // Career strategist data
    const careerData = JSON.parse(localStorage.getItem('nx_career_strategist') || 'null');
    // Gap analysis
    const gapData = JSON.parse(localStorage.getItem('nx_gap_analysis') || '[]');
    // Training academy progress
    const trainingProgress = JSON.parse(localStorage.getItem('nx_training_progress') || '[]');
    // Interview results
    const interviewResults = JSON.parse(localStorage.getItem('nx_interview_results') || '[]');
    // Tool submissions
    const submissions = JSON.parse(localStorage.getItem('nx_tool_submissions') || '[]');

    return {
      session,
      cvData,
      cvReports,
      skillResults,
      careerData,
      gapData,
      trainingProgress,
      interviewResults,
      submissions,
      // Extracted key fields
      domain: this.extractDomain(cvData, skillResults, careerData),
      skills: this.extractSkills(cvData, cvReports, skillResults),
      level: this.extractLevel(cvData, skillResults),
      gaps: this.extractGaps(cvReports, gapData, skillResults),
      careerGoals: this.extractCareerGoals(careerData),
      language: this.extractLanguage(cvData),
      location: this.extractLocation(cvData)
    };
  },

  extractDomain(cvData, skillResults, careerData) {
    const domains = [];
    if (cvData?.experience) {
      cvData.experience.forEach(e => { if (e.title) domains.push(e.title.toLowerCase()); });
    }
    if (cvData?.domain) domains.push(cvData.domain.toLowerCase());
    if (skillResults?.length > 0) {
      const last = skillResults[skillResults.length - 1];
      if (last.domain) domains.push(last.domain.toLowerCase());
    }
    if (careerData?.domain) domains.push(careerData.domain.toLowerCase());
    return domains;
  },

  extractSkills(cvData, cvReports, skillResults) {
    const skills = new Set();
    if (cvData?.skills) {
      (Array.isArray(cvData.skills) ? cvData.skills : cvData.skills.split(',')).forEach(s => skills.add(s.trim().toLowerCase()));
    }
    if (cvData?.technicalSkills) {
      cvData.technicalSkills.forEach(s => skills.add(s.trim().toLowerCase()));
    }
    if (cvReports?.length > 0) {
      const last = cvReports[cvReports.length - 1];
      if (last.strengths) last.strengths.forEach(s => skills.add(s.toLowerCase()));
    }
    return [...skills];
  },

  extractLevel(cvData, skillResults) {
    if (skillResults?.length > 0) {
      const last = skillResults[skillResults.length - 1];
      const score = last.overallScore || last.score || 0;
      if (score >= 80) return 'Advanced';
      if (score >= 50) return 'Intermediate';
      return 'Beginner';
    }
    if (cvData?.experience?.length >= 5) return 'Advanced';
    if (cvData?.experience?.length >= 2) return 'Intermediate';
    return 'Beginner';
  },

  extractGaps(cvReports, gapData, skillResults) {
    const gaps = [];
    if (cvReports?.length > 0) {
      const last = cvReports[cvReports.length - 1];
      if (last.weaknesses) gaps.push(...last.weaknesses);
      if (last.missingSkills) gaps.push(...last.missingSkills);
      if (last.improvements) gaps.push(...last.improvements);
    }
    if (gapData?.length > 0) {
      const last = gapData[gapData.length - 1];
      if (last.gaps) gaps.push(...last.gaps);
      if (last.recommendations) gaps.push(...last.recommendations);
    }
    if (skillResults?.length > 0) {
      const last = skillResults[skillResults.length - 1];
      if (last.weakAreas) gaps.push(...last.weakAreas);
    }
    return gaps.map(g => (typeof g === 'string' ? g : '').toLowerCase());
  },

  extractCareerGoals(careerData) {
    if (!careerData) return [];
    const goals = [];
    if (careerData.targetRole) goals.push(careerData.targetRole.toLowerCase());
    if (careerData.goals) goals.push(...careerData.goals.map(g => g.toLowerCase()));
    if (careerData.shortTermGoal) goals.push(careerData.shortTermGoal.toLowerCase());
    return goals;
  },

  extractLanguage(cvData) {
    if (cvData?.languages) return cvData.languages;
    return [];
  },

  extractLocation(cvData) {
    if (cvData?.location) return cvData.location.toLowerCase();
    if (cvData?.city) return cvData.city.toLowerCase();
    return '';
  },

  /* ── Get all available trainings from all trainers ── */
  getAllTrainings() {
    this.cleanExpiredTrainings();
    const trainers = JSON.parse(localStorage.getItem('nx_trainers') || '[]');
    const allTrainings = [];
    trainers.forEach(trainer => {
      if (trainer.trainings && trainer.verified) {
        trainer.trainings.forEach(t => {
          allTrainings.push({
            ...t,
            trainerId: trainer.id,
            companyName: trainer.company,
            companySector: trainer.sector,
            companyLocation: trainer.location,
            companyDesc: trainer.companyDesc,
            companyWebsite: trainer.website,
            companyPhone: trainer.phone,
            companyEmail: trainer.email,
            companyCerts: trainer.certifications,
            companyMethodology: trainer.methodology,
            companyScheduleType: trainer.scheduleType,
            companyAdvantages: trainer.advantages,
            companyPledgeSigned: trainer.pledgeSigned
          });
        });
      }
    });
    return allTrainings;
  },

  /* ── CORE: Calculate match score ── */
  calculateMatch(training, userProfile) {
    let score = 0;
    const reasons = [];
    const maxScore = 100;

    // 1) DOMAIN MATCH (40 points)
    let domainScore = 0;
    const tDomain = (training.domain || '').toLowerCase();
    userProfile.domain.forEach(d => {
      if (tDomain.includes(d) || d.includes(tDomain)) domainScore = 40;
      // Partial match
      const words = d.split(/\s+/);
      words.forEach(w => { if (w.length > 3 && tDomain.includes(w)) domainScore = Math.max(domainScore, 25); });
    });
    // Career goals alignment
    userProfile.careerGoals.forEach(g => {
      if (tDomain.includes(g) || g.includes(tDomain)) domainScore = Math.max(domainScore, 35);
    });
    if (domainScore > 0) reasons.push({ text: `Matches your professional domain`, icon: '🎯', weight: 'high' });
    score += domainScore;

    // 2) SKILL GAP FILL (30 points)
    let gapScore = 0;
    const tSkills = (training.skills || []).map(s => s.toLowerCase());
    const tDesc = (training.description || '').toLowerCase();
    const tTitle = (training.title || '').toLowerCase();
    let gapsFilled = 0;

    userProfile.gaps.forEach(gap => {
      const gapWords = gap.split(/\s+/).filter(w => w.length > 3);
      gapWords.forEach(gw => {
        if (tSkills.some(s => s.includes(gw)) || tDesc.includes(gw) || tTitle.includes(gw)) {
          gapsFilled++;
        }
      });
    });

    if (gapsFilled > 0) {
      gapScore = Math.min(30, gapsFilled * 10);
      reasons.push({ text: `Addresses ${gapsFilled} skill gap${gapsFilled > 1 ? 's' : ''} identified in your profile`, icon: '🔧', weight: 'high' });
    }

    // Skills user doesn't have yet
    let newSkills = 0;
    tSkills.forEach(ts => {
      if (!userProfile.skills.some(us => us.includes(ts) || ts.includes(us))) newSkills++;
    });
    if (newSkills > 0 && gapScore < 30) {
      gapScore = Math.max(gapScore, Math.min(20, newSkills * 5));
      reasons.push({ text: `Teaches ${newSkills} new skill${newSkills > 1 ? 's' : ''} you don't have yet`, icon: '📈', weight: 'medium' });
    }
    score += gapScore;

    // 3) CAREER ROADMAP ALIGNMENT (20 points)
    let roadmapScore = 0;
    userProfile.careerGoals.forEach(goal => {
      const goalWords = goal.split(/\s+/).filter(w => w.length > 3);
      goalWords.forEach(gw => {
        if (tTitle.includes(gw) || tDesc.includes(gw) || tSkills.some(s => s.includes(gw))) {
          roadmapScore = Math.max(roadmapScore, 20);
        }
      });
    });
    if (roadmapScore > 0) reasons.push({ text: `Aligns with your career roadmap goals`, icon: '🗺️', weight: 'high' });
    score += roadmapScore;

    // 4) LEVEL MATCH (10 points)
    const tLevel = (training.level || '').toLowerCase();
    const uLevel = (userProfile.level || '').toLowerCase();
    if (tLevel === 'all levels') {
      score += 8;
      reasons.push({ text: `Suitable for all experience levels`, icon: '✅', weight: 'low' });
    } else if (tLevel === uLevel) {
      score += 10;
      reasons.push({ text: `Perfect match for your ${userProfile.level} level`, icon: '🎓', weight: 'medium' });
    } else if (
      (uLevel === 'beginner' && tLevel === 'intermediate') ||
      (uLevel === 'intermediate' && tLevel === 'advanced')
    ) {
      score += 7;
      reasons.push({ text: `A good step-up challenge for your growth`, icon: '🚀', weight: 'medium' });
    }

    // BONUS: Location match (+5)
    if (userProfile.location && training.companyLocation) {
      if (training.companyLocation.toLowerCase().includes(userProfile.location)) {
        score = Math.min(100, score + 5);
        reasons.push({ text: `Available in your area (${training.companyLocation})`, icon: '📍', weight: 'low' });
      }
    }

    // BONUS: Free training (+2)
    if (!training.price || training.price === 0) {
      score = Math.min(100, score + 2);
      reasons.push({ text: `Completely free training`, icon: '💰', weight: 'low' });
    }

    // BONUS: Certification Credibility & Accreditation Body
    if (training.certification === 'Accredited') {
      const rateBonus = training.recognitionRate ? Math.round(training.recognitionRate * 0.08) : 5; // Up to 8 points
      score = Math.min(100, score + rateBonus);
      reasons.push({
        text: `Accredited certificate (${training.recognitionRate || 100}% recognized by ${training.accreditationBody || 'recognized body'})`,
        icon: '📜',
        weight: 'high'
      });
    } else if (training.certification === 'Credible Internal') {
      score = Math.min(100, score + 4);
      reasons.push({
        text: `Credible internal certificate issued by ${training.companyName || 'provider'}`,
        icon: '📜',
        weight: 'medium'
      });
    }

    // BONUS: Certificate Authenticity & Registry Code URL
    if (training.verificationUrl) {
      score = Math.min(100, score + 3);
      reasons.push({
        text: `Certificate has a verified registry and authenticity code`,
        icon: '🛡️',
        weight: 'medium'
      });
    }

    // BONUS: Installment Payments (Tranches)
    if (training.allowInstallments === 'Yes' && training.installmentsCount > 1) {
      score = Math.min(100, score + 5);
      reasons.push({
        text: `Flexible payment plans: up to ${training.installmentsCount} installments (tranches)`,
        icon: '💳',
        weight: 'medium'
      });
    }

    // BONUS: Special Match Discount
    if (training.allowDiscount === 'Yes' && training.discountRate > 0) {
      score = Math.min(100, score + 6);
      reasons.push({
        text: `Exclusive ${training.discountRate}% NexaRise user discount available`,
        icon: '🏷️',
        weight: 'high'
      });
    }

    // BONUS: Trainer Advantages Alignment with user gaps/level
    const perks = training.companyAdvantages || [];
    if (perks.length > 0) {
      let perksCount = 0;
      const uGoalsStr = userProfile.careerGoals.join(' ');
      if (perks.includes('job') && (uGoalsStr.includes('job') || uGoalsStr.includes('career') || uGoalsStr.includes('employ'))) {
        score = Math.min(100, score + 4);
        perksCount++;
      }
      if (perks.includes('mentor') && userProfile.level === 'Beginner') {
        score = Math.min(100, score + 3);
        perksCount++;
      }
      if (perks.includes('intern') && (userProfile.level === 'Beginner' || userProfile.level === 'Intermediate')) {
        score = Math.min(100, score + 3);
        perksCount++;
      }
      if (perksCount > 0) {
        reasons.push({
          text: `Verified provider perks align with your developmental milestones`,
          icon: '🎁',
          weight: 'medium'
        });
      }
    }

    // Ensure minimum if some relevance exists
    if (score > 0 && score < 15) score = 15;

    return {
      score: Math.min(100, Math.round(score)),
      reasons: reasons.sort((a, b) => {
        const w = { high: 3, medium: 2, low: 1 };
        return (w[b.weight] || 0) - (w[a.weight] || 0);
      }).slice(0, 4)
    };
  },

  /* ── Get recommended trainings for user ── */
  getRecommendations(limit = 5) {
    const userProfile = this.getUserProfile();
    const trainings = this.getAllTrainings();

    if (trainings.length === 0) return [];

    const scored = trainings.map(t => {
      const match = this.calculateMatch(t, userProfile);
      return { ...t, matchScore: match.score, matchReasons: match.reasons };
    });

    // Sort by score descending, filter out very low matches
    scored.sort((a, b) => b.matchScore - a.matchScore);
    const filtered = scored.filter(t => t.matchScore >= 15);

    // Track views
    this.trackViews(filtered.slice(0, limit));

    return filtered.slice(0, limit);
  },

  /* ── Track ad views ── */
  trackViews(trainings) {
    const trainers = JSON.parse(localStorage.getItem('nx_trainers') || '[]');
    trainings.forEach(rec => {
      const trainerIdx = trainers.findIndex(t => t.id === rec.trainerId);
      if (trainerIdx >= 0) {
        const tIdx = (trainers[trainerIdx].trainings || []).findIndex(t => t.id === rec.id);
        if (tIdx >= 0) {
          trainers[trainerIdx].trainings[tIdx].views = (trainers[trainerIdx].trainings[tIdx].views || 0) + 1;
        }
      }
    });
    localStorage.setItem('nx_trainers', JSON.stringify(trainers));
  },

  /* ── Track ad click ── */
  trackClick(trainingId, trainerId) {
    const trainers = JSON.parse(localStorage.getItem('nx_trainers') || '[]');
    const trainerIdx = trainers.findIndex(t => t.id === trainerId);
    if (trainerIdx >= 0) {
      const tIdx = (trainers[trainerIdx].trainings || []).findIndex(t => t.id === trainingId);
      if (tIdx >= 0) {
        trainers[trainerIdx].trainings[tIdx].clicks = (trainers[trainerIdx].trainings[tIdx].clicks || 0) + 1;
      }
    }
    localStorage.setItem('nx_trainers', JSON.stringify(trainers));
  },

  /* ── Render recommendations HTML ── */
  renderAdsHTML(containerId, limit = 5) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const recs = this.getRecommendations(limit);
    this.storedRecs = recs;

    if (recs.length === 0) {
      container.innerHTML = `
        <div style="text-align:center;padding:40px 20px;color:rgba(255,255,255,.2)">
          <div style="font-size:2.5rem;margin-bottom:12px;opacity:.5">📚</div>
          <p style="font-size:.85rem;margin-bottom:6px">No training recommendations yet</p>
          <p style="font-size:.75rem;opacity:.6">Training providers haven't published programs yet, or complete your profile for better matches.</p>
        </div>`;
      return;
    }

    container.innerHTML = recs.map((t, i) => `
      <div class="rec-card" style="animation-delay:${i * .08}s" onclick="TrainingAdsEngine.trackClick('${t.id}','${t.trainerId}')">
        <div class="rec-shimmer"></div>
        <div class="rec-top">
          <div class="rec-company">
            <div class="rec-company-avatar">${(t.companyName || '?').charAt(0)}</div>
            <div>
              <div class="rec-company-name">${t.companyName || 'Training Provider'}</div>
              <div class="rec-company-sector">${t.companySector || ''}</div>
            </div>
          </div>
          <div class="rec-match ${t.matchScore >= 75 ? 'high' : t.matchScore >= 50 ? 'mid' : 'low'}">
            <div class="rec-match-val">${t.matchScore}%</div>
            <div class="rec-match-label">match</div>
          </div>
        </div>
        <div class="rec-title">${t.title}</div>
        <div class="rec-desc">${t.description || ''}</div>
        <div class="rec-badges">
          ${t.level ? `<span class="rec-badge level">${t.level}</span>` : ''}
          ${t.format ? `<span class="rec-badge format">${t.format}</span>` : ''}
          ${t.duration ? `<span class="rec-badge duration">⏱ ${t.duration}</span>` : ''}
          ${t.price > 0 ? `<span class="rec-badge price">${t.price} DZD</span>` : '<span class="rec-badge free">Free</span>'}
          ${t.certification && t.certification.includes('Accredited') ? '<span class="rec-badge cert">📜 Certified</span>' : ''}
        </div>
        <div class="rec-reasons">
          <div class="rec-reasons-title">Why this training suits you:</div>
          ${t.matchReasons.map(r => `
            <div class="rec-reason"><span>${r.icon}</span> ${r.text}</div>
          `).join('')}
        </div>
        ${t.skills && t.skills.length ? `
          <div class="rec-skills">
            ${t.skills.slice(0, 5).map(s => `<span class="rec-skill">${s}</span>`).join('')}
            ${t.skills.length > 5 ? `<span class="rec-skill more">+${t.skills.length - 5}</span>` : ''}
          </div>
        ` : ''}
        <div class="rec-footer">
          <div class="rec-cta">
            <button class="rec-btn coach" onclick="event.stopPropagation();openTrainingChat(${i})">💬 AI Coach</button>
            ${t.companyPhone ? `<a href="tel:${t.companyPhone}" class="rec-btn phone" onclick="event.stopPropagation()">📞 Contact</a>` : ''}
            ${t.companyEmail ? `<a href="mailto:${t.companyEmail}" class="rec-btn email" onclick="event.stopPropagation()">📧 Email</a>` : ''}
            ${t.companyWebsite ? `<a href="${t.companyWebsite}" target="_blank" class="rec-btn web" onclick="event.stopPropagation()">🌐 Website</a>` : ''}
          </div>
          ${t.companyCerts ? `<div class="rec-verified">✅ ${t.companyCerts}</div>` : ''}
        </div>
      </div>
    `).join('');
  }
};
