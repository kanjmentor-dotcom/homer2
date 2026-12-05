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
  SETTINGS: 'scholarflow_settings',
  FLASHCARD_SETS: 'scholarflow_flashcard_sets'
};

const DEFAULT_FLASHCARD_SETS = [
  {
    id: 'fcset-photosynthesis',
    title: 'Photosynthesis & Cellular Energetics',
    subject: 'bio',
    topic: 'Photosynthesis',
    details: 'Light-dependent reactions, Calvin cycle, ATP, NADPH, chloroplasts, Rubisco',
    difficulty: 'Intermediate',
    cardCount: 10,
    createdAt: new Date().toISOString(),
    engineType: 'Local Heuristic Knowledge Engine',
    cards: [
      {
        id: 'fc-photo-1',
        retrievalPrompt: 'Where do the light-dependent reactions take place, and what are their primary chemical inputs and outputs?',
        mechanisticExplanation: 'They occur across the thylakoid membrane within chloroplasts. Inputs: Light energy and H2O (plus NADP+ and ADP). Outputs: O2 (byproduct of water photolysis), ATP (via photophosphorylation), and NADPH (reducing power for the Calvin cycle).',
        masteryLevel: 0
      },
      {
        id: 'fc-photo-2',
        retrievalPrompt: 'How does Photosystem II replace the electrons excited and lost by its reaction center P680 chlorophyll?',
        mechanisticExplanation: 'The oxygen-evolving complex of Photosystem II oxidizes water molecules (photolysis): 2 H2O -> 4 H+ + 4 e- + O2. These electrons reduce P680+ back to its ground state, releasing protons into the thylakoid lumen and molecular oxygen into the atmosphere.',
        masteryLevel: 0
      },
      {
        id: 'fc-photo-3',
        retrievalPrompt: 'What establishes the proton gradient across the thylakoid membrane, and how is it harnessed?',
        mechanisticExplanation: 'Protons accumulate in the thylakoid lumen through water photolysis and the cytochrome b6f complex pumping H+ from the stroma. This electrochemical proton-motive force drives protons through ATP synthase into the stroma, synthesizing ATP (chemiosmosis).',
        masteryLevel: 0
      },
      {
        id: 'fc-photo-4',
        retrievalPrompt: 'What is the role of Ferredoxin-NADP+ reductase (FNR) in the light reactions?',
        mechanisticExplanation: 'FNR transfers electrons from reduced ferredoxin at the end of the Photosystem I electron transport chain to NADP+, reducing it to NADPH on the stromal side of the membrane.',
        masteryLevel: 0
      },
      {
        id: 'fc-photo-5',
        retrievalPrompt: 'Where does the Calvin cycle occur, and why are ATP and NADPH required from the light reactions?',
        mechanisticExplanation: 'The Calvin cycle takes place in the stroma. ATP provides energy for phosphorylation of 3-phosphoglycerate (3-PGA) and regeneration of ribulose 1,5-bisphosphate (RuBP). NADPH supplies high-energy electrons to reduce 1,3-bisphosphoglycerate to G3P.',
        masteryLevel: 0
      },
      {
        id: 'fc-photo-6',
        retrievalPrompt: 'Explain the carbon fixation step catalyzed by the enzyme Rubisco.',
        mechanisticExplanation: 'Ribulose-1,5-bisphosphate carboxylase-oxygenase (Rubisco) catalyzes the covalent attachment of one CO2 molecule to a 5-carbon RuBP, forming an unstable 6-carbon intermediate that immediately splits into two 3-carbon 3-PGA molecules.',
        masteryLevel: 0
      },
      {
        id: 'fc-photo-7',
        retrievalPrompt: 'How many turns of the Calvin cycle and how much ATP/NADPH are required to produce one net molecule of G3P?',
        mechanisticExplanation: 'Three turns (fixing 3 CO2 molecules) yield 6 G3P molecules, of which only 1 is net output (5 are recycled to regenerate 3 RuBP). This requires 9 ATP and 6 NADPH.',
        masteryLevel: 0
      },
      {
        id: 'fc-photo-8',
        retrievalPrompt: 'What is photorespiration, and under what environmental conditions does it occur?',
        mechanisticExplanation: 'Photorespiration occurs when Rubisco binds O2 instead of CO2, producing 3-PGA and toxic 2-phosphoglycolate. It occurs when stomata close on hot, dry days to conserve water, causing internal CO2 to drop and O2 to rise.',
        masteryLevel: 0
      },
      {
        id: 'fc-photo-9',
        retrievalPrompt: 'How do C4 plants bypass photorespiration compared to C3 plants?',
        mechanisticExplanation: 'C4 plants spatially separate carbon fixation (PEP carboxylase in mesophyll cells, which has no affinity for O2) from the Calvin cycle (bundle-sheath cells), maintaining a saturating CO2 concentration around Rubisco.',
        masteryLevel: 0
      },
      {
        id: 'fc-photo-10',
        retrievalPrompt: 'How do CAM plants adapt to arid conditions using temporal separation of carbon fixation?',
        mechanisticExplanation: 'CAM plants open stomata at night to fix CO2 into malate and store it in vacuoles. During the daytime, stomata stay closed to prevent water loss while malate is decarboxylated to supply CO2 to the Calvin cycle driven by sunlight.',
        masteryLevel: 0
      }
    ]
  },
  {
    id: 'fcset-civilwar',
    title: 'Civil War & Reconstruction Era',
    subject: 'history',
    topic: 'Civil War & Reconstruction',
    details: 'Causes of secession, Emancipation Proclamation, Gettysburg, 13th-15th Amendments, Radical Reconstruction',
    difficulty: 'Intermediate',
    cardCount: 5,
    createdAt: new Date().toISOString(),
    engineType: 'Local Heuristic Knowledge Engine',
    cards: [
      {
        id: 'fc-cw-1',
        retrievalPrompt: 'How did the election of Abraham Lincoln in 1860 precipitate Southern secession despite his pledge not to interfere with slavery where it existed?',
        mechanisticExplanation: 'Southern slaveholders recognized that the Republican platform strictly banned slavery in federal territories, halting the expansion of slave states and ensuring a permanent free-state majority in the Senate and Electoral College.',
        masteryLevel: 0
      },
      {
        id: 'fc-cw-2',
        retrievalPrompt: 'What was the diplomatic and military strategy behind the Emancipation Proclamation (1863)?',
        mechanisticExplanation: 'Issued under Lincoln\'s constitutional war powers, it freed slaves only in Confederate-held areas, depriving the South of slave labor, welcoming Black soldiers into the Union army, and preventing Britain and France from recognizing the Confederacy.',
        masteryLevel: 0
      },
      {
        id: 'fc-cw-3',
        retrievalPrompt: 'Why is the Battle of Gettysburg (July 1863) considered a major turning point of the war?',
        mechanisticExplanation: 'Lee\'s catastrophic loss in Pennsylvania halted Confederate offensive operations in the North permanently and shattered Southern morale, occurring simultaneously with Grant\'s victory at Vicksburg which gave the Union total control of the Mississippi River.',
        masteryLevel: 0
      },
      {
        id: 'fc-cw-4',
        retrievalPrompt: 'Compare the constitutional scope of the 13th, 14th, and 15th Reconstruction Amendments.',
        mechanisticExplanation: 'The 13th Amendment abolished slavery. The 14th defined citizenship, guaranteed equal protection, and incorporated due process against states. The 15th prohibited denying the right to vote based on race, color, or previous condition of servitude.',
        masteryLevel: 0
      },
      {
        id: 'fc-cw-5',
        retrievalPrompt: 'What political compromise ended Reconstruction in 1877 and what were its consequences?',
        mechanisticExplanation: 'The Compromise of 1877 resolved the disputed Hayes-Tilden election by giving Republican Rutherford B. Hayes the presidency in exchange for withdrawing federal troops from the South, abandoning Southern Black citizens to Jim Crow disenfranchisement.',
        masteryLevel: 0
      }
    ]
  },
  {
    id: 'fcset-polyatomic-ions',
    title: 'Polyatomic Ions & Formulas',
    subject: 'chem',
    subjectLabel: 'AP Chemistry',
    topic: 'Polyatomic Ions & Formulas',
    details: 'Ammonium, Hydroxide, Nitrate/Nitrite, Sulfate/Sulfite, Carbonate/Bicarbonate, Phosphate, Acetate, Chlorate series, Permanganate, Chromate/Dichromate, Cyanide, Peroxide',
    difficulty: 'AP / Honors',
    level: 'AP / Honors',
    cardCount: 12,
    createdAt: new Date().toISOString(),
    engineType: 'Built-In Curated Deck',
    cards: [
      {
        id: 'fc-poly-1',
        front: 'What is the chemical formula and charge of the Ammonium ion?',
        back: 'NH₄⁺ (+1 charge). Ammonium is the most common positively charged polyatomic cation and is the conjugate acid of ammonia (NH₃).',
        retrievalPrompt: 'What is the chemical formula and charge of the Ammonium ion?',
        mechanisticExplanation: 'NH₄⁺ (+1 charge). Ammonium is the most common positively charged polyatomic cation and is the conjugate acid of ammonia (NH₃).',
        keyTerm: 'Ammonium',
        difficulty: 'easy',
        hint: 'It is the only common positive polyatomic ion, formed by adding H⁺ to ammonia.',
        masteryLevel: 0
      },
      {
        id: 'fc-poly-2',
        front: 'What is the chemical formula and charge of the Hydroxide ion?',
        back: 'OH⁻ (-1 charge). Hydroxide is the defining anion of strong Arrhenius bases such as NaOH and KOH.',
        retrievalPrompt: 'What is the chemical formula and charge of the Hydroxide ion?',
        mechanisticExplanation: 'OH⁻ (-1 charge). Hydroxide is the defining anion of strong Arrhenius bases such as NaOH and KOH.',
        keyTerm: 'Hydroxide',
        difficulty: 'easy',
        hint: 'Think of water (H₂O) missing one H⁺ proton.',
        masteryLevel: 0
      },
      {
        id: 'fc-poly-3',
        front: 'Compare the formulas and charges of Nitrate and Nitrite.',
        back: 'Nitrate is NO₃⁻ and Nitrite is NO₂⁻. Both have a -1 charge; in oxyanion pairs, the "-ite" ion always has one fewer oxygen atom than the "-ate" ion.',
        retrievalPrompt: 'Compare the formulas and charges of Nitrate and Nitrite.',
        mechanisticExplanation: 'Nitrate is NO₃⁻ and Nitrite is NO₂⁻. Both have a -1 charge; in oxyanion pairs, the "-ite" ion always has one fewer oxygen atom than the "-ate" ion.',
        keyTerm: 'Nitrate / Nitrite',
        difficulty: 'easy',
        hint: 'Both are -1; "-ate" has 3 oxygens, "-ite" has one fewer.',
        masteryLevel: 0
      },
      {
        id: 'fc-poly-4',
        front: 'Compare the formulas and charges of Sulfate and Sulfite.',
        back: 'Sulfate is SO₄²⁻ and Sulfite is SO₃²⁻. Both carry a -2 charge, with sulfite containing one fewer oxygen atom than sulfate.',
        retrievalPrompt: 'Compare the formulas and charges of Sulfate and Sulfite.',
        mechanisticExplanation: 'Sulfate is SO₄²⁻ and Sulfite is SO₃²⁻. Both carry a -2 charge, with sulfite containing one fewer oxygen atom than sulfate.',
        keyTerm: 'Sulfate / Sulfite',
        difficulty: 'easy',
        hint: 'Sulfur with 4 or 3 oxygens, and a -2 charge.',
        masteryLevel: 0
      },
      {
        id: 'fc-poly-5',
        front: 'What are the formulas and charges of Carbonate and Bicarbonate (Hydrogen Carbonate)?',
        back: 'Carbonate is CO₃²⁻ (-2) and Bicarbonate (hydrogen carbonate) is HCO₃⁻ (-1). Adding one H⁺ to carbonate reduces the negative charge from -2 to -1.',
        retrievalPrompt: 'What are the formulas and charges of Carbonate and Bicarbonate (Hydrogen Carbonate)?',
        mechanisticExplanation: 'Carbonate is CO₃²⁻ (-2) and Bicarbonate (hydrogen carbonate) is HCO₃⁻ (-1). Adding one H⁺ to carbonate reduces the negative charge from -2 to -1.',
        keyTerm: 'Carbonate / Bicarbonate',
        difficulty: 'medium',
        hint: 'Carbonate has 3 oxygens and a -2 charge; adding H⁺ changes the charge by +1.',
        masteryLevel: 0
      },
      {
        id: 'fc-poly-6',
        front: 'What is the chemical formula and charge of Phosphate, and what happens when one or two H⁺ ions attach to it?',
        back: 'Phosphate is PO₄³⁻ (-3 charge). Adding one H⁺ forms hydrogen phosphate (HPO₄²⁻), and adding two forms dihydrogen phosphate (H₂PO₄⁻).',
        retrievalPrompt: 'What is the chemical formula and charge of Phosphate, and what happens when one or two H⁺ ions attach to it?',
        mechanisticExplanation: 'Phosphate is PO₄³⁻ (-3 charge). Adding one H⁺ forms hydrogen phosphate (HPO₄²⁻), and adding two forms dihydrogen phosphate (H₂PO₄⁻).',
        keyTerm: 'Phosphate',
        difficulty: 'medium',
        hint: 'Phosphorus with 4 oxygens and the largest common negative charge (-3).',
        masteryLevel: 0
      },
      {
        id: 'fc-poly-7',
        front: 'What are the two standard ways to write the formula and charge of the Acetate ion?',
        back: 'C₂H₃O₂⁻ or CH₃COO⁻ (-1 charge). Acetate is the conjugate base of acetic acid (HC₂H₃O₂), the weak acid in vinegar.',
        retrievalPrompt: 'What are the two standard ways to write the formula and charge of the Acetate ion?',
        mechanisticExplanation: 'C₂H₃O₂⁻ or CH₃COO⁻ (-1 charge). Acetate is the conjugate base of acetic acid (HC₂H₃O₂), the weak acid in vinegar.',
        keyTerm: 'Acetate',
        difficulty: 'medium',
        hint: '2 carbons, 3 hydrogens, 2 oxygens, and a -1 charge.',
        masteryLevel: 0
      },
      {
        id: 'fc-poly-8',
        front: 'List the formulas and charges for the four chlorine oxyanions: Perchlorate, Chlorate, Chlorite, and Hypochlorite.',
        back: 'Perchlorate = ClO₄⁻, Chlorate = ClO₃⁻, Chlorite = ClO₂⁻, and Hypochlorite = ClO⁻. All four have a -1 charge and step down from 4 oxygens to 1.',
        retrievalPrompt: 'List the formulas and charges for the four chlorine oxyanions: Perchlorate, Chlorate, Chlorite, and Hypochlorite.',
        mechanisticExplanation: 'Perchlorate = ClO₄⁻, Chlorate = ClO₃⁻, Chlorite = ClO₂⁻, and Hypochlorite = ClO⁻. All four have a -1 charge and step down from 4 oxygens to 1.',
        keyTerm: 'Chlorate Series',
        difficulty: 'hard',
        hint: 'Start at chlorate (ClO₃⁻); "per-" adds 1 O, "-ite" removes 1 O, "hypo-...-ite" removes 2 O.',
        masteryLevel: 0
      },
      {
        id: 'fc-poly-9',
        front: 'What is the chemical formula and charge of the Permanganate ion?',
        back: 'MnO₄⁻ (-1 charge). Manganese is in the +7 oxidation state, making permanganate a strong, deep-purple oxidizing agent used in redox titrations.',
        retrievalPrompt: 'What is the chemical formula and charge of the Permanganate ion?',
        mechanisticExplanation: 'MnO₄⁻ (-1 charge). Manganese is in the +7 oxidation state, making permanganate a strong, deep-purple oxidizing agent used in redox titrations.',
        keyTerm: 'Permanganate',
        difficulty: 'medium',
        hint: 'Manganese (Mn) with 4 oxygens and a -1 charge.',
        masteryLevel: 0
      },
      {
        id: 'fc-poly-10',
        front: 'Compare the formulas and charges of Chromate and Dichromate.',
        back: 'Chromate is CrO₄²⁻ (yellow) and Dichromate is Cr₂O₇²⁻ (orange). Both carry a -2 charge with chromium in the +6 oxidation state.',
        retrievalPrompt: 'Compare the formulas and charges of Chromate and Dichromate.',
        mechanisticExplanation: 'Chromate is CrO₄²⁻ (yellow) and Dichromate is Cr₂O₇²⁻ (orange). Both carry a -2 charge with chromium in the +6 oxidation state.',
        keyTerm: 'Chromate / Dichromate',
        difficulty: 'hard',
        hint: 'Both are -2; dichromate doubles Cr to 2 and has 7 oxygens.',
        masteryLevel: 0
      },
      {
        id: 'fc-poly-11',
        front: 'What is the chemical formula and charge of the Cyanide ion?',
        back: 'CN⁻ (-1 charge). Cyanide consists of a carbon atom triple-bonded to a nitrogen atom and acts as a strong-field ligand.',
        retrievalPrompt: 'What is the chemical formula and charge of the Cyanide ion?',
        mechanisticExplanation: 'CN⁻ (-1 charge). Cyanide consists of a carbon atom triple-bonded to a nitrogen atom and acts as a strong-field ligand.',
        keyTerm: 'Cyanide',
        difficulty: 'easy',
        hint: 'One carbon and one nitrogen with a -1 charge.',
        masteryLevel: 0
      },
      {
        id: 'fc-poly-12',
        front: 'What is the chemical formula and charge of the Peroxide ion, and what is each oxygen\'s oxidation state?',
        back: 'O₂²⁻ (-2 total charge). Because two oxygen atoms share a -2 charge (as in H₂O₂), each oxygen has an oxidation state of -1 instead of the usual -2.',
        retrievalPrompt: 'What is the chemical formula and charge of the Peroxide ion, and what is each oxygen\'s oxidation state?',
        mechanisticExplanation: 'O₂²⁻ (-2 total charge). Because two oxygen atoms share a -2 charge (as in H₂O₂), each oxygen has an oxidation state of -1 instead of the usual -2.',
        keyTerm: 'Peroxide',
        difficulty: 'hard',
        hint: 'Think of hydrogen peroxide (H₂O₂) after removing both H⁺ ions.',
        masteryLevel: 0
      }
    ]
  },
  {
    id: 'fcset-ww2',
    title: 'World War II: Causes, Turning Points & Aftermath',
    subject: 'history',
    subjectLabel: 'AP U.S. / World History',
    topic: 'World War II',
    details: 'Appeasement, Invasion of Poland, Lend-Lease, Pearl Harbor, Midway, Stalingrad, D-Day, Holocaust, Japanese Internment, Manhattan Project',
    difficulty: 'AP / Honors',
    level: 'AP / Honors',
    cardCount: 10,
    createdAt: new Date().toISOString(),
    engineType: 'Built-In Curated Deck',
    cards: [
      {
        id: 'fc-ww2-1',
        front: 'What event directly triggered the start of World War II in Europe on September 1, 1939?',
        back: 'Nazi Germany invaded Poland using rapid Blitzkrieg ("lightning war") tactics just days after signing the Molotov-Ribbentrop non-aggression pact with the USSR. Britain and France declared war on Germany on September 3, 1939.',
        retrievalPrompt: 'What event directly triggered the start of World War II in Europe on September 1, 1939?',
        mechanisticExplanation: 'Nazi Germany invaded Poland using rapid Blitzkrieg ("lightning war") tactics just days after signing the Molotov-Ribbentrop non-aggression pact with the USSR. Britain and France declared war on Germany on September 3, 1939.',
        keyTerm: 'Invasion of Poland (1939)',
        difficulty: 'easy',
        hint: 'Think of the Eastern European nation invaded right after the Nazi-Soviet pact.',
        masteryLevel: 0
      },
      {
        id: 'fc-ww2-2',
        front: 'How did the Munich Conference (1938) exemplify the policy of appeasement, and why did it fail?',
        back: 'British Prime Minister Neville Chamberlain and France agreed to let Hitler annex Czechoslovakia\'s Sudetenland to preserve "peace for our time." Hitler broke the agreement by seizing the rest of Czechoslovakia in March 1939, proving concessions only emboldened Axis aggression.',
        retrievalPrompt: 'How did the Munich Conference (1938) exemplify the policy of appeasement, and why did it fail?',
        mechanisticExplanation: 'British Prime Minister Neville Chamberlain and France agreed to let Hitler annex Czechoslovakia\'s Sudetenland to preserve "peace for our time." Hitler broke the agreement by seizing the rest of Czechoslovakia in March 1939, proving concessions only emboldened Axis aggression.',
        keyTerm: 'Munich Conference & Appeasement',
        difficulty: 'medium',
        hint: 'Involves Neville Chamberlain and the Sudetenland region of Czechoslovakia.',
        masteryLevel: 0
      },
      {
        id: 'fc-ww2-3',
        front: 'How did the Lend-Lease Act (March 1941) shift U.S. foreign policy prior to Pearl Harbor?',
        back: 'It authorized President Franklin D. Roosevelt to lend or lease weapons, food, and war supplies to Allied nations (starting with Britain, later the USSR and China) vital to U.S. defense, effectively ending strict American neutrality and making the U.S. the "Arsenal of Democracy."',
        retrievalPrompt: 'How did the Lend-Lease Act (March 1941) shift U.S. foreign policy prior to Pearl Harbor?',
        mechanisticExplanation: 'It authorized President Franklin D. Roosevelt to lend or lease weapons, food, and war supplies to Allied nations (starting with Britain, later the USSR and China) vital to U.S. defense, effectively ending strict American neutrality and making the U.S. the "Arsenal of Democracy."',
        keyTerm: 'Lend-Lease Act (1941)',
        difficulty: 'medium',
        hint: 'FDR famously called the U.S. the "Arsenal of Democracy" under this program.',
        masteryLevel: 0
      },
      {
        id: 'fc-ww2-4',
        front: 'Why did Imperial Japan attack Pearl Harbor on December 7, 1941, and what was the immediate U.S. response?',
        back: 'Facing U.S. oil and steel embargoes, Japan sought to cripple the U.S. Pacific Fleet in Hawaii so it could seize resource-rich Southeast Asia unopposed. The surprise attack united American public opinion, and Congress declared war on Japan on December 8, 1941.',
        retrievalPrompt: 'Why did Imperial Japan attack Pearl Harbor on December 7, 1941, and what was the immediate U.S. response?',
        mechanisticExplanation: 'Facing U.S. oil and steel embargoes, Japan sought to cripple the U.S. Pacific Fleet in Hawaii so it could seize resource-rich Southeast Asia unopposed. The surprise attack united American public opinion, and Congress declared war on Japan on December 8, 1941.',
        keyTerm: 'Pearl Harbor (Dec 7, 1941)',
        difficulty: 'easy',
        hint: 'FDR called it "a date which will live in infamy."',
        masteryLevel: 0
      },
      {
        id: 'fc-ww2-5',
        front: 'Why is the Battle of Midway (June 1942) considered the decisive turning point in the Pacific Theater?',
        back: 'U.S. naval intelligence broke Japanese codes and ambushed the attacking fleet, sinking four Japanese aircraft carriers (Akagi, Kaga, Soryu, Hiryu). Japan lost irreplaceable pilots and carriers, halting its Pacific expansion and putting the Allies on the offensive.',
        retrievalPrompt: 'Why is the Battle of Midway (June 1942) considered the decisive turning point in the Pacific Theater?',
        mechanisticExplanation: 'U.S. naval intelligence broke Japanese codes and ambushed the attacking fleet, sinking four Japanese aircraft carriers (Akagi, Kaga, Soryu, Hiryu). Japan lost irreplaceable pilots and carriers, halting its Pacific expansion and putting the Allies on the offensive.',
        keyTerm: 'Battle of Midway (1942)',
        difficulty: 'medium',
        hint: 'Four Japanese fleet carriers were sunk after U.S. codebreakers cracked JN-25.',
        masteryLevel: 0
      },
      {
        id: 'fc-ww2-6',
        front: 'How did the Battle of Stalingrad (1942–1943) turn the tide of World War II on the Eastern Front?',
        back: 'After months of brutal urban combat, the Soviet Red Army encircled and forced the surrender of Germany\'s Sixth Army in February 1943. It marked Germany\'s first catastrophic strategic defeat, permanently putting the Wehrmacht on the defensive toward Berlin.',
        retrievalPrompt: 'How did the Battle of Stalingrad (1942–1943) turn the tide of World War II on the Eastern Front?',
        mechanisticExplanation: 'After months of brutal urban combat, the Soviet Red Army encircled and forced the surrender of Germany\'s Sixth Army in February 1943. It marked Germany\'s first catastrophic strategic defeat, permanently putting the Wehrmacht on the defensive toward Berlin.',
        keyTerm: 'Battle of Stalingrad (1942–1943)',
        difficulty: 'medium',
        hint: 'The Red Army surrounded Germany\'s Sixth Army along the Volga River.',
        masteryLevel: 0
      },
      {
        id: 'fc-ww2-7',
        front: 'What was the strategic significance of D-Day (Operation Overlord) on June 6, 1944?',
        back: 'Commanded by General Dwight D. Eisenhower, Allied forces landed across five Normandy beaches in northern France (Utah, Omaha, Gold, Juno, Sword). Opening this major Western Front forced Germany into a two-front collapse and led to the liberation of Paris in August 1944.',
        retrievalPrompt: 'What was the strategic significance of D-Day (Operation Overlord) on June 6, 1944?',
        mechanisticExplanation: 'Commanded by General Dwight D. Eisenhower, Allied forces landed across five Normandy beaches in northern France (Utah, Omaha, Gold, Juno, Sword). Opening this major Western Front forced Germany into a two-front collapse and led to the liberation of Paris in August 1944.',
        keyTerm: 'D-Day / Operation Overlord (1944)',
        difficulty: 'easy',
        hint: 'Massive Allied amphibious invasion of Normandy, France.',
        masteryLevel: 0
      },
      {
        id: 'fc-ww2-8',
        front: 'What was the Holocaust ("Final Solution"), and how did Nazi Germany carry it out during WWII?',
        back: 'It was Nazi Germany\'s systematic, state-sponsored genocide led by Hitler and the SS that murdered approximately six million European Jews—along with millions of Romani people, disabled individuals, Soviet POWs, and political prisoners—using mobile killing squads, ghettos, and extermination camps like Auschwitz-Birkenau.',
        retrievalPrompt: 'What was the Holocaust ("Final Solution"), and how did Nazi Germany carry it out during WWII?',
        mechanisticExplanation: 'It was Nazi Germany\'s systematic, state-sponsored genocide led by Hitler and the SS that murdered approximately six million European Jews—along with millions of Romani people, disabled individuals, Soviet POWs, and political prisoners—using mobile killing squads, ghettos, and extermination camps like Auschwitz-Birkenau.',
        keyTerm: 'The Holocaust',
        difficulty: 'medium',
        hint: 'Coordinated at the 1942 Wannsee Conference and executed across extermination camps.',
        masteryLevel: 0
      },
      {
        id: 'fc-ww2-9',
        front: 'What did Executive Order 9066 (1942) authorize, and how did the Supreme Court rule in Korematsu v. United States (1944)?',
        back: 'Signed by FDR, Executive Order 9066 authorized the forced relocation and internment of roughly 120,000 Japanese Americans (nearly two-thirds U.S. citizens) into inland camps without trial. In Korematsu v. U.S. (1944), the Supreme Court upheld the order as a wartime "military necessity," a ruling later widely condemned.',
        retrievalPrompt: 'What did Executive Order 9066 (1942) authorize, and how did the Supreme Court rule in Korematsu v. United States (1944)?',
        mechanisticExplanation: 'Signed by FDR, Executive Order 9066 authorized the forced relocation and internment of roughly 120,000 Japanese Americans (nearly two-thirds U.S. citizens) into inland camps without trial. In Korematsu v. U.S. (1944), the Supreme Court upheld the order as a wartime "military necessity," a ruling later widely condemned.',
        keyTerm: 'Executive Order 9066 & Korematsu',
        difficulty: 'hard',
        hint: 'Concerned civil liberties of Japanese Americans on the U.S. West Coast during WWII.',
        masteryLevel: 0
      },
      {
        id: 'fc-ww2-10',
        front: 'How did the Manhattan Project and the August 1945 bombings of Hiroshima and Nagasaki bring WWII to an end?',
        back: 'Directed by J. Robert Oppenheimer, the top-secret Manhattan Project built the first atomic bombs. President Harry S. Truman authorized atomic bombings of Hiroshima (Aug 6) and Nagasaki (Aug 9, 1945)—just as the USSR declared war on Japan—prompting Emperor Hirohito to announce Japan\'s surrender on August 15, 1945.',
        retrievalPrompt: 'How did the Manhattan Project and the August 1945 bombings of Hiroshima and Nagasaki bring WWII to an end?',
        mechanisticExplanation: 'Directed by J. Robert Oppenheimer, the top-secret Manhattan Project built the first atomic bombs. President Harry S. Truman authorized atomic bombings of Hiroshima (Aug 6) and Nagasaki (Aug 9, 1945)—just as the USSR declared war on Japan—prompting Emperor Hirohito to announce Japan\'s surrender on August 15, 1945.',
        keyTerm: 'Manhattan Project & V-J Day (1945)',
        difficulty: 'medium',
        hint: 'Ordered by President Harry S. Truman in August 1945 to end the Pacific War.',
        masteryLevel: 0
      }
    ]
  }
];

const DEFAULT_PROFILE = {
  name: 'Milan Arun',
  grade: 'Junior • 6 AP/Honors',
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
    if (!localStorage.getItem(STORAGE_KEYS.FLASHCARD_SETS)) {
      this.saveFlashcardSets(DEFAULT_FLASHCARD_SETS);
    }
  }

  getProfile() {
    try {
      const p = JSON.parse(localStorage.getItem(STORAGE_KEYS.PROFILE));
      if (!p) return DEFAULT_PROFILE;
      if (!p.awardedActivityIds) p.awardedActivityIds = [];
      // Migrate old default placeholder name to Milan Arun
      if (p.name === 'Alex Rivera') {
        p.name = 'Milan Arun';
        if (!p.grade || p.grade === '11th Grade (Junior)') p.grade = 'Junior • 6 AP/Honors';
        this.saveProfile(p);
      }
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
      id: constraint.id || ('ec-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7))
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
    try {
      localStorage.setItem(STORAGE_KEYS.ASSIGNMENTS, JSON.stringify(assignments));
    } catch (e) {
      // If localStorage quota exceeded due to large pasted images, strip previewUrl from older assignments and retry
      console.warn('localStorage quota reached, compacting older image attachments:', e);
      const compacted = assignments.map((a, idx) => {
        if (idx > 0 && a.attachment && a.attachment.previewUrl) {
          return { ...a, attachment: { ...a.attachment, previewUrl: null } };
        }
        return a;
      });
      try {
        localStorage.setItem(STORAGE_KEYS.ASSIGNMENTS, JSON.stringify(compacted));
      } catch (e2) {
        const noImages = compacted.map(a => a.attachment ? { ...a, attachment: { ...a.attachment, previewUrl: null } } : a);
        localStorage.setItem(STORAGE_KEYS.ASSIGNMENTS, JSON.stringify(noImages));
      }
    }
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

  getDismissedDefaultSetIds() {
    try {
      const raw = JSON.parse(localStorage.getItem('scholarflow_dismissed_default_sets'));
      return Array.isArray(raw) ? raw : [];
    } catch (e) {
      return [];
    }
  }

  getFlashcardSets() {
    try {
      const sets = JSON.parse(localStorage.getItem(STORAGE_KEYS.FLASHCARD_SETS));
      if (Array.isArray(sets) && sets.length > 0) {
        // Auto-merge any newly added built-in default sets (e.g. Polyatomic Ions, WWII)
        // unless the user explicitly deleted them
        const dismissed = new Set(this.getDismissedDefaultSetIds());
        const existingIds = new Set(sets.map(s => s.id));
        const missingDefaults = DEFAULT_FLASHCARD_SETS.filter(d => !existingIds.has(d.id) && !dismissed.has(d.id));
        let changed = missingDefaults.length > 0;
        let merged = missingDefaults.length > 0 ? [...missingDefaults, ...sets] : sets;
        // Clean formula spoilers out of Polyatomic Ions front keyTerm badges if already cached
        merged = merged.map(s => {
          if (s.id === 'fcset-polyatomic-ions' && Array.isArray(s.cards)) {
            const cleanedCards = s.cards.map(c => {
              if (c.keyTerm && /\([^)]+\)$/.test(c.keyTerm)) {
                changed = true;
                return { ...c, keyTerm: c.keyTerm.replace(/\s*\([^)]+\)$/, '') };
              }
              return c;
            });
            return { ...s, cards: cleanedCards };
          }
          return s;
        });
        if (changed) {
          this.saveFlashcardSets(merged);
        }
        return merged;
      }
      return DEFAULT_FLASHCARD_SETS;
    } catch (e) {
      return DEFAULT_FLASHCARD_SETS;
    }
  }

  saveFlashcardSets(sets) {
    localStorage.setItem(STORAGE_KEYS.FLASHCARD_SETS, JSON.stringify(sets));
  }

  addFlashcardSet(set) {
    const sets = this.getFlashcardSets();
    // Strip large rawApiResponse from persisted localStorage copy while keeping clean deck schema
    const { rawApiResponse, ...persistable } = set;
    const normalizedSet = {
      ...persistable,
      date: persistable.createdAt || new Date().toISOString(),
      cards: (persistable.cards || []).map((c, idx) => ({
        id: c.id || `fc-${Date.now()}-${idx + 1}`,
        front: c.front || c.retrievalPrompt || '',
        back: c.back || c.mechanisticExplanation || '',
        retrievalPrompt: c.front || c.retrievalPrompt || '',
        mechanisticExplanation: c.back || c.mechanisticExplanation || '',
        keyTerm: c.keyTerm || '',
        difficulty: c.difficulty || 'medium',
        hint: c.hint || '',
        masteryLevel: c.masteryLevel || 0
      }))
    };
    sets.unshift(normalizedSet);
    this.saveFlashcardSets(sets);
    return sets;
  }

  getFlashcardSetById(id) {
    const sets = this.getFlashcardSets();
    return sets.find(s => s.id === id) || null;
  }

  updateSetCardMastery(setId, cardId, isMastered) {
    const sets = this.getFlashcardSets();
    const set = sets.find(s => s.id === setId);
    if (set && set.cards) {
      const card = set.cards.find(c => c.id === cardId);
      if (card) {
        card.masteryLevel = isMastered ? 1 : 0;
        this.saveFlashcardSets(sets);
        return card.masteryLevel;
      }
    }
    return 0;
  }

  deleteFlashcardSet(setId) {
    let sets = this.getFlashcardSets();
    sets = sets.filter(s => s.id !== setId);
    if (DEFAULT_FLASHCARD_SETS.some(d => d.id === setId)) {
      const dismissed = new Set(this.getDismissedDefaultSetIds());
      dismissed.add(setId);
      localStorage.setItem('scholarflow_dismissed_default_sets', JSON.stringify(Array.from(dismissed)));
    }
    this.saveFlashcardSets(sets);
    return sets;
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
