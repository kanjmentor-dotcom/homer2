/**
 * ScholarFlow AI - LocalStorage Persistence & State Manager
 * Ensures 100% client-side privacy (NFR-2) and pre-populates rich AP/Honors high school presets.
 * Guarantees XP is awarded only once per completed micro-task/assignment.
 */

const STORAGE_KEYS = {
  PROFILE: 'scholarflow_profile',
  ASSIGNMENTS: 'scholarflow_assignments',
  CONSTRAINTS: 'scholarflow_constraints',
  TELEMETRY: 'scholarflow_telemetry',
  SETTINGS: 'scholarflow_settings'
};

const DEFAULT_PROFILE = {
  name: 'Alex Rivera',
  grade: '11th Grade (Junior)',
  level: 3,
  currentXP: 240,
  targetXP: 400,
  streakDays: 5,
  lastActiveDate: new Date().toISOString().split('T')[0],
  targetBedtime: '22:30', // Hard stop at 10:30 PM
  studyStartTime: '16:00', // After school start at 4:00 PM
  geminiApiKey: '',
  awardedActivityIds: ['sub-1'] // Pre-mark pre-completed tasks so XP cannot be farmed
};

const DEFAULT_CONSTRAINTS = [
  { id: 'ec-1', dayOfWeek: 1, name: 'Varsity Track Practice', startTime: '15:30', endTime: '17:30', category: 'Athletics' },
  { id: 'ec-2', dayOfWeek: 3, name: 'Varsity Track Practice', startTime: '15:30', endTime: '17:30', category: 'Athletics' },
  { id: 'ec-3', dayOfWeek: 2, name: 'Robotics & Debate Club', startTime: '15:45', endTime: '17:15', category: 'Club' },
  { id: 'ec-4', dayOfWeek: 4, name: 'Robotics & Debate Club', startTime: '15:45', endTime: '17:15', category: 'Club' },
  { id: 'ec-5', dayOfWeek: 1, name: 'Family Dinner', startTime: '18:00', endTime: '18:45', category: 'Routine' },
  { id: 'ec-6', dayOfWeek: 2, name: 'Family Dinner', startTime: '18:00', endTime: '18:45', category: 'Routine' },
  { id: 'ec-7', dayOfWeek: 3, name: 'Family Dinner', startTime: '18:00', endTime: '18:45', category: 'Routine' },
  { id: 'ec-8', dayOfWeek: 4, name: 'Family Dinner', startTime: '18:00', endTime: '18:45', category: 'Routine' },
  { id: 'ec-9', dayOfWeek: 5, name: 'Family Dinner', startTime: '18:00', endTime: '18:45', category: 'Routine' }
];

const PRELOADED_ASSIGNMENTS = [
  // 1. AP US History Preset
  {
    id: 'asg-apush-101',
    title: 'Progressive Era 7-Document DBQ',
    subject: 'apush',
    rawPrompt: 'Analyze the responses of federal and state governments to the socio-economic challenges brought about by rapid industrialization between 1890 and 1920 using all 7 provided primary source documents.',
    dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    totalEstimatedMinutes: 125,
    status: 'in_progress',
    createdAt: new Date().toISOString(),
    subtasks: [
      {
        id: 'sub-1',
        assignmentId: 'asg-apush-101',
        sequenceOrder: 1,
        title: 'HIPP Document Sifting & Grouping',
        description: 'Read docs 1-7; annotate Historical Situation, Intended Audience, Purpose, and Point of view. Group into 2 thematic categories (Federal Regulation vs Grassroots Labor).',
        durationMinutes: 25,
        cognitiveLoad: 'High',
        scheduledDate: new Date().toISOString().split('T')[0],
        scheduledSlot: '18:50 - 19:15',
        completed: true,
        completedAt: new Date(Date.now() - 3600000).toISOString()
      },
      {
        id: 'sub-2',
        assignmentId: 'asg-apush-101',
        sequenceOrder: 2,
        title: 'Complex Thesis & Contextualization Formulation',
        description: 'Draft contextualization paragraph (Gilded Age corruption) and craft a nuanced thesis with counter-argument formula (Although X, Y because Z).',
        durationMinutes: 25,
        cognitiveLoad: 'High',
        scheduledDate: new Date().toISOString().split('T')[0],
        scheduledSlot: '19:20 - 19:45',
        completed: false
      },
      {
        id: 'sub-3',
        assignmentId: 'asg-apush-101',
        sequenceOrder: 3,
        title: 'Evidence-Dense Body Paragraph 1 (Trust-Busting)',
        description: 'Draft first argument analyzing Docs 2, 4, and 5 with outside knowledge of the Sherman Anti-Trust & Clayton Antitrust Acts.',
        durationMinutes: 30,
        cognitiveLoad: 'High',
        scheduledDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        scheduledSlot: '17:35 - 18:05',
        completed: false
      },
      {
        id: 'sub-4',
        assignmentId: 'asg-apush-101',
        sequenceOrder: 4,
        title: 'Body Paragraph 2 & Outside Evidence Injection',
        description: 'Draft labor reform section integrating Triangle Shirtwaist Fire (1911) as explicit non-document evidence.',
        durationMinutes: 25,
        cognitiveLoad: 'Medium',
        scheduledDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        scheduledSlot: '18:50 - 19:15',
        completed: false
      },
      {
        id: 'sub-5',
        assignmentId: 'asg-apush-101',
        sequenceOrder: 5,
        title: 'Synthesis, Complexity & Rubric Cross-Check',
        description: 'Connect Progressive Era reforms to New Deal expansion in the 1930s to secure the sophistication point.',
        durationMinutes: 20,
        cognitiveLoad: 'Low',
        scheduledDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        scheduledSlot: '18:50 - 19:10',
        completed: false
      }
    ],
    pitfalls: [
      {
        trap: 'Merely quoting documents instead of analyzing author perspective (HIPP)',
        mitigation: 'Never quote more than 4 consecutive words. Always state WHY the author held this view.',
        warningContext: 'AP Readers automatically deduct evidence points for laundry-list summarizing.'
      },
      {
        trap: 'Omitting explicit outside historical evidence',
        mitigation: 'Must introduce at least one specific historical term/event NOT mentioned in the prompt or excerpts (e.g. Anthracite Coal Strike of 1902).',
        warningContext: 'Outside evidence cannot be general knowledge; it requires specific naming.'
      }
    ],
    flashcards: [
      {
        id: 'fc-1',
        retrievalPrompt: 'How did Theodore Roosevelt\'s "Square Deal" depart from traditional Gilded Age laissez-faire policy during the 1902 Anthracite Coal Strike?',
        mechanisticExplanation: 'Instead of deploying federal troops to break the strike on behalf of management (as Cleveland did in Pullman), TR threatened to seize the mines with the military unless owners arbitrated, establishing the federal executive as a neutral steward between capital and labor.',
        masteryLevel: 1
      },
      {
        id: 'fc-2',
        retrievalPrompt: 'Distinguish the regulatory philosophies of TR\'s "New Nationalism" vs Woodrow Wilson\'s "New Freedom" (1912 election).',
        mechanisticExplanation: 'New Nationalism accepted large trusts as economically inevitable and sought powerful federal regulatory commissions to direct them; New Freedom viewed monopolies as inherently corrupting and sought to dismantle trusts to restore free-market competition.',
        masteryLevel: 0
      }
    ],
    quizzes: [
      {
        id: 'qz-1',
        question: 'Which of the following actions best illustrates the Progressive approach to municipal government reform?',
        options: [
          'Adopting the city commission and city manager plan to eliminate political party bosses',
          'Expanding patronage appointments under the spoils system to stabilize party allegiance',
          'Privatizing all local water and electrical utilities into unregulated regional monopolies',
          'Abolishing primary elections in favor of closed-door party caucus conventions'
        ],
        correctIndex: 0,
        feedbackMap: {
          0: 'Correct! The Galveston Commission and Dayton City Manager plans replaced corrupt ward aldermen with nonpartisan technocrats and engineers.',
          1: 'Incorrect: The spoils system was the hallmark of Gilded Age political machines (Tammany Hall) that Progressives fought to dismantle.',
          2: 'Incorrect: Progressives favored "gas-and-water socialism" (public ownership of municipal utilities) to stop monopolistic price gouging.',
          3: 'Incorrect: Progressives introduced direct primary elections and the 17th Amendment to take nomination power away from party bosses.'
        }
      }
    ]
  },

  // 2. AP Biology Preset
  {
    id: 'asg-bio-202',
    title: 'Gel Electrophoresis Restriction Digest Lab Report',
    subject: 'bio',
    rawPrompt: 'Construct a 4-page formal lab report analyzing the cleavage patterns of lambda phage DNA by EcoRI, HindIII, and BamHI restriction enzymes, including semi-log calibration curve and molecular size determinations.',
    dueDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    totalEstimatedMinutes: 110,
    status: 'scheduled',
    createdAt: new Date().toISOString(),
    subtasks: [
      {
        id: 'sub-bio-1',
        assignmentId: 'asg-bio-202',
        sequenceOrder: 1,
        title: 'Band Distance Measurement & Semi-Log Plotting',
        description: 'Measure migration distance (mm) from well to band; plot log10(base pairs) vs migration distance to generate the standard curve.',
        durationMinutes: 25,
        cognitiveLoad: 'High',
        scheduledDate: new Date().toISOString().split('T')[0],
        scheduledSlot: '19:50 - 20:15',
        completed: false
      },
      {
        id: 'sub-bio-2',
        assignmentId: 'asg-bio-202',
        sequenceOrder: 2,
        title: 'Unknown Fragment Molecular Weight Interpolation',
        description: 'Using the best-fit linear regression, calculate base pair sizes for BamHI fragments and compare against theoretical cleavage map.',
        durationMinutes: 30,
        cognitiveLoad: 'High',
        scheduledDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        scheduledSlot: '19:20 - 19:50',
        completed: false
      },
      {
        id: 'sub-bio-3',
        assignmentId: 'asg-bio-202',
        sequenceOrder: 3,
        title: 'Error Analysis & Voltage/Agarose Anomalies',
        description: 'Explain band smiling, incomplete digestion (star activity), and why faint low-MW bands are difficult to resolve.',
        durationMinutes: 30,
        cognitiveLoad: 'Medium',
        scheduledDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        scheduledSlot: '17:30 - 18:00',
        completed: false
      },
      {
        id: 'sub-bio-4',
        assignmentId: 'asg-bio-202',
        sequenceOrder: 4,
        title: 'Abstract, Materials & Figure Formatting',
        description: 'Format gel photo with lane labels, caption, and compile 150-word structured abstract.',
        durationMinutes: 25,
        cognitiveLoad: 'Low',
        scheduledDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        scheduledSlot: '18:50 - 19:15',
        completed: false
      }
    ],
    pitfalls: [
      {
        trap: 'Plotting linear base pairs instead of log10(base pairs) on standard curve',
        mitigation: 'Gel migration distance is inversely proportional to the logarithm of molecular size, not linear size. Use semi-log axes.',
        warningContext: 'A linear graph produces an invalid curved decay that invalidates linear interpolation.'
      },
      {
        trap: 'Confusing DNA charge orientation in the gel box',
        mitigation: 'Remember DNA is negatively charged due to phosphate groups; it runs toward the positive pole (red/anode).',
        warningContext: 'Reversing electrodes will run precious samples out the top of the well into the buffer.'
      }
    ],
    flashcards: [
      {
        id: 'fc-bio-1',
        retrievalPrompt: 'Why does smaller DNA migrate further through an agarose matrix than larger DNA during electrophoresis?',
        mechanisticExplanation: 'Agarose forms a 3D porous sieve. Because the charge-to-mass ratio of all DNA molecules is virtually identical (negative phosphate backbone), separation depends solely on steric frictional hindrance; compact smaller fragments navigate the polymer pore network with less resistance.',
        masteryLevel: 2
      },
      {
        id: 'fc-bio-2',
        retrievalPrompt: 'Why must agarose gel electrophoresis be submerged in a conductive buffer (such as TAE or TBE) rather than deionized water?',
        mechanisticExplanation: 'Deionized water lacks free ions to carry electrical current between anode and cathode. TAE/TBE buffers supply ions to establish a stable electric field and buffer pH so DNA stays negatively charged and chemically stable.',
        masteryLevel: 1
      }
    ],
    quizzes: [
      {
        id: 'qz-bio-1',
        question: 'If a restriction enzyme produces blunt ends rather than sticky ends, what is the consequence for downstream recombinant DNA ligation?',
        options: [
          'Ligation requires DNA polymerase instead of DNA ligase',
          'Ligation efficiency drops significantly because there are no single-stranded complementary overhangs to facilitate transient annealing',
          'The fragments can only anneal to RNA sequences',
          'Blunt end fragments are chemically degraded by exonucleases within seconds'
        ],
        correctIndex: 1,
        feedbackMap: {
          0: 'Incorrect: DNA ligase is still required to catalyze phosphodiester bond formation.',
          1: 'Correct! Sticky ends hydrogen bond with complementary overhangs, stabilizing the alignment for ligase; blunt ends rely purely on random collision.',
          2: 'Incorrect: DNA blunt ends anneal to other double-stranded DNA blunt ends, not RNA.',
          3: 'Incorrect: Blunt ends are stable; their ligation is merely kinetically less favorable.'
        }
      }
    ]
  },

  // 3. AP Calculus AB/BC Preset
  {
    id: 'asg-math-303',
    title: 'Optimization & Related Rates Synthesis Problem Set',
    subject: 'math',
    rawPrompt: 'Complete the AP Calculus optimization problem set: model cylindrical container minimum surface area with fixed 1000cm³ volume, and calculate fluid elevation change rate in an inverted conical reservoir using implicit differentiation.',
    dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    totalEstimatedMinutes: 90,
    status: 'scheduled',
    createdAt: new Date().toISOString(),
    subtasks: [
      {
        id: 'sub-math-1',
        assignmentId: 'asg-math-303',
        sequenceOrder: 1,
        title: 'Constraint Modeling & Equation Setup',
        description: 'Read cylinder problem, define primary objective function A(r, h) and secondary constraint V = πr²h = 1000. Express area as single-variable function A(r).',
        durationMinutes: 20,
        cognitiveLoad: 'Medium',
        scheduledDate: new Date().toISOString().split('T')[0],
        scheduledSlot: '20:20 - 20:40',
        completed: false
      },
      {
        id: 'sub-math-2',
        assignmentId: 'asg-math-303',
        sequenceOrder: 2,
        title: 'First Derivative Differentiation & Critical Points',
        description: 'Compute dA/dr = 4πr - 2000/r², set to zero, and analytically solve for critical radius r = (500/π)^(1/3).',
        durationMinutes: 25,
        cognitiveLoad: 'High',
        scheduledDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        scheduledSlot: '16:00 - 16:25',
        completed: false
      },
      {
        id: 'sub-math-3',
        assignmentId: 'asg-math-303',
        sequenceOrder: 3,
        title: 'Extrema Justification Tests (EVT / 1st Derivative Test)',
        description: 'Rigorously justify that critical point is an absolute minimum using First Derivative sign change on interval (0, ∞) with formal AP wording.',
        durationMinutes: 25,
        cognitiveLoad: 'High',
        scheduledDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        scheduledSlot: '16:30 - 16:55',
        completed: false
      },
      {
        id: 'sub-math-4',
        assignmentId: 'asg-math-303',
        sequenceOrder: 4,
        title: 'Inverted Cone Related Rates & Unit Check',
        description: 'Apply similar triangles r/h = R/H to substitute r in V = 1/3πr²h, differentiate with respect to time t, and solve for dh/dt with cm/s units.',
        durationMinutes: 20,
        cognitiveLoad: 'Medium',
        scheduledDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        scheduledSlot: '17:00 - 17:20',
        completed: false
      }
    ],
    pitfalls: [
      {
        trap: 'Omitting rigorous mathematical justification for local vs absolute extrema',
        mitigation: 'Never just state "x=4 is the maximum." Explicitly write: "A\'(r) changes from negative to positive at r_c, so by the First Derivative Test..."',
        warningContext: 'AP Calculus readers award zero justification points without explicitly named tests.'
      },
      {
        trap: 'Forgetting to relate variables via similar triangles before differentiating in conical related rates',
        mitigation: 'Substitute r = (R/H)h into volume formula BEFORE taking d/dt to eliminate the product rule with dr/dt.',
        warningContext: 'Attempting to differentiate two coupled geometric variables without constraint substitution leads to unsolvable equations.'
      }
    ],
    flashcards: [
      {
        id: 'fc-math-1',
        retrievalPrompt: 'When justifying that a critical point is an absolute minimum on an open domain (0, ∞), why is stating "f\'\'(c) > 0" insufficient on an AP exam?',
        mechanisticExplanation: 'The Second Derivative Test only proves a LOCAL minimum at point c. To prove an ABSOLUTE minimum on an open interval, you must demonstrate that f\'(x) < 0 for all x < c and f\'(x) > 0 for all x > c, showing f decreases monotonically to c and increases thereafter.',
        masteryLevel: 1
      },
      {
        id: 'fc-math-2',
        retrievalPrompt: 'In a related rates problem where a ladder slides down a vertical wall, why is dy/dt negative while dx/dt is positive?',
        mechanisticExplanation: 'Derivatives with respect to time measure the instantaneous rate of change of distance. Because the ladder\'s vertical height y decreases over time, dy/dt < 0; because the horizontal distance x from the wall increases, dx/dt > 0. Differentiating x² + y² = L² yields 2x(dx/dt) + 2y(dy/dt) = 0.',
        masteryLevel: 0
      }
    ],
    quizzes: [
      {
        id: 'qz-math-1',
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
  },

  // 4. AP English Literature Preset
  {
    id: 'asg-lit-404',
    title: 'Hamlet Act III Soliloquy & Fatal Flaw Analysis',
    subject: 'lit',
    rawPrompt: 'Write an analytical essay examining Shakespeare\'s use of syntax, meter, and existential questioning in Hamlet\'s "To be or not to be" soliloquy, comparing his cognitive paralysis to Claudius\'s prayer scene in Act III Scene 3.',
    dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    totalEstimatedMinutes: 100,
    status: 'scheduled',
    createdAt: new Date().toISOString(),
    subtasks: [
      {
        id: 'sub-lit-1',
        assignmentId: 'asg-lit-404',
        sequenceOrder: 1,
        title: 'Soliloquy Scansion & Metrical Anomaly Analysis',
        description: 'Scan lines 56-88 of Act III Scene 1; annotate feminine endings, trochaic substitutions, and caesuras that mirror psychological fragmentation.',
        durationMinutes: 25,
        cognitiveLoad: 'High',
        scheduledDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        scheduledSlot: '17:30 - 17:55',
        completed: false
      },
      {
        id: 'sub-lit-2',
        assignmentId: 'asg-lit-404',
        sequenceOrder: 2,
        title: 'Comparative Juxtaposition (Hamlet vs Claudius Prayer)',
        description: 'Contrast Hamlet\'s paralysis ("dread of something after death") with Claudius\'s inability to repent ("My words fly up, my thoughts remain below").',
        durationMinutes: 25,
        cognitiveLoad: 'High',
        scheduledDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        scheduledSlot: '16:00 - 16:25',
        completed: false
      },
      {
        id: 'sub-lit-3',
        assignmentId: 'asg-lit-404',
        sequenceOrder: 3,
        title: 'Drafting Analytical Claims & Textual Integration',
        description: 'Compose two core analytical body paragraphs weaving short quotes with insight into the fatal hamartia of over-intellectualization.',
        durationMinutes: 30,
        cognitiveLoad: 'High',
        scheduledDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        scheduledSlot: '16:00 - 16:30',
        completed: false
      },
      {
        id: 'sub-lit-4',
        assignmentId: 'asg-lit-404',
        sequenceOrder: 4,
        title: 'Sophistication Point Polish & Thematic Synthesis',
        description: 'Refine opening thesis and craft conclusion examining how Shakespeare interrogates early modern Renaissance humanism vs Christian theology.',
        durationMinutes: 20,
        cognitiveLoad: 'Medium',
        scheduledDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        scheduledSlot: '16:00 - 16:20',
        completed: false
      }
    ],
    pitfalls: [
      {
        trap: 'Treating the soliloquy as mere psychological confession rather than literary construction',
        mitigation: 'Analyze HOW poetic devices (antithesis, blank verse irregularities, metaphors of warfare) create meaning, rather than merely summarizing Hamlet\'s feelings.',
        warningContext: 'AP Literature rubric requires analysis of literary techniques and poetic form.'
      },
      {
        trap: 'Dropping standalone block quotes without analytical commentary',
        mitigation: 'Integrate phrase-length quotes seamlessly into your own grammatical sentences and follow each with mechanistic interpretation.',
        warningContext: 'AP readers penalize plot summary masquerading as literary analysis.'
      }
    ],
    flashcards: [
      {
        id: 'fc-lit-1',
        retrievalPrompt: 'How does the feminine ending in the opening line "To be or not to be, that is the question" function as a metrical reflection of Hamlet\'s internal crisis?',
        mechanisticExplanation: 'Standard iambic pentameter consists of 10 syllables ending on a stressed beat. The line concludes with an eleventh, unstressed hypermetrical syllable ("-tion"). This metrical weak ending audibly embodies irresolution, incompletion, and hesitation at the very inception of his existential inquiry.',
        masteryLevel: 1
      },
      {
        id: 'fc-lit-2',
        retrievalPrompt: 'Explain the dramatic irony and thematic symmetry between Hamlet sparing Claudius in Act III Scene 3 and Claudius\'s closing admission.',
        mechanisticExplanation: 'Hamlet refuses to kill Claudius while praying because he fears sending his uncle\'s soul to heaven. In the immediate closing couplet, Claudius reveals his prayers were spiritually hollow and ineffective ("Words without thoughts never to heaven go"), revealing Hamlet\'s rationalization for inaction was founded on a false assumption.',
        masteryLevel: 0
      }
    ],
    quizzes: [
      {
        id: 'qz-lit-1',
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
  }
];

class StorageManager {
  constructor() {
    this.init();
  }

  init() {
    if (!localStorage.getItem(STORAGE_KEYS.PROFILE)) {
      this.saveProfile(DEFAULT_PROFILE);
    }
    if (!localStorage.getItem(STORAGE_KEYS.CONSTRAINTS)) {
      this.saveConstraints(DEFAULT_CONSTRAINTS);
    }
    if (!localStorage.getItem(STORAGE_KEYS.ASSIGNMENTS)) {
      this.saveAssignments(PRELOADED_ASSIGNMENTS);
    } else {
      // Ensure all 4 presets exist if storage was partially initialized
      const current = this.getAssignments();
      const existingIds = new Set(current.map(a => a.id));
      let updated = false;
      PRELOADED_ASSIGNMENTS.forEach(p => {
        if (!existingIds.has(p.id)) {
          current.push(p);
          updated = true;
        }
      });
      if (updated) this.saveAssignments(current);
    }
    if (!localStorage.getItem(STORAGE_KEYS.TELEMETRY)) {
      this.saveTelemetry([]);
    }
  }

  getProfile() {
    try {
      const p = JSON.parse(localStorage.getItem(STORAGE_KEYS.PROFILE));
      if (!p) return DEFAULT_PROFILE;
      if (!p.awardedActivityIds) p.awardedActivityIds = [];
      return p;
    } catch (e) {
      return DEFAULT_PROFILE;
    }
  }

  saveProfile(profile) {
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
  }

  updateProfile(partial) {
    const current = this.getProfile();
    const updated = { ...current, ...partial };
    this.saveProfile(updated);
    return updated;
  }

  getConstraints() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.CONSTRAINTS)) || DEFAULT_CONSTRAINTS;
    } catch (e) {
      return DEFAULT_CONSTRAINTS;
    }
  }

  saveConstraints(constraints) {
    localStorage.setItem(STORAGE_KEYS.CONSTRAINTS, JSON.stringify(constraints));
  }

  addConstraint(constraint) {
    const list = this.getConstraints();
    list.push({
      ...constraint,
      id: 'ec-' + Date.now()
    });
    this.saveConstraints(list);
    return list;
  }

  deleteConstraint(id) {
    let list = this.getConstraints();
    list = list.filter(c => c.id !== id);
    this.saveConstraints(list);
    return list;
  }

  getAssignments() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.ASSIGNMENTS)) || [];
    } catch (e) {
      return [];
    }
  }

  saveAssignments(assignments) {
    localStorage.setItem(STORAGE_KEYS.ASSIGNMENTS, JSON.stringify(assignments));
  }

  addAssignment(assignment) {
    const assignments = this.getAssignments();
    assignments.unshift(assignment);
    this.saveAssignments(assignments);
    return assignments;
  }

  updateAssignment(assignmentId, updateFn) {
    const assignments = this.getAssignments();
    const idx = assignments.findIndex(a => a.id === assignmentId);
    if (idx !== -1) {
      assignments[idx] = updateFn(assignments[idx]);
      this.saveAssignments(assignments);
    }
    return assignments;
  }

  deleteAssignment(assignmentId) {
    let assignments = this.getAssignments();
    assignments = assignments.filter(a => a.id !== assignmentId);
    this.saveAssignments(assignments);
    return assignments;
  }

  /**
   * Toggles micro-task completion state.
   * STRICT SINGLE-AWARD GUARANTEE:
   * XP is awarded strictly ONCE per completed micro-task (+30 XP) and per completed assignment (+100 XP).
   * Untoggling and retoggling does not award XP multiple times.
   */
  toggleMicroTask(assignmentId, subtaskId) {
    let xpGained = 0;
    let assignmentCompleted = false;
    let taskTitle = '';

    const assignments = this.getAssignments();
    const assignment = assignments.find(a => a.id === assignmentId);
    const profile = this.getProfile();
    const awarded = new Set(profile.awardedActivityIds || []);

    if (assignment) {
      const task = assignment.subtasks.find(t => t.id === subtaskId);
      if (task) {
        task.completed = !task.completed;
        task.completedAt = task.completed ? new Date().toISOString() : null;
        taskTitle = task.title;

        // If completed for the first time, award +30 XP
        if (task.completed) {
          if (!awarded.has(task.id)) {
            xpGained += 30; // +30 XP
            awarded.add(task.id);
          }
        }

        // Check if all subtasks in assignment are completed
        const allDone = assignment.subtasks.every(t => t.completed);
        if (allDone && assignment.status !== 'completed') {
          assignment.status = 'completed';
          assignmentCompleted = true;
          // Award +100 XP only once per assignment
          const asgAwardKey = 'asg-complete-' + assignment.id;
          if (!awarded.has(asgAwardKey)) {
            xpGained += 100;
            awarded.add(asgAwardKey);
          }
        } else if (!allDone && assignment.status === 'completed') {
          assignment.status = 'in_progress';
        }
      }
      this.saveAssignments(assignments);
    }

    // Update profile XP and check level progression
    let newXP = profile.currentXP + xpGained;
    let newLevel = profile.level;
    let targetXP = profile.targetXP;

    if (newXP >= targetXP) {
      newLevel += 1;
      newXP = newXP - targetXP;
      targetXP = Math.round(targetXP * 1.35); // Exponential leveling curve
      if (window.scholarAudio) {
        window.scholarAudio.playLevelUp();
      }
    } else if (xpGained > 0 && window.scholarAudio) {
      window.scholarAudio.playTaskComplete();
    }

    const updatedProfile = this.updateProfile({
      level: newLevel,
      currentXP: newXP,
      targetXP: targetXP,
      awardedActivityIds: Array.from(awarded)
    });

    return {
      assignments,
      profile: updatedProfile,
      xpGained,
      assignmentCompleted,
      taskTitle
    };
  }

  updateFlashcardMastery(assignmentId, cardId, levelDelta) {
    const assignments = this.getAssignments();
    const asg = assignments.find(a => a.id === assignmentId);
    if (asg && asg.flashcards) {
      const card = asg.flashcards.find(c => c.id === cardId);
      if (card) {
        card.masteryLevel = Math.max(0, Math.min(3, (card.masteryLevel || 0) + levelDelta));
        this.saveAssignments(assignments);
        return card.masteryLevel;
      }
    }
    return 0;
  }

  getTelemetry() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.TELEMETRY)) || [];
    } catch (e) {
      return [];
    }
  }

  addTelemetry(event) {
    const list = this.getTelemetry();
    list.unshift({
      ...event,
      id: 'tel-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    });
    // Keep last 100 logs
    if (list.length > 100) list.pop();
    this.saveTelemetry(list);
    return list;
  }

  clearTelemetry() {
    this.saveTelemetry([]);
  }

  saveTelemetry(logs) {
    localStorage.setItem(STORAGE_KEYS.TELEMETRY, JSON.stringify(logs));
  }
}

// Global storage singleton
window.scholarStorage = new StorageManager();
