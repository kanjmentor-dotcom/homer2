/**
 * ScholarFlow AI - Clean & Professional SaaS Dashboard Controller
 * Functional Capabilities:
 * - 6 Main Views: Dashboard, Assignments, Study Planner, Study Hall, Daily Standup, Swarm Monitor
 * - Clean Sidebar Navigation (Desktop + Mobile)
 * - 4 AP Presets (APUSH, Bio, Calc, Lit)
 * - Extracurricular Planner & 10:30 PM Bedtime Hard Stop Enforcement
 * - 3D Active Recall Flashcards & Diagnostic Quizzes with Explanations
 * - Socratic Unstuck Assistant (Academic Integrity Guardrail)
 * - 25m Focus / 5m Break Pomodoro Studio & Web Audio Pink Noise
 * - Single-Award XP Rule (+30 XP subtask, +100 XP assignment)
 */

document.addEventListener('DOMContentLoaded', () => {
  // =========================================================================
  // STATE MANAGEMENT
  // =========================================================================
  let currentView = 'dashboard';
  let currentFlashcardIndex = 0;
  let currentFlashcardSetId = null;
  let flashcardSessionDone = false;
  let currentQuizIndex = 0;
  let currentSelectedAssignmentId = 'asg-apush-101'; // Default first AP preset

  // Pomodoro State (Focus = 25m, Break = 5m)
  let pomodoroMode = 'focus';
  let pomodoroTimeLeft = 25 * 60;
  let pomodoroInterval = null;
  let isPomodoroRunning = false;

  // DOM Elements Cache
  const sidebarStreak = document.getElementById('sidebar-streak');
  const sidebarLevel = document.getElementById('sidebar-level');
  const sidebarXpText = document.getElementById('sidebar-xp-text');
  const sidebarXpBar = document.getElementById('sidebar-xp-bar');
  const sidebarBedtime = document.getElementById('sidebar-bedtime');
  const sidebarAsgCount = document.getElementById('sidebar-asg-count');
  const sidebarFcCount = document.getElementById('sidebar-fc-count');
  const mobileStreakDisplay = document.getElementById('mobile-streak-display');
  const topBedtimeStatus = document.getElementById('top-bedtime-status');
  const topEngineBadge = document.getElementById('top-engine-badge');
  const pageBreadcrumb = document.getElementById('page-breadcrumb');
  const currentDateDisplay = document.getElementById('current-date-display');
  const dashDateStr = document.getElementById('dash-date-str');
  const monitorEngineLabel = document.getElementById('monitor-engine-label');

  // Swarm Pipeline Nodes
  const nodes = {
    architect: document.getElementById('node-architect'),
    strategist: document.getElementById('node-strategist'),
    concept_coach: document.getElementById('node-coach'),
    standup_coach: document.getElementById('node-standup')
  };

  const telemetryFeed = document.getElementById('telemetry-stream-feed');
  const btnClearTelemetry = document.getElementById('btn-clear-telemetry');

  // Mobile sidebar toggle
  const mainSidebar = document.getElementById('main-sidebar');
  const btnToggleMobileSidebar = document.getElementById('btn-toggle-mobile-sidebar');

  if (btnToggleMobileSidebar && mainSidebar) {
    btnToggleMobileSidebar.addEventListener('click', () => {
      mainSidebar.classList.toggle('hidden');
      mainSidebar.classList.toggle('fixed');
      mainSidebar.classList.toggle('inset-0');
      mainSidebar.classList.toggle('z-50');
    });
  }

  // =========================================================================
  // VIEW SWITCHER & NAVIGATION (SIMPLIFIED STUDENT NAVIGATION + SWARM MONITOR)
  // =========================================================================
  const viewTitles = {
    dashboard: 'Home',
    flashcards: '3D Flashcard Generator & Study Studio',
    assignments: 'Homework Breakdown',
    planner: 'Schedule',
    quizzes: 'Practice Quizzes & Socratic Tutor',
    pomodoro: 'Pomodoro Focus Timer & Pink Noise',
    progress: 'My Progress & Tonight\'s Tasks',
    swarm: 'Swarm Monitor & Telemetry'
  };

  function switchView(rawViewName) {
    // Support legacy aliases gracefully
    const viewName = rawViewName === 'studyhall' ? 'quizzes' : rawViewName === 'standup' ? 'progress' : rawViewName;
    currentView = viewName;

    // Update Sidebar Navigation Buttons
    document.querySelectorAll('.sidebar-nav-btn').forEach(btn => {
      if (btn.getAttribute('data-view') === viewName) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    // Hide mobile sidebar if open
    if (mainSidebar && mainSidebar.classList.contains('fixed')) {
      mainSidebar.classList.add('hidden');
      mainSidebar.classList.remove('fixed', 'inset-0', 'z-50');
    }

    // Show selected view section, hide others
    document.querySelectorAll('.app-view').forEach(viewEl => {
      if (viewEl.id === `view-${viewName}`) {
        viewEl.classList.remove('hidden');
      } else {
        viewEl.classList.add('hidden');
      }
    });

    if (pageBreadcrumb) {
      pageBreadcrumb.textContent = viewTitles[viewName] || 'Home';
    }

    // Render view-specific data
    if (viewName === 'dashboard') renderDashboard();
    else if (viewName === 'flashcards') renderFlashcardsView();
    else if (viewName === 'assignments') renderAssignmentsView();
    else if (viewName === 'planner') renderPlannerView();
    else if (viewName === 'quizzes') renderQuizzesView();
    else if (viewName === 'pomodoro') updatePomodoroDisplay();
    else if (viewName === 'progress') renderProgressView();
    else if (viewName === 'swarm') renderSwarmView();

    lucide.createIcons();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Expose switchView globally for clickable dashboard cards
  window.switchView = switchView;

  // Bind sidebar nav click events
  document.querySelectorAll('.sidebar-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-view');
      if (target) switchView(target);
    });
  });

  // Bind shortcut buttons (.btn-goto-view)
  document.querySelectorAll('.btn-goto-view').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-view');
      if (target) switchView(target);
    });
  });

  // =========================================================================
  // GAMIFICATION & HEADER SYNC
  // =========================================================================
  function getProfileInitials(name) {
    const parts = String(name || 'MA').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'MA';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function syncGamification() {
    const profile = window.scholarStorage.getProfile();
    const assignments = window.scholarStorage.getAssignments();

    // Sync student profile name, initials & grade across sidebar and dashboard
    const displayName = (profile.name || 'Milan Arun').trim();
    const displayGrade = (profile.grade || 'Junior • 6 AP/Honors').trim();
    const firstName = displayName.split(/\s+/)[0] || displayName;
    const sidebarProfileName = document.getElementById('sidebar-profile-name');
    const sidebarProfileGrade = document.getElementById('sidebar-profile-grade');
    const sidebarProfileInitials = document.getElementById('sidebar-profile-initials');
    const dashProfileName = document.getElementById('dash-profile-name');
    if (sidebarProfileName) sidebarProfileName.textContent = displayName;
    if (sidebarProfileGrade) sidebarProfileGrade.textContent = displayGrade;
    if (sidebarProfileInitials) sidebarProfileInitials.textContent = getProfileInitials(displayName);
    if (dashProfileName) dashProfileName.textContent = firstName;

    const streakText = `${profile.streakDays}-Day Streak`;
    if (sidebarStreak) sidebarStreak.textContent = streakText;
    if (mobileStreakDisplay) mobileStreakDisplay.textContent = `${profile.streakDays}d`;

    if (sidebarLevel) sidebarLevel.textContent = `Level ${profile.level} Scholar`;
    if (sidebarXpText) sidebarXpText.textContent = `${profile.currentXP}/${profile.targetXP} XP`;
    const pct = Math.min(100, Math.round((profile.currentXP / profile.targetXP) * 100));
    if (sidebarXpBar) sidebarXpBar.style.width = `${pct}%`;

    const formattedBedtime = format12Hour(profile.targetBedtime);
    if (sidebarBedtime) sidebarBedtime.textContent = formattedBedtime;
    if (topBedtimeStatus) topBedtimeStatus.textContent = `Bedtime: ${formattedBedtime} Hard Stop`;

    const isLiveGemini = !!profile.geminiApiKey;
    if (topEngineBadge) {
      topEngineBadge.textContent = isLiveGemini ? 'Engine: Gemini' : 'Fallback: Local';
      topEngineBadge.className = isLiveGemini
        ? 'text-[11px] font-mono font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200'
        : 'text-[11px] font-mono text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200';
    }
    if (monitorEngineLabel) {
      monitorEngineLabel.textContent = isLiveGemini
        ? 'Engine: Google Gemini Live API (JSON Schema + Validation)'
        : 'Fallback: Local Heuristic Knowledge Base (Configure Gemini API Key for Live LLM)';
    }

    const activeCount = assignments.filter(a => a.status !== 'completed').length;
    if (sidebarAsgCount) sidebarAsgCount.textContent = activeCount;
    if (sidebarFcCount && window.scholarStorage.getFlashcardSets) {
      sidebarFcCount.textContent = window.scholarStorage.getFlashcardSets().length;
    }

    // Date display
    const now = new Date();
    const dateFormatted = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    if (currentDateDisplay) currentDateDisplay.textContent = dateFormatted;
    if (dashDateStr) dashDateStr.textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  }

  function format12Hour(timeStr) {
    if (!timeStr) return '10:30 PM';
    const [h, m] = timeStr.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const adjustedH = h % 12 || 12;
    return `${adjustedH}:${String(m).padStart(2, '0')} ${period}`;
  }

  // =========================================================================
  // TELEMETRY STREAM & TOPOLOGY CONTROLLER (FEATURE 5 - HONEST TELEMETRY)
  // =========================================================================
  window.scholarTelemetry.subscribe((event) => {
    // 1. Update Topology Node
    const node = nodes[event.agentId];
    if (node) {
      node.classList.remove('status-thinking', 'status-completed', 'status-error');
      const badge = node.querySelector('.node-badge');

      if (event.status === 'thinking') {
        node.classList.add('status-thinking');
        badge.textContent = 'THINKING';
        badge.className = 'node-badge text-[9px] font-mono px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 animate-pulse';
      } else if (event.status === 'completed') {
        node.classList.add('status-completed');
        badge.textContent = 'DONE';
        badge.className = 'node-badge text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200';
      } else if (event.status === 'error') {
        node.classList.add('status-error');
        badge.textContent = 'ERROR';
        badge.className = 'node-badge text-[9px] font-mono px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200';
      } else {
        badge.textContent = 'IDLE';
        badge.className = 'node-badge text-[9px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200';
      }
    }

    // 2. Append Honest Telemetry Log Entry
    const entry = document.createElement('div');
    entry.className = 'flex flex-wrap items-start gap-1 py-1 border-b border-slate-800/80 font-mono text-[11px] leading-tight';

    const timeSpan = `<span class="text-slate-500 shrink-0">[${event.timestamp || new Date().toLocaleTimeString()}]</span>`;
    let agentBadge = '';
    if (event.agentId === 'architect') agentBadge = `<span class="text-cyan-400 font-semibold">[TaskArchitect]</span>`;
    else if (event.agentId === 'strategist') agentBadge = `<span class="text-amber-400 font-semibold">[TemporalStrat]</span>`;
    else if (event.agentId === 'concept_coach') agentBadge = `<span class="text-emerald-400 font-semibold">[ConceptCoach]</span>`;
    else if (event.agentId === 'standup_coach') agentBadge = `<span class="text-purple-400 font-semibold">[StandupCoach]</span>`;

    const engineTag = `<span class="text-slate-500 text-[10px]">[${event.engineType || 'Local Heuristic'}]</span>`;

    const statusBadge = event.status === 'thinking' ? '<span class="text-indigo-400">⚙ THINK</span>' :
                        event.status === 'completed' ? `<span class="text-emerald-400">✓ DONE (${event.latencyMs}ms)</span>` :
                        event.status === 'error' ? '<span class="text-rose-400">✖ ERROR</span>' :
                        '<span class="text-slate-400">• IDLE</span>';

    entry.innerHTML = `${timeSpan} ${agentBadge} ${engineTag} ${statusBadge} <span class="text-slate-200">${escapeHtml(event.thoughtSnippet)}</span>`;
    
    if (event.payloadSummary) {
      const summaryDiv = document.createElement('div');
      summaryDiv.className = 'w-full pl-6 text-[10px] text-slate-400 italic';
      summaryDiv.textContent = `↳ ${event.payloadSummary}`;
      entry.appendChild(summaryDiv);
    }

    if (telemetryFeed) {
      telemetryFeed.appendChild(entry);
      telemetryFeed.scrollTop = telemetryFeed.scrollHeight;
    }
  });

  if (btnClearTelemetry) {
    btnClearTelemetry.addEventListener('click', () => {
      window.scholarStorage.clearTelemetry();
      if (telemetryFeed) {
        telemetryFeed.innerHTML = '<div class="text-slate-500 italic">[Logs Cleared] Swarm ready for incoming tasks.</div>';
      }
    });
  }

  // Load existing telemetry logs on startup
  const initialLogs = window.scholarStorage.getTelemetry();
  if (initialLogs.length > 0 && telemetryFeed) {
    telemetryFeed.innerHTML = '';
    initialLogs.slice(0, 20).reverse().forEach(log => {
      const entry = document.createElement('div');
      entry.className = 'flex flex-wrap items-start gap-1 py-1 border-b border-slate-800/80 font-mono text-[11px] leading-tight';
      entry.innerHTML = `<span class="text-slate-500 shrink-0">[${log.timestamp}]</span> <span class="text-cyan-400 font-semibold">[${log.agentId}]</span> <span class="text-slate-200">${escapeHtml(log.thoughtSnippet)}</span>`;
      telemetryFeed.appendChild(entry);
    });
    telemetryFeed.scrollTop = telemetryFeed.scrollHeight;
  }

  // =========================================================================
  // VIEW 1: DASHBOARD RENDER
  // =========================================================================
  function renderDashboard() {
    const profile = window.scholarStorage.getProfile();
    const assignments = window.scholarStorage.getAssignments();
    const standup = window.scholarSwarm.runStandupCoach();

    const dashStreak = document.getElementById('dash-streak');
    const dashTonightMin = document.getElementById('dash-tonight-min');
    const dashTonightWrap = document.getElementById('dash-tonight-wrap');
    const dashActiveAsg = document.getElementById('dash-active-asg');
    const dashBedtime = document.getElementById('dash-bedtime');

    if (dashStreak) dashStreak.textContent = `${profile.streakDays} Days Active`;
    if (dashTonightMin) dashTonightMin.textContent = `${standup.totalTonightMinutes} Mins`;
    if (dashTonightWrap) dashTonightWrap.textContent = `Est. Wrap: ${standup.wrapUpTime}`;
    if (dashActiveAsg) dashActiveAsg.textContent = `${assignments.length} Courses`;
    if (dashBedtime) dashBedtime.textContent = format12Hour(profile.targetBedtime);

    // Priorities list
    const priorityListEl = document.getElementById('dashboard-priority-list');
    if (priorityListEl) {
      priorityListEl.innerHTML = '';
      if (standup.tonightTasks.length === 0) {
        priorityListEl.innerHTML = `
          <div class="text-center py-6 text-slate-500 text-xs">
            <i data-lucide="check-circle" class="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-70"></i>
            All scheduled micro-tasks for tonight are completed! Sleep well and recharge.
          </div>`;
      } else {
        standup.tonightTasks.forEach(task => {
          const item = document.createElement('div');
          item.className = 'saas-card p-3 flex items-center justify-between hover:border-slate-300 transition';
          item.innerHTML = `
            <div class="flex items-center space-x-3 flex-1 min-w-0 pr-2">
              <button class="btn-check-task w-5 h-5 rounded-md border border-slate-300 hover:border-indigo-600 flex items-center justify-center transition shrink-0 ${task.completed ? 'bg-indigo-600 border-indigo-600 text-white' : 'text-transparent'}"
                data-asg="${task.assignmentId}" data-task="${task.id}">
                <i data-lucide="check" class="w-3.5 h-3.5"></i>
              </button>
              <div class="min-w-0">
                <div class="flex items-center space-x-1.5 mb-0.5">
                  <span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded badge-${task.subject}">${task.subject}</span>
                  <span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded load-${task.cognitiveLoad}">${task.cognitiveLoad}</span>
                  <span class="text-[10px] text-slate-400 font-mono">${task.durationMinutes}m • ${task.scheduledSlot || 'Tonight'}</span>
                </div>
                <h4 class="text-xs font-bold text-[#172033] truncate">${escapeHtml(task.title)}</h4>
              </div>
            </div>
            <button class="btn-start-focus-task p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition shrink-0" title="Start Focus Sprint on this task">
              <i data-lucide="timer" class="w-4 h-4"></i>
            </button>
          `;
          priorityListEl.appendChild(item);
        });
      }
      bindTaskCheckButtons(priorityListEl);
      bindStartFocusButtons(priorityListEl);
    }

    // Assignments summary list
    const summaryListEl = document.getElementById('dashboard-assignments-summary');
    if (summaryListEl) {
      summaryListEl.innerHTML = '';
      assignments.slice(0, 4).forEach(asg => {
        const completedTasks = (asg.subtasks || []).filter(t => t.completed).length;
        const totalTasks = (asg.subtasks || []).length;
        const pct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

        const card = document.createElement('div');
        card.className = 'p-3 rounded-xl bg-white border border-slate-200 hover:border-slate-300 transition cursor-pointer shadow-xs';
        card.innerHTML = `
          <div class="flex items-center justify-between text-xs mb-1.5">
            <div class="flex items-center space-x-1.5 truncate">
              <span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded badge-${asg.subject}">${asg.subject}</span>
              <span class="font-semibold text-[#172033] truncate">${escapeHtml(asg.title)}</span>
            </div>
            <span class="text-[10px] font-mono text-slate-500 shrink-0 ml-2">${completedTasks}/${totalTasks}</span>
          </div>
          <div class="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
            <div class="bg-indigo-600 h-1.5 rounded-full" style="width: ${pct}%"></div>
          </div>
        `;
        card.addEventListener('click', () => {
          currentSelectedAssignmentId = asg.id;
          switchView('assignments');
        });
        summaryListEl.appendChild(card);
      });
    }

    lucide.createIcons();
  }

  // =========================================================================
  // VIEW 2: ASSIGNMENTS (TASK ARCHITECT)
  // =========================================================================
  const PRESET_DATA = {
    apush: {
      title: 'Progressive Era 7-Document DBQ on Labor Reform',
      subject: 'apush',
      dueInDays: 3,
      prompt: 'Analyze the responses of federal and state governments to the socio-economic challenges brought about by rapid industrialization between 1890 and 1920 using all 7 provided primary source documents.'
    },
    bio: {
      title: 'Gel Electrophoresis Restriction Digest Formal Lab Report',
      subject: 'bio',
      dueInDays: 4,
      prompt: 'Construct a formal scientific lab report analyzing the cleavage patterns of lambda phage DNA by EcoRI, HindIII, and BamHI restriction enzymes, including semi-log standard calibration curve and fragment size determinations.'
    },
    math: {
      title: 'AP Calculus Optimization & Related Rates Problem Set',
      subject: 'math',
      dueInDays: 2,
      prompt: 'Complete problem set on optimizing cylindrical container surface areas and rates of fluid elevation change in conical reservoirs using implicit differentiation and First Derivative Test justifications.'
    },
    lit: {
      title: 'Hamlet Act III Soliloquy & Fatal Flaw Comparative Analysis',
      subject: 'lit',
      dueInDays: 5,
      prompt: 'Write an analytical essay examining Shakespeare\'s use of syntax, meter, and existential questioning in Hamlet\'s "To be or not to be" soliloquy, comparing his paralysis to Claudius\'s prayer scene in Act III.'
    }
  };

  // Assignment Input Mode & Attachment State
  let assignmentInputMode = 'file'; // 'file' | 'prompt'
  let pendingAttachment = null; // { name, type, isImage, previewUrl, base64, textContent }
  let currentWalkthroughStepIndex = 0;

  const btnAsgModeFile = document.getElementById('btn-asg-mode-file');
  const btnAsgModePrompt = document.getElementById('btn-asg-mode-prompt');
  const asgModeFilePanel = document.getElementById('asg-mode-file-panel');
  const asgModePromptPanel = document.getElementById('asg-mode-prompt-panel');
  const asgDropzone = document.getElementById('asg-dropzone');
  const asgFileInput = document.getElementById('asg-file-input');
  const asgFilePreview = document.getElementById('asg-file-preview');
  const asgPreviewImg = document.getElementById('asg-preview-img');
  const asgPreviewFileIcon = document.getElementById('asg-preview-file-icon');
  const asgPreviewName = document.getElementById('asg-preview-name');
  const asgPreviewMeta = document.getElementById('asg-preview-meta');
  const btnRemoveAsgFile = document.getElementById('btn-remove-asg-file');
  const inputFileQuestions = document.getElementById('input-file-questions');

  function setAssignmentInputMode(mode) {
    assignmentInputMode = mode;
    if (mode === 'file') {
      if (btnAsgModeFile) btnAsgModeFile.className = 'px-2.5 py-1 rounded-md font-semibold bg-indigo-600 text-white shadow-xs transition flex items-center space-x-1';
      if (btnAsgModePrompt) btnAsgModePrompt.className = 'px-2.5 py-1 rounded-md font-semibold text-slate-600 hover:text-slate-900 transition flex items-center space-x-1';
      if (asgModeFilePanel) asgModeFilePanel.classList.remove('hidden');
      if (asgModePromptPanel) asgModePromptPanel.classList.add('hidden');
    } else {
      if (btnAsgModePrompt) btnAsgModePrompt.className = 'px-2.5 py-1 rounded-md font-semibold bg-indigo-600 text-white shadow-xs transition flex items-center space-x-1';
      if (btnAsgModeFile) btnAsgModeFile.className = 'px-2.5 py-1 rounded-md font-semibold text-slate-600 hover:text-slate-900 transition flex items-center space-x-1';
      if (asgModePromptPanel) asgModePromptPanel.classList.remove('hidden');
      if (asgModeFilePanel) asgModeFilePanel.classList.add('hidden');
    }
  }

  if (btnAsgModeFile) btnAsgModeFile.addEventListener('click', () => setAssignmentInputMode('file'));
  if (btnAsgModePrompt) btnAsgModePrompt.addEventListener('click', () => setAssignmentInputMode('prompt'));

  // Compress images cleanly so localStorage never overflows while keeping clear readability for Gemini Vision
  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => resolve({ dataUrl: reader.result, mime: file.type || 'image/png' });
        img.onload = () => {
          const maxDim = 960;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
            else { w = Math.round((w * maxDim) / h); h = maxDim; }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          resolve({ dataUrl, mime: 'image/jpeg' });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleAssignmentFile(file) {
    if (!file) return;
    setAssignmentInputMode('file');

    const isImage = file.type && file.type.startsWith('image/');
    const isPdf = file.type === 'application/pdf' || (file.name && file.name.toLowerCase().endsWith('.pdf'));
    const isText = (file.type && file.type.startsWith('text/')) || /\.(txt|md|csv|json)$/i.test(file.name || '');

    if (isImage) {
      const { dataUrl, mime } = await compressImageFile(file);
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
      pendingAttachment = {
        name: file.name || `pasted-screenshot-${Date.now()}.jpg`,
        type: mime,
        isImage: true,
        previewUrl: dataUrl,
        base64,
        textContent: ''
      };
      if (asgPreviewImg) {
        asgPreviewImg.src = dataUrl;
        asgPreviewImg.classList.remove('hidden');
      }
      if (asgPreviewFileIcon) asgPreviewFileIcon.classList.add('hidden');
      if (asgPreviewName) asgPreviewName.textContent = pendingAttachment.name;
      if (asgPreviewMeta) asgPreviewMeta.textContent = `Picture attached (${Math.round(file.size / 1024)} KB) • Ready for walkthrough`;
    } else if (isPdf) {
      const dataUrl = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result);
        r.onerror = rej;
        r.readAsDataURL(file);
      });
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
      pendingAttachment = {
        name: file.name || 'assignment.pdf',
        type: 'application/pdf',
        isImage: false,
        previewUrl: null,
        base64,
        textContent: ''
      };
      if (asgPreviewImg) asgPreviewImg.classList.add('hidden');
      if (asgPreviewFileIcon) asgPreviewFileIcon.classList.remove('hidden');
      if (asgPreviewName) asgPreviewName.textContent = pendingAttachment.name;
      if (asgPreviewMeta) asgPreviewMeta.textContent = `PDF attached (${Math.round(file.size / 1024)} KB) • Ready for walkthrough`;
    } else if (isText) {
      const textContent = await file.text();
      pendingAttachment = {
        name: file.name || 'assignment-notes.txt',
        type: file.type || 'text/plain',
        isImage: false,
        previewUrl: null,
        base64: null,
        textContent
      };
      if (asgPreviewImg) asgPreviewImg.classList.add('hidden');
      if (asgPreviewFileIcon) asgPreviewFileIcon.classList.remove('hidden');
      if (asgPreviewName) asgPreviewName.textContent = pendingAttachment.name;
      const wc = textContent.trim() ? textContent.trim().split(/\s+/).length : 0;
      if (asgPreviewMeta) asgPreviewMeta.textContent = `Text file read (${wc} words) • Ready for walkthrough`;
    } else {
      if (ingestAlert) {
        ingestAlert.className = 'p-3 rounded-lg border bg-amber-50 border-amber-200 text-amber-800 text-xs block';
        ingestAlert.textContent = 'Please paste or upload a Picture (PNG/JPG/WEBP), PDF, or Text file (TXT/MD/CSV).';
      }
      return;
    }

    if (asgFilePreview) asgFilePreview.classList.remove('hidden');
    const titleEl = document.getElementById('input-title');
    if (titleEl && !titleEl.value.trim()) {
      titleEl.value = pendingAttachment.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
    }
    lucide.createIcons();
  }

  function clearPendingAttachment() {
    pendingAttachment = null;
    if (asgFileInput) asgFileInput.value = '';
    if (asgFilePreview) asgFilePreview.classList.add('hidden');
    if (asgPreviewImg) {
      asgPreviewImg.src = '';
      asgPreviewImg.classList.add('hidden');
    }
  }

  if (btnRemoveAsgFile) btnRemoveAsgFile.addEventListener('click', clearPendingAttachment);

  if (asgDropzone && asgFileInput) {
    asgDropzone.addEventListener('click', () => asgFileInput.click());
    asgFileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) handleAssignmentFile(e.target.files[0]);
    });
    asgDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      asgDropzone.classList.add('border-indigo-500', 'bg-indigo-100/50');
    });
    asgDropzone.addEventListener('dragleave', () => {
      asgDropzone.classList.remove('border-indigo-500', 'bg-indigo-100/50');
    });
    asgDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      asgDropzone.classList.remove('border-indigo-500', 'bg-indigo-100/50');
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleAssignmentFile(e.dataTransfer.files[0]);
      }
    });
  }

  // Global clipboard paste support (Ctrl+V a screenshot or file directly when on the Assignments tab!)
  document.addEventListener('paste', (e) => {
    if (currentView !== 'assignments') return;
    const items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].kind === 'file') {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          handleAssignmentFile(file);
          return;
        }
      }
    }
  });

  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-preset');
      const p = PRESET_DATA[key];
      if (p) {
        setAssignmentInputMode('prompt');
        document.getElementById('input-title').value = p.title;
        document.getElementById('select-subject').value = p.subject;
        document.getElementById('input-prompt').value = p.prompt;

        const targetDate = new Date(Date.now() + p.dueInDays * 86400000);
        document.getElementById('input-duedate').value = targetDate.toISOString().split('T')[0];

        updateWordCount();
      }
    });
  });

  const promptInput = document.getElementById('input-prompt');
  const wordCountDisplay = document.getElementById('prompt-word-count');
  const ingestAlert = document.getElementById('ingest-status-alert');

  function updateWordCount() {
    if (!promptInput) return;
    const text = promptInput.value.trim();
    const count = text ? text.split(/\s+/).length : 0;
    if (wordCountDisplay) {
      wordCountDisplay.textContent = count > 0 ? `${count} words ✓` : '0 words';
      wordCountDisplay.className = count >= 5 ? 'text-[10px] text-emerald-700 font-semibold' : 'text-[10px] text-slate-400';
    }
  }

  if (promptInput) {
    promptInput.addEventListener('input', updateWordCount);
  }

  const defaultDue = new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0];
  const inputDueDate = document.getElementById('input-duedate');
  if (inputDueDate) inputDueDate.value = defaultDue;

  const formIngest = document.getElementById('form-ingest');
  const btnSubmitSwarm = document.getElementById('btn-submit-swarm');

  if (formIngest) {
    formIngest.addEventListener('submit', async (e) => {
      e.preventDefault();

      const title = document.getElementById('input-title').value.trim();
      const subject = document.getElementById('select-subject').value;
      const dueDate = document.getElementById('input-duedate').value;
      const fileQuestions = inputFileQuestions ? inputFileQuestions.value.trim() : '';
      const rawPrompt = assignmentInputMode === 'file' ? fileQuestions : (promptInput ? promptInput.value.trim() : '');

      if (assignmentInputMode === 'file' && !pendingAttachment && !rawPrompt) {
        ingestAlert.className = 'p-3 rounded-lg border bg-rose-50 border-rose-200 text-rose-800 text-xs block';
        ingestAlert.innerHTML = '⚠️ Please paste/upload a file or picture, or switch to the <strong>Prompt / Questions</strong> tab to type your assignment.';
        return;
      }

      if (assignmentInputMode === 'prompt' && (!rawPrompt || rawPrompt.split(/\s+/).filter(Boolean).length < 3)) {
        ingestAlert.className = 'p-3 rounded-lg border bg-rose-50 border-rose-200 text-rose-800 text-xs block';
        ingestAlert.innerHTML = '⚠️ Please enter your assignment prompt, questions, or guidelines (at least a few words).';
        return;
      }

      btnSubmitSwarm.disabled = true;
      btnSubmitSwarm.innerHTML = `<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i><span>Building Step-by-Step Walkthrough & Answers...</span>`;
      ingestAlert.className = 'p-3 rounded-lg border bg-indigo-50 border-indigo-100 text-indigo-900 text-xs block';
      ingestAlert.innerHTML = '⚙️ <strong>4-Agent Swarm Active:</strong> Reading your input, answering questions, building step-by-step walkthrough, and scheduling before bedtime...';
      lucide.createIcons();

      // Lazy client-side OCR for pasted/uploaded pictures when no Gemini API key is configured
      const profile = window.scholarStorage.getProfile();
      if (assignmentInputMode === 'file' && pendingAttachment && pendingAttachment.isImage && !profile.geminiApiKey && !pendingAttachment.textContent) {
        try {
          ingestAlert.innerHTML = '🔍 <strong>Reading text from your picture...</strong> Running browser OCR so we can answer the questions on it directly.';
          if (!window.Tesseract) {
            await new Promise((resolve, reject) => {
              const s = document.createElement('script');
              s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
              s.onload = resolve;
              s.onerror = reject;
              document.head.appendChild(s);
            });
          }
          if (window.Tesseract && window.Tesseract.recognize) {
            const ocrPromise = window.Tesseract.recognize(pendingAttachment.previewUrl, 'eng');
            const timeoutPromise = new Promise((_, rej) => setTimeout(() => rej(new Error('OCR timeout')), 15000));
            const ocrRes = await Promise.race([ocrPromise, timeoutPromise]);
            const extracted = ocrRes && ocrRes.data && ocrRes.data.text ? ocrRes.data.text.trim() : '';
            if (extracted.length >= 4) {
              pendingAttachment.textContent = extracted;
            }
          }
        } catch (ocrErr) {
          console.warn('Browser OCR skipped or timed out:', ocrErr);
        }
      }

      try {
        const result = await window.scholarSwarm.processAssignment({
          title: title || (pendingAttachment ? pendingAttachment.name.replace(/\.[^.]+$/, '') : 'New Assignment'),
          subject,
          dueDate,
          rawPrompt,
          attachment: assignmentInputMode === 'file' ? pendingAttachment : null,
          inputMode: assignmentInputMode
        });

        formIngest.reset();
        clearPendingAttachment();
        document.getElementById('input-duedate').value = defaultDue;
        updateWordCount();

        const usedGemini = (result.assignment.engineType || '').includes('Gemini');
        const geminiErr = result.assignment.geminiError;
        const wasImageOffline = assignmentInputMode === 'file' && result.assignment.attachment && result.assignment.attachment.isImage && !usedGemini;

        if (geminiErr) {
          ingestAlert.className = 'p-3.5 rounded-lg border bg-rose-50 border-rose-300 text-rose-900 text-xs block space-y-1.5';
          ingestAlert.innerHTML = `
            <div><strong>⚠️ Gemini API Error (fell back to Offline Engine):</strong> ${escapeHtml(geminiErr)}</div>
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <span>Check your API key in Settings (sparkle icon) and try again.</span>
              <button type="button" id="btn-inline-open-settings" class="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] transition shrink-0">
                Open API Settings
              </button>
            </div>`;
          const inlineBtn = document.getElementById('btn-inline-open-settings');
          if (inlineBtn && btnOpenSettings) {
            inlineBtn.addEventListener('click', () => btnOpenSettings.click());
          }
        } else if (wasImageOffline) {
          ingestAlert.className = 'p-3.5 rounded-lg border bg-amber-50 border-amber-300 text-amber-900 text-xs block space-y-2';
          ingestAlert.innerHTML = `
            <div><strong>📷 Picture Loaded (Offline Mode):</strong> Offline browser OCR can only read plain text—it cannot <em>see</em> visual diagrams, geometry arrows, tick marks, or handwriting.</div>
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <span>Connect a free <strong>Google Gemini API Key</strong> to enable real Vision AI that sees your worksheet and solves every angle/problem!</span>
              <button type="button" id="btn-inline-open-settings" class="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] transition shrink-0">
                Add Free Gemini Key
              </button>
            </div>`;
          const inlineBtn = document.getElementById('btn-inline-open-settings');
          if (inlineBtn && btnOpenSettings) {
            inlineBtn.addEventListener('click', () => btnOpenSettings.click());
          }
        } else {
          ingestAlert.className = 'p-3 rounded-lg border bg-emerald-50 border-emerald-200 text-emerald-800 text-xs block';
          ingestAlert.innerHTML = `✓ <strong>Walkthrough & Answers Ready (${usedGemini ? 'Live Gemini Vision AI' : 'Offline Study Engine'}):</strong> "${escapeHtml(result.assignment.title)}" broken into ${result.assignment.subtasks.length} steps (${result.assignment.totalEstimatedMinutes}m total). See your walkthrough & answers on the right!`;
        }

        currentSelectedAssignmentId = result.assignment.id;
        currentWalkthroughStepIndex = 0;
        const wtLog = document.getElementById('walkthrough-chat-log');
        if (wtLog) { wtLog.innerHTML = ''; wtLog.classList.add('hidden'); }
        syncGamification();
        renderAssignmentsView();

        // Scroll Guided Walkthrough card into clear view
        const wtCard = document.getElementById('walkthrough-step-card');
        if (wtCard) wtCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

      } catch (err) {
        ingestAlert.className = 'p-3 rounded-lg border bg-rose-50 border-rose-200 text-rose-800 text-xs block';
        ingestAlert.innerHTML = `⚠️ <strong>Error during swarm execution:</strong> ${escapeHtml(err.message)}`;
      } finally {
        btnSubmitSwarm.disabled = false;
        btnSubmitSwarm.innerHTML = `<i data-lucide="sparkles" class="w-4 h-4"></i><span>Break Down & Walk Me Through It</span>`;
        lucide.createIcons();
      }
    });
  }

  // Guided Walkthrough Panel Renderer & Interactive Controls
  function renderWalkthroughPanel() {
    const assignments = window.scholarStorage.getAssignments();
    const activeAsg = assignments.find(a => a.id === currentSelectedAssignmentId) || assignments[0];

    const titleEl = document.getElementById('walkthrough-asg-title');
    const engineBadge = document.getElementById('walkthrough-engine-badge');
    const summaryEl = document.getElementById('walkthrough-summary');
    const counterEl = document.getElementById('walkthrough-step-counter');
    const attachBox = document.getElementById('walkthrough-attachment-box');
    const attachName = document.getElementById('walkthrough-attachment-name');
    const attachImg = document.getElementById('walkthrough-attachment-img');
    const attachText = document.getElementById('walkthrough-attachment-text');

    const stepMeta = document.getElementById('walkthrough-step-meta');
    const stepStatus = document.getElementById('walkthrough-step-status');
    const stepTitle = document.getElementById('walkthrough-step-title');
    const stepDesc = document.getElementById('walkthrough-step-desc');
    const btnPrev = document.getElementById('btn-wt-prev');
    const btnNext = document.getElementById('btn-wt-next');
    const btnComplete = document.getElementById('btn-wt-complete');

    const qaSection = document.getElementById('walkthrough-qa-section');
    const qaList = document.getElementById('walkthrough-qa-list');

    if (!activeAsg) {
      if (titleEl) titleEl.textContent = 'No assignment selected yet';
      if (stepTitle) stepTitle.textContent = 'Upload a picture/file or type a prompt to start!';
      return;
    }

    currentSelectedAssignmentId = activeAsg.id;
    const steps = activeAsg.subtasks || [];
    if (currentWalkthroughStepIndex >= steps.length) currentWalkthroughStepIndex = Math.max(0, steps.length - 1);
    if (currentWalkthroughStepIndex < 0) currentWalkthroughStepIndex = 0;

    if (titleEl) titleEl.textContent = activeAsg.title;
    if (engineBadge) {
      const isGemini = (activeAsg.engineType || '').includes('Gemini');
      engineBadge.textContent = isGemini ? 'Gemini AI' : 'Offline Engine';
      engineBadge.className = isGemini
        ? 'text-[9px] font-mono px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 shrink-0'
        : 'text-[9px] font-mono px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100 shrink-0';
    }
    if (summaryEl) {
      summaryEl.textContent = activeAsg.walkthroughSummary || `Walk through "${activeAsg.title}" one focused step at a time (${activeAsg.totalEstimatedMinutes || 60} mins total).`;
    }

    // Attachment viewer inside walkthrough
    if (attachBox) {
      if (activeAsg.attachment && (activeAsg.attachment.previewUrl || activeAsg.attachment.textSnippet)) {
        attachBox.classList.remove('hidden');
        if (attachName) attachName.textContent = activeAsg.attachment.name || 'Attached File';
        if (activeAsg.attachment.isImage && activeAsg.attachment.previewUrl) {
          if (attachImg) { attachImg.src = activeAsg.attachment.previewUrl; attachImg.classList.remove('hidden'); }
          if (attachText) attachText.classList.add('hidden');
        } else if (activeAsg.attachment.textSnippet) {
          if (attachText) { attachText.textContent = activeAsg.attachment.textSnippet; attachText.classList.remove('hidden'); }
          if (attachImg) attachImg.classList.add('hidden');
        }
      } else {
        attachBox.classList.add('hidden');
      }
    }

    // Active step card
    if (steps.length > 0) {
      const step = steps[currentWalkthroughStepIndex];
      if (counterEl) counterEl.textContent = `Step ${currentWalkthroughStepIndex + 1} of ${steps.length}`;
      if (stepMeta) stepMeta.textContent = `${step.durationMinutes}m • ${step.cognitiveLoad} Energy${step.scheduledSlot ? ' • ' + step.scheduledSlot : ''}`;
      if (stepStatus) {
        stepStatus.textContent = step.completed ? '✓ Completed' : 'Up Next';
        stepStatus.className = step.completed ? 'font-bold text-emerald-700' : 'font-bold text-indigo-600';
      }
      if (stepTitle) stepTitle.textContent = `${currentWalkthroughStepIndex + 1}. ${step.title}`;
      if (stepDesc) stepDesc.textContent = step.description;
      if (btnPrev) btnPrev.disabled = currentWalkthroughStepIndex === 0;
      if (btnNext) btnNext.disabled = currentWalkthroughStepIndex >= steps.length - 1;
      if (btnComplete) {
        btnComplete.textContent = step.completed ? '✓ Completed' : 'Mark Done (+30 XP)';
        btnComplete.className = step.completed
          ? 'px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold transition'
          : 'px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition shadow-xs';
      }
    }

    // Direct Answers & Worked Solutions list (also generates answers for preloaded assignments on the fly)
    if (qaSection && qaList) {
      let qas = activeAsg.qaAnswers || [];
      if (qas.length === 0 && window.scholarSwarm && window.scholarSwarm.solveQuestionDirectly && activeAsg.rawPrompt) {
        qas = [{
          question: activeAsg.title,
          answer: window.scholarSwarm.solveQuestionDirectly(activeAsg.rawPrompt, activeAsg.rawPrompt, activeAsg.subject, activeAsg)
        }];
      }
      if (qas.length > 0) {
        qaSection.classList.remove('hidden');
        qaList.innerHTML = qas.map(qa => `
          <div class="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200 text-[11px] space-y-1.5">
            <div class="font-bold text-[#172033]">Q: ${escapeHtml(qa.question)}</div>
            <div class="text-slate-700 leading-relaxed whitespace-pre-line"><span class="font-bold text-emerald-800">Answer:</span> ${escapeHtml(qa.answer)}</div>
          </div>
        `).join('');
      } else {
        qaSection.classList.add('hidden');
        qaList.innerHTML = '';
      }
    }
  }

  const btnWtPrev = document.getElementById('btn-wt-prev');
  const btnWtNext = document.getElementById('btn-wt-next');
  const btnWtComplete = document.getElementById('btn-wt-complete');
  const formWalkthroughAsk = document.getElementById('form-walkthrough-ask');
  const inputWalkthroughQuestion = document.getElementById('input-walkthrough-question');
  const walkthroughChatLog = document.getElementById('walkthrough-chat-log');

  if (btnWtPrev) {
    btnWtPrev.addEventListener('click', () => {
      if (currentWalkthroughStepIndex > 0) {
        currentWalkthroughStepIndex--;
        renderWalkthroughPanel();
      }
    });
  }

  if (btnWtNext) {
    btnWtNext.addEventListener('click', () => {
      const asg = window.scholarStorage.getAssignments().find(a => a.id === currentSelectedAssignmentId);
      if (asg && currentWalkthroughStepIndex + 1 < (asg.subtasks || []).length) {
        currentWalkthroughStepIndex++;
        renderWalkthroughPanel();
      }
    });
  }

  if (btnWtComplete) {
    btnWtComplete.addEventListener('click', () => {
      const asg = window.scholarStorage.getAssignments().find(a => a.id === currentSelectedAssignmentId);
      if (!asg || !asg.subtasks || !asg.subtasks[currentWalkthroughStepIndex]) return;
      const step = asg.subtasks[currentWalkthroughStepIndex];
      window.scholarStorage.toggleMicroTask(asg.id, step.id);
      window.scholarAudio.playTaskComplete();
      if (!step.completed && currentWalkthroughStepIndex + 1 < asg.subtasks.length) {
        currentWalkthroughStepIndex++;
      }
      syncGamification();
      renderAssignmentsView();
    });
  }

  if (formWalkthroughAsk && inputWalkthroughQuestion) {
    formWalkthroughAsk.addEventListener('submit', async (e) => {
      e.preventDefault();
      const q = inputWalkthroughQuestion.value.trim();
      if (!q) return;
      const asg = window.scholarStorage.getAssignments().find(a => a.id === currentSelectedAssignmentId) || window.scholarStorage.getAssignments()[0];
      if (!asg) return;

      if (walkthroughChatLog) {
        walkthroughChatLog.classList.remove('hidden');
        const userDiv = document.createElement('div');
        userDiv.className = 'p-2 rounded-lg bg-indigo-600 text-white ml-6';
        userDiv.textContent = q;
        walkthroughChatLog.appendChild(userDiv);

        const loadingDiv = document.createElement('div');
        loadingDiv.className = 'p-2 rounded-lg bg-white border border-slate-200 text-slate-400 italic';
        loadingDiv.textContent = 'Answering...';
        walkthroughChatLog.appendChild(loadingDiv);
        walkthroughChatLog.scrollTop = walkthroughChatLog.scrollHeight;

        inputWalkthroughQuestion.value = '';
        const resp = await window.scholarSwarm.answerAssignmentQuestion(asg, q);
        loadingDiv.remove();

        const ansDiv = document.createElement('div');
        ansDiv.className = 'p-2.5 rounded-lg bg-white border border-indigo-200 text-slate-800 space-y-1';
        const formatted = escapeHtml(resp.reply)
          .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
          .replace(/\*(.*?)\*/g, '<em>$1</em>')
          .replace(/\n/g, '<br>');
        ansDiv.innerHTML = `<div class="leading-relaxed">${formatted}</div>`;
        walkthroughChatLog.appendChild(ansDiv);
        walkthroughChatLog.scrollTop = walkthroughChatLog.scrollHeight;
      }
    });
  }

  function renderAssignmentsView() {
    renderWalkthroughPanel();
    const listEl = document.getElementById('assignments-accordion-list');
    const assignmentsCountBadge = document.getElementById('assignments-count-badge');
    const assignments = window.scholarStorage.getAssignments();

    if (assignmentsCountBadge) {
      assignmentsCountBadge.textContent = `${assignments.length} Coursework Items`;
    }

    if (!listEl) return;
    listEl.innerHTML = '';

    if (assignments.length === 0) {
      listEl.innerHTML = `<div class="text-center py-8 text-slate-500 text-xs">No active assignments. Choose a demonstration preset above to test!</div>`;
      return;
    }

    assignments.forEach(asg => {
      const isSelected = asg.id === currentSelectedAssignmentId;
      const completedTasks = (asg.subtasks || []).filter(t => t.completed).length;
      const totalTasks = (asg.subtasks || []).length;
      const pct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

      const card = document.createElement('div');
      card.className = `saas-card p-5 transition ${isSelected ? 'ring-2 ring-indigo-500/20 border-indigo-400' : ''}`;

      let pitfallsHtml = '';
      if (asg.pitfalls && asg.pitfalls.length > 0) {
        pitfallsHtml = `
          <details class="mt-3.5 rounded-lg bg-amber-50/80 border border-amber-200 text-xs">
            <summary class="p-3 cursor-pointer flex items-center justify-between text-amber-900 font-bold text-[11px] select-none">
              <span class="flex items-center space-x-1.5">
                <i data-lucide="alert-triangle" class="w-3.5 h-3.5 text-amber-600"></i>
                <span>Optional: Common Mistakes & Tips to Watch Out For (${asg.pitfalls.length})</span>
              </span>
              <span class="text-[10px] text-amber-700 font-medium">Click to expand</span>
            </summary>
            <div class="px-3.5 pb-3.5 pt-1 border-t border-amber-200/70 space-y-2">
              ${asg.pitfalls.map(p => `
                <div class="text-[11px] text-slate-800">
                  <span class="text-amber-800 font-semibold">• Watch out:</span> ${escapeHtml(p.trap)}
                  <div class="text-slate-600 pl-3">↳ <em>Tip:</em> ${escapeHtml(p.mitigation)}</div>
                </div>
              `).join('')}
            </div>
          </details>
        `;
      }

      let subtasksHtml = '';
      if (asg.subtasks && asg.subtasks.length > 0) {
        subtasksHtml = `
          <div class="mt-3.5 space-y-2">
            <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500">Sequenced Micro-Tasks (15–35 Mins Each)</h4>
            <div class="space-y-1.5">
              ${asg.subtasks.map(t => `
                <div class="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <div class="flex items-center space-x-3 flex-1 min-w-0 pr-2">
                    <button class="btn-check-task w-5 h-5 rounded-md border border-slate-300 hover:border-indigo-600 flex items-center justify-center transition shrink-0 ${t.completed ? 'bg-indigo-600 border-indigo-600 text-white' : 'text-transparent'}"
                      data-asg="${asg.id}" data-task="${t.id}">
                      <i data-lucide="check" class="w-3.5 h-3.5"></i>
                    </button>
                    <div class="min-w-0">
                      <div class="flex items-center space-x-1.5 mb-0.5">
                        <span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded load-${t.cognitiveLoad}">${t.cognitiveLoad}</span>
                        <span class="text-[10px] text-slate-400 font-mono">${t.durationMinutes}m • Slot: ${t.scheduledSlot || t.scheduledDate}</span>
                      </div>
                      <div class="font-semibold text-slate-800 truncate ${t.completed ? 'line-through text-slate-400' : ''}">${escapeHtml(t.title)}</div>
                      <p class="text-[11px] text-slate-500 truncate">${escapeHtml(t.description)}</p>
                    </div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }

      card.innerHTML = `
        <div class="flex items-start justify-between cursor-pointer assignment-header" data-id="${asg.id}">
          <div class="space-y-1 flex-1 pr-3">
            <div class="flex items-center space-x-2">
              <span class="text-[10px] uppercase font-bold px-2 py-0.5 rounded badge-${asg.subject}">${asg.subject}</span>
              <h3 class="text-sm font-bold text-slate-900">${escapeHtml(asg.title)}</h3>
              ${asg.status === 'completed' ? '<span class="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">COMPLETED (+100 XP)</span>' : ''}
            </div>
            <p class="text-xs text-slate-500 line-clamp-1">${escapeHtml(asg.rawPrompt)}</p>
          </div>
          <div class="text-right shrink-0">
            <span class="text-xs font-mono font-bold text-indigo-600">${completedTasks}/${totalTasks} Tasks</span>
            <div class="text-[10px] text-slate-400">Due: ${asg.dueDate}</div>
          </div>
        </div>

        <div class="w-full bg-slate-100 rounded-full h-1.5 my-3 overflow-hidden">
          <div class="bg-indigo-600 h-1.5 rounded-full transition-all" style="width: ${pct}%"></div>
        </div>

        ${subtasksHtml}
        ${pitfallsHtml}

        <div class="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 text-xs">
          <button class="btn-select-for-study text-indigo-600 hover:text-indigo-700 font-semibold text-xs flex items-center space-x-1.5 transition" data-id="${asg.id}">
            <i data-lucide="check-square" class="w-4 h-4"></i>
            <span>Take Practice Quiz on This Assignment &rarr;</span>
          </button>
          <button class="btn-delete-asg text-slate-400 hover:text-rose-600 transition text-xs" data-id="${asg.id}">
            Delete Assignment
          </button>
        </div>
      `;

      card.querySelector('.assignment-header').addEventListener('click', () => {
        currentSelectedAssignmentId = asg.id;
        currentWalkthroughStepIndex = 0;
        const wtLog = document.getElementById('walkthrough-chat-log');
        if (wtLog) { wtLog.innerHTML = ''; wtLog.classList.add('hidden'); }
        renderAssignmentsView();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });

      card.querySelector('.btn-select-for-study').addEventListener('click', () => {
        currentSelectedAssignmentId = asg.id;
        resetQuizSessionState();
        switchView('quizzes');
      });

      card.querySelector('.btn-delete-asg').addEventListener('click', () => {
        if (confirm(`Delete assignment "${asg.title}"?`)) {
          window.scholarStorage.deleteAssignment(asg.id);
          syncGamification();
          renderAssignmentsView();
        }
      });

      listEl.appendChild(card);
    });

    bindTaskCheckButtons(listEl);
    lucide.createIcons();
  }

  // =========================================================================
  // VIEW 3: STUDY PLANNER (TEMPORAL STRATEGIST)
  // =========================================================================
  const modalAddEc = document.getElementById('modal-add-ec');
  const btnAddEc = document.getElementById('btn-add-extracurricular');
  const formAddEc = document.getElementById('form-add-ec');
  const btnEditBedtimePlanner = document.getElementById('btn-edit-bedtime-planner');

  const ecDaysError = document.getElementById('ec-days-error');

  function setSelectedEcDays(dayNums) {
    const set = new Set(dayNums.map(String));
    document.querySelectorAll('#ec-days-selector input[name="ec-days"]').forEach(cb => {
      cb.checked = set.has(cb.value);
    });
    if (ecDaysError) ecDaysError.classList.add('hidden');
  }

  document.querySelectorAll('.btn-ec-day-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      const days = (btn.getAttribute('data-days') || '').split(',').filter(Boolean);
      setSelectedEcDays(days);
    });
  });

  if (btnAddEc && modalAddEc) {
    btnAddEc.addEventListener('click', () => {
      if (ecDaysError) ecDaysError.classList.add('hidden');
      // Default to today's day of the week if nothing is checked yet
      const checkedCount = document.querySelectorAll('#ec-days-selector input[name="ec-days"]:checked').length;
      if (checkedCount === 0) {
        setSelectedEcDays([new Date().getDay()]);
      }
      modalAddEc.classList.remove('hidden');
      modalAddEc.classList.add('flex');
    });
  }

  if (formAddEc) {
    formAddEc.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('ec-name').value.trim();
      const selectedDays = Array.from(document.querySelectorAll('#ec-days-selector input[name="ec-days"]:checked'))
        .map(cb => parseInt(cb.value, 10))
        .filter(n => !isNaN(n));
      const startTime = document.getElementById('ec-start').value;
      const endTime = document.getElementById('ec-end').value;
      const category = document.getElementById('ec-cat').value;

      if (selectedDays.length === 0) {
        if (ecDaysError) ecDaysError.classList.remove('hidden');
        return;
      }
      if (ecDaysError) ecDaysError.classList.add('hidden');

      selectedDays.forEach(dayOfWeek => {
        window.scholarStorage.addConstraint({ name, dayOfWeek, startTime, endTime, category });
      });

      const shortDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const dayListLabel = selectedDays.map(d => shortDays[d]).join(', ');
      if (typeof showToast === 'function') {
        showToast(`Added "${name}" to ${selectedDays.length} day${selectedDays.length === 1 ? '' : 's'} (${dayListLabel}).`, 'success');
      }

      modalAddEc.classList.add('hidden');
      modalAddEc.classList.remove('flex');
      formAddEc.reset();
      setSelectedEcDays([new Date().getDay()]);
      renderPlannerView();
    });
  }

  if (btnEditBedtimePlanner) {
    btnEditBedtimePlanner.addEventListener('click', () => {
      document.getElementById('btn-open-schedule').click();
    });
  }

  function toLocalDateStr(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function parseLocalDateStr(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return null;
    const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    }
    const parsed = new Date(dateStr);
    return isNaN(parsed.getTime()) ? null : new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }

  function timeStrToMinutes(timeStr) {
    if (!timeStr || typeof timeStr !== 'string') return 24 * 60;
    const m = timeStr.match(/(\d{1,2}):(\d{2})/);
    if (!m) return 24 * 60;
    return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
  }

  function formatSlot12Hour(slotStr) {
    if (!slotStr) return '';
    const parts = slotStr.split('-').map(p => p.trim());
    if (parts.length === 2 && /^\d{1,2}:\d{2}$/.test(parts[0]) && /^\d{1,2}:\d{2}$/.test(parts[1])) {
      return `${format12Hour(parts[0])} – ${format12Hour(parts[1])}`;
    }
    return slotStr;
  }

  function compareScheduleTasks(a, b) {
    // 1. Chronological date first
    const da = a.scheduledDate || a.dueDate || '9999-12-31';
    const db = b.scheduledDate || b.dueDate || '9999-12-31';
    if (da !== db) return da.localeCompare(db);
    // 2. Earliest scheduled start time within the day
    const ta = timeStrToMinutes(a.scheduledSlot);
    const tb = timeStrToMinutes(b.scheduledSlot);
    if (ta !== tb) return ta - tb;
    // 3. Earliest assignment due date first (never last-added first)
    const dueA = a.dueDate || '9999-12-31';
    const dueB = b.dueDate || '9999-12-31';
    if (dueA !== dueB) return dueA.localeCompare(dueB);
    // 4. Task sequence order
    return (a.sequenceOrder || 0) - (b.sequenceOrder || 0);
  }

  let lastRenderedScheduleDate = toLocalDateStr(new Date());
  let scheduleExtendedMode = false;
  let todayExtendedOpen = true;

  const btnToggleCalendarExtended = document.getElementById('btn-toggle-calendar-extended');
  const btnToggleTodayExtended = document.getElementById('btn-toggle-today-extended');
  const btnCalScrollLeft = document.getElementById('btn-cal-scroll-left');
  const btnCalScrollRight = document.getElementById('btn-cal-scroll-right');

  if (btnCalScrollLeft) {
    btnCalScrollLeft.addEventListener('click', () => {
      const cal = document.getElementById('calendar-days-container');
      if (cal) cal.scrollBy({ left: -280, behavior: 'smooth' });
    });
  }

  if (btnCalScrollRight) {
    btnCalScrollRight.addEventListener('click', () => {
      const cal = document.getElementById('calendar-days-container');
      if (cal) cal.scrollBy({ left: 280, behavior: 'smooth' });
    });
  }

  if (btnToggleCalendarExtended) {
    btnToggleCalendarExtended.addEventListener('click', () => {
      scheduleExtendedMode = !scheduleExtendedMode;
      renderPlannerView();
    });
  }

  if (btnToggleTodayExtended) {
    btnToggleTodayExtended.addEventListener('click', () => {
      todayExtendedOpen = !todayExtendedOpen;
      renderPlannerView();
    });
  }

  function renderPlannerView() {
    const profile = window.scholarStorage.getProfile();
    const constraints = window.scholarStorage.getConstraints();
    const assignments = window.scholarStorage.getAssignments();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = toLocalDateStr(today);
    const todayDow = today.getDay();

    const plannerBedtimeText = document.getElementById('planner-bedtime-text');
    if (plannerBedtimeText) {
      plannerBedtimeText.textContent = format12Hour(profile.targetBedtime);
    }

    // 1. Recurring Commitments & Routine — STRICTLY ordered by next upcoming date & start time
    const ecGrid = document.getElementById('planner-extracurriculars-grid');
    if (ecGrid) {
      ecGrid.innerHTML = '';
      const sortedConstraints = [...constraints].map(c => {
        const daysAway = (Number(c.dayOfWeek) - todayDow + 7) % 7;
        const nextDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + daysAway);
        return { ...c, daysAway, nextDate, nextDateStr: toLocalDateStr(nextDate) };
      }).sort((a, b) => {
        if (a.daysAway !== b.daysAway) return a.daysAway - b.daysAway;
        return timeStrToMinutes(a.startTime) - timeStrToMinutes(b.startTime);
      });

      if (sortedConstraints.length === 0) {
        ecGrid.innerHTML = `<div class="col-span-full text-xs text-slate-400 italic py-2">No recurring commitments added yet. Click "Add Commitment" above to block off practices, clubs, or family routines.</div>`;
      }

      sortedConstraints.forEach(c => {
        const nextLabel = c.daysAway === 0
          ? `Today • ${c.nextDate.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}`
          : c.daysAway === 1
          ? `Tomorrow • ${c.nextDate.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}`
          : c.nextDate.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

        const card = document.createElement('div');
        card.className = `p-3 rounded-lg bg-white border ${c.daysAway === 0 ? 'border-indigo-300 bg-indigo-50/20' : 'border-slate-200'} flex items-center justify-between shadow-xs`;
        card.innerHTML = `
          <div>
            <div class="flex items-center flex-wrap gap-1.5 mb-0.5">
              <span class="text-[10px] font-mono px-1.5 py-0.5 rounded ${c.daysAway === 0 ? 'bg-indigo-100 text-indigo-800 border-indigo-200 font-bold' : 'bg-slate-100 text-slate-700 border-slate-200'} border">${nextLabel}</span>
              <span class="text-[10px] font-bold text-amber-700">${escapeHtml(c.category || 'Routine')}</span>
            </div>
            <div class="text-xs font-bold text-[#172033]">${escapeHtml(c.name)}</div>
            <div class="text-[10px] text-slate-500 font-mono">${format12Hour(c.startTime)} – ${format12Hour(c.endTime)}</div>
          </div>
          <button class="btn-delete-ec text-slate-400 hover:text-rose-600 p-1.5 rounded-lg transition" data-id="${c.id}" title="Remove Commitment">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        `;

        card.querySelector('.btn-delete-ec').addEventListener('click', () => {
          window.scholarStorage.deleteConstraint(c.id);
          renderPlannerView();
        });

        ecGrid.appendChild(card);
      });
    }

    // Collect every subtask across all assignments with parent metadata
    const allTasks = [];
    assignments.forEach(asg => {
      (asg.subtasks || []).forEach(t => {
        allTasks.push({
          ...t,
          assignmentId: asg.id,
          subject: asg.subject,
          assignmentTitle: asg.title,
          dueDate: asg.dueDate
        });
      });
    });

    // Build chronological sets of dates:
    // - Upcoming/current dates: Today through +6 days + any future scheduled/due dates (strictly earliest -> latest)
    // - Past dates with incomplete tasks: grouped into a clean collapsible Carryover drawer so Today starts cleanly at top
    const upcomingDateSet = new Set();
    const pastDateSet = new Set();
    for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + dayOffset);
      upcomingDateSet.add(toLocalDateStr(d));
    }
    allTasks.forEach(t => {
      if (!t.scheduledDate) return;
      if (t.scheduledDate >= todayStr) {
        upcomingDateSet.add(t.scheduledDate);
      } else if (!t.completed) {
        pastDateSet.add(t.scheduledDate);
      }
    });
    assignments.forEach(asg => {
      if (asg.dueDate && asg.dueDate >= todayStr && asg.status !== 'completed') {
        upcomingDateSet.add(asg.dueDate);
      }
    });

    const sortedUpcomingDates = Array.from(upcomingDateSet).sort((a, b) => a.localeCompare(b));
    const sortedPastDates = Array.from(pastDateSet).sort((a, b) => a.localeCompare(b));

    const buildDayColumn = (dateStr) => {
      const date = parseLocalDateStr(dateStr);
      if (!date) return null;
      const dayOfWeek = date.getDay();
      const isToday = dateStr === todayStr;
      const isPast = dateStr < todayStr;
      const diffDays = Math.round((date - today) / 86400000);
      const weekdayFull = date.toLocaleDateString([], { weekday: 'long' });
      const dateShort = date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });

      const dayEC = constraints
        .filter(c => Number(c.dayOfWeek) === dayOfWeek)
        .sort((a, b) => timeStrToMinutes(a.startTime) - timeStrToMinutes(b.startTime));

      const scheduledTasks = allTasks
        .filter(t => t.scheduledDate === dateStr)
        .sort(compareScheduleTasks);

      const dueOnThisDate = assignments
        .filter(a => a.dueDate === dateStr)
        .sort((a, b) => (a.title || '').localeCompare(b.title || ''));

      const col = document.createElement('div');
      col.className = `schedule-day-col min-w-[245px] w-[260px] shrink-0 flex flex-col rounded-xl border overflow-hidden shadow-xs transition ${
        isToday
          ? 'bg-white border-indigo-400 ring-2 ring-indigo-500/15'
          : isPast
          ? 'bg-white border-amber-300'
          : 'bg-white border-slate-200 hover:border-indigo-200'
      }`;
      col.setAttribute('data-date', dateStr);

      const dayBadge = isToday
        ? '<span class="text-[9px] bg-indigo-600 text-white px-2 py-0.5 rounded-full font-bold uppercase tracking-wide">Today</span>'
        : diffDays === 1
        ? '<span class="text-[9px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">Tomorrow</span>'
        : isPast
        ? '<span class="text-[9px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold">Past Due</span>'
        : '';

      const ecListHtml = dayEC.map(c => `
        <div class="p-2 rounded-lg bg-amber-50/80 border border-amber-200/90 text-[11px] space-y-0.5">
          <div class="flex items-center space-x-1.5 font-semibold text-amber-950">
            <i data-lucide="activity" class="w-3 h-3 text-amber-600 shrink-0"></i>
            <span class="truncate">${escapeHtml(c.name)}</span>
          </div>
          <div class="text-[10px] font-mono text-amber-700 pl-4">${format12Hour(c.startTime)} – ${format12Hour(c.endTime)}</div>
        </div>
      `).join('');

      const dueCardsHtml = dueOnThisDate.map(a => {
        const subs = a.subtasks || [];
        const doneCount = subs.filter(s => s.completed).length;
        const allDone = subs.length > 0 && doneCount === subs.length;
        const subItemsHtml = subs.map(s => `
          <div class="flex items-start space-x-2 p-2 rounded-lg bg-white border border-slate-200/90 text-[11px]">
            <button type="button" class="btn-check-task mt-0.5 w-4 h-4 rounded border border-slate-300 hover:border-indigo-600 flex items-center justify-center transition shrink-0 ${s.completed ? 'bg-indigo-600 border-indigo-600 text-white' : 'text-transparent'}"
              data-asg="${a.id}" data-task="${s.id}" title="${s.completed ? 'Mark incomplete' : 'Mark complete (+30 XP)'}">
              <i data-lucide="check" class="w-2.5 h-2.5"></i>
            </button>
            <div class="min-w-0 flex-1">
              <div class="font-medium text-slate-800 leading-snug ${s.completed ? 'line-through text-slate-400' : ''}">${escapeHtml(s.title)}</div>
              ${scheduleExtendedMode && s.description ? `<div class="text-[10px] text-slate-500 mt-0.5 leading-relaxed">${escapeHtml(s.description)}</div>` : ''}
            </div>
          </div>
        `).join('');

        return `
          <details class="rounded-lg border ${allDone ? 'bg-emerald-50/50 border-emerald-200' : 'bg-rose-50/50 border-rose-200'} overflow-hidden" ${scheduleExtendedMode ? 'open' : ''}>
            <summary class="px-2.5 py-2 cursor-pointer space-y-1 select-none hover:bg-white/50 transition">
              <div class="flex items-start space-x-1.5 text-[11px] font-semibold ${allDone ? 'text-emerald-800' : 'text-rose-800'}">
                <i data-lucide="${allDone ? 'check-circle-2' : 'flag'}" class="w-3.5 h-3.5 shrink-0 mt-0.5"></i>
                <span class="leading-snug line-clamp-2">Due: ${escapeHtml(a.title)}</span>
              </div>
              <div class="flex items-center justify-between pl-5">
                <span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded badge-${a.subject || 'general'}">${escapeHtml(a.subject || 'task')}</span>
                <span class="text-[10px] font-mono ${allDone ? 'text-emerald-700' : 'text-rose-700'}">${doneCount}/${subs.length} checked ▾</span>
              </div>
            </summary>
            <div class="p-2 pt-1 space-y-1.5 border-t ${allDone ? 'border-emerald-200/70' : 'border-rose-200/70'}">
              ${subItemsHtml || '<div class="text-[10px] text-slate-400 italic px-1">No micro-tasks.</div>'}
            </div>
          </details>
        `;
      }).join('');

      const taskCardsHtml = scheduledTasks.map(t => `
        <div class="p-2.5 rounded-lg bg-slate-50/80 border border-slate-200 text-[11px] space-y-1.5 shadow-2xs">
          <div class="flex items-start space-x-2">
            <button type="button" class="btn-check-task mt-0.5 w-4 h-4 rounded border border-slate-300 hover:border-indigo-600 flex items-center justify-center transition shrink-0 ${t.completed ? 'bg-indigo-600 border-indigo-600 text-white' : 'text-transparent'}"
              data-asg="${t.assignmentId}" data-task="${t.id}" title="${t.completed ? 'Mark incomplete' : 'Mark complete (+30 XP)'}">
              <i data-lucide="check" class="w-2.5 h-2.5"></i>
            </button>
            <div class="min-w-0 flex-1">
              <div class="font-semibold text-slate-800 leading-snug ${t.completed ? 'line-through text-slate-400' : ''}">${escapeHtml(t.title)}</div>
              <div class="text-[10px] text-slate-400 truncate mt-0.5">${escapeHtml(t.assignmentTitle)}</div>
              ${scheduleExtendedMode && t.description ? `<div class="text-[10px] text-slate-600 mt-1 leading-relaxed">${escapeHtml(t.description)}</div>` : ''}
            </div>
          </div>
          <div class="flex items-center justify-between pl-6 gap-1">
            <div class="flex items-center space-x-1">
              <span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded badge-${t.subject || 'general'}">${escapeHtml(t.subject || 'task')}</span>
              <span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded load-${t.cognitiveLoad}">${t.cognitiveLoad}</span>
            </div>
            <span class="text-[9px] font-mono text-slate-500 shrink-0">${t.scheduledSlot ? formatSlot12Hour(t.scheduledSlot) : `${t.durationMinutes}m`}</span>
          </div>
        </div>
      `).join('');

      const hasAnyItems = Boolean(ecListHtml || dueCardsHtml || taskCardsHtml);

      col.innerHTML = `
        <!-- Column Header: Day & Date -->
        <div class="px-3.5 py-3 border-b ${
          isToday
            ? 'bg-indigo-600 text-white border-indigo-600'
            : isPast
            ? 'bg-amber-100/80 text-amber-950 border-amber-200'
            : 'bg-slate-50 text-[#172033] border-slate-200'
        }">
          <div class="flex items-center justify-between gap-1.5">
            <span class="text-sm font-extrabold tracking-tight">${weekdayFull}</span>
            ${isToday ? '<span class="text-[9px] bg-white/20 text-white px-2 py-0.5 rounded-full font-bold uppercase tracking-wide border border-white/30">Today</span>' : dayBadge}
          </div>
          <div class="flex items-center justify-between mt-1">
            <span class="text-[11px] font-mono ${isToday ? 'text-indigo-100' : 'text-slate-500'}">${dateShort}</span>
            <span class="inline-flex items-center space-x-1 text-[10px] font-medium ${isToday ? 'text-indigo-100' : 'text-amber-700'}">
              <i data-lucide="moon" class="w-3 h-3"></i>
              <span>${format12Hour(profile.targetBedtime)}</span>
            </span>
          </div>
        </div>

        <!-- Column Body: Everything to do stacked under this day -->
        <div class="p-3 space-y-2 flex-1 bg-white">
          ${ecListHtml}
          ${dueCardsHtml}
          ${taskCardsHtml}
          ${!hasAnyItems ? `<div class="text-[11px] text-slate-400 italic py-4 text-center">Nothing scheduled.<br>Free evening!</div>` : ''}
        </div>
      `;
      return col;
    };

    // Sync Extended View toggle button labels
    const calExtLabel = document.getElementById('calendar-extended-label');
    if (calExtLabel) calExtLabel.textContent = scheduleExtendedMode ? 'Collapse Extended Tasks' : 'Expand All Tasks';
    const todayExtLabel = document.getElementById('today-extended-label');
    if (todayExtLabel) todayExtLabel.textContent = todayExtendedOpen ? 'Hide Extended Checklist' : 'Show Extended Checklist';

    // 2. Schedule Calendar — Side-by-Side Columns starting with Today in Column 1
    const calContainer = document.getElementById('calendar-days-container');
    const calPastContainer = document.getElementById('calendar-past-container');
    if (calContainer) {
      calContainer.innerHTML = '';

      sortedUpcomingDates.forEach(dateStr => {
        const dayCol = buildDayColumn(dateStr);
        if (dayCol) calContainer.appendChild(dayCol);
      });

      bindTaskCheckButtons(calContainer);
    }

    if (calPastContainer) {
      calPastContainer.innerHTML = '';
      if (sortedPastDates.length > 0) {
        calPastContainer.classList.remove('hidden');
        const pastTaskCount = allTasks.filter(t => t.scheduledDate && t.scheduledDate < todayStr && !t.completed).length;
        const pastDrawer = document.createElement('details');
        pastDrawer.className = 'bg-amber-50/35';
        if (scheduleExtendedMode) pastDrawer.open = true;
        pastDrawer.innerHTML = `
          <summary class="px-6 py-3 cursor-pointer flex items-center justify-between text-xs font-bold text-amber-900 select-none hover:bg-amber-50/80 transition">
            <span class="flex items-center space-x-2">
              <i data-lucide="history" class="w-4 h-4 text-amber-600"></i>
              <span>Earlier Unfinished Days (${sortedPastDates.length} day${sortedPastDates.length === 1 ? '' : 's'} • ${pastTaskCount} task${pastTaskCount === 1 ? '' : 's'})</span>
            </span>
            <span class="text-[11px] font-medium text-amber-700">Click to expand &amp; check off</span>
          </summary>
          <div class="past-days-list flex items-stretch gap-3 p-4 overflow-x-auto border-t border-amber-200/70 bg-amber-50/20"></div>
        `;
        const pastList = pastDrawer.querySelector('.past-days-list');
        sortedPastDates.forEach(ds => {
          const pastCol = buildDayColumn(ds);
          if (pastCol) pastList.appendChild(pastCol);
        });
        calPastContainer.appendChild(pastDrawer);
        bindTaskCheckButtons(calPastContainer);
      } else {
        calPastContainer.classList.add('hidden');
      }
    }

    // 3. BELOW THE CALENDAR: Current Day & What You Have to Do Today (strictly chronological)
    const todayHeadingEl = document.getElementById('schedule-today-heading');
    const todaySummaryEl = document.getElementById('schedule-today-summary');
    const todayCommitmentsEl = document.getElementById('schedule-today-commitments');
    const todayListEl = document.getElementById('schedule-today-list');

    if (todayHeadingEl) {
      todayHeadingEl.textContent = today.toLocaleDateString([], {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      });
    }

    const todayCommitments = constraints
      .filter(c => Number(c.dayOfWeek) === todayDow)
      .sort((a, b) => timeStrToMinutes(a.startTime) - timeStrToMinutes(b.startTime));

    if (todayCommitmentsEl) {
      if (todayCommitments.length > 0) {
        todayCommitmentsEl.classList.remove('hidden');
        todayCommitmentsEl.classList.add('flex');
        todayCommitmentsEl.innerHTML = `
          <span class="text-[10px] font-bold uppercase tracking-wider text-slate-500 mr-1">Today's Events:</span>
          ${todayCommitments.map(c => `
            <span class="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] bg-white border border-amber-200 text-slate-800 font-medium shadow-2xs">
              <i data-lucide="clock" class="w-3 h-3 text-amber-500 mr-1.5"></i>
              ${format12Hour(c.startTime)}–${format12Hour(c.endTime)} • ${escapeHtml(c.name)}
            </span>
          `).join('')}
        `;
      } else {
        todayCommitmentsEl.classList.add('hidden');
        todayCommitmentsEl.classList.remove('flex');
        todayCommitmentsEl.innerHTML = '';
      }
    }

    // Strictly separate TODAY'S tasks vs earlier unfinished carryover tasks
    const todayTasks = allTasks
      .filter(t => t.scheduledDate === todayStr)
      .sort(compareScheduleTasks);

    const carryoverTasks = allTasks
      .filter(t => t.scheduledDate && t.scheduledDate < todayStr && !t.completed)
      .sort(compareScheduleTasks);

    const remainingToday = todayTasks.filter(t => !t.completed);
    const remainingTodayMins = remainingToday.reduce((sum, t) => sum + (t.durationMinutes || 0), 0);

    if (todaySummaryEl) {
      const carryoverSuffix = carryoverTasks.length > 0 ? ` • ${carryoverTasks.length} earlier carryover` : '';
      todaySummaryEl.textContent = remainingToday.length === 0
        ? `0 tasks scheduled today${carryoverSuffix} • Hard Stop ${format12Hour(profile.targetBedtime)}`
        : `${remainingToday.length} task${remainingToday.length === 1 ? '' : 's'} today (${remainingTodayMins} mins)${carryoverSuffix} • Hard Stop ${format12Hour(profile.targetBedtime)}`;
    }

    const renderTodayTaskRow = (t, isCarryover = false) => {
      const row = document.createElement('div');
      row.className = `p-3.5 rounded-xl border flex items-center justify-between gap-3 transition ${
        t.completed
          ? 'bg-slate-50 border-slate-200 opacity-75'
          : isCarryover
          ? 'bg-amber-50/50 border-amber-200 shadow-xs'
          : 'bg-white border-indigo-200/80 shadow-xs hover:border-indigo-400'
      }`;

      row.innerHTML = `
        <div class="flex items-start space-x-3 min-w-0 flex-1">
          <button type="button" class="btn-check-task mt-0.5 w-5 h-5 rounded-md border border-slate-300 hover:border-indigo-600 flex items-center justify-center transition shrink-0 ${t.completed ? 'bg-indigo-600 border-indigo-600 text-white' : 'text-transparent'}"
            data-asg="${t.assignmentId}" data-task="${t.id}" title="${t.completed ? 'Mark incomplete' : 'Mark done (+30 XP)'}">
            <i data-lucide="check" class="w-3.5 h-3.5"></i>
          </button>
          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex items-center flex-wrap gap-1.5">
              <span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded badge-${t.subject || 'general'}">${escapeHtml(t.subject || 'task')}</span>
              <span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded load-${t.cognitiveLoad}">${t.cognitiveLoad}</span>
              ${isCarryover ? `<span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">From ${t.scheduledDate}</span>` : ''}
              <span class="text-[10px] font-mono text-slate-500">${t.scheduledSlot ? formatSlot12Hour(t.scheduledSlot) : `${t.durationMinutes}m`}</span>
            </div>
            <div class="text-xs font-bold text-[#172033] ${t.completed ? 'line-through text-slate-400' : ''}">${escapeHtml(t.title)}</div>
            <div class="text-[11px] text-slate-500 truncate">${escapeHtml(t.assignmentTitle)} • Due ${t.dueDate || 'TBD'} • ${t.durationMinutes} mins</div>
          </div>
        </div>
        <div class="shrink-0">
          <span class="text-[10px] font-bold px-2 py-1 rounded-lg ${t.completed ? 'bg-emerald-100 text-emerald-800' : 'bg-indigo-50 text-indigo-700 border border-indigo-100'}">
            ${t.completed ? 'Done ✓' : `${t.durationMinutes}m`}
          </span>
        </div>
      `;
      return row;
    };

    if (todayListEl) {
      todayListEl.innerHTML = '';

      if (todayTasks.length === 0) {
        const nextUpcoming = allTasks
          .filter(t => !t.completed && t.scheduledDate && t.scheduledDate > todayStr)
          .sort(compareScheduleTasks)[0];

        const emptyBox = document.createElement('div');
        emptyBox.className = 'p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-900 space-y-0.5';
        emptyBox.innerHTML = `
          <div class="font-bold">🎉 Nothing new scheduled on your plate for today (${today.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })})!</div>
          <div class="text-[11px] text-emerald-800">
            ${nextUpcoming
              ? `Next upcoming task on <strong>${parseLocalDateStr(nextUpcoming.scheduledDate).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}</strong>: ${escapeHtml(nextUpcoming.title)} (${escapeHtml(nextUpcoming.assignmentTitle)}).`
              : 'Add an assignment in the Assignments tab whenever you have new homework to schedule.'}
          </div>
        `;
        todayListEl.appendChild(emptyBox);
      } else {
        todayTasks.forEach(t => todayListEl.appendChild(renderTodayTaskRow(t, false)));
      }

      if (carryoverTasks.length > 0) {
        const carryoverDrawer = document.createElement('details');
        carryoverDrawer.className = 'mt-2 rounded-xl border border-amber-200 bg-amber-50/30 overflow-hidden';
        if (todayExtendedOpen) carryoverDrawer.open = true;
        carryoverDrawer.addEventListener('toggle', () => {
          todayExtendedOpen = carryoverDrawer.open;
          const lbl = document.getElementById('today-extended-label');
          if (lbl) lbl.textContent = todayExtendedOpen ? 'Hide Extended Checklist' : 'Show Extended Checklist';
        });
        carryoverDrawer.innerHTML = `
          <summary class="px-3.5 py-2.5 cursor-pointer flex items-center justify-between text-xs font-bold text-amber-900 select-none hover:bg-amber-50 transition">
            <span class="flex items-center space-x-1.5">
              <i data-lucide="list-checks" class="w-3.5 h-3.5 text-amber-600"></i>
              <span>Extended Task Checklist — Earlier Unfinished Tasks (${carryoverTasks.length}) Ordered by Date</span>
            </span>
            <span class="text-[11px] font-medium text-amber-700">Check off tasks (+30 XP each)</span>
          </summary>
          <div class="carryover-list p-3 pt-1 space-y-2 border-t border-amber-200/70"></div>
        `;
        const cList = carryoverDrawer.querySelector('.carryover-list');
        carryoverTasks.forEach(t => cList.appendChild(renderTodayTaskRow(t, true)));
        todayListEl.appendChild(carryoverDrawer);
      }

      bindTaskCheckButtons(todayListEl);
    }

    // Update plain-language scheduling summary
    const plainSummaryEl = document.getElementById('planner-plain-summary');
    if (plainSummaryEl) {
      let totalRemaining = 0;
      assignments.forEach(a => {
        (a.subtasks || []).forEach(t => { if (!t.completed) totalRemaining++; });
      });
      plainSummaryEl.textContent = `Schedule Summary: ${totalRemaining} remaining study task${totalRemaining === 1 ? '' : 's'} sorted earliest-date first around ${constraints.length} weekly activities, stopping strictly before ${format12Hour(profile.targetBedtime)}.`;
    }

    lastRenderedScheduleDate = todayStr;
    lucide.createIcons();
  }

  // Automatically detect when the calendar date rolls over (e.g. past midnight or returning the next day)
  // so Row 1 of the Schedule and the header date always stay synced to the current day!
  function checkScheduleDayRollover() {
    const nowStr = toLocalDateStr(new Date());
    if (nowStr !== lastRenderedScheduleDate) {
      lastRenderedScheduleDate = nowStr;
      if (currentDateDisplay) {
        currentDateDisplay.textContent = new Date().toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
      }
      if (currentView === 'planner') renderPlannerView();
      else if (currentView === 'dashboard') renderDashboard();
    }
  }
  setInterval(checkScheduleDayRollover, 60000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkScheduleDayRollover();
  });
  const formGenerateFlashcards = document.getElementById('form-generate-flashcards');
  const fcGenAssignment = document.getElementById('fc-gen-assignment');
  const fcGenSubject = document.getElementById('fc-gen-subject');
  const fcGenTopic = document.getElementById('fc-gen-topic');
  const fcGenKeyTerms = document.getElementById('fc-gen-keyterms');
  const fcGenDetails = document.getElementById('fc-gen-details');
  const fcGenCount = document.getElementById('fc-gen-count');
  const fcGenDifficulty = document.getElementById('fc-gen-difficulty');
  const btnGenerateFlashcards = document.getElementById('btn-generate-flashcards');
  const btnFcTryExample = document.getElementById('btn-fc-try-example');
  const fcGenAlert = document.getElementById('fc-gen-alert');
  const fcGenEngineHint = document.getElementById('fc-gen-engine-hint');
  const toastContainer = document.getElementById('toast-container');

  const fcSavedSetsList = document.getElementById('fc-saved-sets-list');
  const fcSetsCount = document.getElementById('fc-sets-count');
  const fcActiveSubjectBadge = document.getElementById('fc-active-subject-badge');
  const fcActiveSetTitle = document.getElementById('fc-active-set-title');
  const fcActiveDifficultyBadge = document.getElementById('fc-active-difficulty-badge');
  const fcActiveEngineBadge = document.getElementById('fc-active-engine-badge');
  const fcProgressBar = document.getElementById('fc-progress-bar');
  const fcCardStage = document.getElementById('fc-card-stage');
  const fcCompletionCard = document.getElementById('fc-completion-card');
  const fcCompletionSummary = document.getElementById('fc-completion-summary');
  const btnFcRestart = document.getElementById('btn-fc-restart');
  const btnFcNewSet = document.getElementById('btn-fc-new-set');

  const activeFlashcardEl = document.getElementById('active-flashcard');
  const cardFrontText = document.getElementById('card-front-text');
  const cardBackText = document.getElementById('card-back-text');
  const cardKeyTermBadge = document.getElementById('card-keyterm-badge');
  const cardDifficultyBadge = document.getElementById('card-difficulty-badge');
  const cardHintWrapper = document.getElementById('card-hint-wrapper');
  const btnCardHint = document.getElementById('btn-card-hint');
  const cardHintText = document.getElementById('card-hint-text');
  const cardCounter = document.getElementById('card-counter');
  const cardMasteryBadge = document.getElementById('card-mastery-badge');
  const btnPrevCard = document.getElementById('btn-prev-card');
  const btnNextCard = document.getElementById('btn-next-card');
  const btnCardMastered = document.getElementById('btn-card-mastered');
  const btnCardStruggled = document.getElementById('btn-card-struggled');

  const subjectDisplayNames = {
    apush: 'AP U.S. History',
    history: 'AP World History',
    bio: 'AP Biology',
    math: 'AP Calculus / Mathematics',
    lit: 'AP English Literature',
    chem: 'AP Chemistry',
    general: 'Other / General'
  };

  function showToast(message, type = 'info') {
    if (!toastContainer) return;
    const toast = document.createElement('div');
    const styles = type === 'error'
      ? 'bg-rose-600 text-white border-rose-700'
      : type === 'warning'
      ? 'bg-amber-600 text-white border-amber-700'
      : 'bg-emerald-600 text-white border-emerald-700';
    toast.className = `pointer-events-auto px-4 py-3 rounded-xl border shadow-lg text-xs font-semibold flex items-center justify-between gap-3 transition-opacity duration-300 ${styles}`;
    toast.innerHTML = `<span>${escapeHtml(message)}</span>`;
    toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 4500);
  }

  function updateEngineHeaderBadge(isGemini, labelOverride = null) {
    if (!topEngineBadge) return;
    if (isGemini) {
      topEngineBadge.textContent = labelOverride || 'Engine: Gemini';
      topEngineBadge.className = 'text-[11px] font-mono font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200';
    } else {
      topEngineBadge.textContent = 'Fallback: Local';
      topEngineBadge.className = 'text-[11px] font-mono font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200';
    }
  }

  function updateFlashcardGenerateBtnState() {
    if (!btnGenerateFlashcards || !fcGenTopic) return;
    const hasTopic = fcGenTopic.value.trim().length > 0;
    btnGenerateFlashcards.disabled = !hasTopic;
  }

  function populateAssignmentContextSelect() {
    if (!fcGenAssignment) return;
    const prevVal = fcGenAssignment.value;
    const assignments = window.scholarStorage.getAssignments();
    fcGenAssignment.innerHTML = '<option value="">None (Standalone Topic)</option>';
    assignments.forEach(asg => {
      const opt = document.createElement('option');
      opt.value = asg.id;
      const subjName = subjectDisplayNames[asg.subject] || asg.subject;
      opt.textContent = `[${subjName}] ${asg.title}`;
      fcGenAssignment.appendChild(opt);
    });
    if (prevVal && assignments.some(a => a.id === prevVal)) {
      fcGenAssignment.value = prevVal;
    }
  }

  // Sync Subject & Topic whenever Assignment Context changes (fixes APUSH vs AP Bio mismatch!)
  if (fcGenAssignment) {
    fcGenAssignment.addEventListener('change', () => {
      const asgId = fcGenAssignment.value;
      if (!asgId) return;
      const asg = window.scholarStorage.getAssignments().find(a => a.id === asgId);
      if (!asg) return;

      const mappedSubject = asg.subject === 'history' ? 'apush' : (asg.subject || 'general');
      if (fcGenSubject) {
        const hasOpt = Array.from(fcGenSubject.options).some(o => o.value === mappedSubject);
        fcGenSubject.value = hasOpt ? mappedSubject : 'general';
      }
      if (fcGenTopic) {
        fcGenTopic.value = asg.title;
      }
      updateFlashcardGenerateBtnState();
    });
  }

  if (fcGenTopic) {
    fcGenTopic.addEventListener('input', updateFlashcardGenerateBtnState);
  }

  const btnFcPresetPoly = document.getElementById('btn-fc-preset-poly');
  const btnFcPresetWw2 = document.getElementById('btn-fc-preset-ww2');

  function applyFlashcardExamplePreset({ subject, topic, keyTerms, count, level }) {
    if (fcGenAssignment) fcGenAssignment.value = '';
    if (fcGenSubject) fcGenSubject.value = subject;
    if (fcGenTopic) fcGenTopic.value = topic;
    if (fcGenKeyTerms) fcGenKeyTerms.value = keyTerms;
    if (fcGenDetails) fcGenDetails.value = '';
    if (fcGenCount) fcGenCount.value = String(count);
    if (fcGenDifficulty) fcGenDifficulty.value = level || 'AP / Honors';
    updateFlashcardGenerateBtnState();
    if (fcGenTopic) fcGenTopic.focus();
  }

  if (btnFcPresetPoly) {
    btnFcPresetPoly.addEventListener('click', () => {
      applyFlashcardExamplePreset({
        subject: 'chem',
        topic: 'Polyatomic Ions & Formulas',
        keyTerms: 'Ammonium, Hydroxide, Nitrate, Nitrite, Sulfate, Sulfite, Carbonate, Bicarbonate, Phosphate, Acetate, Chlorate, Permanganate',
        count: 12,
        level: 'AP / Honors'
      });
    });
  }

  if (btnFcPresetWw2) {
    btnFcPresetWw2.addEventListener('click', () => {
      applyFlashcardExamplePreset({
        subject: 'history',
        topic: 'World War II',
        keyTerms: 'Invasion of Poland, Appeasement, Lend-Lease Act, Pearl Harbor, Battle of Midway, Stalingrad, D-Day, Holocaust, Korematsu v. U.S., Manhattan Project',
        count: 10,
        level: 'AP / Honors'
      });
    });
  }

  if (btnFcTryExample) {
    btnFcTryExample.addEventListener('click', () => {
      applyFlashcardExamplePreset({
        subject: 'apush',
        topic: 'Progressive Era',
        keyTerms: 'Muckrakers, Square Deal, 17th Amendment, Upton Sinclair, Pure Food and Drug Act, Triangle Shirtwaist Fire',
        count: 8,
        level: 'AP / Honors'
      });
    });
  }

  if (formGenerateFlashcards) {
    formGenerateFlashcards.addEventListener('submit', async (e) => {
      e.preventDefault();
      const subject = fcGenSubject ? fcGenSubject.value : 'general';
      const subjectLabel = subjectDisplayNames[subject] || (fcGenSubject && fcGenSubject.options[fcGenSubject.selectedIndex] ? fcGenSubject.options[fcGenSubject.selectedIndex].text : 'General Studies');
      const topic = fcGenTopic ? fcGenTopic.value.trim() : '';
      const keyTermsRaw = fcGenKeyTerms ? fcGenKeyTerms.value.trim() : '';
      const keyTerms = keyTermsRaw
        ? keyTermsRaw.split(/\r?\n+/).flatMap(line => {
            const trimmed = line.trim();
            if (!trimmed) return [];
            // Keep full Q&A sentences intact instead of breaking them on internal commas
            if (/^(?:q(?:uestion)?\s*[:.]|.*\?\s+.+)/i.test(trimmed)) return [trimmed];
            return trimmed.split(/[;,]+/).map(s => s.trim()).filter(Boolean);
          })
        : [];
      const details = fcGenDetails ? fcGenDetails.value.trim() : '';
      const numCards = fcGenCount ? parseInt(fcGenCount.value, 10) : 8;
      const level = fcGenDifficulty ? fcGenDifficulty.value : 'AP / Honors';

      let assignmentContext = '';
      if (fcGenAssignment && fcGenAssignment.value) {
        const asg = window.scholarStorage.getAssignments().find(a => a.id === fcGenAssignment.value);
        if (asg) assignmentContext = `${asg.title}: ${asg.rawPrompt || ''}`;
      }

      if (!topic) {
        showToast('Please enter a Topic Name before generating flashcards.', 'error');
        if (fcGenAlert) {
          fcGenAlert.className = 'p-3 rounded-lg border text-xs bg-rose-50 border-rose-200 text-rose-800';
          fcGenAlert.textContent = 'Topic Name is required to generate flashcards.';
          fcGenAlert.classList.remove('hidden');
        }
        return;
      }

      if (btnGenerateFlashcards) {
        btnGenerateFlashcards.disabled = true;
        btnGenerateFlashcards.innerHTML = `<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i><span>Generating ${numCards} Verified Flashcards...</span>`;
        lucide.createIcons();
      }
      if (fcGenAlert) fcGenAlert.classList.add('hidden');

      try {
        const newSet = await window.scholarSwarm.generateTopicFlashcards({
          subject,
          subjectLabel,
          topic,
          level,
          numCards,
          keyTerms,
          assignmentContext,
          details
        });

        currentFlashcardSetId = newSet.id;
        currentFlashcardIndex = 0;
        flashcardSessionDone = false;

        // Expose last raw API response for debugging/inspection
        window.__lastFlashcardResponse = newSet.rawApiResponse || { cards: newSet.cards };

        const isGemini = !newSet.usedFallback && (newSet.engineType || '').includes('Gemini');
        syncGamification();
        updateEngineHeaderBadge(isGemini, isGemini ? 'Engine: Gemini' : 'Fallback: Local');
        renderFlashcardsView();

        if (isGemini) {
          showToast(`Generated ${newSet.cards.length} verified Gemini flashcards for "${newSet.title}".`, 'success');
          if (fcGenAlert) {
            fcGenAlert.className = 'p-3 rounded-lg border text-xs bg-emerald-50 border-emerald-200 text-emerald-800';
            fcGenAlert.textContent = `✓ Created "${newSet.title}" with ${newSet.cards.length} validated flashcards (${newSet.engineType}). Scroll down to study!`;
            fcGenAlert.classList.remove('hidden');
          }
        } else {
          const warnMsg = `Gemini API failed (${newSet.apiError || 'unavailable'}). Used Fallback: Local.`;
          showToast(warnMsg, 'warning');
          if (fcGenAlert) {
            fcGenAlert.className = 'p-3 rounded-lg border text-xs bg-amber-50 border-amber-200 text-amber-900';
            fcGenAlert.textContent = `⚠️ ${warnMsg} Showing ${newSet.cards.length} validated local cards.`;
            fcGenAlert.classList.remove('hidden');
          }
        }

        const studyStudio = document.getElementById('fc-study-studio');
        if (studyStudio) studyStudio.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (err) {
        updateEngineHeaderBadge(false);
        const errMsg = err.message || 'Failed to generate valid flashcards. Please try again.';
        showToast(errMsg, 'error');
        if (fcGenAlert) {
          fcGenAlert.className = 'p-3 rounded-lg border text-xs bg-rose-50 border-rose-200 text-rose-800';
          fcGenAlert.textContent = `✖ ${errMsg}`;
          fcGenAlert.classList.remove('hidden');
        }
      } finally {
        if (btnGenerateFlashcards) {
          btnGenerateFlashcards.innerHTML = `<i data-lucide="sparkles" class="w-4 h-4"></i><span>Generate Flashcards</span>`;
          updateFlashcardGenerateBtnState();
          lucide.createIcons();
        }
      }
    });
  }

  function getActiveFlashcardSet() {
    const sets = window.scholarStorage.getFlashcardSets();
    if (sets.length === 0) return null;
    if (currentFlashcardSetId) {
      const found = sets.find(s => s.id === currentFlashcardSetId);
      if (found) return found;
    }
    currentFlashcardSetId = sets[0].id;
    return sets[0];
  }

  function renderSavedFlashcardSets() {
    if (!fcSavedSetsList) return;
    const sets = window.scholarStorage.getFlashcardSets();
    if (fcSetsCount) fcSetsCount.textContent = `${sets.length} Deck${sets.length === 1 ? '' : 's'}`;
    fcSavedSetsList.innerHTML = '';

    sets.forEach(set => {
      const isSelected = set.id === currentFlashcardSetId;
      const masteredCount = (set.cards || []).filter(c => (c.masteryLevel || 0) > 0).length;
      const total = (set.cards || []).length;
      const subLabel = set.subjectLabel || subjectDisplayNames[set.subject] || 'Topic Deck';
      const dateStr = set.createdAt ? new Date(set.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';

      const item = document.createElement('div');
      item.className = `p-3 rounded-xl border transition cursor-pointer flex items-center justify-between gap-2 ${
        isSelected
          ? 'bg-indigo-50/70 border-indigo-400 ring-1 ring-indigo-300'
          : 'bg-white border-slate-200 hover:border-indigo-300 hover:bg-slate-50/60'
      }`;

      item.innerHTML = `
        <div class="min-w-0 flex-1">
          <div class="flex items-center flex-wrap gap-1.5 mb-1">
            <span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded badge-${set.subject || 'general'}">${escapeHtml(subLabel)}</span>
            <span class="text-[10px] text-slate-400 font-mono">${total} cards • ${escapeHtml(set.level || set.difficulty || 'Intermediate')}${dateStr ? ' • ' + dateStr : ''}</span>
          </div>
          <div class="text-xs font-bold text-[#172033] truncate">${escapeHtml(set.title)}</div>
          <div class="text-[10px] text-emerald-700 font-medium mt-0.5">${masteredCount}/${total} mastered</div>
        </div>
        <button class="btn-delete-fcset p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition shrink-0" title="Delete Deck" data-id="${set.id}">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
        </button>
      `;

      item.addEventListener('click', (e) => {
        if (e.target.closest('.btn-delete-fcset')) return;
        currentFlashcardSetId = set.id;
        currentFlashcardIndex = 0;
        flashcardSessionDone = false;
        renderFlashcardsView();
      });

      item.querySelector('.btn-delete-fcset').addEventListener('click', (e) => {
        e.stopPropagation();
        if (confirm(`Delete Topic Deck "${set.title}"?`)) {
          window.scholarStorage.deleteFlashcardSet(set.id);
          if (currentFlashcardSetId === set.id) currentFlashcardSetId = null;
          currentFlashcardIndex = 0;
          flashcardSessionDone = false;
          syncGamification();
          renderFlashcardsView();
        }
      });

      fcSavedSetsList.appendChild(item);
    });
  }

  function renderFlashcard() {
    const activeSet = getActiveFlashcardSet();
    if (activeFlashcardEl) activeFlashcardEl.classList.remove('is-flipped');

    if (!activeSet || !activeSet.cards || activeSet.cards.length === 0) {
      if (cardFrontText) cardFrontText.textContent = 'Create a Topic Deck above to begin studying!';
      if (cardBackText) cardBackText.textContent = 'Your explanations will appear here.';
      if (cardCounter) cardCounter.textContent = 'Card 0 of 0';
      if (cardMasteryBadge) cardMasteryBadge.textContent = 'Mastered: 0 / 0';
      if (fcProgressBar) fcProgressBar.style.width = '0%';
      if (cardKeyTermBadge) cardKeyTermBadge.classList.add('hidden');
      if (cardDifficultyBadge) cardDifficultyBadge.classList.add('hidden');
      if (cardHintWrapper) cardHintWrapper.classList.add('hidden');
      return;
    }

    const cards = activeSet.cards;
    const total = cards.length;
    const masteredCount = cards.filter(c => (c.masteryLevel || 0) > 0).length;

    // Header metadata
    const subLabel = activeSet.subjectLabel || subjectDisplayNames[activeSet.subject] || 'Other';
    if (fcActiveSubjectBadge) {
      fcActiveSubjectBadge.textContent = subLabel;
      fcActiveSubjectBadge.className = `text-[10px] uppercase font-bold px-2 py-0.5 rounded badge-${activeSet.subject || 'general'}`;
    }
    if (fcActiveSetTitle) fcActiveSetTitle.textContent = activeSet.title;
    if (fcActiveDifficultyBadge) fcActiveDifficultyBadge.textContent = activeSet.level || activeSet.difficulty || 'Intermediate';
    if (fcActiveEngineBadge) {
      const isLive = !activeSet.usedFallback && (activeSet.engineType || '').includes('Gemini');
      fcActiveEngineBadge.textContent = isLive ? (activeSet.engineType || 'Engine: Gemini') : 'Fallback: Local';
      fcActiveEngineBadge.className = isLive
        ? 'inline-flex items-center px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-semibold text-[10px]'
        : 'inline-flex items-center px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-medium text-[10px]';
    }

    if (cardMasteryBadge) cardMasteryBadge.textContent = `Mastered: ${masteredCount} / ${total}`;

    // Show completion summary when user finishes the last card
    if (flashcardSessionDone) {
      if (fcCardStage) fcCardStage.classList.add('hidden');
      if (fcCompletionCard) fcCompletionCard.classList.remove('hidden');
      if (fcCompletionSummary) {
        fcCompletionSummary.textContent = `You mastered ${masteredCount} out of ${total} flashcards in "${activeSet.title}".`;
      }
      if (cardCounter) cardCounter.textContent = `Completed (${total}/${total})`;
      if (fcProgressBar) fcProgressBar.style.width = '100%';
      lucide.createIcons();
      return;
    }

    if (fcCardStage) fcCardStage.classList.remove('hidden');
    if (fcCompletionCard) fcCompletionCard.classList.add('hidden');

    if (currentFlashcardIndex >= total) currentFlashcardIndex = total - 1;
    if (currentFlashcardIndex < 0) currentFlashcardIndex = 0;

    const currentCard = cards[currentFlashcardIndex];
    const frontStr = currentCard.front || currentCard.retrievalPrompt || '';
    const backStr = currentCard.back || currentCard.mechanisticExplanation || '';
    if (cardFrontText) cardFrontText.textContent = frontStr;
    if (cardBackText) cardBackText.textContent = backStr;

    // Key Term & Difficulty badges (auto-hide keyTerm on front if it would spoil the back answer!)
    if (cardKeyTermBadge) {
      const kt = (currentCard.keyTerm || '').trim();
      const ktLower = kt.toLowerCase();
      const frontLower = frontStr.toLowerCase();
      const backLower = backStr.toLowerCase();
      const wouldSpoilAnswer = kt && !frontLower.includes(ktLower) && backLower.slice(0, Math.max(ktLower.length + 25, 60)).includes(ktLower);
      if (kt && !wouldSpoilAnswer) {
        cardKeyTermBadge.textContent = kt;
        cardKeyTermBadge.classList.remove('hidden');
      } else {
        cardKeyTermBadge.classList.add('hidden');
      }
    }
    if (cardDifficultyBadge) {
      if (currentCard.difficulty) {
        cardDifficultyBadge.textContent = currentCard.difficulty;
        cardDifficultyBadge.classList.remove('hidden');
      } else {
        cardDifficultyBadge.classList.add('hidden');
      }
    }

    // Hint toggle
    if (cardHintWrapper && cardHintText && btnCardHint) {
      if (currentCard.hint) {
        cardHintWrapper.classList.remove('hidden');
        cardHintText.textContent = `Hint: ${currentCard.hint}`;
        cardHintText.classList.add('hidden');
        btnCardHint.textContent = 'Show Hint';
      } else {
        cardHintWrapper.classList.add('hidden');
      }
    }

    if (cardCounter) cardCounter.textContent = `Card ${currentFlashcardIndex + 1} of ${total}`;

    const pct = Math.round(((currentFlashcardIndex + 1) / total) * 100);
    if (fcProgressBar) fcProgressBar.style.width = `${pct}%`;

    if (btnPrevCard) btnPrevCard.disabled = currentFlashcardIndex === 0;
  }

  function renderFlashcardsView() {
    const profile = window.scholarStorage.getProfile();
    if (fcGenEngineHint) {
      fcGenEngineHint.textContent = profile.geminiApiKey ? 'Engine: Gemini Ready' : 'Fallback: Local (Add Gemini Key in Settings)';
    }
    populateAssignmentContextSelect();
    updateFlashcardGenerateBtnState();
    getActiveFlashcardSet();
    renderSavedFlashcardSets();
    renderFlashcard();
    lucide.createIcons();
  }

  if (btnCardHint && cardHintText) {
    btnCardHint.addEventListener('click', (e) => {
      e.stopPropagation();
      const hidden = cardHintText.classList.toggle('hidden');
      btnCardHint.textContent = hidden ? 'Show Hint' : 'Hide Hint';
    });
  }

  if (activeFlashcardEl) {
    activeFlashcardEl.addEventListener('click', (e) => {
      if (e.target.closest('#btn-card-hint')) return;
      activeFlashcardEl.classList.toggle('is-flipped');
    });
  }

  if (btnPrevCard) {
    btnPrevCard.addEventListener('click', (e) => {
      e.stopPropagation();
      flashcardSessionDone = false;
      if (currentFlashcardIndex > 0) currentFlashcardIndex--;
      renderFlashcard();
    });
  }

  if (btnNextCard) {
    btnNextCard.addEventListener('click', (e) => {
      e.stopPropagation();
      const activeSet = getActiveFlashcardSet();
      if (!activeSet) return;
      if (currentFlashcardIndex + 1 >= activeSet.cards.length) {
        flashcardSessionDone = true;
      } else {
        currentFlashcardIndex++;
      }
      renderFlashcard();
    });
  }

  if (btnCardMastered) {
    btnCardMastered.addEventListener('click', (e) => {
      e.stopPropagation();
      const activeSet = getActiveFlashcardSet();
      if (!activeSet || !activeSet.cards.length) return;
      const card = activeSet.cards[currentFlashcardIndex];
      window.scholarStorage.updateSetCardMastery(activeSet.id, card.id, true);
      window.scholarAudio.playTaskComplete();

      if (currentFlashcardIndex + 1 >= activeSet.cards.length) {
        flashcardSessionDone = true;
      } else {
        currentFlashcardIndex++;
      }
      renderSavedFlashcardSets();
      renderFlashcard();
    });
  }

  if (btnCardStruggled) {
    btnCardStruggled.addEventListener('click', (e) => {
      e.stopPropagation();
      const activeSet = getActiveFlashcardSet();
      if (!activeSet || !activeSet.cards.length) return;
      const card = activeSet.cards[currentFlashcardIndex];
      window.scholarStorage.updateSetCardMastery(activeSet.id, card.id, false);
      if (activeFlashcardEl) activeFlashcardEl.classList.remove('is-flipped');
      renderSavedFlashcardSets();
      renderFlashcard();
    });
  }

  if (btnFcRestart) {
    btnFcRestart.addEventListener('click', () => {
      currentFlashcardIndex = 0;
      flashcardSessionDone = false;
      renderFlashcard();
    });
  }

  if (btnFcNewSet) {
    btnFcNewSet.addEventListener('click', () => {
      if (fcGenTopic) {
        fcGenTopic.value = '';
        fcGenTopic.focus();
      }
      if (fcGenDetails) fcGenDetails.value = '';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // =========================================================================
  // VIEW 5: QUIZZES & SOCRATIC TUTOR (CONCEPT COACH)
  // =========================================================================
  const selectStudyHallAsg = document.getElementById('select-studyhall-asg');
  const tabBtnQuizzes = document.getElementById('tab-btn-quizzes');
  const tabBtnUnstuck = document.getElementById('tab-btn-unstuck');

  const tabContentQuizzes = document.getElementById('tab-content-quizzes');
  const tabContentUnstuck = document.getElementById('tab-content-unstuck');

  function switchStudyHallTab(tab) {
    [tabBtnQuizzes, tabBtnUnstuck].forEach(b => {
      if (b) {
        b.className = 'study-tab-btn px-4 py-2 rounded-lg font-semibold text-slate-600 hover:text-slate-900 transition flex items-center space-x-1.5';
      }
    });
    if (tabContentQuizzes) tabContentQuizzes.classList.add('hidden');
    if (tabContentUnstuck) tabContentUnstuck.classList.add('hidden');

    if (tab === 'unstuck') {
      if (tabBtnUnstuck) tabBtnUnstuck.className = 'study-tab-btn active px-4 py-2 rounded-lg font-semibold bg-white text-indigo-700 shadow-sm transition flex items-center space-x-1.5';
      if (tabContentUnstuck) tabContentUnstuck.classList.remove('hidden');
    } else {
      if (tabBtnQuizzes) tabBtnQuizzes.className = 'study-tab-btn active px-4 py-2 rounded-lg font-semibold bg-white text-indigo-700 shadow-sm transition flex items-center space-x-1.5';
      if (tabContentQuizzes) tabContentQuizzes.classList.remove('hidden');
    }
  }

  if (tabBtnQuizzes) tabBtnQuizzes.addEventListener('click', () => switchStudyHallTab('quizzes'));
  if (tabBtnUnstuck) tabBtnUnstuck.addEventListener('click', () => switchStudyHallTab('unstuck'));

  if (selectStudyHallAsg) {
    selectStudyHallAsg.addEventListener('change', (e) => {
      currentSelectedAssignmentId = e.target.value;
      resetQuizSessionState();
      renderQuiz();
    });
  }

  // Diagnostic Mastery Quiz (Prompt-Grounded, Challenging 4-Option MCQs)
  const quizQuestionText = document.getElementById('quiz-question-text');
  const quizQuestionCounter = document.getElementById('quiz-question-counter');
  const quizConceptTag = document.getElementById('quiz-concept-tag');
  const quizScoreBadge = document.getElementById('quiz-score-badge');
  const quizProgressBar = document.getElementById('quiz-progress-bar');
  const quizPromptPreview = document.getElementById('quiz-prompt-preview');
  const quizEngineBadge = document.getElementById('quiz-engine-badge');
  const quizQuestionStage = document.getElementById('quiz-question-stage');
  const quizResultsCard = document.getElementById('quiz-results-card');
  const quizResultsSummary = document.getElementById('quiz-results-summary');
  const quizOptionsContainer = document.getElementById('quiz-options-container');
  const quizFeedbackBox = document.getElementById('quiz-feedback-box');
  const btnQuizNext = document.getElementById('btn-quiz-next');
  const btnQuizNextLabel = document.getElementById('btn-quiz-next-label');
  const btnQuizRetake = document.getElementById('btn-quiz-retake');
  const btnQuizFresh = document.getElementById('btn-quiz-fresh');
  const btnGenerateQuiz = document.getElementById('btn-generate-quiz');

  let quizScore = 0;
  let quizAnsweredCount = 0;
  let quizCurrentAnswered = false;
  let quizFinished = false;

  function resetQuizSessionState() {
    currentQuizIndex = 0;
    quizScore = 0;
    quizAnsweredCount = 0;
    quizCurrentAnswered = false;
    quizFinished = false;
  }

  function getActiveQuizAssignment() {
    const assignments = window.scholarStorage.getAssignments();
    if (assignments.length === 0) return null;
    return assignments.find(a => a.id === currentSelectedAssignmentId) || assignments[0];
  }

  function getActiveQuizzes() {
    const asg = getActiveQuizAssignment();
    return asg ? (asg.quizzes || []) : [];
  }

  async function triggerSmartQuizGeneration() {
    const asg = getActiveQuizAssignment();
    if (!asg) {
      showToast('Create or select an assignment first to generate a quiz.', 'error');
      return;
    }

    if (btnGenerateQuiz) {
      btnGenerateQuiz.disabled = true;
      btnGenerateQuiz.innerHTML = `<i data-lucide="loader-2" class="w-3.5 h-3.5 animate-spin"></i><span>Crafting 5 Challenging Qs...</span>`;
      lucide.createIcons();
    }
    if (btnQuizFresh) btnQuizFresh.disabled = true;

    try {
      const result = await window.scholarSwarm.generateAssignmentQuiz(asg, 5);
      window.__lastQuizResponse = result.rawResponse || { quizzes: result.quizzes };
      resetQuizSessionState();
      renderQuiz();

      const isGemini = (result.engineType || '').includes('Gemini');
      updateEngineHeaderBadge(isGemini, isGemini ? 'Engine: Gemini' : 'Fallback: Local');
      if (isGemini) {
        showToast(`Generated ${result.quizzes.length} challenging prompt-grounded quiz questions via Gemini!`, 'success');
      } else {
        showToast(`Using local quiz fallback (${result.apiError || 'add Gemini key in Settings for live AI quizzes'}).`, 'warning');
      }
    } catch (err) {
      showToast(err.message || 'Could not generate quiz right now.', 'error');
    } finally {
      if (btnGenerateQuiz) {
        btnGenerateQuiz.disabled = false;
        btnGenerateQuiz.innerHTML = `<i data-lucide="sparkles" class="w-3.5 h-3.5"></i><span>Generate Smart Quiz (5 Qs)</span>`;
        lucide.createIcons();
      }
      if (btnQuizFresh) btnQuizFresh.disabled = false;
    }
  }

  if (btnGenerateQuiz) btnGenerateQuiz.addEventListener('click', triggerSmartQuizGeneration);
  if (btnQuizFresh) btnQuizFresh.addEventListener('click', triggerSmartQuizGeneration);

  if (btnQuizRetake) {
    btnQuizRetake.addEventListener('click', () => {
      resetQuizSessionState();
      renderQuiz();
    });
  }

  if (btnQuizNext) {
    btnQuizNext.addEventListener('click', () => {
      const quizzes = getActiveQuizzes();
      if (currentQuizIndex + 1 >= quizzes.length) {
        quizFinished = true;
      } else {
        currentQuizIndex++;
        quizCurrentAnswered = false;
      }
      renderQuiz();
    });
  }

  function renderQuiz() {
    const asg = getActiveQuizAssignment();
    const quizzes = getActiveQuizzes();

    if (quizPromptPreview) {
      quizPromptPreview.textContent = asg
        ? (asg.rawPrompt || asg.title)
        : 'Select an assignment above to quiz yourself on its prompt.';
    }
    if (quizEngineBadge) {
      const eng = (asg && asg.quizEngineType) || 'Preset / Ready';
      const isGemini = eng.includes('Gemini');
      quizEngineBadge.textContent = isGemini ? eng : (quizzes.length >= 3 ? eng : 'Click Generate Smart Quiz');
      quizEngineBadge.className = isGemini
        ? 'text-[10px] font-mono px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 shrink-0 font-semibold'
        : 'text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100 shrink-0';
    }

    if (quizFeedbackBox) {
      quizFeedbackBox.classList.add('hidden');
      quizFeedbackBox.innerHTML = '';
    }
    if (btnQuizNext) btnQuizNext.classList.add('hidden');

    if (quizzes.length === 0) {
      if (quizQuestionStage) quizQuestionStage.classList.remove('hidden');
      if (quizResultsCard) quizResultsCard.classList.add('hidden');
      if (quizQuestionText) quizQuestionText.textContent = 'No quiz questions generated yet. Click "Generate Smart Quiz (5 Qs)" above to build a challenging quiz from this assignment prompt!';
      if (quizQuestionCounter) quizQuestionCounter.textContent = 'Question 0 of 0';
      if (quizScoreBadge) quizScoreBadge.textContent = 'Score: 0 / 0';
      if (quizProgressBar) quizProgressBar.style.width = '0%';
      if (quizOptionsContainer) quizOptionsContainer.innerHTML = '';
      return;
    }

    if (quizScoreBadge) quizScoreBadge.textContent = `Score: ${quizScore} / ${quizAnsweredCount}`;

    if (quizFinished) {
      if (quizQuestionStage) quizQuestionStage.classList.add('hidden');
      if (quizResultsCard) quizResultsCard.classList.remove('hidden');
      const pct = Math.round((quizScore / quizzes.length) * 100);
      if (quizResultsSummary) {
        quizResultsSummary.textContent = `You scored ${quizScore} out of ${quizzes.length} (${pct}%) on "${asg ? asg.title : 'this assignment'}".`;
      }
      if (quizQuestionCounter) quizQuestionCounter.textContent = `Finished (${quizzes.length}/${quizzes.length})`;
      if (quizProgressBar) quizProgressBar.style.width = '100%';
      lucide.createIcons();
      return;
    }

    if (quizQuestionStage) quizQuestionStage.classList.remove('hidden');
    if (quizResultsCard) quizResultsCard.classList.add('hidden');

    if (currentQuizIndex >= quizzes.length) currentQuizIndex = 0;
    const q = quizzes[currentQuizIndex];
    quizCurrentAnswered = false;

    if (quizConceptTag) quizConceptTag.textContent = q.conceptTag || 'Prompt Concept Check';
    if (quizQuestionCounter) quizQuestionCounter.textContent = `Question ${currentQuizIndex + 1} of ${quizzes.length}`;
    if (quizProgressBar) quizProgressBar.style.width = `${Math.round(((currentQuizIndex + 1) / quizzes.length) * 100)}%`;
    if (quizQuestionText) quizQuestionText.textContent = q.question;
    if (!quizOptionsContainer) return;
    quizOptionsContainer.innerHTML = '';

    (q.options || []).slice(0, 4).forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('data-opt-idx', String(idx));
      btn.className = 'quiz-opt-btn w-full text-left p-3.5 rounded-xl bg-white hover:bg-indigo-50/40 border border-slate-200 hover:border-indigo-300 text-xs text-[#172033] font-medium transition flex items-start space-x-2.5 shadow-xs';
      btn.innerHTML = `
        <span class="opt-letter w-6 h-6 rounded-lg bg-slate-100 font-bold text-slate-700 flex items-center justify-center shrink-0 text-[11px] border border-slate-200">${String.fromCharCode(65 + idx)}</span>
        <span class="flex-1 leading-relaxed pt-0.5">${escapeHtml(opt)}</span>
      `;

      btn.addEventListener('click', () => {
        if (quizCurrentAnswered) return;
        handleQuizAnswer(q, idx, btn, quizzes.length);
      });

      quizOptionsContainer.appendChild(btn);
    });
  }

  function handleQuizAnswer(q, selectedIdx, btn, totalQuestions) {
    quizCurrentAnswered = true;
    quizAnsweredCount++;
    const isCorrect = selectedIdx === q.correctIndex;
    if (isCorrect) quizScore++;

    if (quizScoreBadge) quizScoreBadge.textContent = `Score: ${quizScore} / ${quizAnsweredCount}`;

    // Lock all 4 buttons and highlight chosen + true correct answer
    if (quizOptionsContainer) {
      quizOptionsContainer.querySelectorAll('.quiz-opt-btn').forEach(b => {
        b.disabled = true;
        b.classList.remove('hover:bg-indigo-50/40', 'hover:border-indigo-300');
        const idx = parseInt(b.getAttribute('data-opt-idx'), 10);
        if (idx === q.correctIndex) {
          b.classList.add('border-emerald-500', 'bg-emerald-50/80', 'ring-1', 'ring-emerald-400');
          const letter = b.querySelector('.opt-letter');
          if (letter) letter.className = 'opt-letter w-6 h-6 rounded-lg bg-emerald-600 font-bold text-white flex items-center justify-center shrink-0 text-[11px]';
        } else if (idx === selectedIdx && !isCorrect) {
          b.classList.add('border-rose-400', 'bg-rose-50/80');
          const letter = b.querySelector('.opt-letter');
          if (letter) letter.className = 'opt-letter w-6 h-6 rounded-lg bg-rose-600 font-bold text-white flex items-center justify-center shrink-0 text-[11px]';
        } else {
          b.classList.add('opacity-60');
        }
      });
    }

    const chosenFeedback = (q.feedbackMap && (q.feedbackMap[selectedIdx] || q.feedbackMap[String(selectedIdx)]))
      || (isCorrect ? 'Correct! Strong understanding of this prompt concept.' : 'Incorrect option.');
    const correctFeedback = (q.feedbackMap && (q.feedbackMap[q.correctIndex] || q.feedbackMap[String(q.correctIndex)])) || '';
    const correctLetter = String.fromCharCode(65 + q.correctIndex);

    if (quizFeedbackBox) {
      quizFeedbackBox.classList.remove('hidden', 'bg-emerald-50', 'border-emerald-200', 'text-emerald-900', 'bg-rose-50', 'border-rose-200', 'text-rose-900');
      if (isCorrect) {
        quizFeedbackBox.classList.add('bg-emerald-50', 'border-emerald-200', 'text-emerald-900');
        window.scholarAudio.playTaskComplete();
      } else {
        quizFeedbackBox.classList.add('bg-rose-50', 'border-rose-200', 'text-rose-900');
      }

      quizFeedbackBox.innerHTML = `
        <div class="font-bold mb-1 text-xs">${isCorrect ? '✓ Correct!' : `✖ Not quite — Correct Answer is ${correctLetter}`}</div>
        <div class="text-[11px] leading-relaxed">${escapeHtml(chosenFeedback)}</div>
        ${!isCorrect && correctFeedback ? `<div class="mt-2 pt-2 border-t border-rose-200 text-[11px] text-emerald-900"><strong>Why ${correctLetter} is correct:</strong> ${escapeHtml(correctFeedback)}</div>` : ''}
      `;
    }

    if (btnQuizNext) {
      btnQuizNext.classList.remove('hidden');
      if (btnQuizNextLabel) {
        btnQuizNextLabel.textContent = currentQuizIndex + 1 >= totalQuestions ? 'See Final Score' : 'Next Question';
      }
      lucide.createIcons();
    }
  }

  // Socratic Unstuck Assistant Chat
  const formSocraticChat = document.getElementById('form-socratic-chat');
  const inputSocraticMsg = document.getElementById('input-socratic-msg');
  const socraticChatHistory = document.getElementById('socratic-chat-history');

  if (formSocraticChat) {
    formSocraticChat.addEventListener('submit', async (e) => {
      e.preventDefault();
      const query = inputSocraticMsg.value.trim();
      if (!query) return;

      const studentBubble = document.createElement('div');
      studentBubble.className = 'chat-bubble-student p-3.5 rounded-xl max-w-[85%] ml-auto text-right text-xs space-y-1 shadow-sm';
      studentBubble.innerHTML = `
        <div class="text-indigo-200 font-bold text-[10px]">You (Student)</div>
        <p>${escapeHtml(query)}</p>
      `;
      socraticChatHistory.appendChild(studentBubble);
      inputSocraticMsg.value = '';
      socraticChatHistory.scrollTop = socraticChatHistory.scrollHeight;

      const thinkingBubble = document.createElement('div');
      thinkingBubble.className = 'chat-bubble-agent p-3.5 rounded-xl max-w-[85%] space-y-1 text-slate-500 italic text-[11px]';
      thinkingBubble.innerHTML = `Socratic Coach analyzing conceptual framework...`;
      socraticChatHistory.appendChild(thinkingBubble);
      socraticChatHistory.scrollTop = socraticChatHistory.scrollHeight;

      const assignments = window.scholarStorage.getAssignments();
      const currentAsg = assignments.find(a => a.id === currentSelectedAssignmentId) || assignments[0] || { title: 'General Coursework', subject: 'general' };

      const coachResp = await window.scholarSwarm.askSocraticCoach(query, currentAsg);

      thinkingBubble.remove();

      const agentBubble = document.createElement('div');
      agentBubble.className = 'chat-bubble-agent p-3.5 rounded-xl max-w-[85%] space-y-1.5 text-xs shadow-sm';
      
      const formattedReply = coachResp.reply
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\n\n/g, '<br><br>')
        .replace(/\n/g, '<br>');

      agentBubble.innerHTML = `
        <div class="flex items-center space-x-1.5 text-indigo-700 font-bold text-[11px]">
          <i data-lucide="bot" class="w-3.5 h-3.5"></i>
          <span>Socratic Concept Coach</span>
        </div>
        <div class="leading-relaxed text-slate-800">${formattedReply}</div>
      `;

      socraticChatHistory.appendChild(agentBubble);
      lucide.createIcons();
      socraticChatHistory.scrollTop = socraticChatHistory.scrollHeight;
    });
  }

  function renderQuizzesView() {
    const assignments = window.scholarStorage.getAssignments();
    if (selectStudyHallAsg) {
      selectStudyHallAsg.innerHTML = '';
      assignments.forEach(asg => {
        const opt = document.createElement('option');
        opt.value = asg.id;
        opt.textContent = `[${asg.subject.toUpperCase()}] ${asg.title}`;
        if (asg.id === currentSelectedAssignmentId) opt.selected = true;
        selectStudyHallAsg.appendChild(opt);
      });
    }

    renderQuiz();
  }

  // =========================================================================
  // VIEW 5: DAILY STANDUP & FOCUS ZONE (POMODORO & PINK NOISE)
  // =========================================================================
  const pomodoroTimerEl = document.getElementById('pomodoro-timer');
  const pomodoroStateLabel = document.getElementById('pomodoro-state-label');
  const btnPomodoroToggle = document.getElementById('btn-pomodoro-toggle');
  const pomodoroBtnLabel = document.getElementById('pomodoro-btn-label');
  const btnPomodoroReset = document.getElementById('btn-pomodoro-reset');
  const btnModeFocus = document.getElementById('btn-mode-focus');
  const btnModeBreak = document.getElementById('btn-mode-break');

  const btnToggleNoise = document.getElementById('btn-toggle-noise');
  const noiseLabel = document.getElementById('noise-label');
  const soundIndicator = document.getElementById('sound-indicator');
  const noiseVolSlider = document.getElementById('noise-vol-slider');

  function updatePomodoroDisplay() {
    const mins = Math.floor(pomodoroTimeLeft / 60);
    const secs = pomodoroTimeLeft % 60;
    if (pomodoroTimerEl) {
      pomodoroTimerEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
  }

  function setPomodoroMode(mode) {
    pausePomodoro();
    pomodoroMode = mode;

    if (mode === 'focus') {
      pomodoroTimeLeft = 25 * 60;
      if (pomodoroStateLabel) pomodoroStateLabel.textContent = 'Deep Work Sprint (25 Mins)';
      if (btnModeFocus) btnModeFocus.classList.add('active');
      if (btnModeBreak) btnModeBreak.classList.remove('active');
    } else {
      pomodoroTimeLeft = 5 * 60;
      if (pomodoroStateLabel) pomodoroStateLabel.textContent = 'Restorative Break (5 Mins)';
      if (btnModeBreak) btnModeBreak.classList.add('active');
      if (btnModeFocus) btnModeFocus.classList.remove('active');
    }
    updatePomodoroDisplay();
  }

  if (btnModeFocus) btnModeFocus.addEventListener('click', () => setPomodoroMode('focus'));
  if (btnModeBreak) btnModeBreak.addEventListener('click', () => setPomodoroMode('break'));

  function syncPinkNoiseUI(isPlaying) {
    if (noiseLabel) noiseLabel.textContent = isPlaying ? 'Stop Pink Noise' : 'Play Pink Noise';
    if (soundIndicator) {
      if (isPlaying) {
        soundIndicator.classList.remove('hidden');
        soundIndicator.classList.add('flex');
      } else {
        soundIndicator.classList.add('hidden');
        soundIndicator.classList.remove('flex');
      }
    }
  }

  function startPomodoro(silentStart = false) {
    if (isPomodoroRunning) return;
    // Ensure AudioContext is unlocked on user click so completion chime always plays
    if (window.scholarAudio && window.scholarAudio.initContext) {
      window.scholarAudio.initContext();
    }
    if (pomodoroTimeLeft <= 0) {
      pomodoroTimeLeft = pomodoroMode === 'focus' ? 25 * 60 : 5 * 60;
      updatePomodoroDisplay();
    }

    isPomodoroRunning = true;
    if (pomodoroBtnLabel) {
      pomodoroBtnLabel.textContent = pomodoroMode === 'focus' ? 'Pause Focus Sprint' : 'Pause Break';
    }

    if (!silentStart) {
      if (pomodoroMode === 'focus') {
        window.scholarAudio.playBell(528, 1.5);
      } else {
        window.scholarAudio.playBreakBell();
      }
    }

    pomodoroInterval = setInterval(() => {
      pomodoroTimeLeft = Math.max(0, pomodoroTimeLeft - 1);
      updatePomodoroDisplay();

      if (pomodoroTimeLeft <= 0) {
        clearInterval(pomodoroInterval);
        isPomodoroRunning = false;

        // Immediately stop pink noise if playing and overrule with the completion chime
        if (window.scholarAudio.isPinkNoisePlaying) {
          window.scholarAudio.stopPinkNoise(true);
        }
        syncPinkNoiseUI(false);

        const finishedMode = pomodoroMode;
        window.scholarAudio.playTimerEndChime(finishedMode);

        if (finishedMode === 'focus') {
          showToast('Focus Sprint complete! Pink noise stopped — time for a 5-minute break.', 'success');
          setPomodoroMode('break');
          if (pomodoroBtnLabel) pomodoroBtnLabel.textContent = 'Start Break';
        } else {
          showToast('Break complete! Ready for your next focus sprint.', 'success');
          setPomodoroMode('focus');
          if (pomodoroBtnLabel) pomodoroBtnLabel.textContent = 'Start Focus Sprint';
        }
      }
    }, 1000);
  }

  function pausePomodoro() {
    isPomodoroRunning = false;
    clearInterval(pomodoroInterval);
    if (pomodoroBtnLabel) {
      pomodoroBtnLabel.textContent = pomodoroMode === 'focus' ? 'Resume Focus Sprint' : 'Resume Break';
    }
  }

  function resetPomodoro() {
    pausePomodoro();
    setPomodoroMode(pomodoroMode);
    if (pomodoroBtnLabel) {
      pomodoroBtnLabel.textContent = pomodoroMode === 'focus' ? 'Start Focus Sprint' : 'Start Break';
    }
  }

  if (btnPomodoroToggle) {
    btnPomodoroToggle.addEventListener('click', () => {
      if (isPomodoroRunning) pausePomodoro();
      else startPomodoro();
    });
  }

  if (btnPomodoroReset) btnPomodoroReset.addEventListener('click', resetPomodoro);

  // Pink Noise Audio Controls
  if (btnToggleNoise) {
    btnToggleNoise.addEventListener('click', () => {
      if (window.scholarAudio.isPinkNoisePlaying) {
        window.scholarAudio.stopPinkNoise(false);
        syncPinkNoiseUI(false);
      } else {
        const vol = parseFloat(noiseVolSlider.value);
        window.scholarAudio.startPinkNoise(vol);
        syncPinkNoiseUI(true);
      }
    });
  }

  if (noiseVolSlider) {
    noiseVolSlider.addEventListener('input', (e) => {
      window.scholarAudio.setPinkNoiseVolume(parseFloat(e.target.value));
    });
  }

  function renderProgressView() {
    const profile = window.scholarStorage.getProfile();
    const assignments = window.scholarStorage.getAssignments();
    const standup = window.scholarSwarm.runStandupCoach();

    // Update My Progress Summary Cards
    const progressLevelLabel = document.getElementById('progress-level-label');
    const progressXpLabel = document.getElementById('progress-xp-label');
    const progressXpBar = document.getElementById('progress-xp-bar');
    const progressStreakLabel = document.getElementById('progress-streak-label');
    const progressTasksLabel = document.getElementById('progress-tasks-label');
    const progressTasksPct = document.getElementById('progress-tasks-pct');
    const progressTasksBar = document.getElementById('progress-tasks-bar');

    if (progressLevelLabel) progressLevelLabel.textContent = `Level ${profile.level} Scholar`;
    if (progressXpLabel) progressXpLabel.textContent = `${profile.currentXP} / ${profile.targetXP} XP`;
    const xpPct = Math.min(100, Math.round((profile.currentXP / profile.targetXP) * 100));
    if (progressXpBar) progressXpBar.style.width = `${xpPct}%`;
    if (progressStreakLabel) progressStreakLabel.textContent = `${profile.streakDays}-Day Streak`;

    let completedCount = 0;
    let totalCount = 0;
    assignments.forEach(a => {
      (a.subtasks || []).forEach(t => {
        totalCount++;
        if (t.completed) completedCount++;
      });
    });
    const tasksPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
    if (progressTasksLabel) progressTasksLabel.textContent = `${completedCount} of ${totalCount} Tasks Done`;
    if (progressTasksPct) progressTasksPct.textContent = `${tasksPct}%`;
    if (progressTasksBar) progressTasksBar.style.width = `${tasksPct}%`;

    const standupMinutes = document.getElementById('standup-minutes');
    const standupWrapTime = document.getElementById('standup-wraptime');
    if (standupMinutes) standupMinutes.textContent = `${standup.totalTonightMinutes} mins`;
    if (standupWrapTime) standupWrapTime.textContent = standup.wrapUpTime;

    const listEl = document.getElementById('priority-queue-list');
    if (!listEl) return;
    listEl.innerHTML = '';

    if (standup.tonightTasks.length === 0) {
      listEl.innerHTML = `
        <div class="text-center py-8 text-slate-500 text-xs">
          <i data-lucide="check-circle" class="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-70"></i>
          All scheduled micro-tasks for tonight are completed! Sleep well and recharge.
        </div>`;
    } else {
      standup.tonightTasks.forEach(task => {
        const item = document.createElement('div');
        item.className = 'saas-card p-3.5 flex items-center justify-between hover:border-slate-300 transition';
        item.innerHTML = `
          <div class="flex items-center space-x-3.5 flex-1 min-w-0 pr-2">
            <button class="btn-check-task w-5 h-5 rounded-md border border-slate-300 hover:border-indigo-600 flex items-center justify-center transition shrink-0 ${task.completed ? 'bg-indigo-600 border-indigo-600 text-white' : 'text-transparent'}"
              data-asg="${task.assignmentId}" data-task="${task.id}">
              <i data-lucide="check" class="w-3.5 h-3.5"></i>
            </button>
            <div class="min-w-0">
              <div class="flex items-center space-x-1.5 mb-1">
                <span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded badge-${task.subject}">${task.subject}</span>
                <span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded load-${task.cognitiveLoad}">${task.cognitiveLoad}</span>
                <span class="text-[10px] text-slate-400 font-mono">${task.durationMinutes}m • Slot: ${task.scheduledSlot || 'Tonight'}</span>
              </div>
              <h4 class="text-xs font-bold text-[#172033] truncate">${escapeHtml(task.title)}</h4>
              <p class="text-[11px] text-slate-500 truncate">${escapeHtml(task.description || '')}</p>
            </div>
          </div>
          <button class="btn-start-focus-task p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition shrink-0" title="Start Focus Sprint on this task">
            <i data-lucide="timer" class="w-4 h-4"></i>
          </button>
        `;
        listEl.appendChild(item);
      });
    }

    bindTaskCheckButtons(listEl);
    bindStartFocusButtons(listEl);
    lucide.createIcons();
  }

  // =========================================================================
  // VIEW 6: SWARM MONITOR VIEW
  // =========================================================================
  function renderSwarmView() {
    const profile = window.scholarStorage.getProfile();
    const isLiveGemini = !!profile.geminiApiKey;
    if (monitorEngineLabel) {
      monitorEngineLabel.textContent = isLiveGemini
        ? 'Engine: Google Gemini 2.5 Flash Live API'
        : 'Engine: Local Heuristic Knowledge Base (Deterministic High-School Domain Rules)';
    }
    if (telemetryFeed) {
      telemetryFeed.scrollTop = telemetryFeed.scrollHeight;
    }
  }

  // =========================================================================
  // HELPER EVENT BINDERS
  // =========================================================================
  function bindTaskCheckButtons(container) {
    container.querySelectorAll('.btn-check-task').forEach(btn => {
      btn.addEventListener('click', () => {
        const asgId = btn.getAttribute('data-asg');
        const taskId = btn.getAttribute('data-task');
        window.scholarStorage.toggleMicroTask(asgId, taskId);

        syncGamification();
        if (currentView === 'dashboard') renderDashboard();
        else if (currentView === 'assignments') renderAssignmentsView();
        else if (currentView === 'progress') renderProgressView();
        else if (currentView === 'planner') renderPlannerView();
      });
    });
  }

  function bindStartFocusButtons(container) {
    container.querySelectorAll('.btn-start-focus-task').forEach(btn => {
      btn.addEventListener('click', () => {
        switchView('pomodoro');
        resetPomodoro();
        startPomodoro();
      });
    });
  }

  // =========================================================================
  // MODALS & CONFIGURATION MANAGEMENT
  // =========================================================================
  const modalProfile = document.getElementById('modal-profile');
  const btnOpenProfile = document.getElementById('btn-open-profile');
  const formEditProfile = document.getElementById('form-edit-profile');
  const settingProfileName = document.getElementById('setting-profile-name');
  const settingProfileGrade = document.getElementById('setting-profile-grade');

  if (btnOpenProfile && modalProfile) {
    btnOpenProfile.addEventListener('click', () => {
      const profile = window.scholarStorage.getProfile();
      if (settingProfileName) settingProfileName.value = profile.name || 'Milan Arun';
      if (settingProfileGrade) settingProfileGrade.value = profile.grade || 'Junior • 6 AP/Honors';
      modalProfile.classList.remove('hidden');
      modalProfile.classList.add('flex');
      if (settingProfileName) settingProfileName.focus();
    });
  }

  if (formEditProfile && modalProfile) {
    formEditProfile.addEventListener('submit', (e) => {
      e.preventDefault();
      const newName = settingProfileName ? settingProfileName.value.trim() : '';
      const newGrade = settingProfileGrade ? settingProfileGrade.value.trim() : '';
      if (!newName) return;
      window.scholarStorage.updateProfile({
        name: newName,
        grade: newGrade || 'High School Student'
      });
      modalProfile.classList.add('hidden');
      modalProfile.classList.remove('flex');
      syncGamification();
      showToast(`Profile updated to ${newName}`, 'success');
    });
  }

  const modalSchedule = document.getElementById('modal-schedule');
  const modalSettings = document.getElementById('modal-settings');
  const btnOpenSchedule = document.getElementById('btn-open-schedule');
  const btnOpenSettings = document.getElementById('btn-open-settings');
  const btnSaveSchedule = document.getElementById('btn-save-schedule');
  const btnSaveSettings = document.getElementById('btn-save-settings');

  const settingBedtime = document.getElementById('setting-bedtime');
  const settingStartTime = document.getElementById('setting-starttime');
  const settingGeminiKey = document.getElementById('setting-gemini-key');

  if (btnOpenSchedule) {
    btnOpenSchedule.addEventListener('click', () => {
      const profile = window.scholarStorage.getProfile();
      if (settingBedtime) settingBedtime.value = profile.targetBedtime || '22:30';
      if (settingStartTime) settingStartTime.value = profile.studyStartTime || '16:00';

      if (modalSchedule) {
        modalSchedule.classList.remove('hidden');
        modalSchedule.classList.add('flex');
      }
    });
  }

  if (btnOpenSettings) {
    btnOpenSettings.addEventListener('click', () => {
      const profile = window.scholarStorage.getProfile();
      if (settingGeminiKey) settingGeminiKey.value = profile.geminiApiKey || '';

      if (modalSettings) {
        modalSettings.classList.remove('hidden');
        modalSettings.classList.add('flex');
      }
    });
  }

  document.querySelectorAll('.btn-close-modal').forEach(btn => {
    btn.addEventListener('click', () => {
      const modalId = btn.getAttribute('data-modal');
      const m = document.getElementById(modalId);
      if (m) {
        m.classList.add('hidden');
        m.classList.remove('flex');
      }
    });
  });

  if (btnSaveSchedule) {
    btnSaveSchedule.addEventListener('click', () => {
      window.scholarStorage.updateProfile({
        targetBedtime: settingBedtime.value,
        studyStartTime: settingStartTime.value
      });
      if (modalSchedule) {
        modalSchedule.classList.add('hidden');
        modalSchedule.classList.remove('flex');
      }
      syncGamification();
      if (currentView === 'planner') renderPlannerView();
      else if (currentView === 'dashboard') renderDashboard();
    });
  }

  if (btnSaveSettings) {
    btnSaveSettings.addEventListener('click', () => {
      window.scholarStorage.updateProfile({
        geminiApiKey: settingGeminiKey.value.trim()
      });
      if (modalSettings) {
        modalSettings.classList.add('hidden');
        modalSettings.classList.remove('flex');
      }
      syncGamification();
      alert('Engine settings saved. Dual engine configured.');
    });
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Initial Boot
  syncGamification();
  switchView('dashboard');
});
