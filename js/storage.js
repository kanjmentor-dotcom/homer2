/**
 * ScholarFlow AI - LocalStorage Persistence & State Manager
 * Ensures 100% client-side privacy (NFR-2) and pre-populates rich AP/Honors high school presets.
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
  geminiApiKey: ''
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
        mitigation: 'Gel migration distance is inversely proportional to the logarithm of molecular size, not the linear size. Use semi-log graph paper or log10 values.',
        warningContext: 'A linear graph produces a curved decay that makes linear interpolation mathematically invalid.'
      },
      {
        trap: 'Confusing DNA charge orientation',
        mitigation: 'Remember DNA is negatively charged due to its phosphate backbone; it runs toward the positive pole (red/anode).',
        warningContext: 'Reversing electrodes will run samples out the back of the well.'
      }
    ],
    flashcards: [
      {
        id: 'fc-bio-1',
        retrievalPrompt: 'Why does smaller DNA migrate further through an agarose matrix than larger DNA during electrophoresis?',
        mechanisticExplanation: 'Agarose forms a 3D porous sieve. Because the charge-to-mass ratio of all DNA molecules is virtually identical (negative phosphate backbone), separation depends solely on steric frictional hindrance; compact smaller fragments navigate the polymer pore network with less resistance.',
        masteryLevel: 2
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
    }
    if (!localStorage.getItem(STORAGE_KEYS.TELEMETRY)) {
      this.saveTelemetry([]);
    }
  }

  getProfile() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.PROFILE)) || DEFAULT_PROFILE;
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

  toggleMicroTask(assignmentId, subtaskId) {
    let xpGained = 0;
    let assignmentCompleted = false;
    let taskTitle = '';

    const assignments = this.getAssignments();
    const assignment = assignments.find(a => a.id === assignmentId);

    if (assignment) {
      const task = assignment.subtasks.find(t => t.id === subtaskId);
      if (task) {
        task.completed = !task.completed;
        task.completedAt = task.completed ? new Date().toISOString() : null;
        taskTitle = task.title;

        if (task.completed) {
          xpGained += 30; // +30 XP per micro-task
        } else {
          xpGained -= 30;
        }

        // Check if all subtasks completed
        const allDone = assignment.subtasks.every(t => t.completed);
        if (allDone && assignment.status !== 'completed') {
          assignment.status = 'completed';
          assignmentCompleted = true;
          xpGained += 100; // +100 XP per assignment completed
        } else if (!allDone && assignment.status === 'completed') {
          assignment.status = 'in_progress';
          xpGained -= 100;
        }
      }
      this.saveAssignments(assignments);
    }

    // Update XP and check level progression
    const profile = this.getProfile();
    let newXP = Math.max(0, profile.currentXP + xpGained);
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
      targetXP: targetXP
    });

    return {
      assignments,
      profile: updatedProfile,
      xpGained,
      assignmentCompleted,
      taskTitle
    };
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
