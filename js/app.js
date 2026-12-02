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
    planner: 'Study Planner & Bedtime Defense',
    quizzes: 'Practice Quizzes & Socratic Tutor',
    progress: 'My Progress & Focus Timer',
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
  function syncGamification() {
    const profile = window.scholarStorage.getProfile();
    const assignments = window.scholarStorage.getAssignments();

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
      topEngineBadge.textContent = isLiveGemini ? 'Engine: Gemini 2.5 Flash' : 'Engine: Local Heuristic';
    }
    if (monitorEngineLabel) {
      monitorEngineLabel.textContent = isLiveGemini
        ? 'Engine: Google Gemini 2.5 Flash Live API'
        : 'Engine: Local Heuristic Knowledge Base (Deterministic High-School Domain Rules)';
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

  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-preset');
      const p = PRESET_DATA[key];
      if (p) {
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
      wordCountDisplay.textContent = `${count} words ${count < 10 ? '(min 10 required)' : '✓ Valid Scope'}`;
      wordCountDisplay.className = count >= 10 ? 'text-[10px] text-emerald-700 font-semibold' : 'text-[10px] text-slate-400';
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
      const rawPrompt = promptInput.value.trim();

      const wordCount = rawPrompt.split(/\s+/).length;
      if (wordCount < 10) {
        ingestAlert.className = 'p-3 rounded-lg border bg-rose-50 border-rose-200 text-rose-800 text-xs block';
        ingestAlert.innerHTML = '⚠️ <strong>FR-1 Requirement:</strong> Prompt must contain at least 10 words for accurate cognitive load deconstruction.';
        return;
      }

      btnSubmitSwarm.disabled = true;
      btnSubmitSwarm.innerHTML = `<i data-lucide="loader" class="w-4 h-4 animate-spin"></i><span>4-Agent Swarm Deconstructing...</span>`;
      ingestAlert.className = 'p-3 rounded-lg border bg-indigo-50 border-indigo-100 text-indigo-900 text-xs block';
      ingestAlert.innerHTML = '⚙️ <strong>Swarm Pipeline Active:</strong> Task Architect analyzing demands -> Temporal Strategist scheduling around extracurriculars -> Concept Coach synthesizing recall assets...';
      lucide.createIcons();

      try {
        const result = await window.scholarSwarm.processAssignment({
          title,
          subject,
          dueDate,
          rawPrompt
        });

        formIngest.reset();
        document.getElementById('input-duedate').value = defaultDue;
        updateWordCount();

        ingestAlert.className = 'p-3 rounded-lg border bg-emerald-50 border-emerald-200 text-emerald-800 text-xs block';
        ingestAlert.innerHTML = `✓ <strong>Success:</strong> Deconstructed "${escapeHtml(result.assignment.title)}" into ${result.assignment.subtasks.length} sequenced micro-tasks (${result.assignment.totalEstimatedMinutes}m total). All scheduled before bedtime!`;

        currentSelectedAssignmentId = result.assignment.id;
        syncGamification();
        renderAssignmentsView();

      } catch (err) {
        ingestAlert.className = 'p-3 rounded-lg border bg-rose-50 border-rose-200 text-rose-800 text-xs block';
        ingestAlert.innerHTML = `⚠️ <strong>Error during swarm execution:</strong> ${escapeHtml(err.message)}`;
      } finally {
        btnSubmitSwarm.disabled = false;
        btnSubmitSwarm.innerHTML = `<i data-lucide="play" class="w-4 h-4 fill-white"></i><span>Deconstruct into Micro-Tasks with Swarm</span>`;
        lucide.createIcons();
      }
    });
  }

  function renderAssignmentsView() {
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

      card.querySelector('.btn-select-for-study').addEventListener('click', () => {
        currentSelectedAssignmentId = asg.id;
        currentQuizIndex = 0;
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

  if (btnAddEc && modalAddEc) {
    btnAddEc.addEventListener('click', () => {
      modalAddEc.classList.remove('hidden');
      modalAddEc.classList.add('flex');
    });
  }

  if (formAddEc) {
    formAddEc.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('ec-name').value.trim();
      const dayOfWeek = parseInt(document.getElementById('ec-day').value, 10);
      const startTime = document.getElementById('ec-start').value;
      const endTime = document.getElementById('ec-end').value;
      const category = document.getElementById('ec-cat').value;

      window.scholarStorage.addConstraint({ name, dayOfWeek, startTime, endTime, category });
      modalAddEc.classList.add('hidden');
      modalAddEc.classList.remove('flex');
      formAddEc.reset();
      renderPlannerView();
    });
  }

  if (btnEditBedtimePlanner) {
    btnEditBedtimePlanner.addEventListener('click', () => {
      document.getElementById('btn-open-schedule').click();
    });
  }

  function renderPlannerView() {
    const profile = window.scholarStorage.getProfile();
    const constraints = window.scholarStorage.getConstraints();
    const assignments = window.scholarStorage.getAssignments();

    const plannerBedtimeText = document.getElementById('planner-bedtime-text');
    if (plannerBedtimeText) {
      plannerBedtimeText.textContent = format12Hour(profile.targetBedtime);
    }

    const ecGrid = document.getElementById('planner-extracurriculars-grid');
    if (ecGrid) {
      ecGrid.innerHTML = '';
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

      constraints.forEach(c => {
        const card = document.createElement('div');
        card.className = 'p-3 rounded-lg bg-white border border-slate-200 flex items-center justify-between shadow-xs';
        card.innerHTML = `
          <div>
            <div class="flex items-center space-x-1.5 mb-0.5">
              <span class="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 border border-slate-200">${dayNames[c.dayOfWeek]}</span>
              <span class="text-[10px] font-bold text-amber-700">${c.category || 'Routine'}</span>
            </div>
            <div class="text-xs font-bold text-[#172033]">${escapeHtml(c.name)}</div>
            <div class="text-[10px] text-slate-500 font-mono">${c.startTime} - ${c.endTime}</div>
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

    const calContainer = document.getElementById('calendar-days-container');
    if (calContainer) {
      calContainer.innerHTML = '';
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      for (let dayOffset = 0; dayOffset < 5; dayOffset++) {
        const date = new Date(today.getTime() + dayOffset * 86400000);
        const dateStr = date.toISOString().split('T')[0];
        const dayOfWeek = date.getDay();
        const dayName = date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

        const dayEC = constraints.filter(c => c.dayOfWeek === dayOfWeek);

        const scheduledTasks = [];
        assignments.forEach(asg => {
          if (asg.subtasks) {
            asg.subtasks.forEach(t => {
              if (t.scheduledDate === dateStr) {
                scheduledTasks.push({ ...t, subject: asg.subject, assignmentTitle: asg.title });
              }
            });
          }
        });

        const dayCard = document.createElement('div');
        dayCard.className = 'p-4 rounded-xl bg-white border border-slate-200 space-y-2.5 shadow-xs';

        let ecTags = dayEC.map(c => `
          <span class="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] bg-white border border-slate-200 text-slate-700">
            <i data-lucide="activity" class="w-3 h-3 text-amber-500 mr-1"></i>
            ${escapeHtml(c.name)} (${c.startTime}–${c.endTime})
          </span>
        `).join('');

        let taskBars = '';
        if (scheduledTasks.length === 0) {
          taskBars = `<div class="text-[11px] text-slate-400 italic py-1">No homework scheduled. Free study / restful evening.</div>`;
        } else {
          taskBars = scheduledTasks.map(t => `
            <div class="flex items-center justify-between p-2.5 rounded-lg bg-white border border-slate-200 text-xs shadow-sm">
              <div class="flex items-center space-x-2.5 truncate">
                <span class="w-2.5 h-2.5 rounded-full ${t.completed ? 'bg-emerald-500' : 'bg-indigo-600'} shrink-0"></span>
                <span class="font-medium text-slate-800 truncate ${t.completed ? 'line-through text-slate-400' : ''}">${escapeHtml(t.title)}</span>
                <span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded load-${t.cognitiveLoad}">${t.cognitiveLoad}</span>
              </div>
              <div class="text-[10px] text-slate-400 font-mono shrink-0 ml-2">
                ${t.scheduledSlot || `${t.durationMinutes}m`}
              </div>
            </div>
          `).join('');
        }

        dayCard.innerHTML = `
          <div class="flex items-center justify-between pb-2 border-b border-slate-200">
            <div class="flex items-center space-x-2">
              <span class="text-xs font-bold text-slate-800">${dayName}</span>
              ${dayOffset === 0 ? '<span class="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-100 font-semibold">Today</span>' : ''}
            </div>
            <div class="text-[11px] text-amber-800 flex items-center space-x-1 font-medium">
              <i data-lucide="moon" class="w-3.5 h-3.5 text-amber-500"></i>
              <span>Hard Stop: ${format12Hour(profile.targetBedtime)}</span>
            </div>
          </div>
          ${dayEC.length > 0 ? `<div class="flex flex-wrap gap-1.5">${ecTags}</div>` : ''}
          <div class="space-y-1.5">${taskBars}</div>
        `;

        calContainer.appendChild(dayCard);
      }
    }

    // Update plain-language scheduling summary
    const plainSummaryEl = document.getElementById('planner-plain-summary');
    if (plainSummaryEl) {
      let totalRemaining = 0;
      assignments.forEach(a => {
        (a.subtasks || []).forEach(t => { if (!t.completed) totalRemaining++; });
      });
      plainSummaryEl.textContent = `Plain-English Summary: Your ${totalRemaining} remaining study task${totalRemaining === 1 ? '' : 's'} ${totalRemaining === 1 ? 'is' : 'are'} spread around ${constraints.length} weekly activities, placing harder work earlier and stopping strictly before ${format12Hour(profile.targetBedtime)}.`;
    }

    lucide.createIcons();
  }

  // =========================================================================
  // VIEW 2: TOPIC + USER-NOTES 3D FLASHCARD GENERATOR & STUDY STUDIO
  // =========================================================================
  const formGenerateFlashcards = document.getElementById('form-generate-flashcards');
  const fcGenSubject = document.getElementById('fc-gen-subject');
  const fcGenTopic = document.getElementById('fc-gen-topic');
  const fcGenDetails = document.getElementById('fc-gen-details');
  const fcGenCount = document.getElementById('fc-gen-count');
  const fcGenDifficulty = document.getElementById('fc-gen-difficulty');
  const btnGenerateFlashcards = document.getElementById('btn-generate-flashcards');
  const btnFcTryExample = document.getElementById('btn-fc-try-example');
  const fcGenAlert = document.getElementById('fc-gen-alert');
  const fcGenEngineHint = document.getElementById('fc-gen-engine-hint');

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
  const cardCounter = document.getElementById('card-counter');
  const cardMasteryBadge = document.getElementById('card-mastery-badge');
  const btnPrevCard = document.getElementById('btn-prev-card');
  const btnNextCard = document.getElementById('btn-next-card');
  const btnCardMastered = document.getElementById('btn-card-mastered');
  const btnCardStruggled = document.getElementById('btn-card-struggled');

  const subjectDisplayNames = {
    bio: 'Biology',
    history: 'History',
    apush: 'History',
    math: 'Mathematics',
    lit: 'Literature',
    chem: 'Chemistry',
    general: 'Other'
  };

  if (btnFcTryExample) {
    btnFcTryExample.addEventListener('click', () => {
      if (fcGenSubject) fcGenSubject.value = 'bio';
      if (fcGenTopic) fcGenTopic.value = 'Photosynthesis';
      if (fcGenDetails) {
        fcGenDetails.value =
          'Light-dependent reactions: Occur in the thylakoid membrane of chloroplasts; absorb sunlight and split water (photolysis) to release O2 and produce ATP and NADPH.\n' +
          'Photosystem II: Uses light energy to excite electrons and replaces them by splitting H2O molecules.\n' +
          'Chemiosmosis: Protons build up in the thylakoid lumen and flow through ATP synthase to generate ATP.\n' +
          'Calvin Cycle: Takes place in the stroma; uses ATP and NADPH from the light reactions to fix CO2 into G3P sugar.\n' +
          'Rubisco: The enzyme that catalyzes carbon fixation by attaching CO2 to 5-carbon RuBP.';
      }
      if (fcGenCount) fcGenCount.value = '5';
      if (fcGenDifficulty) fcGenDifficulty.value = 'Intermediate';
      if (fcGenTopic) fcGenTopic.focus();
    });
  }

  if (formGenerateFlashcards) {
    formGenerateFlashcards.addEventListener('submit', async (e) => {
      e.preventDefault();
      const subject = fcGenSubject ? fcGenSubject.value : 'general';
      const topic = fcGenTopic ? fcGenTopic.value.trim() : '';
      const details = fcGenDetails ? fcGenDetails.value.trim() : '';
      const count = fcGenCount ? parseInt(fcGenCount.value, 10) : 10;
      const difficulty = fcGenDifficulty ? fcGenDifficulty.value : 'Intermediate';

      if (!topic) {
        if (fcGenAlert) {
          fcGenAlert.className = 'p-3 rounded-lg border text-xs bg-rose-50 border-rose-200 text-rose-800';
          fcGenAlert.textContent = 'Please enter a topic name (for example: Photosynthesis, Civil War, or Mitosis).';
          fcGenAlert.classList.remove('hidden');
        }
        return;
      }

      if (btnGenerateFlashcards) {
        btnGenerateFlashcards.disabled = true;
        btnGenerateFlashcards.innerHTML = `<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i><span>Building ${count} 3D Flashcards...</span>`;
        lucide.createIcons();
      }
      if (fcGenAlert) fcGenAlert.classList.add('hidden');

      try {
        const newSet = await window.scholarSwarm.generateTopicFlashcards({
          subject,
          topic,
          details,
          count,
          difficulty
        });

        currentFlashcardSetId = newSet.id;
        currentFlashcardIndex = 0;
        flashcardSessionDone = false;

        syncGamification();
        renderFlashcardsView();

        if (fcGenAlert) {
          const isGemini = (newSet.engineType || '').includes('Gemini');
          fcGenAlert.className = 'p-3 rounded-lg border text-xs bg-emerald-50 border-emerald-200 text-emerald-800';
          fcGenAlert.textContent = `✓ Created "${newSet.title}" with ${newSet.cards.length} 3D flashcards (${isGemini ? 'Live Gemini AI' : 'Offline Study Engine'}${details ? ' from your notes' : ''}). Scroll down to study!`;
          fcGenAlert.classList.remove('hidden');
        }

        const studyStudio = document.getElementById('fc-study-studio');
        if (studyStudio) studyStudio.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (err) {
        if (fcGenAlert) {
          fcGenAlert.className = 'p-3 rounded-lg border text-xs bg-rose-50 border-rose-200 text-rose-800';
          fcGenAlert.textContent = 'Could not generate flashcards right now. Please check your topic and try again.';
          fcGenAlert.classList.remove('hidden');
        }
      } finally {
        if (btnGenerateFlashcards) {
          btnGenerateFlashcards.disabled = false;
          btnGenerateFlashcards.innerHTML = `<i data-lucide="sparkles" class="w-4 h-4"></i><span>Generate Flashcards</span>`;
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
    if (fcSetsCount) fcSetsCount.textContent = `${sets.length} Set${sets.length === 1 ? '' : 's'}`;
    fcSavedSetsList.innerHTML = '';

    sets.forEach(set => {
      const isSelected = set.id === currentFlashcardSetId;
      const masteredCount = (set.cards || []).filter(c => (c.masteryLevel || 0) > 0).length;
      const total = (set.cards || []).length;
      const subLabel = subjectDisplayNames[set.subject] || 'Study Set';

      const item = document.createElement('div');
      item.className = `p-3 rounded-xl border transition cursor-pointer flex items-center justify-between gap-2 ${
        isSelected
          ? 'bg-indigo-50/70 border-indigo-400 ring-1 ring-indigo-300'
          : 'bg-white border-slate-200 hover:border-indigo-300 hover:bg-slate-50/60'
      }`;

      item.innerHTML = `
        <div class="min-w-0 flex-1">
          <div class="flex items-center space-x-1.5 mb-1">
            <span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded badge-${set.subject || 'general'}">${escapeHtml(subLabel)}</span>
            <span class="text-[10px] text-slate-400 font-mono">${total} cards • ${escapeHtml(set.difficulty || 'Intermediate')}</span>
          </div>
          <div class="text-xs font-bold text-[#172033] truncate">${escapeHtml(set.title)}</div>
          <div class="text-[10px] text-emerald-700 font-medium mt-0.5">${masteredCount}/${total} mastered</div>
        </div>
        <button class="btn-delete-fcset p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition shrink-0" title="Delete Set" data-id="${set.id}">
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
        if (confirm(`Delete flashcard set "${set.title}"?`)) {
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
      if (cardFrontText) cardFrontText.textContent = 'Create a flashcard set above to begin studying!';
      if (cardBackText) cardBackText.textContent = 'Your explanations will appear here.';
      if (cardCounter) cardCounter.textContent = 'Card 0 of 0';
      if (cardMasteryBadge) cardMasteryBadge.textContent = 'Mastered: 0 / 0';
      if (fcProgressBar) fcProgressBar.style.width = '0%';
      return;
    }

    const cards = activeSet.cards;
    const total = cards.length;
    const masteredCount = cards.filter(c => (c.masteryLevel || 0) > 0).length;

    // Header metadata
    const subLabel = subjectDisplayNames[activeSet.subject] || 'Other';
    if (fcActiveSubjectBadge) {
      fcActiveSubjectBadge.textContent = subLabel;
      fcActiveSubjectBadge.className = `text-[10px] uppercase font-bold px-2 py-0.5 rounded badge-${activeSet.subject || 'general'}`;
    }
    if (fcActiveSetTitle) fcActiveSetTitle.textContent = activeSet.title;
    if (fcActiveDifficultyBadge) fcActiveDifficultyBadge.textContent = activeSet.difficulty || 'Intermediate';
    if (fcActiveEngineBadge) {
      const isLive = (activeSet.engineType || '').includes('Gemini');
      fcActiveEngineBadge.textContent = isLive ? 'Live Gemini AI' : 'Offline Study Engine';
      fcActiveEngineBadge.className = isLive
        ? 'inline-flex items-center px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-semibold text-[10px]'
        : 'inline-flex items-center px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100 font-medium text-[10px]';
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
    if (cardFrontText) cardFrontText.textContent = currentCard.retrievalPrompt;
    if (cardBackText) cardBackText.textContent = currentCard.mechanisticExplanation;
    if (cardCounter) cardCounter.textContent = `Card ${currentFlashcardIndex + 1} of ${total}`;

    const pct = Math.round(((currentFlashcardIndex + 1) / total) * 100);
    if (fcProgressBar) fcProgressBar.style.width = `${pct}%`;

    if (btnPrevCard) btnPrevCard.disabled = currentFlashcardIndex === 0;
  }

  function renderFlashcardsView() {
    const profile = window.scholarStorage.getProfile();
    if (fcGenEngineHint) {
      fcGenEngineHint.textContent = profile.geminiApiKey ? 'Mode: Live Gemini AI' : 'Mode: Offline Study Engine';
    }
    getActiveFlashcardSet();
    renderSavedFlashcardSets();
    renderFlashcard();
    lucide.createIcons();
  }

  if (activeFlashcardEl) {
    activeFlashcardEl.addEventListener('click', () => {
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
      currentQuizIndex = 0;
      renderQuiz();
    });
  }

  // Diagnostic Mastery Quiz
  const quizQuestionText = document.getElementById('quiz-question-text');
  const quizQuestionCounter = document.getElementById('quiz-question-counter');
  const quizOptionsContainer = document.getElementById('quiz-options-container');
  const quizFeedbackBox = document.getElementById('quiz-feedback-box');

  function getActiveQuizzes() {
    const assignments = window.scholarStorage.getAssignments();
    if (assignments.length === 0) return [];
    const asg = assignments.find(a => a.id === currentSelectedAssignmentId) || assignments[0];
    return asg.quizzes || [];
  }

  function renderQuiz() {
    const quizzes = getActiveQuizzes();
    if (quizFeedbackBox) {
      quizFeedbackBox.classList.add('hidden');
      quizFeedbackBox.innerHTML = '';
    }

    if (quizzes.length === 0) {
      if (quizQuestionText) quizQuestionText.textContent = 'No diagnostic quizzes generated for this assignment yet.';
      if (quizQuestionCounter) quizQuestionCounter.textContent = 'Question 0 of 0';
      if (quizOptionsContainer) quizOptionsContainer.innerHTML = '';
      return;
    }

    if (currentQuizIndex >= quizzes.length) currentQuizIndex = 0;
    const q = quizzes[currentQuizIndex];

    if (quizQuestionCounter) quizQuestionCounter.textContent = `Question ${currentQuizIndex + 1} of ${quizzes.length}`;
    if (quizQuestionText) quizQuestionText.textContent = q.question;
    if (!quizOptionsContainer) return;
    quizOptionsContainer.innerHTML = '';

    q.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.className = 'w-full text-left p-3.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-xs text-[#172033] font-medium transition flex items-start space-x-2.5 shadow-xs';
      btn.innerHTML = `
        <span class="w-5 h-5 rounded bg-slate-100 font-bold text-slate-700 flex items-center justify-center shrink-0 text-[11px] border border-slate-200">${String.fromCharCode(65 + idx)}</span>
        <span class="flex-1 leading-relaxed">${escapeHtml(opt)}</span>
      `;

      btn.addEventListener('click', () => {
        handleQuizAnswer(q, idx, btn);
      });

      quizOptionsContainer.appendChild(btn);
    });
  }

  function handleQuizAnswer(q, selectedIdx, btn) {
    const isCorrect = selectedIdx === q.correctIndex;
    const feedback = q.feedbackMap && q.feedbackMap[selectedIdx]
      ? q.feedbackMap[selectedIdx]
      : isCorrect ? 'Correct! Robust pedagogical retrieval.' : 'Incorrect option.';

    if (!quizFeedbackBox) return;
    quizFeedbackBox.classList.remove('hidden', 'bg-emerald-50', 'border-emerald-200', 'text-emerald-900', 'bg-rose-50', 'border-rose-200', 'text-rose-900');

    if (isCorrect) {
      quizFeedbackBox.classList.add('bg-emerald-50', 'border-emerald-200', 'text-emerald-900');
      btn.classList.add('border-emerald-500', 'bg-emerald-50/50');
      window.scholarAudio.playTaskComplete();
    } else {
      quizFeedbackBox.classList.add('bg-rose-50', 'border-rose-200', 'text-rose-900');
      btn.classList.add('border-rose-400', 'bg-rose-50/50');
    }

    quizFeedbackBox.innerHTML = `
      <div class="font-bold mb-1 text-xs">${isCorrect ? '✓ Correct Diagnostic Retrieval' : '⚠️ Pedagogical Misconception Identified'}</div>
      <div class="text-[11px] leading-relaxed">${escapeHtml(feedback)}</div>
    `;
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

  function startPomodoro() {
    if (isPomodoroRunning) return;
    isPomodoroRunning = true;
    if (pomodoroBtnLabel) {
      pomodoroBtnLabel.textContent = pomodoroMode === 'focus' ? 'Pause Focus Sprint' : 'Pause Break';
    }
    
    if (pomodoroMode === 'focus') {
      window.scholarAudio.playBell(528, 2.0);
    } else {
      window.scholarAudio.playBreakBell();
    }

    pomodoroInterval = setInterval(() => {
      if (pomodoroTimeLeft > 0) {
        pomodoroTimeLeft--;
        updatePomodoroDisplay();
      } else {
        clearInterval(pomodoroInterval);
        isPomodoroRunning = false;
        
        if (pomodoroMode === 'focus') {
          window.scholarAudio.playBell(660, 3.5);
          alert('🎉 Focus Sprint Complete! Taking a 5-minute break to restore attention.');
          setPomodoroMode('break');
          startPomodoro();
        } else {
          window.scholarAudio.playBreakBell();
          alert('⏰ Break concluded! Ready to begin the next scheduled micro-task.');
          setPomodoroMode('focus');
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
        window.scholarAudio.stopPinkNoise();
        noiseLabel.textContent = 'Play Pink Noise';
        soundIndicator.classList.add('hidden');
        soundIndicator.classList.remove('flex');
      } else {
        const vol = parseFloat(noiseVolSlider.value);
        window.scholarAudio.startPinkNoise(vol);
        noiseLabel.textContent = 'Stop Pink Noise';
        soundIndicator.classList.remove('hidden');
        soundIndicator.classList.add('flex');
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
        switchView('progress');
        resetPomodoro();
        startPomodoro();
      });
    });
  }

  // =========================================================================
  // MODALS & CONFIGURATION MANAGEMENT
  // =========================================================================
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
