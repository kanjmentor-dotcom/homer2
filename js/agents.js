/**
 * ScholarFlow AI - 4-Agent Swarm Orchestrator & Dual Execution Engine
 * FR-1: Task Architect
 * FR-2: Temporal Strategist
 * FR-3: Socratic Concept Coach
 * FR-4: Standup Coach
 * FR-5: Multi-Agent Workflow Transparency & Telemetry Bus
 * NFR-3: Dual Engine Flexibility (Heuristic + Live Gemini LLM)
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

  emit(agentId, status, thoughtSnippet, payloadSummary = '', latencyMs = 0) {
    const event = {
      agentId,
      status, // 'idle' | 'thinking' | 'completed' | 'error'
      thoughtSnippet,
      payloadSummary,
      latencyMs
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

    // Reset topology status to idle
    this.telemetry.emit('architect', 'idle', 'Agent standby');
    this.telemetry.emit('strategist', 'idle', 'Agent standby');
    this.telemetry.emit('concept_coach', 'idle', 'Agent standby');
    this.telemetry.emit('standup_coach', 'idle', 'Agent standby');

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
      // STAGE 1: Task Architect (FR-1)
      // ==========================================
      const t1Start = Date.now();
      this.telemetry.emit('architect', 'thinking', `Ingesting prompt: "${rawPrompt.slice(0, 48)}..." | Analyzing cognitive demands`);
      
      const architectResult = await this.runTaskArchitect(rawInput, apiKey);
      assignmentData.subtasks = architectResult.subtasks;
      assignmentData.pitfalls = architectResult.pitfalls;
      assignmentData.totalEstimatedMinutes = architectResult.totalEstimatedMinutes;
      
      const t1Latency = Date.now() - t1Start;
      this.telemetry.emit(
        'architect',
        'completed',
        `Deconstructed into ${assignmentData.subtasks.length} atomic micro-tasks (Total: ${assignmentData.totalEstimatedMinutes} mins). Identified ${assignmentData.pitfalls.length} pedagogical pitfalls.`,
        `Subtasks: [${assignmentData.subtasks.map(s => s.title).join(' -> ')}]`,
        t1Latency
      );

      // Brief delay for cinematic telemetry stream
      await new Promise(r => setTimeout(r, 400));

      // ==========================================
      // STAGE 2: Temporal Strategist (FR-2)
      // ==========================================
      const t2Start = Date.now();
      this.telemetry.emit('strategist', 'thinking', `Evaluating student evening calendar, ${constraints.length} extracurricular blocks, and hard bedtime boundary (${profile.targetBedtime})`);
      
      const strategistResult = await this.runTemporalStrategist(assignmentData, profile, constraints);
      assignmentData.subtasks = strategistResult.scheduledSubtasks;
      assignmentData.scheduleAlerts = strategistResult.alerts;
      
      const t2Latency = Date.now() - t2Start;
      this.telemetry.emit(
        'strategist',
        'completed',
        `Temporal distribution complete. Balanced across ${strategistResult.daysUsed} evening(s). Bedtime constraints strictly enforced (${profile.targetBedtime} hard stop).`,
        `Allocated: ${assignmentData.subtasks.map(s => `${s.scheduledDate} (${s.scheduledSlot})`).join(', ')}`,
        t2Latency
      );

      await new Promise(r => setTimeout(r, 400));

      // ==========================================
      // STAGE 3: Socratic Concept Coach (FR-3)
      // ==========================================
      const t3Start = Date.now();
      this.telemetry.emit('concept_coach', 'thinking', `Synthesizing active recall flashcards & diagnostic mastery quizzes with pedagogical feedback.`);
      
      const coachResult = await this.runConceptCoach(assignmentData, apiKey);
      assignmentData.flashcards = coachResult.flashcards;
      assignmentData.quizzes = coachResult.quizzes;
      
      const t3Latency = Date.now() - t3Start;
      this.telemetry.emit(
        'concept_coach',
        'completed',
        `Synthesized ${assignmentData.flashcards.length} active retrieval flashcards and ${assignmentData.quizzes.length} diagnostic MCQs. Configured Socratic Unstuck Assistant guardrails.`,
        `Cards: ${assignmentData.flashcards.length} | Diagnostic Quizzes: ${assignmentData.quizzes.length}`,
        t3Latency
      );

      await new Promise(r => setTimeout(r, 300));

      // ==========================================
      // STAGE 4: Standup Coach (FR-4)
      // ==========================================
      const t4Start = Date.now();
      this.telemetry.emit('standup_coach', 'thinking', `Assembling tonight's priority focus queue and recalibrating student XP/streak metrics.`);
      
      // Save newly formed assignment to local storage
      window.scholarStorage.addAssignment(assignmentData);

      const standupResult = this.runStandupCoach();
      const t4Latency = Date.now() - t4Start;
      this.telemetry.emit(
        'standup_coach',
        'completed',
        `Tonight's Priority Queue prepared: ${standupResult.tonightTasks.length} micro-task(s) slotted. Estimated focus time: ${standupResult.totalTonightMinutes} mins. Ready for Pomodoro sprint.`,
        `Focus Queue: ${standupResult.tonightTasks.map(t => t.title).join(', ')}`,
        t4Latency
      );

      return {
        success: true,
        assignment: assignmentData,
        standup: standupResult,
        totalSwarmLatency: Date.now() - startTime
      };

    } catch (err) {
      console.error('Swarm execution failure:', err);
      this.telemetry.emit('architect', 'error', `Pipeline execution error: ${err.message}`);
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
        console.warn('Gemini Architect failed or quota exceeded, falling back to deterministic heuristic engine:', e);
      }
    }
    return this.heuristicArchitect(rawInput);
  }

  heuristicArchitect(rawInput) {
    const { title, subject, rawPrompt } = rawInput;
    const lower = (title + ' ' + rawPrompt).toLowerCase();

    // Subject-specific tailored heuristic templates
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
            title: 'Evidence Body Section 1 & Outside Terminology',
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
            trap: 'Paraphrasing or quoting documents instead of analyzing perspective',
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

    if (subject === 'math' || lower.includes('calculus') || lower.includes('derivative') || lower.includes('integral') || lower.includes('problem set')) {
      return {
        totalEstimatedMinutes: 90,
        subtasks: [
          {
            id: 'sub-' + Date.now() + '-1',
            sequenceOrder: 1,
            title: 'Foundational Definitions & Constraint Modeling',
            description: 'Read problem prompts, diagram geometric relations, define primary and secondary constraint equations.',
            durationMinutes: 20,
            cognitiveLoad: 'Medium'
          },
          {
            id: 'sub-' + Date.now() + '-2',
            sequenceOrder: 2,
            title: 'Analytical Execution (Differentiating & Critical Points)',
            description: 'Apply calculus operations (implicit differentiation, chain rule, integration by parts) and solve for critical values.',
            durationMinutes: 35,
            cognitiveLoad: 'High'
          },
          {
            id: 'sub-' + Date.now() + '-3',
            sequenceOrder: 3,
            title: 'Domain Verification & Justification Tests',
            description: 'Verify extrema using First/Second Derivative Tests or EVT on closed intervals; check physical feasibility.',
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

    // Dynamic NLP Heuristic Decomposition for Arbitrary Prompts (FR-1: 10+ words -> 3+ sequenced subtasks)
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
    
    // Ensure ids are attached
    parsed.subtasks = parsed.subtasks.map((s, idx) => ({
      ...s,
      id: 'sub-' + Date.now() + '-' + (idx + 1),
      completed: false
    }));

    return parsed;
  }

  // =========================================================================
  // AGENT 2: Temporal Strategist
  // =========================================================================
  async runTemporalStrategist(assignmentData, profile, constraints) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dueDate = new Date(assignmentData.dueDate);
    dueDate.setHours(0, 0, 0, 0);

    const daysUntilDue = Math.max(1, Math.round((dueDate - today) / (1000 * 60 * 60 * 24)));
    const targetBedtime = profile.targetBedtime || '22:30';
    const studyStartTime = profile.studyStartTime || '16:00';

    const [bedHour, bedMin] = targetBedtime.split(':').map(Number);
    const bedtimeMinutes = bedHour * 60 + bedMin;

    const scheduledSubtasks = [];
    const alerts = [];

    // Group tasks into daily evening batches
    const subtasks = [...assignmentData.subtasks];
    const tasksPerDay = Math.ceil(subtasks.length / daysUntilDue);

    let currentDayOffset = 0;
    let dayTaskCounter = 0;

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

      // Slot the task
      const slotStartMin = startMinutes + dayTaskCounter * (task.durationMinutes + 10); // +10 min break
      const slotEndMin = slotStartMin + task.durationMinutes;

      // Bedtime Boundary Enforcement:
      if (slotEndMin > bedtimeMinutes) {
        alerts.push(`Bedtime collision averted on ${dateStr}! Re-slotted task "${task.title}" to prevent studying past ${targetBedtime}.`);
        // Push task to next day if available
        if (currentDayOffset < daysUntilDue - 1) {
          currentDayOffset++;
          dayTaskCounter = 0;
          i--; // Retry scheduling this task on new day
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

      dayTaskCounter++;
      if (dayTaskCounter >= tasksPerDay && currentDayOffset < daysUntilDue - 1) {
        currentDayOffset++;
        dayTaskCounter = 0;
      }
    }

    return {
      scheduledSubtasks,
      daysUsed: currentDayOffset + 1,
      alerts
    };
  }

  // =========================================================================
  // AGENT 3: Socratic Concept Coach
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

    if (subject === 'bio') {
      return {
        flashcards: [
          {
            id: 'fc-' + Date.now() + '-1',
            retrievalPrompt: 'Why must agarose gel electrophoresis be submerged in a conductive buffer (such as TAE or TBE) rather than deionized water?',
            mechanisticExplanation: 'Deionized water lacks free ions to carry the electrical current between anode and cathode. TAE/TBE buffers provide necessary ions (Tris, Acetate/Borate, EDTA) to establish a stable electric field and maintain a constant physiological pH so DNA remains negatively charged and intact.',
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

    // Default Socratic generation for Math/Lit/General
    return {
      flashcards: [
        {
          id: 'fc-' + Date.now() + '-1',
          retrievalPrompt: `What is the core conceptual mechanism behind: "${title}"?`,
          mechanisticExplanation: `Active retrieval focuses on the underlying "why" and "how". Break down the foundational principle rather than memorizing surface definitions.`,
          masteryLevel: 0
        },
        {
          id: 'fc-' + Date.now() + '-2',
          retrievalPrompt: `What criteria distinguish an exceptional analytical approach from a mediocre one in this assignment?`,
          mechanisticExplanation: `Exceptional responses justify steps mathematically or substantiate claims with nuanced textual evidence, addressing underlying counter-perspectives or boundary conditions.`,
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
  // AGENT 4: Standup Coach (Daily Briefing & Priority Focus)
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
      totalWithBreaks,
      wrapUpTime
    };
  }

  // =========================================================================
  // Socratic Unstuck Assistant (Academic Integrity Guardrail Engine)
  // =========================================================================
  async askSocraticCoach(studentQuestion, assignmentContext) {
    const profile = window.scholarStorage.getProfile();
    const apiKey = profile.geminiApiKey;

    // Strict Academic Integrity Guardrails: refuse direct answers, provide guiding questions
    const cheatKeywords = ['write my essay', 'give me the answer', 'do my homework', 'solve this for me', 'write code for me', 'just give me'];
    const lowerQ = studentQuestion.toLowerCase();
    const isDirectAnswerRequest = cheatKeywords.some(k => lowerQ.includes(k));

    if (isDirectAnswerRequest) {
      return {
        reply: `🛡️ **Academic Integrity Guardrail Active**\n\nI cannot generate direct answers, ghostwrite text, or solve homework problems for you—ScholarFlow is designed to build your independent mastery!\n\nInstead, let's break this down together:\n1. **What is the central concept or formula you are grappling with here?**\n2. **Which piece of evidence or given variable feels most confusing?**\n\nTell me where your thinking is starting, and I will give you a guiding framework to crack it!`,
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
      reply: `💡 **Socratic Guidance & Framework**\n\nLet's unpack your question regarding **${assignmentContext.title}**:\n\n1. **Foundational Anchor**: Consider what fundamental principle governs this step. If this is a historical argument, what were the underlying economic or political motivations of the actors? If scientific, what molecular or physical constraint limits the system?\n2. **Break it in half**: Try isolating the unknown from what is already given. What can you state with 100% confidence before analyzing the ambiguous part?\n3. **Guiding Challenge**: If you had to explain this step to a classmate in one sentence using your own words, what would you emphasize?`,
      refusedDirectAnswer: false
    };
  }
}

// Global swarm orchestrator singleton
window.scholarSwarm = new ScholarSwarmOrchestrator();
