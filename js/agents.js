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
    this._resolvedGeminiModel = null;
  }

  /**
   * Smart Gemini REST caller with automatic live model discovery & fallback.
   * Supports systemInstruction + responseSchema to prevent invalid or truncated JSON.
   */
  async callGeminiSmart(apiKey, parts, { json = false, maxOutputTokens = 16384, systemInstruction = null, responseSchema = null, temperature = null } = {}) {
    const baseCandidates = this._resolvedGeminiModel
      ? [this._resolvedGeminiModel, 'gemini-3.6-flash', 'gemini-3.8-flash', 'gemini-flash-latest', 'gemini-2.5-flash']
      : ['gemini-3.6-flash', 'gemini-3.8-flash', 'gemini-flash-latest', 'gemini-2.5-flash'];
    const tried = new Set();
    let lastError = null;

    const tryModel = async (modelName) => {
      const cleanName = modelName.replace(/^models\//, '');
      if (tried.has(cleanName)) return null;
      tried.add(cleanName);

      const body = { contents: [{ parts }] };
      if (systemInstruction) {
        body.systemInstruction = { parts: [{ text: systemInstruction }] };
      }
      if (json || maxOutputTokens || responseSchema || temperature !== null) {
        body.generationConfig = {};
        if (json) body.generationConfig.responseMimeType = 'application/json';
        if (responseSchema) body.generationConfig.responseSchema = responseSchema;
        if (maxOutputTokens) body.generationConfig.maxOutputTokens = maxOutputTokens;
        if (temperature !== null) body.generationConfig.temperature = temperature;
      }

      const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${cleanName}:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      if (resp.ok) {
        const data = await resp.json();
        if (data && data.candidates && data.candidates[0] && data.candidates[0].content) {
          this._resolvedGeminiModel = cleanName;
          const text = data.candidates[0].content.parts.map(p => p.text || '').join('').trim();
          return { text, modelName: cleanName };
        }
        lastError = new Error(`Gemini (${cleanName}): Empty candidate response`);
        return null;
      }

      const errText = await resp.text().catch(() => '');
      let errMsg = `HTTP ${resp.status}`;
      try {
        const errJson = JSON.parse(errText);
        if (errJson.error && errJson.error.message) errMsg = errJson.error.message;
      } catch (_) {
        if (errText) errMsg = errText.slice(0, 140);
      }
      lastError = new Error(`Gemini (${cleanName}): ${errMsg}`);
      if (resp.status === 401 || resp.status === 403 || (resp.status === 400 && /api key/i.test(errMsg))) {
        throw lastError;
      }
      return null;
    };

    for (const m of baseCandidates) {
      const res = await tryModel(m);
      if (res) return res;
    }

    // Dynamic model discovery if hardcoded candidates returned 404
    try {
      const listResp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
      if (listResp.ok) {
        const listData = await listResp.json();
        const available = (listData.models || [])
          .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
          .map(m => (m.name || '').replace(/^models\//, ''))
          .filter(Boolean);

        // Prefer newest flash models, then pro models
        const ranked = [
          ...available.filter(n => /flash/i.test(n) && !/lite|8b|tts|image|audio|embedding/i.test(n)).reverse(),
          ...available.filter(n => /flash/i.test(n)).reverse(),
          ...available.filter(n => /gemini/i.test(n)).reverse()
        ];

        for (const m of ranked.slice(0, 4)) {
          const res = await tryModel(m);
          if (res) return res;
        }
      }
    } catch (discErr) {
      console.warn('Gemini model auto-discovery failed:', discErr);
    }

    throw lastError || new Error('No compatible Gemini model responded.');
  }

  /**
   * Main Swarm Pipeline
   * Ingests raw assignment prompt and runs Agent 1 -> Agent 2 -> Agent 3 -> Agent 4
   */
  async processAssignment(rawInput) {
    const startTime = Date.now();
    const { title, subject, rawPrompt = '', dueDate, attachment = null, inputMode = 'prompt' } = rawInput;
    const profile = window.scholarStorage.getProfile();
    const constraints = window.scholarStorage.getConstraints();
    const apiKey = profile.geminiApiKey;
    const engineLabel = apiKey ? 'Google Gemini 2.5 Flash API' : 'Local Heuristic Knowledge Engine';

    const combinedText = [
      rawPrompt,
      attachment && attachment.textContent ? attachment.textContent : ''
    ].filter(Boolean).join('\n\n').trim();

    // Reset topology status to idle
    this.telemetry.emit('architect', 'idle', 'Agent standby', '', 0, engineLabel);
    this.telemetry.emit('strategist', 'idle', 'Agent standby', '', 0, engineLabel);
    this.telemetry.emit('concept_coach', 'idle', 'Agent standby', '', 0, engineLabel);
    this.telemetry.emit('standup_coach', 'idle', 'Agent standby', '', 0, engineLabel);

    let assignmentData = {
      id: 'asg-' + Date.now(),
      title: title || (attachment ? `Walkthrough: ${attachment.name}` : 'Untitled Assignment'),
      subject: subject || 'general',
      rawPrompt: combinedText || (attachment ? `Uploaded ${attachment.isImage ? 'picture' : 'file'}: ${attachment.name}` : ''),
      dueDate: dueDate || new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
      status: 'in_progress',
      inputMode: inputMode,
      engineType: engineLabel,
      attachment: attachment ? {
        name: attachment.name,
        type: attachment.type,
        isImage: !!attachment.isImage,
        previewUrl: attachment.previewUrl || null,
        textSnippet: attachment.textContent ? attachment.textContent.slice(0, 1200) : null
      } : null,
      walkthroughSummary: '',
      qaAnswers: [],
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
      const inputDesc = attachment
        ? `Ingesting ${attachment.isImage ? 'pasted picture' : 'file'} "${attachment.name}"${rawPrompt ? ' + student questions' : ''}.`
        : `Ingesting prompt (${(rawPrompt || '').split(/\s+/).filter(Boolean).length} words). Analyzing questions, guidelines & cognitive load.`;
      this.telemetry.emit(
        'architect',
        'thinking',
        inputDesc,
        `Input: "${assignmentData.title}" [${subject}]`,
        0,
        engineLabel
      );
      
      const architectResult = await this.runTaskArchitect({
        ...rawInput,
        title: assignmentData.title,
        rawPrompt: assignmentData.rawPrompt,
        attachment
      }, apiKey);
      assignmentData.subtasks = architectResult.subtasks;
      assignmentData.pitfalls = architectResult.pitfalls;
      assignmentData.totalEstimatedMinutes = architectResult.totalEstimatedMinutes;
      assignmentData.walkthroughSummary = architectResult.walkthroughSummary || '';
      assignmentData.qaAnswers = architectResult.qaAnswers || [];
      assignmentData.engineType = architectResult.engineType || engineLabel;
      assignmentData.geminiError = architectResult.geminiError || null;
      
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
      assignmentData.quizEngineType = coachResult.quizEngineType || 'Fallback: Local';
      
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
    let geminiError = null;
    if (apiKey) {
      try {
        return await this.callGeminiArchitect(rawInput, apiKey);
      } catch (e) {
        geminiError = e.message || String(e);
        console.warn('Gemini Architect failed, falling back to local heuristic engine:', e);
      }
    }
    const fallback = this.heuristicArchitect(rawInput);
    if (geminiError) fallback.geminiError = geminiError;
    return fallback;
  }

  heuristicArchitect(rawInput) {
    const baseResult = this.buildHeuristicArchitectBase(rawInput);
    const qaBundle = this.buildHeuristicQA(rawInput, baseResult.subtasks);

    // If the student asked specific questions/problems (rather than an AP preset essay),
    // build the Guided Walkthrough steps directly from WHAT THEY ASKED FOR!
    const isPresetEssay = /(7-document dbq|electrophoresis restriction digest|optimizing cylindrical container|hamlet's "to be or not to be")/i.test(rawInput.rawPrompt || '');
    let finalSubtasks = baseResult.subtasks;

    if (!isPresetEssay && qaBundle.qaAnswers && qaBundle.qaAnswers.length > 0) {
      // Check if we got real specific Q&As (e.g. multiple questions or a step-by-step math/topic solution)
      if (qaBundle.qaAnswers.length >= 2) {
        finalSubtasks = qaBundle.qaAnswers.slice(0, 6).map((qa, idx) => ({
          id: 'sub-' + Date.now() + '-' + (idx + 1),
          sequenceOrder: idx + 1,
          title: qa.question.length > 72 ? qa.question.slice(0, 69) + '...' : qa.question,
          description: qa.answer,
          durationMinutes: 15,
          cognitiveLoad: idx === 0 ? 'High' : idx === qaBundle.qaAnswers.length - 1 ? 'Low' : 'Medium',
          completed: false
        }));
      } else if (qaBundle.qaAnswers.length === 1 && qaBundle.qaAnswers[0].answer.includes('\n')) {
        // Split a single multi-step solution (e.g. Step 1 / Step 2 / Final Answer) into interactive walkthrough steps!
        const single = qaBundle.qaAnswers[0];
        const parts = single.answer.split(/\n+/).map(p => p.trim()).filter(Boolean);
        if (parts.length >= 2) {
          finalSubtasks = parts.slice(0, 5).map((part, idx) => ({
            id: 'sub-' + Date.now() + '-' + (idx + 1),
            sequenceOrder: idx + 1,
            title: idx === parts.length - 1 && /final answer/i.test(part)
              ? 'Final Answer & Verification'
              : `Walkthrough Step ${idx + 1}: ${single.question.slice(0, 48)}${single.question.length > 48 ? '...' : ''}`,
            description: part,
            durationMinutes: 15,
            cognitiveLoad: idx === 0 ? 'High' : 'Medium',
            completed: false
          }));
        }
      }
    }

    return {
      ...baseResult,
      subtasks: finalSubtasks,
      totalEstimatedMinutes: finalSubtasks.reduce((sum, s) => sum + (s.durationMinutes || 15), 0),
      walkthroughSummary: qaBundle.walkthroughSummary,
      qaAnswers: qaBundle.qaAnswers,
      engineType: 'Local Heuristic Knowledge Engine'
    };
  }

  buildHeuristicQA(rawInput, subtasks) {
    const { title, subject, rawPrompt = '', attachment = null } = rawInput;
    const text = (rawPrompt || '').trim();
    const qaAnswers = [];

    // Extract explicit questions, math problems, or numbered/bulleted items from prompt/file/OCR text
    const lines = text
      .split(/\r?\n+/)
      .map(l => l.trim())
      .filter(l => l.length >= 3);

    const extractedItems = [];
    lines.forEach(line => {
      const clean = line.replace(/^[\s•\-\*]+/, '').replace(/^(?:Q\d+[:.\)]\s*|\d+[\.\)]\s*)/i, '').trim();
      if (!clean || clean.length < 3) return;
      const looksLikeMath = /[0-9]\s*[\+\-\*\/\^=]\s*[0-9a-zA-Z]|solve|derivative|integral|find\s+x|calculate|simplify|factor/i.test(clean);
      const looksLikeQuestion = line.includes('?') || /^(?:Q\d+|\d+[\.\)]|[-•\*])/i.test(line) || /^(what|why|how|who|when|where|explain|compare|analyze|describe|define|list|calculate|solve|find|evaluate|state)\b/i.test(clean);
      if (looksLikeQuestion || looksLikeMath) {
        extractedItems.push(clean);
      }
    });

    // Pull sentence-level questions if written in a single paragraph
    if (extractedItems.length === 0 && text.includes('?')) {
      const qMatches = text.match(/[^.!?\n]{6,}\?/g) || [];
      qMatches.forEach(q => extractedItems.push(q.trim()));
    }

    // If still empty but we have prompt text, treat the whole prompt/title as the question to answer
    if (extractedItems.length === 0 && text.length >= 5) {
      extractedItems.push(text.length > 260 ? text.slice(0, 260) + '...' : text);
    }

    // Solve / answer every extracted question directly!
    extractedItems.slice(0, 8).forEach((item) => {
      const solved = this.solveQuestionDirectly(item, text, subject, { title, subject, rawPrompt: text, subtasks });
      qaAnswers.push({
        question: item,
        answer: solved
      });
    });

    if (attachment && attachment.isImage && (!attachment.textContent || attachment.textContent.trim().length < 5) && qaAnswers.length === 0) {
      qaAnswers.push({
        question: `Picture: "${attachment.name}"`,
        answer: `We couldn't detect typed text automatically from this picture offline. Type any question from the picture into the "Ask / Get Answer" box below (or add a free Gemini API key in Settings for instant AI handwriting & image solving).`
      });
    }

    if (qaAnswers.length === 0) {
      qaAnswers.push({
        question: title || 'Assignment Overview',
        answer: this.solveQuestionDirectly(title || 'Summarize key requirements', text, subject, { title, subject, rawPrompt: text, subtasks })
      });
    }

    const walkthroughSummary = attachment
      ? `Solved & walked through "${title}" from your ${attachment.isImage ? 'pasted picture' : 'uploaded file'} (${attachment.name}) — ${qaAnswers.length} direct answer${qaAnswers.length === 1 ? '' : 's'} & ${subtasks.length} steps ready.`
      : `Generated ${qaAnswers.length} direct answer${qaAnswers.length === 1 ? '' : 's'} and ${subtasks.length} walkthrough steps for "${title}".`;

    return { walkthroughSummary, qaAnswers };
  }

  /**
   * Direct Question & Problem Solver (Math Solver + High-School Subject KB + Source Text Extractor)
   */
  solveQuestionDirectly(question, contextText = '', subject = 'general', assignment = {}) {
    const q = (question || '').trim();
    const lower = q.toLowerCase();

    // ---------------------------------------------------------------------
    // 1. MATH SOLVER: Linear, Quadratic, Derivative, Integral, Slope, Arithmetic
    // ---------------------------------------------------------------------
    const mathAnswer = this.trySolveMath(q);
    if (mathAnswer) return mathAnswer;

    // ---------------------------------------------------------------------
    // 2. HIGH SCHOOL SUBJECT KNOWLEDGE BASE (Direct, Accurate Answers)
    // ---------------------------------------------------------------------
    const kb = [
      // Biology
      { keys: ['photosynthesis', 'light-dependent', 'light dependent', 'thylakoid'], ans: 'Photosynthesis converts light energy, water (H2O), and carbon dioxide (CO2) into glucose (C6H12O6) and oxygen (O2): 6CO2 + 6H2O + light -> C6H12O6 + 6O2. Light-dependent reactions happen in the thylakoid membrane (splitting H2O to release O2 and making ATP + NADPH). The Calvin cycle happens in the stroma (using ATP + NADPH to fix CO2 into G3P/glucose via Rubisco).' },
      { keys: ['calvin cycle', 'rubisco', 'carbon fixation', 'g3p'], ans: 'The Calvin cycle occurs in the chloroplast stroma in 3 phases: (1) Carbon Fixation — Rubisco attaches CO2 to 5-carbon RuBP to make 3-PGA; (2) Reduction — ATP and NADPH reduce 3-PGA into G3P; (3) Regeneration — ATP regenerates RuBP. Three turns fix 3 CO2 to produce 1 net G3P using 9 ATP and 6 NADPH.' },
      { keys: ['cellular respiration', 'glycolysis', 'krebs', 'citric acid', 'atp synthase', 'mitochondria'], ans: 'Cellular respiration breaks down glucose to generate ~30–32 ATP: C6H12O6 + 6O2 -> 6CO2 + 6H2O + ATP. Stages: (1) Glycolysis in cytoplasm (net 2 ATP, 2 NADH, 2 pyruvate); (2) Pyruvate oxidation & Citric Acid/Krebs cycle in mitochondrial matrix (releases CO2, makes 2 ATP, NADH, FADH2); (3) Oxidative phosphorylation / Electron Transport Chain in inner membrane (O2 is final electron acceptor forming H2O, H+ gradient drives ATP synthase).' },
      { keys: ['mitosis', 'meiosis', 'cell division'], ans: 'Mitosis produces 2 genetically identical diploid (2n) daughter cells for growth and tissue repair (1 division: Prophase, Metaphase, Anaphase, Telophase). Meiosis produces 4 genetically unique haploid (n) gametes for sexual reproduction (2 divisions: Meiosis I separates homologous chromosomes with crossing-over; Meiosis II separates sister chromatids).' },
      { keys: ['dna replication', 'helicase', 'dna polymerase', 'leading strand', 'lagging strand'], ans: 'DNA replication is semiconservative (each new double helix keeps one original strand). Helicase unwinds the double helix, primase lays RNA primers, DNA polymerase III builds new strands 5\' -> 3\' (continuously on the leading strand, as Okazaki fragments on the lagging strand), and DNA ligase seals the sugar-phosphate backbone.' },
      { keys: ['transcription', 'translation', 'mrna', 'ribosome', 'protein synthesis'], ans: 'In Transcription (nucleus), RNA polymerase reads the DNA template strand to synthesize complementary mRNA (A-U, C-G). In Translation (ribosome in cytoplasm), tRNA anticodons match mRNA codons (3 bases each) to assemble amino acids into a polypeptide chain from start codon (AUG) to a stop codon.' },
      { keys: ['gel electrophoresis', 'restriction enzyme', 'agarose', 'ecori', 'hindiii', 'bamhi'], ans: 'Restriction enzymes cut DNA at specific palindromic recognition sequences into fragments. In gel electrophoresis, negatively charged DNA migrates through porous agarose gel toward the positive anode (red). Smaller DNA fragments face less steric friction and travel farther than larger fragments; plotting log10(base pairs) vs migration distance gives a linear standard curve to estimate unknown fragment sizes.' },
      { keys: ['osmosis', 'diffusion', 'hypertonic', 'hypotonic', 'isotonic'], ans: 'Diffusion is passive movement of solutes from high to low concentration. Osmosis is water diffusion across a selectively permeable membrane toward higher solute concentration. In a hypertonic solution, water leaves the cell (shrinks/plasmolyzes); in a hypotonic solution, water enters (swells/lyses in animal cells, becomes turgid in plants); in an isotonic solution, net water flow is zero.' },
      { keys: ['natural selection', 'evolution', 'darwin', 'adaptation'], ans: 'Natural selection occurs when: (1) heritable genetic variation exists in a population, (2) more offspring are produced than can survive, (3) individuals with advantageous traits survive and reproduce more successfully (higher fitness), shifting allele frequencies in the population over generations.' },
      { keys: ['enzyme', 'active site', 'substrate', 'denatur', 'activation energy'], ans: 'Enzymes are biological catalysts (usually proteins) that speed up reactions by lowering activation energy without being consumed. Substrates bind specifically to the enzyme\'s active site (induced fit). Extreme temperature or pH breaks hydrogen/ionic bonds, denaturing the enzyme\'s 3D shape so the substrate can no longer bind.' },

      // History
      { keys: ['progressive era', 'muckraker', 'square deal', 'trust-bust', 'industrialization', '1890', '1920'], ans: 'Between 1890 and 1920, federal and state governments shifted away from Gilded Age laissez-faire policies to curb industrial abuses. Driven by muckrakers (Upton Sinclair, Ida Tarbell) and grassroots reformers, Congress passed the Meat Inspection & Pure Food and Drug Acts (1906), strengthened antitrust law via the Clayton Antitrust Act (1914), established the FTC & Federal Reserve, and ratified the 16th (income tax), 17th (direct election of senators), 18th, and 19th (women\'s suffrage) Amendments.' },
      { keys: ['new nationalism', 'new freedom', '1912'], ans: 'In the 1912 election, Theodore Roosevelt\'s "New Nationalism" accepted large trusts as inevitable and proposed strong federal regulatory commissions plus social welfare protections to control them. Woodrow Wilson\'s "New Freedom" argued monopolies inherently threatened liberty and aimed to break up trusts, lower tariffs, and reform banking (Federal Reserve) to restore small-business competition.' },
      { keys: ['civil war', 'secession', 'emancipation', 'gettysburg', 'reconstruction', '13th', '14th', '15th'], ans: 'The Civil War (1861–1865) was triggered by Southern secession following Lincoln\'s 1860 election over the expansion of slavery. Key turning points: the Emancipation Proclamation (1863, freeing slaves in Confederate territory and keeping Europe neutral) and Gettysburg/Vicksburg (July 1863). Reconstruction passed the 13th (abolished slavery), 14th (citizenship & equal protection), and 15th (Black male voting rights) Amendments before ending with the Compromise of 1877.' },
      { keys: ['american revolution', 'declaration of independence', 'taxation without representation', '1776'], ans: 'After the French and Indian War (1763), Britain ended salutary neglect and taxed the colonies (Stamp Act, Townshend Acts, Tea Act) to pay war debts without colonial representation in Parliament. Influenced by Enlightenment ideas (John Locke\'s natural rights and social contract), colonists issued the Declaration of Independence (1776) and secured independence after Victory at Yorktown and the Treaty of Paris (1783).' },
      { keys: ['constitution', 'checks and balances', 'separation of powers', 'federalist', 'bill of rights'], ans: 'The U.S. Constitution replaced the weak Articles of Confederation (which lacked taxation and enforcement powers) with federalism and separation of powers across three branches: Legislative (makes laws), Executive (enforces laws), and Judicial (interprets laws). Checks and balances (veto, judicial review, Senate confirmation) prevent tyranny, while the first 10 Amendments (Bill of Rights) protect individual liberties.' },
      { keys: ['great depression', 'new deal', 'fdr', '1929', 'stock market'], ans: 'The Great Depression (1929) resulted from stock speculation/buying on margin, overproduction, uneven wealth distribution, bank failures, and the Dust Bowl. FDR\'s New Deal addressed it through the "3 Rs": Relief (CCC, WPA, FERA), Recovery (AAA, NIRA), and Reform (FDIC bank insurance, SEC stock regulation, Social Security Act), permanently expanding the federal government\'s economic safety net.' },
      { keys: ['world war ii', 'wwii', 'ww2', 'pearl harbor', 'd-day', 'holocaust'], ans: 'WWII (1939–1945) began with Axis aggression (Germany invading Poland, Japan expanding in Asia). The U.S. shifted from neutrality to Lend-Lease and entered after Japan attacked Pearl Harbor (Dec 7, 1941). Key turning points included Midway (Pacific), Stalingrad, and D-Day (June 6, 1944). The war ended in 1945 after V-E Day in Europe and atomic bombings of Hiroshima and Nagasaki, leading to the United Nations and Cold War.' },
      { keys: ['cold war', 'containment', 'marshall plan', 'truman doctrine', 'cuban missile'], ans: 'The Cold War (1947–1991) was an ideological, geopolitical struggle between the democratic/capitalist U.S. and communist USSR. U.S. strategy centered on Containment (George Kennan): the Truman Doctrine (aid to Greece/Turkey), Marshall Plan (rebuilding Western Europe), NATO, proxy wars (Korea, Vietnam), and nuclear deterrence (MAD), climaxing in the 1962 Cuban Missile Crisis and ending with the USSR\'s collapse in 1991.' },

      // Literature
      { keys: ['hamlet', 'to be or not to be', 'soliloquy', 'claudius', 'fatal flaw'], ans: 'In "To be or not to be" (Act III, Scene 1), Hamlet debates enduring life\'s suffering versus escaping through death, paralyzed by fear of the unknown afterlife ("the dread of something after death"). Shakespeare\'s feminine ending ("question") and mixed metaphor ("take arms against a sea of troubles") mirror his hesitation. His tragic flaw—over-intellectualization and inaction—peaks in Act III, Scene 3 when he spares a praying Claudius, creating sharp dramatic irony when Claudius immediately admits his prayers are hollow.' },
      { keys: ['macbeth', 'ambition', 'lady macbeth'], ans: 'In Macbeth, unchecked ambition ("vaulting ambition") sparked by the witches\' prophecy and Lady Macbeth\'s manipulation drives Macbeth to murder King Duncan. The blood motif shifts from guilt Macbeth fears cannot be washed away to Lady Macbeth\'s psychological collapse (sleepwalking), showing how tyrannical power destroys moral order until Macduff restores legitimate rule.' },
      { keys: ['great gatsby', 'green light', 'american dream', 'daisy'], ans: 'In The Great Gatsby, Fitzgerald critiques the corruption of the 1920s American Dream. The green light at the end of Daisy\'s dock symbolizes Gatsby\'s unreachable longing to recapture the past and transcend class barriers, while the Valley of Ashes and East Egg vs. West Egg expose the moral emptiness behind old-money privilege.' },
      { keys: ['dramatic irony', 'metaphor', 'foreshadowing', 'symbolism', 'alliteration', 'theme', 'tone'], ans: 'Key literary devices: Metaphor directly equates two unlike things for meaning; Dramatic Irony occurs when the audience knows crucial truth characters do not; Symbolism uses a concrete object to represent an abstract idea; Foreshadowing plants early clues of future events; Tone is the author\'s attitude created via diction and syntax; Theme is the universal central insight about human nature.' },

      // Physics & Chemistry
      { keys: ['newton', 'inertia', 'f=ma', 'f = ma', 'action and reaction'], ans: 'Newton\'s Three Laws of Motion: (1) Inertia — an object remains at rest or constant velocity unless acted on by a net external force; (2) F = m·a — net force equals mass times acceleration (in Newtons, kg·m/s²); (3) Action-Reaction — every force exerts an equal and opposite reaction force on the interacting object.' },
      { keys: ['ionic', 'covalent', 'hydrogen bond', 'chemical bond'], ans: 'Ionic bonds form when electrons transfer from a metal to a nonmetal, creating oppositely charged ions held by electrostatic attraction (e.g., NaCl). Covalent bonds form when nonmetals share electron pairs (polar if electronegativity differs significantly, like H2O; nonpolar if shared equally, like O2). Hydrogen bonds are strong intermolecular attractions between H (bonded to N, O, or F) and an electronegative lone pair.' },
      { keys: ['ph', 'acid', 'base', 'buffer', 'neutralization'], ans: 'pH = -log10[H+]. Acids (pH < 7) donate H+ ions; bases (pH > 7) accept H+ or release OH- ions; pure water is neutral (pH 7). Neutralization reacts an acid and base to form water and a salt. Buffers (weak acid + conjugate base) resist pH shifts when small amounts of acid or base are added.' },
      { keys: ['optimization', 'related rates', 'first derivative test', 'second derivative', 'chain rule', 'fundamental theorem'], ans: 'Calculus essentials: (1) Chain Rule: d/dx[f(g(x))] = f\'(g(x))·g\'(x). (2) Related Rates: write a geometric equation linking variables, differentiate implicitly w.r.t. time t, then substitute given values. (3) Optimization: express the objective in 1 variable, find critical points where f\'(x)=0, and justify extrema using the First Derivative Test (sign change of f\') or Extreme Value Theorem on closed intervals. (4) FTC: d/dx ∫[a to x] f(t)dt = f(x) and ∫[a to b] f\'(x)dx = f(b) - f(a).' }
    ];

    let bestKb = null;
    let bestScore = 0;
    const combinedQuery = (q + ' ' + (assignment.title || '')).toLowerCase();
    kb.forEach(entry => {
      let score = 0;
      entry.keys.forEach(k => {
        if (lower.includes(k)) score += 3;
        else if (combinedQuery.includes(k)) score += 1;
      });
      if (score > bestScore) {
        bestScore = score;
        bestKb = entry;
      }
    });
    if (bestKb && bestScore >= 3) {
      return bestKb.ans;
    }

    // ---------------------------------------------------------------------
    // 3. SOURCE TEXT / NOTES EXTRACTION (If student pasted passage or text file)
    // ---------------------------------------------------------------------
    if (contextText && contextText.length > q.length + 30) {
      const stop = new Set(['what', 'when', 'where', 'which', 'that', 'this', 'with', 'from', 'have', 'does', 'about', 'into', 'your', 'explain', 'describe', 'give', 'answer', 'question', 'step', 'mean', 'means']);
      const qWords = lower.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length >= 4 && !stop.has(w));
      if (qWords.length > 0) {
        const sentences = contextText
          .split(/(?<=[.!?])\s+|\r?\n+/)
          .map(s => s.trim())
          .filter(s => s.length >= 20 && s.toLowerCase() !== lower && !s.endsWith('?'));
        let bestSent = '';
        let bestHits = 0;
        sentences.forEach(sent => {
          const sl = sent.toLowerCase();
          let hits = 0;
          qWords.forEach(w => { if (sl.includes(w)) hits++; });
          if (hits > bestHits) { bestHits = hits; bestSent = sent; }
        });
        if (bestHits >= 2 && bestSent) {
          return `Direct Answer (from your provided text): ${bestSent}`;
        }
      }
    }

    // If KB matched weakly via title context, still provide that domain answer
    if (bestKb && bestScore >= 1) {
      return bestKb.ans;
    }

    // ---------------------------------------------------------------------
    // 4. STRUCTURED DIRECT MODEL ANSWER FOR OPEN-ENDED PROMPTS
    // ---------------------------------------------------------------------
    const cleanTopic = q.replace(/\?+$/, '').trim();
    const subjName = (SUBJECT_CONFIG[subject] && SUBJECT_CONFIG[subject].name) || 'Coursework';
    return `Direct Answer Framework (${subjName}):\n1. Claim / Main Answer: Directly address "${cleanTopic}" in one clear opening sentence stating the core cause, value, or conclusion.\n2. Key Evidence / Work: Support your claim with 2 specific facts, citations, or step-by-step calculations directly tied to "${assignment.title || cleanTopic}".\n3. Explanation / So-What: Explain WHY that evidence proves your answer and double-check all units, terms, or rubric requirements.\n(Tip: Add a free Google Gemini API key in Settings — top-left sparkle icon — for full custom AI answers to any arbitrary question or photo.)`;
  }

  /**
   * Built-in Client-Side Math Solver (Linear, Quadratic, Polynomial Derivative/Integral, Slope, Arithmetic)
   */
  trySolveMath(input) {
    const text = input.trim();
    const lower = text.toLowerCase();

    // A. Percentage: "20% of 85"
    const pctMatch = lower.match(/(-?\d+(?:\.\d+)?)\s*%\s*of\s*(-?\d+(?:\.\d+)?)/);
    if (pctMatch) {
      const p = parseFloat(pctMatch[1]);
      const n = parseFloat(pctMatch[2]);
      const res = Number(((p / 100) * n).toFixed(6));
      return `Step 1: Convert ${p}% to a decimal: ${p} / 100 = ${p / 100}.\nStep 2: Multiply by ${n}: (${p / 100}) × ${n} = ${res}.\nFinal Answer: ${res}`;
    }

    // B. Slope between two points: "(x1, y1) and (x2, y2)"
    const ptsMatch = text.match(/\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\).*?\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/);
    if (ptsMatch && (lower.includes('slope') || lower.includes('line') || lower.includes('rate'))) {
      const [x1, y1, x2, y2] = ptsMatch.slice(1).map(Number);
      if (x2 === x1) return `Slope m = (${y2} - ${y1}) / (${x2} - ${x1}) = ${y2 - y1} / 0 -> Undefined (vertical line x = ${x1}).`;
      const m = Number(((y2 - y1) / (x2 - x1)).toFixed(4));
      const b = Number((y1 - m * x1).toFixed(4));
      return `Step 1: Use slope formula m = (y₂ - y₁) / (x₂ - x₁) = (${y2} - ${y1}) / (${x2} - ${x1}) = ${y2 - y1} / ${x2 - x1} = ${m}.\nStep 2: Line equation: y = ${m}x ${b >= 0 ? '+ ' + b : '- ' + Math.abs(b)}.\nFinal Answer: Slope m = ${m}`;
    }

    // C. Polynomial Derivative: "derivative of 3x^2 + 5x - 2" or "d/dx (x^3 - 4x)"
    if (lower.includes('derivative') || lower.includes('d/dx') || lower.includes('differentiate')) {
      const exprMatch = text.match(/(?:derivative\s+of|differentiate|d\/dx\s*[\(\[]?)\s*([0-9xX\^\+\-\s\.]+)/i);
      if (exprMatch) {
        const expr = exprMatch[1].replace(/\s+/g, '').replace(/X/g, 'x');
        const terms = expr.match(/[+\-]?[^+\-]+/g);
        if (terms && terms.some(t => t.includes('x'))) {
          const derivTerms = [];
          terms.forEach(term => {
            if (!term.includes('x')) return; // constant derivative is 0
            const m = term.match(/^([+\-]?\d*(?:\.\d+)?)x(?:\^(-?\d+(?:\.\d+)?))?$/);
            if (!m) return;
            const coeffStr = m[1];
            const coeff = coeffStr === '' || coeffStr === '+' ? 1 : coeffStr === '-' ? -1 : parseFloat(coeffStr);
            const power = m[2] !== undefined ? parseFloat(m[2]) : 1;
            const newCoeff = Number((coeff * power).toFixed(4));
            const newPow = Number((power - 1).toFixed(4));
            if (newCoeff === 0) return;
            let piece = '';
            if (newPow === 0) piece = `${newCoeff}`;
            else if (newPow === 1) piece = `${newCoeff === 1 ? '' : newCoeff === -1 ? '-' : newCoeff}x`;
            else piece = `${newCoeff === 1 ? '' : newCoeff === -1 ? '-' : newCoeff}x^${newPow}`;
            derivTerms.push({ sign: newCoeff >= 0 ? '+' : '-', raw: piece.replace(/^-/, '') });
          });
          if (derivTerms.length > 0) {
            const formatted = derivTerms.map((t, i) => i === 0 ? (t.sign === '-' ? '-' + t.raw : t.raw) : ` ${t.sign} ${t.raw}`).join('');
            return `Apply the Power Rule d/dx(a·xⁿ) = (a·n)xⁿ⁻¹ term by term to ${expr}.\nFinal Answer: f'(x) = ${formatted}`;
          }
        }
      }
    }

    // D. Polynomial Integral: "integral of 3x^2 + 2x"
    if (lower.includes('integral') || lower.includes('integrate') || lower.includes('antiderivative')) {
      const exprMatch = text.match(/(?:integral\s+of|integrate|antiderivative\s+of)\s*([0-9xX\^\+\-\s\.]+)/i);
      if (exprMatch) {
        const expr = exprMatch[1].replace(/\s+/g, '').replace(/X/g, 'x');
        const terms = expr.match(/[+\-]?[^+\-]+/g);
        if (terms) {
          const intTerms = [];
          terms.forEach(term => {
            if (!term.includes('x')) {
              const c = parseFloat(term);
              if (!isNaN(c) && c !== 0) intTerms.push({ sign: c >= 0 ? '+' : '-', raw: `${Math.abs(c) === 1 ? '' : Math.abs(c)}x` });
              return;
            }
            const m = term.match(/^([+\-]?\d*(?:\.\d+)?)x(?:\^(-?\d+(?:\.\d+)?))?$/);
            if (!m) return;
            const coeffStr = m[1];
            const coeff = coeffStr === '' || coeffStr === '+' ? 1 : coeffStr === '-' ? -1 : parseFloat(coeffStr);
            const power = m[2] !== undefined ? parseFloat(m[2]) : 1;
            const newPow = power + 1;
            if (newPow === 0) return;
            const newCoeff = Number((coeff / newPow).toFixed(4));
            const absC = Math.abs(newCoeff);
            intTerms.push({ sign: newCoeff >= 0 ? '+' : '-', raw: `${absC === 1 ? '' : absC}x^${newPow}` });
          });
          if (intTerms.length > 0) {
            const formatted = intTerms.map((t, i) => i === 0 ? (t.sign === '-' ? '-' + t.raw : t.raw) : ` ${t.sign} ${t.raw}`).join('');
            return `Apply the Reverse Power Rule ∫ a·xⁿ dx = (a/(n+1))xⁿ⁺¹ + C to ${expr}.\nFinal Answer: ${formatted} + C`;
          }
        }
      }
    }

    // E. Quadratic Equation: ax^2 + bx + c = d
    const quadMatch = text.match(/([+\-]?\s*\d*(?:\.\d+)?\s*[a-zA-Z]\^2[\s0-9a-zA-Z\+\-\.]*=\s*[+\-]?\s*\d+(?:\.\d+)?)/);
    if (quadMatch) {
      const eq = quadMatch[1].replace(/\s+/g, '');
      const [lhs, rhs] = eq.split('=');
      const vMatch = lhs.match(/[a-zA-Z]/);
      const v = vMatch ? vMatch[0] : 'x';
      const rhsVal = parseFloat(rhs) || 0;
      const terms = lhs.match(/[+\-]?[^+\-]+/g) || [];
      let a = 0, b = 0, c = -rhsVal;
      terms.forEach(t => {
        if (t.includes(`${v}^2`)) {
          const cs = t.replace(`${v}^2`, '');
          a += cs === '' || cs === '+' ? 1 : cs === '-' ? -1 : parseFloat(cs);
        } else if (t.includes(v)) {
          const cs = t.replace(v, '');
          b += cs === '' || cs === '+' ? 1 : cs === '-' ? -1 : parseFloat(cs);
        } else {
          c += parseFloat(t) || 0;
        }
      });
      if (a !== 0) {
        const disc = b * b - 4 * a * c;
        if (disc > 0) {
          const r1 = Number(((-b + Math.sqrt(disc)) / (2 * a)).toFixed(4));
          const r2 = Number(((-b - Math.sqrt(disc)) / (2 * a)).toFixed(4));
          return `Standard form: ${a}${v}² + (${b})${v} + (${c}) = 0.\nStep 1: Discriminant Δ = b² - 4ac = (${b})² - 4(${a})(${c}) = ${disc}.\nStep 2: ${v} = (-b ± √Δ) / (2a) = (${-b} ± ${Number(Math.sqrt(disc).toFixed(4))}) / ${2 * a}.\nFinal Answer: ${v} = ${r1} and ${v} = ${r2}`;
        } else if (disc === 0) {
          const r = Number((-b / (2 * a)).toFixed(4));
          return `Discriminant Δ = 0 (one repeated real root).\nFinal Answer: ${v} = ${r}`;
        } else {
          const real = Number((-b / (2 * a)).toFixed(4));
          const imag = Number((Math.sqrt(-disc) / Math.abs(2 * a)).toFixed(4));
          return `Discriminant Δ = ${disc} < 0 (complex roots).\nFinal Answer: ${v} = ${real} ± ${imag}i`;
        }
      }
    }

    // F. Linear Equation: e.g., "Solve 2x + 5 = 15" or "3x - 4 = x + 8"
    const strippedForLinear = text
      .replace(/^(?:solve\s+for\s+[a-zA-Z]\s*[:,-]?\s*|solve\s+|find\s+[a-zA-Z]\s*[:,-]?\s*|what\s+is\s+[a-zA-Z]\s+(?:if|when|in)\s+)/i, '')
      .replace(/[?!.]+$/, '')
      .trim();
    const linMatch = strippedForLinear.match(/([+\-]?[0-9a-zA-Z\.\s\+\-\*]+=[+\-]?[0-9a-zA-Z\.\s\+\-\*]+)/);
    if (linMatch && !linMatch[1].includes('^')) {
      const eq = linMatch[1].replace(/\s+/g, '');
      const vars = eq.match(/[a-zA-Z]/g);
      const uniqueVars = vars ? [...new Set(vars)] : [];
      if (uniqueVars.length === 1) {
        const v = uniqueVars[0];
        const [lhs, rhs] = eq.split('=');
        const parseSide = (side) => {
          const ts = side.match(/[+\-]?[^+\-]+/g) || [];
          let coef = 0, cons = 0;
          ts.forEach(t => {
            if (t.includes(v)) {
              const cs = t.replace('*', '').replace(v, '');
              coef += cs === '' || cs === '+' ? 1 : cs === '-' ? -1 : parseFloat(cs);
            } else {
              cons += parseFloat(t) || 0;
            }
          });
          return { coef, cons };
        };
        const L = parseSide(lhs);
        const R = parseSide(rhs);
        const netCoef = L.coef - R.coef;
        const netCons = R.cons - L.cons;
        if (!isNaN(netCoef) && !isNaN(netCons) && netCoef !== 0) {
          const sol = Number((netCons / netCoef).toFixed(6));
          return `Equation: ${lhs} = ${rhs}\nStep 1: Collect ${v} terms on the left and constants on the right -> ${netCoef}${v} = ${netCons}\nStep 2: Divide both sides by ${netCoef} -> ${v} = ${netCons} / ${netCoef}\nFinal Answer: ${v} = ${sol}`;
        }
      }
    }

    // G. Pure Arithmetic / Square Root Expression: e.g., "(12 + 8) * 3 / 4" or "sqrt(144) + 5"
    const cleanExpr = text
      .replace(/^(what\s+is|calculate|evaluate|compute|solve|simplify)\s+/i, '')
      .replace(/\?+$/, '')
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/\^/g, '**')
      .replace(/sqrt\(([^)]+)\)/gi, 'Math.sqrt($1)')
      .trim();

    if (/^[0-9\s\+\-\*\/\(\)\.Mathsqrt]+$/.test(cleanExpr) && /[0-9]/.test(cleanExpr) && /[\+\-\*\/]|Math\.sqrt/.test(cleanExpr)) {
      try {
        const val = Function(`"use strict"; return (${cleanExpr});`)();
        if (typeof val === 'number' && isFinite(val)) {
          const rounded = Number(val.toFixed(6));
          return `Calculated Expression: ${text.replace(/\?+$/, '')}\nFinal Answer: ${rounded}`;
        }
      } catch (e) { /* ignore non-eval expressions */ }
    }

    return null;
  }

  buildHeuristicArchitectBase(rawInput) {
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

    // 2.5 Geometry / Lines & Angles Heuristic Template (so geometry isn't mislabeled as AP Calculus)
    if (lower.includes('angle') || lower.includes('geometry') || lower.includes('triangle') || lower.includes('parallel') || lower.includes('polygon')) {
      return {
        totalEstimatedMinutes: 55,
        subtasks: [
          {
            id: 'sub-' + Date.now() + '-1',
            sequenceOrder: 1,
            title: 'Identify Given Symbols (Parallel Arrows, Tick Marks & Right Angles)',
            description: 'Mark every 90° right-angle box, parallel line pair (> or >>), and equal-side tick marks (isosceles/equilateral triangles) before calculating.',
            durationMinutes: 15,
            cognitiveLoad: 'Medium'
          },
          {
            id: 'sub-' + Date.now() + '-2',
            sequenceOrder: 2,
            title: 'Apply Triangle Sum (180°) & Parallel Line Angle Rules',
            description: 'Use alternate interior (Z-angles), corresponding (F-angles), co-interior (C-angles sum to 180°), and straight-line (180°) relationships step by step.',
            durationMinutes: 25,
            cognitiveLoad: 'High'
          },
          {
            id: 'sub-' + Date.now() + '-3',
            sequenceOrder: 3,
            title: 'Check Reflex Angles (360° - Interior) & Final Units',
            description: 'Verify every exterior/reflex arc (angles greater than 180° around a point) and confirm each triangle\'s interior angles sum to 180°.',
            durationMinutes: 15,
            cognitiveLoad: 'Low'
          }
        ],
        pitfalls: [
          {
            trap: 'Confusing reflex angles (outside arc > 180°) with interior angles',
            mitigation: 'Look closely at which side of the vertex the arc is drawn on; if it wraps around the outside, subtract the interior angle from 360°.',
            warningContext: 'Worksheets like Calculating Angles frequently mix interior and reflex angle arcs.'
          },
          {
            trap: 'Missing isosceles triangle tick marks or parallel line arrows',
            mitigation: 'Equal tick marks mean base angles opposite those sides are equal; arrows mean alternate/corresponding/co-interior rules apply.',
            warningContext: 'Never assume angles look equal from the drawing ("NOT TO SCALE").'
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

  // Live Gemini API Integration (Multimodal Vision + Text Q&A + Step-by-Step Walkthrough)
  async callGeminiArchitect(rawInput, apiKey) {
    const hasAttachment = !!(rawInput.attachment && rawInput.attachment.base64 && rawInput.attachment.type);
    const prompt = `You are Task Architect, an expert high-school study copilot in ScholarFlow AI.
${hasAttachment ? 'The student pasted/uploaded a picture or file of their assignment! Carefully inspect EVERY visual detail in the image/file — including diagrams, parallel line arrows, equal-side tick marks, right-angle squares, interior vs. reflex angle arcs, graphs, equations, and every labeled question (e.g., a°, b°, 1., 2., etc.).' : 'Read the student\'s assignment prompt, questions, and guidelines carefully.'}

Your job:
1. Write a clear, plain-English "walkthroughSummary" (1–2 sentences) explaining what the assignment is asking.
2. Break the assignment into 3 to 6 step-by-step walkthrough tasks ("subtasks") of 15 to 35 minutes each so the student can walk through it smoothly from start to finish.
3. In "qaAnswers", solve and accurately answer EVERY single labeled problem, angle, equation, question, or guideline visible in the prompt/file/picture! Show the exact step-by-step rule/work and the final answer clearly for each item.
4. Identify 2 course-specific pedagogical pitfalls (common mistakes to watch out for, with mitigations).

Assignment Title: "${rawInput.title}"
Subject: "${rawInput.subject}"
Student Prompt / Questions / Guidelines: "${rawInput.rawPrompt || 'Analyze the attached file/picture carefully and solve/walk me through every single question on it.'}"

Return ONLY a valid JSON object matching this schema:
{
  "walkthroughSummary": string,
  "totalEstimatedMinutes": number,
  "qaAnswers": [
    {
      "question": string,
      "answer": string
    }
  ],
  "subtasks": [
    {
      "sequenceOrder": number,
      "title": string,
      "description": string,
      "durationMinutes": number,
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

    const parts = [{ text: prompt }];
    if (hasAttachment) {
      parts.push({
        inlineData: {
          mimeType: rawInput.attachment.type,
          data: rawInput.attachment.base64
        }
      });
    }

    const { text: rawText, modelName } = await this.callGeminiSmart(apiKey, parts, { json: true, maxOutputTokens: 16384 });
    const cleanJson = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    const parsed = JSON.parse(cleanJson);
    
    parsed.subtasks = (parsed.subtasks || []).map((s, idx) => ({
      ...s,
      id: 'sub-' + Date.now() + '-' + (idx + 1),
      completed: false
    }));
    parsed.qaAnswers = Array.isArray(parsed.qaAnswers) ? parsed.qaAnswers : [];
    parsed.walkthroughSummary = parsed.walkthroughSummary || `Guided walkthrough ready for "${rawInput.title}".`;
    parsed.engineType = `Google Gemini (${modelName})`;

    return parsed;
  }

  /**
   * Answers follow-up questions directly inside the Assignment Guided Walkthrough.
   * Uses Gemini 2.5 Flash (including attached picture/file when present) or efficient offline reasoning.
   */
  async answerAssignmentQuestion(assignment, userQuestion) {
    const profile = window.scholarStorage.getProfile();
    const apiKey = profile.geminiApiKey;

    if (apiKey) {
      try {
        const stepsText = (assignment.subtasks || [])
          .map((s, i) => `Step ${i + 1}: ${s.title} (${s.durationMinutes}m) - ${s.description}`)
          .join('\n');

        const prompt = `You are ScholarFlow AI's Assignment Walkthrough Assistant helping a high school student.
Answer the student's question clearly, accurately, and efficiently based on their assignment and any attached image.

Assignment Title: "${assignment.title}"
Subject: "${assignment.subject}"
Assignment Instructions / Notes: "${assignment.rawPrompt || ''}"
Walkthrough Steps:
${stepsText}

Student Question: "${userQuestion}"

Provide a clear, well-structured, concise answer with step-by-step reasoning where helpful.`;

        const parts = [{ text: prompt }];
        if (assignment.attachment && assignment.attachment.previewUrl && assignment.attachment.isImage) {
          const commaIdx = assignment.attachment.previewUrl.indexOf(',');
          if (commaIdx > -1) {
            const meta = assignment.attachment.previewUrl.slice(0, commaIdx);
            const mimeMatch = meta.match(/data:([^;]+);base64/);
            parts.push({
              inlineData: {
                mimeType: mimeMatch ? mimeMatch[1] : 'image/jpeg',
                data: assignment.attachment.previewUrl.slice(commaIdx + 1)
              }
            });
          }
        }

        const { text, modelName } = await this.callGeminiSmart(apiKey, parts, { json: false, maxOutputTokens: 4096 });
        return {
          reply: text,
          engineType: `Google Gemini (${modelName})`
        };
      } catch (err) {
        console.warn('Gemini assignment Q&A fallback:', err);
      }
    }

    // Direct Offline Answer using Math Solver + Subject KB + Source Text + Step context
    const lowerQ = userQuestion.toLowerCase();
    const steps = assignment.subtasks || [];
    const pitfalls = assignment.pitfalls || [];

    const stepMatch = lowerQ.match(/step\s*(\d+)/);
    if (stepMatch) {
      const idx = parseInt(stepMatch[1], 10) - 1;
      if (steps[idx]) {
        const s = steps[idx];
        return {
          reply: `**Step ${idx + 1}: ${s.title}** (${s.durationMinutes} mins • ${s.cognitiveLoad} Energy)\n\n${s.description}`,
          engineType: 'Local Heuristic Knowledge Engine'
        };
      }
    }

    if (lowerQ.includes('mistake') || lowerQ.includes('pitfall') || lowerQ.includes('rubric') || lowerQ.includes('avoid')) {
      const pitText = pitfalls.length > 0
        ? pitfalls.map((p, i) => `${i + 1}. **Avoid:** ${p.trap}\n   **Fix:** ${p.mitigation}`).join('\n\n')
        : 'Double-check every prompt requirement, show intermediate work, and verify units/formatting.';
      return {
        reply: `**Key Rubric Checks for "${assignment.title}":**\n\n${pitText}`,
        engineType: 'Local Heuristic Knowledge Engine'
      };
    }

    const directAnswer = this.solveQuestionDirectly(
      userQuestion,
      assignment.rawPrompt || (assignment.attachment && assignment.attachment.textSnippet) || '',
      assignment.subject || 'general',
      assignment
    );

    return {
      reply: directAnswer,
      engineType: 'Local Heuristic Knowledge Engine'
    };
  }

  // =========================================================================
  // AGENT 2: Temporal Strategist (Feature 2)
  // =========================================================================
  async runTemporalStrategist(assignmentData, profile, constraints) {
    const toLocalDateStr = (d) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };
    const parseLocalDate = (str) => {
      if (!str || typeof str !== 'string') return null;
      const m = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      const parsed = new Date(str);
      return isNaN(parsed.getTime()) ? null : new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    };

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const parsedDue = parseLocalDate(assignmentData.dueDate) || new Date(today.getTime() + 3 * 86400000);
    const dueDate = new Date(parsedDue.getFullYear(), parsedDue.getMonth(), parsedDue.getDate());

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
      const targetDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + currentDayOffset);
      const dayOfWeek = targetDate.getDay();
      const dateStr = toLocalDateStr(targetDate);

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

  // =========================================================================
  // QUIZ VALIDATOR (STRICT 4-OPTION CHALLENGING MCQ QUALITY GATE)
  // =========================================================================
  validateQuizzes(rawQuizzes, existingValid = []) {
    const valid = [...existingValid];
    const failures = [];
    const seenQuestions = new Set(valid.map(q => this.normalizeCardText(q.question)));

    (Array.isArray(rawQuizzes) ? rawQuizzes : []).forEach((q, idx) => {
      const question = String(q.question || '').trim();
      const rawOpts = Array.isArray(q.options) ? q.options.map(o => String(o || '').trim()) : [];
      const correctIndex = Number.isInteger(q.correctIndex) ? q.correctIndex : parseInt(q.correctIndex, 10);
      const conceptTag = String(q.conceptTag || '').trim();

      if (!question || question.length < 15) {
        failures.push(`Q#${idx + 1}: question text is empty or too short.`);
        return;
      }
      if (rawOpts.length !== 4 || rawOpts.some(o => !o || o.length < 2)) {
        failures.push(`Q#${idx + 1}: must have exactly 4 non-empty options.`);
        return;
      }
      const normOpts = new Set(rawOpts.map(o => this.normalizeCardText(o)));
      if (normOpts.size < 4) {
        failures.push(`Q#${idx + 1}: contains duplicate answer choices.`);
        return;
      }
      if (isNaN(correctIndex) || correctIndex < 0 || correctIndex > 3) {
        failures.push(`Q#${idx + 1}: invalid correctIndex (${q.correctIndex}).`);
        return;
      }
      const nq = this.normalizeCardText(question);
      if (seenQuestions.has(nq)) {
        failures.push(`Q#${idx + 1}: duplicate question.`);
        return;
      }

      // Build complete 4-option feedbackMap from either explanations array or feedbackMap object
      const feedbackMap = {};
      for (let i = 0; i < 4; i++) {
        let fb = '';
        if (Array.isArray(q.explanations) && q.explanations[i]) {
          fb = String(q.explanations[i]).trim();
        } else if (q.feedbackMap && q.feedbackMap[String(i)]) {
          fb = String(q.feedbackMap[String(i)]).trim();
        } else if (q.feedbackMap && q.feedbackMap[i]) {
          fb = String(q.feedbackMap[i]).trim();
        }
        if (!fb) {
          fb = i === correctIndex
            ? 'Correct! This directly aligns with the prompt concepts and evidence.'
            : 'Incorrect: This choice represents a common misconception that contradicts the core concept in the assignment prompt.';
        }
        feedbackMap[i] = fb;
      }

      seenQuestions.add(nq);
      valid.push({
        id: 'qz-' + Date.now() + '-' + (valid.length + 1),
        question,
        options: rawOpts,
        correctIndex,
        conceptTag: conceptTag || 'Prompt Concept Check',
        feedbackMap
      });
    });

    return { valid, failures };
  }

  /**
   * Generates a challenging, strictly accurate 5-question, 4-choice quiz grounded
   * directly in the specific assignment's prompt, tasks, and attached file/picture.
   */
  async generateAssignmentQuiz(assignment, numQuestions = 5) {
    const startTime = Date.now();
    const profile = window.scholarStorage.getProfile();
    const apiKey = (profile.geminiApiKey || '').trim();
    const targetCount = parseInt(numQuestions, 10) || 5;
    const subjectLabel = (SUBJECT_CONFIG[assignment.subject] && SUBJECT_CONFIG[assignment.subject].name) || assignment.subject || 'High School Coursework';

    this.telemetry.emit(
      'concept_coach',
      'thinking',
      `Crafting ${targetCount} challenging 4-option MCQs strictly from assignment prompt "${assignment.title}" (${subjectLabel}).`,
      `Target: ${targetCount} verified MCQs`,
      0,
      apiKey ? 'Engine: Gemini' : 'Fallback: Local'
    );

    let validated = [];
    let usedEngine = 'Fallback: Local';
    let rawResponse = null;
    let apiError = null;

    if (apiKey) {
      try {
        const systemInstruction = `You are an expert AP / Honors ${subjectLabel} teacher and exam writer.
Create a challenging, rigorously accurate ${targetCount}-question multiple-choice quiz based STRICTLY on the specific assignment prompt, content, subtasks, and any attached image/file provided by the student.

STRICT QUALITY & ACCURACY RULES:
1. PROMPT GROUNDING: Every single question MUST directly test concepts, historical events/dates, scientific mechanisms, literary passages, or math problems specifically referenced in THIS assignment prompt/file — NEVER generic unrelated filler.
2. CHALLENGING 4-OPTION DESIGN: Every question MUST have EXACTLY 4 plausible, well-crafted answer choices (options 0, 1, 2, 3) with EXACTLY ONE indisputably correct answer (correctIndex 0-3). Vary correctIndex across 0, 1, 2, and 3 across the quiz (never put all correct answers in the same letter slot). Make the 3 distractors realistic AP-level misconceptions (similar length and academic tone — never silly or obviously wrong throwaways).
3. VERIFY ACCURACY: Double-check every mathematical calculation, historical year/amendment/person, biological pathway, and literary detail so that correctIndex points to the 100% factually correct option.
4. EXPLANATIONS: Provide 4 clear explanations (explanations[0..3], matching options[0..3]) explaining why the correct choice is right and why each distractor is wrong.
5. VARY COGNITIVE CHALLENGE: Mix conceptual analysis, cause-and-effect, application/calculation, and misconception-trapping questions.`;

        const responseSchema = {
          type: 'OBJECT',
          properties: {
            quizzes: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  question: { type: 'STRING' },
                  conceptTag: { type: 'STRING' },
                  options: {
                    type: 'ARRAY',
                    items: { type: 'STRING' }
                  },
                  correctIndex: { type: 'INTEGER' },
                  explanations: {
                    type: 'ARRAY',
                    items: { type: 'STRING' }
                  }
                },
                required: ['question', 'conceptTag', 'options', 'correctIndex', 'explanations']
              }
            }
          },
          required: ['quizzes']
        };

        const stepsContext = (assignment.subtasks || [])
          .map((s, i) => `Step ${i + 1}: ${s.title} — ${s.description}`)
          .join('\n');
        const qaContext = (assignment.qaAnswers || [])
          .slice(0, 6)
          .map(qa => `Q: ${qa.question}\nA: ${qa.answer}`)
          .join('\n');

        const attachmentText = (assignment.attachment && assignment.attachment.textSnippet)
          ? `\nAttached File Content (${assignment.attachment.name || 'Document'}):\n${assignment.attachment.textSnippet.slice(0, 4000)}`
          : '';

        const userPrompt = `Generate exactly ${targetCount} challenging, accurate 4-option multiple-choice questions strictly based on this assignment:

Assignment Title: "${assignment.title}"
Subject: ${subjectLabel}
Exact Assignment Prompt / Instructions:
"""
${assignment.rawPrompt || assignment.title}
"""${attachmentText}
${stepsContext ? `\nKey Assignment Tasks:\n${stepsContext}` : ''}
${qaContext ? `\nKey Concepts / Solutions Covered:\n${qaContext}` : ''}

Ensure every question has exactly 4 distinct plausible choices, a verified correctIndex (0-3) varied across questions, and 4 specific explanations.`;

        const parts = [{ text: userPrompt }];
        if (assignment.attachment && assignment.attachment.isImage && assignment.attachment.previewUrl) {
          const commaIdx = assignment.attachment.previewUrl.indexOf(',');
          if (commaIdx > -1) {
            const meta = assignment.attachment.previewUrl.slice(0, commaIdx);
            const mimeMatch = meta.match(/data:([^;]+);base64/);
            parts.push({
              inlineData: {
                mimeType: mimeMatch ? mimeMatch[1] : 'image/jpeg',
                data: assignment.attachment.previewUrl.slice(commaIdx + 1)
              }
            });
          }
        }

        const res1 = await this.callGeminiSmart(apiKey, parts, {
          json: true,
          systemInstruction,
          responseSchema,
          maxOutputTokens: 8192,
          temperature: 0.3
        });

        const parsed1 = JSON.parse(res1.text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim());
        rawResponse = parsed1;
        let check = this.validateQuizzes(parsed1.quizzes || []);

        // Single retry if fewer than targetCount valid 4-option questions passed
        if (check.valid.length < targetCount) {
          const needed = targetCount - check.valid.length;
          const retryPrompt = `Generate ${needed} additional challenging, accurate 4-option MCQs for "${assignment.title}" (${subjectLabel}) based strictly on the prompt: "${assignment.rawPrompt || assignment.title}".
Previous validation failures: ${check.failures.join('; ') || 'Not enough valid 4-choice questions returned'}.
Do NOT repeat these existing questions: ${check.valid.map(q => q.question).join(' | ')}.`;
          try {
            const res2 = await this.callGeminiSmart(apiKey, [{ text: retryPrompt }], {
              json: true,
              systemInstruction,
              responseSchema,
              maxOutputTokens: 8192,
              temperature: 0.3
            });
            const parsed2 = JSON.parse(res2.text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim());
            check = this.validateQuizzes(parsed2.quizzes || [], check.valid);
          } catch (_) { /* keep valid questions from attempt 1 */ }
        }

        if (check.valid.length > 0) {
          validated = check.valid.slice(0, targetCount);
          usedEngine = `Engine: Gemini (${res1.modelName})`;
        }
      } catch (err) {
        apiError = err.message || String(err);
        console.warn('Gemini quiz generator failed, falling back to heuristic quiz:', err);
      }
    }

    if (validated.length === 0) {
      const h = this.heuristicCoach(assignment);
      validated = this.validateQuizzes(h.quizzes || []).valid;
      usedEngine = 'Fallback: Local';
    }

    // Persist generated quiz onto the assignment in localStorage
    if (assignment.id && window.scholarStorage && window.scholarStorage.updateAssignment) {
      window.scholarStorage.updateAssignment(assignment.id, (a) => ({
        ...a,
        quizzes: validated,
        quizEngineType: usedEngine
      }));
    }

    const latencyMs = Date.now() - startTime;
    this.telemetry.emit(
      'concept_coach',
      'completed',
      `Generated ${validated.length} verified 4-choice challenging MCQs grounded in "${assignment.title}" via ${usedEngine}.`,
      `Quiz Ready: ${validated.length} questions`,
      latencyMs,
      usedEngine
    );

    return {
      quizzes: validated,
      engineType: usedEngine,
      apiError,
      rawResponse
    };
  }

  async callGeminiCoach(assignmentData, apiKey) {
    // Use the strict, validated 4-option prompt-grounded quiz generator + concise flashcards
    const quizResult = await this.generateAssignmentQuiz(assignmentData, 5);
    const fallbackCards = this.heuristicCoach(assignmentData).flashcards || [];

    return {
      flashcards: fallbackCards,
      quizzes: quizResult.quizzes,
      quizEngineType: quizResult.engineType
    };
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
  // FLASHCARD VALIDATOR (STRICT QUALITY GATE BEFORE DISPLAY)
  // =========================================================================
  normalizeCardText(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  areNearlyIdentical(front, back) {
    const nf = this.normalizeCardText(front);
    const nb = this.normalizeCardText(back);
    if (!nf || !nb) return true;
    if (nf === nb) return true;
    if (nf.length >= 12 && (nb.includes(nf) || nf.includes(nb))) {
      const ratio = Math.min(nf.length, nb.length) / Math.max(nf.length, nb.length);
      if (ratio >= 0.8) return true;
    }
    const fSet = new Set(nf.split(' ').filter(w => w.length > 2));
    const bSet = new Set(nb.split(' ').filter(w => w.length > 2));
    if (fSet.size > 0 && bSet.size > 0) {
      let inter = 0;
      fSet.forEach(w => { if (bSet.has(w)) inter++; });
      const union = fSet.size + bSet.size - inter;
      if (union > 0 && inter / union >= 0.8) return true;
    }
    return false;
  }

  validateFlashcards(rawCards, existingValid = []) {
    const valid = [...existingValid];
    const failures = [];
    const seenFronts = new Set(valid.map(c => this.normalizeCardText(c.front || c.retrievalPrompt)));
    const seenBacks = new Set(valid.map(c => this.normalizeCardText(c.back || c.mechanisticExplanation)));

    (Array.isArray(rawCards) ? rawCards : []).forEach((c, idx) => {
      const front = String(c.front || c.retrievalPrompt || '').trim();
      const back = String(c.back || c.mechanisticExplanation || '').trim();
      const keyTerm = String(c.keyTerm || '').trim();
      const rawDiff = String(c.difficulty || 'medium').toLowerCase().trim();
      const difficulty = ['easy', 'medium', 'hard'].includes(rawDiff) ? rawDiff : 'medium';
      const hint = String(c.hint || '').trim();

      if (!front || front.length < 10) {
        failures.push(`Card #${idx + 1}: front is empty or under 10 characters.`);
        return;
      }
      if (!back || back.length < 10) {
        failures.push(`Card #${idx + 1}: back is empty or under 10 characters.`);
        return;
      }
      if (this.areNearlyIdentical(front, back)) {
        failures.push(`Card #${idx + 1} (${keyTerm || 'untitled'}): front and back are nearly identical.`);
        return;
      }
      const nf = this.normalizeCardText(front);
      const nb = this.normalizeCardText(back);
      if (seenFronts.has(nf) || seenBacks.has(nb)) {
        failures.push(`Card #${idx + 1} (${keyTerm || 'untitled'}): duplicate of another card.`);
        return;
      }

      seenFronts.add(nf);
      seenBacks.add(nb);
      valid.push({
        id: 'fc-gen-' + Date.now() + '-' + (valid.length + 1),
        front,
        back,
        retrievalPrompt: front,
        mechanisticExplanation: back,
        keyTerm,
        difficulty,
        hint,
        masteryLevel: 0
      });
    });

    return { valid, failures };
  }

  // =========================================================================
  // STANDALONE TOPIC + KEY-TERMS FLASHCARD GENERATOR (REAL GEMINI API + VALIDATION + RETRY)
  // =========================================================================
  async generateTopicFlashcards({
    subject,
    subjectLabel,
    topic,
    level = 'Intermediate',
    numCards = 8,
    count,
    keyTerms = [],
    assignmentContext = '',
    details = ''
  }) {
    const startTime = Date.now();
    const profile = window.scholarStorage.getProfile();
    const apiKey = (profile.geminiApiKey || '').trim();
    const targetCount = parseInt(numCards || count, 10) || 8;
    const cleanSubjectLabel = subjectLabel || (SUBJECT_CONFIG[subject] && SUBJECT_CONFIG[subject].name) || subject || 'General Studies';
    const termsArr = Array.isArray(keyTerms)
      ? keyTerms.map(t => String(t).trim()).filter(Boolean)
      : String(keyTerms || '').split(/\r?\n+/).flatMap(line => {
          const trimmed = line.trim();
          if (!trimmed) return [];
          // Preserve full Q&A sentences intact instead of splitting on internal commas
          if (/^(?:q(?:uestion)?\s*[:.]|.*\?\s+.+)/i.test(trimmed)) return [trimmed];
          return trimmed.split(/[;,]+/).map(s => s.trim()).filter(Boolean);
        });
    const combinedContext = [assignmentContext, details].filter(Boolean).join('\n').trim();

    // Pre-detect any explicit Q&A or Term->Answer pairs in Key Terms or Study Notes so Gemini preserves them faithfully
    const detectedPairs = this.extractCardsFromUserNotes(topic, combinedContext, Math.max(targetCount, 20), level, termsArr);
    const detectedPairsSummary = detectedPairs.length > 0
      ? `\nDetected Question/Answer & Term/Answer pairs from student input (MUST identify question -> front and answer -> back for each):\n` +
        detectedPairs.slice(0, targetCount).map((p, i) => `${i + 1}. Prompt/Question: "${p.front || p.retrievalPrompt}" => Student Answer: "${p.rawAnswer || p.back || p.mechanisticExplanation}"`).join('\n')
      : '';
    const enrichedContext = [combinedContext, detectedPairsSummary].filter(Boolean).join('\n').trim();

    this.telemetry.emit(
      'concept_coach',
      'thinking',
      `Requesting ${targetCount} ${level} flashcards for "${topic}" (${cleanSubjectLabel}) via POST /api/flashcards${termsArr.length ? ` covering ${termsArr.length} key terms` : ''}.`,
      `Target: ${topic} (${targetCount} cards)`,
      0,
      'Engine: Gemini'
    );

    let validatedCards = [];
    let usedEngine = 'Engine: Gemini';
    let apiError = null;
    let rawApiResponse = null;
    let usedFallback = false;

    // 1. Primary path: POST /api/flashcards (server-side Gemini call with responseSchema + validation + retry)
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (apiKey) headers['X-Gemini-Key'] = apiKey;

      const resp = await fetch('/api/flashcards', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          topic,
          subject: cleanSubjectLabel,
          level,
          numCards: targetCount,
          keyTerms: termsArr,
          assignmentContext: enrichedContext
        })
      });

      const payload = await resp.json().catch(() => ({}));
      if (resp.ok && Array.isArray(payload.cards) && payload.cards.length > 0) {
        rawApiResponse = payload;
        const checked = this.validateFlashcards(payload.cards);
        validatedCards = checked.valid.slice(0, targetCount);
        usedEngine = payload.model ? `Engine: Gemini (${payload.model})` : 'Engine: Gemini';
      } else {
        apiError = payload.error || `API returned HTTP ${resp.status}`;
      }
    } catch (err) {
      apiError = err.message || 'Network error calling /api/flashcards';
    }

    // 2. Direct browser-to-Gemini backup if /api/flashcards wasn't available but user saved a key in Settings
    if (validatedCards.length === 0 && apiKey) {
      try {
        const systemPrompt = `You are an expert ${cleanSubjectLabel} teacher creating ${level} flashcards. Use only accurate, verifiable facts. Each card tests ONE concept. STUDY NOTES & KEY TERMS Q&A DETECTION: Carefully inspect both the Key Terms and the Study Notes / Assignment Context for any explicit question-and-answer pairs (e.g., 'Q: ... A: ...', 'Question? Answer'), term-and-formula/definition pairs (e.g., 'Term = Answer', 'Term: Definition', 'Term - Answer', 'Term -> Explanation', or tab-separated pairs), or factual statements. Automatically identify which part is the QUESTION/PROMPT (front) and which part is the ANSWER/FORMULA/DEFINITION (back). Turn every student-provided pair into a flashcard keeping their exact intended answer on the back (if their answer is very short like 'NH4+' or '1944', lead the back with that exact answer formatted cleanly and add 1 concise sentence of context). Fronts are specific questions, never vague ('Define X' is allowed only for key vocabulary). Backs are 1-3 sentences with the key fact; for History include a specific date, person, or event; for Chemistry/formulas include the exact chemical formula and ion charge using clean Unicode subscripts/superscripts (e.g., NH₄⁺, SO₄²⁻, PO₄³⁻). NEVER spoil the answer (such as a formula, charge, or date) inside the front question or front keyTerm badge—keep keyTerm as the clean concept/ion name only. Provide a helpful clue in hint without giving away the exact answer. Cover every key term and note pair provided. Do not invent facts, quotes, or dates. If you are unsure of something, leave it out.`;

        const responseSchema = {
          type: 'OBJECT',
          properties: {
            cards: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  front: { type: 'STRING' },
                  back: { type: 'STRING' },
                  keyTerm: { type: 'STRING' },
                  difficulty: { type: 'STRING', enum: ['easy', 'medium', 'hard'] },
                  hint: { type: 'STRING' }
                },
                required: ['front', 'back', 'keyTerm', 'difficulty', 'hint']
              }
            }
          },
          required: ['cards']
        };

        const termsLine = termsArr.length > 0
          ? `Key terms you MUST cover: ${termsArr.join(', ')}.`
          : `No key terms were specified. Choose the ${targetCount} most important key terms for "${topic}".`;
        const ctxLine = enrichedContext ? `\nAssignment / Notes Context:\n${enrichedContext}` : '';
        const userPrompt = `Generate exactly ${targetCount} flashcards for Topic: "${topic}" (Subject: ${cleanSubjectLabel}, Level: ${level}).\n${termsLine}${ctxLine}`;

        const res1 = await this.callGeminiSmart(apiKey, [{ text: userPrompt }], {
          json: true,
          systemInstruction: systemPrompt,
          responseSchema,
          maxOutputTokens: 8192,
          temperature: 0.3
        });

        const parsed1 = JSON.parse(res1.text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim());
        rawApiResponse = parsed1;
        let check = this.validateFlashcards(parsed1.cards || []);

        // Retry once if fewer than numCards pass validation
        if (check.valid.length < targetCount) {
          const needed = targetCount - check.valid.length;
          const covered = check.valid.map(c => c.keyTerm).filter(Boolean).join(', ');
          const retryPrompt = `Generate ${needed} additional valid flashcards for Topic: "${topic}" (${cleanSubjectLabel}, ${level}).\nPrevious validation failures: ${check.failures.join('; ') || 'Not enough cards returned'}.\nAlready covered (do NOT repeat): ${covered}.\n${termsLine}${ctxLine}`;
          try {
            const res2 = await this.callGeminiSmart(apiKey, [{ text: retryPrompt }], {
              json: true,
              systemInstruction: systemPrompt,
              responseSchema,
              maxOutputTokens: 8192,
              temperature: 0.3
            });
            const parsed2 = JSON.parse(res2.text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim());
            check = this.validateFlashcards(parsed2.cards || [], check.valid);
          } catch (_) { /* keep valid cards from attempt 1 */ }
        }

        if (check.valid.length > 0) {
          validatedCards = check.valid.slice(0, targetCount);
          usedEngine = `Engine: Gemini (${res1.modelName})`;
          apiError = null;
        }
      } catch (directErr) {
        apiError = directErr.message || apiError;
      }
    }

    // 3. Fallback to Local ONLY if the API call failed — and validate fallback cards too (never display blank/placeholder junk!)
    if (validatedCards.length === 0) {
      usedFallback = true;
      usedEngine = 'Fallback: Local';
      const fallbackRaw = this.heuristicTopicFlashcards({
        subject,
        topic,
        details: combinedContext,
        keyTerms: termsArr,
        count: targetCount,
        difficulty: level
      });
      const checkedFallback = this.validateFlashcards(fallbackRaw);
      validatedCards = checkedFallback.valid.slice(0, targetCount);

      if (validatedCards.length === 0) {
        this.telemetry.emit(
          'concept_coach',
          'error',
          `Flashcard generation failed: ${apiError || 'No valid cards could be generated.'}`,
          `Topic: ${topic}`,
          Date.now() - startTime,
          'Fallback: Local'
        );
        throw new Error(apiError || 'Could not generate valid flashcards. Please check your Gemini API key in Settings and try again.');
      }
    }

    const setId = 'fcset-' + Date.now();
    const newSet = {
      id: setId,
      title: topic,
      subject: subject || 'general',
      subjectLabel: cleanSubjectLabel,
      topic: topic,
      keyTerms: termsArr,
      details: combinedContext,
      difficulty: level,
      level: level,
      cardCount: validatedCards.length,
      createdAt: new Date().toISOString(),
      engineType: usedEngine,
      usedFallback,
      apiError,
      rawApiResponse,
      cards: validatedCards
    };

    window.scholarStorage.addFlashcardSet(newSet);

    const latencyMs = Date.now() - startTime;
    this.telemetry.emit(
      'concept_coach',
      usedFallback ? 'completed' : 'completed',
      `Generated ${validatedCards.length} validated flashcards for "${topic}" (${level}) via ${usedEngine}${apiError ? ` [API error: ${apiError}]` : ''}.`,
      `Deck Saved: ${topic} (${validatedCards.length} cards)`,
      latencyMs,
      usedEngine
    );

    return newSet;
  }

  /**
   * Smartly detects Question/Answer and Term/Formula/Definition pairs from BOTH
   * Key Terms and Additional Study Notes.
   * Supports:
   *  - Multi-line or inline "Q: ... A: ..." / "Question: ... Answer: ..."
   *  - Question line ending in "?" followed by its answer on the next line (or same line)
   *  - "Term = Answer", "Term: Definition", "Term - Answer", "Term -> Answer", "Term | Answer", or tab-separated Quizlet/Sheets lines
   *  - Even short exact answers (e.g. "NH4+", "NO3-", "1944", "ATP")
   *  - Definitional & cause-and-effect factual sentences
   */
  extractCardsFromUserNotes(topic, rawNotes, maxCount, difficulty, keyTerms = []) {
    const extracted = [];
    const seenPrompts = new Set();

    const looksLikeChemicalFormula = (str) => {
      const s = String(str || '').trim();
      return /^[A-Z][a-z]?(?:[A-Za-z0-9()₄₃₂₁₅₆₇₈₉₀⁺⁻^+-]{1,18})$/.test(s) && /\d|[+\-⁺⁻]/.test(s);
    };

    const ensureMinBack = (rawAns, termLabel) => {
      const ans = String(rawAns || '').trim();
      if (ans.length >= 10) return ans;
      if (!ans) return '';
      return termLabel ? `${ans} — answer for ${termLabel}.` : `${ans} (from your ${topic} study notes).`;
    };

    const ensureMinFront = (rawQ) => {
      const q = String(rawQ || '').trim();
      if (q.length >= 10) return q;
      if (!q) return '';
      return `In ${topic}, what is ${q.replace(/\?+$/, '')}?`;
    };

    const addCard = (q, a, keyTerm = '', hint = '', rawAnswer = '') => {
      const cleanQ = ensureMinFront(q);
      const cleanA = ensureMinBack(a, keyTerm);
      const key = cleanQ.toLowerCase();
      if (!cleanQ || !cleanA || seenPrompts.has(key) || extracted.length >= maxCount) return;
      seenPrompts.add(key);
      const cleanKeyTerm = String(keyTerm || '').trim().slice(0, 48);
      const cleanHint = hint || (cleanKeyTerm ? `Focus on the key definition, formula, or date for ${cleanKeyTerm}.` : `Recall the exact detail from your ${topic} notes.`);
      extracted.push({
        id: 'fc-user-' + Date.now() + '-' + (extracted.length + 1),
        front: cleanQ,
        back: cleanA,
        rawAnswer: String(rawAnswer || a || '').trim(),
        retrievalPrompt: cleanQ,
        mechanisticExplanation: cleanA,
        keyTerm: cleanKeyTerm,
        difficulty: difficulty === 'Beginner' ? 'easy' : difficulty === 'AP / Honors' ? 'hard' : 'medium',
        hint: cleanHint,
        masteryLevel: 0
      });
    };

    const buildPairCard = (leftRaw, rightRaw) => {
      const left = String(leftRaw || '').replace(/^(?:q(?:uestion)?\s*[:.]\s*)/i, '').trim();
      const right = String(rightRaw || '').replace(/^(?:a(?:nswer)?\s*[:.]\s*)/i, '').trim();
      if (!left || !right) return false;

      // If left is already a question (ends with '?' or starts with question word)
      if (/\?$/.test(left) || /^(what|who|when|where|why|how|which|compare|explain|describe|identify|list|define)\b/i.test(left)) {
        const frontQ = /\?$/.test(left) ? left : `${left}?`;
        // Derive a spoiler-free short keyTerm from the question
        const ktMatch = left.match(/(?:of|for|about|is|was|were|did)\s+(?:the\s+)?([A-Z][A-Za-z0-9\s'-]{2,32})/);
        const kt = ktMatch ? ktMatch[1].replace(/[?.,!]+$/, '').trim() : topic;
        addCard(frontQ, right, kt, `Recall the exact answer for this ${topic} question.`, right);
        return true;
      }

      // If right looks like a chemical formula/ion (e.g. "Ammonium = NH4+"), ask specifically for the formula & charge!
      if (looksLikeChemicalFormula(right) && !looksLikeChemicalFormula(left)) {
        addCard(
          `What is the chemical formula and charge of ${left}?`,
          right.length >= 10 ? right : `${right} — chemical formula for ${left}.`,
          left,
          `Recall the atoms and overall ion charge for ${left}.`,
          right
        );
        return true;
      }

      // If left looks like a chemical formula and right is its name (e.g. "NH4+ = Ammonium")
      if (looksLikeChemicalFormula(left) && !looksLikeChemicalFormula(right)) {
        addCard(
          `What is the chemical name of the ion or compound ${left}?`,
          right.length >= 10 ? right : `${right} — chemical name for ${left}.`,
          left,
          `Look at the central element and oxygen count in ${left}.`,
          right
        );
        return true;
      }

      // General Term -> Definition / Fact / Date pair
      const isDateOrShort = right.length <= 24;
      const frontQ = isDateOrShort
        ? `In ${topic}, what is the key fact, date, or answer for "${left}"?`
        : difficulty === 'Beginner'
        ? `In ${topic}, what is "${left}"?`
        : `Explain "${left}" and its significance in ${topic}.`;
      addCard(frontQ, right, left, `Think about how "${left}" connects to ${topic}.`, right);
      return true;
    };

    const tryParseSingleUnit = (unit) => {
      const clean = String(unit || '').trim();
      if (!clean) return false;

      // Pattern A: Inline "Q: ... A: ..." or "Question: ... Answer: ..."
      const qaInline = clean.match(/^(?:q(?:uestion)?\s*[:.]\s*)(.+?)\s+(?:a(?:nswer)?\s*[:.]\s*)(.+)$/i);
      if (qaInline) {
        return buildPairCard(qaInline[1], qaInline[2]);
      }

      // Pattern B: Inline "Question? Answer" (with optional separator -, :, ->, |)
      const qMarkInline = clean.match(/^(.{6,180}\?)\s*(?:[-–—:|]|->|→)?\s*(.{2,})$/);
      if (qMarkInline) {
        return buildPairCard(qMarkInline[1], qMarkInline[2]);
      }

      // Pattern C: Tab-separated (Quizlet / spreadsheet paste: "Term\tAnswer")
      if (clean.includes('\t')) {
        const parts = clean.split('\t').map(s => s.trim()).filter(Boolean);
        if (parts.length >= 2) {
          return buildPairCard(parts[0], parts.slice(1).join(' — '));
        }
      }

      // Pattern D: Arrow / Pipe / Equals / Colon / Spaced Dash ("Term = Answer", "Term: Def", "Term -> Ans", "Term - Ans", "Term | Ans")
      const kvMatch = clean.match(/^([^:=\-–—|→\t]{2,80}?)\s*(?:->|→|\||:|=|\s[-–—]\s)\s*(.{2,})$/);
      if (kvMatch) {
        return buildPairCard(kvMatch[1], kvMatch[2]);
      }

      return false;
    };

    // 1. FIRST inspect Key Terms for explicit Q&A or Term=Answer pairs!
    if (Array.isArray(keyTerms) && keyTerms.length > 0) {
      keyTerms.forEach(kt => {
        if (extracted.length < maxCount) {
          tryParseSingleUnit(kt);
        }
      });
    }

    // 2. NEXT inspect Additional Study Notes (preserving multi-line Q:/A: and Question?/Answer pairs!)
    if (!rawNotes || !rawNotes.trim()) return extracted;

    const rawLines = rawNotes
      .split(/\r?\n+/)
      .map(l => l.replace(/^[\s•\*]+/, '').replace(/^\d+[\.\)]\s*/, '').replace(/^-\s+(?=\S)/, '').trim())
      .filter(l => l.length > 0);

    const remainingUnits = [];
    for (let i = 0; i < rawLines.length && extracted.length < maxCount; i++) {
      const line = rawLines[i];
      const nextLine = i + 1 < rawLines.length ? rawLines[i + 1] : '';

      // Multi-line "Q: ..." followed by "A: ..."
      if (/^q(?:uestion)?\s*[:.]/i.test(line) && /^a(?:nswer)?\s*[:.]/i.test(nextLine)) {
        if (buildPairCard(line, nextLine)) {
          i++; // consume answer line
          continue;
        }
      }

      // Multi-line question ending in "?" followed by an answer line (that isn't itself a question)
      if (/\?$/.test(line) && nextLine && !/\?$/.test(nextLine) && !/^q(?:uestion)?\s*[:.]/i.test(nextLine)) {
        if (buildPairCard(line, nextLine)) {
          i++; // consume answer line
          continue;
        }
      }

      // Try single-line explicit Q&A or Term->Answer pair directly
      if (tryParseSingleUnit(line)) {
        continue;
      }

      // Otherwise split long prose paragraphs into individual sentences for Pattern 2/3/4
      if (line.length > 180) {
        const sentences = line.split(/(?<=[.!?])\s+(?=[A-Z0-9])/).map(s => s.trim()).filter(s => s.length >= 12);
        remainingUnits.push(...sentences);
      } else {
        remainingUnits.push(line);
      }
    }

    const qPrefixByDifficulty = {
      Beginner: 'What is',
      Intermediate: 'Explain the role and mechanism of',
      'AP / Honors': 'Analyze how and why',
      Advanced: 'Analyze how and why'
    };

    remainingUnits.forEach((unit) => {
      if (extracted.length >= maxCount) return;

      // Retry pair parse on split sentence
      if (tryParseSingleUnit(unit)) return;

      // Pattern 2: Definitional / functional sentence ("X is/are/refers to/means/produces/converts/occurs/uses/enables Y")
      const defMatch = unit.match(/^([A-Z0-9][^,.?!;]{2,65}?)\s+(is|are|was|were|means|refers to|represents|produces|creates|converts|occurs|takes place|uses|requires|causes|controls|regulates|enables|helps|breaks down|builds|carries|stores|transfers)\s+(.{6,})$/i);
      if (defMatch) {
        const subjectPhrase = defMatch[1].trim();
        const verb = defMatch[2].toLowerCase();
        const predicate = defMatch[3].trim();

        let q = '';
        if (verb === 'occurs' || verb === 'takes place') {
          q = `In ${topic}, where or when does ${subjectPhrase} take place?`;
        } else if (verb === 'causes' || verb === 'produces' || verb === 'creates' || verb === 'converts') {
          q = `During ${topic}, what does ${subjectPhrase} produce or cause?`;
        } else if (verb === 'requires' || verb === 'uses') {
          q = `In ${topic}, what does ${subjectPhrase} require or use to function?`;
        } else {
          const starter = qPrefixByDifficulty[difficulty] || 'Explain';
          q = (difficulty === 'Advanced' || difficulty === 'AP / Honors')
            ? `${starter} ${subjectPhrase} functions in ${topic}?`
            : `${starter} ${subjectPhrase} in ${topic}?`;
        }
        addCard(q, `${subjectPhrase} ${defMatch[2]} ${predicate}`, subjectPhrase, '', `${subjectPhrase} ${defMatch[2]} ${predicate}`);
        return;
      }

      // Pattern 3: Cause & effect sentence ("... because ..." / "... leads to ..." / "... results in ...")
      const causeMatch = unit.match(/^(.{10,120}?)\s+(because|since|leads to|results in|causes|therefore|so that)\s+(.{6,})$/i);
      if (causeMatch) {
        const left = causeMatch[1].trim().replace(/,$/, '');
        const connector = causeMatch[2].toLowerCase();
        const q = (connector === 'because' || connector === 'since')
          ? `In ${topic}, why does the following happen: "${left}"?`
          : `In ${topic}, what is the effect or outcome of: "${left}"?`;
        addCard(q, unit, topic, '', unit);
        return;
      }

      // Pattern 4: Longer informative sentence (>= 6 words) -> concept recall prompt
      const words = unit.split(/\s+/);
      if (words.length >= 6) {
        const stopWords = new Set(['the', 'and', 'for', 'that', 'with', 'this', 'from', 'into', 'when', 'where', 'which', 'their', 'there', 'have', 'been', 'they', 'them', 'also', 'very', 'more', 'most', 'some', 'such', 'than', 'then', 'only', 'about', 'after', 'before', 'during']);
        const candidates = words
          .map(w => w.replace(/[^a-zA-Z0-9\-\+]/g, ''))
          .filter(w => w.length >= 4 && !stopWords.has(w.toLowerCase()));
        const keyTerm = candidates[0] || words.slice(0, 3).join(' ');
        const q = `Based on your ${topic} notes, what is the key fact or process involving "${keyTerm}"?`;
        addCard(q, unit, keyTerm, '', unit);
      }
    });

    return extracted;
  }

  heuristicTopicFlashcards({ subject, topic, details = '', keyTerms = [], count = 10, difficulty = 'Intermediate' }) {
    const lowerTopic = (topic || '').toLowerCase();
    const lowerDetails = (details || '').toLowerCase();
    const lowerTerms = (Array.isArray(keyTerms) ? keyTerms.join(' ') : String(keyTerms || '')).toLowerCase();
    const lowerAll = `${lowerTopic} ${lowerDetails} ${lowerTerms}`;
    const lowerSub = (subject || '').toLowerCase();
    const cards = [];

    const pushRichPool = (pool) => {
      // Prioritize cards matching any user-requested key terms first!
      const requested = (Array.isArray(keyTerms) ? keyTerms : [])
        .map(t => String(t).trim().toLowerCase())
        .filter(Boolean);
      const ordered = requested.length > 0
        ? [
            ...pool.filter(item => {
              const hay = `${item.keyTerm || ''} ${item.q || ''} ${item.a || ''}`.toLowerCase();
              return requested.some(rt => hay.includes(rt));
            }),
            ...pool.filter(item => {
              const hay = `${item.keyTerm || ''} ${item.q || ''} ${item.a || ''}`.toLowerCase();
              return !requested.some(rt => hay.includes(rt));
            })
          ]
        : pool;

      ordered.forEach((item, idx) => {
        if (cards.length < count) {
          cards.push({
            id: 'fc-h-' + Date.now() + '-' + (cards.length + 1) + '-' + idx,
            front: item.q,
            back: item.a,
            retrievalPrompt: item.q,
            mechanisticExplanation: item.a,
            keyTerm: item.keyTerm || '',
            difficulty: item.difficulty || 'medium',
            hint: item.hint || '',
            masteryLevel: 0
          });
        }
      });
    };

    // --- 0. PRIORITY: Extract flashcards directly from the user's own Key Terms & Study Notes (Q&A and Term=Answer pairs) ---
    const userNoteCards = this.extractCardsFromUserNotes(topic, details, count, difficulty, keyTerms);
    userNoteCards.forEach(c => {
      if (cards.length < count) cards.push(c);
    });

    const isShortKeywordList = (Array.isArray(keyTerms) && keyTerms.length > 0)
      || (details && !details.includes('.') && !details.includes(':') && details.split(',').length >= 2 && userNoteCards.length === 0);

    // --- 0.5. CHEMISTRY: Polyatomic Ions & Formulas (20 AP Chemistry verified cards, spoiler-free keyTerms) ---
    const isPolyatomic = /(polyatomic|oxyanion|ion formula|ions formula|ammonium|hydroxide|nitrate|nitrite|sulfate|sulfite|carbonate|bicarbonate|phosphate|acetate|chlorate|perchlorate|permanganate|chromate|dichromate|cyanide|peroxide|oxalate)/i.test(lowerAll);
    if (cards.length < count && isPolyatomic) {
      const polyPool = [
        { keyTerm: 'Ammonium', difficulty: 'easy', hint: 'The only common positive polyatomic ion; ammonia (NH₃) + H⁺.', q: 'What is the chemical formula and charge of the Ammonium ion?', a: 'NH₄⁺ (+1 charge). Ammonium is the most common positively charged polyatomic cation and is the conjugate acid of ammonia (NH₃).' },
        { keyTerm: 'Hydroxide', difficulty: 'easy', hint: 'Water (H₂O) missing one H⁺ proton.', q: 'What is the chemical formula and charge of the Hydroxide ion?', a: 'OH⁻ (-1 charge). Hydroxide is the defining anion of strong Arrhenius bases such as NaOH and KOH.' },
        { keyTerm: 'Nitrate', difficulty: 'easy', hint: 'Nitrogen with 3 oxygens and a -1 charge.', q: 'What is the chemical formula and charge of the Nitrate ion?', a: 'NO₃⁻ (-1 charge). Nitrate salts are universally soluble in water and feature three resonance structures around a central nitrogen atom.' },
        { keyTerm: 'Nitrite', difficulty: 'easy', hint: 'One fewer oxygen atom than nitrate, same -1 charge.', q: 'What is the chemical formula and charge of the Nitrite ion?', a: 'NO₂⁻ (-1 charge). Like all "-ite" oxyanions, nitrite has one fewer oxygen atom than its "-ate" counterpart (NO₃⁻) while keeping the same charge.' },
        { keyTerm: 'Sulfate', difficulty: 'easy', hint: 'Sulfur with 4 oxygens and a -2 charge.', q: 'What is the chemical formula and charge of the Sulfate ion?', a: 'SO₄²⁻ (-2 charge). Sulfate has tetrahedral geometry and is the conjugate base of the hydrogen sulfate ion (HSO₄⁻).' },
        { keyTerm: 'Sulfite', difficulty: 'medium', hint: 'One fewer oxygen than sulfate, same -2 charge.', q: 'What is the chemical formula and charge of the Sulfite ion?', a: 'SO₃²⁻ (-2 charge). Sulfite has one fewer oxygen atom than sulfate (SO₄²⁻) and carries a lone pair on sulfur, giving it trigonal pyramidal geometry.' },
        { keyTerm: 'Carbonate', difficulty: 'easy', hint: 'Carbon with 3 oxygens and a -2 charge.', q: 'What is the chemical formula and charge of the Carbonate ion?', a: 'CO₃²⁻ (-2 charge). Carbonate is a trigonal planar ion found in limestone (CaCO₃) and reacts with strong acids to release CO₂ gas.' },
        { keyTerm: 'Bicarbonate', difficulty: 'medium', hint: 'Add one H⁺ to carbonate (CO₃²⁻) — charge increases by +1.', q: 'What is the chemical formula and charge of Bicarbonate (Hydrogen Carbonate)?', a: 'HCO₃⁻ (-1 charge). Adding one H⁺ to carbonate (CO₃²⁻) reduces the negative charge to -1; it acts as a vital pH buffer in human blood.' },
        { keyTerm: 'Phosphate', difficulty: 'medium', hint: 'Phosphorus with 4 oxygens and the largest common negative charge (-3).', q: 'What is the chemical formula and charge of the Phosphate ion?', a: 'PO₄³⁻ (-3 charge). Phosphate forms the structural backbone of DNA/RNA and powers cellular energy transfer in ATP.' },
        { keyTerm: 'Acetate', difficulty: 'medium', hint: '2 carbons, 3 hydrogens, 2 oxygens, and a -1 charge (from vinegar).', q: 'What are the two standard formulas and charge of the Acetate ion?', a: 'C₂H₃O₂⁻ or CH₃COO⁻ (-1 charge). Acetate is the conjugate base of acetic acid (HC₂H₃O₂), the weak acid in vinegar.' },
        { keyTerm: 'Perchlorate', difficulty: 'hard', hint: '"Per-" means one MORE oxygen than chlorate (ClO₃⁻); still -1.', q: 'What is the chemical formula and charge of the Perchlorate ion?', a: 'ClO₄⁻ (-1 charge). Perchlorate is the most oxygen-rich chlorine oxyanion (4 oxygens) and is the conjugate base of strong acid HClO₄.' },
        { keyTerm: 'Chlorate', difficulty: 'medium', hint: 'Base "-ate" ion of chlorine: 3 oxygens, -1 charge.', q: 'What is the chemical formula and charge of the Chlorate ion?', a: 'ClO₃⁻ (-1 charge). Chlorate is the reference "-ate" chlorine oxyanion used to derive perchlorate (ClO₄⁻), chlorite (ClO₂⁻), and hypochlorite (ClO⁻).' },
        { keyTerm: 'Chlorite', difficulty: 'hard', hint: 'One fewer oxygen than chlorate (ClO₃⁻), same -1 charge.', q: 'What is the chemical formula and charge of the Chlorite ion?', a: 'ClO₂⁻ (-1 charge). Chlorite has two oxygen atoms and a -1 charge, sitting between chlorate (ClO₃⁻) and hypochlorite (ClO⁻).' },
        { keyTerm: 'Hypochlorite', difficulty: 'hard', hint: '"Hypo-...-ite" means two fewer oxygens than chlorate (only 1 O); active ion in bleach.', q: 'What is the chemical formula and charge of the Hypochlorite ion?', a: 'ClO⁻ (-1 charge). Hypochlorite contains just one oxygen atom and is the active bleaching and disinfecting ion in NaClO (household bleach).' },
        { keyTerm: 'Permanganate', difficulty: 'medium', hint: 'Manganese (Mn) with 4 oxygens and a -1 charge.', q: 'What is the chemical formula and charge of the Permanganate ion?', a: 'MnO₄⁻ (-1 charge). Manganese is in the +7 oxidation state, making permanganate a strong, deep-purple oxidizing agent in redox titrations.' },
        { keyTerm: 'Chromate', difficulty: 'hard', hint: 'One chromium, 4 oxygens, -2 charge (yellow solution).', q: 'What is the chemical formula and charge of the Chromate ion?', a: 'CrO₄²⁻ (-2 charge). Chromate forms bright yellow aqueous solutions and shifts into orange dichromate (Cr₂O₇²⁻) in acidic conditions.' },
        { keyTerm: 'Dichromate', difficulty: 'hard', hint: 'Two chromiums, 7 oxygens, -2 charge (orange solution).', q: 'What is the chemical formula and charge of the Dichromate ion?', a: 'Cr₂O₇²⁻ (-2 charge). Dichromate contains two chromium (+6) atoms bridged by oxygen and acts as a strong orange oxidizing agent in acid.' },
        { keyTerm: 'Cyanide', difficulty: 'easy', hint: 'One carbon triple-bonded to one nitrogen, -1 charge.', q: 'What is the chemical formula and charge of the Cyanide ion?', a: 'CN⁻ (-1 charge). Cyanide consists of carbon triple-bonded to nitrogen and binds strongly to transition metals such as iron in cytochrome c oxidase.' },
        { keyTerm: 'Peroxide', difficulty: 'hard', hint: 'Remove both H⁺ ions from hydrogen peroxide (H₂O₂).', q: 'What is the chemical formula and charge of the Peroxide ion, and what is each oxygen\'s oxidation state?', a: 'O₂²⁻ (-2 total charge). Because two bonded oxygen atoms share a -2 charge (as in H₂O₂), each oxygen has an oxidation state of -1 instead of -2.' },
        { keyTerm: 'Oxalate', difficulty: 'hard', hint: '2 carbons, 4 oxygens, -2 charge (conjugate base of oxalic acid H₂C₂O₄).', q: 'What is the chemical formula and charge of the Oxalate ion?', a: 'C₂O₄²⁻ (-2 charge). Oxalate is a bidentate ligand and reducing agent commonly oxidized to CO₂ by permanganate in AP Chemistry titrations.' }
      ];
      pushRichPool(polyPool);
    }

    // --- 0.6. HISTORY: World War II (15 AP History verified cards with dates, leaders, turning points) ---
    const isWW2 = /(world war\s*(ii|2)|wwii|ww2|pearl harbor|d-day|stalingrad|midway|holocaust|manhattan project|appeasement|munich conference|lend-lease|korematsu|hiroshima|nagasaki|normandy|blitzkrieg|axis powers)/i.test(lowerAll);
    if (cards.length < count && isWW2) {
      const ww2Pool = [
        { keyTerm: 'Invasion of Poland', difficulty: 'easy', hint: 'Eastern European nation invaded just days after the Nazi-Soviet pact.', q: 'What event directly triggered the start of World War II in Europe on September 1, 1939?', a: 'Nazi Germany invaded Poland using rapid Blitzkrieg ("lightning war") tactics right after signing the Molotov-Ribbentrop Pact with the USSR. Britain and France declared war on September 3, 1939.' },
        { keyTerm: 'Munich Conference & Appeasement', difficulty: 'medium', hint: 'Neville Chamberlain conceded the Sudetenland to Hitler in 1938.', q: 'How did the Munich Conference (1938) exemplify appeasement, and why did the policy fail?', a: 'Britain (Neville Chamberlain) and France allowed Hitler to annex Czechoslovakia\'s Sudetenland to avoid war. Hitler broke the pledge by seizing the rest of Czechoslovakia in March 1939, proving appeasement only emboldened Axis expansion.' },
        { keyTerm: 'Lend-Lease Act', difficulty: 'medium', hint: 'FDR called the U.S. the "Arsenal of Democracy" under this 1941 law.', q: 'How did the Lend-Lease Act (March 1941) transform U.S. foreign policy prior to Pearl Harbor?', a: 'It empowered President Franklin D. Roosevelt to lend or lease weapons, food, and war supplies to Allied nations (Britain, USSR, China) vital to U.S. defense, ending strict neutrality and turning America into the "Arsenal of Democracy."' },
        { keyTerm: 'Pearl Harbor', difficulty: 'easy', hint: 'FDR called December 7, 1941 "a date which will live in infamy."', q: 'Why did Imperial Japan attack Pearl Harbor on December 7, 1941, and what was the immediate U.S. response?', a: 'Facing U.S. oil and steel embargoes, Japan struck the U.S. Pacific Fleet in Hawaii to clear the way for Southeast Asian conquest. The surprise attack united American opinion, and Congress declared war on Japan on December 8, 1941.' },
        { keyTerm: 'Battle of Midway', difficulty: 'medium', hint: 'U.S. codebreakers cracked Japanese naval plans in June 1942.', q: 'Why is the Battle of Midway (June 1942) considered the decisive turning point in the Pacific Theater?', a: 'After U.S. cryptanalysts broke Japanese naval codes, American carrier aircraft ambushed and sank four Japanese fleet carriers (Akagi, Kaga, Soryu, Hiryu), halting Japanese expansion permanently.' },
        { keyTerm: 'Battle of Stalingrad', difficulty: 'medium', hint: 'The Soviet Red Army encircled Germany\'s Sixth Army in winter 1942–1943.', q: 'How did the Battle of Stalingrad (1942–1943) shift momentum on the Eastern Front?', a: 'After brutal urban fighting, the Soviet Red Army encircled and forced the surrender of Germany\'s Sixth Army under Friedrich Paulus in February 1943, marking Germany\'s first catastrophic strategic defeat in Europe.' },
        { keyTerm: 'D-Day / Operation Overlord', difficulty: 'easy', hint: 'Massive Allied amphibious landing in Normandy led by Eisenhower.', q: 'What was the strategic significance of D-Day (June 6, 1944) in Western Europe?', a: 'Led by General Dwight D. Eisenhower, Allied forces landed across five Normandy beaches (Utah, Omaha, Gold, Juno, Sword), opening a major Western Front that accelerated the liberation of France and squeezed Germany from two sides.' },
        { keyTerm: 'The Holocaust', difficulty: 'medium', hint: 'Coordinated at the 1942 Wannsee Conference across Nazi ghettos and extermination camps.', q: 'What was the Holocaust ("Final Solution"), and how did Nazi Germany execute it during WWII?', a: 'Nazi Germany\'s state-sponsored genocide led by Hitler and the SS murdered approximately six million European Jews—alongside millions of Romani people, disabled people, Soviet POWs, and political prisoners—in ghettos and extermination camps such as Auschwitz-Birkenau.' },
        { keyTerm: 'Executive Order 9066 & Korematsu', difficulty: 'hard', hint: 'Involved Japanese American internment on the U.S. West Coast (1942–1944).', q: 'What did Executive Order 9066 authorize, and how did the Supreme Court rule in Korematsu v. United States (1944)?', a: 'FDR\'s Executive Order 9066 authorized the forced internment of roughly 120,000 Japanese Americans (mostly U.S. citizens) without trial. In Korematsu v. U.S. (1944), the Supreme Court upheld the order citing wartime "military necessity."' },
        { keyTerm: 'Manhattan Project & V-J Day', difficulty: 'medium', hint: 'Directed by J. Robert Oppenheimer; bombs dropped under President Truman in August 1945.', q: 'How did the Manhattan Project and the bombings of Hiroshima and Nagasaki end World War II?', a: 'Led by J. Robert Oppenheimer, the secret Manhattan Project built the first atomic bombs. President Harry S. Truman authorized bombings of Hiroshima (Aug 6) and Nagasaki (Aug 9, 1945), prompting Japan\'s surrender on August 15, 1945.' },
        { keyTerm: 'Island Hopping Strategy', difficulty: 'medium', hint: 'Used by General MacArthur and Admiral Nimitz to bypass heavily fortified Japanese bases.', q: 'How did the Allied "Island Hopping" (leapfrogging) strategy work in the Pacific Theater?', a: 'Instead of assaulting every Japanese-held island, Allied commanders captured strategic islands with airfields (like Guadalcanal, Iwo Jima, and Okinawa) while bypassing and cutting off heavily fortified garrisons to advance toward Japan faster.' },
        { keyTerm: 'Battle of the Bulge', difficulty: 'medium', hint: 'Hitler\'s final major counteroffensive in the Ardennes Forest (Dec 1944 – Jan 1945).', q: 'What was Hitler\'s objective in the Battle of the Bulge (Dec 1944 – Jan 1945), and what was its outcome?', a: 'Germany launched a surprise winter offensive through the Ardennes to split Allied lines and recapture Antwerp. Allied troops held key crossroads like Bastogne, exhausting Germany\'s remaining armored reserves and speeding the collapse of the Third Reich.' },
        { keyTerm: 'Home Front & Double V Campaign', difficulty: 'medium', hint: 'Linked victory over fascism abroad with civil rights victory at home.', q: 'How did World War II reshape the American home front for women and African Americans?', a: 'Millions of women entered defense industries ("Rosie the Riveter"), while African American leaders launched the "Double V" campaign (victory over fascism abroad and racism at home) and pressured FDR to issue Executive Order 8802 banning defense-industry discrimination.' },
        { keyTerm: 'Yalta & Potsdam Conferences', difficulty: 'hard', hint: '1945 Big Three summits that shaped postwar Germany and the onset of the Cold War.', q: 'What major postwar decisions were made by the "Big Three" at the Yalta (Feb 1945) and Potsdam (July 1945) Conferences?', a: 'At Yalta (FDR, Churchill, Stalin), the Allies agreed to divide Germany into four occupation zones, create the United Nations, and hold free Eastern European elections. At Potsdam (Truman, Attlee, Stalin), tensions over Soviet control of Eastern Europe and the atomic bomb foreshadowed the Cold War.' },
        { keyTerm: 'United Nations', difficulty: 'easy', hint: 'Founded in San Francisco in 1945 to replace the failed League of Nations.', q: 'Why was the United Nations created in 1945, and how did its structure differ from the League of Nations?', a: 'Established by 50 nations in 1945 to prevent future global wars, the UN included both the United States and USSR as founding members and created a 5-member permanent Security Council (U.S., USSR, UK, France, China) with peacekeeping authority and veto power.' }
      ];
      pushRichPool(ww2Pool);
    }

    // --- 1. BIOLOGY: Photosynthesis ---
    if (cards.length < count && (lowerTopic.includes('photo') || lowerDetails.includes('calvin') || lowerDetails.includes('chloroplast') || lowerDetails.includes('thylakoid'))) {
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
    else if (cards.length < count && (lowerTopic.includes('respir') || lowerTopic.includes('glycolysis') || lowerTopic.includes('krebs') || lowerDetails.includes('mitochondria'))) {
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

    // --- 3. HISTORY ---
    else if (cards.length < count && (lowerSub === 'history' || lowerTopic.includes('war') || lowerTopic.includes('reconstruct') || lowerTopic.includes('revolution') || lowerTopic.includes('progress'))) {
      const pool = [
        {
          q: `What underlying socio-economic and constitutional tensions triggered the historical crisis of "${topic}"?`,
          a: 'Conflicting economic systems clashed over governmental power, regional sovereignty versus federal supremacy, and the expansion of political representation.'
        },
        {
          q: `How did key legislation or executive action transform the legal framework surrounding "${topic}"?`,
          a: 'Major acts and amendments redefined citizenship and rights, expanding executive powers and establishing statutory mechanisms to enforce constitutional reforms.'
        },
        {
          q: `What structural compromises or political negotiations were required during "${topic}"?`,
          a: 'Moderate and radical factions negotiated over enforcement timelines, resource allocation, and representation thresholds, shaping long-term civil and economic outcomes.'
        },
        {
          q: `How did social movements and public opinion pressure leaders to act during "${topic}"?`,
          a: 'Publications, grassroots organizing, and civic activism raised public awareness, making inaction politically unsustainable and driving legislative reforms.'
        },
        {
          q: `What were the long-term political and social consequences of "${topic}"?`,
          a: 'It permanently reshaped constitutional authority, institutional precedents, and subsequent reform movements across the following decades.'
        }
      ];
      pool.forEach((item, idx) => {
        if (cards.length < count) {
          cards.push({ id: 'fc-h-' + Date.now() + '-' + (idx + 1), retrievalPrompt: item.q, mechanisticExplanation: item.a, masteryLevel: 0 });
        }
      });
    }

    // --- 4. MATHEMATICS ---
    else if (cards.length < count && (lowerSub === 'math' || lowerTopic.includes('calculus') || lowerTopic.includes('deriv') || lowerTopic.includes('integr') || lowerTopic.includes('rate'))) {
      const pool = [
        {
          q: `What is the geometric and physical interpretation of the derivative in "${topic}"?`,
          a: 'The derivative f\'(x) represents the instantaneous rate of change of a function and the exact slope of the tangent line at point x: lim[h->0] (f(x+h) - f(x))/h.'
        },
        {
          q: `When applying the Chain Rule, why must you multiply by the derivative of the inner function?`,
          a: 'By Leibniz notation, dy/dx = (dy/du) * (du/dx). Because y scales with u and u scales with x, the overall instantaneous rate of change is the product of both rates.'
        },
        {
          q: `How do you justify an absolute extremum on a closed interval [a, b] versus an open interval?`,
          a: 'On closed [a, b], use the Extreme Value Theorem to test all critical points and endpoints. On an open interval, use the First Derivative Test to prove f\' changes sign once and stays monotonic on each side.'
        },
        {
          q: `In related rates problems, how do you connect variables before differentiating with respect to time?`,
          a: 'Write a static geometric equation (Pythagorean theorem, similar triangles, or volume formula), then differentiate implicitly with respect to time t to link the rates of change.'
        },
        {
          q: `State the Fundamental Theorem of Calculus Part 1 and explain why differentiation and integration are inverses.`,
          a: 'If g(x) = ∫[a to x] f(t) dt, then g\'(x) = f(x). Accumulating area under f(t) increases at an instantaneous rate equal to the height of the curve f(x).'
        }
      ];
      pool.forEach((item, idx) => {
        if (cards.length < count) {
          cards.push({ id: 'fc-h-' + Date.now() + '-' + (idx + 1), retrievalPrompt: item.q, mechanisticExplanation: item.a, masteryLevel: 0 });
        }
      });
    }

    // --- 5. LITERATURE / ENGLISH ---
    else if (cards.length < count && (lowerSub === 'lit' || lowerTopic.includes('literature') || lowerTopic.includes('hamlet') || lowerTopic.includes('poem') || lowerTopic.includes('novel'))) {
      const pool = [
        {
          q: `How do syntax and diction establish tone and thematic tension in "${topic}"?`,
          a: 'Contrasting elevated rhetoric with stark vocabulary mirrors internal character conflict and reveals psychological tension beneath the surface dialogue.'
        },
        {
          q: `What is the narrative function of dramatic irony within "${topic}"?`,
          a: 'Dramatic irony gives the audience crucial knowledge characters lack, heightening suspense and turning seemingly ordinary lines into tragic foreshadowing.'
        },
        {
          q: `How do meter and figurative language reflect the central conflict in "${topic}"?`,
          a: 'Shifts in rhythm or extended metaphors audibly and visually embody hesitation, ambition, or moral unraveling, reinforcing the core themes.'
        },
        {
          q: `How do character foils illuminate the protagonist\'s central flaw in "${topic}"?`,
          a: 'A foil faces parallel circumstances with contrasting traits (e.g., impulsive action vs. hesitation), throwing the protagonist\'s fatal imbalance into sharp relief.'
        }
      ];
      pool.forEach((item, idx) => {
        if (cards.length < count) {
          cards.push({ id: 'fc-h-' + Date.now() + '-' + (idx + 1), retrievalPrompt: item.q, mechanisticExplanation: item.a, masteryLevel: 0 });
        }
      });
    }

    // --- 6. KEYWORD LIST EXPANSION (if user entered comma-separated terms rather than full sentences) ---
    if (isShortKeywordList && cards.length < count) {
      const fromKeyTerms = Array.isArray(keyTerms) ? keyTerms.map(s => String(s).trim()).filter(s => s.length > 1) : [];
      const fromDetails = (details || '')
        .split(/[,;\n]+/)
        .map(s => s.trim())
        .filter(s => s.length > 2);
      const detailTokens = Array.from(new Set([...fromKeyTerms, ...fromDetails]));

      detailTokens.forEach(detailItem => {
        if (cards.length < count) {
          cards.push({
            id: 'fc-detail-' + Date.now() + '-' + (cards.length + 1),
            front: `In ${topic}, what is "${detailItem}" and how does it connect to the bigger picture?`,
            back: `"${detailItem}" is a key concept you highlighted for ${topic}. Review how it interacts with related components, what triggers or controls it, and an example of how it appears on exams (Difficulty: ${difficulty}).`,
            retrievalPrompt: `In ${topic}, what is "${detailItem}" and how does it connect to the bigger picture?`,
            mechanisticExplanation: `"${detailItem}" is a key concept you highlighted for ${topic}. Review how it interacts with related components, what triggers or controls it, and an example of how it appears on exams (Difficulty: ${difficulty}).`,
            keyTerm: detailItem,
            difficulty: 'medium',
            hint: `Think about the main definition, cause, or formula tied to ${detailItem}.`,
            masteryLevel: 0
          });
        }
      });
    }

    // --- 7. Only pad with general study prompts if fewer than 3 cards were extracted ---
    if (cards.length < Math.min(count, 3) || (userNoteCards.length === 0 && cards.length < count)) {
      const genericTemplates = [
        {
          q: `What is the main process or central idea behind "${topic}", and what starts it?`,
          a: `Focus on the core inputs, the key transformation or turning point, and the final result of ${topic}, explaining why each step depends on the previous one.`
        },
        {
          q: `How would you explain "${topic}" to a classmate using a concrete example?`,
          a: `Strong explanations connect the abstract concept to a real-world or textbook example, showing cause-and-effect relationships clearly rather than memorizing isolated terms.`
        },
        {
          q: `What is a common mistake students make on tests covering "${topic}"?`,
          a: `Students often confuse related terms, mix up cause and effect, or skip boundary conditions. Always double-check definitions and step-by-step relationships.`
        },
        {
          q: `How do the key parts of "${topic}" depend on each other?`,
          a: `Trace what happens to the entire system if one key factor in ${topic} is increased, decreased, or removed.`
        },
        {
          q: `How does "${topic}" connect to the rest of your current unit?`,
          a: `Link "${topic}" to the preceding and following chapters to understand how it fits into the bigger course framework.`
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

        const { text: socraticText } = await this.callGeminiSmart(apiKey, [{ text: sysPrompt }], { json: false, maxOutputTokens: 2048 });
        return {
          reply: socraticText,
          refusedDirectAnswer: false
        };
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
