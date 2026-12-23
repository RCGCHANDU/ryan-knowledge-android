/* ==========================================================================
   Complete Material Science Explorer — Curriculum Data, Flashcards & Glossary
   100% offline-friendly global namespace (works via file:// without build tools)
   ========================================================================== */
(function (global) {
  'use strict';

  const UNITS = [
    {
      id: 'unit-1',
      number: 1,
      shortTitle: 'Atomic Lego',
      title: 'The Big Picture & Atomic Lego',
      subtitle: 'How invisible atomic bonds decide whether a material bends, bounces, glows, or shatters.',
      accent: 'unit-1',
      readingTime: '~20 min read',
      chapterPath: '../units/unit-01-big-picture-and-atomic-lego.md',
      linkedLabId: 'lab-bonding',
      linkedLabTitle: 'Lab 1: Atomic Bonding & Property Predictor',
      bigIdea: 'Everything you touch—your phone glass, bike frame, sneakers, and bones—is built from the same ~90 stable elements. What makes diamond scratch steel, or copper carry electricity, is how atoms bond and arrange.',
      lessons: [
        {
          id: 'u1-l1',
          title: 'The MSE Tetrahedron (The Master Map)',
          tag: 'Big Picture',
          summary: 'Processing shapes Structure; Structure controls Properties; Properties unlock Performance.',
          body: 'Materials scientists connect four linked corners: <strong>Processing</strong> (how you heat, cool, forge, or print something) creates its internal <strong>Structure</strong> (atoms, crystals, grains). That structure determines its <strong>Properties</strong> (strength, color, conductivity), which decide its real-world <strong>Performance</strong>. A paperclip and a chef’s knife are both mostly iron + carbon—different processing gives them totally different superpowers!'
        },
        {
          id: 'u1-l2',
          title: 'Valence Electrons: The "Hands" of an Atom',
          tag: 'Atoms',
          summary: 'Only the outermost electrons form chemical bonds—and atoms love having a full outer shell.',
          body: 'An atom’s dense nucleus sits at the center while electrons occupy shells around it. The inner shells stay tucked away, while the outermost <strong>valence electrons</strong> do all the social work: transferring, sharing, or pooling together so atoms reach a stable, lower-energy state.'
        },
        {
          id: 'u1-l3',
          title: 'The Four Great Bond Types',
          tag: 'Bonding',
          summary: 'Ionic transfers, Covalent shares, Metallic pools, and Secondary bonds act like gentle Velcro.',
          body: '<strong>Ionic bonds</strong> (like table salt, NaCl) transfer electrons to create + and − ions locked in a strong checkerboard. <strong>Covalent bonds</strong> (like diamond or silicon) share electrons along rigid, directional bridges. <strong>Metallic bonds</strong> (like copper or steel) let outer electrons roam in a free "electron sea." <strong>Secondary bonds</strong> (van der Waals & hydrogen bonds) weakly hold long polymer chains or water molecules together.'
        },
        {
          id: 'u1-l4',
          title: 'The Bond-to-Property Map',
          tag: 'Predictions',
          summary: 'A deeper potential energy well means a higher melting point and a stiffer material.',
          body: 'Picture two atoms sitting at the bottom of an energy valley (potential energy well). The deeper the valley (higher <strong>bond energy</strong>), the more heat energy it takes to shake them apart—so melting point rises. The steeper the sides of the valley, the harder it is to stretch the bond—so stiffness (Young’s modulus) rises. Non-directional metallic bonds let atom layers slide (ductile), while directional covalent or alternating ionic grids crack instead (brittle).'
        }
      ],
      analogies: [
        {
          concept: 'Metallic Electron Sea',
          text: 'Imagine shiny metal ions like marbles floating inside a shared pool of fast-moving glue-electrons. You can bend the metal without breaking the glue, and those free electrons easily carry electricity and heat.'
        },
        {
          concept: 'Secondary Bonds in Plastics',
          text: 'A plastic bag is like a bowl of cooked spaghetti: each noodle is held together by strong covalent bonds, while weak "Velcro" secondary bonds loosely hold neighboring noodles together.'
        }
      ],
      misconception: {
        myth: 'Heavier, denser materials are always stronger.',
        truth: 'Strength comes from atomic bond strength and microstructure, not weight! Carbon-fiber composites weigh about one-quarter as much as steel yet can match or beat many steels in tensile strength.'
      },
      quiz: [
        {
          question: 'Why can you bend a copper wire without snapping it, whereas a salt crystal shatters if you hit it with a hammer?',
          options: [
            'Copper has weaker bonds than table salt.',
            'Copper’s non-directional metallic electron sea still holds ions together when layers slide, while sliding salt aligns like charges (+ next to +) that violently repel.',
            'Table salt is actually a liquid at room temperature.'
          ],
          correctIndex: 1,
          explanation: 'Exactly! In a metal, the delocalized electron sea cushions sliding rows of ions. In an ionic crystal like NaCl, shifting one row by half a step brings positive ions next to positive ions, causing electrostatic repulsion and brittle cleavage.'
        },
        {
          question: 'On an interatomic potential energy curve, what does a DEEPER energy well predict?',
          options: [
            'A higher melting temperature and stronger bond energy.',
            'A softer, stretchier rubber-like material.',
            'Higher electrical conductivity in every case.'
          ],
          correctIndex: 0,
          explanation: 'Spot on! A deeper well means atoms are held together more tightly, so you must supply much more thermal energy (higher temperature) to pull them apart and melt the solid.'
        }
      ]
    },
    {
      id: 'unit-2',
      number: 2,
      shortTitle: 'Crystals & Glass',
      title: 'How Atoms Pack — Crystals, Glass & Imperfections',
      subtitle: 'From perfectly stacked atomic pyramids to frozen glass crowds—and why tiny flaws make metals usable.',
      accent: 'unit-2',
      readingTime: '~25 min read',
      chapterPath: '../units/unit-02-crystals-glass-and-imperfections.md',
      linkedLabId: 'lab-crystal',
      linkedLabTitle: 'Lab 2: Crystal Lattice & Dislocation Explorer',
      bigIdea: 'Most metals and minerals aren’t random piles of atoms—they are repeating 3D patterns called crystals. Surprisingly, tiny imperfections inside those crystals (especially dislocations) are what allow metals to bend instead of snapping.',
      lessons: [
        {
          id: 'u2-l1',
          title: 'Crystalline vs. Amorphous (Order vs. Frozen Crowd)',
          tag: 'Structure',
          summary: 'Crystals repeat over millions of atoms; amorphous solids like glass freeze in a tangled arrangement.',
          body: 'A <strong>crystalline</strong> solid stacks atoms in a repeating 3D grid with long-range order—like neatly stacked cannonballs. An <strong>amorphous</strong> solid (like window glass or many clear plastics) has short-range order between immediate neighbors, but no repeating long-range grid. Most engineering metals are <strong>polycrystalline</strong>: made of millions of microscopic crystal "grains" packed together.'
        },
        {
          id: 'u2-l2',
          title: 'The 5 Classic Lattices & Allotropes',
          tag: 'Lattices',
          summary: 'Packing efficiency ranges from open Diamond Cubic (34%) to dense FCC & HCP (74%).',
          body: 'Atoms pack into repeatable building blocks called <strong>unit cells</strong>: <strong>SC</strong> (52% packed, 6 neighbors), <strong>BCC</strong> (68%, 8 neighbors—room-temp iron), <strong>FCC</strong> (74%, 12 neighbors—copper, aluminum, gold), <strong>HCP</strong> (74%, 12 neighbors—titanium, magnesium), and <strong>Diamond Cubic</strong> (34%, 4 tetrahedral neighbors—diamond & silicon). The same element can even switch patterns—called <strong>allotropes</strong>—like carbon forming soft graphite or ultra-hard diamond, and iron switching from BCC to FCC when heated!'
        },
        {
          id: 'u2-l3',
          title: 'Defects: Why "Flaws" Are Engineering Superpowers',
          tag: 'Defects',
          summary: 'Point defects add color and strength; line defects (dislocations) let metals bend smoothly.',
          body: 'Real crystals are never 100% perfect, and that’s fantastic! <strong>0D Point defects</strong> (missing atoms = vacancies, squeezed-in extras = interstitials like carbon in steel, or swapped atoms = substitutionals like zinc in brass) tune strength and even give rubies their red color. <strong>1D Line defects</strong> called <strong>dislocations</strong> are extra half-planes of atoms that glide under stress. <strong>2D Grain boundaries</strong> act like fences that block dislocations and strengthen metals.'
        },
        {
          id: 'u2-l4',
          title: 'How Scientists "See" Atoms (XRD & Microscopes)',
          tag: 'Tools',
          summary: 'X-ray diffraction measures atomic spacing; electron microscopes reveal grains and single atoms.',
          body: 'Visible light waves (~500 nm) are way too big to resolve individual atoms (~0.2 nm). Instead, scientists bounce X-rays off crystal planes using <strong>X-Ray Diffraction (XRD)</strong> and Bragg’s Law (nλ = 2d sin θ) to fingerprint the exact crystal structure. To image microstructures directly, they use <strong>Optical Microscopes</strong> (grains), <strong>SEM</strong> (3D surfaces), and <strong>TEM</strong> (atomic columns!).'
        }
      ],
      analogies: [
        {
          concept: 'Dislocation Glide = The Rug Wrinkle',
          text: 'Trying to drag a huge heavy rug across a floor all at once takes enormous force. Instead, make a small wrinkle at one edge and push the wrinkle across! A dislocation moves atoms one bond row at a time, making metals 100–1,000× easier to shape.'
        },
        {
          concept: 'Allotropes = Same Lego Bricks, Different Builds',
          text: 'Graphite (slippery pencil lead) and diamond (hardest natural mineral) are both 100% pure carbon. The only difference is 2D stacked sheets versus a rigid 3D tetrahedral network.'
        }
      ],
      misconception: {
        myth: 'Glass is a super-slow liquid—that’s why old cathedral windows are thicker at the bottom!',
        truth: 'False! Below its glass transition temperature, glass is a true rigid amorphous solid; it would take longer than the age of the universe to noticeably flow at room temperature. Medieval glassmakers made uneven panes and sensibly installed the thicker, heavier edge at the bottom.'
      },
      quiz: [
        {
          question: 'Which two crystal structures achieve the maximum possible packing efficiency for identical spheres (74% Atomic Packing Factor, 12 nearest neighbors)?',
          options: [
            'Simple Cubic (SC) and Diamond Cubic',
            'Face-Centered Cubic (FCC) and Hexagonal Close-Packed (HCP)',
            'Body-Centered Cubic (BCC) and Amorphous Glass'
          ],
          correctIndex: 1,
          explanation: 'Correct! Both FCC (ABCABC stacking) and HCP (ABAB stacking) pack identical spheres at the theoretical 74% maximum (0.74 APF) with a coordination number of 12.'
        },
        {
          question: 'Why does a real copper rod bend at a force hundreds of times lower than a theoretically "perfect" crystal?',
          options: [
            'Because dislocations glide through the crystal breaking one row of bonds at a time, like pushing a wrinkle across a rug.',
            'Because copper is amorphous and has no crystal structure.',
            'Because copper has only 4 nearest neighbors.'
          ],
          correctIndex: 0,
          explanation: 'Nailed it! Without dislocations, you would have to break an entire plane of billions of bonds simultaneously. Dislocations let slip happen one atomic row at a time.'
        }
      ]
    },
    {
      id: 'unit-3',
      number: 3,
      shortTitle: 'Diffusion & Phases',
      title: 'Atoms on the Move & Phase Diagrams',
      subtitle: 'How heat sends atoms hopping, how alloys freeze, and the secret recipes of blacksmithing.',
      accent: 'unit-3',
      readingTime: '~25 min read',
      chapterPath: '../units/unit-03-atoms-on-the-move-and-phase-diagrams.md',
      linkedLabId: 'lab-heat',
      linkedLabTitle: 'Lab 4: Blacksmith’s Heat-Treatment & Fe-C Sandbox',
      bigIdea: 'Even inside a solid metal, atoms constantly jiggle—and when heated, they hop into empty spots! By controlling temperature, composition, and cooling speed, engineers transform ordinary iron into soft car sheet metal or razor-sharp blades.',
      lessons: [
        {
          id: 'u3-l1',
          title: 'Diffusion: Atoms on the Move',
          tag: 'Kinetics',
          summary: 'Atoms drift from crowded regions to sparser regions, speeding up dramatically with heat.',
          body: 'In a solid, atoms move mainly by <strong>vacancy diffusion</strong> (jumping into an empty lattice site) or <strong>interstitial diffusion</strong> (tiny atoms like carbon zipping through gaps between big iron atoms). <strong>Fick’s First Law</strong> says atoms flow down a concentration gradient, and diffusion rate grows exponentially with temperature—letting factories harden steel gear surfaces (carburizing) or dope silicon microchips.'
        },
        {
          id: 'u3-l2',
          title: 'Phase Diagrams: Maps of Matter',
          tag: 'Maps',
          summary: 'A phase diagram tells you which phases are stable at any temperature and alloy mix.',
          body: 'Just like water has solid, liquid, and gas regions on a pressure-temperature map, alloys have composition-temperature maps. In <strong>isomorphous</strong> systems (like copper-nickel), the two metals dissolve completely. In <strong>eutectic</strong> systems (like tin-lead or tin-silver electronics solder), mixing them creates a magic low-melting <strong>eutectic point</strong> that freezes cleanly at one sharp temperature.'
        },
        {
          id: 'u3-l3',
          title: 'The Legendary Iron-Carbon (Fe-C) Diagram',
          tag: 'Steel',
          summary: 'Key numbers: 0.77 wt% C at 727°C (eutectoid), 2.14 wt% C (steel limit), 4.3 wt% C (eutectic).',
          body: 'Pure iron is BCC <strong>α-ferrite</strong> at room temperature (holds almost no carbon: max 0.022 wt%) and flips to FCC <strong>γ-austenite</strong> above 912°C (which holds up to <strong>2.14 wt% C</strong> at 1147°C—the boundary between steels and cast irons). At the <strong>eutectoid point (0.77 wt% C, 727°C)</strong>, solid austenite transforms into <strong>Pearlite</strong>—zebra-striped layers of soft ferrite and hard iron carbide (<strong>cementite, Fe₃C</strong>, at 6.7 wt% C). Cast irons center near the <strong>eutectic at 4.3 wt% C, 1147°C</strong>.'
        },
        {
          id: 'u3-l4',
          title: 'Cooling Rate & Heat Treatment',
          tag: 'Blacksmithing',
          summary: 'Slow cooling makes soft Pearlite; rapid quenching traps carbon into ultra-hard Martensite.',
          body: 'Phase diagrams assume super-slow cooling! Speed it up and new microstructures emerge. <strong>Annealing</strong> (slow furnace cool) gives carbon time to diffuse into soft, ductile coarse pearlite. <strong>Quenching</strong> (plunging glowing steel into water or oil) denies carbon time to escape—trapping it in a strained, needle-like <strong>BCT Martensite</strong> structure that is super hard but brittle. Gentle reheating (<strong>Tempering</strong>) lets tiny carbides form, creating <strong>Tempered Martensite</strong>: both hard AND tough!'
        }
      ],
      analogies: [
        {
          concept: 'Quenching into Martensite = Instant Freeze-Tag',
          text: 'Imagine students (carbon atoms) spread evenly inside a spacious gym (FCC austenite). If you ring the bell slowly (annealing), everyone walks out neatly into classrooms (ferrite + cementite). If you slam the doors shut in 1 second (quenching), students get jammed in the hallways, warping the building into ultra-hard, strained Martensite!'
        },
        {
          concept: 'Eutectic Solder = Salting an Icy Sidewalk',
          text: 'Mixing salt into ice lowers its melting point. Similarly, mixing tin and silver/lead in a eutectic alloy creates a solder that melts at a lower temperature than either pure metal—protecting delicate electronics!'
        }
      ],
      misconception: {
        myth: 'Steel is harder than iron simply because carbon atoms are hard like tiny diamonds.',
        truth: 'Carbon doesn’t turn into diamonds inside steel! Instead, tiny carbon atoms wedge into spaces between iron atoms, forming hard Fe₃C carbide plates or distorting iron into BCT martensite—creating intense lattice strain that stops dislocations from gliding.'
      },
      quiz: [
        {
          question: 'At what composition and temperature does solid austenite transform completely into layered Pearlite on slow cooling?',
          options: [
            '0.77 wt% Carbon at 727°C (the eutectoid point)',
            '2.14 wt% Carbon at 1147°C',
            '6.7 wt% Carbon at 1538°C'
          ],
          correctIndex: 0,
          explanation: 'Exactly right! 0.77 wt% C (often cited as 0.76–0.77 wt% C) at 727°C is the famous eutectoid point of the Fe-C diagram, where γ-austenite transforms into alternating α-ferrite and Fe₃C cementite (Pearlite).'
        },
        {
          question: 'Why does a bladesmith almost always TEMPER a freshly quenched steel knife?',
          options: [
            'To melt the knife back into liquid iron.',
            'To relieve brittleness in as-quenched Martensite and gain toughness while keeping high hardness.',
            'To remove all the carbon from the steel.'
          ],
          correctIndex: 1,
          explanation: 'Spot on! Freshly quenched martensite is super hard but glass-brittle—dropping it could snap the blade. Tempering gently warms it (e.g., 200–450°C) to trade a tiny bit of hardness for massive toughness.'
        }
      ]
    },
    {
      id: 'unit-4',
      number: 4,
      shortTitle: 'Push, Pull & Break',
      title: 'Push, Pull, Bend & Break — Mechanical Properties',
      subtitle: 'Reading the stress-strain story, decoding stiffness vs. toughness, and making metals stronger.',
      accent: 'unit-4',
      readingTime: '~25 min read',
      chapterPath: '../units/unit-04-push-pull-bend-and-break.md',
      linkedLabId: 'lab-tensile',
      linkedLabTitle: 'Lab 3: Stress-Strain & Fracture Tensile Tester',
      bigIdea: 'In everyday speech we toss around "strong," "hard," "stiff," and "tough" like synonyms. In Materials Science, each one measures a completely different physical superpower—and you can read them all off a single Stress-Strain graph.',
      lessons: [
        {
          id: 'u4-l1',
          title: 'The Stress-Strain Curve (A Material’s Autobiography)',
          tag: 'Testing',
          summary: 'Normalize force by area (Stress) and stretch by original length (Strain) to compare any two materials fairly.',
          body: 'A thick rope holds more weight than a thin wire, so engineers divide force by cross-sectional area to get <strong>Stress (σ = F/A₀)</strong> in Pascals/MPa, and divide stretch by original length to get <strong>Strain (ε = ΔL/L₀)</strong>. First comes the springy <strong>Elastic Region</strong> (releases cleanly back to zero), whose slope is <strong>Young’s Modulus E</strong>. Past the <strong>Yield Strength (σ_y)</strong>, permanent <strong>Plastic Deformation</strong> begins, climbing to the <strong>Ultimate Tensile Strength (UTS)</strong> before necking and fracture.'
        },
        {
          id: 'u4-l2',
          title: 'Five Words Engineers Never Mix Up',
          tag: 'Vocabulary',
          summary: 'Stiffness (slope E), Strength (peak/yield stress), Hardness (scratch/dent), Ductility (% stretch), Toughness (area under curve).',
          body: '<strong>Stiffness</strong> = resists elastic bending (high E: steel, diamond). <strong>Strength</strong> = stress needed to bend permanently (yield) or snap (UTS). <strong>Hardness</strong> = resists local denting or scratching. <strong>Ductility</strong> = how far it stretches before breaking. <strong>Toughness</strong> = total energy absorbed before fracture—literally the <em>area under the stress-strain curve</em>! Glass is stiff and hard, yet has low toughness; spider silk and mild steel are super tough.'
        },
        {
          id: 'u4-l3',
          title: 'The 4 Ways to Strengthen a Metal',
          tag: 'Design',
          summary: 'To stop a metal from bending permanently, put microscopic roadblocks in the path of dislocations!',
          body: 'Since metals deform when dislocations glide, making a metal stronger means blocking those dislocations: <strong>1. Grain-Size Reduction (Hall-Petch)</strong>: smaller grains mean more grain-boundary fences. <strong>2. Solid-Solution Alloying</strong>: bigger or smaller guest atoms distort the grid (bronze, brass). <strong>3. Strain Hardening (Cold Work)</strong>: bending packs in so many tangled dislocations they jam each other! <strong>4. Precipitation Hardening</strong>: baking tiny hard nano-particles inside the alloy (like 6061 aluminum in bikes and planes).'
        },
        {
          id: 'u4-l4',
          title: 'How Things Fail: Fracture, Fatigue & Creep',
          tag: 'Failure',
          summary: 'Sharp corners concentrate stress; repeated tiny loads cause fatigue; heat + load causes slow creep.',
          body: '<strong>Brittle fracture</strong> races across cracks with almost no warning; <strong>ductile fracture</strong> stretches and warns you first. Sharp crack tips multiply local stress—which is why airplane windows have rounded corners! <strong>Fatigue</strong> breaks parts after thousands or millions of tiny stress cycles below yield strength (like bending a paperclip back and forth). <strong>Creep</strong> is slow, permanent stretching over time at high temperatures (above ~40% of melting temperature in Kelvin), a major challenge inside jet engines.'
        }
      ],
      analogies: [
        {
          concept: 'Strengthening Mechanisms = Traffic Calming',
          text: 'If dislocations are cars speeding down a highway, then grain boundaries are tollbooths, alloy atoms are potholes, strain hardening is rush-hour gridlock, and precipitates are concrete speed bumps!'
        },
        {
          concept: 'Stiffness vs. Toughness = Chalk vs. Licorice vs. Steel',
          text: 'Chalk is stiff (hard to bend) but snaps with zero energy (low toughness). Soft rubber stretches far with low force. Structural steel is both high-force AND stretchy—a huge area under the curve (high toughness).'
        }
      ],
      misconception: {
        myth: 'Diamond is the toughest material on Earth because it’s the hardest.',
        truth: 'Diamond is the hardest natural material (resists scratching) and ultra-stiff, NOT the toughest! Strike a diamond sharply along a cleavage plane with a steel hammer and it can chip or shatter—structural steel and spider silk absorb far more fracture energy.'
      },
      quiz: [
        {
          question: 'On a Stress-Strain graph, what physical property equals the TOTAL AREA under the curve up to fracture?',
          options: [
            'Young’s Modulus (Stiffness)',
            'Toughness (energy absorbed per unit volume before breaking)',
            'Surface Hardness'
          ],
          correctIndex: 1,
          explanation: 'Yes! Stress (N/m²) × Strain (m/m) has units of J/m³ (energy per volume). A tough material combines decent strength WITH enough ductility to create a big shaded area under the curve.'
        },
        {
          question: 'Why does bending a paperclip back and forth 15 times make it feel stronger and harder to bend at first, then snap even though you never pulled it hard enough to break in one tug?',
          options: [
            'Strain hardening tangles dislocations (raising yield strength while elastic stiffness E stays the same), and cyclic loading grows a microscopic fatigue crack until it snaps.',
            'The metal melts from room air.',
            'The steel turns into glass.'
          ],
          correctIndex: 0,
          explanation: 'Double win! You just observed two huge MSE concepts in your fingers: cold-work strain hardening (higher yield strength!) AND low-cycle fatigue failure.'
        }
      ]
    },
    {
      id: 'unit-5',
      number: 5,
      shortTitle: '5 Great Families',
      title: 'The Five Great Families of Materials',
      subtitle: 'Metals, Ceramics & Glasses, Polymers, Composites, and Nature’s own smart designs.',
      accent: 'unit-5',
      readingTime: '~25 min read',
      chapterPath: '../units/unit-05-five-great-families.md',
      linkedLabId: 'lab-ashby',
      linkedLabTitle: 'Lab 6: Ashby Engineering Selector & Missions',
      bigIdea: 'No single material can do everything. Every engineering marvel—a smartphone, a bicycle, a spacecraft—succeeds by teaming up the five great material families where each shines brightest.',
      lessons: [
        {
          id: 'u5-l1',
          title: 'Metals & Alloys (Strong, Bendable Conductors)',
          tag: 'Metals',
          summary: 'Ferrous steels rule buildings and cars; non-ferrous Al, Ti, Cu, and Ni superalloys conquer weight, wires, and heat.',
          body: 'Metallic bonds give metals high stiffness, toughness, electrical/thermal conductivity, and easy shaping. <strong>Ferrous alloys</strong> (iron-based steels & cast irons) provide unmatched strength per dollar. <strong>Non-ferrous alloys</strong> bring special powers: <strong>Aluminum</strong> is 3× lighter than steel, <strong>Titanium</strong> resists corrosion and matches bone well, <strong>Copper</strong> carries electricity, and <strong>Nickel superalloys</strong> stay strong glowing orange inside jet turbines.'
        },
        {
          id: 'u5-l2',
          title: 'Ceramics & Glasses (Heat Armor & Ion-Exchanged Screens)',
          tag: 'Ceramics',
          summary: 'Ionic/covalent bonds bring extreme hardness and heat resistance—and Gorilla Glass fights cracks with chemistry!',
          body: 'Ceramics (alumina, silicon carbide, porcelain, bricks) resist extreme heat, wear, and chemicals, though their rigid bonds make them brittle in tension. How does your phone’s <strong>Gorilla Glass</strong> survive drops? Through <strong>chemical ion-exchange strengthening</strong>: hot aluminosilicate glass is dipped into molten potassium salt, swapping smaller surface <strong>Na⁺ ions</strong> for bulkier <strong>K⁺ ions</strong>. Stuffing larger ions into tight spaces squeezes the surface into high <strong>compressive stress</strong>, pinching shut cracks before they can grow!'
        },
        {
          id: 'u5-l3',
          title: 'Polymers & Elastomers (Giant Molecular Chains)',
          tag: 'Polymers',
          summary: 'Thermoplastics remelt, thermosets lock permanently, and rubber bounces back thanks to entropy!',
          body: 'Polymers are giant chains of repeating monomers ("poly-mer" = many parts). <strong>Thermoplastics</strong> (PE, PET, Nylon) have separate chains that soften when heated and can be recycled. <strong>Thermosets</strong> (epoxy, vulcanized tires) have covalent crosslinks locking chains into a 3D net that won’t remelt. <strong>Elastomers (rubber)</strong> are magical: stretching uncoils tangled chains, lowering their disorder (<strong>entropy</strong>) and releasing a little heat! Letting go allows thermal jiggling to snap them back into high-entropy coils.'
        },
        {
          id: 'u5-l4',
          title: 'Composites, Natural & Smart Materials',
          tag: 'Hybrid & Smart',
          summary: 'Combine two families for teamwork—just like mother-of-pearl, bone, carbon fiber, and shape-memory Nitinol.',
          body: '<strong>Composites</strong> pair stiff, strong reinforcements (carbon or glass fibers) inside a tough, protective matrix (epoxy) so the whole beats either part alone. Nature pioneered this millions of years ago: <strong>nacre (mother-of-pearl)</strong> stacks microscopic chalk bricks with stretchy protein mortar for ~3,000× greater toughness than plain chalk! <strong>Smart materials</strong> sense and respond: <strong>Nitinol</strong> (Ni-Ti) remembers its shape when warmed, and <strong>piezoelectrics</strong> turn squeezes into voltage.'
        }
      ],
      analogies: [
        {
          concept: 'Gorilla Glass Ion Exchange = Packing Big Books on a Full Shelf',
          text: 'If you yank out thin paperbacks (small Na⁺ ions) and jam thick encyclopedias (big K⁺ ions) into the exact same shelf slots, the whole front row gets squeezed tightly together—so nothing can easily pull a crack open!'
        },
        {
          concept: 'Entropic Rubber = Tangled Earbuds',
          text: 'There is only ONE way for a polymer chain to be pulled straight, and millions of ways for it to curl into a cozy tangle. Nature loves more options (higher entropy), so stretched rubber pulls back like a spring powered by thermal jiggling!'
        }
      ],
      misconception: {
        myth: 'Rubber stretches like a tiny metal spring—pulling atoms farther apart along covalent bonds.',
        truth: 'In metals, elasticity comes from stretching atomic bonds. In rubber, elasticity is primarily ENTROPIC! You are mostly uncoiling tangled molecular chains—try stretching a wide rubber band quickly and touching it to your lip: it actually feels WARMER because aligning the chains releases heat!'
      },
      quiz: [
        {
          question: 'How is chemically strengthened smartphone cover glass (like Gorilla Glass) made so resistant to cracks?',
          options: [
            'By swapping smaller surface Na⁺ ions for larger K⁺ ions in a molten salt bath, locking the surface under protective compressive stress.',
            'By mixing soft rubber molecules into liquid steel.',
            'By freezing water inside the glass.'
          ],
          correctIndex: 0,
          explanation: 'Spot on! That surface compressive layer acts like an invisible clamp—any drop or bend has to overcome that built-in compression before a surface flaw can even begin to pull open.'
        },
        {
          question: 'Why does a stretched rubber band pull back so eagerly when you let go?',
          options: [
            'Because stretched chains have lower entropy (fewer possible shapes), and thermal jiggling naturally drives them back toward disordered coiled tangles.',
            'Because rubber has metallic bonds.',
            'Because gravity pulls the ends together.'
          ],
          correctIndex: 0,
          explanation: 'Awesome! Rubber elasticity is a classic real-world triumph of thermodynamics—entropy literally powers the snap-back!'
        }
      ]
    },
    {
      id: 'unit-6',
      number: 6,
      shortTitle: 'Invisible Powers',
      title: 'Invisible Superpowers — Electronic, Thermal, Magnetic & Optical',
      subtitle: 'Band gaps, doped microchips, diamond heat highways, magnetic domains, and why gemstones glow with color.',
      accent: 'unit-6',
      readingTime: '~25 min read',
      chapterPath: '../units/unit-06-invisible-superpowers.md',
      linkedLabId: 'lab-bandgap',
      linkedLabTitle: 'Lab 5: Band Gap, Color & Semiconductor Studio',
      bigIdea: 'Not all material superpowers are about muscle! How electrons fill energy bands, how atoms vibrate as phonons, and how electron spins align create microchips, superconductors, fridge magnets, and stained-glass colors.',
      lessons: [
        {
          id: 'u6-l1',
          title: 'Band Theory, Doping & Microchips',
          tag: 'Electronics',
          summary: 'The Band Gap (Eg) separates conductors, semiconductors, and insulators—and doping unlocks transistors.',
          body: 'When billions of atoms pack into a solid, electron energy levels blur into a filled <strong>Valence Band</strong> and an upper <strong>Conduction Band</strong> separated by a forbidden <strong>Band Gap (Eg)</strong>. Metals have zero gap (overlapping bands). Insulators have huge gaps (>4 eV). <strong>Semiconductors</strong> like Silicon (Eg ≈ 1.1 eV) sit right in the sweet spot! Adding 1 Phosphorus atom per million Si atoms supplies extra negative electrons (<strong>n-type</strong>); adding Boron creates mobile positive empty spots called <strong>holes</strong> (<strong>p-type</strong>). Put p and n together and you get diodes, LEDs, solar panels, and billion-transistor CPUs!'
        },
        {
          id: 'u6-l2',
          title: 'Heat, Phonons & Opposite Temperature Effects',
          tag: 'Thermal',
          summary: 'Heating slows metal electrons (more phonon collisions) but wakes up semiconductor carriers—and diamond conducts heat without electricity!',
          body: 'Heat moves in solids via free electrons AND quantized lattice vibration waves called <strong>phonons</strong>. In <strong>metals</strong>, raising temperature makes atoms shake harder, scattering free electrons so electrical conductivity <em>decreases</em>. In <strong>intrinsic semiconductors</strong>, heat kicks exponentially more electrons across Eg so conductivity <em>increases</em>! Cool certain materials below a critical temperature Tc and they become <strong>superconductors</strong> (zero DC resistance + Meissner magnetic levitation). Meanwhile, <strong>Diamond</strong> has a wide ~5.5 eV gap (electrical insulator) yet conducts heat 5× better than copper because its ultra-stiff carbon bonds transmit phonons effortlessly!'
        },
        {
          id: 'u6-l3',
          title: 'Magnetism, Domains & Stainless Steel',
          tag: 'Magnetism',
          summary: 'Aligned electron spins form magnetic domains—and crystal structure decides whether stainless steel sticks to a magnet.',
          body: 'Every spinning electron acts like a microscopic compass needle. In most materials spins cancel out (diamagnetic/paramagnetic). In <strong>ferromagnets</strong> (Fe, Co, Ni), neighbor spins lock parallel inside patches called <strong>magnetic domains</strong>. <strong>Soft magnets</strong> (transformer steel) flip easily; <strong>hard magnets</strong> (NdFeB) stay locked permanently. Fun kitchen test: <strong>304 austenitic stainless steel (FCC)</strong> is normally non-magnetic (though heavy cold bending can induce slight magnetism), while <strong>ferritic/martensitic (BCC/BCT)</strong> stainless steels used in many knives ARE strongly magnetic!'
        },
        {
          id: 'u6-l4',
          title: 'Optics & Why Materials Have Color',
          tag: 'Optics',
          summary: 'A photon is absorbed only if its energy beats the band gap—explaining transparent quartz, yellow CdS, and shiny metals.',
          body: 'Visible light photons span <strong>~1.8 eV (red, 700 nm)</strong> to <strong>~3.1 eV (violet, 380 nm)</strong>. If a material has <strong>Eg < 1.8 eV</strong> (like silicon or metals), it absorbs ALL visible light → dark/opaque or silvery-shiny. If <strong>Eg is 1.8–3.1 eV</strong>, it absorbs high-energy blue/violet first while letting lower-energy red, orange, or yellow pass through or reflect → vivid warm colors! If <strong>Eg > 3.1 eV</strong> (like quartz or diamond), visible photons lack the punch to jump the gap → crystal-clear and transparent!'
        }
      ],
      analogies: [
        {
          concept: 'Electrons & Holes = A Crowded Parking Garage',
          text: 'In a totally full lower floor (Valence Band), no car can move. Lift one car to the empty upper floor (Conduction Band): now that car zooms freely (n-type electron), AND the empty spot downstairs shifts backward as cars scoot over—that moving empty spot is a positive "hole"!'
        },
        {
          concept: 'Phonons in Diamond = Dominos Linked by Steel Rods',
          text: 'Diamond’s carbon atoms are light and tied by super-stiff springs, so a thermal jiggle at one end races straight through the crystal as fast phonon waves—carrying heat brilliantly even with zero free electrons.'
        }
      ],
      misconception: {
        myth: 'If a material conducts heat really well, it must also conduct electricity—and all stainless steel is non-magnetic.',
        truth: 'Two busted myths in one! First, diamond conducts heat better than copper via lattice phonons while being an awesome electrical insulator (Eg ≈ 5.5 eV). Second, only austenitic (FCC) stainless steels like 304 are normally non-magnetic; ferritic/martensitic (BCC/BCT) stainless steels stick right to magnets!'
      },
      quiz: [
        {
          question: 'A pure transparent crystal has a band gap of Eg = 2.4 eV (absorbing blue and violet photons >2.4 eV, transmitting red/orange/yellow/green). What color will it look to your eye?',
          options: [
            'Bright Yellow (because blue/violet light is removed from white light)',
            'Completely Colorless & Transparent',
            'Pitch Black'
          ],
          correctIndex: 0,
          explanation: 'Exactly! Removing blue and violet from white light leaves the warmer complementary mix—bright yellow (just like cadmium sulfide, CdS, Eg = 2.42 eV)!'
        },
        {
          question: 'What happens to electrical conductivity when you heat up a pure copper wire vs. a pure (intrinsic) silicon crystal?',
          options: [
            'Both always increase when heated.',
            'Copper’s conductivity DECREASES (more phonon scattering), while pure silicon’s conductivity INCREASES (more electrons thermally jump across the 1.1 eV band gap).',
            'Both turn into superconductors.'
          ],
          correctIndex: 1,
          explanation: 'Brilliant! This opposite temperature signature is one of the cleanest experimental ways to tell a metal from a semiconductor.'
        }
      ]
    },
    {
      id: 'unit-7',
      number: 7,
      shortTitle: 'Real World & Future',
      title: 'Surviving the Real World & The Future of Materials',
      subtitle: 'Stopping rust, 3D printing metal, Ashby selection charts, circular recycling, and frontier wonders.',
      accent: 'unit-7',
      readingTime: '~25 min read',
      chapterPath: '../units/unit-07-real-world-processing-and-future.md',
      linkedLabId: 'lab-ashby',
      linkedLabTitle: 'Lab 6: Ashby Engineering Selector & Missions',
      bigIdea: 'Knowing the science is half the adventure—the other half is choosing the right material for a real machine, shaping it cleanly, protecting it from rust, and recycling it so Earth thrives.',
      lessons: [
        {
          id: 'u7-l1',
          title: 'Corrosion & Passivation (The Invisible Armor)',
          tag: 'Durability',
          summary: 'Rust is a tiny natural battery—and stainless steel beats it by growing a self-healing Cr₂O₃ skin!',
          body: 'Metals want to return to their lower-energy ore oxides—that’s <strong>corrosion</strong>, an electrochemical battery needing an anode (losing electrons), a cathode, and an electrolyte (like salty water). Engineers stop rust with paint barriers, <strong>sacrificial anodes</strong> (galvanized zinc corrodes instead of steel), or <strong>passivation</strong>: adding at least <strong>~10.5 wt% Chromium</strong> to steel makes it instantly react with air to form a nanometer-thin, invisible, self-healing <strong>Cr₂O₃</strong> oxide shield!'
        },
        {
          id: 'u7-l2',
          title: 'How We Shape Materials & 3D Printing',
          tag: 'Manufacturing',
          summary: 'Casting, forging, extrusion, injection molding, and layer-by-layer additive manufacturing.',
          body: 'Remember the MSE Tetrahedron: how you shape a part changes its microstructure! <strong>Casting</strong> pours molten metal into molds; <strong>forging & rolling</strong> smash grains into tough, aligned shapes; <strong>injection molding</strong> shoots hot thermoplastic into millions of LEGO bricks; and <strong>Additive Manufacturing (3D Printing)</strong> builds complex hollow aerospace lattices layer by layer with lasers or heated nozzles—creating shapes impossible to machine from a solid block.'
        },
        {
          id: 'u7-l3',
          title: 'Ashby Charts & Smart Material Selection',
          tag: 'Selection',
          summary: 'Engineers compare properties on log-log maps using performance ratios like E/ρ or E¹/²/ρ.',
          body: 'How do you pick the best material out of 100,000 choices? Professor Mike Ashby invented log-log <strong>Ashby Charts</strong> (for example, Stiffness E vs. Density ρ). Straight diagonal guide lines represent engineering trade-offs: maximizing <strong>E/ρ</strong> finds the lightest stiff tension cable, while maximizing <strong>E¹/²/ρ</strong> finds the lightest stiff bicycle tube—then engineers check temperature limits, corrosion, cost, and recyclability.'
        },
        {
          id: 'u7-l4',
          title: 'Sustainability & Frontier Materials',
          tag: 'The Future',
          summary: 'Recycling aluminum saves ~95% energy—while graphene, perovskites, and solid-state batteries shape tomorrow.',
          body: 'Making new materials from raw ore takes huge <strong>embodied energy</strong>. Recycling aluminum cans saves roughly <strong>95%</strong> of the energy needed to smelt fresh bauxite ore! Looking ahead, materials scientists are unlocking <strong>graphene</strong> (1-atom-thick carbon sheets), <strong>perovskite solar cells</strong>, safer high-density <strong>solid-state batteries</strong>, <strong>metamaterials</strong> that bend waves in bizarre ways, and biodegradable bioplastics.'
        }
      ],
      analogies: [
        {
          concept: 'Stainless Steel Passivation = Self-Sealing Raincoat',
          text: 'Ordinary iron rust flakes off like soggy cardboard, letting water keep attacking underneath. Chromium oxide (Cr₂O₃) clings tightly like a microscopic clear raincoat—scratch it, and oxygen in the air immediately zips the scratch closed!'
        },
        {
          concept: 'Ashby Chart = A Bird’s-Eye Map of Material Neighborhoods',
          text: 'Instead of memorizing 50,000 spreadsheets, an Ashby chart lets you spot entire neighborhoods—light foams, tough metals, stiff ceramics, lightweight composites—at one glance.'
        }
      ],
      misconception: {
        myth: 'Stainless steel doesn’t rust because it refuses to react with oxygen.',
        truth: 'The exact opposite! Chromium loves oxygen so much that as soon as stainless steel (≥ ~10.5 wt% Cr) touches air, it instantly forms a tight, invisible Cr₂O₃ ceramic layer only a few nanometers thick that seals the iron underneath from rust.'
      },
      quiz: [
        {
          question: 'What minimum alloying addition gives stainless steel its self-healing passive Cr₂O₃ corrosion shield?',
          options: [
            'At least ~10.5 wt% Chromium (Cr)',
            'At least 50 wt% Carbon',
            'A coat of cooking oil'
          ],
          correctIndex: 0,
          explanation: 'Spot on! Once steel contains roughly 10.5 wt% or more Chromium, it forms a continuous, adherent, self-healing chromium oxide (Cr₂O₃) barrier layer.'
        },
        {
          question: 'Roughly how much energy does recycling aluminum save compared to smelting fresh aluminum from raw ore?',
          options: [
            'About 5%',
            'About 30%',
            'About 95%'
          ],
          correctIndex: 2,
          explanation: 'Huge win for physics and the planet! Breaking strong Al-O bonds in bauxite ore takes massive electrical energy, whereas remelting clean aluminum scrap needs only ~5% of that energy—saving ~95%!'
        }
      ]
    }
  ];

  const FLASHCARDS = [
    // Unit 1
    { id: 'fc-1', unit: 1, term: 'MSE Tetrahedron', definition: 'The core loop of Materials Science: Processing ↔ Structure ↔ Properties ↔ Performance.', example: 'Same steel alloy becomes a soft car fender (annealed) or a hard knife (quenched & tempered).' },
    { id: 'fc-2', unit: 1, term: 'Ionic Bond', definition: 'Electrostatic attraction between oppositely charged ions formed by electron transfer.', example: 'Table salt (NaCl) and MgO ceramics—high melting point, brittle, insulating when solid.' },
    { id: 'fc-3', unit: 1, term: 'Covalent Bond', definition: 'Strong, directional bond formed when neighboring atoms share valence electron pairs.', example: 'Diamond (C-C tetrahedral network) and Silicon microchips.' },
    { id: 'fc-4', unit: 1, term: 'Metallic Bond', definition: 'Positive metal ion cores held together by a shared, mobile "sea" of delocalized electrons.', example: 'Copper wires, aluminum foil—conductive, shiny, and bendable without shattering.' },
    // Unit 2
    { id: 'fc-5', unit: 2, term: 'Atomic Packing Factor (APF)', definition: 'Fraction of a unit cell’s volume filled by hard-sphere atoms: SC 52%, BCC 68%, FCC 74%, HCP 74%, Diamond 34%.', example: 'FCC copper packs spheres as densely as nature allows (74%, 12 nearest neighbors).' },
    { id: 'fc-6', unit: 2, term: 'Amorphous Solid', definition: 'A rigid solid with local short-range order but NO repeating long-range crystal lattice.', example: 'Window glass (SiO₂)—a true solid, NOT a slow-flowing liquid!' },
    { id: 'fc-7', unit: 2, term: 'Dislocation', definition: 'A 1D line defect (like an extra half-plane of atoms) that glides one bond row at a time under stress.', example: 'Moving a rug by pushing a wrinkle across it—why metals bend instead of snapping.' },
    { id: 'fc-8', unit: 2, term: 'Allotropes (Polymorphs)', definition: 'Different crystal structures formed by the exact same element at different temperatures or pressures.', example: 'Carbon → Graphite vs. Diamond; Iron → BCC α-ferrite vs. FCC γ-austenite.' },
    // Unit 3
    { id: 'fc-9', unit: 3, term: 'Diffusion', definition: 'Thermal movement of atoms through a solid (via vacancies or interstitial gaps) from high to low concentration.', example: 'Baking carbon atoms into the outer surface of steel gears to make them wear-resistant.' },
    { id: 'fc-10', unit: 3, term: 'Eutectoid Point (Fe-C)', definition: '0.77 wt% C at 727°C, where solid FCC γ-austenite transforms into layered Pearlite (α-ferrite + Fe₃C).', example: 'The sweet-spot composition for train rails, springs, and classic carbon-steel knives.' },
    { id: 'fc-11', unit: 3, term: 'Pearlite', definition: 'A zebra-striped layered microstructure of soft α-ferrite and hard cementite (Fe₃C) formed on slow cooling.', example: 'Formed during furnace annealing or normalizing of steels.' },
    { id: 'fc-12', unit: 3, term: 'Martensite', definition: 'Super-hard, brittle BCT iron structure formed when fast quenching traps carbon atoms before they can diffuse out.', example: 'Quenched knife blade before tempering—must be tempered to gain toughness!' },
    // Unit 4
    { id: 'fc-13', unit: 4, term: 'Young’s Modulus (E)', definition: 'Stiffness—the slope of the linear elastic region on a Stress-Strain curve (E = σ / ε).', example: 'Steel (200 GPa) is ~3× stiffer than aluminum (69 GPa) and ~40,000× stiffer than soft rubber.' },
    { id: 'fc-14', unit: 4, term: 'Yield Strength (σy)', definition: 'The stress at which a material stops bouncing back elastically and begins permanent plastic deformation.', example: 'Bend a paperclip slightly → elastic; bend it past σy → stays permanently bent.' },
    { id: 'fc-15', unit: 4, term: 'Toughness', definition: 'Total energy per unit volume a material absorbs before fracturing—the AREA under the Stress-Strain curve.', example: 'Spider silk and mild steel are super tough; window glass has very low toughness.' },
    { id: 'fc-16', unit: 4, term: 'Fatigue', definition: 'Progressive cracking and sudden failure caused by repeated cyclic loads well below ultimate strength.', example: 'Snapping a paperclip by bending it back and forth, or designing rounded airplane windows.' },
    // Unit 5
    { id: 'fc-17', unit: 5, term: 'Ion-Exchange Glass (Gorilla Glass)', definition: 'Replacing smaller surface Na⁺ ions with larger K⁺ ions in molten salt to lock the glass surface in compression.', example: 'Protects smartphone screens from everyday drops and scratches.' },
    { id: 'fc-18', unit: 5, term: 'Entropic Elasticity', definition: 'Rubber’s snap-back force: stretching aligns tangled polymer chains (lowering entropy), and thermal motion recoils them.', example: 'A rubber band feels slightly warm when stretched fast because uncoiling releases heat!' },
    { id: 'fc-19', unit: 5, term: 'Thermoplastic vs. Thermoset', definition: 'Thermoplastics have separate chains that remelt (recyclable); thermosets are covalently crosslinked and won’t remelt.', example: 'PET soda bottles (thermoplastic) vs. two-part epoxy glue (thermoset).' },
    { id: 'fc-20', unit: 5, term: 'Composite Material', definition: 'Two or more distinct materials combined (reinforcement + matrix) to achieve properties neither has alone.', example: 'Carbon-fiber epoxy (CFRP) bikes, reinforced concrete, and natural nacre (mother-of-pearl).' },
    // Unit 6
    { id: 'fc-21', unit: 6, term: 'Band Gap (Eg)', definition: 'Forbidden energy zone between the Valence Band and Conduction Band that governs conductivity and optical color.', example: 'Metals 0 eV; Silicon 1.1 eV (semiconductor); Diamond 5.5 eV (transparent insulator).' },
    { id: 'fc-22', unit: 6, term: 'n-type & p-type Doping', definition: 'Adding tiny impurities to a semiconductor: donor atoms add mobile electrons (n-type); acceptors create mobile positive holes (p-type).', example: 'Phosphorus (n-type) and Boron (p-type) in Silicon make diodes, LEDs, and CPUs.' },
    { id: 'fc-23', unit: 6, term: 'Phonon', definition: 'A quantized wave of atomic lattice vibrations that carries heat through solids (and scatters electrons in hot metals).', example: 'Why diamond conducts heat 5× better than copper despite being an electrical insulator!' },
    { id: 'fc-24', unit: 6, term: 'Magnetic Domains', definition: 'Microscopic regions in ferromagnetic metals where atomic electron spins all point in the same direction.', example: 'Domains align under an external field—permanently in NdFeB magnets, easily reversed in transformer steel.' },
    // Unit 7
    { id: 'fc-25', unit: 7, term: 'Passivation', definition: 'Spontaneous formation of an ultra-thin, tight, self-healing surface oxide film that blocks further corrosion.', example: 'Stainless steel (≥10.5 wt% Cr) forms an invisible Cr₂O₃ shield; aluminum forms Al₂O₃.' },
    { id: 'fc-26', unit: 7, term: 'Ashby Chart', definition: 'A log-log property map (like Stiffness E vs. Density ρ) with slope lines used to pick optimal engineering materials.', example: 'Using the E¹/²/ρ slope line to spot CFRP carbon fiber for the lightest stiff racing bike.' },
    { id: 'fc-27', unit: 7, term: 'Creep', definition: 'Slow, permanent time-dependent stretching of a material under steady stress at high temperature (>0.4 Tm in K).', example: 'Why jet engine turbine blades are grown as single-crystal Nickel superalloys.' },
    { id: 'fc-28', unit: 7, term: 'Embodied Energy', definition: 'Total energy consumed to mine, refine, and manufacture 1 kg of a material.', example: 'Recycling aluminum uses ~95% less energy than smelting fresh metal from bauxite ore.' }
  ];

  const GLOSSARY = [
    { term: 'Allotrope (Polymorph)', unit: 2, def: 'One of two or more distinct crystal structures that the same element or compound can adopt (e.g., diamond vs. graphite; BCC α-iron vs. FCC γ-iron).' },
    { term: 'Amorphous Solid', unit: 2, def: 'A rigid solid lacking long-range periodic atomic order, such as silica window glass. Below its glass transition temperature Tg, it is a true solid—not a liquid.' },
    { term: 'Annealing', unit: 3, def: 'Heating a metal and cooling it slowly in a furnace to soften it, grow equiaxed grains, relieve internal stress, and form ductile coarse pearlite in steel.' },
    { term: 'Ashby Chart', unit: 7, def: 'Log-log plot comparing two material properties (such as Young’s modulus E vs. density ρ) across material families, overlaid with performance index slope lines.' },
    { term: 'Atomic Packing Factor (APF)', unit: 2, def: 'Fraction of a unit cell occupied by atoms modeled as touching hard spheres: SC 0.52, BCC 0.68, FCC 0.74, HCP 0.74, Diamond Cubic 0.34.' },
    { term: 'Austenite (γ-Fe)', unit: 3, def: 'High-temperature FCC phase of iron (912–1394°C in pure Fe) that dissolves up to 2.14 wt% carbon at 1147°C. Austenitic 304 stainless steel stays FCC at room temp and is normally non-magnetic.' },
    { term: 'Band Gap (Eg)', unit: 6, def: 'Energy separation between the top of the Valence Band and bottom of the Conduction Band. Controls whether a solid is a metal (0 eV), semiconductor (~0.5–3.5 eV), or insulator (>4 eV), as well as optical absorption.' },
    { term: 'BCC (Body-Centered Cubic)', unit: 2, def: 'Crystal lattice with atoms at 8 corners + 1 center (2 atoms/cell, APF 68%, CN 8). Examples: room-temp α-iron, chromium, tungsten.' },
    { term: 'Cementite (Fe₃C)', unit: 3, def: 'Hard, brittle iron carbide intermetallic compound containing 6.7 wt% carbon; forms alternating plates with ferrite inside Pearlite.' },
    { term: 'Composite', unit: 5, def: 'Engineered blend of two or more distinct materials (a continuous matrix + high-strength reinforcement like carbon fibers) achieving superior combined properties.' },
    { term: 'Coordination Number (CN)', unit: 2, def: 'Number of closest-touching neighboring atoms around any single atom in a crystal (SC 6, BCC 8, FCC 12, HCP 12, Diamond 4).' },
    { term: 'Corrosion', unit: 7, def: 'Electrochemical degradation of a metal reacting with its environment (such as iron rusting in oxygen and water).' },
    { term: 'Creep', unit: 4, def: 'Slow, continuous plastic deformation under constant load at elevated temperatures (typically above 0.4× melting temperature in Kelvin).' },
    { term: 'Diffusion', unit: 3, def: 'Net transport of atoms through matter driven by thermal energy and concentration gradients, accelerating exponentially with temperature.' },
    { term: 'Dislocation', unit: 2, def: 'A 1D linear crystal defect (edge or screw) whose gliding motion lets metals deform plastically at stresses 100–1,000× lower than a perfect crystal.' },
    { term: 'Doping (n-type / p-type)', unit: 6, def: 'Intentionally adding tiny controlled amounts of impurity atoms to a semiconductor to add free electrons (n-type, e.g., P in Si) or mobile holes (p-type, e.g., B in Si).' },
    { term: 'Ductility', unit: 4, def: 'Measure of how much permanent plastic strain (percent elongation) a material can undergo before fracturing.' },
    { term: 'Elastic Deformation', unit: 4, def: 'Temporary, reversible stretching or bending where atoms return to their original positions as soon as the load is removed.' },
    { term: 'Entropic Elasticity', unit: 5, def: 'Rubber’s restoring force arising mainly from thermodynamics: stretching aligns coiled polymer chains (reducing entropy), so thermal motion pulls them back into tangles.' },
    { term: 'Eutectic / Eutectoid Point', unit: 3, def: 'Eutectic: liquid transforms cleanly into two solids at minimum melting temp (4.3 wt% C, 1147°C in Fe-C). Eutectoid: one solid transforms into two solids (0.77 wt% C, 727°C in Fe-C → Pearlite).' },
    { term: 'Fatigue', unit: 4, def: 'Structural failure caused by microscopic cracks nucleating and growing under repeated cyclic stresses lower than static tensile strength.' },
    { term: 'FCC (Face-Centered Cubic)', unit: 2, def: 'Close-packed lattice with atoms at 8 corners + 6 face centers (4 atoms/cell, APF 74%, CN 12). Examples: Cu, Al, Au, Ni, γ-Fe.' },
    { term: 'Ferrite (α-Fe)', unit: 3, def: 'Soft, ductile, magnetic BCC phase of iron stable at room temperature; dissolves at most 0.022 wt% carbon.' },
    { term: 'Grain & Grain Boundary', unit: 2, def: 'An individual microscopic single crystal inside a polycrystalline solid, and the 2D mismatched interface between neighboring grains that blocks dislocations (Hall-Petch strengthening).' },
    { term: 'Hardness', unit: 4, def: 'Resistance of a material’s surface to localized plastic indentation, scratching, or abrasion.' },
    { term: 'HCP (Hexagonal Close-Packed)', unit: 2, def: 'Close-packed ABAB hexagonal crystal lattice (APF 74%, CN 12). Examples: Titanium, Magnesium, Zinc.' },
    { term: 'Ion-Exchange Strengthening', unit: 5, def: 'Chemical glass-toughening process (used in Gorilla Glass) where larger K⁺ ions replace smaller Na⁺ ions at the surface, putting the outer skin under protective compression.' },
    { term: 'Martensite', unit: 3, def: 'Metastable, super-hard, brittle body-centered tetragonal (BCT) steel phase created by rapid quenching so carbon cannot diffuse out of iron.' },
    { term: 'Passivation', unit: 7, def: 'Formation of a thin, dense, self-healing oxide skin (such as Cr₂O₃ on stainless steel with ≥10.5 wt% Cr) that shields the underlying metal from corrosion.' },
    { term: 'Pearlite', unit: 3, def: 'Lamellar (layered) steel microstructure of alternating soft α-ferrite and hard Fe₃C cementite plates produced by slow cooling through 727°C.' },
    { term: 'Phonon', unit: 6, def: 'A quantized packet of atomic lattice vibration energy that conducts heat through crystals (enabling diamond’s huge thermal conductivity) and scatters electrons in hot metals.' },
    { term: 'Plastic Deformation', unit: 4, def: 'Permanent change in shape that remains after a load is removed, caused in metals by dislocation slip.' },
    { term: 'Precipitation Hardening', unit: 4, def: 'Heat treatment that grows tiny, hard nano-precipitates throughout an alloy (such as 6061-T6 aluminum) to pin dislocations and dramatically raise yield strength.' },
    { term: 'Strain Hardening (Cold Work)', unit: 4, def: 'Strengthening a ductile metal by deforming it at room temperature, multiplying and tangling dislocations so further slip gets harder.' },
    { term: 'Stress & Strain', unit: 4, def: 'Engineering Stress σ = F / A₀ (force per original area, in MPa); Engineering Strain ε = ΔL / L₀ (fractional stretch, dimensionless or %).' },
    { term: 'Superconductor', unit: 6, def: 'Material cooled below its critical temperature Tc that conducts DC electricity with strictly zero resistance and expels magnetic fields (Meissner effect).' },
    { term: 'Tempering', unit: 3, def: 'Gently reheating quenched martensitic steel (typically 200–550°C) to precipitate fine carbides, drastically increasing toughness while keeping high hardness.' },
    { term: 'Toughness', unit: 4, def: 'Total mechanical energy per unit volume absorbed before fracture—equal to the full area under the Stress-Strain curve.' },
    { term: 'X-Ray Diffraction (XRD)', unit: 2, def: 'Analytical technique using Bragg’s Law (nλ = 2d sin θ) to measure atomic plane spacings and identify crystal structures.' },
    { term: 'Young’s Modulus (E)', unit: 4, def: 'Intrinsic elastic stiffness of a material (E = σ / ε in the linear elastic zone, usually in GPa), governed directly by interatomic bond curvature.' }
  ];

  const COMPANION_LINKS = [
    { label: '00 — Start Here Guide', path: '../00-START-HERE.md', desc: 'Your friendly roadmap through the full curriculum' },
    { label: 'Kitchen Labs', path: '../reference/kitchen-labs.md', desc: 'Safe hands-on experiments at home' },
    { label: 'Mastery Quizzes', path: '../reference/mastery-quizzes.md', desc: 'Deep-check challenges for all 7 units' },
    { label: 'Full Reference Glossary', path: '../reference/glossary.md', desc: 'Complete A–Z MSE dictionary' }
  ];

  global.MSE_DATA = {
    UNITS: UNITS,
    FLASHCARDS: FLASHCARDS,
    GLOSSARY: GLOSSARY,
    COMPANION_LINKS: COMPANION_LINKS
  };
})(window);
