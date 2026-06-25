'use strict';
/* ═══════════════════════════════════════════════════════════════
   NEXARISE — SMART LIBRARY MODAL ENGINE v3.0 (Full Pro Edition)
   • Real-time Smart Search Engine
   • Favorites & Star System
   • Tags & Color Labels per File
   • Recently Viewed Tracking
   • TRUE File Exports: Word / Excel / PowerPoint / PDF / HTML / TXT
   • Professional Templates Gallery (20+ templates)
   • Post-Generation Rich Text Editor
   • Analytics Dashboard with Charts
   • Batch Select & Delete
   • Export Panel in Viewer
   ═══════════════════════════════════════════════════════════════ */

const LibraryModal = (() => {

  const DS_KEY  = 'sk-f848439efe7943c0801343d0e9de4def';
  const DS_URL  = 'https://api.deepseek.com/chat/completions';
  const GM_BASE = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

  const DOMAINS = {
    '💻 IT & Tech':     ['react','vue','angular','javascript','python','java','sql','api','database','docker','git','html','css','node','typescript','php','flutter','swift','kotlin','golang','rust','devops','linux','aws','azure','programming','code','software','web','c#','c++'],
    '🛡️ QHSE':         ['iso','safety','hse','qualité','quality','audit','sécurité','risk','hazard','environment','prévention','ohsas','haccp','norme','ehs','iso9001','iso14001','iso45001','securite','accident'],
    '📣 Marketing':    ['marketing','seo','social','brand','digital','content','ads','campaign','analytics','facebook','instagram','email','copywriting','google ads','tiktok','pub','publicité','sales','vente'],
    '💰 Finance':      ['finance','comptabilité','budget','accounting','financial','cost','revenue','invoice','trésorerie','fiscalité','bilan','ifrs','pcg','tva','charges','compta','banque','fiscal'],
    '👥 HR & Mgmt':   ['management','leadership','team','hr','gestion','organisation','stratégie','agile','scrum','kanban','rh','project','communication','négociation','manager','recrutement','ressources humaines'],
    '🎨 Design':       ['figma','design','ux','ui','adobe','photoshop','illustrator','canva','graphic','sketch','wireframe','prototype','indesign','logo','art'],
    '⚙️ Engineering':  ['engineering','ingénierie','mécanique','électrique','civil','autocad','solidworks','catia','structures','btp','génie','hydraulique','industriel'],
    '🏥 Healthcare':   ['healthcare','medical','santé','nursing','pharmacy','clinical','médical','hôpital','infirmier','médecin','chirurgie','pharmacie'],
    '📊 Data Science': ['data','machine learning','deep learning','tensorflow','pandas','numpy','statistics','power bi','tableau','ml','nlp','scikit','big data','ai','intelligence artificielle'],
    '🎓 Education':    ['éducation','teaching','pédagogية','cours','training','learning','formation','école','université','e-learning','mooc','pédagogique'],
  };

  /* ─── TEMPLATES LIBRARY ──────────────────────────────────────── */
  const TEMPLATES = [
    // QHSE
    { id:'tpl_risk',    domain:'QHSE',        icon:'🛡️', color:'#f59e0b', name:'Risk Assessment Matrix',        docType:'PDF Document / Policy & Standard',  lang:'English', length:'3-5',  description:'Complete workplace risk assessment with hazard ID, likelihood/severity matrix, and control measures.',    topic:'Comprehensive Workplace Risk Assessment Matrix with Hazard Identification, Risk Scoring, and Corrective Action Plan' },
    { id:'tpl_sop',     domain:'QHSE',        icon:'📋', color:'#ef4444', name:'Standard Operating Procedure',   docType:'Procedure / SOP',                   lang:'English', length:'3-5',  description:'Professional SOP template with scope, responsibilities, step-by-step procedure, and safety notes.',      topic:'Standard Operating Procedure (SOP) for Safe Work Operations with Roles, Steps, Safety Precautions, and Revision History' },
    { id:'tpl_audit',   domain:'QHSE',        icon:'🔍', color:'#8b5cf6', name:'Internal Audit Report',          docType:'Summary Report',                    lang:'English', length:'8-12', description:'ISO-aligned internal audit report with findings, nonconformities, and corrective action tracking.',       topic:'Internal Audit Report ISO 9001/14001/45001 with Audit Scope, Findings, Nonconformities, and CAPA Plan' },
    { id:'tpl_incident',domain:'QHSE',        icon:'⚠️', color:'#ef4444', name:'Incident Investigation Report',  docType:'Summary Report',                    lang:'English', length:'3-5',  description:'Root cause analysis report for workplace incidents using 5-Why and fishbone methodology.',              topic:'Incident Investigation Report with Root Cause Analysis using 5-Why Methodology, Corrective Actions, and Lessons Learned' },
    // Finance
    { id:'tpl_budget',  domain:'Finance',     icon:'💰', color:'#10b981', name:'Annual Budget Template',          docType:'Excel Spreadsheet / Data Sheet',    lang:'English', length:'3-5',  description:'Detailed annual budget with revenue, OPEX, CAPEX, variance analysis, and KPI dashboard.',              topic:'Annual Business Budget Plan with Revenue Projections, OPEX, CAPEX, Monthly Variance Analysis, and Financial KPIs' },
    { id:'tpl_financial',domain:'Finance',    icon:'📊', color:'#3b82f6', name:'Financial Performance Report',    docType:'Word Document / Professional Report',lang:'English', length:'8-12', description:'Quarterly financial performance report with P&L, cash flow, and management commentary.',               topic:'Quarterly Financial Performance Report with P&L Statement, Cash Flow Analysis, Balance Sheet Summary, and Management Commentary' },
    { id:'tpl_invoice', domain:'Finance',     icon:'🧾', color:'#6366f1', name:'Professional Invoice Template',   docType:'Word Document / Professional Report',lang:'English', length:'1-2',  description:'Professional invoice with itemized services, tax calculation, and payment terms.',                    topic:'Professional Business Invoice with Itemized Services, Tax Calculation, Payment Terms, and Company Branding' },
    { id:'tpl_kpi',     domain:'Finance',     icon:'📈', color:'#f59e0b', name:'KPI Dashboard Report',            docType:'Excel Spreadsheet / Data Sheet',    lang:'English', length:'3-5',  description:'Executive KPI dashboard with financial and operational performance metrics.',                         topic:'Executive KPI Dashboard with Financial Metrics, Operational KPIs, Targets vs Actuals, and Trend Analysis' },
    // HR
    { id:'tpl_jd',      domain:'HR',          icon:'👔', color:'#8b5cf6', name:'Job Description Template',        docType:'Word Document / Professional Report',lang:'English', length:'1-2',  description:'Professional job description with responsibilities, qualifications, competencies, and benefits.',     topic:'Professional Job Description with Role Summary, Key Responsibilities, Required Qualifications, Competencies, and Benefits Package' },
    { id:'tpl_perf',    domain:'HR',          icon:'⭐', color:'#f59e0b', name:'Performance Review Form',          docType:'Word Document / Professional Report',lang:'English', length:'3-5',  description:'Annual performance review with goals assessment, competency ratings, development plan, and ratings.',  topic:'Annual Employee Performance Review Form with Goals Assessment, Competency Ratings, Self-Evaluation, and Development Plan' },
    { id:'tpl_onboard', domain:'HR',          icon:'🚀', color:'#10b981', name:'Employee Onboarding Plan',         docType:'Training Guide',                    lang:'English', length:'3-5',  description:'30-60-90 day onboarding plan with tasks, milestones, training schedule, and checkpoints.',            topic:'Employee Onboarding Plan 30-60-90 Days with Tasks, Training Schedule, Milestones, Buddy System, and Integration Checklist' },
    // IT
    { id:'tpl_techspec',domain:'IT',          icon:'⚙️', color:'#6366f1', name:'Technical Specification Document', docType:'Technical Documentation',           lang:'English', length:'8-12', description:'Complete technical spec with architecture, API endpoints, data models, and integration requirements.',  topic:'Technical Specification Document with System Architecture, API Endpoints, Data Models, Security Requirements, and Integration Guide' },
    { id:'tpl_sprint',  domain:'IT',          icon:'🏃', color:'#3b82f6', name:'Agile Sprint Plan',                docType:'Project Plan',                      lang:'English', length:'3-5',  description:'Agile sprint planning document with user stories, task breakdown, velocity, and team assignments.',   topic:'Agile Sprint Plan with User Stories, Task Breakdown, Story Points, Team Assignments, Sprint Goals, and Definition of Done' },
    { id:'tpl_api',     domain:'IT',          icon:'🔌', color:'#10b981', name:'API Documentation',                docType:'Technical Documentation',           lang:'English', length:'8-12', description:'Professional API documentation with endpoints, authentication, request/response examples, and errors.', topic:'REST API Documentation with Authentication, Endpoint Reference, Request/Response Examples, Error Codes, and Integration Guide' },
    // Marketing
    { id:'tpl_campaign',domain:'Marketing',   icon:'📣', color:'#ec4899', name:'Marketing Campaign Brief',        docType:'Word Document / Professional Report',lang:'English', length:'3-5',  description:'Campaign brief with objectives, target audience, key messages, channels, budget, and KPIs.',          topic:'Marketing Campaign Brief with Objectives, Target Audience, Key Messages, Channel Strategy, Budget Allocation, and Success KPIs' },
    { id:'tpl_social',  domain:'Marketing',   icon:'📱', color:'#f59e0b', name:'Social Media Content Calendar',   docType:'Excel Spreadsheet / Data Sheet',    lang:'English', length:'3-5',  description:'Monthly content calendar with platform-specific posts, hashtags, posting schedule, and performance.',  topic:'Social Media Content Calendar 30 Days with Platform-Specific Posts, Hashtags, Posting Schedule, Content Themes, and Engagement Metrics' },
    { id:'tpl_pitch',   domain:'Marketing',   icon:'💼', color:'#8b5cf6', name:'Investor Pitch Deck',             docType:'PowerPoint Presentation / Slides',  lang:'English', length:'8-12', description:'Professional pitch deck with problem, solution, market size, business model, team, and financials.',   topic:'Investor Pitch Deck with Problem Statement, Solution, Market Size, Business Model, Competitive Analysis, Team, Traction, and Financial Projections' },
    // Engineering
    { id:'tpl_projplan',domain:'Engineering', icon:'🏗️', color:'#6366f1', name:'Engineering Project Plan',        docType:'Project Plan',                      lang:'English', length:'8-12', description:'Detailed project plan with WBS, Gantt schedule, resource allocation, risk register, and milestones.', topic:'Engineering Project Plan with Work Breakdown Structure, Gantt Schedule, Resource Allocation, Risk Register, and Project Milestones' },
    { id:'tpl_design',  domain:'Engineering', icon:'📐', color:'#10b981', name:'Design Review Report',             docType:'Summary Report',                    lang:'English', length:'3-5',  description:'Engineering design review with technical specifications, compliance checks, and recommendations.',     topic:'Engineering Design Review Report with Technical Specifications, Compliance Verification, Design Decisions, and Recommendations' },
    // General
    { id:'tpl_meeting', domain:'General',     icon:'📝', color:'#64748b', name:'Meeting Minutes Template',         docType:'Word Document / Professional Report',lang:'English', length:'1-2',  description:'Professional meeting minutes with agenda, attendance, decisions, action items, and next steps.',      topic:'Professional Meeting Minutes with Agenda Items, Attendance, Key Discussions, Decisions Made, Action Items with Owners, and Next Meeting Date' },
    { id:'tpl_proposal',domain:'General',     icon:'💡', color:'#f59e0b', name:'Business Proposal',                docType:'Word Document / Professional Report',lang:'English', length:'8-12', description:'Compelling business proposal with executive summary, scope, timeline, pricing, and terms.',            topic:'Professional Business Proposal with Executive Summary, Scope of Work, Methodology, Timeline, Team, Pricing, and Terms & Conditions' },
    { id:'tpl_training',domain:'General',     icon:'🎓', color:'#8b5cf6', name:'Training Program Design',          docType:'Training Guide',                    lang:'English', length:'8-12', description:'Complete training program with objectives, curriculum, activities, assessment, and evaluation plan.',   topic:'Comprehensive Training Program Design with Learning Objectives, Curriculum Outline, Training Activities, Assessment Methods, and Evaluation Framework' },
  ];

  /* ─── STATE ──────────────────────────────────────────────────── */
  let S = {
    files: [],
    courses: [],
    tab: 'files',
    filter: 'all',
    view: 'grid',
    aiProvider: 'deepseek',
    gemKey: '',
    genContent: null,
    genTitle: '',
    genDomain: '',
    genDocType: '',
    bFiles: [],
    bCourse: null,
    // NEW
    searchQuery: '',
    favorites: [],       // array of file ids
    tags: {},            // { fileId: ['tag1','tag2'] }
    recentlyViewed: [],  // array of file ids (max 10)
    selectedFiles: [],   // for batch operations
    activeViewerFileId: null,
    isEditMode: false,
    tplFilter: 'all',
  };

  let currentSlides = [];
  let currentSlideIndex = 0;
  let activeViewedContent = '';
  let activeViewedTitle = '';

  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  /* ─── PERSISTENCE ────────────────────────────────────────────── */
  const save = () => {
    localStorage.setItem('nx_library_files', JSON.stringify(S.files));
    localStorage.setItem('nx_library_courses', JSON.stringify(S.courses));
    localStorage.setItem('nx_library_favorites', JSON.stringify(S.favorites));
    localStorage.setItem('nx_library_tags', JSON.stringify(S.tags));
    localStorage.setItem('nx_library_recent', JSON.stringify(S.recentlyViewed));
  };

  const load = () => {
    try { S.files   = JSON.parse(localStorage.getItem('nx_library_files') || '[]'); } catch(e){S.files=[];}
    try { S.courses = JSON.parse(localStorage.getItem('nx_library_courses') || '[]'); } catch(e){S.courses=[];}
    try { S.favorites = JSON.parse(localStorage.getItem('nx_library_favorites') || '[]'); } catch(e){S.favorites=[];}
    try { S.tags    = JSON.parse(localStorage.getItem('nx_library_tags') || '{}'); } catch(e){S.tags={};}
    try { S.recentlyViewed = JSON.parse(localStorage.getItem('nx_library_recent') || '[]'); } catch(e){S.recentlyViewed=[];}
  };

  /* ─── DEFAULTS ───────────────────────────────────────────────── */
  const populateDefaults = () => {
    const defaultFiles = [
      { id:'df_react_arch', name:'React JS Core Architecture.pdf', type:'pdf', size:2450000, domain:'💻 IT & Tech', category:'Software Engineering', icon:'📕', color:'#ef4444', date: new Date(Date.now()-5*86400000).toISOString(), preview:null, courseIds:['dc_fullstack'], ai:false, rating:4 },
      { id:'df_python_vid', name:'Advanced Python Training Video.mp4', type:'video', size:45800000, domain:'💻 IT & Tech', category:'Backend Development', icon:'🎬', color:'#3b82f6', date: new Date(Date.now()-8*86400000).toISOString(), preview:null, courseIds:['dc_fullstack'], ai:false, rating:5 },
      { id:'df_iso45',      name:'ISO 45001 Safety Management System.pdf', type:'pdf', size:3200000, domain:'🛡️ QHSE', category:'Safety Standards', icon:'📕', color:'#ef4444', date: new Date(Date.now()-12*86400000).toISOString(), preview:null, courseIds:['dc_qhse'], ai:false, rating:5 },
      { id:'df_excel_fin',  name:'Financial Analysis Dashboard.xlsx', type:'excel', size:1800000, domain:'💰 Finance', category:'Financial Analysis', icon:'📊', color:'#10b981', date: new Date(Date.now()-3*86400000).toISOString(), preview:null, courseIds:[], ai:false, rating:4 },
      { id:'df_brand_img',  name:'Brand Identity Guidelines.png', type:'image', size:4500000, domain:'🎨 Design', category:'Branding', icon:'🖼️', color:'#8b5cf6', date: new Date(Date.now()-15*86400000).toISOString(), preview:null, courseIds:[], ai:false, rating:3 },
      { id:'df_hr_plan',    name:'HR Recruitment Strategy 2025.docx', type:'docx', size:980000, domain:'👥 HR & Mgmt', category:'HR Strategy', icon:'📝', color:'#6366f1', date: new Date(Date.now()-7*86400000).toISOString(), preview:null, courseIds:['dc_mgmt'], ai:false, rating:4 },
      { id:'df_ml_intro',   name:'Machine Learning Introduction.mp4', type:'video', size:78000000, domain:'📊 Data Science', category:'ML Fundamentals', icon:'🎬', color:'#3b82f6', date: new Date(Date.now()-20*86400000).toISOString(), preview:null, courseIds:[], ai:false, rating:5 },
      { id:'df_safety_img', name:'Safety Signage Requirements.jpg', type:'image', size:2100000, domain:'🛡️ QHSE', category:'Safety Awareness', icon:'🖼️', color:'#f59e0b', date: new Date(Date.now()-2*86400000).toISOString(), preview:null, courseIds:['dc_qhse'], ai:false, rating:3 },
    ];
    const defaultCourses = [
      { id:'dc_fullstack', title:'Full Stack Web Development', description:'React + Node.js + SQL complete bootcamp', domain:'💻 IT & Tech', type:'video', icon:'💻', color:'#3b82f6', fileIds:['df_react_arch','df_python_vid'], progress:35, createdAt: new Date(Date.now()-20*86400000).toISOString() },
      { id:'dc_qhse',      title:'QHSE Fundamentals & ISO Standards', description:'Health, Safety & Environment certification prep', domain:'🛡️ QHSE', type:'document', icon:'🛡️', color:'#f59e0b', fileIds:['df_iso45','df_safety_img'], progress:70, createdAt: new Date(Date.now()-30*86400000).toISOString() },
      { id:'dc_mgmt',      title:'Leadership & HR Management', description:'Modern management techniques and HR strategy', domain:'👥 HR & Mgmt', type:'document', icon:'👥', color:'#8b5cf6', fileIds:['df_hr_plan'], progress:20, createdAt: new Date(Date.now()-10*86400000).toISOString() },
    ];
    if (!S.files.length)   S.files   = defaultFiles;
    if (!S.courses.length) S.courses = defaultCourses;
    // Default favorites
    if (!S.favorites.length) S.favorites = ['df_iso45', 'df_python_vid'];
    // Default tags
    if (!Object.keys(S.tags).length) S.tags = {
      'df_iso45': ['important','reference'],
      'df_python_vid': ['training','watch later'],
      'df_excel_fin': ['finance','2025']
    };
    save();
  };

  /* ─── CSS INJECTION ──────────────────────────────────────────── */
  const injectCSS = () => {
    if (document.getElementById('lib-pro-styles')) return;
    const style = document.createElement('style');
    style.id = 'lib-pro-styles';
    style.textContent = `
      /* ── Search Bar ── */
      .lib-search-wrap{flex:1;min-width:180px;max-width:340px;position:relative;display:flex;align-items:center;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:10px;padding:0 10px;gap:6px}
      .lib-search-icon{font-size:14px;opacity:.5;flex-shrink:0}
      .lib-search-input{flex:1;background:none;border:none;outline:none;color:#e2e8f0;font-size:13px;padding:8px 0}
      .lib-search-input::placeholder{color:rgba(255,255,255,.3)}
      .lib-search-clear{background:none;border:none;color:rgba(255,255,255,.4);cursor:pointer;font-size:14px;padding:2px;flex-shrink:0;transition:.2s}
      .lib-search-clear:hover{color:#f87171}
      .lib-toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding-bottom:12px;border-bottom:1px solid rgba(255,255,255,.06);margin-bottom:14px}
      .lib-toolbar-left{display:flex;gap:8px;align-items:center;flex-shrink:0}

      /* ── Batch Delete ── */
      .lib-batch-delete-btn{background:rgba(239,68,68,.15);color:#f87171;border:1px solid rgba(239,68,68,.3);border-radius:8px;padding:7px 14px;font-size:12px;cursor:pointer;transition:.2s}
      .lib-batch-delete-btn:hover{background:rgba(239,68,68,.3)}

      /* ── File Card Enhancements ── */
      .lib-card{position:relative;cursor:pointer;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:14px;padding:16px;transition:all .25s;display:flex;flex-direction:column;gap:8px}
      .lib-card:hover{border-color:rgba(99,102,241,.4);background:rgba(99,102,241,.08);transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,.3)}
      .lib-card-check{position:absolute;top:10px;left:10px;width:18px;height:18px;accent-color:#6366f1;cursor:pointer;z-index:2;opacity:0;transition:.2s}
      .lib-card:hover .lib-card-check{opacity:1}
      .lib-card-check:checked{opacity:1}
      .lib-card-fav{position:absolute;top:10px;right:10px;background:none;border:none;font-size:18px;cursor:pointer;color:rgba(255,255,255,.25);transition:.2s;z-index:2;padding:2px;line-height:1}
      .lib-card-fav:hover{color:#fbbf24;transform:scale(1.2)}
      .lib-card-fav.is-fav{color:#fbbf24}
      .lib-card-icon-wrap{width:48px;height:48px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:24px;margin:4px auto 2px;flex-shrink:0}
      .lib-card-name{font-size:13px;font-weight:600;color:#e2e8f0;text-align:center;line-height:1.4;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
      .lib-card-meta{font-size:11px;color:rgba(255,255,255,.4);text-align:center}
      .lib-card-domain{font-size:10px;background:rgba(99,102,241,.15);border:1px solid rgba(99,102,241,.2);color:#a5b4fc;border-radius:20px;padding:2px 8px;text-align:center;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .lib-card-tags{display:flex;flex-wrap:wrap;gap:3px;justify-content:center;margin-top:2px}
      .lib-card-tag{font-size:10px;background:rgba(16,185,129,.1);border:1px solid rgba(16,185,129,.2);color:#6ee7b7;border-radius:10px;padding:1px 6px}
      .lib-card-rating{display:flex;gap:1px;justify-content:center;margin-top:2px}
      .lib-card-star{font-size:10px;cursor:pointer}

      /* ── List View ── */
      .lib-list-item{display:flex;align-items:center;gap:12px;padding:10px 14px;border-radius:10px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06);transition:.2s;cursor:pointer}
      .lib-list-item:hover{background:rgba(99,102,241,.08);border-color:rgba(99,102,241,.3)}
      .lib-list-icon{font-size:22px;flex-shrink:0;width:36px;text-align:center}
      .lib-list-name{flex:1;font-size:13px;font-weight:600;color:#e2e8f0}
      .lib-list-meta{font-size:11px;color:rgba(255,255,255,.4);flex-shrink:0}
      .lib-list-fav{background:none;border:none;font-size:16px;cursor:pointer;color:rgba(255,255,255,.25);transition:.2s}
      .lib-list-fav:hover,.lib-list-fav.is-fav{color:#fbbf24}

      /* ── Tags Sidebar ── */
      .lib-tag-filter-btn{background:rgba(16,185,129,.08);border:1px solid rgba(16,185,129,.2);color:#6ee7b7;border-radius:8px;padding:5px 10px;font-size:11px;cursor:pointer;text-align:left;transition:.2s;width:100%}
      .lib-tag-filter-btn:hover,.lib-tag-filter-btn.active{background:rgba(16,185,129,.2)}

      /* ── Viewer Enhancements ── */
      .lib-viewer{position:fixed;top:0;right:0;width:50%;height:100%;background:#0f172a;z-index:9999;display:none;flex-direction:column;border-left:1px solid rgba(99,102,241,.3);box-shadow:-12px 0 60px rgba(0,0,0,.6)}
      .lib-viewer.open{display:flex}
      .lib-viewer-head{display:flex;align-items:center;gap:10px;padding:14px 18px;border-bottom:1px solid rgba(255,255,255,.08);background:rgba(15,23,42,.95);flex-shrink:0}
      .lib-viewer-title{flex:1;font-size:14px;font-weight:700;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .lib-viewer-actions{display:flex;align-items:center;gap:6px;flex-shrink:0}
      .lib-viewer-action-btn{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:#e2e8f0;border-radius:8px;padding:6px 10px;font-size:13px;cursor:pointer;transition:.2s;white-space:nowrap}
      .lib-viewer-action-btn:hover{background:rgba(99,102,241,.2);border-color:rgba(99,102,241,.4)}
      .lib-viewer-export-wrap{position:relative}
      .lib-viewer-export-menu{position:absolute;top:calc(100% + 6px);right:0;background:#1e293b;border:1px solid rgba(99,102,241,.3);border-radius:10px;padding:6px;min-width:160px;z-index:10000;box-shadow:0 12px 40px rgba(0,0,0,.5)}
      .lib-viewer-export-menu button{display:block;width:100%;text-align:left;background:none;border:none;color:#e2e8f0;padding:8px 12px;border-radius:6px;cursor:pointer;font-size:13px;transition:.15s}
      .lib-viewer-export-menu button:hover{background:rgba(99,102,241,.2)}
      .lib-viewer-tags{display:flex;align-items:center;gap:8px;padding:8px 18px;background:rgba(15,23,42,.8);border-bottom:1px solid rgba(255,255,255,.05);flex-shrink:0;flex-wrap:wrap}
      .lib-tags-label{font-size:11px;color:rgba(255,255,255,.4);flex-shrink:0}
      .lib-tags-list{display:flex;flex-wrap:wrap;gap:4px}
      .lib-tag-chip{background:rgba(16,185,129,.1);border:1px solid rgba(16,185,129,.2);color:#6ee7b7;border-radius:10px;padding:2px 8px;font-size:11px;display:flex;align-items:center;gap:4px}
      .lib-tag-chip-remove{background:none;border:none;color:#f87171;cursor:pointer;padding:0;font-size:12px;line-height:1}
      .lib-tag-input{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:6px;color:#e2e8f0;padding:3px 8px;font-size:11px;outline:none;width:130px}
      .lib-tag-input:focus{border-color:rgba(16,185,129,.4)}
      .lib-viewer-body{flex:1;overflow-y:auto;padding:20px}
      .lib-viewer-body .doc-content{line-height:1.8;color:#cbd5e1}
      .lib-viewer-body[contenteditable='true']{outline:2px solid rgba(99,102,241,.5);border-radius:8px;padding:20px}

      /* ── Export Panel ── */
      .lib-export-panel-title{font-size:14px;font-weight:700;color:#e2e8f0;margin-bottom:12px;display:flex;align-items:center;gap:8px;padding-top:16px;border-top:1px solid rgba(255,255,255,.08)}
      .lib-export-btns{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
      .lib-export-btn{background:rgba(99,102,241,.1);border:1px solid rgba(99,102,241,.25);color:#a5b4fc;border-radius:10px;padding:9px 16px;font-size:13px;cursor:pointer;transition:.2s;display:flex;align-items:center;gap:6px;font-weight:500}
      .lib-export-btn:hover{background:rgba(99,102,241,.25);border-color:#818cf8;color:#e0e7ff;transform:translateY(-1px)}
      .lib-export-btn[data-fmt='word']:hover{background:rgba(59,130,246,.2);border-color:#60a5fa;color:#bfdbfe}
      .lib-export-btn[data-fmt='excel']:hover{background:rgba(16,185,129,.2);border-color:#34d399;color:#a7f3d0}
      .lib-export-btn[data-fmt='pptx']:hover{background:rgba(245,158,11,.15);border-color:#fbbf24;color:#fde68a}
      .lib-export-btn[data-fmt='pdf']:hover{background:rgba(239,68,68,.15);border-color:#f87171;color:#fecaca}
      .lib-export-edit-row{display:flex;gap:8px;align-items:center}
      .lib-edit-toggle-btn{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.15);color:#e2e8f0;border-radius:10px;padding:9px 16px;font-size:13px;cursor:pointer;transition:.2s}
      .lib-edit-toggle-btn:hover{background:rgba(255,255,255,.12)}
      .lib-save-edits-btn{background:rgba(16,185,129,.15);border:1px solid rgba(16,185,129,.3);color:#6ee7b7;border-radius:10px;padding:9px 16px;font-size:13px;cursor:pointer;transition:.2s}
      .lib-save-edits-btn:hover{background:rgba(16,185,129,.3)}

      /* ── Templates Panel ── */
      .lib-tpl-header{padding:0 0 20px;border-bottom:1px solid rgba(255,255,255,.08);margin-bottom:20px}
      .lib-tpl-header h2{font-size:20px;font-weight:800;background:linear-gradient(135deg,#818cf8,#c084fc);-webkit-background-clip:text;-webkit-text-fill-color:transparent;margin:0 0 6px}
      .lib-tpl-header p{color:rgba(255,255,255,.5);font-size:13px;margin:0 0 14px}
      .lib-tpl-filter-bar{display:flex;flex-wrap:wrap;gap:6px}
      .lib-tpl-filter{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);color:rgba(255,255,255,.6);border-radius:20px;padding:6px 14px;font-size:12px;cursor:pointer;transition:.2s}
      .lib-tpl-filter:hover{background:rgba(99,102,241,.15);border-color:rgba(99,102,241,.4);color:#e0e7ff}
      .lib-tpl-filter.active{background:rgba(99,102,241,.2);border-color:#818cf8;color:#e0e7ff}
      .lib-tpl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px}
      .lib-tpl-card{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:14px;padding:18px;cursor:pointer;transition:all .25s;display:flex;flex-direction:column;gap:10px;position:relative;overflow:hidden}
      .lib-tpl-card::before{content:'';position:absolute;inset:0;opacity:0;transition:.3s}
      .lib-tpl-card:hover{transform:translateY(-3px);box-shadow:0 12px 32px rgba(0,0,0,.4)}
      .lib-tpl-card:hover::before{opacity:1}
      .lib-tpl-badge{display:inline-flex;align-items:center;gap:4px;background:rgba(255,255,255,.08);border-radius:6px;padding:3px 8px;font-size:11px;color:rgba(255,255,255,.6);width:fit-content}
      .lib-tpl-icon{font-size:32px;line-height:1}
      .lib-tpl-name{font-size:14px;font-weight:700;color:#e2e8f0;line-height:1.3}
      .lib-tpl-desc{font-size:12px;color:rgba(255,255,255,.5);line-height:1.5}
      .lib-tpl-meta{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}
      .lib-tpl-tag{font-size:10px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:2px 6px;color:rgba(255,255,255,.5)}
      .lib-tpl-use-btn{background:rgba(99,102,241,.15);border:1px solid rgba(99,102,241,.3);color:#a5b4fc;border-radius:8px;padding:8px;font-size:12px;cursor:pointer;transition:.2s;font-weight:600;text-align:center;margin-top:auto}
      .lib-tpl-use-btn:hover{background:rgba(99,102,241,.3);color:#e0e7ff}

      /* ── Template Use Modal ── */
      .lib-tpl-use-overlay{position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:10001;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(8px)}
      .lib-tpl-use-modal{background:#1e293b;border:1px solid rgba(99,102,241,.3);border-radius:20px;padding:28px;max-width:500px;width:90%;box-shadow:0 24px 80px rgba(0,0,0,.6)}
      .lib-tpl-use-modal h3{font-size:18px;font-weight:800;color:#e2e8f0;margin:0 0 6px}
      .lib-tpl-use-modal p{font-size:13px;color:rgba(255,255,255,.5);margin:0 0 20px}
      .lib-tpl-form-label{font-size:12px;color:rgba(255,255,255,.6);margin-bottom:5px;display:block;font-weight:600}
      .lib-tpl-form-input,.lib-tpl-form-select{width:100%;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:10px;color:#e2e8f0;padding:10px 12px;font-size:13px;outline:none;margin-bottom:14px;box-sizing:border-box}
      .lib-tpl-form-input:focus,.lib-tpl-form-select:focus{border-color:rgba(99,102,241,.5)}
      .lib-tpl-form-actions{display:flex;gap:10px;justify-content:flex-end;margin-top:6px}
      .lib-tpl-cancel-btn{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:#94a3b8;border-radius:10px;padding:10px 20px;cursor:pointer;font-size:13px;transition:.2s}
      .lib-tpl-generate-btn{background:linear-gradient(135deg,#6366f1,#8b5cf6);border:none;color:#fff;border-radius:10px;padding:10px 24px;cursor:pointer;font-size:13px;font-weight:700;transition:.2s;display:flex;align-items:center;gap:6px}
      .lib-tpl-generate-btn:hover{opacity:.9;transform:translateY(-1px)}

      /* ── Analytics Panel ── */
      .lib-analytics-panel{padding:4px 0;display:flex;flex-direction:column;gap:24px}
      .lib-analytics-header{font-size:20px;font-weight:800;background:linear-gradient(135deg,#818cf8,#c084fc);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
      .lib-stats-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px}
      .lib-stat-card{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:14px;padding:18px;text-align:center;transition:.2s}
      .lib-stat-card:hover{background:rgba(99,102,241,.08);border-color:rgba(99,102,241,.3)}
      .lib-stat-val{font-size:32px;font-weight:900;background:linear-gradient(135deg,#818cf8,#c084fc);-webkit-background-clip:text;-webkit-text-fill-color:transparent;line-height:1.1}
      .lib-stat-label{font-size:12px;color:rgba(255,255,255,.5);margin-top:4px}
      .lib-analytics-section-title{font-size:14px;font-weight:700;color:#e2e8f0;margin-bottom:12px;display:flex;align-items:center;gap:6px}
      .lib-domain-chart{display:flex;flex-direction:column;gap:8px}
      .lib-domain-bar-row{display:flex;align-items:center;gap:10px}
      .lib-domain-bar-label{font-size:12px;color:rgba(255,255,255,.6);width:140px;flex-shrink:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .lib-domain-bar-wrap{flex:1;background:rgba(255,255,255,.05);border-radius:20px;height:8px;overflow:hidden}
      .lib-domain-bar-fill{height:100%;border-radius:20px;transition:width .6s ease}
      .lib-domain-bar-count{font-size:11px;color:rgba(255,255,255,.4);width:24px;text-align:right;flex-shrink:0}
      .lib-type-chart{display:flex;gap:10px;flex-wrap:wrap}
      .lib-type-chip{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:10px;padding:10px 16px;display:flex;flex-direction:column;align-items:center;gap:4px;flex:1;min-width:80px}
      .lib-type-chip-val{font-size:20px;font-weight:800;color:#e2e8f0}
      .lib-type-chip-label{font-size:11px;color:rgba(255,255,255,.4)}
      .lib-recent-list{display:flex;flex-direction:column;gap:8px}
      .lib-recent-item{display:flex;align-items:center;gap:10px;padding:10px 14px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06);border-radius:10px;cursor:pointer;transition:.2s}
      .lib-recent-item:hover{background:rgba(99,102,241,.08);border-color:rgba(99,102,241,.3)}
      .lib-recent-icon{font-size:18px}
      .lib-recent-name{flex:1;font-size:13px;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .lib-recent-time{font-size:11px;color:rgba(255,255,255,.3)}

      /* ── Rating Stars ── */
      .lib-rating-wrap{display:flex;gap:2px;align-items:center}
      .lib-star{font-size:14px;cursor:pointer;transition:.15s;color:rgba(255,255,255,.2)}
      .lib-star.lit{color:#fbbf24}
      .lib-star:hover{transform:scale(1.3)}

      /* ── Empty States ── */
      .lib-empty-state{text-align:center;padding:48px 20px;color:rgba(255,255,255,.3)}
      .lib-empty-icon{font-size:48px;margin-bottom:12px;opacity:.4}
      .lib-empty-title{font-size:16px;font-weight:700;margin-bottom:6px;color:rgba(255,255,255,.4)}
      .lib-empty-sub{font-size:13px}

      /* ── Export Progress Toast ── */
      .lib-export-toast{position:fixed;bottom:24px;right:24px;background:#1e293b;border:1px solid rgba(99,102,241,.4);border-radius:14px;padding:14px 20px;display:flex;align-items:center;gap:12px;z-index:20000;box-shadow:0 12px 40px rgba(0,0,0,.5);animation:toastIn .3s ease;max-width:320px}
      @keyframes toastIn{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
      .lib-export-toast-icon{font-size:22px}
      .lib-export-toast-text{font-size:13px;color:#e2e8f0}

      /* ── Tabs Overflow ── */
      .lib-tabs{display:flex;gap:2px;padding:0 20px;overflow-x:auto;scrollbar-width:none}
      .lib-tabs::-webkit-scrollbar{display:none}
      .lib-tab-btn{white-space:nowrap}

      /* ── Doc viewer rendered ── */
      .lib-doc-rendered h1{font-size:1.5em;font-weight:800;color:#e2e8f0;margin:1em 0 .4em;border-bottom:2px solid rgba(99,102,241,.4);padding-bottom:.3em}
      .lib-doc-rendered h2{font-size:1.2em;font-weight:700;color:#c7d2fe;margin:.8em 0 .3em}
      .lib-doc-rendered h3{font-size:1.05em;font-weight:600;color:#a5b4fc;margin:.6em 0 .2em}
      .lib-doc-rendered p{margin:.4em 0;line-height:1.7}
      .lib-doc-rendered table{width:100%;border-collapse:collapse;margin:12px 0;font-size:13px}
      .lib-doc-rendered th{background:rgba(99,102,241,.15);color:#c7d2fe;font-weight:700;padding:8px 12px;border:1px solid rgba(99,102,241,.2);text-align:left}
      .lib-doc-rendered td{padding:8px 12px;border:1px solid rgba(255,255,255,.08);color:#cbd5e1}
      .lib-doc-rendered tr:nth-child(even) td{background:rgba(255,255,255,.02)}
      .lib-doc-rendered ul,.lib-doc-rendered ol{padding-left:20px;margin:.4em 0}
      .lib-doc-rendered li{margin:.2em 0;line-height:1.6}
      .lib-doc-rendered blockquote{border-left:3px solid rgba(99,102,241,.6);margin:12px 0;padding:8px 16px;background:rgba(99,102,241,.06);border-radius:0 8px 8px 0;color:#a5b4fc}
      .lib-doc-rendered code{background:rgba(15,23,42,.8);border:1px solid rgba(255,255,255,.1);border-radius:4px;padding:1px 5px;font-family:monospace;font-size:12px;color:#86efac}
      .lib-doc-rendered pre{background:rgba(15,23,42,.8);border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:14px;overflow-x:auto;margin:10px 0}
      .lib-doc-rendered pre code{background:none;border:none;padding:0}
      .lib-doc-rendered strong{color:#e0e7ff;font-weight:700}
    `;
    document.head.appendChild(style);
  };

  /* ─── SEARCH ─────────────────────────────────────────────────── */
  const search = (q) => {
    S.searchQuery = q.toLowerCase().trim();
    const clearBtn = $('libSearchClear');
    if (clearBtn) clearBtn.style.display = S.searchQuery ? 'block' : 'none';
    renderFiles();
  };

  const clearSearch = () => {
    const inp = $('libSearchInput');
    if (inp) inp.value = '';
    search('');
  };

  const matchesSearch = (f) => {
    if (!S.searchQuery) return true;
    const q = S.searchQuery;
    const haystack = [f.name, f.domain, f.category, ...(S.tags[f.id] || [])].join(' ').toLowerCase();
    return haystack.includes(q);
  };

  /* ─── FAVORITES ──────────────────────────────────────────────── */
  const isFav = (id) => S.favorites.includes(id);

  const toggleFavorite = (id, ev) => {
    if (ev) ev.stopPropagation();
    if (isFav(id)) S.favorites = S.favorites.filter(x => x !== id);
    else S.favorites.push(id);
    save();
    renderFiles();
    renderSidebarTags();
  };

  const toggleViewerFavorite = () => {
    if (!S.activeViewerFileId) return;
    toggleFavorite(S.activeViewerFileId, null);
    const btn = $('libViewerFavBtn');
    if (btn) {
      btn.textContent = isFav(S.activeViewerFileId) ? '★' : '☆';
      btn.style.color = isFav(S.activeViewerFileId) ? '#fbbf24' : '';
    }
  };

  /* ─── TAGS ───────────────────────────────────────────────────── */
  const addTag = () => {
    const inp = $('libViewerTagInput');
    const fid = S.activeViewerFileId;
    if (!inp || !fid) return;
    const tag = inp.value.trim().toLowerCase();
    if (!tag) return;
    if (!S.tags[fid]) S.tags[fid] = [];
    if (!S.tags[fid].includes(tag)) {
      S.tags[fid].push(tag);
      save();
      renderViewerTags();
      renderSidebarTags();
      renderFiles();
    }
    inp.value = '';
  };

  const removeTag = (fid, tag) => {
    if (!S.tags[fid]) return;
    S.tags[fid] = S.tags[fid].filter(t => t !== tag);
    if (!S.tags[fid].length) delete S.tags[fid];
    save();
    renderViewerTags();
    renderSidebarTags();
    renderFiles();
  };

  const filterByTag = (tag) => {
    S.filter = 'tag:' + tag;
    document.querySelectorAll('.lib-filter-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.lib-tag-filter-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.tag === tag);
    });
    renderFiles();
  };

  const renderSidebarTags = () => {
    const el = $('libTagsList');
    if (!el) return;
    const allTags = [...new Set(Object.values(S.tags).flat())];
    if (!allTags.length) { el.innerHTML = '<div style="font-size:11px;color:rgba(255,255,255,.3);padding:2px 4px">No tags yet</div>'; return; }
    el.innerHTML = allTags.map(t =>
      `<button class="lib-tag-filter-btn${S.filter==='tag:'+t?' active':''}" data-tag="${esc(t)}" onclick="LIB.filterByTag('${esc(t)}')">#${esc(t)}</button>`
    ).join('');
  };

  const renderViewerTags = () => {
    const list = $('libViewerTagsList');
    if (!list || !S.activeViewerFileId) return;
    const tags = S.tags[S.activeViewerFileId] || [];
    list.innerHTML = tags.map(t =>
      `<span class="lib-tag-chip">${esc(t)}<button class="lib-tag-chip-remove" onclick="LIB.removeTag('${S.activeViewerFileId}','${esc(t)}')">×</button></span>`
    ).join('');
  };

  /* ─── RECENTLY VIEWED ────────────────────────────────────────── */
  const trackView = (fid) => {
    S.recentlyViewed = [fid, ...S.recentlyViewed.filter(x => x !== fid)].slice(0, 10);
    save();
  };

  /* ─── FILTERING ──────────────────────────────────────────────── */
  const getFilteredFiles = () => {
    let files = [...S.files];
    // Search
    if (S.searchQuery) files = files.filter(matchesSearch);
    // Filter
    if (S.filter === 'favorites') files = files.filter(f => isFav(f.id));
    else if (S.filter === 'recent') {
      const order = S.recentlyViewed;
      files = files.filter(f => order.includes(f.id)).sort((a,b) => order.indexOf(a.id) - order.indexOf(b.id));
    }
    else if (S.filter === 'ai') files = files.filter(f => f.ai);
    else if (S.filter === 'video') files = files.filter(f => f.type === 'video');
    else if (S.filter === 'doc') files = files.filter(f => ['pdf','docx','xlsx','word','doc','pptx'].includes(f.type));
    else if (S.filter === 'image') files = files.filter(f => f.type === 'image');
    else if (S.filter === 'audio') files = files.filter(f => f.type === 'audio');
    else if (S.filter.startsWith('tag:')) {
      const tag = S.filter.slice(4);
      files = files.filter(f => (S.tags[f.id] || []).includes(tag));
    }
    else if (S.filter.startsWith('domain:')) {
      const dom = S.filter.slice(7);
      files = files.filter(f => f.domain === dom);
    }
    return files;
  };

  /* ─── RENDER FILES ───────────────────────────────────────────── */
  const renderFiles = () => {
    const grid = $('libFilesGrid');
    if (!grid) return;
    renderDomains();
    renderSidebarTags();
    const files = getFilteredFiles();
    if (!files.length) {
      grid.innerHTML = `<div class="lib-empty-state">
        <div class="lib-empty-icon">${S.searchQuery ? '🔍' : '📂'}</div>
        <div class="lib-empty-title">${S.searchQuery ? 'No results for "' + esc(S.searchQuery) + '"' : 'No files here yet'}</div>
        <div class="lib-empty-sub">${S.searchQuery ? 'Try different keywords' : 'Upload files or generate documents with AI'}</div>
      </div>`;
      return;
    }
    grid.innerHTML = S.view === 'grid' ? renderGrid(files) : renderList(files);
    // Re-bind batch checkboxes
    grid.querySelectorAll('.lib-card-check').forEach(cb => {
      cb.addEventListener('change', (ev) => {
        ev.stopPropagation();
        const fid = cb.dataset.id;
        if (cb.checked) { if (!S.selectedFiles.includes(fid)) S.selectedFiles.push(fid); }
        else S.selectedFiles = S.selectedFiles.filter(x => x !== fid);
        const delBtn = $('libBatchDeleteBtn');
        if (delBtn) delBtn.style.display = S.selectedFiles.length ? 'inline-flex' : 'none';
      });
    });
  };

  const renderGrid = (files) => files.map(f => {
    const fav = isFav(f.id);
    const tags = S.tags[f.id] || [];
    const stars = f.rating || 0;
    return `<div class="lib-card" onclick="LIB.viewFile('${f.id}')">
      <input type="checkbox" class="lib-card-check" data-id="${f.id}" onclick="event.stopPropagation()">
      <button class="lib-card-fav${fav?' is-fav':''}" onclick="LIB.toggleFavorite('${f.id}',event)" title="${fav?'Remove from favorites':'Add to favorites'}">${fav?'★':'☆'}</button>
      <div class="lib-card-icon-wrap" style="background:${f.color}22">${f.icon}</div>
      <div class="lib-card-name" title="${esc(f.name)}">${esc(f.name)}</div>
      <div class="lib-card-meta">${formatSize(f.size)} · ${formatDate(f.date)}</div>
      <div class="lib-card-domain">${esc(f.domain)}</div>
      ${tags.length ? `<div class="lib-card-tags">${tags.map(t=>`<span class="lib-card-tag">#${esc(t)}</span>`).join('')}</div>` : ''}
      <div class="lib-card-rating">${[1,2,3,4,5].map(n=>`<span class="lib-card-star" style="color:${n<=stars?'#fbbf24':'rgba(255,255,255,.15)'}">${n<=stars?'★':'☆'}</span>`).join('')}</div>
    </div>`;
  }).join('');

  const renderList = (files) => `<div style="display:flex;flex-direction:column;gap:6px">` + files.map(f => {
    const fav = isFav(f.id);
    return `<div class="lib-list-item" onclick="LIB.viewFile('${f.id}')">
      <span class="lib-list-icon">${f.icon}</span>
      <div style="flex:1;min-width:0">
        <div class="lib-list-name">${esc(f.name)}</div>
        <div class="lib-list-meta">${esc(f.domain)} · ${formatSize(f.size)} · ${formatDate(f.date)}</div>
      </div>
      <button class="lib-list-fav${fav?' is-fav':''}" onclick="LIB.toggleFavorite('${f.id}',event)">${fav?'★':'☆'}</button>
    </div>`;
  }).join('') + '</div>';

  /* ─── DOMAINS SIDEBAR ────────────────────────────────────────── */
  const renderDomains = () => {
    const el = $('libDomainsList');
    if (!el) return;
    const counts = {};
    S.files.forEach(f => { counts[f.domain] = (counts[f.domain] || 0) + 1; });
    el.innerHTML = Object.entries(counts).sort((a,b) => b[1]-a[1]).map(([d,c]) =>
      `<button class="lib-filter-btn${S.filter==='domain:'+d?' active':''}" onclick="LIB.setFilter('domain:${esc(d)}')">${esc(d)} <span style="opacity:.5;font-size:10px">${c}</span></button>`
    ).join('');
  };

  /* ─── SET FILTER ─────────────────────────────────────────────── */
  const setFilter = (f) => {
    S.filter = f;
    document.querySelectorAll('.lib-filter-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.filter === f || (f.startsWith('domain:') && b.dataset.filter === undefined && b.textContent.trim().startsWith(f.slice(7))));
    });
    // Clear domain buttons active
    document.querySelectorAll('#libDomainsList .lib-filter-btn').forEach(b => {
      b.classList.toggle('active', S.filter === 'domain:' + b.textContent.trim().split(' ')[0] + (b.textContent.includes('&') ? ' &' : ''));
    });
    clearSearch();
    renderFiles();
  };

  /* ─── BATCH DELETE ───────────────────────────────────────────── */
  const batchDelete = () => {
    if (!S.selectedFiles.length) return;
    if (!confirm(`Delete ${S.selectedFiles.length} selected file(s)?`)) return;
    S.files = S.files.filter(f => !S.selectedFiles.includes(f.id));
    S.selectedFiles = [];
    const delBtn = $('libBatchDeleteBtn');
    if (delBtn) delBtn.style.display = 'none';
    save();
    renderFiles();
  };

  /* ─── FILE VIEWER ────────────────────────────────────────────── */
  const viewFile = (id) => {
    const f = S.files.find(x => x.id === id);
    if (!f) return;
    S.activeViewerFileId = id;
    trackView(id);
    const viewer = $('libViewer');
    const title  = $('libViewerTitle');
    const body   = $('libViewerBody');
    const favBtn = $('libViewerFavBtn');
    if (!viewer || !title || !body) return;
    title.textContent = f.name;
    if (favBtn) {
      favBtn.textContent = isFav(id) ? '★' : '☆';
      favBtn.style.color = isFav(id) ? '#fbbf24' : '';
    }
    renderViewerTags();
    body.innerHTML = buildViewerContent(f);
    viewer.classList.add('open');
    activeViewedContent = f.ai && f.content ? f.content : (f.name + ' — ' + f.domain);
    activeViewedTitle = f.name;
  };

  const buildViewerContent = (f) => {
    if (f.type === 'video') return buildVideoViewer(f);
    if (f.type === 'image') return buildImageViewer(f);
    if (f.type === 'audio') return buildAudioViewer(f);
    if (f.ai && f.content) return buildDocViewer(f);
    return buildFileInfoCard(f);
  };

  const buildVideoViewer = (f) => `
    <div style="text-align:center;padding:24px 0">
      <div style="font-size:64px;margin-bottom:16px">🎬</div>
      <div style="font-size:16px;font-weight:700;color:#e2e8f0;margin-bottom:8px">${esc(f.name)}</div>
      <div style="color:rgba(255,255,255,.4);font-size:13px;margin-bottom:24px">${esc(f.domain)} · ${formatSize(f.size)}</div>
      ${f.preview ? `<video src="${f.preview}" controls style="max-width:100%;border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,.4)"></video>` : `<div style="background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:32px;color:rgba(255,255,255,.4)">Video preview not available for locally uploaded files</div>`}
    </div>`;

  const buildImageViewer = (f) => `
    <div style="text-align:center;padding:16px 0">
      ${f.preview ? `<img src="${f.preview}" style="max-width:100%;max-height:70vh;border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,.4)" alt="${esc(f.name)}">` : `<div style="font-size:64px;margin-bottom:12px">🖼️</div><div style="color:rgba(255,255,255,.4)">Preview not available</div>`}
      <div style="font-size:13px;color:rgba(255,255,255,.4);margin-top:12px">${esc(f.name)}</div>
    </div>`;

  const buildAudioViewer = (f) => `
    <div style="text-align:center;padding:32px 0">
      <div style="font-size:64px;margin-bottom:16px">🎧</div>
      <div style="font-size:16px;font-weight:700;color:#e2e8f0;margin-bottom:16px">${esc(f.name)}</div>
      ${f.preview ? `<audio src="${f.preview}" controls style="width:100%;margin-top:8px"></audio>` : `<div style="color:rgba(255,255,255,.4)">Audio preview not available</div>`}
    </div>`;

  const buildDocViewer = (f) => {
    const content = f.content || '';
    const rendered = renderMarkdown(content);
    return `<div class="lib-doc-rendered">${rendered}</div>`;
  };

  const buildFileInfoCard = (f) => `
    <div style="display:flex;flex-direction:column;align-items:center;gap:16px;padding:32px 16px;text-align:center">
      <div style="width:80px;height:80px;border-radius:20px;background:${f.color}22;display:flex;align-items:center;justify-content:center;font-size:40px">${f.icon}</div>
      <div style="font-size:18px;font-weight:800;color:#e2e8f0">${esc(f.name)}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;max-width:320px">
        ${infoRow('Domain', f.domain)} ${infoRow('Type', f.type?.toUpperCase())} ${infoRow('Size', formatSize(f.size))} ${infoRow('Added', formatDate(f.date))} ${infoRow('Category', f.category || '—')} ${infoRow('Source', f.ai ? '✨ AI Generated' : '📎 Uploaded')}
      </div>
    </div>`;

  const infoRow = (label, val) => `<div style="background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:12px;text-align:left">
    <div style="font-size:10px;color:rgba(255,255,255,.4);margin-bottom:4px">${label}</div>
    <div style="font-size:13px;font-weight:600;color:#e2e8f0">${esc(val||'—')}</div>
  </div>`;

  const closeViewer = () => {
    const v = $('libViewer');
    if (v) v.classList.remove('open');
    S.activeViewerFileId = null;
    const menu = $('libViewerExportMenu');
    if (menu) menu.style.display = 'none';
  };

  const toggleViewerExportMenu = () => {
    const menu = $('libViewerExportMenu');
    if (!menu) return;
    menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
  };

  const printViewer = () => {
    const body = $('libViewerBody');
    if (!body) return;
    const win = window.open('', '_blank');
    win.document.write(`<!DOCTYPE html><html><head><title>${esc(activeViewedTitle)}</title><style>body{font-family:Arial,sans-serif;padding:40px;line-height:1.7;color:#222}h1{color:#1e293b;border-bottom:2px solid #6366f1;padding-bottom:.3em}h2{color:#3730a3}table{width:100%;border-collapse:collapse}th{background:#e0e7ff;padding:8px;text-align:left}td{padding:8px;border:1px solid #ddd}@media print{body{padding:20px}}</style></head><body>${body.innerHTML}</body></html>`);
    win.document.close();
    win.print();
  };

  /* ─── EDIT MODE ──────────────────────────────────────────────── */
  const toggleEditMode = () => {
    S.isEditMode = !S.isEditMode;
    const output = $('libGenOutput');
    const editBtn = $('libEditToggleBtn');
    const saveBtn = $('libSaveEditsBtn');
    if (!output) return;
    output.contentEditable = S.isEditMode ? 'true' : 'false';
    if (S.isEditMode) {
      output.style.outline = '2px solid rgba(99,102,241,.5)';
      output.style.borderRadius = '8px';
      output.style.minHeight = '100px';
      if (editBtn) { editBtn.textContent = '👁️ Preview Mode'; editBtn.style.background = 'rgba(245,158,11,.1)'; editBtn.style.borderColor = 'rgba(245,158,11,.3)'; editBtn.style.color = '#fcd34d'; }
      if (saveBtn) saveBtn.style.display = 'inline-flex';
    } else {
      output.style.outline = '';
      output.style.borderRadius = '';
      if (editBtn) { editBtn.textContent = '✏️ Edit Document'; editBtn.style.background = ''; editBtn.style.borderColor = ''; editBtn.style.color = ''; }
      if (saveBtn) saveBtn.style.display = 'none';
    }
  };

  const saveEdits = () => {
    const output = $('libGenOutput');
    if (!output || !S.genContent) return;
    // Save edited HTML back as plain text approximation
    S.genContent = output.innerText;
    if (S.isEditMode) toggleEditMode();
    showToast('💾', 'Document edits saved!');
  };

  /* ─── VIEWER EXPORT ──────────────────────────────────────────── */
  const exportViewer = (fmt) => {
    const menu = $('libViewerExportMenu');
    if (menu) menu.style.display = 'none';
    const f = S.activeViewerFileId ? S.files.find(x => x.id === S.activeViewerFileId) : null;
    const title = f ? f.name.replace(/\.[^.]+$/,'') : 'document';
    const content = f?.content || activeViewedContent || 'No content available.';
    exportContent(fmt, content, title);
  };

  /* ─── GENERATED DOC EXPORT ───────────────────────────────────── */
  const exportGenerated = (fmt) => {
    if (!S.genContent) { showToast('⚠️','No document generated yet!'); return; }
    const title = S.genTitle || 'document';
    exportContent(fmt, S.genContent, title);
  };

  /* ─── UNIVERSAL EXPORT ENGINE ────────────────────────────────── */
  const exportContent = async (fmt, content, title) => {
    const safeName = title.replace(/[^\w\s-]/g,'').replace(/\s+/g,'_').toLowerCase();
    showToast('⏳', `Preparing ${fmt.toUpperCase()} export...`);
    try {
      switch(fmt) {
        case 'txt':  exportTxt(content, safeName); break;
        case 'html': exportHtml(content, title, safeName); break;
        case 'word': exportWord(content, title, safeName); break;
        case 'pdf':  exportPdf(content, title, safeName); break;
        case 'excel': await exportExcel(content, title, safeName); break;
        case 'pptx': await exportPptx(content, title, safeName); break;
      }
    } catch(err) {
      showToast('❌', 'Export failed: ' + err.message);
    }
  };

  const exportTxt = (content, name) => {
    const blob = new Blob([content], {type:'text/plain;charset=utf-8'});
    triggerDownload(blob, name + '.txt');
    showToast('✅', 'Plain text downloaded!');
  };

  const exportHtml = (content, title, name) => {
    const rendered = renderMarkdown(content);
    const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${esc(title)}</title><style>
      *{box-sizing:border-box}body{font-family:'Segoe UI',Arial,sans-serif;max-width:900px;margin:0 auto;padding:48px 40px;color:#1e293b;line-height:1.7;background:#fff}
      h1{font-size:2em;color:#1e293b;border-bottom:3px solid #6366f1;padding-bottom:.3em;margin-bottom:.5em}
      h2{font-size:1.4em;color:#3730a3;margin-top:1.5em}h3{font-size:1.1em;color:#4338ca}
      table{width:100%;border-collapse:collapse;margin:16px 0}th{background:#e0e7ff;padding:10px;text-align:left;color:#3730a3;font-weight:700}td{padding:10px;border:1px solid #e2e8f0}tr:nth-child(even) td{background:#f8fafc}
      code{background:#f1f5f9;border:1px solid #e2e8f0;border-radius:4px;padding:2px 6px;font-family:monospace}pre{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px;overflow-x:auto}
      blockquote{border-left:4px solid #6366f1;margin:12px 0;padding:8px 16px;background:#f0f0ff;border-radius:0 8px 8px 0}
      .footer{margin-top:48px;padding-top:16px;border-top:1px solid #e2e8f0;color:#94a3b8;font-size:12px}
    </style></head><body>${rendered}<div class="footer">Generated by NexaRise AI Library · ${new Date().toLocaleDateString()}</div></body></html>`;
    const blob = new Blob([html], {type:'text/html;charset=utf-8'});
    triggerDownload(blob, name + '.html');
    showToast('✅', 'HTML page downloaded!');
  };

  const exportWord = (content, title, name) => {
    const rendered = renderMarkdown(content);
    const wordHtml = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head><meta charset='utf-8'><title>${esc(title)}</title>
    <!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom><w:DoNotOptimizeForBrowser/></w:WordDocument></xml><![endif]-->
    <style>
      @page {
        size: 8.5in 11in;
        margin: 1.0in 1.0in 1.0in 1.0in;
      }
      body {
        font-family: 'Segoe UI', 'Calibri', Arial, sans-serif;
        font-size: 11.5pt;
        color: #334155;
        line-height: 1.6;
      }
      h1 {
        font-family: 'Segoe UI', Arial, sans-serif;
        font-size: 20pt;
        color: #1e1b4b;
        border-bottom: 2pt solid #6366f1;
        padding-bottom: 6pt;
        margin-top: 24pt;
        margin-bottom: 12pt;
        font-weight: bold;
      }
      h2 {
        font-family: 'Segoe UI', Arial, sans-serif;
        font-size: 15pt;
        color: #312e81;
        margin-top: 18pt;
        margin-bottom: 8pt;
        font-weight: bold;
      }
      h3 {
        font-family: 'Segoe UI', Arial, sans-serif;
        font-size: 12.5pt;
        color: #4338ca;
        margin-top: 14pt;
        margin-bottom: 6pt;
        font-weight: bold;
      }
      p {
        margin: 0 0 10pt 0;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        margin: 14pt 0;
      }
      th {
        background-color: #f1f5f9;
        padding: 9pt 11pt;
        text-align: left;
        color: #1e293b;
        font-weight: bold;
        border: 1pt solid #cbd5e1;
      }
      td {
        padding: 9pt 11pt;
        border: 1pt solid #e2e8f0;
        color: #475569;
      }
      tr:nth-child(even) td {
        background-color: #f8fafc;
      }
      ul, ol {
        margin: 0 0 10pt 0;
        padding-left: 22pt;
      }
      li {
        margin-bottom: 4pt;
      }
      blockquote {
        border-left: 3.5pt solid #6366f1;
        margin: 14pt 0;
        padding: 8pt 16pt;
        background-color: #f5f7ff;
        color: #4338ca;
      }
      .doc-header {
        text-align: right;
        font-size: 8.5pt;
        color: #94a3b8;
        border-bottom: 0.5pt solid #e2e8f0;
        padding-bottom: 4pt;
        margin-bottom: 20pt;
      }
      .doc-footer {
        text-align: center;
        font-size: 8.5pt;
        color: #94a3b8;
        border-top: 0.5pt solid #e2e8f0;
        padding-top: 8pt;
        margin-top: 30pt;
      }
    </style></head>
    <body>
      <div class="doc-header">NexaRise AI Document Library</div>
      <div style="margin-bottom: 30pt; padding-bottom: 10pt; border-bottom: 3pt solid #6366f1;">
        <span style="font-size: 9pt; font-weight: bold; color: #6366f1; text-transform: uppercase; letter-spacing: 1px;">AI Generated Report</span>
        <h1 style="font-size: 26pt; color: #1e1b4b; margin-top: 5pt; margin-bottom: 5pt; border: none; padding: 0;">${esc(title)}</h1>
        <span style="font-size: 10pt; color: #64748b;">Date: ${new Date().toLocaleDateString()} | Author: NexaRise AI Specialist</span>
      </div>
      ${rendered}
      <div class="doc-footer">Generated by NexaRise AI Library. Page 1 of 1</div>
    </body></html>`;
    const blob = new Blob(['\ufeff', wordHtml], {type:'application/msword'});
    triggerDownload(blob, name + '.doc');
    showToast('✅', 'Word document downloaded!');
  };

  const exportPdf = async (content, title, name) => {
    showToast('⏳', 'Loading PDF engine...');
    try {
      await loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js', 'html2pdf');
      const html2pdf = window.html2pdf;
      if (!html2pdf) throw new Error('html2pdf failed to load');

      const container = document.createElement('div');
      container.style.padding = '40px';
      container.style.background = '#ffffff';
      container.style.color = '#1e293b';
      container.style.fontFamily = "'Segoe UI', Arial, sans-serif";
      container.style.lineHeight = '1.7';
      container.style.fontSize = '13px';

      const rendered = renderMarkdown(content);
      container.innerHTML = `
        <div style="border-bottom: 2px solid #6366f1; padding-bottom: 12px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center;">
          <span style="font-weight: 800; font-size: 14px; color: #4f46e5; letter-spacing: 0.5px;">NEXARISE AI SMART LIBRARY</span>
          <span style="font-size: 11px; color: #64748b;">${new Date().toLocaleDateString()}</span>
        </div>
        <div class="pdf-body-content">${rendered}</div>
        <div style="margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 12px; text-align: center; font-size: 10px; color: #94a3b8;">
          Generated document by NexaRise AI Library. All rights reserved.
        </div>
      `;

      const headings = container.querySelectorAll('h1, h2, h3');
      headings.forEach(h => {
        h.style.color = '#1e293b';
        h.style.fontWeight = '700';
        h.style.marginTop = '20px';
        h.style.marginBottom = '10px';
      });
      const tables = container.querySelectorAll('table');
      tables.forEach(t => {
        t.style.width = '100%';
        t.style.borderCollapse = 'collapse';
        t.style.margin = '16px 0';
        t.querySelectorAll('th').forEach(th => {
          th.style.background = '#f1f5f9';
          th.style.color = '#1e293b';
          th.style.border = '1px solid #cbd5e1';
          th.style.padding = '8px 10px';
          th.style.fontWeight = '700';
          th.style.textAlign = 'left';
        });
        t.querySelectorAll('td').forEach(td => {
          td.style.border = '1px solid #e2e8f0';
          td.style.padding = '8px 10px';
          td.style.color = '#334155';
        });
      });

      document.body.appendChild(container);

      const opt = {
        margin:       15,
        filename:     name + '.pdf',
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak:    { mode: ['avoid-all', 'css', 'legacy'] }
      };

      await html2pdf().from(container).set(opt).save();
      document.body.removeChild(container);
      showToast('✅', 'PDF downloaded successfully!');
    } catch (err) {
      console.error(err);
      showToast('⚠️', 'Direct PDF failed. Opening print window...');
      fallbackPrintPdf(content, title, name);
    }
  };

  const fallbackPrintPdf = (content, title, name) => {
    const rendered = renderMarkdown(content);
    const printWin = window.open('', '_blank', 'width=900,height=700');
    printWin.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${esc(title)}</title><style>
      *{box-sizing:border-box}@page{margin:2cm}
      body{font-family:'Segoe UI',Arial,sans-serif;font-size:11pt;color:#1e293b;line-height:1.7;max-width:100%}
      h1{font-size:18pt;color:#1e293b;border-bottom:2pt solid #6366f1;padding-bottom:4pt;margin-bottom:10pt}
      h2{font-size:14pt;color:#3730a3;margin-top:14pt}h3{font-size:12pt;color:#4338ca}
      p{margin:5pt 0}table{width:100%;border-collapse:collapse;margin:10pt 0;font-size:10pt}
      th{background:#e0e7ff;padding:6pt;font-weight:bold;border:1pt solid #c7d2fe;text-align:left}
      td{padding:6pt;border:1pt solid #e2e8f0}
      ul,ol{margin:5pt 0;padding-left:18pt}li{margin:2pt 0}
      blockquote{border-left:3pt solid #6366f1;margin:10pt 0;padding:6pt 12pt;background:#f0f0ff}
      .footer{position:fixed;bottom:0;width:100%;border-top:1pt solid #e2e8f0;font-size:9pt;color:#94a3b8;text-align:center;padding:6pt 0}
      @media print{.no-print{display:none}}
    </style></head><body>${rendered}<div class="footer">Generated by NexaRise AI Library — ${new Date().toLocaleDateString()}</div>
    <script>window.onload=function(){window.print();setTimeout(()=>window.close(),2000)}</script></body></html>`);
    printWin.document.close();
  };

  const exportExcel = async (content, title, name) => {
    showToast('⏳', 'Loading Excel engine...');
    await loadScript('https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js', 'sheetjs');
    const XLSX = window.XLSX;
    if (!XLSX) throw new Error('SheetJS failed to load');

    const wb = XLSX.utils.book_new();
    const sections = content.split(/(?=###?\s+)/);
    let sheetCount = 0;

    sections.forEach(section => {
      const sectionLines = section.split('\n').map(l => l.trim()).filter(Boolean);
      if (!sectionLines.length) return;

      let sheetName = 'Sheet ' + (sheetCount + 1);
      const titleMatch = sectionLines[0].match(/^###?\s*(?:Sheet:|Table:)?\s*(.+)$/i);
      if (titleMatch) {
        sheetName = titleMatch[1].replace(/[\[\]\*\?\:\/\\].*/g, '').trim().substring(0, 31);
        if (!sheetName) sheetName = 'Sheet ' + (sheetCount + 1);
      }

      const rows = [];
      let sectionHasTable = false;

      sectionLines.forEach(l => {
        if (l.startsWith('|')) {
          const cells = l.split('|').map(c => c.trim()).filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
          if (cells.length && !cells.every(c => /^[-:]+$/.test(c))) {
            const rowData = cells.map(cell => {
              const cleanVal = cell.replace(/\*\*/g, '').replace(/\*/g, '').trim();
              if (/^-?\d+(?:\.\d+)?$/.test(cleanVal)) {
                return parseFloat(cleanVal);
              }
              return cleanVal;
            });
            rows.push(rowData);
            sectionHasTable = true;
          }
        } else if (!sectionHasTable) {
          const cleanText = l.replace(/#{1,6}\s+/, '').replace(/\*\*/g, '').replace(/\*/g, '').trim();
          if (cleanText) {
            rows.push([cleanText]);
          }
        }
      });

      if (rows.length) {
        const ws = XLSX.utils.aoa_to_sheet(rows);
        const colWidths = [];
        rows.forEach(row => {
          row.forEach((cell, colIdx) => {
            const cellLength = String(cell || '').length;
            colWidths[colIdx] = Math.max(colWidths[colIdx] || 10, cellLength + 4);
          });
        });
        ws['!cols'] = colWidths.map(w => ({ wch: Math.min(w, 50) }));
        ws['!views'] = [{ showGridLines: true }];

        XLSX.utils.book_append_sheet(wb, ws, sheetName);
        sheetCount++;
      }
    });

    if (sheetCount === 0) {
      const defaultRows = [['No tabular data found'], [content]];
      const ws = XLSX.utils.aoa_to_sheet(defaultRows);
      XLSX.utils.book_append_sheet(wb, ws, 'Document');
    }

    XLSX.writeFile(wb, name + '.xlsx');
    showToast('✅', 'Excel file downloaded!');
  };

  const exportPptx = async (content, title, name) => {
    showToast('⏳', 'Loading PowerPoint engine...');
    await loadScript('https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js', 'pptxgenjs');
    const PptxGenJS = window.PptxGenJS;
    if (!PptxGenJS) throw new Error('PptxGenJS failed to load');
    
    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE';

    const THEME = {
      bg: '0F172A',
      headerBg: '1E293B',
      textTitle: 'F1F5F9',
      textBody: 'CBD5E1',
      accent: '818CF8',
      accentSecondary: '34D399',
      tableHeaderBg: '312E81',
      tableRowAltBg: '1E293B'
    };

    const coverSlide = pptx.addSlide();
    coverSlide.background = { color: THEME.bg };
    coverSlide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.15, fill: { color: THEME.accent } });
    
    coverSlide.addText(title, {
      x: 1.0, y: 2.2, w: 11.33, h: 1.8,
      fontSize: 36, bold: true, color: THEME.textTitle,
      align: 'center', fontFace: 'Trebuchet MS'
    });
    coverSlide.addText('Professional Presentation & Report', {
      x: 1.0, y: 4.0, w: 11.33, h: 0.5,
      fontSize: 16, color: THEME.accent,
      align: 'center', bold: true, fontFace: 'Calibri'
    });
    coverSlide.addText('Generated by NexaRise AI Smart Library', {
      x: 1.0, y: 5.5, w: 11.33, h: 0.4,
      fontSize: 12, color: '64748B',
      align: 'center', fontFace: 'Calibri'
    });
    coverSlide.addText(new Date().toLocaleDateString(), {
      x: 1.0, y: 6.0, w: 11.33, h: 0.4,
      fontSize: 11, color: '475569',
      align: 'center', fontFace: 'Calibri'
    });

    const slidesData = [];
    const lines = content.split('\n');
    let currentSlideData = null;

    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) return;

      const slideTitleMatch = line.match(/^(?:---|##?)\s*(?:Slide\s*\d*\s*[:\-]?\s*)?(.+)$/i);
      if (slideTitleMatch && !trimmed.startsWith('|') && !trimmed.startsWith('-') && !trimmed.startsWith('*')) {
        if (currentSlideData) slidesData.push(currentSlideData);
        currentSlideData = {
          title: slideTitleMatch[1].replace(/\*\*/g, '').trim(),
          subtitle: '',
          bullets: [],
          paragraphs: [],
          table: null
        };
      } else if (currentSlideData) {
        if (trimmed.toLowerCase().startsWith('subtitle:') || trimmed.toLowerCase().startsWith('sub:')) {
          currentSlideData.subtitle = trimmed.replace(/^(?:subtitle|sub)\s*:\s*/i, '').replace(/\*\*/g, '').trim();
        } else if (trimmed.startsWith('|')) {
          const cells = trimmed.split('|').map(c => c.trim()).filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
          if (cells.length && !cells.every(c => /^[-:]+$/.test(c))) {
            if (!currentSlideData.table) currentSlideData.table = [];
            currentSlideData.table.push(cells.map(c => c.replace(/\*\*/g, '').trim()));
          }
        } else if (trimmed.startsWith('-') || trimmed.startsWith('*') || trimmed.startsWith('•')) {
          const cleanBullet = trimmed.replace(/^[-*•]\s+/, '').replace(/\*\*/g, '').trim();
          if (cleanBullet) currentSlideData.bullets.push(cleanBullet);
        } else {
          const cleanPara = trimmed.replace(/\*\*/g, '').replace(/\*/g, '').trim();
          if (cleanPara) currentSlideData.paragraphs.push(cleanPara);
        }
      }
    });
    if (currentSlideData) slidesData.push(currentSlideData);

    slidesData.forEach(slideData => {
      const slide = pptx.addSlide();
      slide.background = { color: THEME.bg };

      slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 1.1, fill: { color: THEME.headerBg } });
      slide.addShape(pptx.ShapeType.rect, { x: 0, y: 1.1, w: 13.33, h: 0.05, fill: { color: THEME.accent } });

      slide.addText(slideData.title, {
        x: 0.5, y: 0.15, w: 12.33, h: 0.5,
        fontSize: 22, bold: true, color: THEME.textTitle, fontFace: 'Trebuchet MS'
      });
      if (slideData.subtitle) {
        slide.addText(slideData.subtitle, {
          x: 0.5, y: 0.65, w: 12.33, h: 0.35,
          fontSize: 12, color: THEME.accent, italic: true, fontFace: 'Calibri'
        });
      }

      const hasBullets = slideData.bullets.length > 0;
      const hasTable = slideData.table && slideData.table.length > 0;
      const hasParas = slideData.paragraphs.length > 0;

      if (hasBullets && hasTable) {
        let bulletText = slideData.bullets.map(b => ({ text: b, options: { bullet: true, fontSize: 13, color: THEME.textBody, breakLine: true } }));
        slide.addText(bulletText, { x: 0.5, y: 1.6, w: 5.8, h: 4.8, valign: 'top' });

        const pptxTableRows = slideData.table.map((row, rIdx) => {
          return row.map(cell => ({
            text: cell,
            options: {
              bold: rIdx === 0,
              color: rIdx === 0 ? THEME.textTitle : THEME.textBody,
              fill: rIdx === 0 ? THEME.tableHeaderBg : (rIdx % 2 === 0 ? THEME.tableRowAltBg : THEME.bg),
              fontSize: 11,
              align: 'center'
            }
          }));
        });
        slide.addTable(pptxTableRows, { x: 6.8, y: 1.6, w: 6.0, colW: Array(slideData.table[0].length).fill(6.0 / slideData.table[0].length), border: { type: 'solid', color: '334155', pt: 1 } });

      } else if (hasTable) {
        const pptxTableRows = slideData.table.map((row, rIdx) => {
          return row.map(cell => ({
            text: cell,
            options: {
              bold: rIdx === 0,
              color: rIdx === 0 ? THEME.textTitle : THEME.textBody,
              fill: rIdx === 0 ? THEME.tableHeaderBg : (rIdx % 2 === 0 ? THEME.tableRowAltBg : THEME.bg),
              fontSize: 12,
              align: 'center'
            }
          }));
        });
        slide.addTable(pptxTableRows, { x: 1.0, y: 1.8, w: 11.33, colW: Array(slideData.table[0].length).fill(11.33 / slideData.table[0].length), border: { type: 'solid', color: '334155', pt: 1 } });

      } else if (hasBullets) {
        let contentArr = [];
        if (hasParas) {
          slideData.paragraphs.forEach(p => {
            contentArr.push({ text: p + '\n\n', options: { fontSize: 14, color: THEME.textBody } });
          });
        }
        slideData.bullets.forEach(b => {
          contentArr.push({ text: b, options: { bullet: true, fontSize: 14, color: THEME.textBody, breakLine: true } });
        });
        slide.addText(contentArr, { x: 1.0, y: 1.8, w: 11.33, h: 4.8, valign: 'top' });

      } else if (hasParas) {
        let paraText = slideData.paragraphs.map(p => ({ text: p, options: { fontSize: 14, color: THEME.textBody, breakLine: true } }));
        slide.addText(paraText, { x: 1.0, y: 1.8, w: 11.33, h: 4.8, valign: 'top' });
      }

      slide.addText('Page ' + pptx.slides.length + ' | NexaRise AI Library', {
        x: 0.5, y: 7.1, w: 12.33, h: 0.3,
        fontSize: 9, color: '475569', align: 'center', fontFace: 'Calibri'
      });
    });

    await pptx.writeFile({ fileName: name + '.pptx' });
    showToast('✅', 'PowerPoint downloaded!');
  };

  /* ─── TEMPLATES GALLERY ──────────────────────────────────────── */
  const domainColors = {
    'QHSE': '#f59e0b', 'Finance': '#10b981', 'HR': '#8b5cf6',
    'IT': '#3b82f6', 'Marketing': '#ec4899', 'Engineering': '#6366f1', 'General': '#64748b'
  };

  const filterTemplates = (domain) => {
    S.tplFilter = domain;
    document.querySelectorAll('.lib-tpl-filter').forEach(b => {
      b.classList.toggle('active', b.dataset.domain === domain);
    });
    renderTemplates();
  };

  const renderTemplates = () => {
    const grid = $('libTemplatesGrid');
    if (!grid) return;
    const filtered = S.tplFilter === 'all' ? TEMPLATES : TEMPLATES.filter(t => t.domain === S.tplFilter);
    const color = (d) => domainColors[d] || '#64748b';
    grid.innerHTML = filtered.map(t => `
      <div class="lib-tpl-card" onclick="LIB.useTemplate('${t.id}')" style="border-color:${color(t.domain)}33;background:linear-gradient(135deg,rgba(${hexToRgb(color(t.domain))},.06),transparent)">
        <div class="lib-tpl-badge" style="background:${color(t.domain)}20;color:${color(t.domain)}">${t.domain}</div>
        <div class="lib-tpl-icon">${t.icon}</div>
        <div class="lib-tpl-name">${esc(t.name)}</div>
        <div class="lib-tpl-desc">${esc(t.description)}</div>
        <div class="lib-tpl-meta">
          <span class="lib-tpl-tag">📄 ${esc(t.docType.split(' / ')[0])}</span>
          <span class="lib-tpl-tag">🌐 ${esc(t.lang)}</span>
          <span class="lib-tpl-tag">📏 ${t.length}p</span>
        </div>
        <div class="lib-tpl-use-btn">✨ Use This Template</div>
      </div>`
    ).join('');
  };

  const useTemplate = (id) => {
    const tpl = TEMPLATES.find(t => t.id === id);
    if (!tpl) return;
    // Show modal to customize the template
    const existing = document.getElementById('libTplUseOverlay');
    if (existing) existing.remove();
    const overlay = document.createElement('div');
    overlay.id = 'libTplUseOverlay';
    overlay.className = 'lib-tpl-use-overlay';
    overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
    overlay.innerHTML = `
      <div class="lib-tpl-use-modal" onclick="event.stopPropagation()">
        <div style="font-size:32px;margin-bottom:8px">${tpl.icon}</div>
        <h3>${esc(tpl.name)}</h3>
        <p>${esc(tpl.description)}</p>
        <label class="lib-tpl-form-label">Specific Topic / Company / Details (optional)</label>
        <input id="tplTopicInput" type="text" class="lib-tpl-form-input" placeholder="e.g. Our company ABC Ltd, construction site...">
        <label class="lib-tpl-form-label">Language</label>
        <select id="tplLangSel" class="lib-tpl-form-select">
          <option value="English" ${tpl.lang==='English'?'selected':''}>🇺🇸 English</option>
          <option value="French" ${tpl.lang==='French'?'selected':''}>🇫🇷 Français</option>
          <option value="Arabic" ${tpl.lang==='Arabic'?'selected':''}>🇩🇿 العربية</option>
        </select>
        <label class="lib-tpl-form-label">Document Length</label>
        <select id="tplLenSel" class="lib-tpl-form-select">
          <option value="1-2">1-2 pages (Quick Overview)</option>
          <option value="3-5" ${tpl.length==='3-5'?'selected':''}>3-5 pages (Standard)</option>
          <option value="8-12" ${tpl.length==='8-12'?'selected':''}>8-12 pages (Detailed)</option>
          <option value="15-20">15-20 pages (Comprehensive)</option>
        </select>
        <div class="lib-tpl-form-actions">
          <button class="lib-tpl-cancel-btn" onclick="document.getElementById('libTplUseOverlay').remove()">Cancel</button>
          <button class="lib-tpl-generate-btn" onclick="LIB.generateFromTemplate('${id}')">✨ Generate Now</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
  };

  const generateFromTemplate = async (id) => {
    const tpl = TEMPLATES.find(t => t.id === id);
    if (!tpl) return;
    const extra = document.getElementById('tplTopicInput')?.value.trim() || '';
    const lang  = document.getElementById('tplLangSel')?.value || tpl.lang;
    const len   = document.getElementById('tplLenSel')?.value || tpl.length;
    document.getElementById('libTplUseOverlay')?.remove();
    // Switch to generate tab and pre-fill fields
    switchTab('generate');
    const topicEl   = $('libGenTopic');
    const typeEl    = $('libGenType');
    const domainEl  = $('libGenDomain');
    const langEl    = $('libGenLang');
    const pagesEl   = $('libGenPages');
    if (topicEl)  topicEl.value  = extra ? `${tpl.topic} — ${extra}` : tpl.topic;
    if (pagesEl)  pagesEl.value  = len;
    if (langEl)   langEl.value   = lang;
    // Set domain select
    if (domainEl) {
      const domainMap = {'QHSE':'QHSE','Finance':'Finance','HR':'HR & Management','IT':'IT & Tech','Marketing':'Marketing','Engineering':'Engineering','General':'General'};
      for (let opt of domainEl.options) {
        if (opt.text.includes(tpl.domain)) { domainEl.value = opt.value; break; }
      }
    }
    // Set type select
    if (typeEl) {
      for (let opt of typeEl.options) {
        if (opt.value === tpl.docType) { typeEl.value = opt.value; break; }
      }
    }
    // Small delay then generate
    await new Promise(r => setTimeout(r, 300));
    generateDocument();
  };

  /* ─── ANALYTICS DASHBOARD ────────────────────────────────────── */
  const renderAnalytics = () => {
    const panel = $('libAnalyticsPanel');
    if (!panel) return;
    const files = S.files;
    const total = files.length;
    const aiCount = files.filter(f => f.ai).length;
    const favCount = S.favorites.length;
    const courseCount = S.courses.length;
    // Domain distribution
    const domainCounts = {};
    files.forEach(f => { domainCounts[f.domain] = (domainCounts[f.domain] || 0) + 1; });
    const sortedDomains = Object.entries(domainCounts).sort((a,b) => b[1]-a[1]);
    const maxD = sortedDomains.length ? sortedDomains[0][1] : 1;
    const barColors = ['#818cf8','#34d399','#fbbf24','#f472b6','#60a5fa','#a78bfa','#fb923c','#2dd4bf'];
    // Type distribution
    const typeCounts = {};
    files.forEach(f => { typeCounts[f.type] = (typeCounts[f.type] || 0) + 1; });
    // Total size
    const totalSize = files.reduce((a,f) => a + (f.size || 0), 0);
    // Recently viewed
    const recentFiles = S.recentlyViewed.map(id => files.find(f => f.id === id)).filter(Boolean).slice(0,5);
    panel.innerHTML = `
      <div class="lib-analytics-header">📊 Library Analytics</div>
      <div class="lib-stats-grid">
        <div class="lib-stat-card"><div class="lib-stat-val">${total}</div><div class="lib-stat-label">Total Files</div></div>
        <div class="lib-stat-card"><div class="lib-stat-val">${aiCount}</div><div class="lib-stat-label">AI Generated</div></div>
        <div class="lib-stat-card"><div class="lib-stat-val">${favCount}</div><div class="lib-stat-label">Favorites</div></div>
        <div class="lib-stat-card"><div class="lib-stat-val">${courseCount}</div><div class="lib-stat-label">Courses</div></div>
        <div class="lib-stat-card"><div class="lib-stat-val">${Object.keys(domainCounts).length}</div><div class="lib-stat-label">Domains</div></div>
        <div class="lib-stat-card"><div class="lib-stat-val">${formatSize(totalSize)}</div><div class="lib-stat-label">Total Size</div></div>
      </div>

      <div>
        <div class="lib-analytics-section-title">📂 Files by Domain</div>
        <div class="lib-domain-chart">
          ${sortedDomains.map(([d,c],i) => `
            <div class="lib-domain-bar-row">
              <div class="lib-domain-bar-label">${esc(d)}</div>
              <div class="lib-domain-bar-wrap"><div class="lib-domain-bar-fill" style="width:${(c/maxD*100).toFixed(1)}%;background:${barColors[i%barColors.length]}"></div></div>
              <div class="lib-domain-bar-count">${c}</div>
            </div>`).join('')}
        </div>
      </div>

      <div>
        <div class="lib-analytics-section-title">📑 Files by Type</div>
        <div class="lib-type-chart">
          ${Object.entries(typeCounts).map(([t,c]) => `<div class="lib-type-chip"><div class="lib-type-chip-val">${c}</div><div class="lib-type-chip-label">${t?.toUpperCase()}</div></div>`).join('')}
        </div>
      </div>

      ${recentFiles.length ? `<div>
        <div class="lib-analytics-section-title">🕒 Recently Viewed</div>
        <div class="lib-recent-list">
          ${recentFiles.map(f => `<div class="lib-recent-item" onclick="LIB.viewFile('${f.id}')">
            <span class="lib-recent-icon">${f.icon}</span>
            <div class="lib-recent-name">${esc(f.name)}</div>
            <span class="lib-recent-time">${esc(f.domain)}</span>
          </div>`).join('')}
        </div>
      </div>` : ''}
    `;
  };

  /* ─── TAB SWITCHING ──────────────────────────────────────────── */
  const switchTab = (tab) => {
    S.tab = tab;
    document.querySelectorAll('.lib-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.lib-tab-panel').forEach(p => p.classList.toggle('active', p.dataset.panel === tab));
    if (tab === 'files') renderFiles();
    else if (tab === 'courses') renderCourses();
    else if (tab === 'templates') renderTemplates();
    else if (tab === 'analytics') renderAnalytics();
  };

  /* ─── VIEW MODE ──────────────────────────────────────────────── */
  const setView = (v) => {
    S.view = v;
    document.querySelectorAll('.lib-view-btn').forEach(b => b.classList.toggle('active', b.dataset.view === v));
    renderFiles();
  };

  /* ─── UPLOAD ─────────────────────────────────────────────────── */
  const triggerUpload = () => {
    let inp = $('libFileInput');
    if (!inp) {
      inp = document.createElement('input');
      inp.type = 'file'; inp.id = 'libFileInput'; inp.multiple = true; inp.style.display = 'none';
      inp.accept = 'video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.png,.jpg,.jpeg,.gif,.webp,.svg';
      document.body.appendChild(inp);
      inp.addEventListener('change', () => handleUpload(inp));
    }
    inp.click();
  };

  const handleUpload = (input) => {
    const files = input.files;
    if (!files || !files.length) return;
    const prog = $('libUploadProgress');
    const pbar = $('libPBar');
    const ptxt = $('libPText');
    if (prog) prog.style.display = 'block';
    let done = 0;
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onloadend = (e) => {
        const id = 'uf_' + Date.now() + '_' + Math.random().toString(36).slice(2,7);
        const ext = file.name.split('.').pop().toLowerCase();
        const typeMap = { mp4:'video', webm:'video', avi:'video', mov:'video', mkv:'video', mp3:'audio', wav:'audio', ogg:'audio', pdf:'pdf', doc:'docx', docx:'docx', xls:'excel', xlsx:'excel', ppt:'pptx', pptx:'pptx', png:'image', jpg:'image', jpeg:'image', gif:'image', webp:'image', svg:'image' };
        const type = typeMap[ext] || 'file';
        const iconMap = { video:'🎬', audio:'🎧', pdf:'📕', docx:'📝', excel:'📊', pptx:'📈', image:'🖼️', file:'📁' };
        const colorMap = { video:'#3b82f6', audio:'#8b5cf6', pdf:'#ef4444', docx:'#6366f1', excel:'#10b981', pptx:'#f59e0b', image:'#ec4899', file:'#64748b' };
        // Classify domain
        const low = file.name.toLowerCase();
        let domain = '📁 General';
        for (const [d, kw] of Object.entries(DOMAINS)) {
          if (kw.some(k => low.includes(k))) { domain = d; break; }
        }
        const newFile = {
          id, name: file.name, type, size: file.size,
          domain, category: domain,
          icon: iconMap[type] || '📁',
          color: colorMap[type] || '#64748b',
          date: new Date().toISOString(),
          preview: ['image','video','audio'].includes(type) ? e.target.result : null,
          courseIds: [], ai: false, rating: 0
        };
        S.files.unshift(newFile);
        done++;
        if (pbar) pbar.style.width = (done / files.length * 100) + '%';
        if (ptxt) ptxt.textContent = `Uploading ${done}/${files.length}...`;
        if (done === files.length) {
          save();
          renderFiles();
          if (prog) setTimeout(() => { prog.style.display = 'none'; if (pbar) pbar.style.width = '0'; }, 1200);
          showToast('✅', `${done} file(s) uploaded successfully!`);
        }
      };
      if (['image', 'video', 'audio'].includes(file.name.split('.').pop().toLowerCase() === 'mp4' ? 'video' : file.type.split('/')[0])) reader.readAsDataURL(file);
      else reader.readAsDataURL(file);
    });
    input.value = '';
  };

  /* ─── AI DOCUMENT GENERATOR ──────────────────────────────────── */
  const generateDocument = async () => {
    const topic   = ($('libGenTopic')?.value || '').trim();
    const docType = $('libGenType')?.value || 'Word Document / Professional Report';
    const domain  = $('libGenDomain')?.value || 'General';
    const lang    = $('libGenLang')?.value || 'English';
    const pages   = $('libGenPages')?.value || '3-5';
    const provider= document.querySelector('input[name="libProvider"]:checked')?.value || 'deepseek';
    const gemKey  = $('libGeminiKey')?.value.trim() || '';
    if (!topic) { showToast('⚠️', 'Please enter a topic first'); return; }
    S.genTitle = topic.slice(0, 60);
    S.genDomain = domain;
    S.genDocType = docType;
    const spinner = $('libGenSpinner');
    const genBtn  = $('libGenBtn');
    const output  = $('libGenOutput');
    const expPanel= $('libExportPanel');
    if (spinner) spinner.innerHTML = `<div class="lib-gen-loading"><div class="lib-spin"></div><span>Generating professional document...</span></div>`;
    if (genBtn)  { genBtn.disabled = true; genBtn.textContent = '⏳ Generating...'; }
    if (output)  output.innerHTML = '';
    if (expPanel) expPanel.style.display = 'none';
    const langInstr = lang === 'Arabic' ? 'Write the entire document in Arabic language.' : lang === 'French' ? 'Rédigez le document entier en français.' : 'Write in professional English.';

    let typeSpecificInstr = '';
    if (docType.includes('Excel') || docType.includes('Spreadsheet') || docType.includes('Data Sheet')) {
      typeSpecificInstr = `
- Since this is an Excel Spreadsheet / Data Sheet document:
  - Generate the entire content strictly as markdown tables representing tabular spreadsheet data.
  - Do NOT write conversational introductions, explanations, or conclusions. Only generate data tables.
  - Separate multiple tables/sheets using clear titles like "### Sheet: [Sheet Name]" followed by the table.
  - Each table must have clear headers, row labels, and realistic professional numeric data.
  - If calculations are involved (like sums, averages, or variances), write them as Excel formula expressions in the cells (e.g. "=SUM(B2:B10)" or "=B2*0.19").
  - Do not wrap tables in code blocks. Write raw markdown tables.`;
    } else if (docType.includes('PowerPoint') || docType.includes('Slides') || docType.includes('Presentation')) {
      typeSpecificInstr = `
- Since this is a PowerPoint Presentation / Slides document:
  - Format the entire output slide by slide.
  - Use a clear header "--- Slide [Number]: [Title]" to mark the beginning of each slide.
  - Under each slide header, you can optionally include a "Subtitle: [Short subtitle]" line.
  - Use bullet points (3-5 per slide) to detail the key points. Keep bullet points concise, impactful, and direct.
  - If a slide contains data, represent it as a clear markdown table (e.g. for a financial slide or metric comparison).
  - Do not write long paragraphs or conversational text.`;
    } else if (docType.includes('PDF') || docType.includes('Policy') || docType.includes('SOP')) {
      typeSpecificInstr = `
- Since this is a PDF Document / Policy & Standard / SOP:
  - Ensure a highly formal corporate layout.
  - Include: Title, Document Control Table (Version, Date, Author, Approved By), Scope, Purpose, Responsibilities, Detailed Procedure steps, and an Annex/Checklist.
  - Write detailed paragraphs and lists with a professional, legalistic tone.`;
    } else {
      typeSpecificInstr = `
- Since this is a Word Document / Professional Report / Training Guide:
  - Write a comprehensive document with a cover outline.
  - Use clear headings hierarchy (##, ###).
  - Include an Executive Summary, detailed analytical paragraphs, relevant summary tables, and final recommendations.`;
    }

    const prompt = `You are a world-class professional document writer. Create a complete, production-ready ${docType} about: "${topic}".

Domain: ${domain} | Language: ${lang} | Target Length: ${pages} pages

${langInstr}

Requirements:
- Professional, authoritative tone matching real ${domain} industry documents
- Complete, ready-to-use content (no placeholders like "[Add here]")
- Rich structure: use ## for sections, ### for subsections, tables where relevant, bullet points
- Include specific, realistic examples, data, and professional recommendations
- Add a professional executive summary at the start (unless it is an Excel sheet)
- Document should look like it was written by a senior ${domain} professional
${typeSpecificInstr}

Output in clean Markdown format with proper headers, tables, and lists.`;
    try {
      let text = '';
      if (provider === 'gemini' && gemKey) {
        const res = await fetch(`${GM_BASE}?key=${gemKey}`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ contents:[{parts:[{text:prompt}]}], generationConfig:{temperature:0.7, maxOutputTokens:4096} }) });
        const data = await res.json();
        text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      } else {
        const res = await fetch(DS_URL, { method:'POST', headers:{'Content-Type':'application/json','Authorization':'Bearer '+DS_KEY}, body: JSON.stringify({ model:'deepseek-chat', messages:[{role:'system',content:`Professional ${domain} document writer. Produce complete, publication-ready content. ${langInstr}`},{role:'user',content:prompt}], max_tokens:4096, temperature:0.7 }) });
        const data = await res.json();
        text = data?.choices?.[0]?.message?.content || '';
      }
      if (!text) throw new Error('No content received from AI');
      S.genContent = text;
      if (output) {
        output.innerHTML = `<div class="lib-doc-rendered">${renderMarkdown(text)}</div>`;
      }
      if (expPanel) expPanel.style.display = 'block';
      // Auto-save to library
      autoSaveGenerated(topic, docType, domain, text);
    } catch(err) {
      if (output) output.innerHTML = `<div style="color:#f87171;padding:16px;background:rgba(239,68,68,.1);border-radius:10px;border:1px solid rgba(239,68,68,.2)">❌ Error: ${esc(err.message)}</div>`;
    } finally {
      if (spinner) spinner.innerHTML = '';
      if (genBtn) { genBtn.disabled = false; genBtn.textContent = '✨ Generate Document'; }
      if (S.isEditMode) { S.isEditMode = false; const ob = $('libEditToggleBtn'); if(ob) ob.textContent='✏️ Edit Document'; }
    }
  };

  const autoSaveGenerated = (topic, docType, domain, content) => {
    const id = 'ai_' + Date.now();
    const ext = docType.includes('Excel') ? 'xlsx' : docType.includes('PowerPoint') ? 'pptx' : docType.includes('PDF') ? 'pdf' : 'docx';
    const iconMap = { xlsx:'📊', pptx:'📈', pdf:'📕', docx:'📝' };
    const colorMap = { xlsx:'#10b981', pptx:'#f59e0b', pdf:'#ef4444', docx:'#6366f1' };
    const domainMap = { 'IT & Tech':'💻 IT & Tech', 'QHSE':'🛡️ QHSE', 'Marketing':'📣 Marketing', 'Finance':'💰 Finance', 'HR & Management':'👥 HR & Mgmt', 'Engineering':'⚙️ Engineering', 'Data Science':'📊 Data Science', 'Healthcare':'🏥 Healthcare', 'Education':'🎓 Education', 'General':'📁 General' };
    const resolvedDomain = Object.entries(domainMap).find(([k]) => domain.includes(k))?.[1] || '📁 General';
    const newFile = {
      id, name: topic.slice(0, 50) + '.' + ext,
      type: ext, size: content.length * 2,
      domain: resolvedDomain, category: docType.split(' / ')[0],
      icon: iconMap[ext] || '📝', color: colorMap[ext] || '#6366f1',
      date: new Date().toISOString(),
      preview: null, courseIds: [], ai: true, content, rating: 0
    };
    S.files.unshift(newFile);
    save();
    showToast('📚', 'Document saved to library!');
  };

  /* ─── COURSES ────────────────────────────────────────────────── */
  const renderCourses = () => {
    const grid = $('libCoursesGrid');
    if (!grid) return;
    if (!S.courses.length) {
      grid.innerHTML = `<div class="lib-empty-state"><div class="lib-empty-icon">🎓</div><div class="lib-empty-title">No courses yet</div><div class="lib-empty-sub">Create your first course to organize your files</div></div>`;
      return;
    }
    grid.innerHTML = S.courses.map(c => {
      const fileCount = (c.fileIds || []).length;
      const prog = c.progress || 0;
      return `<div class="lib-course-card" onclick="LIB.viewCourse('${c.id}')">
        <div class="lib-course-head" style="background:${c.color}22;border-bottom:1px solid ${c.color}33">
          <div class="lib-course-icon" style="color:${c.color}">${c.icon}</div>
          <div class="lib-course-type-badge">${c.type === 'video' ? '🎬 Video' : '📚 Docs'}</div>
        </div>
        <div class="lib-course-body">
          <div class="lib-course-title">${esc(c.title)}</div>
          <div class="lib-course-desc">${esc(c.description || '')}</div>
          <div class="lib-course-meta">${esc(c.domain)} · ${fileCount} file${fileCount!==1?'s':''}</div>
          <div class="lib-course-progress-wrap">
            <div class="lib-course-progress-bar" style="background:${c.color}33"><div class="lib-course-progress-fill" style="width:${prog}%;background:${c.color}"></div></div>
            <div class="lib-course-progress-label">${prog}% complete</div>
          </div>
        </div>
      </div>`;
    }).join('');
  };

  const viewCourse = (id) => {
    const c = S.courses.find(x => x.id === id);
    if (!c) return;
    const files = (c.fileIds || []).map(fid => S.files.find(f => f.id === fid)).filter(Boolean);
    const viewer = $('libViewer');
    const title  = $('libViewerTitle');
    const body   = $('libViewerBody');
    if (!viewer) return;
    S.activeViewerFileId = null;
    if (title) title.textContent = c.title;
    if (body) body.innerHTML = `
      <div style="padding:8px 0">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:20px">
          <div style="width:60px;height:60px;border-radius:14px;background:${c.color}22;display:flex;align-items:center;justify-content:center;font-size:28px">${c.icon}</div>
          <div><div style="font-size:18px;font-weight:800;color:#e2e8f0">${esc(c.title)}</div><div style="font-size:13px;color:rgba(255,255,255,.5)">${esc(c.domain)} · ${files.length} files · ${c.progress||0}% complete</div></div>
        </div>
        ${c.description ? `<p style="color:rgba(255,255,255,.5);font-size:13px;margin-bottom:20px;padding:12px;background:rgba(255,255,255,.04);border-radius:10px;border:1px solid rgba(255,255,255,.08)">${esc(c.description)}</p>` : ''}
        <div style="font-size:13px;font-weight:700;color:#e2e8f0;margin-bottom:12px">📁 Course Files (${files.length})</div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${files.map(f => `<div class="lib-list-item" onclick="LIB.viewFile('${f.id}')"><span class="lib-list-icon">${f.icon}</span><div style="flex:1;min-width:0"><div class="lib-list-name">${esc(f.name)}</div><div class="lib-list-meta">${esc(f.domain)} · ${formatSize(f.size)}</div></div></div>`).join('')}
          ${!files.length ? '<div style="color:rgba(255,255,255,.3);text-align:center;padding:24px">No files in this course yet</div>' : ''}
        </div>
      </div>`;
    viewer.classList.add('open');
  };

  const openCourseBuilder = () => {
    S.bFiles = [];
    S.bCourse = null;
    const cb = $('libCourseBuilder');
    if (cb) { cb.style.display = 'flex'; renderCBFiles(); }
  };

  const closeCourseBuilder = () => {
    const cb = $('libCourseBuilder');
    if (cb) cb.style.display = 'none';
  };

  const cbTypeChange = () => {};

  const renderCBFiles = () => {
    const list = $('cbFileList');
    if (!list) return;
    list.innerHTML = S.files.length ?
      S.files.map(f => `<label style="display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;cursor:pointer;transition:.15s;background:rgba(255,255,255,.03)" onmouseover="this.style.background='rgba(99,102,241,.08)'" onmouseout="this.style.background='rgba(255,255,255,.03)'">
        <input type="checkbox" value="${f.id}" style="accent-color:#6366f1" onchange="LIB._cbToggleFile(this)">
        <span style="font-size:18px">${f.icon}</span>
        <div><div style="font-size:13px;font-weight:600;color:#e2e8f0">${esc(f.name)}</div><div style="font-size:11px;color:rgba(255,255,255,.4)">${esc(f.domain)} · ${formatSize(f.size)}</div></div>
      </label>`).join('') :
      '<div style="color:rgba(255,255,255,.3);text-align:center;padding:24px">No files yet — upload some first!</div>';
  };

  const _cbToggleFile = (cb) => {
    if (cb.checked) { if (!S.bFiles.includes(cb.value)) S.bFiles.push(cb.value); }
    else S.bFiles = S.bFiles.filter(id => id !== cb.value);
  };

  const saveCourse = () => {
    const title = $('cbTitle')?.value.trim();
    const desc  = $('cbDesc')?.value.trim() || '';
    const type  = $('cbType')?.value || 'video';
    const domain= $('cbDomain')?.value || 'General';
    if (!title) { showToast('⚠️', 'Please enter a course title'); return; }
    const domainMap = { 'IT & Tech':'💻 IT & Tech', 'QHSE':'🛡️ QHSE', 'Marketing':'📣 Marketing', 'Finance':'💰 Finance', 'HR & Management':'👥 HR & Mgmt' };
    const iconMap = { 'IT & Tech':'💻', 'QHSE':'🛡️', 'Marketing':'📣', 'Finance':'💰', 'HR & Management':'👥', 'Engineering':'⚙️', 'Languages':'🌐', 'Design':'🎨', 'General':'🎓' };
    const colorMap = { 'IT & Tech':'#3b82f6', 'QHSE':'#f59e0b', 'Marketing':'#ec4899', 'Finance':'#10b981', 'HR & Management':'#8b5cf6', 'Engineering':'#6366f1', 'General':'#64748b' };
    const resolvedDomain = domainMap[domain] || ('📁 ' + domain);
    const course = { id: 'c_' + Date.now(), title, description: desc, domain: resolvedDomain, type, icon: iconMap[domain] || '🎓', color: colorMap[domain] || '#6366f1', fileIds: [...S.bFiles], progress: 0, createdAt: new Date().toISOString() };
    S.courses.unshift(course);
    save();
    closeCourseBuilder();
    renderCourses();
    showToast('✅', 'Course created successfully!');
  };

  /* ─── MODAL ──────────────────────────────────────────────────── */
  const open = () => {
    const overlay = $('libOverlay');
    if (overlay) overlay.style.display = 'flex';
    renderFiles();
    renderDomains();
    renderSidebarTags();
  };

  const close = () => {
    const overlay = $('libOverlay');
    if (overlay) overlay.style.display = 'none';
    closeViewer();
  };

  /* ─── UTILITIES ──────────────────────────────────────────────── */
  const loadScript = (src, checkGlobal) => new Promise((res, rej) => {
    if (checkGlobal && window[checkGlobal]) { res(); return; }
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) { const wait = () => window[checkGlobal] ? res() : setTimeout(wait, 100); wait(); return; }
    const s = document.createElement('script');
    s.src = src; s.async = true;
    s.onload = () => res();
    s.onerror = () => rej(new Error('Failed to load: ' + src));
    document.head.appendChild(s);
  });

  const triggerDownload = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const showToast = (icon, msg) => {
    const existing = document.querySelector('.lib-export-toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.className = 'lib-export-toast';
    toast.innerHTML = `<span class="lib-export-toast-icon">${icon}</span><span class="lib-export-toast-text">${esc(msg)}</span>`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
  };

  const hexToRgb = (hex) => {
    const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
    return `${r},${g},${b}`;
  };

  const formatSize = (bytes) => {
    if (!bytes) return '—';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes/1024).toFixed(1) + ' KB';
    if (bytes < 1073741824) return (bytes/1048576).toFixed(1) + ' MB';
    return (bytes/1073741824).toFixed(2) + ' GB';
  };

  const formatDate = (iso) => {
    if (!iso) return '—';
    try {
      const d = new Date(iso);
      const now = new Date();
      const diff = Math.floor((now - d) / 86400000);
      if (diff === 0) return 'Today';
      if (diff === 1) return 'Yesterday';
      if (diff < 7) return diff + 'd ago';
      return d.toLocaleDateString('en-GB', {day:'2-digit',month:'short',year:'numeric'});
    } catch { return '—'; }
  };

  /* ─── MARKDOWN RENDERER ──────────────────────────────────────── */
  const renderMarkdown = (md) => {
    if (!md) return '';
    let html = md
      // Escape HTML first
      .replace(/&(?!amp;|lt;|gt;|quot;)/g, '&amp;')
      .replace(/</g, '&lt;').replace(/>/g, '&gt;')
      // Headers
      .replace(/^#{1}\s+(.+)$/gm, '<h1>$1</h1>')
      .replace(/^#{2}\s+(.+)$/gm, '<h2>$1</h2>')
      .replace(/^#{3}\s+(.+)$/gm, '<h3>$1</h3>')
      .replace(/^#{4,6}\s+(.+)$/gm, '<h3>$1</h3>')
      // Bold & Italic
      .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/__(.+?)__/g, '<strong>$1</strong>')
      // Inline code
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      // Blockquote
      .replace(/^>\s+(.+)$/gm, '<blockquote>$1</blockquote>')
      // Horizontal rule
      .replace(/^---+$/gm, '<hr style="border:none;border-top:1px solid rgba(255,255,255,.1);margin:16px 0">');
    // Tables
    html = html.replace(/(\|.+\|\n)+/g, (match) => {
      const rows = match.trim().split('\n');
      let table = '<table>';
      rows.forEach((row, i) => {
        if (/^[\|: -]+$/.test(row.replace(/\|/g,'').trim())) return;
        const cells = row.split('|').filter((c,idx,arr) => idx>0 && idx<arr.length-1);
        const tag = i === 0 ? 'th' : 'td';
        table += '<tr>' + cells.map(c => `<${tag}>${c.trim()}</${tag}>`).join('') + '</tr>';
      });
      return table + '</table>';
    });
    // Lists
    html = html.replace(/^[-*•]\s+(.+)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>\n?)+/g, m => '<ul>' + m + '</ul>');
    html = html.replace(/^\d+\.\s+(.+)$/gm, '<li>$1</li>');
    // Code blocks
    html = html.replace(/```[\w]*\n([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
    // Paragraphs (lines not already wrapped)
    html = html.split('\n').map(line => {
      if (!line.trim()) return '';
      if (/^<(h[1-6]|ul|ol|li|table|blockquote|hr|pre)/.test(line)) return line;
      return '<p>' + line + '</p>';
    }).join('\n');
    return html;
  };

  /* ─── INIT ───────────────────────────────────────────────────── */
  const init = () => {
    load();
    if (!S.files.length) populateDefaults();
    injectCSS();
  };

  init();

  /* ─── PUBLIC API ─────────────────────────────────────────────── */
  return {
    open, close,
    switchTab, setFilter, setView,
    triggerUpload, handleUpload,
    viewFile, closeViewer, viewCourse,
    toggleFavorite, toggleViewerFavorite,
    addTag, removeTag, filterByTag,
    search, clearSearch,
    generateDocument,
    exportGenerated, exportViewer,
    toggleViewerExportMenu, printViewer,
    toggleEditMode, saveEdits,
    renderTemplates, filterTemplates,
    useTemplate, generateFromTemplate,
    renderAnalytics,
    batchDelete,
    openCourseBuilder, closeCourseBuilder, cbTypeChange,
    _cbToggleFile, saveCourse,
  };

})();

const LIB = LibraryModal;
