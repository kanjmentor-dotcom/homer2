/**
 * ScholarFlow AI - Reactive Application Controller
 * Coordinates UI events, Swarm execution, Audio Pomodoro, Socratic Study Hall, and LocalStorage.
 */

document.addEventListener('DOMContentLoaded', () => {
  // =========================================================================
  // STATE MANAGEMENT
  // =========================================================================
  let currentFlashcardIndex = 0;
  let currentQuizIndex = 0;
  let currentSelectedAssignmentId = null;

  // Pomodoro State
  let pomodoroTimeLeft = 25 * 60; // 25 minutes
  let pomodoroInterval = null;
  let isPomodoroRunning = false;

  // DOM Elements Cache
  const streakDisplay = document.getElementById('streak-display');
  const levelDisplay = document.getElementById('level-display');
  const xpNumbers = document.getElementById('xp-numbers');
  const xpBar = document.getElementById('xp-bar');
  const bedtimeBadge = document.getElementById('bedtime-badge');

  // Node Elements for Swarm Pipeline
  const nodes = {
    architect: document.getElementById('node-architect'),
    strategist: document.getElementById('node-strategist'),
    concept_coach: document.getElementById('node-coach'),
    standup_coach: document.getElementById('node-standup')
  };

  const telemetryFeed = document.getElementById('telemetry-stream-feed');
  const btnToggleTerminal = document.getElementById('btn-toggle-terminal');
  const terminalContainer = document.getElementById('telemetry-terminal-container');
  const btnClearTelemetry = document.getElementById('btn-clear-telemetry');

  // =========================================================================
  // INITIALIZATION & GAMIFICATION SYNC
  // =========================================================================
  function syncGamification() {
    const profile = window.scholarStorage.getProfile();
    streakDisplay.textContent = `${profile.streakDays}-Day Streak`;
    levelDisplay.textContent = `Level ${profile.level} Scholar`;
    xpNumbers.textContent = `${profile.currentXP} / ${profile.targetXP} XP`;
    const pct = Math.min(100, Math.round((profile.currentXP / profile.targetXP) * 100));
    xpBar.style.width = `${pct}%`;
    bedtimeBadge.textContent = `Hard Stop: ${format12Hour(profile.targetBedtime)}`;
  }

  function format12Hour(timeStr) {
    if (!timeStr) return '10:30 PM';
    const [h, m] = timeStr.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const adjustedH = h % 12 || 12;
    return `${adjustedH}:${String(m).padStart(2, '0')} ${period}`;
  }

  // =========================================================================
  // TELEMETRY STREAM & TOPOLOGY CONTROLLER (FR-5)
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
        badge.className = 'node-badge text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-700 animate-pulse';
      } else if (event.status === 'completed') {
        node.classList.add('status-completed');
        badge.textContent = 'DONE';
        badge.className = 'node-badge text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-700';
      } else if (event.status === 'error') {
        node.classList.add('status-error');
        badge.textContent = 'ERROR';
        badge.className = 'node-badge text-[10px] font-mono px-2 py-0.5 rounded bg-red-950 text-red-400 border border-red-700';
      } else {
        badge.textContent = 'IDLE';
        badge.className = 'node-badge text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700';
      }
    }

    // 2. Append to Terminal Log
    const entry = document.createElement('div');
    entry.className = 'flex items-start space-x-2 py-0.5 border-b border-slate-900/60 font-mono text-[11px] leading-tight';

    const timeSpan = `<span class="text-slate-500 shrink-0">[${event.timestamp || new Date().toLocaleTimeString()}]</span>`;
    let agentBadge = '';
    if (event.agentId === 'architect') agentBadge = `<span class="text-cyan-400">[TaskArchitect]</span>`;
    else if (event.agentId === 'strategist') agentBadge = `<span class="text-amber-400">[TemporalStrat]</span>`;
    else if (event.agentId === 'concept_coach') agentBadge = `<span class="text-emerald-400">[ConceptCoach]</span>`;
    else if (event.agentId === 'standup_coach') agentBadge = `<span class="text-purple-400">[StandupCoach]</span>`;

    const statusBadge = event.status === 'thinking' ? '<span class="text-cyan-300">⚙ THINK</span>' :
                        event.status === 'completed' ? `<span class="text-emerald-400">✓ DONE (${event.latencyMs}ms)</span>` :
                        '<span class="text-slate-400">• IDLE</span>';

    entry.innerHTML = `${timeSpan} ${agentBadge} ${statusBadge} <span class="text-slate-200">${escapeHtml(event.thoughtSnippet)}</span>`;
    telemetryFeed.appendChild(entry);
    telemetryFeed.scrollTop = telemetryFeed.scrollHeight;
  });

  btnToggleTerminal.addEventListener('click', () => {
    terminalContainer.classList.toggle('hidden');
    btnToggleTerminal.textContent = terminalContainer.classList.contains('hidden') ? 'Show Telemetry Stream' : 'Hide Telemetry Stream';
  });

  btnClearTelemetry.addEventListener('click', () => {
    window.scholarStorage.clearTelemetry();
    telemetryFeed.innerHTML = '<div class="text-slate-500 italic">[Logs Cleared] Swarm ready for incoming tasks.</div>';
  });

  // Load existing telemetry logs on startup
  const initialLogs = window.scholarStorage.getTelemetry();
  if (initialLogs.length > 0) {
    telemetryFeed.innerHTML = '';
    initialLogs.slice(0, 15).reverse().forEach(log => {
      const entry = document.createElement('div');
      entry.className = 'flex items-start space-x-2 py-0.5 border-b border-slate-900/60 font-mono text-[11px] leading-tight';
      entry.innerHTML = `<span class="text-slate-500 shrink-0">[${log.timestamp}]</span> <span class="text-cyan-400">[${log.agentId}]</span> <span class="text-slate-200">${escapeHtml(log.thoughtSnippet)}</span>`;
      telemetryFeed.appendChild(entry);
    });
    telemetryFeed.scrollTop = telemetryFeed.scrollHeight;
  }

  // =========================================================================
  // HIGH SCHOOL PRESETS (Evaluator Testing)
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

  function updateWordCount() {
    const text = promptInput.value.trim();
    const count = text ? text.split(/\s+/).length : 0;
    wordCountDisplay.textContent = `${count} words ${count < 10 ? '(min 10 required)' : '✓ Ready'}`;
    wordCountDisplay.className = count >= 10 ? 'text-[10px] text-emerald-400 font-medium' : 'text-[10px] text-slate-400';
  }

  promptInput.addEventListener('input', updateWordCount);

  // Set default due date to 3 days from now
  const defaultDue = new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0];
  document.getElementById('input-duedate').value = defaultDue;

  // =========================================================================
  // ASSIGNMENT INGESTION & SWARM EXECUTION (FR-1 to FR-5)
  // =========================================================================
  const formIngest = document.getElementById('form-ingest');
  const btnSubmitSwarm = document.getElementById('btn-submit-swarm');

  formIngest.addEventListener('submit', async (e) => {
    e.preventDefault();

    const title = document.getElementById('input-title').value.trim();
    const subject = document.getElementById('select-subject').value;
    const dueDate = document.getElementById('input-duedate').value;
    const rawPrompt = promptInput.value.trim();

    const wordCount = rawPrompt.split(/\s+/).length;
    if (wordCount < 10) {
      alert('FR-1 Acceptance Criteria: Please provide at least 10 words in the assignment prompt or rubric for cognitive deconstruction.');
      return;
    }

    btnSubmitSwarm.disabled = true;
    btnSubmitSwarm.innerHTML = `<i data-lucide="loader" class="w-4 h-4 animate-spin"></i><span>Swarm Deconstructing...</span>`;
    lucide.createIcons();

    try {
      const result = await window.scholarSwarm.processAssignment({
        title,
        subject,
        dueDate,
        rawPrompt
      });

      // Clear input
      formIngest.reset();
      document.getElementById('input-duedate').value = defaultDue;
      updateWordCount();

      // Refresh UI components
      currentSelectedAssignmentId = result.assignment.id;
      renderAll();
      syncGamification();

      // Scroll smoothly to Standup Briefing
      document.getElementById('standup-minutes').scrollIntoView({ behavior: 'smooth' });

    } catch (err) {
      alert('Error during swarm processing: ' + err.message);
    } finally {
      btnSubmitSwarm.disabled = false;
      btnSubmitSwarm.innerHTML = `<i data-lucide="play" class="w-4 h-4 fill-white"></i><span>Deconstruct with 4-Agent Swarm</span>`;
      lucide.createIcons();
    }
  });

  // =========================================================================
  // DAILY STANDUP BRIEFING & FOCUS QUEUE (FR-4)
  // =========================================================================
  function renderDailyStandup() {
    const standup = window.scholarSwarm.runStandupCoach();
    const standupMinutesEl = document.getElementById('standup-minutes');
    const standupWrapTimeEl = document.getElementById('standup-wraptime');
    const priorityListEl = document.getElementById('priority-queue-list');

    standupMinutesEl.textContent = `${standup.totalTonightMinutes} mins`;
    standupWrapTimeEl.textContent = standup.wrapUpTime;

    priorityListEl.innerHTML = '';

    if (standup.tonightTasks.length === 0) {
      priorityListEl.innerHTML = `
        <div class="text-center py-6 text-slate-500 text-xs">
          <i data-lucide="check-circle" class="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-60"></i>
          All scheduled micro-tasks for tonight are completed! Enjoy your evening and sleep well.
        </div>`;
      lucide.createIcons();
      return;
    }

    standup.tonightTasks.forEach(task => {
      const item = document.createElement('div');
      item.className = 'flex items-center justify-between p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition group';

      const subjectBadge = `<span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded badge-${task.subject}">${task.subject}</span>`;
      const loadBadge = `<span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded load-${task.cognitiveLoad}">${task.cognitiveLoad} Energy</span>`;

      item.innerHTML = `
        <div class="flex items-center space-x-3 flex-1 min-w-0 pr-2">
          <button class="btn-check-task w-5 h-5 rounded-md border border-slate-600 hover:border-emerald-400 flex items-center justify-center transition shrink-0 ${task.completed ? 'bg-emerald-500 border-emerald-500 text-white' : 'text-transparent'}"
            data-asg="${task.assignmentId}" data-task="${task.id}">
            <i data-lucide="check" class="w-3.5 h-3.5"></i>
          </button>
          <div class="min-w-0">
            <div class="flex items-center space-x-1.5 mb-0.5">
              ${subjectBadge}
              ${loadBadge}
              <span class="text-[10px] text-slate-400 font-mono">${task.durationMinutes}m • ${task.scheduledSlot || 'Tonight'}</span>
            </div>
            <h4 class="text-xs font-semibold text-slate-200 truncate group-hover:text-cyan-300 transition">${escapeHtml(task.title)}</h4>
          </div>
        </div>
        <button class="btn-start-task-timer p-1.5 rounded-lg bg-slate-800 hover:bg-purple-600/30 text-slate-400 hover:text-purple-300 transition" title="Start Focus Sprint on this task">
          <i data-lucide="timer" class="w-4 h-4"></i>
        </button>
      `;

      priorityListEl.appendChild(item);
    });

    // Attach task toggle handlers
    priorityListEl.querySelectorAll('.btn-check-task').forEach(btn => {
      btn.addEventListener('click', () => {
        const asgId = btn.getAttribute('data-asg');
        const taskId = btn.getAttribute('data-task');
        const res = window.scholarStorage.toggleMicroTask(asgId, taskId);

        syncGamification();
        renderAll();
      });
    });

    priorityListEl.querySelectorAll('.btn-start-task-timer').forEach(btn => {
      btn.addEventListener('click', () => {
        resetPomodoro();
        startPomodoro();
      });
    });

    lucide.createIcons();
  }

  // =========================================================================
  // POMODORO TIMER & WEBAUDIO PINK NOISE (FR-4 / NFR-1)
  // =========================================================================
  const pomodoroTimerEl = document.getElementById('pomodoro-timer');
  const btnPomodoroToggle = document.getElementById('btn-pomodoro-toggle');
  const pomodoroBtnLabel = document.getElementById('pomodoro-btn-label');
  const btnPomodoroReset = document.getElementById('btn-pomodoro-reset');
  const btnToggleNoise = document.getElementById('btn-toggle-noise');
  const noiseLabel = document.getElementById('noise-label');
  const soundIndicator = document.getElementById('sound-indicator');
  const noiseVolSlider = document.getElementById('noise-vol-slider');

  function updatePomodoroDisplay() {
    const mins = Math.floor(pomodoroTimeLeft / 60);
    const secs = pomodoroTimeLeft % 60;
    pomodoroTimerEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function startPomodoro() {
    if (isPomodoroRunning) return;
    isPomodoroRunning = true;
    pomodoroBtnLabel.textContent = 'Pause Focus Sprint';
    window.scholarAudio.playBell(528, 2);

    pomodoroInterval = setInterval(() => {
      if (pomodoroTimeLeft > 0) {
        pomodoroTimeLeft--;
        updatePomodoroDisplay();
      } else {
        clearInterval(pomodoroInterval);
        isPomodoroRunning = false;
        pomodoroBtnLabel.textContent = 'Start Focus Sprint';
        window.scholarAudio.playBell(660, 3.5);
        alert('🎉 Focus Sprint Complete! Take a 5-minute Pomodoro rest before the next micro-task.');
        resetPomodoro();
      }
    }, 1000);
  }

  function pausePomodoro() {
    isPomodoroRunning = false;
    clearInterval(pomodoroInterval);
    pomodoroBtnLabel.textContent = 'Resume Focus Sprint';
  }

  function resetPomodoro() {
    pausePomodoro();
    pomodoroTimeLeft = 25 * 60;
    pomodoroBtnLabel.textContent = 'Start Focus Sprint';
    updatePomodoroDisplay();
  }

  btnPomodoroToggle.addEventListener('click', () => {
    if (isPomodoroRunning) {
      pausePomodoro();
    } else {
      startPomodoro();
    }
  });

  btnPomodoroReset.addEventListener('click', resetPomodoro);

  // Pink Noise Audio Controls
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

  noiseVolSlider.addEventListener('input', (e) => {
    window.scholarAudio.setPinkNoiseVolume(parseFloat(e.target.value));
  });

  // =========================================================================
  // SOCRATIC STUDY HALL: FLASHCARDS, QUIZZES & UNSTUCK ASSISTANT (FR-3)
  // =========================================================================
  const tabBtnFlashcards = document.getElementById('tab-btn-flashcards');
  const tabBtnQuizzes = document.getElementById('tab-btn-quizzes');
  const tabBtnUnstuck = document.getElementById('tab-btn-unstuck');

  const tabContentFlashcards = document.getElementById('tab-content-flashcards');
  const tabContentQuizzes = document.getElementById('tab-content-quizzes');
  const tabContentUnstuck = document.getElementById('tab-content-unstuck');

  function switchStudyTab(tab) {
    document.querySelectorAll('.study-tab-btn').forEach(btn => {
      btn.className = 'study-tab-btn px-3 py-1 rounded-lg font-semibold text-slate-400 hover:text-white transition';
    });
    tabContentFlashcards.classList.add('hidden');
    tabContentQuizzes.classList.add('hidden');
    tabContentUnstuck.classList.add('hidden');

    if (tab === 'flashcards') {
      tabBtnFlashcards.className = 'study-tab-btn active px-3 py-1 rounded-lg font-semibold bg-emerald-600 text-white transition';
      tabContentFlashcards.classList.remove('hidden');
    } else if (tab === 'quizzes') {
      tabBtnQuizzes.className = 'study-tab-btn active px-3 py-1 rounded-lg font-semibold bg-cyan-600 text-white transition';
      tabContentQuizzes.classList.remove('hidden');
    } else if (tab === 'unstuck') {
      tabBtnUnstuck.className = 'study-tab-btn active px-3 py-1 rounded-lg font-semibold bg-amber-600 text-white transition';
      tabContentUnstuck.classList.remove('hidden');
    }
  }

  tabBtnFlashcards.addEventListener('click', () => switchStudyTab('flashcards'));
  tabBtnQuizzes.addEventListener('click', () => switchStudyTab('quizzes'));
  tabBtnUnstuck.addEventListener('click', () => switchStudyTab('unstuck'));

  // 3D Flashcard Interaction
  const activeFlashcardEl = document.getElementById('active-flashcard');
  const cardFrontText = document.getElementById('card-front-text');
  const cardBackText = document.getElementById('card-back-text');
  const cardCounter = document.getElementById('card-counter');
  const btnPrevCard = document.getElementById('btn-prev-card');
  const btnNextCard = document.getElementById('btn-next-card');
  const btnCardMastered = document.getElementById('btn-card-mastered');
  const btnCardStruggled = document.getElementById('btn-card-struggled');

  activeFlashcardEl.addEventListener('click', (e) => {
    // Avoid flipping if user clicked on feedback buttons inside back face
    if (e.target.closest('#btn-card-mastered') || e.target.closest('#btn-card-struggled')) return;
    activeFlashcardEl.classList.toggle('is-flipped');
  });

  function getActiveFlashcards() {
    const assignments = window.scholarStorage.getAssignments();
    if (assignments.length === 0) return [];
    const asg = currentSelectedAssignmentId
      ? assignments.find(a => a.id === currentSelectedAssignmentId) || assignments[0]
      : assignments[0];
    return asg.flashcards || [];
  }

  function renderFlashcard() {
    const cards = getActiveFlashcards();
    if (cards.length === 0) {
      cardFrontText.textContent = 'No flashcards generated yet. Deconstruct an assignment with the swarm to create active recall cards!';
      cardBackText.textContent = 'Mechanistic explanations will appear here.';
      cardCounter.textContent = 'Card 0 of 0';
      return;
    }

    if (currentFlashcardIndex >= cards.length) currentFlashcardIndex = 0;
    if (currentFlashcardIndex < 0) currentFlashcardIndex = cards.length - 1;

    activeFlashcardEl.classList.remove('is-flipped');
    const currentCard = cards[currentFlashcardIndex];
    cardFrontText.textContent = currentCard.retrievalPrompt;
    cardBackText.textContent = currentCard.mechanisticExplanation;
    cardCounter.textContent = `Card ${currentFlashcardIndex + 1} of ${cards.length}`;
  }

  btnPrevCard.addEventListener('click', (e) => {
    e.stopPropagation();
    currentFlashcardIndex--;
    renderFlashcard();
  });

  btnNextCard.addEventListener('click', (e) => {
    e.stopPropagation();
    currentFlashcardIndex++;
    renderFlashcard();
  });

  btnCardMastered.addEventListener('click', (e) => {
    e.stopPropagation();
    window.scholarAudio.playTaskComplete();
    currentFlashcardIndex++;
    renderFlashcard();
  });

  btnCardStruggled.addEventListener('click', (e) => {
    e.stopPropagation();
    activeFlashcardEl.classList.remove('is-flipped');
  });

  // Diagnostic Mastery Quiz
  const quizQuestionText = document.getElementById('quiz-question-text');
  const quizQuestionCounter = document.getElementById('quiz-question-counter');
  const quizOptionsContainer = document.getElementById('quiz-options-container');
  const quizFeedbackBox = document.getElementById('quiz-feedback-box');

  function getActiveQuizzes() {
    const assignments = window.scholarStorage.getAssignments();
    if (assignments.length === 0) return [];
    const asg = currentSelectedAssignmentId
      ? assignments.find(a => a.id === currentSelectedAssignmentId) || assignments[0]
      : assignments[0];
    return asg.quizzes || [];
  }

  function renderQuiz() {
    const quizzes = getActiveQuizzes();
    quizFeedbackBox.classList.add('hidden');
    quizFeedbackBox.innerHTML = '';

    if (quizzes.length === 0) {
      quizQuestionText.textContent = 'No diagnostic quizzes generated yet. Submit an assignment to test your retrieval!';
      quizQuestionCounter.textContent = 'Q 0 of 0';
      quizOptionsContainer.innerHTML = '';
      return;
    }

    if (currentQuizIndex >= quizzes.length) currentQuizIndex = 0;
    const q = quizzes[currentQuizIndex];

    quizQuestionCounter.textContent = `Q ${currentQuizIndex + 1} of ${quizzes.length}`;
    quizQuestionText.textContent = q.question;
    quizOptionsContainer.innerHTML = '';

    q.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.className = 'w-full text-left p-3 rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-xs text-slate-200 transition flex items-start space-x-2';
      btn.innerHTML = `
        <span class="w-5 h-5 rounded-md bg-slate-800 font-bold text-slate-400 flex items-center justify-center shrink-0 text-[11px]">${String.fromCharCode(65 + idx)}</span>
        <span class="flex-1">${escapeHtml(opt)}</span>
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
      : isCorrect ? 'Correct! Strong pedagogical retrieval.' : 'Incorrect option.';

    quizFeedbackBox.classList.remove('hidden', 'bg-emerald-950/40', 'border-emerald-600/40', 'text-emerald-300', 'bg-red-950/40', 'border-red-600/40', 'text-red-300');

    if (isCorrect) {
      quizFeedbackBox.classList.add('bg-emerald-950/40', 'border-emerald-600/40', 'text-emerald-300');
      btn.classList.add('border-emerald-500', 'bg-emerald-950/30');
      window.scholarAudio.playTaskComplete();
    } else {
      quizFeedbackBox.classList.add('bg-red-950/40', 'border-red-600/40', 'text-red-300');
      btn.classList.add('border-red-500', 'bg-red-950/30');
    }

    quizFeedbackBox.innerHTML = `
      <div class="font-bold mb-1">${isCorrect ? '✓ Correct Diagnostic Retrieval' : '⚠️ Pedagogical Misconception Identified'}</div>
      <div>${escapeHtml(feedback)}</div>
    `;
  }

  // Socratic Unstuck Assistant Chat
  const formSocraticChat = document.getElementById('form-socratic-chat');
  const inputSocraticMsg = document.getElementById('input-socratic-msg');
  const socraticChatHistory = document.getElementById('socratic-chat-history');

  formSocraticChat.addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = inputSocraticMsg.value.trim();
    if (!query) return;

    // Append Student Query
    const studentBubble = document.createElement('div');
    studentBubble.className = 'chat-bubble-student p-3 rounded-xl max-w-[90%] ml-auto text-right text-xs space-y-1';
    studentBubble.innerHTML = `
      <div class="text-slate-400 font-bold text-[10px]">You (Student)</div>
      <p class="text-slate-100">${escapeHtml(query)}</p>
    `;
    socraticChatHistory.appendChild(studentBubble);
    inputSocraticMsg.value = '';
    socraticChatHistory.scrollTop = socraticChatHistory.scrollHeight;

    // Append Thinking bubble
    const thinkingBubble = document.createElement('div');
    thinkingBubble.className = 'chat-bubble-agent p-3 rounded-xl max-w-[90%] space-y-1 text-slate-400 italic text-[11px]';
    thinkingBubble.innerHTML = `Socratic Coach reflecting on pedagogical framework...`;
    socraticChatHistory.appendChild(thinkingBubble);
    socraticChatHistory.scrollTop = socraticChatHistory.scrollHeight;

    const assignments = window.scholarStorage.getAssignments();
    const currentAsg = currentSelectedAssignmentId
      ? assignments.find(a => a.id === currentSelectedAssignmentId) || assignments[0]
      : (assignments[0] || { title: 'General Homework', subject: 'general' });

    const coachResp = await window.scholarSwarm.askSocraticCoach(query, currentAsg);

    thinkingBubble.remove();

    const agentBubble = document.createElement('div');
    agentBubble.className = 'chat-bubble-agent p-3 rounded-xl max-w-[90%] space-y-1.5 text-xs';
    
    // Markdown-like render for linebreaks and bold
    const formattedReply = coachResp.reply
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n\n/g, '<br><br>')
      .replace(/\n/g, '<br>');

    agentBubble.innerHTML = `
      <div class="flex items-center space-x-1.5 text-cyan-400 font-bold text-[11px]">
        <i data-lucide="bot" class="w-3.5 h-3.5"></i>
        <span>Socratic Concept Coach</span>
      </div>
      <div class="text-slate-200 leading-relaxed">${formattedReply}</div>
    `;

    socraticChatHistory.appendChild(agentBubble);
    lucide.createIcons();
    socraticChatHistory.scrollTop = socraticChatHistory.scrollHeight;
  });

  // =========================================================================
  // TEMPORAL CALENDAR & BEDTIME BOUNDARY VISUALIZER (FR-2)
  // =========================================================================
  function renderCalendar() {
    const calendarDaysContainer = document.getElementById('calendar-days-container');
    const assignments = window.scholarStorage.getAssignments();
    const constraints = window.scholarStorage.getConstraints();
    const profile = window.scholarStorage.getProfile();

    calendarDaysContainer.innerHTML = '';

    // Generate upcoming 4 calendar days
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let dayOffset = 0; dayOffset < 4; dayOffset++) {
      const date = new Date(today.getTime() + dayOffset * 86400000);
      const dateStr = date.toISOString().split('T')[0];
      const dayOfWeek = date.getDay();
      const dayName = date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

      // Gather extracurricular commitments for this day of week
      const dayEC = constraints.filter(c => c.dayOfWeek === dayOfWeek);

      // Gather subtasks scheduled on this date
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
      dayCard.className = 'p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2';

      let ecTags = dayEC.map(c => `
        <span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] bg-slate-800 border border-slate-700 text-slate-300">
          <i data-lucide="activity" class="w-3 h-3 text-amber-400 mr-1"></i>
          ${c.name} (${c.startTime}-${c.endTime})
        </span>
      `).join('');

      let taskBars = '';
      if (scheduledTasks.length === 0) {
        taskBars = `<div class="text-[11px] text-slate-500 italic py-1">No homework micro-tasks scheduled. Free study or rest window!</div>`;
      } else {
        taskBars = scheduledTasks.map(t => `
          <div class="flex items-center justify-between p-2 rounded-lg bg-slate-950/70 border border-slate-800 text-xs">
            <div class="flex items-center space-x-2 truncate">
              <span class="w-2 h-2 rounded-full ${t.completed ? 'bg-emerald-400' : 'bg-cyan-400'}"></span>
              <span class="font-medium text-slate-200 truncate ${t.completed ? 'line-through text-slate-500' : ''}">${escapeHtml(t.title)}</span>
              <span class="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded load-${t.cognitiveLoad}">${t.cognitiveLoad}</span>
            </div>
            <div class="text-[10px] text-slate-400 font-mono shrink-0 ml-2">
              ${t.scheduledSlot || `${t.durationMinutes}m`}
            </div>
          </div>
        `).join('');
      }

      dayCard.innerHTML = `
        <div class="flex items-center justify-between pb-1.5 border-b border-slate-800/60">
          <div class="flex items-center space-x-2">
            <span class="text-xs font-bold text-slate-200">${dayName}</span>
            ${dayOffset === 0 ? '<span class="text-[10px] bg-cyan-950 text-cyan-400 px-1.5 py-0.2 rounded border border-cyan-800/60 font-semibold">Today</span>' : ''}
          </div>
          <div class="text-[10px] text-amber-400 flex items-center space-x-1">
            <i data-lucide="shield-check" class="w-3 h-3"></i>
            <span>Bedtime hard stop: ${format12Hour(profile.targetBedtime)}</span>
          </div>
        </div>
        ${dayEC.length > 0 ? `<div class="flex flex-wrap gap-1">${ecTags}</div>` : ''}
        <div class="space-y-1.5">${taskBars}</div>
      `;

      calendarDaysContainer.appendChild(dayCard);
    }

    lucide.createIcons();
  }

  // =========================================================================
  // ASSIGNMENTS ACCORDION & PEDAGOGICAL PITFALLS
  // =========================================================================
  function renderAssignments() {
    const listEl = document.getElementById('assignments-accordion-list');
    const countEl = document.getElementById('total-assignments-count');
    const assignments = window.scholarStorage.getAssignments();

    countEl.textContent = `${assignments.length} Coursework Items`;
    listEl.innerHTML = '';

    if (assignments.length === 0) {
      listEl.innerHTML = `<div class="text-center py-6 text-slate-500 text-xs">No active assignments. Submit one or select a high school preset!</div>`;
      return;
    }

    assignments.forEach(asg => {
      const isSelected = asg.id === currentSelectedAssignmentId;
      const completedTasks = (asg.subtasks || []).filter(t => t.completed).length;
      const totalTasks = (asg.subtasks || []).length;
      const pct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

      const card = document.createElement('div');
      card.className = `rounded-xl p-4 bg-slate-900/90 border transition ${isSelected ? 'border-cyan-500/60 shadow-lg shadow-cyan-950/20' : 'border-slate-800'}`;

      let pitfallsHtml = '';
      if (asg.pitfalls && asg.pitfalls.length > 0) {
        pitfallsHtml = `
          <div class="mt-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs space-y-1.5">
            <div class="flex items-center space-x-1.5 text-amber-400 font-bold text-[11px]">
              <i data-lucide="alert-triangle" class="w-3.5 h-3.5"></i>
              <span>Pedagogical Pitfalls & Traps to Avoid (Task Architect)</span>
            </div>
            ${asg.pitfalls.map(p => `
              <div class="text-[11px] text-slate-300">
                <span class="text-amber-300 font-semibold">• Trap:</span> ${escapeHtml(p.trap)}
                <div class="text-slate-400 pl-3">↳ <em>Mitigation:</em> ${escapeHtml(p.mitigation)}</div>
              </div>
            `).join('')}
          </div>
        `;
      }

      card.innerHTML = `
        <div class="flex items-start justify-between cursor-pointer assignment-header" data-id="${asg.id}">
          <div class="space-y-1">
            <div class="flex items-center space-x-2">
              <span class="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded badge-${asg.subject}">${asg.subject}</span>
              <span class="text-xs font-bold text-slate-100">${escapeHtml(asg.title)}</span>
              ${asg.status === 'completed' ? '<span class="text-[10px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded font-bold">COMPLETED</span>' : ''}
            </div>
            <p class="text-[11px] text-slate-400 line-clamp-1">${escapeHtml(asg.rawPrompt)}</p>
          </div>
          <div class="text-right shrink-0 ml-3">
            <span class="text-[11px] font-mono font-bold text-cyan-400">${completedTasks}/${totalTasks} Tasks</span>
            <div class="text-[10px] text-slate-500">Due: ${asg.dueDate}</div>
          </div>
        </div>

        <div class="w-full bg-slate-800 rounded-full h-1.5 my-2 overflow-hidden">
          <div class="bg-cyan-500 h-1.5 rounded-full transition-all" style="width: ${pct}%"></div>
        </div>

        ${pitfallsHtml}

        <div class="flex items-center justify-between pt-3 mt-2 border-t border-slate-800/60 text-xs">
          <button class="btn-select-for-study text-cyan-400 hover:text-cyan-300 font-semibold text-[11px] flex items-center space-x-1" data-id="${asg.id}">
            <i data-lucide="book-open-check" class="w-3.5 h-3.5"></i>
            <span>Load in Socratic Study Hall</span>
          </button>
          <button class="btn-delete-asg text-slate-500 hover:text-red-400 transition text-[11px]" data-id="${asg.id}">
            Delete
          </button>
        </div>
      `;

      card.querySelector('.btn-select-for-study').addEventListener('click', () => {
        currentSelectedAssignmentId = asg.id;
        currentFlashcardIndex = 0;
        currentQuizIndex = 0;
        renderFlashcard();
        renderQuiz();
        renderAssignments();
        document.getElementById('tab-btn-flashcards').scrollIntoView({ behavior: 'smooth' });
      });

      card.querySelector('.btn-delete-asg').addEventListener('click', () => {
        if (confirm(`Delete assignment "${asg.title}"?`)) {
          window.scholarStorage.deleteAssignment(asg.id);
          renderAll();
        }
      });

      listEl.appendChild(card);
    });

    lucide.createIcons();
  }

  // =========================================================================
  // MODALS & SETTINGS MANAGEMENT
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
  const extracurricularsList = document.getElementById('extracurriculars-list');

  btnOpenSchedule.addEventListener('click', () => {
    const profile = window.scholarStorage.getProfile();
    const constraints = window.scholarStorage.getConstraints();
    settingBedtime.value = profile.targetBedtime || '22:30';
    settingStartTime.value = profile.studyStartTime || '16:00';

    extracurricularsList.innerHTML = constraints.map(c => `
      <div class="flex items-center justify-between p-1.5 rounded bg-slate-900 border border-slate-800 text-[11px]">
        <span><strong>${c.name}</strong> (${c.startTime} - ${c.endTime})</span>
        <span class="text-slate-500 font-mono text-[10px]">Day ${c.dayOfWeek}</span>
      </div>
    `).join('');

    modalSchedule.classList.remove('hidden');
    modalSchedule.classList.add('flex');
  });

  btnOpenSettings.addEventListener('click', () => {
    const profile = window.scholarStorage.getProfile();
    settingGeminiKey.value = profile.geminiApiKey || '';
    modalSettings.classList.remove('hidden');
    modalSettings.classList.add('flex');
  });

  document.querySelectorAll('.btn-close-modal').forEach(btn => {
    btn.addEventListener('click', () => {
      const modalId = btn.getAttribute('data-modal');
      const m = document.getElementById(modalId);
      m.classList.add('hidden');
      m.classList.remove('flex');
    });
  });

  btnSaveSchedule.addEventListener('click', () => {
    window.scholarStorage.updateProfile({
      targetBedtime: settingBedtime.value,
      studyStartTime: settingStartTime.value
    });
    modalSchedule.classList.add('hidden');
    modalSchedule.classList.remove('flex');
    syncGamification();
    renderCalendar();
  });

  btnSaveSettings.addEventListener('click', () => {
    window.scholarStorage.updateProfile({
      geminiApiKey: settingGeminiKey.value.trim()
    });
    modalSettings.classList.add('hidden');
    modalSettings.classList.remove('flex');
    alert('Settings saved. Dual engine will prioritize Gemini API when key is active, or use the intelligent offline heuristic engine.');
  });

  // =========================================================================
  // GLOBAL RENDER REFRESH
  // =========================================================================
  function renderAll() {
    syncGamification();
    renderDailyStandup();
    renderFlashcard();
    renderQuiz();
    renderCalendar();
    renderAssignments();
    lucide.createIcons();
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

  // Initial render
  renderAll();
});
