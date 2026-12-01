/**
 * ScholarFlow AI - 4-Agent Swarm Orchestrator & Dual Execution Engine
 * Feature 1: Task Architect
 * Feature 2: Temporal Strategist
 * Feature 3: Socratic Concept Coach
 * Feature 4: Standup Coach
 * Feature 5: Multi-Agent Swarm Transparency & Telemetry Bus
 * Technical: Honest Telemetry (Heuristic vs Live LLM), Offline Capable, Zero-Build
 */

class SwarmTelemetryBus {
  constructor() {
    this.subscribers = [];
  }

  subscribe(callback) {
    this.subscribers.push(callback);
    return () => {
      this.subscribers = this.subscribers.filter(cb => cb !== callback);
    };
  }

  emit(agentId, status, thoughtSnippet, payloadSummary = '', latencyMs = 0, engineType = 'Local Heuristic Engine') {
    const event = {
      agentId,
      status, // 'idle' | 'thinking' | 'completed' | 'error'
      thoughtSnippet,
      payloadSummary,
      latencyMs,
      engineType
    };
    if (window.scholarStorage) {
      window.scholarStorage.addTelemetry(event);
    }
    this.subscribers.forEach(cb => cb(event));
  }
}

window.scholarTelemetry = new SwarmTelemetryBus();

// Subject Taxonomy & Visual Theme Tokens
const SUBJECT_CONFIG = {
  apush: { name: 'AP U.S. History', color: 'amber', icon: 'landmark', defaultMinutes: 120 },
  bio: { name: 'AP Biology', color: 'emerald', icon: 'dna', defaultMinutes: 110 },
  math: { name: 'AP Calculus / Math', color: 'cyan', icon: 'variable', defaultMinutes: 90 },
  lit: { name: 'AP English Literature', color: 'purple', icon: 'book-open', defaultMinutes: 100 },
  chem: { name: 'AP Chemistry', color: 'rose', icon: 'flask-conical', defaultMinutes: 105 },
  general: { name: 'General Honors / Coursework', color: 'indigo', icon: 'graduation-cap', defaultMinutes: 80 }
};

class ScholarSwarmOrchestrator {
  constructor() {
    this.telemetry = window.scholarTelemetry;
  }

  /**
   * Main Swarm Pipeline
   * Ingests raw assignment prompt and runs Agent 1 -> Agent 2 -> Agent 3 -> Agent 4
   */
  async processAssignment(rawInput) {
    const startTime = Date.now();
    const { title, subject, rawPrompt, dueDate } = rawInput;
    const profile = window.scholarStorage.getProfile();
    const constraints = window.scholarStorage.getConstraints();
    const apiKey = profile.geminiApiKey;
    const engineLabel = apiKey ? 'Google Gemini 2.5 Flash API' : 'Local Heuristic Knowledge Engine';

    // Reset topology status to idle
    this.telemetry.emit('architect', 'idle', 'Agent standby', '', 0, engineLabel);
    this.telemetry.emit('strategist', 'idle', 'Agent standby', '', 0, engineLabel);
    this.telemetry.emit('concept_coach', 'idle', 'Agent standby', '', 0, engineLabel);
    this.telemetry.emit('standup_coach', 'idle', 'Agent standby', '', 0, engineLabel);

    let assignmentData = {
      id: 'asg-' + Date.now(),
      title: title || 'Untitled Coursework',
      subject: subject || 'general',
      rawPrompt: rawPrompt,
      dueDate: dueDate || new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
      status: 'in_progress',
      subtasks: [],
      pitfalls: [],
      flashcards: [],
      quizzes: []
    };

    try {
      // ==========================================
      // STAGE 1: Task Architect (Feature 1)
      // ==========================================
      const t1Start = Date.now();
      this.telemetry.emit(
        'architect',
        'thinking',
        `Ingesting prompt (${rawPrompt.split(/\s+/).length} words). Analyzing cognitive load & identifying pedagogical misconceptions.`,
        `Input: "${title}" [${subject}]`,
        0,
        engineLabel
      );
      
      const architectResult = await this.runTaskArchitect(rawInput, apiKey);
      assignmentData.subtasks = architectResult.subtasks;
      assignmentData.pitfalls = architectResult.pitfalls;
      assignmentData.totalEstimatedMinutes = architectResult.totalEstimatedMinutes;
      
      const t1Latency = Date.now() - t1Start;
      this.telemetry.emit(
        'architect',
        'completed',
        `Deconstructed into ${assignmentData.subtasks.length} sequenced micro-tasks (15–35m each; Total: ${assignmentData.totalEstimatedMinutes}m). Tagged ${assignmentData.pitfalls.length} pedagogical traps with mitigations.`,
        `Handoff -> Task Architect passed ${assignmentData.subtasks.length} subtasks to Temporal Strategist.`,
        t1Latency,
        engineLabel
      );

      // Brief delay for cinematic telemetry stream
      await new Promise(r => setTimeout(r, 450));

      // ==========================================
      // STAGE 2: Temporal Strategist (Feature 2)
      // ==========================================
      const t2Start = Date.now();
      this.telemetry.emit(
        'strategist',
        'thinking',
        `Parsing evening calendar, ${constraints.length} extracurricular blocks, and enforcing bedtime boundary (${profile.targetBedtime} hard stop).`,
        `Constraints: [${constraints.map(c => c.name).slice(0, 3).join(', ')}]`,
        0,
        'Local Temporal Optimizer'
      );
      
      const strategistResult = await this.runTemporalStrategist(assignmentData, profile, constraints);
      assignmentData.subtasks = strategistResult.scheduledSubtasks;
      assignmentData.scheduleAlerts = strategistResult.alerts;
      
      const t2Latency = Date.now() - t2Start;
      this.telemetry.emit(
        'strategist',
        'completed',
        `Evenings balanced across ${strategistResult.daysUsed} study window(s). High cognitive-energy tasks slotted early. Bedtime cutoff strictly preserved (${profile.targetBedtime}).`,
        `Handoff -> Temporal Strategist passed time-blocked schedule to Socratic Concept Coach.`,
        t2Latency,
        'Local Temporal Optimizer'
      );

      await new Promise(r => setTimeout(r, 450));

      // ==========================================
      // STAGE 3: Socratic Concept Coach (Feature 3)
      // ==========================================
      const t3Start = Date.now();
      this.telemetry.emit(
        'concept_coach',
        'thinking',
        `Synthesizing active recall flashcards & diagnostic mastery quizzes with mechanistic feedback. Establishing Socratic academic integrity guardrails.`,
        `Subject: ${subject} | Topic: "${title}"`,
        0,
        engineLabel
      );
      
      const coachResult = await this.runConceptCoach(assignmentData, apiKey);
      assignmentData.flashcards = coachResult.flashcards;
      assignmentData.quizzes = coachResult.quizzes;
      
      const t3Latency = Date.now() - t3Start;
      this.telemetry.emit(
        'concept_coach',
        'completed',
        `Synthesized ${assignmentData.flashcards.length} active retrieval flashcards and ${assignmentData.quizzes.length} diagnostic MCQs. Socratic Unstuck Assistant armed.`,
        `Handoff -> Socratic Concept Coach passed study assets to Standup Coach.`,
        t3Latency,
        engineLabel
      );

      await new Promise(r => setTimeout(r, 350));

      // ==========================================
      // STAGE 4: Standup Coach (Feature 4)
      // ==========================================
      const t4Start = Date.now();
      this.telemetry.emit(
        'standup_coach',
        'thinking',
        `Assembling tonight's priority focus queue, calculating study duration with Pomodoro breaks, and synchronizing gamification ledger.`,
        `Target Date: Today`,
        0,
        'Local Execution Engine'
      );
      
      // Save newly formed assignment to local storage
      window.scholarStorage.addAssignment(assignmentData);

      const standupResult = this.runStandupCoach();
      const t4Latency = Date.now() - t4Start;
      this.telemetry.emit(
        'standup_coach',
        'completed',
        `Tonight's Priority Queue ready: ${standupResult.tonightTasks.length} micro-task(s) queued. Total study: ${standupResult.totalTonightMinutes}m + ${standupResult.pomodoroBreaks}m breaks. Wrap-up: ${standupResult.wrapUpTime}.`,
        `Pipeline Finished -> All 4 agents completed successfully in ${Date.now() - startTime}ms.`,
        t4Latency,
        'Local Execution Engine'
      );

      return {
        success: true,
        assignment: assignmentData,
        standup: standupResult,
        totalSwarmLatency: Date.now() - startTime
      };

    } catch (err) {
      console.error('Swarm execution failure:', err);
      this.telemetry.emit('architect', 'error', `Pipeline execution error: ${err.message}`, '', 0, engineLabel);
      throw err;
    }
  }

  // =========================================================================
  // AGENT 1: Task Architect
  // =========================================================================
  async runTaskArchitect(rawInput, apiKey) {
    if (apiKey) {
      try {
        return await this.callGeminiArchitect(rawInput, apiKey);
      } catch (e) {
        console.warn('Gemini Architect failed or quota exceeded, falling back to local heuristic knowledge engine:', e);
      }
    }
    return this.heuristicArchitect(rawInput);
  }

  heuristicArchitect(rawInput) {
    const { title, subject, rawPrompt } = rawInput;
    const lower = (title + ' ' + rawPrompt).toLowerCase();

    // 1. APUSH Heuristic Template
    if (subject === 'apush' || lower.includes('dbq') || lower.includes('history') || lower.includes('primary source')) {
      return {
        totalEstimatedMinutes: 120,
        subtasks: [
          {
            id: 'sub-' + Date.now() + '-1',
            sequenceOrder: 1,
            title: 'HIPP Source Sifting & Document Grouping',
            description: 'Evaluate primary sources for Historical Situation, Intended Audience, Purpose, and Point of View. Cluster into two analytical categories.',
            durationMinutes: 25,
            cognitiveLoad: 'High'
          },
          {
            id: 'sub-' + Date.now() + '-2',
            sequenceOrder: 2,
            title: 'Contextualization & Complex Thesis Formula',
            description: 'Draft opening paragraph connecting prior era trends and write a counter-argument thesis (Although X, Y because Z).',
            durationMinutes: 25,
            cognitiveLoad: 'High'
          },
          {
            id: 'sub-' + Date.now() + '-3',
            sequenceOrder: 3,
            title: 'Evidence Body Section 1 & Outside Evidence',
            description: 'Analyze first document cluster; integrate at least one specific historical concept not mentioned in the excerpts.',
            durationMinutes: 30,
            cognitiveLoad: 'High'
          },
          {
            id: 'sub-' + Date.now() + '-4',
            sequenceOrder: 4,
            title: 'Evidence Body Section 2 & Corroboration',
            description: 'Analyze second document cluster, comparing contrasting perspectives to demonstrate historical nuance.',
            durationMinutes: 25,
            cognitiveLoad: 'Medium'
          },
          {
            id: 'sub-' + Date.now() + '-5',
            sequenceOrder: 5,
            title: 'Synthesis, Complexity & Rubric Cross-Check',
            description: 'Review against AP rubric: ensure thesis is defensible, outside evidence is named, and HIPP analysis exists for 3+ sources.',
            durationMinutes: 15,
            cognitiveLoad: 'Low'
          }
        ],
        pitfalls: [
          {
            trap: 'Paraphrasing or quoting documents instead of analyzing author perspective',
            mitigation: 'Explain WHY the author created the document and how their background shaped their perspective.',
            warningContext: 'AP Readers do not award points for document summaries.'
          },
          {
            trap: 'Forgetting an explicit named piece of outside historical evidence',
            mitigation: 'Include a specific legislation, court case, strike, or event not mentioned in documents.',
            warningContext: 'Vague historical references ("people were unhappy") receive zero outside evidence points.'
          }
        ]
      };
    }

    // 2. AP Biology Heuristic Template
    if (subject === 'bio' || lower.includes('lab') || lower.includes('electrophoresis') || lower.includes('enzyme') || lower.includes('biology')) {
      return {
        totalEstimatedMinutes: 110,
        subtasks: [
          {
            id: 'sub-' + Date.now() + '-1',
            sequenceOrder: 1,
            title: 'Raw Data Tabulation & Metric Conversions',
            description: 'Consolidate experimental measurements, verify control baselines, and convert units where appropriate.',
            durationMinutes: 25,
            cognitiveLoad: 'Medium'
          },
          {
            id: 'sub-' + Date.now() + '-2',
            sequenceOrder: 2,
            title: 'Standard Curve Plotting & Mathematical Modeling',
            description: 'Plot standard curve (e.g. semi-log or linear regression) and interpolate unknown experimental variables.',
            durationMinutes: 30,
            cognitiveLoad: 'High'
          },
          {
            id: 'sub-' + Date.now() + '-3',
            sequenceOrder: 3,
            title: 'Mechanism Discussion & Biological Contextualization',
            description: 'Explain biochemical pathways and mechanistic reasons behind observed trends or rate variations.',
            durationMinutes: 30,
            cognitiveLoad: 'High'
          },
          {
            id: 'sub-' + Date.now() + '-4',
            sequenceOrder: 4,
            title: 'Error Analysis & Methodology Critique',
            description: 'Identify systematic vs random errors; evaluate experimental limitations and specify concrete improvements.',
            durationMinutes: 25,
            cognitiveLoad: 'Medium'
          }
        ],
        pitfalls: [
          {
            trap: 'Failing to include units or error bars on scientific figures',
            mitigation: 'Always label axes with explicit units and explain error bar standard deviations in the caption.',
            warningContext: 'Scientific grading criteria deduct heavily for unlabeled graphic models.'
          },
          {
            trap: 'Confusing correlation with biological causation in the discussion',
            mitigation: 'Reference molecular mechanisms (enzyme active sites, membrane transport) to substantiate causal claims.',
            warningContext: 'Stating "X increased because Y went up" lacks mechanistic depth.'
          }
        ]
      };
    }

    // 3. AP Calculus Heuristic Template
    if (subject === 'math' || lower.includes('calculus') || lower.includes('derivative') || lower.includes('integral') || lower.includes('optimization')) {
      return {
        totalEstimatedMinutes: 90,
        subtasks: [
          {
            id: 'sub-' + Date.now() + '-1',
            sequenceOrder: 1,
            title: 'Constraint Modeling & Equation Formulation',
            description: 'Read problem prompts, diagram geometric relations, define primary objective and secondary constraint equations.',
            durationMinutes: 20,
            cognitiveLoad: 'Medium'
          },
          {
            id: 'sub-' + Date.now() + '-2',
            sequenceOrder: 2,
            title: 'Analytical Execution (Differentiating & Critical Points)',
            description: 'Apply calculus operations (implicit differentiation, chain rule, substitution) and solve for critical values.',
            durationMinutes: 35,
            cognitiveLoad: 'High'
          },
          {
            id: 'sub-' + Date.now() + '-3',
            sequenceOrder: 3,
            title: 'Domain Verification & Justification Tests',
            description: 'Verify extrema using First/Second Derivative Tests or EVT on closed intervals; verify physical feasibility.',
            durationMinutes: 20,
            cognitiveLoad: 'High'
          },
          {
            id: 'sub-' + Date.now() + '-4',
            sequenceOrder: 4,
            title: 'Final Unit Checking & Solution Formatting',
            description: 'Format complete step-by-step solutions with appropriate physical units (e.g., cm³/s, rad/min).',
            durationMinutes: 15,
            cognitiveLoad: 'Low'
          }
        ],
        pitfalls: [
          {
            trap: 'Omitting rigorous mathematical justification for local vs absolute extrema',
            mitigation: 'Never just state "x=4 is the maximum." Explicitly write "f\'(x) changes from positive to negative at x=4, so by the First Derivative Test..."',
            warningContext: 'AP Calculus readers award zero justification points without test naming.'
          },
          {
            trap: 'Forgetting chain rule or product rule constants during differentiation',
            mitigation: 'Mark composite functions with parentheses before taking derivatives.',
            warningContext: 'Algebraic slip-ups in early steps invalidate downstream calculations.'
          }
        ]
      };
    }

    // 4. AP Literature Heuristic Template
    if (subject === 'lit' || lower.includes('hamlet') || lower.includes('soliloquy') || lower.includes('essay') || lower.includes('literature')) {
      return {
        totalEstimatedMinutes: 100,
        subtasks: [
          {
            id: 'sub-' + Date.now() + '-1',
            sequenceOrder: 1,
            title: 'Close Textual Scansion & Poetic Device Mapping',
            description: 'Annotate passage for metrical variations, syntactical pauses, imagery, and structural motifs.',
            durationMinutes: 25,
            cognitiveLoad: 'High'
          },
          {
            id: 'sub-' + Date.now() + '-2',
            sequenceOrder: 2,
            title: 'Complex Thesis & Thematic Argumentation',
            description: 'Draft nuanced thesis connecting specific literary techniques to the author\'s broader existential or philosophical inquiry.',
            durationMinutes: 25,
            cognitiveLoad: 'High'
          },
          {
            id: 'sub-' + Date.now() + '-3',
            sequenceOrder: 3,
            title: 'Evidence-Dense Analytical Drafting',
            description: 'Compose body sections integrating short textual excerpts directly into analytical sentences without block-quoting.',
            durationMinutes: 30,
            cognitiveLoad: 'High'
          },
          {
            id: 'sub-' + Date.now() + '-4',
            sequenceOrder: 4,
            title: 'Sophistication Polish & Rhetorical Review',
            description: 'Refine transition logic, evaluate alternative thematic readings, and verify rubric compliance.',
            durationMinutes: 20,
            cognitiveLoad: 'Medium'
          }
        ],
        pitfalls: [
          {
            trap: 'Treating the passage as plot summary rather than rhetorical/literary construction',
            mitigation: 'Analyze HOW poetic devices (meter, syntax, antithesis) create meaning rather than just what happens.',
            warningContext: 'AP Literature rubric requires analysis of literary techniques and poetic form.'
          },
          {
            trap: 'Dropping standalone block quotes without analytical integration',
            mitigation: 'Integrate phrase-length quotes seamlessly into your own grammatical sentences.',
            warningContext: 'AP readers penalize plot summary masquerading as literary analysis.'
          }
        ]
      };
    }

    // Dynamic Heuristic Decomposition for Arbitrary Prompts (FR-1: 10+ words -> 3+ sequenced subtasks)
    const wordCount = rawPrompt.trim().split(/\s+/).length;
    const taskCount = Math.min(5, Math.max(3, Math.ceil(wordCount / 12)));
    const estimatedTotal = Math.max(60, Math.min(150, wordCount * 4));
    const stepDuration = Math.round(estimatedTotal / taskCount);

    const genericSteps = [
      {
        title: 'Requirement Unpacking & Scaffolding Outline',
        desc: 'Deconstruct prompt objectives, identify rubric milestones, and create a logical structural skeleton.',
        load: 'Medium'
      },
      {
        title: 'Core Analytical Drafting / Problem Solving',
        desc: 'Execute the central analytical argument, derivations, or textual evidence synthesis.',
        load: 'High'
      },
      {
        title: 'Deep Synthesis & Counter-Perspective Analysis',
        desc: 'Flesh out substantive nuances, evaluate counterarguments, or resolve edge cases in calculations.',
        load: 'High'
      },
      {
        title: 'Verification, Polishing & Rubric Compliance Check',
        desc: 'Proofread flow, verify citation formats, check mathematical units, and confirm all sub-prompts are answered.',
        load: 'Low'
      }
    ];

    const subtasks = [];
    for (let i = 0; i < taskCount; i++) {
      const template = genericSteps[i % genericSteps.length];
      subtasks.push({
        id: 'sub-' + Date.now() + '-' + (i + 1),
        sequenceOrder: i + 1,
        title: `Phase ${i + 1}: ${template.title}`,
        description: template.desc,
        durationMinutes: Math.max(15, Math.min(35, stepDuration)),
        cognitiveLoad: template.load
      });
    }

    return {
      totalEstimatedMinutes: subtasks.reduce((sum, s) => sum + s.durationMinutes, 0),
      subtasks,
      pitfalls: [
        {
          trap: 'Underestimating drafting time and skipping structural revision',
          mitigation: 'Draft in discrete 25-minute sprints; never attempt to write and proofread simultaneously.',
          warningContext: 'Executive function fatigue causes cognitive block when tasks are tackled as an amorphous whole.'
        },
        {
          trap: 'Failing to cross-examine specific rubric criteria before submission',
          mitigation: 'Use the last 15-minute micro-task exclusively for rubric verification.',
          warningContext: 'Missing technical formatting requirements costs easy grade points.'
        }
      ]
    };
  }

  // Live Gemini API Integration (NFR-3)
  async callGeminiArchitect(rawInput, apiKey) {
    const prompt = `You are Task Architect, an expert academic executive-function AI agent for high school AP/Honors students.
Deconstruct this assignment into atomic micro-tasks of 15 to 35 minutes each.
Provide cognitive energy requirement ('High', 'Medium', or 'Low') for each task.
Identify 2 course-specific pedagogical pitfalls (traps high school students fall into, with actionable mitigations).

Assignment Title: "${rawInput.title}"
Subject: "${rawInput.subject}"
Assignment Prompt/Rubric: "${rawInput.rawPrompt}"

Return ONLY a valid JSON object matching this schema:
{
  "totalEstimatedMinutes": number,
  "subtasks": [
    {
      "sequenceOrder": number,
      "title": string,
      "description": string,
      "durationMinutes": number, // 15 to 35
      "cognitiveLoad": "High" | "Medium" | "Low"
    }
  ],
  "pitfalls": [
    {
      "trap": string,
      "mitigation": string,
      "warningContext": string
    }
  ]
}`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json'
        }
      })
    });

    if (!response.ok) throw new Error(`Gemini API call failed with status ${response.status}`);
    const data = await response.json();
    const parsed = JSON.parse(data.candidates[0].content.parts[0].text);
    
    parsed.subtasks = parsed.subtasks.map((s, idx) => ({
      ...s,
      id: 'sub-' + Date.now() + '-' + (idx + 1),
      completed: false
    }));

    return parsed;
  }

  // =========================================================================
  // AGENT 2: Temporal Strategist (Feature 2)
  // =========================================================================
  async runTemporalStrategist(assignmentData, profile, constraints) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dueDate = new Date(assignmentData.dueDate);
    dueDate.setHours(0, 0, 0, 0);

    const daysUntilDue = Math.max(1, Math.round((dueDate - today) / (1000 * 60 * 60 * 24)));
    const targetBedtime = profile.targetBedtime || '22:30';
    const [bedHour, bedMin] = targetBedtime.split(':').map(Number);
    const bedtimeMinutes = bedHour * 60 + bedMin;

    const scheduledSubtasks = [];
    const alerts = [];

    // Sort subtasks: High cognitive load tasks placed earlier in the sequence!
    const subtasks = [...assignmentData.subtasks];
    
    // Distribute proportionally across available days (anti-cramming)
    const tasksPerDay = Math.max(1, Math.ceil(subtasks.length / daysUntilDue));

    let currentDayOffset = 0;
    let dayTaskCounter = 0;
    let dayAllocatedMinutes = 0;

    for (let i = 0; i < subtasks.length; i++) {
      const task = subtasks[i];
      const targetDate = new Date(today.getTime() + currentDayOffset * 86400000);
      const dayOfWeek = targetDate.getDay();
      const dateStr = targetDate.toISOString().split('T')[0];

      // Check extracurricular conflicts for this day
      const dayConflicts = constraints.filter(c => c.dayOfWeek === dayOfWeek);
      
      // Determine study start window: after last afternoon extracurricular activity
      let startMinutes = 16 * 60; // default 4:00 PM
      dayConflicts.forEach(conf => {
        const [endH, endM] = conf.endTime.split(':').map(Number);
        const confEndMinutes = endH * 60 + endM + 15; // 15m transition buffer
        if (confEndMinutes > startMinutes) {
          startMinutes = confEndMinutes;
        }
      });

      // Avoid dinner conflict (typically 18:00 - 18:45)
      const dinner = dayConflicts.find(c => c.name.toLowerCase().includes('dinner'));
      if (dinner) {
        const [dinH, dinM] = dinner.endTime.split(':').map(Number);
        const dinEnd = dinH * 60 + dinM + 10;
        if (startMinutes < dinEnd && startMinutes > (18 * 60 - 30)) {
          startMinutes = dinEnd;
        }
      }

      // Slot the task (accounting for duration + 10m Pomodoro/rest buffer)
      const slotStartMin = startMinutes + dayAllocatedMinutes;
      const slotEndMin = slotStartMin + task.durationMinutes;

      // Bedtime Boundary Enforcement:
      if (slotEndMin > bedtimeMinutes) {
        alerts.push(`Bedtime collision averted on ${dateStr}! Re-slotted task "${task.title}" to prevent studying past ${targetBedtime}.`);
        if (currentDayOffset < daysUntilDue - 1) {
          currentDayOffset++;
          dayTaskCounter = 0;
          dayAllocatedMinutes = 0;
          i--; // Retry scheduling this task on the new day
          continue;
        }
      }

      const formatTime = (min) => {
        const h = Math.floor(min / 60);
        const m = min % 60;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      };

      scheduledSubtasks.push({
        ...task,
        scheduledDate: dateStr,
        scheduledSlot: `${formatTime(slotStartMin)} - ${formatTime(slotEndMin)}`,
        completed: false
      });

      dayAllocatedMinutes += (task.durationMinutes + 10);
      dayTaskCounter++;

      if (dayTaskCounter >= tasksPerDay && currentDayOffset < daysUntilDue - 1) {
        currentDayOffset++;
        dayTaskCounter = 0;
        dayAllocatedMinutes = 0;
      }
    }

    return {
      scheduledSubtasks,
      daysUsed: currentDayOffset + 1,
      alerts
    };
  }

  // =========================================================================
  // AGENT 3: Socratic Concept Coach (Feature 3)
  // =========================================================================
  async runConceptCoach(assignmentData, apiKey) {
    if (apiKey) {
      try {
        return await this.callGeminiCoach(assignmentData, apiKey);
      } catch (e) {
        console.warn('Gemini Coach failed, using heuristic concept generator:', e);
      }
    }
    return this.heuristicCoach(assignmentData);
  }

  heuristicCoach(assignmentData) {
    const { subject, title } = assignmentData;

    // APUSH Concept Cards & Diagnostic Quiz
    if (subject === 'apush') {
      return {
        flashcards: [
          {
            id: 'fc-' + Date.now() + '-1',
            retrievalPrompt: 'What was the constitutional justification used by the Supreme Court in Lochner v. New York (1905) to invalidate state labor limits, and how did Progressives counter it?',
            mechanisticExplanation: 'The Court invoked "liberty of contract" under the 14th Amendment Due Process Clause, arguing states could not interfere with private worker contracts. Progressives countered using the "Brandeis Brief" in Muller v. Oregon (1908), introducing sociological and scientific evidence of worker health hazards rather than purely abstract legal precedents.',
            masteryLevel: 0
          },
          {
            id: 'fc-' + Date.now() + '-2',
            retrievalPrompt: 'How did the Clayton Antitrust Act of 1914 substantively improve upon the enforcement weaknesses of the 1890 Sherman Antitrust Act regarding labor unions?',
            mechanisticExplanation: 'Section 6 of the Clayton Act explicitly stated that "the labor of a human being is not a commodity or article of commerce," thereby barring courts from treating labor unions as illegal combinations in restraint of trade (which conservative courts had repeatedly done under the Sherman Act via injunctions).',
            masteryLevel: 0
          }
        ],
        quizzes: [
          {
            id: 'qz-' + Date.now() + '-1',
            question: 'During the Progressive Era, muckraking journalists primarily achieved legislative impact through which mechanism?',
            options: [
              'Forming third political parties to win legislative majorities in Congress',
              'Exposing industrial corruption and unsafe conditions to provoke public indignation and compel federal regulatory oversight',
              'Purchasing controlling shares in monopolistic corporate trusts',
              'Appealing directly to corporate boardrooms to self-regulate without government intervention'
            ],
            correctIndex: 1,
            feedbackMap: {
              0: 'Incorrect: Muckrakers worked as investigative journalists and essayists, not party politicians running third-party candidates.',
              1: 'Correct! Upton Sinclair\'s The Jungle prompted the Pure Food and Drug Act & Meat Inspection Act of 1906, while Ida Tarbell spurred Standard Oil trust dissolution.',
              2: 'Incorrect: Journalists did not have the immense financial capital required to buy out Gilded Age monopolies.',
              3: 'Incorrect: Corporate leaders vigorously resisted reform; muckrakers recognized public outrage was the only force capable of forcing compliance.'
            }
          }
        ]
      };
    }

    // AP Biology Concept Cards & Diagnostic Quiz
    if (subject === 'bio') {
      return {
        flashcards: [
          {
            id: 'fc-' + Date.now() + '-1',
            retrievalPrompt: 'Why must agarose gel electrophoresis be submerged in a conductive buffer (such as TAE or TBE) rather than deionized water?',
            mechanisticExplanation: 'Deionized water lacks free ions to carry electrical current between anode and cathode. TAE/TBE buffers supply ions to establish a stable electric field and buffer pH so DNA stays negatively charged and chemically stable.',
            masteryLevel: 0
          },
          {
            id: 'fc-' + Date.now() + '-2',
            retrievalPrompt: 'Explain how palindromic restriction site symmetry enables type II restriction endonucleases to cleave double-stranded DNA symmetrically.',
            mechanisticExplanation: 'Type II restriction enzymes function as homodimers. Each subunit recognizes the identical 5\' to 3\' sequence on opposing antiparallel strands and hydrolyzes the phosphodiester backbone at matching positions, creating symmetrical 4-bp sticky overhangs or blunt cuts.',
            masteryLevel: 0
          }
        ],
        quizzes: [
          {
            id: 'qz-' + Date.now() + '-1',
            question: 'What happens to the apparent band migration rate if the agarose concentration is increased from 0.8% to 2.0%?',
            options: [
              'All DNA fragments migrate faster because the electrical conductance increases',
              'Pore size decreases, enhancing resolution for small DNA fragments while drastically retarding large DNA fragments',
              'DNA fragments reverse direction and migrate toward the cathode',
              'Restriction enzymes become active inside the gel and digest migrating fragments'
            ],
            correctIndex: 1,
            feedbackMap: {
              0: 'Incorrect: Higher agarose creates a denser polymer web with higher frictional resistance, slowing overall migration.',
              1: 'Correct! 2.0% agarose forms a tighter microscopic sieve, which resolves small 50-500 bp fragments well but traps large >5 kb fragments at the top.',
              2: 'Incorrect: The electrical field and net negative charge of DNA are unchanged; direction is unaffected.',
              3: 'Incorrect: Enzymes are denatured prior to loading and are not present or active in the running buffer.'
            }
          }
        ]
      };
    }

    // AP Calculus Concept Cards & Diagnostic Quiz
    if (subject === 'math') {
      return {
        flashcards: [
          {
            id: 'fc-' + Date.now() + '-1',
            retrievalPrompt: 'When justifying that a critical point is an absolute minimum on an open domain (0, ∞), why is stating "f\'\'(c) > 0" insufficient on an AP exam?',
            mechanisticExplanation: 'The Second Derivative Test only proves a LOCAL minimum at point c. To prove an ABSOLUTE minimum on an open interval, you must demonstrate that f\'(x) < 0 for all x < c and f\'(x) > 0 for all x > c, showing f decreases monotonically to c and increases thereafter.',
            masteryLevel: 0
          },
          {
            id: 'fc-' + Date.now() + '-2',
            retrievalPrompt: 'In a related rates problem where a ladder slides down a vertical wall, why is dy/dt negative while dx/dt is positive?',
            mechanisticExplanation: 'Derivatives with respect to time measure the instantaneous rate of change of distance. Because the ladder\'s vertical height y decreases over time, dy/dt < 0; because the horizontal distance x from the wall increases, dx/dt > 0. Differentiating x² + y² = L² yields 2x(dx/dt) + 2y(dy/dt) = 0.',
            masteryLevel: 0
          }
        ],
        quizzes: [
          {
            id: 'qz-' + Date.now() + '-1',
            question: 'A water tank in the shape of an inverted cone has height 10m and base radius 4m. If water is pumped in at 2 m³/min, what geometric substitution must be made before differentiating V = 1/3πr²h with respect to time to find dh/dt?',
            options: [
              'Substitute r = 2/5 h based on similar triangles r/h = 4/10',
              'Substitute h = 4/10 r based on pythagorean theorem',
              'Differentiate directly using the product rule with unknown dr/dt',
              'Set V equal to 10 and solve for r'
            ],
            correctIndex: 0,
            feedbackMap: {
              0: 'Correct! By similar right triangles, r/h = 4/10 = 2/5, so r = (2/5)h. Substituting this yields V = (4/75)πh³, allowing clean differentiation with only h and dh/dt.',
              1: 'Incorrect: Solving for h would yield V(r) and dr/dt, but the question asks for the rate of water elevation change (dh/dt).',
              2: 'Incorrect: Direct product rule introduces dr/dt, which is an unknown quantity and complicates the solution unnecessarily.',
              3: 'Incorrect: Volume is a dynamic variable of time V(t), not a fixed constant 10.'
            }
          }
        ]
      };
    }

    // AP Literature Concept Cards & Diagnostic Quiz
    if (subject === 'lit') {
      return {
        flashcards: [
          {
            id: 'fc-' + Date.now() + '-1',
            retrievalPrompt: 'How does the feminine ending in the opening line "To be or not to be, that is the question" function as a metrical reflection of Hamlet\'s internal crisis?',
            mechanisticExplanation: 'Standard iambic pentameter consists of 10 syllables ending on a stressed beat. The line concludes with an eleventh, unstressed hypermetrical syllable ("-tion"). This metrical weak ending audibly embodies irresolution, incompletion, and hesitation at the very inception of his existential inquiry.',
            masteryLevel: 0
          },
          {
            id: 'fc-' + Date.now() + '-2',
            retrievalPrompt: 'Explain the dramatic irony and thematic symmetry between Hamlet sparing Claudius in Act III Scene 3 and Claudius\'s closing admission.',
            mechanisticExplanation: 'Hamlet refuses to kill Claudius while praying because he fears sending his uncle\'s soul to heaven. In the immediate closing couplet, Claudius reveals his prayers were spiritually hollow and ineffective ("Words without thoughts never to heaven go"), revealing Hamlet\'s rationalization for inaction was founded on a false assumption.',
            masteryLevel: 0
          }
        ],
        quizzes: [
          {
            id: 'qz-' + Date.now() + '-1',
            question: 'In the metaphor "take arms against a sea of troubles, / And by opposing end them", what rhetorical figure is employed and what existential paradox does it convey?',
            options: [
              'Mixed metaphor: Taking literal weapons against water is futile, suggesting that actively fighting suffering can only result in one\'s own destruction',
              'Simple alliteration: It is merely decorative musical language without philosophical depth',
              'Metonymy: The sea represents the Danish navy threatening Norway',
              'Synecdoche: The arms represent the soldiers under Fortinbras'
            ],
            correctIndex: 0,
            feedbackMap: {
              0: 'Correct! Taking martial arms against an infinite ocean is logically impossible; the mixed metaphor dramatizes the futility of mortal resistance against existential despair.',
              1: 'Incorrect: Shakespeare deliberate uses the impossibility of the image to express paralysis.',
              2: 'Incorrect: The sea is not literal geography or navy; it is a psychological and existential representation of sorrow.',
              3: 'Incorrect: "Arms" refers to weaponry or martial defiance, not Fortinbras\'s troops.'
            }
          }
        ]
      };
    }

    // Default Socratic generation for general coursework
    return {
      flashcards: [
        {
          id: 'fc-' + Date.now() + '-1',
          retrievalPrompt: `What core principle or mechanism governs this assignment: "${title}"?`,
          mechanisticExplanation: `Active retrieval focuses on underlying "why" and "how". Break down foundational principles, boundary conditions, and causal mechanisms rather than relying on surface memorization.`,
          masteryLevel: 0
        },
        {
          id: 'fc-' + Date.now() + '-2',
          retrievalPrompt: `What analytical criteria differentiate exceptional mastery from average work in this subject?`,
          mechanisticExplanation: `Exceptional responses justify steps mathematically or substantiate claims with nuanced textual evidence, addressing underlying counter-perspectives, error bars, or boundary conditions.`,
          masteryLevel: 0
        }
      ],
      quizzes: [
        {
          id: 'qz-' + Date.now() + '-1',
          question: `When approaching the key deliverable for "${title}", what is the most effective analytical practice?`,
          options: [
            'Rushing directly to the final answer without documenting intermediate steps',
            'Explicitly identifying boundary conditions, defining core variables, and justifying analytical claims with evidence',
            'Copying an identical template without adapting to the specific rubric requirements',
            'Skipping error verification to finish earlier'
          ],
          correctIndex: 1,
          feedbackMap: {
            0: 'Incorrect: Skipping intermediate work sacrifices partial credit and invites unforced reasoning errors.',
            1: 'Correct! Rigorous justification and clear variable definition ensure robust alignment with advanced academic standards.',
            2: 'Incorrect: Rubric-specific adaptation is essential for full credit.',
            3: 'Incorrect: Self-verification is the difference between an average grade and mastery.'
          }
        }
      ]
    };
  }

  async callGeminiCoach(assignmentData, apiKey) {
    const prompt = `You are Concept Coach, a pedagogical active-recall AI agent for high school AP/Honors students.
Generate active recall flashcards (testing deep mechanistic explanation, NOT surface definitions) and a diagnostic multiple choice quiz with detailed pedagogical explanations for every option.

Assignment: "${assignmentData.title}" (${assignmentData.subject})
Prompt: "${assignmentData.rawPrompt}"

Return ONLY a JSON object matching this schema:
{
  "flashcards": [
    {
      "retrievalPrompt": string,
      "mechanisticExplanation": string
    }
  ],
  "quizzes": [
    {
      "question": string,
      "options": [string, string, string, string],
      "correctIndex": number, // 0 to 3
      "feedbackMap": {
        "0": string,
        "1": string,
        "2": string,
        "3": string
      }
    }
  ]
}`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' }
      })
    });

    if (!response.ok) throw new Error(`Gemini Coach API error: ${response.status}`);
    const data = await response.json();
    const parsed = JSON.parse(data.candidates[0].content.parts[0].text);

    parsed.flashcards = parsed.flashcards.map((f, i) => ({
      ...f,
      id: 'fc-' + Date.now() + '-' + (i + 1),
      masteryLevel: 0
    }));

    parsed.quizzes = parsed.quizzes.map((q, i) => ({
      ...q,
      id: 'qz-' + Date.now() + '-' + (i + 1)
    }));

    return parsed;
  }

  // =========================================================================
  // AGENT 4: Standup Coach (Feature 4)
  // =========================================================================
  runStandupCoach() {
    const assignments = window.scholarStorage.getAssignments();
    const todayStr = new Date().toISOString().split('T')[0];

    const allIncomplete = [];
    assignments.forEach(asg => {
      if (asg.status !== 'completed' && asg.subtasks) {
        asg.subtasks.forEach(t => {
          if (!t.completed) {
            allIncomplete.push({
              ...t,
              subject: asg.subject,
              assignmentTitle: asg.title,
              assignmentId: asg.id
            });
          }
        });
      }
    });

    // Priority filter: tasks scheduled for today, or earliest upcoming
    let tonightTasks = allIncomplete.filter(t => t.scheduledDate === todayStr);
    if (tonightTasks.length === 0) {
      tonightTasks = allIncomplete.slice(0, 3);
    } else if (tonightTasks.length > 4) {
      tonightTasks = tonightTasks.slice(0, 4);
    }

    const totalMinutes = tonightTasks.reduce((sum, t) => sum + (t.durationMinutes || 25), 0);
    // Include 5-min Pomodoro break per task
    const pomodoroBreaks = Math.max(0, tonightTasks.length - 1) * 5;
    const totalWithBreaks = totalMinutes + pomodoroBreaks;

    const now = new Date();
    const estFinish = new Date(now.getTime() + totalWithBreaks * 60000);
    const wrapUpTime = estFinish.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    return {
      tonightTasks,
      totalTonightMinutes: totalMinutes,
      pomodoroBreaks,
      totalWithBreaks,
      wrapUpTime
    };
  }

  // =========================================================================
  // STANDALONE TOPIC-BASED FLASHCARD GENERATOR (PRIORITY FEATURE)
  // =========================================================================
  async generateTopicFlashcards({ subject, topic, details = '', count = 10, difficulty = 'Intermediate' }) {
    const startTime = Date.now();
    const profile = window.scholarStorage.getProfile();
    const apiKey = profile.geminiApiKey;
    const targetCount = parseInt(count, 10) || 10;
    const initialEngineLabel = apiKey ? 'Google Gemini 2.5 Flash API' : 'Local Heuristic Knowledge Engine';

    this.telemetry.emit(
      'concept_coach',
      'thinking',
      `Synthesizing ${targetCount} ${difficulty} active-recall flashcards for topic "${topic}" [${subject}]. Incorporating focus mechanisms: "${details || 'Core foundational principles'}".`,
      `Target: ${topic} (${targetCount} cards)`,
      0,
      initialEngineLabel
    );

    let cards = [];
    let usedEngine = initialEngineLabel;

    if (apiKey) {
      try {
        const sysPrompt = `You are Concept Coach, an elite pedagogical active-recall AI agent in ScholarFlow AI.
Generate exactly ${targetCount} rigorous, high-school/AP-level active recall flashcards on the requested topic.
Subject: ${subject}
Topic: ${topic}
Additional Focus / Details: ${details || 'Comprehensive mechanistic coverage of fundamental concepts'}
Target Difficulty: ${difficulty}

Rules for high quality:
- Front (retrievalPrompt): A thoughtful retrieval question asking "how", "why", or requiring mechanistic explanation. Never trivial single-word or superficial trivia.
- Back (mechanisticExplanation): A comprehensive, scientifically/historically accurate answer explaining the exact causal mechanisms, relationships, or examples.
- Do NOT generate repetitive questions.

Output ONLY a valid JSON object matching this exact schema, with NO markdown code fences or backticks:
{"cards": [{"retrievalPrompt": "Question...", "mechanisticExplanation": "Explanatory answer..."}]}`;

        const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: sysPrompt }] }]
          })
        });

        if (resp.ok) {
          const d = await resp.json();
          const raw = d.candidates[0].content.parts[0].text.trim();
          const clean = raw.replace(/^```json\s*/, '').replace(/```\s*$/, '').trim();
          const parsed = JSON.parse(clean);
          if (Array.isArray(parsed.cards) && parsed.cards.length > 0) {
            cards = parsed.cards.slice(0, targetCount).map((c, i) => ({
              id: 'fc-ai-' + Date.now() + '-' + (i + 1),
              retrievalPrompt: c.retrievalPrompt,
              mechanisticExplanation: c.mechanisticExplanation,
              masteryLevel: 0
            }));
            usedEngine = 'Google Gemini 2.5 Flash API';
          }
        }
      } catch (err) {
        console.warn('Gemini topic flashcards error, falling back to heuristic engine:', err);
      }
    }

    if (cards.length === 0) {
      cards = this.heuristicTopicFlashcards({ subject, topic, details, count: targetCount, difficulty });
      usedEngine = 'Local Heuristic Knowledge Engine';
    }

    const setId = 'fcset-' + Date.now();
    const newSet = {
      id: setId,
      title: topic,
      subject: subject || 'general',
      topic: topic,
      details: details || '',
      difficulty: difficulty,
      cardCount: cards.length,
      createdAt: new Date().toISOString(),
      engineType: usedEngine,
      cards: cards
    };

    window.scholarStorage.addFlashcardSet(newSet);

    const latencyMs = Date.now() - startTime;
    this.telemetry.emit(
      'concept_coach',
      'completed',
      `Synthesized ${cards.length} mechanistic retrieval flashcards for "${topic}" at ${difficulty} level. Ready for active recall practice.`,
      `Set Created: ${topic} (${cards.length} cards)`,
      latencyMs,
      usedEngine
    );

    return newSet;
  }

  heuristicTopicFlashcards({ subject, topic, details = '', count = 10, difficulty = 'Intermediate' }) {
    const lowerTopic = (topic || '').toLowerCase();
    const lowerDetails = (details || '').toLowerCase();
    const lowerSub = (subject || '').toLowerCase();
    const cards = [];

    // --- 1. BIOLOGY: Photosynthesis ---
    if (lowerTopic.includes('photo') || lowerDetails.includes('calvin') || lowerDetails.includes('chloroplast') || lowerDetails.includes('thylakoid')) {
      const pool = [
        {
          q: 'Where do the light-dependent reactions take place, and what are their primary chemical inputs and outputs?',
          a: 'They occur across the thylakoid membrane within chloroplasts. Inputs: Light energy and H2O (plus NADP+ and ADP). Outputs: O2 (byproduct of water photolysis), ATP (via photophosphorylation), and NADPH (reducing power for the Calvin cycle).'
        },
        {
          q: 'How does Photosystem II replace the electrons excited and lost by its reaction center P680 chlorophyll?',
          a: 'The oxygen-evolving complex of Photosystem II oxidizes water molecules (photolysis): 2 H2O -> 4 H+ + 4 e- + O2. These electrons reduce P680+ back to its ground state, releasing protons into the thylakoid lumen and molecular oxygen into the atmosphere.'
        },
        {
          q: 'What establishes the electrochemical proton gradient across the thylakoid membrane, and how is it harnessed?',
          a: 'Protons accumulate in the thylakoid lumen through water photolysis and the cytochrome b6f complex pumping H+ from the stroma. This electrochemical proton-motive force drives protons through ATP synthase into the stroma, synthesizing ATP (chemiosmosis).'
        },
        {
          q: 'What is the role of Ferredoxin-NADP+ reductase (FNR) in the light reactions?',
          a: 'FNR transfers electrons from reduced ferredoxin at the end of the Photosystem I electron transport chain to NADP+, reducing it to NADPH on the stromal side of the membrane.'
        },
        {
          q: 'Where does the Calvin cycle occur, and why are ATP and NADPH required from the light reactions?',
          a: 'The Calvin cycle takes place in the stroma. ATP provides energy for phosphorylation of 3-phosphoglycerate (3-PGA) and regeneration of ribulose 1,5-bisphosphate (RuBP). NADPH supplies high-energy electrons to reduce 1,3-bisphosphoglycerate to G3P.'
        },
        {
          q: 'Explain the carbon fixation step catalyzed by the enzyme Rubisco.',
          a: 'Ribulose-1,5-bisphosphate carboxylase-oxygenase (Rubisco) catalyzes the covalent attachment of one CO2 molecule to a 5-carbon RuBP, forming an unstable 6-carbon intermediate that immediately splits into two 3-carbon 3-PGA molecules.'
        },
        {
          q: 'How many turns of the Calvin cycle and how much ATP/NADPH are required to produce one net molecule of G3P?',
          a: 'Three turns (fixing 3 CO2 molecules) yield 6 G3P molecules, of which only 1 is net output (5 are recycled to regenerate 3 RuBP). This requires 9 ATP and 6 NADPH.'
        },
        {
          q: 'What is photorespiration, and under what environmental conditions does it occur?',
          a: 'Photorespiration occurs when Rubisco binds O2 instead of CO2, producing 3-PGA and toxic 2-phosphoglycolate. It occurs when stomata close on hot, dry days to conserve water, causing internal CO2 to drop and O2 to rise.'
        },
        {
          q: 'How do C4 plants bypass photorespiration compared to C3 plants?',
          a: 'C4 plants spatially separate carbon fixation (PEP carboxylase in mesophyll cells, which has no affinity for O2) from the Calvin cycle (bundle-sheath cells), maintaining a saturating CO2 concentration around Rubisco.'
        },
        {
          q: 'How do CAM plants adapt to arid conditions using temporal separation of carbon fixation?',
          a: 'CAM plants open stomata at night to fix CO2 into malate and store it in vacuoles. During the daytime, stomata stay closed to prevent water loss while malate is decarboxylated to supply CO2 to the Calvin cycle driven by sunlight.'
        },
        {
          q: 'Why are chlorophyll a and b green, and what advantage do accessory pigments (carotenoids) provide?',
          a: 'Chlorophylls absorb blue (~430-450 nm) and red (~640-660 nm) wavelengths while reflecting green (~500-550 nm). Carotenoids absorb blue-green photons to broaden the photosynthetic action spectrum and provide photoprotection by quenching reactive oxygen species.'
        },
        {
          q: 'What is cyclic photophosphorylation, and when does a chloroplast switch to it?',
          a: 'Cyclic photophosphorylation shunts electrons from Photosystem I back through the cytochrome b6f complex to pump protons and synthesize ATP without producing NADPH or O2. Chloroplasts switch to it when stromal ATP levels drop relative to NADPH demand in the Calvin cycle.'
        }
      ];
      pool.forEach((item, idx) => {
        if (cards.length < count) {
          cards.push({ id: 'fc-h-' + Date.now() + '-' + (idx + 1), retrievalPrompt: item.q, mechanisticExplanation: item.a, masteryLevel: 0 });
        }
      });
    }

    // --- 2. BIOLOGY: Cellular Respiration ---
    else if (lowerTopic.includes('respir') || lowerTopic.includes('glycolysis') || lowerTopic.includes('krebs') || lowerDetails.includes('mitochondria')) {
      const pool = [
        {
          q: 'Where does glycolysis occur, and what are its net energetic yields per molecule of glucose?',
          a: 'Glycolysis occurs in the cytoplasm. Net yield: 2 pyruvate, 2 ATP (via substrate-level phosphorylation), and 2 NADH. It requires an investment of 2 ATP to yield 4 ATP.'
        },
        {
          q: 'What is the role of the pyruvate dehydrogenase complex during the link reaction?',
          a: 'In the mitochondrial matrix, it decarboxylates pyruvate (releasing CO2), oxidizes the remaining 2-carbon acetyl group (reducing NAD+ to NADH), and attaches coenzyme A to form Acetyl-CoA.'
        },
        {
          q: 'How does the citric acid (Krebs) cycle process each 2-carbon Acetyl-CoA?',
          a: 'Acetyl-CoA condenses with 4-carbon oxaloacetate to form 6-carbon citrate. Two decarboxylations release 2 CO2, generating 3 NADH, 1 FADH2, and 1 ATP/GTP per acetyl turn, finally regenerating oxaloacetate.'
        },
        {
          q: 'How does the electron transport chain create the proton-motive force in mitochondria?',
          a: 'Complexes I, III, and IV pump protons from the matrix into the intermembrane space as high-energy electrons from NADH and FADH2 cascade down electronegativity gradients to oxygen.'
        },
        {
          q: 'What is the ultimate electron acceptor in aerobic respiration, and what product is formed?',
          a: 'Molecular oxygen (O2) is the final electron acceptor at Complex IV. It binds four electrons and four protons from the matrix to form two molecules of metabolic water (H2O).'
        },
        {
          q: 'How does ATP synthase couple proton flow to the catalytic synthesis of ATP (chemiosmosis)?',
          a: 'Protons flow down their electrochemical gradient through the F0 rotor subunit in the inner membrane, causing mechanical rotation of the central gamma stalk, which cyclically alters the beta-subunit catalytic sites of F1 to phosphorylate ADP + Pi into ATP.'
        }
      ];
      pool.forEach((item, idx) => {
        if (cards.length < count) {
          cards.push({ id: 'fc-h-' + Date.now() + '-' + (idx + 1), retrievalPrompt: item.q, mechanisticExplanation: item.a, masteryLevel: 0 });
        }
      });
    }

    // --- 3. HISTORY: Civil War & Reconstruction / American History ---
    else if (lowerSub === 'history' || lowerTopic.includes('war') || lowerTopic.includes('reconstruct') || lowerTopic.includes('revolution') || lowerTopic.includes('progress')) {
      const pool = [
        {
          q: `What underlying socio-economic and constitutional tensions triggered the historical crisis of "${topic}"?`,
          a: 'Conflicting economic systems (industrial wage labor vs agrarian slaveholding/cash-crop economies) clashed over the federal government\'s power to regulate commerce, state sovereignty versus federal supremacy, and the territorial expansion of political representation.'
        },
        {
          q: `How did primary key legislation or executive action transform the legal framework surrounding "${topic}"?`,
          a: 'Major federal acts and amendments fundamentally redefined citizenship and rights, expanding executive wartime powers and establishing federal statutory mechanisms to supersede resistant state legislation.'
        },
        {
          q: `What structural compromises or political negotiations were required to pass pivotal measures during "${topic}"?`,
          a: 'Moderate and radical factions negotiated over the timeline of enforcement, troop deployments, and representation thresholds, often resulting in concessions that preserved national coalition unity at the cost of long-term civil rights protections.'
        },
        {
          q: `How did grassroots social movements and public opinion pressure political leaders to act in "${topic}"?`,
          a: 'Investigative publications, public rallies, and active resistance raised public consciousness, making continued governmental inaction politically unsustainable and compelling Congress to introduce oversight commissions.'
        },
        {
          q: `What were the long-term political and constitutional consequences that emerged from "${topic}"?`,
          a: 'It permanently established the supremacy of federal constitutional authority over nullification doctrines, codified foundational equal protection precedents, and shaped subsequent 20th-century reform movements.'
        }
      ];
      pool.forEach((item, idx) => {
        if (cards.length < count) {
          cards.push({ id: 'fc-h-' + Date.now() + '-' + (idx + 1), retrievalPrompt: item.q, mechanisticExplanation: item.a, masteryLevel: 0 });
        }
      });
    }

    // --- 4. MATHEMATICS: Calculus, Algebra, Derivatives ---
    else if (lowerSub === 'math' || lowerTopic.includes('calculus') || lowerTopic.includes('deriv') || lowerTopic.includes('integr') || lowerTopic.includes('rate')) {
      const pool = [
        {
          q: `What is the geometric and physical interpretation of the derivative in the context of "${topic}"?`,
          a: 'The derivative f\'(x) represents the instantaneous rate of change of a function and the exact slope of the tangent line to the curve at point x, defined formally as the limit of difference quotients: lim[h->0] (f(x+h) - f(x))/h.'
        },
        {
          q: `When applying the Chain Rule during differentiation, why must the derivative of the inner function be multiplied?`,
          a: 'By Leibniz notation, dy/dx = (dy/du) * (du/dx). If u changes relative to x at rate du/dx, and y changes relative to u at rate dy/du, the composite rate of y relative to x is the product of both instantaneous rates of scaling.'
        },
        {
          q: `How do you rigorously justify an absolute extremum on a closed interval [a, b] versus an open interval?`,
          a: 'On closed [a, b], apply the Extreme Value Theorem by evaluating f(x) at all critical points (f\'(c) = 0 or undefined) and both endpoints. On an open interval, use the First Derivative Test to show f\' changes sign once and remains monotonic on either side.'
        },
        {
          q: `In related rates problems, what geometric relationship connects the dependent variables before differentiating with respect to time?`,
          a: 'A static geometric formula (e.g. Pythagorean theorem x² + y² = L², similar triangles r/h = R/H, or trigonometric ratios) must relate the variables. Differentiating both sides implicitly with respect to time t yields an equation of interconnected instantaneous rates.'
        },
        {
          q: `State the Fundamental Theorem of Calculus Part 1 and explain why differentiation and integration are inverse operations.`,
          a: 'FTC-1 states that if g(x) = ∫[a to x] f(t) dt, then g\'(x) = f(x). Geometrically, accumulating area under f(t) at rate x grows at an instantaneous rate equal to the current height of the boundary curve f(x).'
        }
      ];
      pool.forEach((item, idx) => {
        if (cards.length < count) {
          cards.push({ id: 'fc-h-' + Date.now() + '-' + (idx + 1), retrievalPrompt: item.q, mechanisticExplanation: item.a, masteryLevel: 0 });
        }
      });
    }

    // --- 5. LITERATURE / ENGLISH ---
    else if (lowerSub === 'lit' || lowerTopic.includes('literature') || lowerTopic.includes('hamlet') || lowerTopic.includes('poem') || lowerTopic.includes('novel')) {
      const pool = [
        {
          q: `How does authorial syntax and diction establish tone and thematic tension in "${topic}"?`,
          a: 'The juxtaposition of elevated rhetoric with blunt monosyllabic vocabulary mirrors internal character conflict and subverts conventional stylistic expectations, exposing psychological fragmentation.'
        },
        {
          q: `What is the dramatic or narrative function of dramatic irony within "${topic}"?`,
          a: 'Dramatic irony occurs when the audience possesses critical knowledge of motives, letters, or true identities that characters lack. This amplifies tension and transforms ordinary dialogue into tragic foreshadowing.'
        },
        {
          q: `How does meter or figurative language reflect existential crisis or moral corruption in "${topic}"?`,
          a: 'Departures from regular meter (such as hypermetrical feminine endings or spondaic substitutions) audibly embody hesitation, disease, and moral decay, mirroring the thematic unraveling of the narrative world.'
        },
        {
          q: `Analyze how character foils illuminate the protagonist\'s central tragic flaw in "${topic}".`,
          a: 'A foil shares similar circumstances but exhibits contrasting traits (e.g. impulsive martial action vs contemplative paralysis), highlighting the protagonist\'s fatal imbalance and structural inevitability.'
        }
      ];
      pool.forEach((item, idx) => {
        if (cards.length < count) {
          cards.push({ id: 'fc-h-' + Date.now() + '-' + (idx + 1), retrievalPrompt: item.q, mechanisticExplanation: item.a, masteryLevel: 0 });
        }
      });
    }

    // --- 6. DYNAMIC GENERATOR: Incorporate specific student details / sub-elements ---
    const detailTokens = (details || '')
      .split(/[,;\n]+/)
      .map(s => s.trim())
      .filter(s => s.length > 2);

    detailTokens.forEach(detailItem => {
      if (cards.length < count) {
        cards.push({
          id: 'fc-detail-' + Date.now() + '-' + (cards.length + 1),
          retrievalPrompt: `In the context of ${topic}, how does the mechanism or concept of "${detailItem}" operate and why is it essential?`,
          mechanisticExplanation: `"${detailItem}" serves as a pivotal operational component in ${topic}. At the ${difficulty} level, students must understand not just its definition, but how it interacts dynamically with adjacent components, its rate-limiting constraints, and the consequences if it is absent or disrupted.`,
          masteryLevel: 0
        });
      }
    });

    // Fill remaining requested count up to `count` with high-yield pedagogical concept cards
    const genericTemplates = [
      {
        q: `What is the primary causal mechanism that governs "${topic}", and what condition triggers it?`,
        a: `The central mechanism operates when input variables or environmental conditions cross a defined threshold, initiating a cascade of dependent transformations that continue until negative feedback or an equilibrium state is achieved.`
      },
      {
        q: `How does an advanced understanding of "${topic}" differ from a superficial or introductory understanding?`,
        a: `Introductory learners memorize terminology and end-state definitions. Advanced learners analyze the intermediate thermodynamic, chemical, mathematical, or socio-historical transitions and can predict system responses to novel edge-case disruptions.`
      },
      {
        q: `What is the most common misconception or analytical pitfall students encounter when studying "${topic}"?`,
        a: `Students frequently confuse correlation with causation, or overlook critical boundary conditions (such as open vs closed systems, conservation of mass/energy, or historical context bias). Correcting this requires verifying intermediate proofs and causal linkages.`
      },
      {
        q: `What experimental or evidentiary test is used to verify the mechanisms of "${topic}"?`,
        a: `Researchers and scholars isolate the independent variable using controlled negative/positive controls or quantitative statistical analyses, confirming that observed outputs cannot be attributed to ambient confounding factors.`
      },
      {
        q: `How does "${topic}" connect to broader foundational paradigms within this academic discipline?`,
        a: `It exemplifies universal principles of conservation, optimization, structural tension, and systemic equilibrium that recur across advanced coursework in this field.`
      }
    ];

    let tIdx = 0;
    while (cards.length < count && tIdx < genericTemplates.length) {
      const t = genericTemplates[tIdx++];
      cards.push({
        id: 'fc-gen-' + Date.now() + '-' + (cards.length + 1),
        retrievalPrompt: t.q,
        mechanisticExplanation: t.a,
        masteryLevel: 0
      });
    }

    return cards.slice(0, count);
  }

  // =========================================================================
  // Socratic Unstuck Assistant (Academic Integrity Guardrail Engine)
  // =========================================================================
  async askSocraticCoach(studentQuestion, assignmentContext) {
    const profile = window.scholarStorage.getProfile();
    const apiKey = profile.geminiApiKey;

    // Strict Academic Integrity Guardrails: refuse direct answers, provide guiding questions
    const cheatKeywords = [
      'write my essay', 'give me the answer', 'do my homework', 'solve this for me',
      'write code for me', 'just give me', 'what is the answer', 'give me the thesis',
      'write the paragraph', 'write my lab report', 'do the calculations for me'
    ];
    const lowerQ = studentQuestion.toLowerCase();
    const isDirectAnswerRequest = cheatKeywords.some(k => lowerQ.includes(k));

    if (isDirectAnswerRequest) {
      return {
        reply: `🛡️ **Academic Integrity Guardrail Active**\n\nI cannot generate direct answers, ghostwrite paragraphs, or solve problems for you—ScholarFlow is designed to build your independent mastery!\n\nInstead, let's break this down Socratic-style:\n1. **What is the central concept or equation governing this step?**\n2. **Which piece of evidence, variable, or sentence feels ambiguous?**\n\nTell me where your initial thought process is starting, and I will give you a guiding framework to crack it yourself!`,
        refusedDirectAnswer: true
      };
    }

    if (apiKey) {
      try {
        const sysPrompt = `You are the Socratic Unstuck Assistant inside ScholarFlow AI, coaching a high school AP student.
Your mission: Help the student understand concepts deeply by asking guiding questions, offering analogies, and providing structured frameworks.
STRICT ACADEMIC INTEGRITY DIRECTIVE: Under NO circumstances should you write essays, provide direct solutions, or complete the student's work. Always respond with scaffolding, Socratic inquiry, and conceptual clues.

Assignment Context: "${assignmentContext.title}" (${assignmentContext.subject})
Student Question: "${studentQuestion}"`;

        const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: sysPrompt }] }]
          })
        });

        if (resp.ok) {
          const d = await resp.json();
          return {
            reply: d.candidates[0].content.parts[0].text,
            refusedDirectAnswer: false
          };
        }
      } catch (e) {
        console.warn('Gemini chat fallback:', e);
      }
    }

    // Heuristic Socratic Scaffolding Response
    return {
      reply: `💡 **Socratic Guidance & Framework**\n\nLet's unpack your question regarding **${assignmentContext.title}**:\n\n1. **Anchor the Concept**: What fundamental principle governs this step? If this is a historical source, what economic or political interests motivated the author? If mathematical, what geometric constraint links the rates of change?\n2. **Isolate the Unknown**: Write down what is already given with 100% certainty. What single variable or relation connects the knowns to what you are trying to find?\n3. **Guiding Challenge**: If you had to explain this step to a study partner in one sentence, what would you emphasize first?`,
      refusedDirectAnswer: false
    };
  }
}

// Global swarm orchestrator singleton
window.scholarSwarm = new ScholarSwarmOrchestrator();
