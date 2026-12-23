/* ==========================================================================
   Ryan's Interactive Ecology Lab — Offline Vanilla JS Engine
   Zero external dependencies, 100% self-contained, file:// & localhost ready
   ========================================================================== */

(function () {
  'use strict';

  /* ==================== PERSISTENT STATE ==================== */

  const STORAGE_KEY = 'ryans_ecology_lab_v1';

  const defaultState = {
    exploredModules: [],
    masteredCards: [],
    quizBestScore: null,
    quizTotal: 16
  };

  function loadProgress() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultState, exploredModules: [], masteredCards: [] };
      const parsed = JSON.parse(raw);
      return {
        exploredModules: Array.isArray(parsed.exploredModules) ? parsed.exploredModules : [],
        masteredCards: Array.isArray(parsed.masteredCards) ? parsed.masteredCards : [],
        quizBestScore: typeof parsed.quizBestScore === 'number' ? parsed.quizBestScore : null,
        quizTotal: 16
      };
    } catch (_err) {
      return { ...defaultState, exploredModules: [], masteredCards: [] };
    }
  }

  let progressState = loadProgress();

  function saveProgress() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progressState));
    } catch (_err) {
      // Ignore storage errors in restricted contexts
    }
  }

  function markModuleExplored(moduleId) {
    if (!progressState.exploredModules.includes(moduleId)) {
      progressState.exploredModules.push(moduleId);
      progressState.exploredModules.sort((a, b) => a - b);
      saveProgress();
      updateHeaderProgress();
      renderModuleLadder();
      if (activeModuleId === moduleId) {
        renderModuleDetail(moduleId);
      }
    }
  }

  function toggleModuleExplored(moduleId) {
    const idx = progressState.exploredModules.indexOf(moduleId);
    if (idx >= 0) {
      progressState.exploredModules.splice(idx, 1);
    } else {
      progressState.exploredModules.push(moduleId);
      progressState.exploredModules.sort((a, b) => a - b);
    }
    saveProgress();
    updateHeaderProgress();
    renderModuleLadder();
    renderModuleDetail(moduleId);
  }

  function updateHeaderProgress() {
    const modCount = progressState.exploredModules.length;
    const modLabel = document.getElementById('progress-modules-label');
    const quizLabel = document.getElementById('progress-quiz-label');
    const fill = document.getElementById('overall-progress-fill');
    const bar = document.getElementById('overall-progress-bar');

    if (modLabel) {
      modLabel.innerHTML = 'Explored: <strong>' + modCount + '/8</strong> modules';
    }
    if (quizLabel) {
      const quizText = progressState.quizBestScore === null
        ? '—'
        : progressState.quizBestScore + '/' + progressState.quizTotal;
      quizLabel.innerHTML = 'Quiz: <strong>' + quizText + '</strong>';
    }

    // Weighted overall progress: 65% modules explored, 20% quiz best, 15% flashcards mastered
    const modPct = (modCount / 8) * 65;
    const quizPct = progressState.quizBestScore !== null
      ? (progressState.quizBestScore / progressState.quizTotal) * 20
      : 0;
    const fcPct = (progressState.masteredCards.length / FLASHCARDS.length) * 15;
    const totalPct = Math.min(100, Math.round(modPct + quizPct + fcPct));

    if (fill) fill.style.width = totalPct + '%';
    if (bar) bar.setAttribute('aria-valuenow', String(totalPct));
  }

  /* ==================== CURRICULUM DATA (ALL 8 MODULES) ==================== */

  const MODULES = [
    {
      id: 1,
      shortTitle: 'Levels of Life',
      title: 'What Is Ecology & Levels of Life',
      scaleTag: 'Organism → Biosphere',
      readTime: '~14 min read',
      file: '../01-what-is-ecology-and-levels-of-life.md',
      labTab: 'quiz',
      labFilterModule: 1,
      labLabel: 'Practice M1 Flashcards',
      inOneBreath: 'Ecology (from Greek oikos "house" + logos "study") is the study of how living things interact with each other and their non-living surroundings — zooming cleanly across 6 nested scales from one organism to the whole biosphere.',
      concepts: [
        {
          title: 'Biotic vs. Abiotic Factors',
          body: 'Biotic factors are all living (or once-living) parts of a place — trees, bacteria, fungi, wolves, fallen logs. Abiotic factors are non-living physical and chemical conditions — sunlight, temperature, water, soil pH, wind, and dissolved oxygen.'
        },
        {
          title: 'The 6 Levels of Ecological Organization',
          body: 'Organism (one deer) → Population (a herd of the same species) → Community (all living species interacting in an area) → Ecosystem (community + abiotic environment) → Biome (large climate-shaped regions) → Biosphere (all life on Earth).'
        },
        {
          title: 'Habitat vs. Niche (Address vs. Job)',
          body: 'A habitat is where an organism lives (its street address, like a forest stream). Its ecological niche is its complete role — what it eats, when it hunts, what conditions it tolerates, and how it shapes its community. Competition often shrinks a species from its broad fundamental niche to a narrower realized niche.'
        },
        {
          title: 'Range of Tolerance & Liebig\'s Law',
          body: 'Every species has a comfort zone for factors like temperature or salinity. Liebig\'s Law of the Minimum says growth is limited by whichever single essential resource is scarcest — just like a wooden barrel can only hold water up to its shortest stave!'
        }
      ],
      realWorldStory: 'Pacific salmon can only thrive in cool, oxygen-rich rivers (their range of tolerance). If logging removes riverside shade trees, the water warms just a few degrees — an abiotic change that holds less dissolved oxygen and shrinks salmon habitat dramatically.',
      commonTrap: 'Students often mix up Community and Ecosystem! Remember: a Community includes ONLY the living populations interacting together; an Ecosystem adds the non-living abiotic stage (sunlight, water, rocks, climate).'
    },
    {
      id: 2,
      shortTitle: 'Energy & Food Webs',
      title: 'Energy Flow & Food Webs',
      scaleTag: 'Sunlight → Apex Predators',
      readTime: '~16 min read',
      file: '../02-energy-flow-and-food-webs.md',
      labTab: 'energy',
      labLabel: 'Open Energy Pyramid Lab',
      inOneBreath: 'Energy enters ecosystems through producers (via sunlight or deep-sea chemistry), flows one-way through food webs, and loses roughly 90% as heat at every step — while persistent toxins concentrate upward through biomagnification.',
      concepts: [
        {
          title: 'Producers: Sunlight & Deep-Sea Chemosynthesis',
          body: 'Autotrophs (producers) make their own food. Most use photosynthesis powered by sunlight, while deep-sea vent bacteria use chemosynthesis powered by chemical energy from hydrogen sulfide — no sunlight required!'
        },
        {
          title: 'Consumers, Detritivores & Decomposers',
          body: 'Heterotrophs eat other organisms (herbivores, carnivores, omnivores, scavengers). Detritivores (earthworms, crabs) chew dead fragments, while decomposers (bacteria, fungi) chemically recycle nutrients back into soil and water.'
        },
        {
          title: 'One-Way Energy Flow & The 10% Rule',
          body: 'Only ~10% of the energy at one trophic level becomes stored biomass at the next level. The other ~90% is used for life processes and exits as heat — explaining why ecosystems rarely support more than 4–5 trophic levels.'
        },
        {
          title: 'Bioaccumulation & Biomagnification',
          body: 'Unlike energy, fat-soluble toxins such as mercury or DDT are not burned off as heat. They build up inside one organism over time (bioaccumulation) and multiply dramatically up the food chain (biomagnification), hitting apex predators hardest.'
        }
      ],
      realWorldStory: 'In the 1960s, bald eagles and ospreys nearly vanished across North America. Tiny amounts of the pesticide DDT sprayed on crops washed into lakes, magnified thousands of times from algae → fish → eagles, and made eagle eggshells too thin to survive incubation. Banning DDT brought eagles roaring back!',
      commonTrap: 'Energy does NOT cycle! Matter (atoms of water, carbon, nitrogen) cycles over and over, but energy flows in one direction and dissipates as heat — which is why ecosystems need a continuous supply of sunlight (or chemical energy).'
    },
    {
      id: 3,
      shortTitle: 'Recycling Cycles',
      title: 'Nature\'s Recycling Cycles',
      scaleTag: 'Atoms on Endless Loops',
      readTime: '~16 min read',
      file: '../03-natures-recycling-cycles.md',
      labTab: 'cycles',
      labLabel: 'Open Cycles Tracer Lab',
      inOneBreath: 'Earth is virtually a closed system for matter, so nature recycles water, carbon, nitrogen, and phosphorus endlessly between living tissues, oceans, rocks, and air using sunlight, gravity, and invisible armies of microbes.',
      concepts: [
        {
          title: 'The Water Cycle (Evaporation to Runoff)',
          body: 'Solar heat drives evaporation from oceans and transpiration from plant leaves. Cooling air condenses vapor into clouds, gravity pulls down precipitation, and water returns via groundwater infiltration and surface runoff.'
        },
        {
          title: 'The Carbon Cycle (Fast Living Loop vs. Slow Rock Loop)',
          body: 'Photosynthesis pulls CO₂ out of the air to build sugars; cellular respiration (by BOTH animals AND plants!) and decomposition return CO₂ to the air. Burning fossil fuels moves ancient, slow-loop carbon rapidly back into the atmosphere.'
        },
        {
          title: 'The Nitrogen Cycle (Bacteria Are the Heroes)',
          body: 'Air is ~78% nitrogen gas (N₂), yet plants cannot absorb it directly! Nitrogen-fixing bacteria in soil and legume roots convert N₂ into usable ammonium and nitrates; decomposers recycle it; denitrifying bacteria return N₂ to air.'
        },
        {
          title: 'The Phosphorus Cycle (No Gas Phase!)',
          body: 'Unlike water, carbon, and nitrogen, phosphorus has no major atmospheric gas phase. It weathers slowly from rocks into soil and streams, fuels DNA and ATP in living webs, and settles back into sediments over millions of years.'
        }
      ],
      realWorldStory: 'Every breath you take likely contains carbon atoms that once cycled through dinosaur ferns, ocean plankton, and ancient forests. And farmers have planted clover or soybeans for centuries because tiny Rhizobium bacteria tucked inside their root nodules make natural nitrogen fertilizer right out of thin air!',
      commonTrap: 'Many people think plants only do photosynthesis and animals only do cellular respiration. Actually, plants do BOTH! They make sugar by photosynthesis in light and break sugar down by cellular respiration day and night to stay alive.'
    },
    {
      id: 4,
      shortTitle: 'Populations',
      title: 'Populations: How Numbers Grow & Crash',
      scaleTag: 'J-Curves, S-Curves & Cycles',
      readTime: '15–18 min read',
      file: '../04-populations-how-numbers-grow-and-crash.md',
      labTab: 'populations',
      labLabel: 'Open Population Simulator',
      inOneBreath: 'Populations grow when Births + Immigration beat Deaths + Emigration. Unchecked growth forms a steep J-curve, but real-world limits bend growth into an S-curve around a shifting Carrying Capacity (K).',
      concepts: [
        {
          title: 'Size, Density & Dispersion Patterns',
          body: 'Population size (N) is total individuals; density is individuals per area. Organisms arrange themselves as clumped (fish schools, herds near water), uniform (territorial penguins, desert creosote bushes), or random (wind-scattered dandelions).'
        },
        {
          title: 'Exponential (J) vs. Logistic (S) Growth & K',
          body: 'With unlimited resources, populations multiply exponentially (J-curve). In nature, limited food, space, and waste create an S-curve that levels off near Carrying Capacity (K) — the maximum sustainable population, which rises or falls when the environment changes.'
        },
        {
          title: 'Density-Dependent vs. Density-Independent Limits',
          body: 'Density-dependent factors (disease, competition, predation) intensify as crowds grow denser. Density-independent factors (wildfires, droughts, hurricanes) strike regardless of whether a population is tiny or crowded.'
        },
        {
          title: 'r/K Strategies & Predator–Prey Cycles',
          body: 'r-selected species (frogs, weeds) produce many offspring quickly; K-selected species (elephants, whales) raise a few with heavy care. Snowshoe hares and Canada lynx oscillate in ~10-year boom-and-bust waves where lynx peaks always lag slightly behind hare peaks.'
        }
      ],
      realWorldStory: 'Fur-trapping logs from Canada\'s Hudson Bay Company spanning over 90 years revealed a stunning natural heartbeat: every ~10 years, snowshoe hare numbers exploded, Canada lynx numbers peaked 1–2 years afterward, hares crashed from predation and browse shortages, and lynx crashed soon after.',
      commonTrap: 'Carrying capacity (K) is NOT a permanent fixed number engraved in stone! A severe drought lowers K, while restored habitat or a new food source raises K.'
    },
    {
      id: 5,
      shortTitle: 'Communities',
      title: 'Species Interactions & Communities',
      scaleTag: 'Webs, Symbiosis & Succession',
      readTime: '16–20 min read',
      file: '../05-species-interactions-and-communities.md',
      labTab: 'foodweb',
      labLabel: 'Open Yellowstone Food Web Lab',
      inOneBreath: 'Species in a community constantly shape one another through competition, predation, and symbiosis — where a single keystone species can stabilize an entire landscape and ecosystems rebuild themselves through succession after disturbance.',
      concepts: [
        {
          title: 'Competition & Resource Partitioning',
          body: 'The Competitive Exclusion Principle states two species cannot share the exact same niche indefinitely. Instead, many evolve resource partitioning — like five species of warblers peacefully sharing one spruce tree by hunting insects at different heights!'
        },
        {
          title: 'Symbiosis & Mutualism: +/+, +/0, and +/-',
          body: 'Mutualism (+/+) benefits both partners — either as close symbioses (clownfish & anemones, Rhizobium bacteria & legume roots) or free-living partnerships (bees & flowers). Commensalism (+/0) helps one without affecting the other (barnacles on whales). Parasitism (+/-) benefits the parasite while harming the host (ticks on deer).'
        },
        {
          title: 'Keystone Species, Engineers & Trophic Cascades',
          body: 'A keystone species (like Yellowstone wolves or Pacific sea otters) has an outsized stabilizing role. Ecosystem engineers (like beavers) physically reshape habitats. Pulling a keystone species triggers a top-down trophic cascade down multiple levels.'
        },
        {
          title: 'Primary vs. Secondary Succession',
          body: 'Primary succession begins on lifeless bare rock or cooled lava, starting slowly with pioneer species like lichens that build soil. Secondary succession happens much faster after a wildfire or abandoned farm because soil and seeds already remain.'
        }
      ],
      realWorldStory: 'When gray wolves were wiped out of Yellowstone in 1926, elk browsed riverside willows heavily, reducing beaver colonies and songbird habitats. After wolves returned in 1995, elk shifted behavior and numbers, letting willows, beavers, and streamside ecosystems begin rebounding.',
      commonTrap: 'Don\'t think "climax community" means a frozen museum diorama! Real mature ecosystems stay dynamic, constantly refreshing patches through small natural disturbances like fallen trees or occasional low-intensity fires.'
    },
    {
      id: 6,
      shortTitle: 'Biomes & Oceans',
      title: 'Earth\'s Biomes & Aquatic Worlds',
      scaleTag: 'Climate Sculptors & Depth Zones',
      readTime: '18–22 min read',
      file: '../06-biomes-and-aquatic-worlds.md',
      labTab: 'biomes',
      labLabel: 'Open Biome Builder Lab',
      inOneBreath: 'Earth\'s tilt, wind belts, mountains, and ocean currents set local temperature and rainfall — sculpting distinct land biomes from frozen tundra to tropical rainforest, while light, salinity, and depth organize Earth\'s freshwater and marine worlds.',
      concepts: [
        {
          title: 'What Sculpts Climate? (Latitude, Tilt & Rain Shadows)',
          body: 'Weather is today\'s sky; climate is the long-term average. Direct equatorial sunlight creates warm rainy bands, sinking dry air near 30° latitude creates desert belts, and mountains wring rain out on one side while casting dry rain shadows on the leeward side.'
        },
        {
          title: 'Major Terrestrial Biomes',
          body: 'From coldest/driest to warmest/wettest: Tundra (permafrost, treeless), Taiga (conifers), Temperate Grassland (rich prairie soil), Desert (water-saving adaptations), Chaparral (fire-adapted shrubs), Temperate Forest (seasonal broadleafs), Savanna (seasonal rain), and Tropical Rainforest (peak biodiversity).'
        },
        {
          title: 'Freshwater & Transitional Nurseries',
          body: 'Rivers carry oxygenated flowing water; temperate lakes mix nutrients during spring/fall turnover; wetlands act as giant flood sponges and natural water filters; estuaries mix fresh and salt water into ultra-productive ocean nurseries.'
        },
        {
          title: 'Marine Zones: Photic vs. Aphotic Worlds',
          body: 'Sunlight only penetrates the top ~200 m (the photic zone), powering coral reefs and ocean phytoplankton. Below lies the dark aphotic deep sea, fed by drifting "marine snow" or chemosynthetic hydrothermal vents.'
        }
      ],
      realWorldStory: 'In Washington State, moist Pacific winds hit the Olympic Mountains and dump over 3,000 mm of rain per year on the lush Hoh Temperate Rainforest — yet just 100 km inland on the far side of the mountains lies dry steppe receiving under 400 mm! That\'s the rain shadow effect in action.',
      commonTrap: 'Tropical rainforests have lush towering trees, so people assume their soil is deep and super fertile. Actually, tropical soil is surprisingly nutrient-poor! Warmth and rain make decomposers recycle fallen leaves almost instantly back into living trees.'
    },
    {
      id: 7,
      shortTitle: 'Biodiversity & Evolution',
      title: 'Biodiversity, Evolution & Adaptation',
      scaleTag: 'Selection, Speciation & Resilience',
      readTime: '~15 min read',
      file: '../07-biodiversity-evolution-and-adaptation.md',
      labTab: 'quiz',
      labFilterModule: 7,
      labLabel: 'Practice M7 Flashcards',
      inOneBreath: 'Natural selection filters heritable variation over generations — crafting structural, physiological, and behavioral adaptations, driving coevolution and speciation, and building three layers of biodiversity that make ecosystems resilient.',
      concepts: [
        {
          title: 'Three Levels of Biodiversity',
          body: 'Genetic diversity (variation within a species — insurance against disease), Species diversity (variety of species in a community), and Ecosystem diversity (variety of habitats like reefs, forests, and wetlands across a region).'
        },
        {
          title: 'Natural Selection & Three Types of Adaptations',
          body: 'When individuals vary in heritable traits and some traits improve survival and reproduction, those traits become more common over generations. Adaptations can be structural (cactus spines), physiological (camel water conservation), or behavioral (bird migration).'
        },
        {
          title: 'Coevolution, Speciation & Extinction',
          body: 'Species locked in close relationships (like hummingbirds and tubular flowers) evolve together in coevolution. Geographic isolation can split one population into new species (allopatric speciation), while rapid environmental shocks can trigger mass extinctions.'
        },
        {
          title: 'Island Biogeography & Ecosystem Resilience',
          body: 'Larger islands closer to the mainland hold more species (MacArthur & Wilson). Nature parks surrounded by highways behave like islands! Higher biodiversity adds functional redundancy ("extra rivets on the airplane wing") so ecosystems bounce back from shocks.'
        }
      ],
      realWorldStory: 'When a single ancestral finch population colonized the Galápagos Islands, isolated islands offered different foods — tough seeds, cactus nectar, tree insects. Over generations, natural selection shaped distinct beak sizes and shapes, radiating into over a dozen specialized species.',
      commonTrap: 'Organisms do NOT "try", "want", or "choose" to adapt! Giraffes did not stretch their necks on purpose to pass long necks to babies. Natural selection simply favors individuals born with helpful random genetic variations.'
    },
    {
      id: 8,
      shortTitle: 'Humans & Conservation',
      title: 'Humans, Global Change & Conservation',
      scaleTag: 'HIPPO, Climate & Solutions',
      readTime: '~16 min read',
      file: '../08-humans-earth-and-conservation.md',
      labTab: 'quiz',
      labFilterModule: 8,
      labLabel: 'Practice M8 Flashcards',
      inOneBreath: 'Humanity depends on nature\'s ecosystem services, yet pressures summarized by HIPPO and rapid climate warming strain ecosystems — which conservation science actively counters with wildlife corridors, restoration, and smarter living.',
      concepts: [
        {
          title: 'Four Ecosystem Services (Nature\'s Life-Support)',
          body: 'Provisioning (food, fresh water, timber), Regulating (flood control, pollination, climate balance), Supporting (soil formation, nutrient cycling, photosynthesis), and Cultural (parks, science, inspiration, recreation).'
        },
        {
          title: 'The HIPPO Framework of Biodiversity Threats',
          body: 'H = Habitat loss & fragmentation (the #1 threat), I = Invasive species (no native predators), P = Pollution (eutrophication dead zones, plastics), P = human Population & resource footprint, O = Overexploitation (Tragedy of the Commons).'
        },
        {
          title: 'Climate Change: Natural vs. Enhanced Greenhouse Effect',
          body: 'The natural greenhouse effect is essential — without it, Earth would average a frozen −18°C! Burning fossil fuels adds extra CO₂ and methane, creating an enhanced greenhouse effect that warms land/oceans, acidifies seawater, and causes phenological mismatches (like birds arriving after caterpillar peaks).'
        },
        {
          title: 'Real Conservation Solutions & Citizen Science',
          body: 'Protected reserves connected by wildlife corridors (like Banff\'s vegetated highway overpasses), rewilding, wetland restoration, sustainable agroecology, and everyday backyard ecology surveys all help ecosystems recover and thrive.'
        }
      ],
      realWorldStory: 'In Banff National Park, Canada, busy highways once sliced elk, grizzly, and wolf habitats into isolated fragments. Building wide, forest-covered wildlife overpasses and underpasses cut wildlife-vehicle collisions by over 80% and reconnected populations across the landscape!',
      commonTrap: 'The greenhouse effect itself is NOT bad — it keeps Earth warm enough for liquid water and life! The problem is the *enhanced* greenhouse effect caused by rapidly adding billions of tons of extra heat-trapping gases.'
    }
  ];

  /* ==================== TAB NAVIGATION ==================== */

  const tabButtons = Array.from(document.querySelectorAll('.tab-btn'));
  const tabPanels = Array.from(document.querySelectorAll('.tab-panel'));
  const tabToModule = { energy: 2, cycles: 3, populations: 4, foodweb: 5, biomes: 6 };

  function activateTab(tabName) {
    tabButtons.forEach((btn) => {
      const isMatch = btn.dataset.tab === tabName;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });
    tabPanels.forEach((panel) => {
      const isMatch = panel.id === 'panel-' + tabName;
      panel.classList.toggle('active', isMatch);
      panel.hidden = !isMatch;
    });

    if (tabToModule[tabName]) {
      markModuleExplored(tabToModule[tabName]);
    }
    if (tabName !== 'cycles' && cycleAutoTimer) {
      stopCycleAutoPlay();
    }
  }

  tabButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => activateTab(btn.dataset.tab));
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        const next = tabButtons[(idx + 1) % tabButtons.length];
        next.focus();
        activateTab(next.dataset.tab);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev = tabButtons[(idx - 1 + tabButtons.length) % tabButtons.length];
        prev.focus();
        activateTab(prev.dataset.tab);
      }
    });
  });

  /* ==================== TAB 1: THE BIG MAP ==================== */

  let activeModuleId = 1;

  function renderModuleLadder() {
    const container = document.getElementById('module-ladder');
    if (!container) return;

    container.innerHTML = MODULES.map((m) => {
      const isSelected = m.id === activeModuleId;
      const isExplored = progressState.exploredModules.includes(m.id);
      return (
        '<button type="button" role="listitem" class="module-step-btn' +
        (isSelected ? ' selected' : '') +
        '" data-module-id="' + m.id + '" aria-pressed="' + (isSelected ? 'true' : 'false') + '">' +
        '<div class="module-step-top">' +
        '<span class="module-num-pill">M' + m.id + '</span>' +
        (isExplored ? '<span class="explored-badge" aria-label="Explored">✓ Explored</span>' : '<span class="module-step-sub">' + m.scaleTag + '</span>') +
        '</div>' +
        '<span class="module-step-title">' + m.shortTitle + '</span>' +
        '<span class="module-step-sub">' + m.title + '</span>' +
        '</button>'
      );
    }).join('');

    container.querySelectorAll('.module-step-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.moduleId);
        activeModuleId = id;
        markModuleExplored(id);
        renderModuleLadder();
        renderModuleDetail(id);
      });
    });
  }

  function renderModuleDetail(moduleId) {
    const container = document.getElementById('module-detail-card');
    const mod = MODULES.find((m) => m.id === moduleId);
    if (!container || !mod) return;

    const isExplored = progressState.exploredModules.includes(mod.id);
    const prevMod = MODULES.find((m) => m.id === mod.id - 1);
    const nextMod = MODULES.find((m) => m.id === mod.id + 1);

    const conceptsHtml = mod.concepts.map((c, idx) => (
      '<details class="concept-card"' + (idx === 0 ? ' open' : '') + '>' +
      '<summary>' + c.title + '</summary>' +
      '<p>' + c.body + '</p>' +
      '</details>'
    )).join('');

    container.innerHTML =
      '<div class="module-detail-header">' +
      '<div>' +
      '<span class="eyebrow">Module ' + mod.id + ' of 8 • ' + mod.scaleTag + ' • ' + mod.readTime + '</span>' +
      '<h3>' + mod.title + '</h3>' +
      '</div>' +
      '<div class="module-detail-actions">' +
      '<button type="button" class="btn btn-sage' + (isExplored ? ' is-active' : '') + '" id="toggle-explored-btn">' +
      (isExplored ? '✓ Explored' : 'Mark Explored ✓') +
      '</button>' +
      '<button type="button" class="btn btn-primary" id="jump-module-lab-btn">' + mod.labLabel + ' →</button>' +
      '</div>' +
      '</div>' +

      '<div class="callout callout-breath">' +
      '<span class="callout-title">In One Breath</span>' +
      mod.inOneBreath +
      '</div>' +

      '<div style="margin-top: 1.15rem;">' +
      '<h4 style="font-size: 0.98rem; margin-bottom: 0.25rem;">Key Concepts <span style="font-weight:400; font-family:var(--font-sans); font-size:0.82rem; color:var(--ink-muted);">(Click any card to expand)</span></h4>' +
      '<div class="concept-accordion-grid">' + conceptsHtml + '</div>' +
      '</div>' +

      '<div class="story-trap-grid">' +
      '<div class="callout callout-story" style="margin-top:0;">' +
      '<span class="callout-title">Real-World Story</span>' +
      mod.realWorldStory +
      '</div>' +
      '<div class="callout callout-trap" style="margin-top:0;">' +
      '<span class="callout-title">Common Trap to Avoid</span>' +
      mod.commonTrap +
      '</div>' +
      '</div>' +

      '<div class="module-footer-bar">' +
      '<a href="' + mod.file + '" class="btn btn-soft">Open Full Chapter Markdown (' + mod.file.replace('../', '') + ') ↗</a>' +
      '<div style="display:flex; gap:0.5rem;">' +
      (prevMod ? '<button type="button" class="btn btn-soft" id="detail-prev-mod">← M' + prevMod.id + '</button>' : '') +
      (nextMod ? '<button type="button" class="btn btn-primary" id="detail-next-mod">Next: M' + nextMod.id + ' →</button>' : '') +
      '</div>' +
      '</div>';

    const toggleBtn = document.getElementById('toggle-explored-btn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => toggleModuleExplored(mod.id));
    }

    const jumpBtn = document.getElementById('jump-module-lab-btn');
    if (jumpBtn) {
      jumpBtn.addEventListener('click', () => {
        markModuleExplored(mod.id);
        if (mod.labTab === 'quiz' && mod.labFilterModule) {
          activateTab('quiz');
          setStudyMode('flashcards');
          setFlashcardFilter(String(mod.labFilterModule));
        } else {
          activateTab(mod.labTab);
        }
      });
    }

    const prevBtn = document.getElementById('detail-prev-mod');
    if (prevBtn && prevMod) {
      prevBtn.addEventListener('click', () => {
        activeModuleId = prevMod.id;
        markModuleExplored(prevMod.id);
        renderModuleLadder();
        renderModuleDetail(prevMod.id);
      });
    }

    const nextBtn = document.getElementById('detail-next-mod');
    if (nextBtn && nextMod) {
      nextBtn.addEventListener('click', () => {
        activeModuleId = nextMod.id;
        markModuleExplored(nextMod.id);
        renderModuleLadder();
        renderModuleDetail(nextMod.id);
      });
    }
  }

  /* ==================== TAB 2: ENERGY PYRAMID & BIOMAGNIFICATION ==================== */

  let energyMode = 'energy'; // 'energy' | 'biomag'
  let producerEnergy = 10000;
  let transferEff = 10;
  let toxinBase = 0.05;

  const TROPHIC_LEVELS = [
    { level: 1, name: 'Producers', organisms: 'Algae & Grasses', color: '#2F6F52', light: '#E4F1EA' },
    { level: 2, name: 'Primary Consumers', organisms: 'Zooplankton / Rabbits', color: '#4A8C62', light: '#EAF3E6' },
    { level: 3, name: 'Secondary Consumers', organisms: 'Small Fish / Frogs', color: '#8A8B3C', light: '#F4F3E1' },
    { level: 4, name: 'Tertiary Consumers', organisms: 'Large Fish / Snakes', color: '#B87634', light: '#F9EFE4' },
    { level: 5, name: 'Apex Predators', organisms: 'Osprey / Hawks', color: '#B54F32', light: '#F9E7E2' }
  ];

  function formatKcal(val) {
    if (val >= 100) return Math.round(val).toLocaleString('en-US');
    if (val >= 10) return Number(val.toFixed(1)).toString();
    if (val >= 1) return Number(val.toFixed(2)).toString();
    if (val >= 0.01) return Number(val.toFixed(3)).toString();
    if (val >= 0.0001) return Number(val.toFixed(4)).toString();
    return '< 0.0001';
  }

  function formatPpm(val) {
    if (val >= 100) return Math.round(val).toLocaleString('en-US');
    if (val >= 1) return Number(val.toFixed(2)).toString();
    return Number(val.toFixed(3)).toString();
  }

  function renderEnergyLab() {
    const stage = document.getElementById('energy-pyramid-stage');
    const titleEl = document.getElementById('pyramid-visual-title');
    const heatBadge = document.getElementById('pyramid-heat-badge');
    const insightBox = document.getElementById('energy-insight-box');
    const level6Note = document.getElementById('level6-math-note');
    const biomagGroup = document.getElementById('biomag-control-group');
    const heatLossPctEl = document.getElementById('heat-loss-pct');

    if (!stage) return;

    const heatLost = 100 - transferEff;
    if (heatLossPctEl) heatLossPctEl.textContent = heatLost + '%';
    if (biomagGroup) biomagGroup.hidden = energyMode !== 'biomag';

    const energies = TROPHIC_LEVELS.map((_, i) => producerEnergy * Math.pow(transferEff / 100, i));
    const toxins = TROPHIC_LEVELS.map((_, i) => toxinBase * Math.pow(10, i));
    const level6Energy = producerEnergy * Math.pow(transferEff / 100, 5);

    if (titleEl) {
      titleEl.textContent = energyMode === 'biomag'
        ? 'Energy Shrinks Upward — Persistent Toxins Multiply Upward!'
        : 'Live Trophic Energy Pyramid (' + transferEff + '% Transfer Rule)';
    }
    if (heatBadge) {
      if (energyMode === 'biomag') {
        heatBadge.textContent = '10× toxin magnification per step';
        heatBadge.className = 'badge badge-plum';
      } else {
        heatBadge.textContent = heatLost + '% lost as heat per step';
        heatBadge.className = 'badge badge-amber';
      }
    }

    // Build crisp SVG pyramid (viewBox 0 0 700 390)
    const cx = 365;
    const baseY = 355;
    const tierH = 58;
    const gap = 5;
    // Visually tapered readable pyramid widths (bottom = 360, top = 148)
    const bottomW = 364;
    const topW = 144;

    let tiersSvg = '';
    let arrowsSvg = '';

    for (let i = 0; i < 5; i++) {
      const lvl = TROPHIC_LEVELS[i];
      const yBottom = baseY - i * (tierH + gap);
      const yTop = yBottom - tierH;
      const fracBottom = i / 5;
      const fracTop = (i + 1) / 5;
      const wBot = bottomW - (bottomW - topW) * fracBottom;
      const wTop = bottomW - (bottomW - topW) * fracTop;

      const xBL = cx - wBot / 2;
      const xBR = cx + wBot / 2;
      const xTL = cx - wTop / 2;
      const xTR = cx + wTop / 2;
      const midY = (yTop + yBottom) / 2;

      const pctOfBase = (energies[i] / producerEnergy) * 100;
      const pctText = pctOfBase >= 1
        ? Number(pctOfBase.toFixed(1)) + '%'
        : (pctOfBase >= 0.001 ? Number(pctOfBase.toFixed(4)) + '%' : '< 0.001%');

      // Trapezoid tier
      tiersSvg +=
        '<polygon points="' +
        xBL.toFixed(1) + ',' + yBottom.toFixed(1) + ' ' +
        xBR.toFixed(1) + ',' + yBottom.toFixed(1) + ' ' +
        xTR.toFixed(1) + ',' + yTop.toFixed(1) + ' ' +
        xTL.toFixed(1) + ',' + yTop.toFixed(1) +
        '" fill="' + lvl.color + '" stroke="#FFFDF8" stroke-width="2" rx="4"/>';

      // Biomagnification overlay: inverted toxin glow + dense purple dots + legible backing pill
      if (energyMode === 'biomag') {
        const toxinW = 28 + i * 24;
        const tOpacity = (0.20 + i * 0.14).toFixed(2);
        tiersSvg +=
          '<rect x="' + (cx - toxinW / 2).toFixed(1) + '" y="' + (yTop + 4).toFixed(1) +
          '" width="' + toxinW + '" height="' + (tierH - 8) +
          '" rx="8" fill="#6B4B8C" fill-opacity="' + tOpacity + '" stroke="#D9C6EE" stroke-width="1"/>';

        // Deterministic toxin particles inside tier (softened so text pill stays ultra-crisp)
        const dotCount = [2, 5, 9, 15, 22][i];
        for (let d = 0; d < dotCount; d++) {
          const angle = d * 2.39996;
          const radX = ((d + 0.5) / dotCount) * (wTop * 0.44);
          const dx = Math.cos(angle) * radX;
          const dy = Math.sin(angle) * (tierH * 0.36);
          tiersSvg += '<circle cx="' + (cx + dx).toFixed(1) + '" cy="' + (midY + dy).toFixed(1) +
            '" r="3" fill="#E3CEF9" fill-opacity="0.72" stroke="#4D2D6E" stroke-width="0.8"/>';
        }

        const wMid = (wBot + wTop) / 2;
        const pillW = Math.min(wMid - 14, 174);
        tiersSvg +=
          '<rect x="' + (cx - pillW / 2).toFixed(1) + '" y="' + (midY - 19).toFixed(1) +
          '" width="' + pillW.toFixed(1) + '" height="38" rx="9" fill="#321C4A" fill-opacity="0.88" stroke="#D9C6EE" stroke-width="0.8"/>';
      }

      // Left label (Trophic name + organisms)
      tiersSvg +=
        '<text x="16" y="' + (midY - 5).toFixed(1) + '" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="#1E2923">L' + lvl.level + ': ' + lvl.name + '</text>' +
        '<text x="16" y="' + (midY + 13).toFixed(1) + '" font-family="system-ui, sans-serif" font-size="11.5" fill="#5A6B62">' + lvl.organisms + '</text>';

      // Center value inside trapezoid
      if (energyMode === 'biomag') {
        tiersSvg +=
          '<text x="' + cx + '" y="' + (midY - 3.5).toFixed(1) + '" text-anchor="middle" font-family="ui-monospace, monospace" font-size="13.5" font-weight="700" fill="#FFFFFF">' +
          formatPpm(toxins[i]) + ' ppm toxin</text>' +
          '<text x="' + cx + '" y="' + (midY + 13).toFixed(1) + '" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" fill="#F4F1E8">' +
          formatKcal(energies[i]) + ' kcal • ' + pctText + '</text>';
      } else {
        tiersSvg +=
          '<text x="' + cx + '" y="' + (midY - 4).toFixed(1) + '" text-anchor="middle" font-family="ui-monospace, monospace" font-size="14.5" font-weight="700" fill="#FFFFFF">' +
          formatKcal(energies[i]) + ' kcal</text>' +
          '<text x="' + cx + '" y="' + (midY + 14).toFixed(1) + '" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" fill="#F2F7F4">' +
          pctText + ' of producer energy</text>';
      }

      // Right-hand side arrow annotations (between levels)
      if (i < 4) {
        const arrowStartX = xTR + 10;
        const arrowY = yTop - 2;
        if (energyMode === 'biomag') {
          arrowsSvg +=
            '<path d="M' + (arrowStartX + 12).toFixed(1) + ',' + (midY + 4).toFixed(1) +
            ' C' + (arrowStartX + 42).toFixed(1) + ',' + (midY - 6).toFixed(1) + ' ' +
            (arrowStartX + 42).toFixed(1) + ',' + (arrowY - 12).toFixed(1) + ' ' +
            (arrowStartX + 16).toFixed(1) + ',' + (arrowY - 22).toFixed(1) +
            '" fill="none" stroke="#6B4B8C" stroke-width="2" marker-end="url(#arrow-plum)"/>' +
            '<text x="' + (arrowStartX + 48).toFixed(1) + '" y="' + (arrowY + 4).toFixed(1) +
            '" font-family="ui-monospace, monospace" font-size="11.5" font-weight="700" fill="#6B4B8C">×10 ppm</text>';
        } else {
          arrowsSvg +=
            '<path d="M' + (arrowStartX + 4).toFixed(1) + ',' + (midY - 6).toFixed(1) +
            ' Q' + (arrowStartX + 40).toFixed(1) + ',' + (midY - 14).toFixed(1) + ' ' +
            (arrowStartX + 62).toFixed(1) + ',' + (midY - 26).toFixed(1) +
            '" fill="none" stroke="#C46331" stroke-width="2" stroke-dasharray="4 3" marker-end="url(#arrow-amber)"/>' +
            '<text x="' + (arrowStartX + 68).toFixed(1) + '" y="' + (midY - 22).toFixed(1) +
            '" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#C46331">−' + heatLost + '% heat</text>';
        }
      }
    }

    stage.innerHTML =
      '<svg viewBox="0 0 700 390" role="img" aria-label="Interactive trophic energy and biomagnification pyramid">' +
      '<defs>' +
      '<marker id="arrow-amber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
      '<path d="M0 1 L9 5 L0 9 z" fill="#C46331"/></marker>' +
      '<marker id="arrow-plum" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
      '<path d="M0 1 L9 5 L0 9 z" fill="#6B4B8C"/></marker>' +
      '</defs>' +
      '<text x="365" y="24" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#5A6B62">' +
      (energyMode === 'biomag' ? 'APEX PREDATORS: Least Energy, Highest Toxin Concentration' : 'SUNLIGHT / PRODUCER BASE → ONE-WAY ENERGY FLOW UPWARD') +
      '</text>' +
      tiersSvg +
      arrowsSvg +
      '<text x="365" y="378" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" fill="#6C7D74">' +
      'Decomposers (bacteria &amp; fungi) connect to ALL levels, recycling matter back to soil &amp; water.' +
      '</text>' +
      '</svg>';

    if (insightBox) {
      if (energyMode === 'biomag') {
        insightBox.innerHTML =
          '<span class="callout-title">Biomagnification Spotlight</span>' +
          'Starting at just <strong>' + formatPpm(toxins[0]) + ' ppm</strong> in algae/grasses, a persistent fat-soluble toxin concentrates ~10× per step — magnifying <strong>10,000×</strong> by Level 5 to reach <strong>' +
          formatPpm(toxins[4]) + ' ppm</strong> in apex predators like ospreys! Why? Because while <strong>' + heatLost +
          '%</strong> of food energy burns off as heat at each trophic step, persistent toxins like mercury or DDT stay stored in body tissues as predators eat many prey.';
      } else {
        const pctLostVal = (1 - energies[4] / energies[0]) * 100;
        const pctLostText = pctLostVal >= 99.995 ? 'over 99.99%' : pctLostVal.toFixed(2) + '%';
        insightBox.innerHTML =
          '<span class="callout-title">Live Energy Budget</span>' +
          'Out of <strong>' + formatKcal(energies[0]) + ' kcal</strong> captured by producers at ' + transferEff + '% efficiency, only <strong>' +
          formatKcal(energies[4]) + ' kcal</strong> reaches Apex Predators at Level 5 — meaning <strong>' +
          pctLostText + '</strong> of the original energy has already exited as heat!';
      }
    }

    if (level6Note) {
      level6Note.innerHTML =
        'At your current settings (<strong>' + formatKcal(energies[0]) + ' kcal</strong> base, <strong>' + transferEff +
        '%</strong> transfer), a hypothetical <strong>Level 6 Super-Predator</strong> would receive only <strong>' +
        formatKcal(level6Energy) + ' kcal</strong>. That\'s why food chains rarely exceed 4–5 levels: there simply isn\'t enough usable energy left to sustain a viable breeding population of predators on top!';
    }
  }

  // Bind Energy Pyramid controls
  document.querySelectorAll('[data-energy-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      energyMode = btn.dataset.energyMode;
      document.querySelectorAll('[data-energy-mode]').forEach((b) => b.classList.toggle('active', b === btn));
      renderEnergyLab();
    });
  });

  const prodSlider = document.getElementById('producer-energy-slider');
  const prodOut = document.getElementById('producer-energy-out');
  if (prodSlider) {
    prodSlider.addEventListener('input', () => {
      producerEnergy = Number(prodSlider.value);
      if (prodOut) prodOut.textContent = producerEnergy.toLocaleString('en-US') + ' kcal';
      renderEnergyLab();
    });
  }

  document.querySelectorAll('[data-energy-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      producerEnergy = Number(btn.dataset.energyPreset);
      if (prodSlider) prodSlider.value = String(producerEnergy);
      if (prodOut) prodOut.textContent = producerEnergy.toLocaleString('en-US') + ' kcal';
      renderEnergyLab();
    });
  });

  const effSlider = document.getElementById('transfer-eff-slider');
  const effOut = document.getElementById('transfer-eff-out');
  if (effSlider) {
    effSlider.addEventListener('input', () => {
      transferEff = Number(effSlider.value);
      if (effOut) effOut.textContent = transferEff + '%';
      renderEnergyLab();
    });
  }

  const toxinSlider = document.getElementById('toxin-base-slider');
  const toxinOut = document.getElementById('toxin-base-out');
  if (toxinSlider) {
    toxinSlider.addEventListener('input', () => {
      toxinBase = Number(toxinSlider.value);
      if (toxinOut) toxinOut.textContent = toxinBase.toFixed(2) + ' ppm';
      renderEnergyLab();
    });
  }

  /* ==================== TAB 3: NATURE'S CYCLES TRACER ==================== */

  const CYCLES_DATA = {
    water: {
      title: 'The Water Cycle (H₂O)',
      atomBadge: 'H₂O',
      accent: '#2B6D8A',
      ruleTitle: 'Sun + Gravity Drive the Water Cycle',
      ruleBody: 'Water molecules do not get "used up" — solar energy lifts liquid water into invisible vapor (evaporation + transpiration), while gravity brings rain, snow, rivers, and groundwater back downhill.',
      steps: [
        {
          id: 0, x: 145, y: 315, short: 'Evaporation',
          reservoir: 'Oceans, Lakes & Rivers',
          chem: 'H₂O (liquid → gas)',
          desc: 'Solar heat warms the surface of oceans and lakes, giving water molecules enough energy to escape into the air as invisible water vapor — leaving ocean salt behind!',
          why: 'About 86% of all evaporation on Earth comes from the oceans.'
        },
        {
          id: 1, x: 375, y: 220, short: 'Transpiration',
          reservoir: 'Forests & Plant Leaves',
          chem: 'H₂O (roots → vapor)',
          desc: 'Plants pull water up from soil through their roots and release water vapor through tiny leaf pores called stomata. Scientists combine evaporation + transpiration as evapotranspiration.',
          why: 'A single large oak tree can release over 150,000 liters of water vapor into the sky in a year!'
        },
        {
          id: 2, x: 210, y: 85, short: 'Condensation',
          reservoir: 'Cool Upper Atmosphere',
          chem: 'H₂O (vapor → droplets)',
          desc: 'As warm moist air rises and cools, water vapor slows down and clings to microscopic dust or pollen grains, forming billions of tiny liquid droplets or ice crystals — clouds!',
          why: 'Without tiny airborne particles (condensation nuclei), clouds would struggle to form.'
        },
        {
          id: 3, x: 575, y: 92, short: 'Precipitation',
          reservoir: 'Clouds → Land & Mountains',
          chem: 'H₂O (rain / snow)',
          desc: 'When cloud droplets merge and grow too heavy for rising air currents to hold up, gravity pulls them back to Earth as rain, snow, sleet, or hail.',
          why: 'Mountain snowpacks act as natural frozen reservoirs that slowly feed rivers all summer.'
        },
        {
          id: 4, x: 605, y: 345, short: 'Infiltration',
          reservoir: 'Soil & Underground Aquifers',
          chem: 'H₂O (groundwater)',
          desc: 'Much of the rainwater soaks into soil and trickles down through porous gravel and rock into aquifers — slowly filtering out impurities along the way.',
          why: 'Over 2 billion people rely directly on groundwater aquifers for drinking water and farming.'
        },
        {
          id: 5, x: 375, y: 360, short: 'Surface Runoff',
          reservoir: 'Streams & Rivers → Sea',
          chem: 'H₂O (liquid flow)',
          desc: 'Water that doesn\'t soak in flows downhill across land into creeks and rivers, carrying dissolved minerals back to lakes and the ocean — completing the loop!',
          why: 'Healthy wetlands and plant roots slow runoff, preventing destructive floods and soil erosion.'
        }
      ]
    },
    carbon: {
      title: 'The Carbon Cycle (C)',
      atomBadge: 'C',
      accent: '#1F4E3D',
      ruleTitle: 'Fast Biological Loop vs. Slow Geological Loop',
      ruleBody: 'Plants and animals swap carbon with the air in days to decades (fast loop), while fossil fuels and limestone store carbon underground for millions of years (slow loop). Burning fossil fuels rapidly shifts slow carbon into the fast air pool.',
      steps: [
        {
          id: 0, x: 170, y: 92, short: 'Photosynthesis',
          reservoir: 'Atmosphere → Plants & Algae',
          chem: 'CO₂ → C₆H₁₂O₆ (sugars)',
          desc: 'Plants, algae, and photosynthetic bacteria capture sunlight and pull carbon dioxide (CO₂) out of the air or water to build energy-rich sugars and living wood/leaves.',
          why: 'Photosynthesis is the gateway that turns inorganic carbon gas into the backbone of all food webs.'
        },
        {
          id: 1, x: 385, y: 215, short: 'Consumption',
          reservoir: 'Food Web (Animals)',
          chem: 'Organic Carbon',
          desc: 'Herbivores eat plants, and predators eat herbivores — passing carbon atoms from organism to organism to build muscles, DNA, and energy stores.',
          why: 'Every organic molecule in your body contains carbon originally fixed by a producer!'
        },
        {
          id: 2, x: 430, y: 82, short: 'Cellular Respiration',
          reservoir: 'Plants & Animals → Air',
          chem: 'Sugars + O₂ → CO₂',
          desc: 'ALL living organisms — including BOTH animals AND plants! — break down sugars to power their cells, releasing CO₂ back into the atmosphere or water.',
          why: 'Common misconception busted: plants do cellular respiration 24/7, not just photosynthesis!'
        },
        {
          id: 3, x: 605, y: 200, short: 'Decomposition',
          reservoir: 'Soil Fungi & Bacteria',
          chem: 'Dead Biomass → CO₂',
          desc: 'When leaves fall or organisms die, decomposer fungi and soil bacteria break down dead organic tissues, returning carbon to soil humus and releasing CO₂ back to the air.',
          why: 'Without decomposers, Earth would pile sky-high with dead logs and run out of available carbon.'
        },
        {
          id: 4, x: 165, y: 345, short: 'Ocean Exchange',
          reservoir: 'Ocean Surface & Deep Sea',
          chem: 'CO₂ ⇌ HCO₃⁻ / CaCO₃',
          desc: 'Oceans dissolve huge amounts of atmospheric CO₂. Marine algae photosynthesize it, and shellfish lock carbon into calcium carbonate shells that eventually form limestone rock.',
          why: 'Oceans absorb ~25% of human CO₂ emissions — buffering warming, though making seawater more acidic.'
        },
        {
          id: 5, x: 575, y: 360, short: 'Fossil Fuels',
          reservoir: 'Deep Earth → Atmosphere',
          chem: 'Coal/Oil/Gas → CO₂',
          desc: 'Over hundreds of millions of years, ancient buried swamp plants and plankton compressed into coal, oil, and natural gas. Burning these fuels rapidly returns ancient carbon to today\'s sky.',
          why: 'Understanding this fast-vs-slow imbalance is the scientific key to modern climate change.'
        }
      ]
    },
    nitrogen: {
      title: 'The Nitrogen Cycle (N)',
      atomBadge: 'N',
      accent: '#6B4B8C',
      ruleTitle: 'Bacteria Are the Unsung Heroes of Nitrogen',
      ruleBody: 'Even though air is 78% nitrogen gas (N₂), its triple chemical bond is too strong for plants or animals to break. Microbes in soil, roots, and wetlands do almost all the heavy chemistry!',
      steps: [
        {
          id: 0, x: 175, y: 88, short: 'Nitrogen Fixation',
          reservoir: 'Air (78% N₂) → Root Bacteria',
          chem: 'N₂ → NH₄⁺ (bacteria) / NO₃⁻ (lightning)',
          desc: 'Plants cannot breathe N₂ gas! Specialized nitrogen-fixing bacteria (in soil or legume root nodules) convert N₂ into ammonia/ammonium (NH₃/NH₄⁺), while lightning oxidizes N₂ into nitrogen oxides/nitrates (NO₃⁻) washed down in rain.',
          why: 'Without nitrogen-fixing bacteria, life would starve for protein and DNA building blocks.'
        },
        {
          id: 1, x: 175, y: 275, short: 'Nitrification',
          reservoir: 'Oxygenated Soil Bacteria',
          chem: 'NH₄⁺ → NO₂⁻ → NO₃⁻',
          desc: 'Two teams of nitrifying soil bacteria convert ammonium (NH₄⁺) into nitrites (NO₂⁻) and then into nitrates (NO₃⁻) — the form plant roots love to absorb most easily!',
          why: 'Healthy aerated soil supports thriving nitrifying microbes.'
        },
        {
          id: 2, x: 385, y: 195, short: 'Assimilation',
          reservoir: 'Plants & Food Webs',
          chem: 'NO₃⁻ → Proteins & DNA',
          desc: 'Plant roots absorb nitrates and ammonium to manufacture amino acids, proteins, chlorophyll, and DNA. Animals get their nitrogen by eating plants or other animals.',
          why: 'Every muscle fiber and strand of DNA in your body relies on assimilated nitrogen.'
        },
        {
          id: 3, x: 595, y: 265, short: 'Ammonification',
          reservoir: 'Decomposers in Soil',
          chem: 'Organic N → NH₄⁺',
          desc: 'When animals excrete waste or organisms die, decomposer bacteria and fungi recycle organic nitrogen back into soil ammonium (NH₄⁺), ready to re-enter nitrification.',
          why: 'This inner soil loop lets forests reuse nitrogen dozens of times before it leaves.'
        },
        {
          id: 4, x: 585, y: 88, short: 'Denitrification',
          reservoir: 'Wetlands & Low-O₂ Soil → Air',
          chem: 'NO₃⁻ → N₂ gas',
          desc: 'In soggy, low-oxygen soils and wetlands, denitrifying bacteria convert nitrates back into harmless nitrogen gas (N₂), releasing it back into the atmosphere to close the circle.',
          why: 'Wetlands naturally clean excess nitrogen runoff out of farm water through denitrification!'
        },
        {
          id: 5, x: 385, y: 362, short: 'Human Runoff',
          reservoir: 'Farms → Rivers & Coasts',
          chem: 'Synthetic NO₃⁻ / NH₄⁺',
          desc: 'Humans industrially fix nitrogen into crop fertilizers (Haber-Bosch process), helping feed billions — but excess fertilizer washing into rivers can spark huge algal blooms and oxygen-poor dead zones.',
          why: 'Smart farming and wetland buffers keep nitrogen on fields where crops need it, not in rivers.'
        }
      ]
    }
  };

  let activeCycleKey = 'water';
  let activeCycleStep = 0;
  let cycleAutoTimer = null;

  function renderCycleLab() {
    const cycle = CYCLES_DATA[activeCycleKey];
    const step = cycle.steps[activeCycleStep];
    const stage = document.getElementById('cycle-svg-stage');
    const titleEl = document.getElementById('cycle-title');
    const inspector = document.getElementById('cycle-step-inspector');
    const dotsWrap = document.getElementById('cycle-step-dots');
    const ruleTitle = document.getElementById('cycle-key-rule-title');
    const ruleBody = document.getElementById('cycle-key-rule-body');

    if (!stage || !inspector) return;

    if (titleEl) titleEl.textContent = cycle.title;
    if (ruleTitle) ruleTitle.textContent = cycle.ruleTitle;
    if (ruleBody) ruleBody.textContent = cycle.ruleBody;

    // Scenic backdrop tailored softly per cycle
    const backdrop =
      '<rect x="0" y="0" width="760" height="175" fill="#EAF4F8"/>' +
      '<circle cx="72" cy="54" r="24" fill="#F6D57A" fill-opacity="0.85"/>' +
      '<path d="M0 245 Q175 185 360 225 T760 205 L760 440 L0 440 Z" fill="#DDEADB"/>' +
      '<path d="M0 305 Q140 275 265 320 L265 440 L0 440 Z" fill="#BBD9E6"/>' +
      '<path d="M260 330 Q495 305 760 325 L760 440 L260 440 Z" fill="#D9CEB8"/>' +
      '<text x="46" y="424" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#2B6D8A">OCEAN / WATER</text>' +
      '<text x="645" y="424" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#6F5B3E">SOIL &amp; ROCK</text>' +
      '<text x="655" y="28" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#4A7A8C">ATMOSPHERE</text>';

    // Connecting arrows around the cycle
    let arrowsSvg = '';
    const steps = cycle.steps;
    for (let i = 0; i < steps.length; i++) {
      const a = steps[i];
      const b = steps[(i + 1) % steps.length];
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      // Gentle outward bow from center (380, 220)
      const dx = mx - 380;
      const dy = my - 220;
      const cx = mx + dx * 0.14;
      const cy = my + dy * 0.14;

      const isCurrentEdge = i === activeCycleStep;
      arrowsSvg +=
        '<path d="M' + a.x + ',' + a.y + ' Q' + cx.toFixed(1) + ',' + cy.toFixed(1) + ' ' + b.x + ',' + b.y +
        '" fill="none" stroke="' + (isCurrentEdge ? cycle.accent : '#8A9A91') +
        '" stroke-width="' + (isCurrentEdge ? '3.5' : '2') +
        '" stroke-dasharray="' + (isCurrentEdge ? 'none' : '6 5') +
        '" opacity="' + (isCurrentEdge ? '0.95' : '0.55') + '"/>';
    }

    // Clickable Nodes
    let nodesSvg = '';
    steps.forEach((s, idx) => {
      const isActive = idx === activeCycleStep;
      const fill = isActive ? cycle.accent : '#FFFDF8';
      const stroke = isActive ? '#1E2923' : cycle.accent;
      const textCol = isActive ? '#FFFFFF' : '#1E2923';
      const numFill = isActive ? '#F6D57A' : cycle.accent;
      const numText = isActive ? '#1E2923' : '#FFFFFF';

      nodesSvg +=
        '<g class="cycle-node-group" data-step-idx="' + idx + '" tabindex="0" role="button" aria-label="Step ' + (idx + 1) + ': ' + s.short + '">' +
        (isActive
          ? '<rect x="' + (s.x - 100) + '" y="' + (s.y - 29) + '" width="200" height="58" rx="18" fill="' + cycle.accent + '" fill-opacity="0.18"/>'
          : '') +
        '<rect x="' + (s.x - 92) + '" y="' + (s.y - 22) + '" width="184" height="44" rx="14" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (isActive ? '2.5' : '1.8') + '"/>' +
        '<circle cx="' + (s.x - 73) + '" cy="' + s.y + '" r="11" fill="' + numFill + '"/>' +
        '<text x="' + (s.x - 73) + '" y="' + (s.y + 4) + '" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="' + numText + '">' + (idx + 1) + '</text>' +
        '<text x="' + (s.x + 12) + '" y="' + (s.y + 4) + '" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="' + textCol + '">' + s.short + '</text>' +
        '</g>';
    });

    // Traveling Molecule / Atom Marker hovering neatly above the active node
    const markerSvg =
      '<g aria-hidden="true">' +
      '<circle cx="' + (step.x + 84) + '" cy="' + (step.y - 22) + '" r="16" fill="#C46331" stroke="#FFFDF8" stroke-width="2.5"/>' +
      '<text x="' + (step.x + 84) + '" y="' + (step.y - 18) + '" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="#FFFFFF">' + cycle.atomBadge + '</text>' +
      '</g>';

    stage.innerHTML =
      '<svg viewBox="0 0 760 440" role="img" aria-label="' + cycle.title + ' interactive diagram">' +
      backdrop +
      arrowsSvg +
      nodesSvg +
      markerSvg +
      '</svg>';

    stage.querySelectorAll('.cycle-node-group').forEach((g) => {
      const selectNode = () => {
        activeCycleStep = Number(g.dataset.stepIdx);
        renderCycleLab();
      };
      g.addEventListener('click', selectNode);
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectNode();
        }
      });
    });

    // Step dots below diagram
    if (dotsWrap) {
      dotsWrap.innerHTML = steps.map((s, idx) => (
        '<button type="button" class="step-dot-btn' + (idx === activeCycleStep ? ' active' : '') +
        '" data-dot-idx="' + idx + '">' + (idx + 1) + '. ' + s.short + '</button>'
      )).join('');

      dotsWrap.querySelectorAll('.step-dot-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeCycleStep = Number(btn.dataset.dotIdx);
          renderCycleLab();
        });
      });
    }

    // Inspector card
    inspector.innerHTML =
      '<div class="step-kicker">' +
      '<span class="eyebrow" style="margin:0;">Step ' + (activeCycleStep + 1) + ' of ' + steps.length + '</span>' +
      '<span class="chem-pill">' + step.chem + '</span>' +
      '</div>' +
      '<h3>' + step.short + '</h3>' +
      '<p class="step-reservoir">Where: ' + step.reservoir + '</p>' +
      '<p class="calm-text">' + step.desc + '</p>' +
      '<div class="callout callout-insight" style="margin-top:0.85rem;">' +
      '<span class="callout-title">Why It Matters</span>' +
      step.why +
      '</div>';
  }

  function stopCycleAutoPlay() {
    if (cycleAutoTimer) {
      window.clearInterval(cycleAutoTimer);
      cycleAutoTimer = null;
    }
    const playBtn = document.getElementById('cycle-play-btn');
    if (playBtn) {
      playBtn.textContent = '▶ Auto-Trace';
      playBtn.setAttribute('aria-pressed', 'false');
    }
  }

  document.querySelectorAll('[data-cycle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopCycleAutoPlay();
      activeCycleKey = btn.dataset.cycle;
      activeCycleStep = 0;
      document.querySelectorAll('[data-cycle]').forEach((b) => b.classList.toggle('active', b === btn));
      renderCycleLab();
    });
  });

  const cyclePrevBtn = document.getElementById('cycle-prev-btn');
  const cycleNextBtn = document.getElementById('cycle-next-btn');
  const cyclePlayBtn = document.getElementById('cycle-play-btn');

  if (cyclePrevBtn) {
    cyclePrevBtn.addEventListener('click', () => {
      const len = CYCLES_DATA[activeCycleKey].steps.length;
      activeCycleStep = (activeCycleStep - 1 + len) % len;
      renderCycleLab();
    });
  }
  if (cycleNextBtn) {
    cycleNextBtn.addEventListener('click', () => {
      const len = CYCLES_DATA[activeCycleKey].steps.length;
      activeCycleStep = (activeCycleStep + 1) % len;
      renderCycleLab();
    });
  }
  if (cyclePlayBtn) {
    cyclePlayBtn.addEventListener('click', () => {
      if (cycleAutoTimer) {
        stopCycleAutoPlay();
      } else {
        cyclePlayBtn.textContent = '⏸ Pause';
        cyclePlayBtn.setAttribute('aria-pressed', 'true');
        cycleAutoTimer = window.setInterval(() => {
          const len = CYCLES_DATA[activeCycleKey].steps.length;
          activeCycleStep = (activeCycleStep + 1) % len;
          renderCycleLab();
        }, 3000);
      }
    });
  }

  /* ==================== TAB 4: POPULATIONS & CARRYING CAPACITY ==================== */

  let popMode = 'growth'; // 'growth' | 'predprey'
  let popN0 = 20;
  let popR = 0.25;
  let popK = 500;
  let popEvent = 'none'; // 'none' | 'drought' | 'food' | 'disease'

  let hareRate = 0.55;
  let lynxHunt = 0.022;

  function simulateGrowthSeries(n0, r, kBase, eventType) {
    const totalYears = 40;
    const eventYear = 18;
    const substeps = 5;
    const dt = 1 / substeps;

    const points = [];
    let nLog = n0;
    let diseaseApplied = false;

    function kAt(t) {
      if (t < eventYear) return kBase;
      if (eventType === 'drought') return Math.max(50, Math.round(kBase * 0.6));
      if (eventType === 'food') return Math.round(kBase * 1.5);
      return kBase;
    }

    for (let yr = 0; yr <= totalYears; yr++) {
      const nExp = n0 * Math.exp(r * yr);
      points.push({ t: yr, exp: nExp, log: nLog, k: kAt(yr) });

      if (yr < totalYears) {
        for (let s = 0; s < substeps; s++) {
          const tNow = yr + s * dt;
          if (eventType === 'disease' && !diseaseApplied && tNow >= eventYear) {
            nLog = Math.max(5, nLog * 0.45);
            diseaseApplied = true;
          }
          const kNow = kAt(tNow);
          const f = (n) => r * n * (1 - n / kNow);
          const k1 = f(nLog);
          const k2 = f(nLog + 0.5 * dt * k1);
          const k3 = f(nLog + 0.5 * dt * k2);
          const k4 = f(nLog + dt * k3);
          nLog = Math.max(1, nLog + (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4));
        }
      }
    }
    return points;
  }

  function simulatePredPrey(alpha, beta) {
    const totalYears = 60;
    const substeps = 20;
    const dt = 1 / substeps;
    const delta = beta * 0.42;
    const gamma = 0.45;

    let H = 85;
    let L = 12;
    const series = [];

    for (let yr = 0; yr <= totalYears; yr++) {
      series.push({ t: yr, hares: H, lynx: L });
      if (yr < totalYears) {
        for (let s = 0; s < substeps; s++) {
          const dH = (h, l) => alpha * h - beta * h * l;
          const dL = (h, l) => delta * h * l - gamma * l;

          const h1 = dH(H, L), l1 = dL(H, L);
          const h2 = dH(H + 0.5 * dt * h1, L + 0.5 * dt * l1);
          const l2 = dL(H + 0.5 * dt * h1, L + 0.5 * dt * l1);
          const h3 = dH(H + 0.5 * dt * h2, L + 0.5 * dt * l2);
          const l3 = dL(H + 0.5 * dt * h2, L + 0.5 * dt * l2);
          const h4 = dH(H + dt * h3, L + dt * l3);
          const l4 = dL(H + dt * h3, L + dt * l3);

          H = Math.max(1, H + (dt / 6) * (h1 + 2 * h2 + 2 * h3 + h4));
          L = Math.max(1, L + (dt / 6) * (l1 + 2 * l2 + 2 * l3 + l4));
        }
      }
    }
    return series;
  }

  function renderPopulationLab() {
    const stage = document.getElementById('pop-svg-stage');
    const titleEl = document.getElementById('pop-chart-title');
    const legendEl = document.getElementById('pop-chart-legend');
    const metricsEl = document.getElementById('pop-metrics-row');
    const commentaryEl = document.getElementById('pop-commentary');
    const growthControls = document.getElementById('pop-growth-controls');
    const predPreyControls = document.getElementById('pop-predprey-controls');

    if (!stage) return;

    if (growthControls) growthControls.hidden = popMode !== 'growth';
    if (predPreyControls) predPreyControls.hidden = popMode !== 'predprey';

    const W = 700, H = 340;
    const pad = { top: 26, right: 26, bottom: 44, left: 62 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    if (popMode === 'growth') {
      const pts = simulateGrowthSeries(popN0, popR, popK, popEvent);
      const maxK = Math.max(...pts.map((p) => p.k), popN0);
      const yMax = Math.max(600, Math.ceil((maxK * 1.45) / 100) * 100);

      const xScale = (t) => pad.left + (t / 40) * plotW;
      const yScale = (n) => pad.top + plotH - (Math.min(n, yMax * 1.05) / yMax) * plotH;

      // Grid lines
      let gridSvg = '';
      for (let i = 0; i <= 4; i++) {
        const val = Math.round((yMax / 4) * i);
        const y = pad.top + plotH - (i / 4) * plotH;
        gridSvg +=
          '<line x1="' + pad.left + '" y1="' + y.toFixed(1) + '" x2="' + (W - pad.right) + '" y2="' + y.toFixed(1) + '" stroke="#E7E2D4" stroke-width="1"/>' +
          '<text x="' + (pad.left - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-family="ui-monospace, monospace" font-size="11" fill="#6C7D74">' + val + '</text>';
      }
      for (let yr = 0; yr <= 40; yr += 10) {
        const x = xScale(yr);
        gridSvg +=
          '<line x1="' + x.toFixed(1) + '" y1="' + pad.top + '" x2="' + x.toFixed(1) + '" y2="' + (pad.top + plotH) + '" stroke="#EFECE2" stroke-width="1"/>' +
          '<text x="' + x.toFixed(1) + '" y="' + (H - 18) + '" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="#6C7D74">Yr ' + yr + '</text>';
      }

      // Carrying capacity K(t) crisp right-angle step line right on the event year
      const kSegs = [];
      pts.forEach((p, idx) => {
        if (idx === 0) {
          kSegs.push('M' + xScale(p.t).toFixed(1) + ',' + yScale(p.k).toFixed(1));
        } else {
          if (p.k !== pts[idx - 1].k) {
            kSegs.push('L' + xScale(p.t).toFixed(1) + ',' + yScale(pts[idx - 1].k).toFixed(1));
          }
          kSegs.push('L' + xScale(p.t).toFixed(1) + ',' + yScale(p.k).toFixed(1));
        }
      });
      const kPath = kSegs.join(' ');
      // Exponential path
      const expPath = pts.map((p, idx) => (idx === 0 ? 'M' : 'L') + xScale(p.t).toFixed(1) + ',' + yScale(p.exp).toFixed(1)).join(' ');
      // Logistic path
      const logPath = pts.map((p, idx) => (idx === 0 ? 'M' : 'L') + xScale(p.t).toFixed(1) + ',' + yScale(p.log).toFixed(1)).join(' ');

      // Event marker at year 18
      let eventMarkerSvg = '';
      if (popEvent !== 'none') {
        const ex = xScale(18);
        const eventLabelMap = {
          drought: 'Yr 18: Drought (K −40%)',
          food: 'Yr 18: New Food (K +50%)',
          disease: 'Yr 18: Disease Crash'
        };
        eventMarkerSvg =
          '<line x1="' + ex.toFixed(1) + '" y1="' + pad.top + '" x2="' + ex.toFixed(1) + '" y2="' + (pad.top + plotH) + '" stroke="#6B4B8C" stroke-width="1.8" stroke-dasharray="5 4"/>' +
          '<rect x="' + (ex - 76).toFixed(1) + '" y="' + (pad.top + 4) + '" width="152" height="22" rx="6" fill="#EFE9F5" stroke="#6B4B8C" stroke-width="1"/>' +
          '<text x="' + ex.toFixed(1) + '" y="' + (pad.top + 19) + '" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="700" fill="#6B4B8C">' + eventLabelMap[popEvent] + '</text>';
      }

      const finalPt = pts[pts.length - 1];
      const finalExpText = finalPt.exp > 999999
        ? (finalPt.exp / 1e6).toFixed(1) + 'M+'
        : Math.round(finalPt.exp).toLocaleString('en-US');

      stage.innerHTML =
        '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Exponential J-curve vs Logistic S-curve population graph">' +
        '<defs><clipPath id="pop-plot-clip"><rect x="' + pad.left + '" y="' + pad.top + '" width="' + plotW + '" height="' + plotH + '"/></clipPath></defs>' +
        gridSvg +
        '<line x1="' + pad.left + '" y1="' + pad.top + '" x2="' + pad.left + '" y2="' + (pad.top + plotH) + '" stroke="#8A9A91" stroke-width="1.5"/>' +
        '<line x1="' + pad.left + '" y1="' + (pad.top + plotH) + '" x2="' + (W - pad.right) + '" y2="' + (pad.top + plotH) + '" stroke="#8A9A91" stroke-width="1.5"/>' +
        '<g clip-path="url(#pop-plot-clip)">' +
        '<path d="' + kPath + '" fill="none" stroke="#C46331" stroke-width="2" stroke-dasharray="7 5"/>' +
        '<path d="' + expPath + '" fill="none" stroke="#2B6D8A" stroke-width="2.5" stroke-dasharray="3 3" opacity="0.88"/>' +
        '<path d="' + logPath + '" fill="none" stroke="#1F4E3D" stroke-width="3.4"/>' +
        '</g>' +
        eventMarkerSvg +
        '<text x="' + (W - pad.right - 4) + '" y="' + (yScale(finalPt.k) - 7).toFixed(1) + '" text-anchor="end" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="#C46331">K = ' + finalPt.k + '</text>' +
        '<text x="18" y="' + (H / 2) + '" text-anchor="middle" transform="rotate(-90 18 ' + (H / 2) + ')" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#4C5D54">Population Size (N)</text>' +
        '<text x="' + (pad.left + plotW / 2) + '" y="' + (H - 3) + '" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#4C5D54">Time (Years)</text>' +
        '</svg>';

      if (titleEl) titleEl.textContent = 'Exponential (J) vs. Logistic (S) Growth';
      if (legendEl) {
        legendEl.innerHTML =
          '<span class="legend-swatch"><i class="swatch-line" style="background:#1F4E3D;"></i> Logistic (S-curve)</span>' +
          '<span class="legend-swatch"><i class="swatch-line" style="background:#2B6D8A;"></i> Exponential (J-curve)</span>' +
          '<span class="legend-swatch"><i class="swatch-dashed"></i> Carrying Capacity (K)</span>';
      }

      const reached90 = pts.find((p) => p.log >= popK * 0.9);
      if (metricsEl) {
        metricsEl.innerHTML =
          '<div class="metric-box"><span class="metric-label">Logistic at Yr 40</span><span class="metric-value">' + Math.round(finalPt.log) + '</span></div>' +
          '<div class="metric-box"><span class="metric-label">Unchecked J-Curve (Yr 40)</span><span class="metric-value" style="color:var(--river);">' + finalExpText + '</span></div>' +
          '<div class="metric-box"><span class="metric-label">Reaches 90% of Initial K</span><span class="metric-value" style="color:var(--amber);">' + (reached90 ? 'Year ' + reached90.t : 'Past Yr 40') + '</span></div>';
      }

      if (commentaryEl) {
        const eventNotes = {
          none: 'Notice how both curves start out almost identical while resources are plentiful, then competition slows the Logistic S-curve smoothly toward K = ' + popK + ' while the unchecked J-curve rockets to ' + finalExpText + '!',
          drought: 'At Year 18, a severe drought cut Carrying Capacity down to K = ' + finalPt.k + '. Because the population suddenly exceeded the new K, births fell below deaths and numbers declined smoothly down to the new sustainable limit.',
          food: 'At Year 18, new habitat/food raised Carrying Capacity to K = ' + finalPt.k + '! Freed from crowding, the logistic curve bends upward into a second S-shaped wave toward the higher ceiling.',
          disease: 'At Year 18, a density-dependent disease outbreak cut the population by 55%. Because the underlying habitat (K = ' + popK + ') remained intact, survivors experienced low competition and rebounded logistically!'
        };
        commentaryEl.innerHTML = '<span class="callout-title">Ecologist\'s Reading</span>' + eventNotes[popEvent];
      }
    } else {
      // Predator-Prey View
      const series = simulatePredPrey(hareRate, lynxHunt);
      const maxVal = Math.max(...series.map((s) => Math.max(s.hares, s.lynx)), 100);
      const yMax = Math.ceil((maxVal * 1.15) / 20) * 20;

      const xScale = (t) => pad.left + (t / 60) * plotW;
      const yScale = (n) => pad.top + plotH - (n / yMax) * plotH;

      let gridSvg = '';
      for (let i = 0; i <= 4; i++) {
        const val = Math.round((yMax / 4) * i);
        const y = pad.top + plotH - (i / 4) * plotH;
        gridSvg +=
          '<line x1="' + pad.left + '" y1="' + y.toFixed(1) + '" x2="' + (W - pad.right) + '" y2="' + y.toFixed(1) + '" stroke="#E7E2D4" stroke-width="1"/>' +
          '<text x="' + (pad.left - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-family="ui-monospace, monospace" font-size="11" fill="#6C7D74">' + val + '</text>';
      }
      for (let yr = 0; yr <= 60; yr += 10) {
        const x = xScale(yr);
        gridSvg +=
          '<line x1="' + x.toFixed(1) + '" y1="' + pad.top + '" x2="' + x.toFixed(1) + '" y2="' + (pad.top + plotH) + '" stroke="#EFECE2" stroke-width="1"/>' +
          '<text x="' + x.toFixed(1) + '" y="' + (H - 18) + '" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="#6C7D74">Yr ' + yr + '</text>';
      }

      const harePath = series.map((p, i) => (i === 0 ? 'M' : 'L') + xScale(p.t).toFixed(1) + ',' + yScale(p.hares).toFixed(1)).join(' ');
      const lynxPath = series.map((p, i) => (i === 0 ? 'M' : 'L') + xScale(p.t).toFixed(1) + ',' + yScale(p.lynx).toFixed(1)).join(' ');

      stage.innerHTML =
        '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Snowshoe Hare and Canada Lynx predator-prey oscillation graph">' +
        gridSvg +
        '<line x1="' + pad.left + '" y1="' + pad.top + '" x2="' + pad.left + '" y2="' + (pad.top + plotH) + '" stroke="#8A9A91" stroke-width="1.5"/>' +
        '<line x1="' + pad.left + '" y1="' + (pad.top + plotH) + '" x2="' + (W - pad.right) + '" y2="' + (pad.top + plotH) + '" stroke="#8A9A91" stroke-width="1.5"/>' +
        '<path d="' + harePath + '" fill="none" stroke="#387B5B" stroke-width="3.2"/>' +
        '<path d="' + lynxPath + '" fill="none" stroke="#C46331" stroke-width="3"/>' +
        '<text x="18" y="' + (H / 2) + '" text-anchor="middle" transform="rotate(-90 18 ' + (H / 2) + ')" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#4C5D54">Relative Population</text>' +
        '<text x="' + (pad.left + plotW / 2) + '" y="' + (H - 3) + '" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#4C5D54">Time (Years)</text>' +
        '</svg>';

      if (titleEl) titleEl.textContent = 'Predator–Prey Boom & Bust (Snowshoe Hare & Canada Lynx)';
      if (legendEl) {
        legendEl.innerHTML =
          '<span class="legend-swatch"><i class="swatch-line" style="background:#387B5B;"></i> Snowshoe Hares (Prey)</span>' +
          '<span class="legend-swatch"><i class="swatch-line" style="background:#C46331;"></i> Canada Lynx (Predator)</span>';
      }

      const maxHares = Math.round(Math.max(...series.map((s) => s.hares)));
      const maxLynx = Math.round(Math.max(...series.map((s) => s.lynx)));
      const minHares = Math.round(Math.min(...series.map((s) => s.hares)));

      if (metricsEl) {
        metricsEl.innerHTML =
          '<div class="metric-box"><span class="metric-label">Peak Hares</span><span class="metric-value">' + maxHares + '</span></div>' +
          '<div class="metric-box"><span class="metric-label">Peak Lynx</span><span class="metric-value" style="color:var(--amber);">' + maxLynx + '</span></div>' +
          '<div class="metric-box"><span class="metric-label">Hare Trough (Low)</span><span class="metric-value" style="color:var(--river);">' + minHares + '</span></div>';
      }

      if (commentaryEl) {
        commentaryEl.innerHTML =
          '<span class="callout-title">Spot the Time Lag!</span>' +
          'Watch every wave carefully: <strong>Hares boom first</strong> (green curve), giving Lynx plenty of food so <strong>Lynx peak a couple of years later</strong> (amber curve). Then heavy hunting crashes the Hares, starving the Lynx so Hares can rebound all over again!';
      }
    }
  }

  document.querySelectorAll('[data-pop-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      popMode = btn.dataset.popMode;
      document.querySelectorAll('[data-pop-mode]').forEach((b) => b.classList.toggle('active', b === btn));
      renderPopulationLab();
    });
  });

  const n0Slider = document.getElementById('pop-n0-slider');
  const rSlider = document.getElementById('pop-r-slider');
  const kSlider = document.getElementById('pop-k-slider');

  if (n0Slider) {
    n0Slider.addEventListener('input', () => {
      popN0 = Number(n0Slider.value);
      document.getElementById('pop-n0-out').textContent = String(popN0);
      renderPopulationLab();
    });
  }
  if (rSlider) {
    rSlider.addEventListener('input', () => {
      popR = Number(rSlider.value);
      document.getElementById('pop-r-out').textContent = popR.toFixed(2);
      renderPopulationLab();
    });
  }
  if (kSlider) {
    kSlider.addEventListener('input', () => {
      popK = Number(kSlider.value);
      document.getElementById('pop-k-out').textContent = String(popK);
      renderPopulationLab();
    });
  }

  document.querySelectorAll('[data-pop-event]').forEach((btn) => {
    btn.addEventListener('click', () => {
      popEvent = btn.dataset.popEvent;
      document.querySelectorAll('[data-pop-event]').forEach((b) => b.classList.toggle('active', b === btn));
      renderPopulationLab();
    });
  });

  const hareSlider = document.getElementById('hare-rate-slider');
  const lynxSlider = document.getElementById('lynx-hunt-slider');
  const ppResetBtn = document.getElementById('predprey-reset-btn');

  if (hareSlider) {
    hareSlider.addEventListener('input', () => {
      hareRate = Number(hareSlider.value);
      document.getElementById('hare-rate-out').textContent = hareRate.toFixed(2);
      renderPopulationLab();
    });
  }
  if (lynxSlider) {
    lynxSlider.addEventListener('input', () => {
      lynxHunt = Number(lynxSlider.value);
      document.getElementById('lynx-hunt-out').textContent = lynxHunt.toFixed(3);
      renderPopulationLab();
    });
  }
  if (ppResetBtn) {
    ppResetBtn.addEventListener('click', () => {
      hareRate = 0.55;
      lynxHunt = 0.022;
      if (hareSlider) hareSlider.value = '0.55';
      if (lynxSlider) lynxSlider.value = '0.022';
      document.getElementById('hare-rate-out').textContent = '0.55';
      document.getElementById('lynx-hunt-out').textContent = '0.022';
      renderPopulationLab();
    });
  }

  /* ==================== TAB 5: YELLOWSTONE FOOD WEB & KEYSTONE CASCADE ==================== */

  const webState = {
    wolves: true,
    beavers: true,
    elk: true
  };

  function computeYellowstoneState(st) {
    // Returns normalized 0..100 health/abundance + plain-English cascade story
    if (st.wolves && st.beavers && st.elk) {
      return {
        badge: 'Balanced Trophic Cascade',
        badgeClass: 'badge badge-sage',
        levels: { wolves: 84, elk: 58, willows: 88, beavers: 86, songbirds: 86, riverbank: 90 },
        headline: 'Healthy Yellowstone (Wolves Reintroduced — 1995+)',
        summary: 'With gray wolves present, elk stay alert and move away from open river valleys instead of overgrazing one spot. Young willows and aspens grow tall again — fueling a top-down cascade of recovery!',
        steps: [
          'Wolves keep elk numbers balanced and prevent heavy browsing along riverbanks.',
          'Willows and aspens grow thick canopies and deep soil-gripping roots.',
          'Beavers find plentiful willow branches to build dams, creating cool wetland ponds.',
          'Songbirds nest in thriving streamside shrubs, and riverbank erosion slows dramatically.'
        ]
      };
    }

    if (!st.wolves && st.beavers && st.elk) {
      return {
        badge: 'Trophic Cascade Collapse!',
        badgeClass: 'badge badge-amber',
        levels: { wolves: 0, elk: 96, willows: 22, beavers: 26, songbirds: 30, riverbank: 28 },
        headline: 'Keystone Removed: The 1926 Yellowstone Cascade',
        summary: 'Removing a single keystone predator (wolves) triggers a domino effect across four levels of the food web — even reshaping the physical riverbank!',
        steps: [
          'Without wolves, elk populations surge and linger heavily along valley streams.',
          'Overbrowsing strips young willow and aspen shoots down to bare stubs (22% health).',
          'Even though beavers weren\'t removed directly, their food and dam-building wood vanishes, causing beaver colonies to crash!',
          'Songbirds lose streamside nesting cover, and without roots or beaver dams, riverbanks erode wider and shallower.'
        ]
      };
    }

    if (st.wolves && !st.beavers && st.elk) {
      return {
        badge: 'Ecosystem Engineer Missing',
        badgeClass: 'badge badge-blue',
        levels: { wolves: 80, elk: 58, willows: 74, beavers: 0, songbirds: 62, riverbank: 46 },
        headline: 'No Beavers: What Happens Without Ecosystem Engineers?',
        summary: 'Wolves still protect willows from elk overbrowsing, yet removing beavers reveals why "ecosystem engineers" matter so much to water and wetlands.',
        steps: [
          'Wolves keep elk balanced, so streamside trees still survive at moderate health.',
          'Without beaver dams, spring snowmelt rushes straight downstream instead of pooling into wetlands.',
          'Fewer wet meadows shrink habitat for aquatic insects, frogs, fish, and streamside songbirds.',
          'Faster, unchecked currents cut deeper into riverbanks and lower the local water table.'
        ]
      };
    }

    if (!st.wolves && !st.beavers && st.elk) {
      return {
        badge: 'Double Collapse (Keystone + Engineer Gone)',
        badgeClass: 'badge badge-amber',
        levels: { wolves: 0, elk: 98, willows: 16, beavers: 0, songbirds: 20, riverbank: 18 },
        headline: 'No Wolves AND No Beavers: Severe Ecosystem Degradation',
        summary: 'With both the apex keystone predator and the wetland engineer missing, unchecked elk browsing strips streamside vegetation to the lowest level.',
        steps: [
          'Elk expand near carrying capacity and heavily browse river valleys.',
          'Young willows and aspens cannot grow past browse height.',
          'No beaver dams + bare roots leave riverbanks exposed to rapid erosion and warmer water.',
          'Songbird diversity plummets without dense streamside thickets.'
        ]
      };
    }

    // Elk removed scenarios (Bottom-Up disruption)
    return {
      badge: 'Bottom-Up Shift (Primary Herbivore Removed)',
      badgeClass: 'badge badge-plum',
      levels: {
        wolves: st.wolves ? 28 : 0,
        elk: 0,
        willows: 96,
        beavers: st.beavers ? 92 : 0,
        songbirds: st.beavers ? 90 : 72,
        riverbank: st.beavers ? 92 : 60
      },
      headline: 'No Elk: Seeing a Bottom-Up Food Web Effect',
      summary: 'Removing a major herbivore shows that food webs push BOTH ways — plants surge upward, while predators that rely heavily on elk struggle from below.',
      steps: [
        st.wolves
          ? 'Wolves lose their primary prey and drop sharply to 28%, forced to rely on smaller or tougher prey like bison and deer.'
          : 'With both wolves and elk gone, large-mammal grazing disappears from valley bottoms.',
        'Freed from elk browsing, willows and aspens grow into ultra-dense thickets (96%).',
        st.beavers
          ? 'Beavers thrive with abundant willow wood, building ponds that boost songbirds and stabilize riverbanks.'
          : 'Without beavers, trees still thrive, though the valley has fewer wetland ponds.'
      ]
    };
  }

  function renderFoodWebLab() {
    const stage = document.getElementById('foodweb-svg-stage');
    const badgeEl = document.getElementById('web-state-badge');
    const barsEl = document.getElementById('foodweb-bars');
    const storyEl = document.getElementById('foodweb-story');
    if (!stage) return;

    const sim = computeYellowstoneState(webState);

    if (badgeEl) {
      badgeEl.textContent = sim.badge;
      badgeEl.className = sim.badgeClass;
    }

    // Sync checkboxes
    const wCb = document.getElementById('toggle-wolves');
    const bCb = document.getElementById('toggle-beavers');
    const eCb = document.getElementById('toggle-elk');
    if (wCb) wCb.checked = webState.wolves;
    if (bCb) bCb.checked = webState.beavers;
    if (eCb) eCb.checked = webState.elk;

    const nodes = [
      { id: 'wolves', label: 'Gray Wolves', status: sim.levels.wolves >= 50 ? 'Keystone Active' : 'Low Prey', x: 350, y: 48, toggleKey: 'wolves', val: sim.levels.wolves },
      { id: 'elk', label: 'Elk', status: sim.levels.elk >= 90 ? 'Overbrowsing!' : 'Balanced', x: 350, y: 146, toggleKey: 'elk', val: sim.levels.elk },
      { id: 'willows', label: 'Willows & Aspens', status: sim.levels.willows >= 65 ? 'Thriving' : 'Overbrowsed', x: 350, y: 246, toggleKey: null, val: sim.levels.willows },
      { id: 'beavers', label: 'Beavers', status: sim.levels.beavers >= 65 ? 'Building Dams' : 'Declining', x: 118, y: 332, toggleKey: 'beavers', val: sim.levels.beavers },
      { id: 'songbirds', label: 'Songbirds', status: sim.levels.songbirds >= 65 ? 'Nesting' : 'Habitat Lost', x: 582, y: 332, toggleKey: null, val: sim.levels.songbirds },
      { id: 'riverbank', label: 'Riverbank Health', status: sim.levels.riverbank >= 65 ? 'Stable Banks' : (sim.levels.riverbank >= 45 ? 'Weakening' : 'Eroding!'), x: 350, y: 404, toggleKey: null, val: sim.levels.riverbank }
    ];

    const edges = [
      { from: 'wolves', to: 'elk', kind: 'check', active: webState.wolves && webState.elk, label: 'hunts & moves' },
      { from: 'elk', to: 'willows', kind: 'check', active: webState.elk, heavy: !webState.wolves && webState.elk, label: !webState.wolves && webState.elk ? 'OVERBROWSES!' : 'browses' },
      { from: 'willows', to: 'beavers', kind: 'support', active: sim.levels.willows >= 45 && webState.beavers, label: 'food & dam wood' },
      { from: 'willows', to: 'songbirds', kind: 'support', active: sim.levels.willows >= 45, label: 'nesting shelter' },
      { from: 'willows', to: 'riverbank', kind: 'support', active: sim.levels.willows >= 45, label: 'deep roots' },
      { from: 'beavers', to: 'riverbank', kind: 'support', active: sim.levels.beavers >= 45, label: 'dams slow water' }
    ];

    const nodeMap = {};
    nodes.forEach((n) => { nodeMap[n.id] = n; });

    let edgesSvg = '';
    edges.forEach((e) => {
      const a = nodeMap[e.from];
      const b = nodeMap[e.to];
      const color = !e.active ? '#BFB8A6' : (e.kind === 'check' ? '#C46331' : '#387B5B');
      const width = e.heavy ? 4.5 : (e.active ? 2.6 : 1.6);
      const dash = e.active ? 'none' : '5 4';
      const marker = !e.active ? 'url(#fw-muted)' : (e.kind === 'check' ? 'url(#fw-amber)' : 'url(#fw-green)');

      // Exact box-boundary intersection (box is 168x48 -> half 84x24) so ALL arrowheads stay clearly visible outside node borders
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const startScale = 1 / Math.max(Math.abs(dx) / 90, Math.abs(dy) / 30, 1e-6);
      const endScale = 1 / Math.max(Math.abs(dx) / 93, Math.abs(dy) / 33, 1e-6);
      const sx = a.x + dx * startScale;
      const sy = a.y + dy * startScale;
      const tx = b.x - dx * endScale;
      const ty = b.y - dy * endScale;
      const mx = (sx + tx) / 2;
      const my = (sy + ty) / 2;

      edgesSvg +=
        '<line x1="' + sx.toFixed(1) + '" y1="' + sy.toFixed(1) + '" x2="' + tx.toFixed(1) + '" y2="' + ty.toFixed(1) +
        '" stroke="' + color + '" stroke-width="' + width + '" stroke-dasharray="' + dash + '" marker-end="' + marker + '"/>' +
        '<rect x="' + (mx - 48).toFixed(1) + '" y="' + (my - 10).toFixed(1) + '" width="96" height="18" rx="9" fill="#FFFDF8" fill-opacity="0.92" stroke="' + color + '" stroke-width="0.9"/>' +
        '<text x="' + mx.toFixed(1) + '" y="' + (my + 3).toFixed(1) + '" text-anchor="middle" font-family="system-ui, sans-serif" font-size="9.5" font-weight="700" fill="' + color + '">' + e.label + '</text>';
    });

    let nodesSvg = '';
    nodes.forEach((n) => {
      const isGone = n.val === 0;
      const isOver = n.id === 'elk' && n.val >= 90;
      const fill = isGone ? '#EFECE2' : (isOver ? '#FBECE3' : (n.val >= 65 ? '#E6F3EC' : '#FAF0E2'));
      const stroke = isGone ? '#ABA495' : (isOver ? '#C46331' : (n.val >= 65 ? '#1F4E3D' : '#C46331'));
      const clickableAttr = n.toggleKey ? ' class="cycle-node-group" data-fw-toggle="' + n.toggleKey + '" tabindex="0" role="button" aria-label="Toggle ' + n.label + '"' : '';

      nodesSvg +=
        '<g' + clickableAttr + '>' +
        '<rect x="' + (n.x - 84) + '" y="' + (n.y - 24) + '" width="168" height="48" rx="14" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (n.toggleKey ? '2.4' : '1.8') + '" stroke-dasharray="' + (isGone ? '5 4' : 'none') + '"/>' +
        '<text x="' + n.x + '" y="' + (n.y - 4) + '" text-anchor="middle" font-family="Georgia, serif" font-size="13" font-weight="700" fill="' + (isGone ? '#7D776A' : '#1E2923') + '">' + n.label + '</text>' +
        '<text x="' + n.x + '" y="' + (n.y + 13) + '" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="' + stroke + '">' +
        (isGone ? 'REMOVED (0%)' : n.val + '% — ' + n.status) +
        '</text>' +
        '</g>';
    });

    stage.innerHTML =
      '<svg viewBox="0 0 700 442" role="img" aria-label="Interactive Yellowstone trophic cascade food web">' +
      '<defs>' +
      '<marker id="fw-green" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1 L9 5 L0 9 z" fill="#387B5B"/></marker>' +
      '<marker id="fw-amber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1 L9 5 L0 9 z" fill="#C46331"/></marker>' +
      '<marker id="fw-muted" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1 L9 5 L0 9 z" fill="#BFB8A6"/></marker>' +
      '</defs>' +
      edgesSvg +
      nodesSvg +
      '</svg>';

    stage.querySelectorAll('[data-fw-toggle]').forEach((g) => {
      const flip = () => {
        const key = g.dataset.fwToggle;
        webState[key] = !webState[key];
        renderFoodWebLab();
      };
      g.addEventListener('click', flip);
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          flip();
        }
      });
    });

    // Animated Population Bars
    if (barsEl) {
      barsEl.innerHTML = nodes.map((n) => {
        const isOver = n.id === 'elk' && n.val >= 90;
        const barColor = n.val === 0 ? '#BDB7A8' : (isOver ? '#C46331' : (n.val >= 65 ? '#387B5B' : '#D48A3B'));
        const statusTag = n.val === 0 ? 'Absent' : (isOver ? 'Overpopulated!' : (n.val >= 70 ? 'Thriving' : (n.val >= 45 ? 'Moderate' : 'Struggling')));
        return (
          '<div class="web-bar-row">' +
          '<div class="web-bar-meta"><span>' + n.label + '</span><span class="mono-val" style="color:' + barColor + ';">' + n.val + '% (' + statusTag + ')</span></div>' +
          '<div class="web-bar-track"><div class="web-bar-fill" style="width:' + n.val + '%; background-color:' + barColor + ';"></div></div>' +
          '</div>'
        );
      }).join('');
    }

    // Plain-English Cascade Story
    if (storyEl) {
      storyEl.innerHTML =
        '<h3>' + sim.headline + '</h3>' +
        '<p class="calm-text">' + sim.summary + '</p>' +
        '<ol class="cascade-steps">' +
        sim.steps.map((s) => '<li>' + s + '</li>').join('') +
        '</ol>' +
        '<p class="field-hint" style="margin-top:0.75rem;"><strong>Real-Science Nuance:</strong> In real Yellowstone, bears, cougars, climate shifts, and hunting outside the park also influenced elk alongside wolves — real ecosystems always have multiple interwoven threads!</p>';
    }
  }

  ['wolves', 'beavers', 'elk'].forEach((key) => {
    const cb = document.getElementById('toggle-' + key);
    if (cb) {
      cb.addEventListener('change', () => {
        webState[key] = cb.checked;
        renderFoodWebLab();
      });
    }
  });

  document.querySelectorAll('[data-web-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = btn.dataset.webPreset;
      if (p === 'healthy') { webState.wolves = true; webState.beavers = true; webState.elk = true; }
      if (p === 'no-wolves') { webState.wolves = false; webState.beavers = true; webState.elk = true; }
      if (p === 'no-beavers') { webState.wolves = true; webState.beavers = false; webState.elk = true; }
      renderFoodWebLab();
    });
  });

  /* ==================== TAB 6: BIOME BUILDER & AQUATIC ZONES ==================== */

  let biomeMode = 'terrestrial';
  let biomeTemp = 14;
  let biomePrecip = 1200;
  let oceanDepth = 50;

  const BIOME_CATALOG = {
    tundra: {
      name: 'Arctic / Alpine Tundra',
      color: '#7EA6B8',
      fill: '#D8EAF1',
      climate: 'Freezing winters, brief cool summers, and low precipitation.',
      soil: 'Arctic tundra sits over continuous permafrost (permanently frozen subsoil) that blocks deep tree roots and slows decay; alpine tundra has rocky, windswept slopes.',
      plants: 'Low mosses, lichens, sedges, and dwarf shrubs that hug the ground out of icy winds.',
      animals: 'Arctic foxes, caribou, and snowy owls with thick insulation, white winter camouflage, or migration.',
      example: 'Northern Alaska, Siberia, Canadian Arctic'
    },
    taiga: {
      name: 'Taiga (Boreal Forest)',
      color: '#2F6353',
      fill: '#CBE0D7',
      climate: 'Long snowy winters and short, mild, moist summers.',
      soil: 'Acidic, nutrient-poor soil because cold temperatures slow needle decomposition.',
      plants: 'Cone-shaped evergreens (spruce, fir, pine) with waxy needles that shed heavy snow and conserve water.',
      animals: 'Moose, snowshoe hares, Canada lynx, and wolves adapted to deep snow and winter food scarcity.',
      example: 'Canada, Scandinavia, Northern Russia'
    },
    desert: {
      name: 'Desert (Hot or Cold)',
      color: '#C88D48',
      fill: '#F7E7CE',
      climate: 'Extremely low rainfall (<350–450 mm/yr) with big swings between daytime heat and nighttime chill.',
      soil: 'Sandy or rocky, low in organic humus, often rich in surface minerals.',
      plants: 'Cacti and succulents with waxy cuticles, spines instead of wide leaves, and water-storing stems.',
      animals: 'Nocturnal kangaroo rats, fennec foxes, and reptiles that dodge midday heat and conserve every drop of water.',
      example: 'Sahara, Sonoran Desert, Gobi Desert'
    },
    grassland: {
      name: 'Temperate Grassland (Prairie)',
      color: '#9BA042',
      fill: '#ECEECA',
      climate: 'Moderate seasonal rainfall — too dry for dense forests, too wet for deserts; hot summers & cold winters.',
      soil: 'Earth\'s deepest, most fertile dark topsoil — built by centuries of dense decaying grass roots!',
      plants: 'Deep-rooted prairie grasses that regrow rapidly from underground bases after grazing or natural wildfires.',
      animals: 'Bison, pronghorn, prairie dogs, and burrowing owls built for speed, herding, or underground shelter.',
      example: 'North American Great Plains, Eurasian Steppe'
    },
    chaparral: {
      name: 'Chaparral (Mediterranean Shrubland)',
      color: '#A56D46',
      fill: '#F0DFD0',
      climate: 'Hot, bone-dry summers paired with mild, rainy winters near mid-latitude coasts.',
      soil: 'Thin, rocky, nutrient-poor hillside soils.',
      plants: 'Tough, leathery-leafed evergreen shrubs (manzanita, sage, olive) with fire-resistant roots or fire-triggered seeds.',
      animals: 'Jackrabbits, coyotes, lizards, and scrub jays that tolerate summer drought.',
      example: 'Coastal California, Mediterranean Basin, Central Chile'
    },
    tempForest: {
      name: 'Temperate Forest',
      color: '#3B7D55',
      fill: '#D3EAD9',
      climate: 'Four distinct seasons with generous year-round rain or snow (high rain >2,200 mm creates Temperate Rainforest!).',
      soil: 'Rich, moist brown soil replenished every autumn by decomposing leaf litter.',
      plants: 'Broadleaf deciduous trees (oaks, maples, beeches) drop leaves in winter to prevent freezing and water loss.',
      animals: 'Black bears, white-tailed deer, squirrels, woodpeckers, and salamanders using hibernation, migration, or food caches.',
      example: 'Eastern U.S. Appalachians, Western Europe, Pacific Northwest'
    },
    savanna: {
      name: 'Tropical Savanna',
      color: '#C79B3B',
      fill: '#F5E9C4',
      climate: 'Warm year-round with dramatic alternating wet monsoon seasons and long dry seasons.',
      soil: 'Porous sandy/clay soil with seasonal pulses of fertility.',
      plants: 'Tall drought-tolerant grasses dotted with scattered fire-hardy acacia and baobab trees.',
      animals: 'Elephants, giraffes, zebras, and lions adapted for long dry-season migrations across open plains.',
      example: 'East African Serengeti, Northern Australia, Brazilian Cerrado'
    },
    rainforest: {
      name: 'Tropical Rainforest',
      color: '#1A5E42',
      fill: '#BCE2CE',
      climate: 'Warm (20–30°C) and soaked with heavy rain (>1,600 mm/yr) every season — no true winter.',
      soil: 'Surprisingly thin and nutrient-poor! Heat and rain recycle fallen leaves instantly back into living plants.',
      plants: 'Layered towering canopy trees, buttress roots, drip-tip leaves, climbing vines, and air-growing epiphytes.',
      animals: 'Over half of Earth\'s land species — jaguars, tree frogs, macaws, leafcutter ants, and sloths.',
      example: 'Amazon Basin, Congo Basin, Southeast Asia'
    }
  };

  function classifyBiome(temp, precip) {
    if (temp < -2) {
      return {
        key: 'tundra',
        note: precip > 1100 ? 'Note: Cold sub-zero air holds very little moisture on Earth, so extreme freezing precipitation mainly forms glaciers & polar ice sheets!' : ''
      };
    }
    if (temp < 5) {
      if (precip < 350) return { key: 'desert', note: 'Variant: Cold High-Latitude Desert (e.g., Gobi).' };
      return {
        key: 'taiga',
        note: precip > 2200 ? 'Note: Ultra-wet cool climates occur along subalpine or misty northern coasts.' : ''
      };
    }
    if (temp < 20) {
      if (precip < 350) return { key: 'desert', note: 'Variant: Temperate Rain-Shadow Desert (e.g., Great Basin).' };
      if (precip < 800) {
        if (temp >= 14 && precip < 620) return { key: 'chaparral', note: '' };
        return { key: 'grassland', note: '' };
      }
      return {
        key: 'tempForest',
        note: precip >= 2200 ? 'Variant: Lush Temperate Rainforest (like Washington\'s Olympic Peninsula)!' : ''
      };
    }
    // temp >= 20
    if (precip < 450) return { key: 'desert', note: 'Variant: Hot Subtropical Desert (e.g., Sahara / Sonoran).' };
    if (precip < 1600) return { key: 'savanna', note: '' };
    return { key: 'rainforest', note: '' };
  }

  const BIOME_PRESETS = [
    { label: 'Arctic Tundra', temp: -10, precip: 250 },
    { label: 'Boreal Taiga', temp: 1, precip: 700 },
    { label: 'Sahara Desert', temp: 26, precip: 150 },
    { label: 'Kansas Prairie', temp: 11, precip: 600 },
    { label: 'Chaparral', temp: 17, precip: 480 },
    { label: 'Temperate Forest', temp: 13, precip: 1300 },
    { label: 'Serengeti Savanna', temp: 24, precip: 950 },
    { label: 'Amazon Rainforest', temp: 27, precip: 2700 }
  ];

  function renderBiomePresets() {
    const wrap = document.getElementById('biome-preset-chips');
    if (!wrap) return;
    wrap.innerHTML = BIOME_PRESETS.map((p, idx) => (
      '<button type="button" class="mini-chip" data-bp-idx="' + idx + '">' + p.label + '</button>'
    )).join('');
    wrap.querySelectorAll('.mini-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = BIOME_PRESETS[Number(btn.dataset.bpIdx)];
        biomeTemp = p.temp;
        biomePrecip = p.precip;
        syncBiomeSliders();
        renderBiomeLab();
      });
    });
  }

  function syncBiomeSliders() {
    const tSlider = document.getElementById('biome-temp-slider');
    const pSlider = document.getElementById('biome-precip-slider');
    const tOut = document.getElementById('biome-temp-out');
    const pOut = document.getElementById('biome-precip-out');
    if (tSlider) tSlider.value = String(biomeTemp);
    if (pSlider) pSlider.value = String(biomePrecip);
    const fVal = Math.round((biomeTemp * 9) / 5 + 32);
    const inVal = Math.round(biomePrecip / 25.4);
    if (tOut) tOut.textContent = biomeTemp + '°C (' + fVal + '°F)';
    if (pOut) pOut.textContent = biomePrecip.toLocaleString('en-US') + ' mm (' + inVal + ' in)';
  }

  function renderBiomeLab() {
    const terrView = document.getElementById('biome-terrestrial-view');
    const aqView = document.getElementById('biome-aquatic-view');
    if (terrView) terrView.hidden = biomeMode !== 'terrestrial';
    if (aqView) aqView.hidden = biomeMode !== 'aquatic';

    if (biomeMode === 'terrestrial') {
      renderWhittakerPlot();
    } else {
      renderAquaticExplorer();
    }
  }

  function renderWhittakerPlot() {
    const stage = document.getElementById('whittaker-svg-stage');
    const card = document.getElementById('biome-result-card');
    if (!stage || !card) return;

    const W = 700, H = 370;
    const pad = { top: 24, right: 24, bottom: 48, left: 66 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const tempToX = (t) => pad.left + ((t - (-15)) / 45) * plotW;
    const precipToY = (p) => pad.top + plotH - (p / 3500) * plotH;

    function rectPoly(t1, t2, p1, p2) {
      const x1 = tempToX(t1).toFixed(1), x2 = tempToX(t2).toFixed(1);
      const y1 = precipToY(p1).toFixed(1), y2 = precipToY(p2).toFixed(1);
      return x1 + ',' + y1 + ' ' + x2 + ',' + y1 + ' ' + x2 + ',' + y2 + ' ' + x1 + ',' + y2;
    }

    // Exact geometric match with classifyBiome(temp, precip)!
    const regions = [
      { key: 'tundra', pts: rectPoly(-15, -2, 0, 3500), lx: -8.5, ly: 550, label: 'Tundra' },
      { key: 'taiga', pts: rectPoly(-2, 5, 350, 3500), lx: 1.5, ly: 1200, label: 'Taiga' },
      { key: 'desert', pts: rectPoly(-2, 20, 0, 350), lx: 9, ly: 175, label: 'Cold/Temp Desert' },
      { key: 'desert', pts: rectPoly(20, 30, 0, 450), lx: 25, ly: 220, label: 'Hot Desert' },
      { key: 'grassland', pts: rectPoly(5, 14, 350, 800), lx: 9.5, ly: 575, label: 'Grassland' },
      { key: 'grassland', pts: rectPoly(14, 20, 620, 800), lx: 17, ly: 710, label: '' },
      { key: 'chaparral', pts: rectPoly(14, 20, 350, 620), lx: 17, ly: 485, label: 'Chaparral' },
      { key: 'tempForest', pts: rectPoly(5, 20, 800, 3500), lx: 12.5, ly: 1850, label: 'Temperate Forest' },
      { key: 'savanna', pts: rectPoly(20, 30, 450, 1600), lx: 25, ly: 1020, label: 'Tropical Savanna' },
      { key: 'rainforest', pts: rectPoly(20, 30, 1600, 3500), lx: 25, ly: 2550, label: 'Tropical Rainforest' }
    ];

    const res = classifyBiome(biomeTemp, biomePrecip);
    const bInfo = BIOME_CATALOG[res.key];

    let regionsSvg = '';
    regions.forEach((r) => {
      const cat = BIOME_CATALOG[r.key];
      const isHit = r.key === res.key;
      regionsSvg +=
        '<polygon points="' + r.pts + '" fill="' + cat.fill + '" stroke="' + (isHit ? cat.color : '#FFFDF8') +
        '" stroke-width="' + (isHit ? '2.2' : '1.2') + '"/>';
    });

    // Subtle hatched note over rare freezing+ultra-wet corner
    regionsSvg +=
      '<polygon points="' + rectPoly(-15, -2, 1100, 3500) + '" fill="url(#ice-hatch)" opacity="0.55"/>' +
      '<text x="' + tempToX(-8.5).toFixed(1) + '" y="' + precipToY(2300).toFixed(1) + '" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" font-style="italic" fill="#5A7280">Polar Ice Edge</text>';

    // Labels on regions
    regions.forEach((r) => {
      if (!r.label) return;
      const cat = BIOME_CATALOG[r.key];
      regionsSvg +=
        '<text x="' + tempToX(r.lx).toFixed(1) + '" y="' + precipToY(r.ly).toFixed(1) +
        '" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="' + cat.color + '">' + r.label + '</text>';
    });

    // Axes ticks
    let axesSvg = '';
    [-15, -10, -5, 0, 5, 10, 15, 20, 25, 30].forEach((t) => {
      const x = tempToX(t);
      axesSvg +=
        '<line x1="' + x.toFixed(1) + '" y1="' + (pad.top + plotH) + '" x2="' + x.toFixed(1) + '" y2="' + (pad.top + plotH + 5) + '" stroke="#5C6B62" stroke-width="1.2"/>' +
        '<text x="' + x.toFixed(1) + '" y="' + (pad.top + plotH + 18) + '" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" fill="#5C6B62">' + t + '°</text>';
    });
    [0, 500, 1000, 1500, 2000, 2500, 3000, 3500].forEach((p) => {
      const y = precipToY(p);
      axesSvg +=
        '<line x1="' + (pad.left - 5) + '" y1="' + y.toFixed(1) + '" x2="' + pad.left + '" y2="' + y.toFixed(1) + '" stroke="#5C6B62" stroke-width="1.2"/>' +
        '<text x="' + (pad.left - 9) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="ui-monospace, monospace" font-size="10.5" fill="#5C6B62">' + p + '</text>';
    });

    const px = tempToX(biomeTemp);
    const py = precipToY(biomePrecip);

    stage.innerHTML =
      '<svg id="whittaker-svg" viewBox="0 0 ' + W + ' ' + H + '" style="cursor:crosshair;" role="img" aria-label="Interactive Whittaker climate to biome plot">' +
      '<defs>' +
      '<pattern id="ice-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<line x1="0" y1="0" x2="0" y2="8" stroke="#8FB1C2" stroke-width="2"/>' +
      '</pattern>' +
      '</defs>' +
      regionsSvg +
      '<rect x="' + pad.left + '" y="' + pad.top + '" width="' + plotW + '" height="' + plotH + '" fill="none" stroke="#5C6B62" stroke-width="1.5"/>' +
      axesSvg +
      '<line x1="' + px.toFixed(1) + '" y1="' + pad.top + '" x2="' + px.toFixed(1) + '" y2="' + (pad.top + plotH) + '" stroke="#1E2923" stroke-width="1" stroke-dasharray="3 3" opacity="0.45"/>' +
      '<line x1="' + pad.left + '" y1="' + py.toFixed(1) + '" x2="' + (pad.left + plotW) + '" y2="' + py.toFixed(1) + '" stroke="#1E2923" stroke-width="1" stroke-dasharray="3 3" opacity="0.45"/>' +
      '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="11" fill="#C46331" fill-opacity="0.25"/>' +
      '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="6" fill="#C46331" stroke="#FFFDF8" stroke-width="2.2"/>' +
      '<text x="' + (pad.left + plotW / 2) + '" y="' + (H - 6) + '" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#4C5D54">Mean Annual Temperature (°C)</text>' +
      '<text x="16" y="' + (pad.top + plotH / 2) + '" text-anchor="middle" transform="rotate(-90 16 ' + (pad.top + plotH / 2) + ')" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#4C5D54">Annual Precipitation (mm)</text>' +
      '</svg>';

    const svgEl = document.getElementById('whittaker-svg');
    if (svgEl) {
      svgEl.addEventListener('click', (e) => {
        const rect = svgEl.getBoundingClientRect();
        const svgX = ((e.clientX - rect.left) / rect.width) * W;
        const svgY = ((e.clientY - rect.top) / rect.height) * H;
        const t = Math.round(-15 + ((svgX - pad.left) / plotW) * 45);
        const p = Math.round((((pad.top + plotH - svgY) / plotH) * 3500) / 50) * 50;
        biomeTemp = Math.max(-15, Math.min(30, t));
        biomePrecip = Math.max(100, Math.min(3500, p));
        syncBiomeSliders();
        renderBiomeLab();
      });
    }

    card.style.borderTopColor = bInfo.color;
    card.innerHTML =
      '<div class="biome-title-row">' +
      '<div>' +
      '<span class="eyebrow" style="color:' + bInfo.color + ';">Emerging Terrestrial Biome</span>' +
      '<h3>' + bInfo.name + '</h3>' +
      '</div>' +
      '<span class="badge" style="background:' + bInfo.fill + '; color:' + bInfo.color + ';">' + biomeTemp + '°C • ' + biomePrecip + ' mm</span>' +
      '</div>' +
      '<p class="calm-text">' + bInfo.climate + '</p>' +
      (res.note ? '<div class="callout callout-breath" style="margin-top:0.65rem; padding:0.6rem 0.8rem; font-size:0.84rem;">' + res.note + '</div>' : '') +
      '<div class="biome-fact-grid">' +
      '<div class="biome-fact-item"><strong>Soil Quality</strong>' + bInfo.soil + '</div>' +
      '<div class="biome-fact-item"><strong>Signature Plant Adaptations</strong>' + bInfo.plants + '</div>' +
      '<div class="biome-fact-item"><strong>Signature Animal Adaptations</strong>' + bInfo.animals + '</div>' +
      '<div class="biome-fact-item"><strong>Where on Earth</strong>' + bInfo.example + '</div>' +
      '</div>';
  }

  const OCEAN_ZONES = [
    {
      id: 'photic', name: 'Sunlight / Photic Zone (Epipelagic & Coral Reefs)',
      min: 0, max: 200, y1: 30, y2: 112, fill: '#4E9BB9',
      light: '100% → 1% Sunlight', lightShort: '100% → 1%', temp: '18°C to 26°C', energy: 'Photosynthesis',
      desc: 'Sunlight penetrates roughly the top 200 meters, fueling ocean phytoplankton, kelp forests, and coral reefs. Even though this sunlit layer is thin, it powers almost all open-ocean food webs!',
      life: 'Phytoplankton, corals, sea turtles, tuna, kelp, and dolphins.'
    },
    {
      id: 'twilight', name: 'Twilight Zone (Mesopelagic)',
      min: 201, max: 1000, y1: 112, y2: 194, fill: '#2B688A',
      light: '<1% Faint Blue Glow', lightShort: '<1% Glow', temp: '4°C to 15°C (Thermocline)', energy: 'Marine Snow',
      desc: 'Too dim for photosynthesis! Temperature plunges steeply across the thermocline. Millions of fish and shrimp migrate upward at night to feed under cover of darkness.',
      life: 'Bioluminescent lanternfish, hatchetfish, glass squids, and sperm whales diving to hunt.'
    },
    {
      id: 'midnight', name: 'Midnight Zone (Bathypelagic — Aphotic)',
      min: 1001, max: 3500, y1: 194, y2: 278, fill: '#193E59',
      light: '0% Pitch Dark', lightShort: '0% (Dark)', temp: '2°C to 4°C', energy: 'Marine Snow & Predation',
      desc: 'Zero sunlight ever reaches here, and crushing water pressure exceeds 100–350 atmospheres. The only light comes from living bioluminescence used to lure prey or startle predators.',
      life: 'Anglerfish, giant squid, vampire squid, and deep-sea jellyfish.'
    },
    {
      id: 'abyssal', name: 'Abyssal Floor & Hydrothermal Vents',
      min: 3501, max: 4200, y1: 278, y2: 352, fill: '#0E2436',
      light: '0% Pitch Dark', lightShort: '0% (Dark)', temp: '1–2°C (350°C at Vents!)', energy: 'Chemosynthesis!',
      desc: 'Most of the abyssal plain is freezing mud fed by sinking marine snow — EXCEPT at volcanic hydrothermal vents, where bacteria convert toxic hydrogen sulfide into food via chemosynthesis!',
      life: 'Giant red tube worms, vent shrimp, blind crabs, and sea cucumbers.'
    }
  ];

  const FRESHWATER_INFO = {
    wetlands: '<strong>Wetlands (Marshes, Swamps & Bogs)</strong> are Earth\'s kidneys and giant sponges: they soak up floodwaters, trap sediment, filter excess nitrogen, and shelter extraordinary amphibian and bird biodiversity.',
    estuaries: '<strong>Estuaries & Mangroves</strong> occur where freshwater rivers meet the salty sea. Nutrient-rich tidal waters make them the "nurseries of the ocean" where baby fish, crabs, and shrimp grow safely.',
    lakes: '<strong>Lakes & Seasonal Turnover:</strong> In spring and autumn, cooling/warming surface water matches deep water density and mixes top-to-bottom — carrying fresh oxygen down and deep nutrients back up!',
    rivers: '<strong>Rivers & Streams</strong> change from headwaters (cold, clear, fast, high dissolved oxygen) to broad downstream deltas (warmer, slower, sediment-rich, supporting catfish and reeds).'
  };

  function renderAquaticExplorer() {
    const stage = document.getElementById('aquatic-svg-stage');
    const detail = document.getElementById('aquatic-detail-card');
    const badge = document.getElementById('aquatic-depth-badge');
    if (!stage || !detail) return;

    const zone = OCEAN_ZONES.find((z) => oceanDepth >= z.min && oceanDepth <= z.max) || OCEAN_ZONES[0];
    const pressureAtm = Math.round(1 + oceanDepth / 10);

    if (badge) badge.textContent = 'Depth: ' + oceanDepth.toLocaleString('en-US') + ' m';

    // Map depth linearly inside its visual band so the submersible aligns accurately
    const frac = (oceanDepth - zone.min) / Math.max(1, zone.max - zone.min);
    const subY = zone.y1 + 14 + frac * (zone.y2 - zone.y1 - 28);

    let bandsSvg = '';
    OCEAN_ZONES.forEach((z) => {
      const isHit = z.id === zone.id;
      const snapMid = Math.round(((z.min + z.max) / 2) / 25) * 25;
      bandsSvg +=
        '<g class="cycle-node-group" data-aq-depth="' + snapMid + '">' +
        '<rect x="16" y="' + z.y1 + '" width="668" height="' + (z.y2 - z.y1) + '" fill="' + z.fill + '" stroke="' + (isHit ? '#F6D57A' : 'rgba(255,255,255,0.22)') + '" stroke-width="' + (isHit ? '3' : '1') + '"/>' +
        '<text x="34" y="' + (z.y1 + 26) + '" font-family="Georgia, serif" font-size="14" font-weight="700" fill="#FFFFFF">' + z.name + '</text>' +
        '<text x="34" y="' + (z.y1 + 46) + '" font-family="ui-monospace, monospace" font-size="11.5" fill="#D4EBF5">' + z.min + '–' + z.max + ' m • ' + z.light + '</text>' +
        '<text x="664" y="' + (z.y1 + 36) + '" text-anchor="end" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#F6D57A">' + z.energy + '</text>' +
        '</g>';
    });

    // Cute research submersible icon positioned in clear open water across all 4 zones
    const subSvg =
      '<g transform="translate(445,' + subY.toFixed(1) + ')" aria-hidden="true">' +
      '<ellipse cx="0" cy="0" rx="22" ry="12" fill="#F6C94C" stroke="#1E2923" stroke-width="2"/>' +
      '<rect x="-6" y="-17" width="12" height="7" rx="3" fill="#F6C94C" stroke="#1E2923" stroke-width="1.8"/>' +
      '<circle cx="-7" cy="0" r="5" fill="#DDF3FA" stroke="#1E2923" stroke-width="1.5"/>' +
      '<polygon points="22,-4 31,-9 31,9 22,4" fill="#C46331" stroke="#1E2923" stroke-width="1.5"/>' +
      '</g>';

    stage.innerHTML =
      '<svg viewBox="0 0 700 368" role="img" aria-label="Interactive ocean depth and light zones explorer">' +
      '<rect x="16" y="8" width="668" height="22" fill="#DFF0F7"/>' +
      '<text x="350" y="23" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="#2B6D8A">OCEAN SURFACE (0 m — Sunlight &amp; Oxygen Exchange)</text>' +
      bandsSvg +
      subSvg +
      '</svg>';

    stage.querySelectorAll('[data-aq-depth]').forEach((g) => {
      g.addEventListener('click', () => {
        oceanDepth = Number(g.dataset.aqDepth);
        const s = document.getElementById('ocean-depth-slider');
        const o = document.getElementById('ocean-depth-out');
        if (s) s.value = String(oceanDepth);
        if (o) o.textContent = oceanDepth.toLocaleString('en-US') + ' m';
        renderAquaticExplorer();
      });
    });

    detail.innerHTML =
      '<span class="eyebrow" style="color:var(--river);">Current Ocean Zone</span>' +
      '<h3>' + zone.name + '</h3>' +
      '<div class="aquatic-gauge-grid">' +
      '<div class="aquatic-gauge"><span>Sunlight</span><strong>' + zone.lightShort + '</strong></div>' +
      '<div class="aquatic-gauge"><span>Pressure</span><strong>' + pressureAtm + ' atm</strong></div>' +
      '<div class="aquatic-gauge"><span>Energy Base</span><strong>' + zone.energy + '</strong></div>' +
      '</div>' +
      '<p class="calm-text">' + zone.desc + '</p>' +
      '<div class="biome-fact-item" style="margin-top:0.85rem;"><strong>Temperature</strong>' + zone.temp + '</div>' +
      '<div class="biome-fact-item" style="margin-top:0.55rem;"><strong>Signature Organisms</strong>' + zone.life + '</div>';
  }

  document.querySelectorAll('[data-biome-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      biomeMode = btn.dataset.biomeMode;
      document.querySelectorAll('[data-biome-mode]').forEach((b) => b.classList.toggle('active', b === btn));
      renderBiomeLab();
    });
  });

  const tempSlider = document.getElementById('biome-temp-slider');
  const precipSlider = document.getElementById('biome-precip-slider');
  if (tempSlider) {
    tempSlider.addEventListener('input', () => {
      biomeTemp = Number(tempSlider.value);
      syncBiomeSliders();
      renderBiomeLab();
    });
  }
  if (precipSlider) {
    precipSlider.addEventListener('input', () => {
      biomePrecip = Number(precipSlider.value);
      syncBiomeSliders();
      renderBiomeLab();
    });
  }

  const depthSlider = document.getElementById('ocean-depth-slider');
  const depthOut = document.getElementById('ocean-depth-out');
  if (depthSlider) {
    depthSlider.addEventListener('input', () => {
      oceanDepth = Number(depthSlider.value);
      if (depthOut) depthOut.textContent = oceanDepth.toLocaleString('en-US') + ' m';
      renderAquaticExplorer();
    });
  }

  const freshwaterNote = document.getElementById('freshwater-note');
  if (freshwaterNote) freshwaterNote.innerHTML = FRESHWATER_INFO.wetlands;
  document.querySelectorAll('[data-fresh]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-fresh]').forEach((b) => b.classList.toggle('active', b === btn));
      if (freshwaterNote) freshwaterNote.innerHTML = FRESHWATER_INFO[btn.dataset.fresh];
    });
  });

  /* ==================== TAB 7: 32 FLASHCARDS & 16-QUESTION QUIZ ==================== */

  const FLASHCARDS = [
    // Module 1 (4 cards)
    { id: 'm1-1', module: 1, term: 'Ecology', prompt: 'What does the word mean, and what does it study?', answer: 'From Greek oikos ("house") + logos ("study"): the science of how living organisms interact with one another and with their non-living physical environment.', hook: 'Memory hook: Ecology is the study of nature\'s shared house!' },
    { id: 'm1-2', module: 1, term: '6 Levels of Organization', prompt: 'Name the 6 ecological scales from smallest to largest.', answer: 'Organism → Population → Community → Ecosystem → Biome → Biosphere.', hook: 'Memory hook: "Only Pandas Can Eat Bamboo Branches!"' },
    { id: 'm1-3', module: 1, term: 'Habitat vs. Niche', prompt: 'How is an organism\'s habitat different from its niche?', answer: 'A habitat is WHERE an organism lives (its address). A niche is HOW it makes a living (its job — diet, schedule, tolerance limits, and interactions).', hook: 'Memory hook: Habitat = Address, Niche = Profession.' },
    { id: 'm1-4', module: 1, term: 'Liebig\'s Law of the Minimum', prompt: 'What controls an organism\'s or population\'s growth when multiple resources exist?', answer: 'Growth is limited by whichever single essential resource (limiting factor) is scarcest relative to need — even if every other resource is abundant.', hook: 'Memory hook: A wooden barrel only holds water up to its shortest stave.' },

    // Module 2 (4 cards)
    { id: 'm2-1', module: 2, term: 'Photosynthesis vs. Chemosynthesis', prompt: 'How can deep-sea hydrothermal vent ecosystems survive with zero sunlight?', answer: 'Deep-sea vent bacteria are chemosynthetic producers: instead of sunlight, they use chemical energy from compounds like hydrogen sulfide to build food.', hook: 'Memory hook: Photo = light; Chemo = chemical energy!' },
    { id: 'm2-2', module: 2, term: 'The 10% Rule', prompt: 'Roughly how much energy passes from one trophic level to the next?', answer: 'Only about 10% of stored energy moves up to the next trophic level; ~90% is spent on living processes and exits as heat — limiting food chains to ~4–5 levels.', hook: 'Memory hook: Drop one zero each time you climb a pyramid step!' },
    { id: 'm2-3', module: 2, term: 'Inverted Pyramids', prompt: 'Can an ecological pyramid ever be upside-down?', answer: 'Biomass and Numbers pyramids can invert (e.g., 1 oak tree feeding 10,000 caterpillars, or fast-multiplying ocean phytoplankton). An Energy pyramid NEVER inverts!', hook: 'Memory hook: Energy ALWAYS shrinks going up.' },
    { id: 'm2-4', module: 2, term: 'Bioaccumulation vs. Biomagnification', prompt: 'What is the difference between these two toxin terms?', answer: 'Bioaccumulation is toxin buildup inside ONE organism over its life. Biomagnification is toxin concentration multiplying UP trophic levels from prey to apex predators.', hook: 'Memory hook: Accumulate = inside one body; Magnify = up the whole food chain.' },

    // Module 3 (4 cards)
    { id: 'm3-1', module: 3, term: 'Energy vs. Matter Core Law', prompt: 'What is the fundamental difference between how energy and matter move in nature?', answer: 'Energy flows ONE-WAY through ecosystems and exits as heat. Matter (atoms of water, carbon, nitrogen, phosphorus) CYCLES forever.', hook: 'Memory hook: Energy is a one-way river; Matter is a Ferris wheel.' },
    { id: 'm3-2', module: 3, term: 'Transpiration', prompt: 'How do forests pump water back into the sky?', answer: 'Plant roots absorb soil water, pull it upward, and release water vapor through microscopic leaf pores (stomata) into the atmosphere.', hook: 'Memory hook: Transpiration is trees gently "exhaling" clouds.' },
    { id: 'm3-3', module: 3, term: 'Plants & Cellular Respiration', prompt: 'Do plants release carbon dioxide (CO₂), or only absorb it?', answer: 'Plants do BOTH photosynthesis (absorbing CO₂ in light) AND cellular respiration (breaking sugars and releasing CO₂ 24/7 to power their cells)!', hook: 'Memory hook: Every living cell respires — plants included.' },
    { id: 'm3-4', module: 3, term: 'Nitrogen Fixation & Phosphorus', prompt: 'Why can\'t plants use N₂ air directly, and what makes Phosphorus unique?', answer: 'Specialized nitrogen-fixing bacteria convert N₂ gas into ammonia/ammonium (and lightning forms nitrates in rain) so plants can absorb it. Phosphorus is unique because it has NO major atmospheric gas phase — it cycles through rock, soil, water, and life.', hook: 'Memory hook: Bacteria & lightning unlock Nitrogen; Rocks hold Phosphorus.' },

    // Module 4 (4 cards)
    { id: 'm4-1', module: 4, term: 'Dispersion Patterns', prompt: 'What are the 3 spatial patterns populations form in nature?', answer: 'Clumped (fish schools, herds around water — most common!), Uniform (territorial nesting birds, creosote bushes), and Random (wind-blown dandelion seeds).', hook: 'Memory hook: Clumped = resources/safety; Uniform = personal space!' },
    { id: 'm4-2', module: 4, term: 'Exponential (J) vs. Logistic (S) & K', prompt: 'When does a J-curve bend into an S-curve?', answer: 'Exponential J-growth occurs with unlimited resources. Real-world limits slow growth into a Logistic S-curve that levels off near Carrying Capacity (K).', hook: 'Memory hook: J = Jump unchecked; S = Slow down near K.' },
    { id: 'm4-3', module: 4, term: 'Density-Dependent vs. Independent', prompt: 'How do these two types of limiting factors differ?', answer: 'Density-dependent factors (disease, competition, predation) hit harder in crowded populations. Density-independent factors (wildfires, droughts, frosts) strike regardless of crowd size.', hook: 'Memory hook: Crowding amplifies disease; a hurricane hits everyone alike.' },
    { id: 'm4-4', module: 4, term: 'r-Selected vs. K-Selected Species', prompt: 'Compare frogs/dandelions with elephants/whales.', answer: 'r-selected species have many offspring quickly with little care (thrive in unstable habitats). K-selected species raise few offspring with high parental care near carrying capacity K.', hook: 'Memory hook: r = rapid quantity; K = careful quality.' },

    // Module 5 (4 cards)
    { id: 'm5-1', module: 5, term: 'Competitive Exclusion & Partitioning', prompt: 'How do five warbler species live in the exact same spruce tree?', answer: 'Competitive exclusion prevents identical niches from coexisting, so species evolve resource partitioning — dividing the tree by height and branch zone so they avoid direct overlap.', hook: 'Memory hook: Partitioning = dividing the apartment into different floors!' },
    { id: 'm5-2', module: 5, term: 'Mutualism, Commensalism & Parasitism', prompt: 'Match Mutualism, Commensalism, and Parasitism with +/+, +/0, and +/-.', answer: 'Mutualism (+/+): both benefit — either intimate symbioses (clownfish & anemones) or free-living (bees & flowers). Commensalism (+/0): one benefits, other unaffected (barnacles on whales). Parasitism (+/-): parasite gains while harming host (ticks on deer).', hook: 'Memory hook: Mutual = win-win; Parasite = win-lose.' },
    { id: 'm5-3', module: 5, term: 'Keystone Species & Trophic Cascade', prompt: 'Why are Yellowstone wolves or sea otters called keystone species?', answer: 'Like the center keystone of a stone arch, removing them collapses stability across multiple trophic levels in a top-down trophic cascade.', hook: 'Memory hook: Small population, giant ecosystem impact!' },
    { id: 'm5-4', module: 5, term: 'Primary vs. Secondary Succession', prompt: 'Which rebuilds faster: cooled volcanic lava or a burned forest?', answer: 'Secondary succession (burned forest) is much faster because soil and seeds already exist. Primary succession starts on bare rock/lava where pioneer lichens must slowly create soil first.', hook: 'Memory hook: Primary = bare rock (no soil); Secondary = soil still there.' },

    // Module 6 (4 cards)
    { id: 'm6-1', module: 6, term: 'Rain Shadow Effect', prompt: 'Why is one side of a coastal mountain range lush forest and the other side desert?', answer: 'Moist ocean air rises up the windward slope, cools, and dumps rain. Dry air then sinks down the leeward side, warming up and creating an arid rain shadow.', hook: 'Memory hook: Mountains wring clouds dry like a wet sponge.' },
    { id: 'm6-2', module: 6, term: 'Tundra Permafrost vs. Rainforest Soil', prompt: 'Contrast what limits plant nutrients in Tundra vs. Tropical Rainforest.', answer: 'Tundra has frozen permafrost that blocks roots and halts decay. Tropical rainforest soil is thin because rapid heat/rain recycling locks almost all nutrients inside living trees instead of soil!', hook: 'Memory hook: Tundra freezes nutrients; Rainforests spend nutrients instantly.' },
    { id: 'm6-3', module: 6, term: 'Photic vs. Aphotic Marine Zones', prompt: 'What separates the top 200 m of the ocean from the deep sea below?', answer: 'The photic zone receives enough sunlight for photosynthesis. Below ~200 m lies the dark aphotic zone, sustained only by sinking "marine snow" or chemosynthetic vents.', hook: 'Memory hook: Photic = photos/light; A-photic = without light.' },
    { id: 'm6-4', module: 6, term: 'Estuaries & Wetlands', prompt: 'Why do ecologists call estuaries "ocean nurseries" and wetlands "Earth\'s kidneys"?', answer: 'Estuaries blend river nutrients with sheltered brackish bays where young fish grow safely. Wetlands absorb floods and filter sediment and excess nutrients from water.', hook: 'Memory hook: Estuaries raise babies; Wetlands clean & cushion floods.' },

    // Module 7 (4 cards)
    { id: 'm7-1', module: 7, term: 'Three Levels of Biodiversity', prompt: 'What are the 3 levels of biodiversity ecologists protect?', answer: 'Genetic diversity (variation within a species), Species diversity (richness & evenness of species), and Ecosystem diversity (variety of habitats across a landscape).', hook: 'Memory hook: Genes → Species → Ecosystems.' },
    { id: 'm7-2', module: 7, term: 'Natural Selection (Misconception Check)', prompt: 'Do organisms "try" or "decide" to adapt to a changing environment?', answer: 'No! Natural selection acts on existing random heritable variations: individuals born with helpful traits survive and reproduce more, gradually shifting the population over generations.', hook: 'Memory hook: Selection filters variation — organisms never choose mutations.' },
    { id: 'm7-3', module: 7, term: '3 Types of Adaptations', prompt: 'Give examples of Structural, Physiological, and Behavioral adaptations.', answer: 'Structural = body parts (cactus spines, hawk talons). Physiological = internal chemistry (snake venom, kidney water-saving). Behavioral = actions (bird migration, pack hunting).', hook: 'Memory hook: Shape (structural), Chemistry (physiological), Action (behavioral).' },
    { id: 'm7-4', module: 7, term: 'Island Biogeography & Resilience', prompt: 'How do island size and distance predict species richness — and why do parks care?', answer: 'Larger islands closer to the mainland gain more colonizers and suffer fewer extinctions, holding more species. Isolated nature reserves surrounded by cities act just like islands!', hook: 'Memory hook: Bigger + Closer = More species & stronger resilience.' },

    // Module 8 (4 cards)
    { id: 'm8-1', module: 8, term: 'Four Ecosystem Services', prompt: 'Name the 4 categories of benefits ecosystems provide humans.', answer: 'Provisioning (food, water, wood), Regulating (pollination, flood/climate control), Supporting (soil formation, nutrient cycles), and Cultural (parks, learning, beauty).', hook: 'Memory hook: P-R-S-C: Provide, Regulate, Support, Culture.' },
    { id: 'm8-2', module: 8, term: 'The HIPPO Threats', prompt: 'What does each letter in HIPPO stand for in conservation biology?', answer: 'Habitat loss/fragmentation, Invasive species, Pollution, human Population/footprint, and Overexploitation.', hook: 'Memory hook: Habitat loss (H) is the biggest letter and biggest threat!' },
    { id: 'm8-3', module: 8, term: 'Natural vs. Enhanced Greenhouse Effect', prompt: 'Is the greenhouse effect naturally good or bad for Earth?', answer: 'The natural greenhouse effect is essential — it keeps Earth livable (~15°C instead of −18°C). Rapidly adding extra fossil-fuel CO₂ causes an ENHANCED greenhouse effect that overheats climates.', hook: 'Memory hook: One blanket keeps you cozy; piling five blankets overheats you.' },
    { id: 'm8-4', module: 8, term: 'Wildlife Corridors & Eutrophication', prompt: 'How do wildlife corridors help fragmented habitats, and what causes algal dead zones?', answer: 'Wildlife corridors (like forest highway overpasses) reconnect isolated habitats for safe migration and gene flow. Eutrophication happens when excess fertilizer runoff fuels algal blooms whose decay strips oxygen from water.', hook: 'Memory hook: Corridors reconnect islands; Excess fertilizer suffocates lakes.' }
  ];

  const QUIZ_QUESTIONS = [
    // Module 1 (2 questions)
    {
      module: 1,
      scenario: 'A field biologist studies how brook trout, mayfly larvae, water temperature, dissolved oxygen, and riverside gravel beds all interact inside one mountain stream. Which ecological level is she studying?',
      options: ['Population', 'Community', 'Ecosystem', 'Biome'],
      correct: 2,
      explain: 'Because she is studying BOTH living species (trout, mayflies) AND non-living abiotic factors (temperature, dissolved oxygen, gravel), that is an Ecosystem! A Community would include only the living organisms.'
    },
    {
      module: 1,
      scenario: 'A pond has plenty of sunlight, warm water, and carbon dioxide, yet algae barely grow until a trace of phosphorus enters the water — then algae suddenly bloom. Which ecological principle does this illustrate?',
      options: ['Liebig\'s Law of the Minimum (Limiting Factor)', 'Competitive Exclusion', 'Primary Succession', 'Resource Partitioning'],
      correct: 0,
      explain: 'Spot on! Liebig\'s Law of the Minimum shows that growth is governed by whichever single essential resource is scarcest — here, phosphorus was the limiting factor.'
    },

    // Module 2 (2 questions)
    {
      module: 2,
      scenario: 'A coastal kelp forest captures 50,000 kcal of energy in producers. Using the classic 10% Rule, approximately how much energy reaches Tertiary Consumers (Level 4: Kelp → Urchins → Crabs → Sea Otters)?',
      options: ['5,000 kcal', '500 kcal', '50 kcal', '5 kcal'],
      correct: 2,
      explain: 'Great math! Level 1 (Kelp) = 50,000 kcal → Level 2 (Urchins) = 5,000 kcal → Level 3 (Crabs) = 500 kcal → Level 4 (Sea Otters) = 50 kcal. Drop one zero per trophic step!'
    },
    {
      module: 2,
      scenario: 'Trace mercury enters a lake at just 0.02 ppm in microscopic algae. Which lake organism is most likely to contain the HIGHEST concentration of mercury in its tissues?',
      options: ['Microscopic algae (Producers)', 'Small water fleas (Primary consumers)', 'Minnows (Secondary consumers)', 'Osprey fishing hawks (Apex predators)'],
      correct: 3,
      explain: 'Through biomagnification, persistent fat-soluble toxins like mercury concentrate roughly 10× at each trophic step — hitting apex predators like ospreys hardest while energy shrinks!'
    },

    // Module 3 (2 questions)
    {
      module: 3,
      scenario: 'Ryan places a healthy leafy houseplant inside a sealed, completely dark closet overnight. Which gas process is the plant still actively performing in the dark?',
      options: ['Photosynthesis only — releasing oxygen', 'Cellular respiration — breaking down stored sugars and releasing CO₂', 'Nitrogen fixation — turning air N₂ into protein', 'Neither process; plants turn off their metabolism at night'],
      correct: 1,
      explain: 'Awesome misconception-buster! Plants do photosynthesis only in light, but they perform cellular respiration 24/7 (day AND night) to power their living cells, releasing CO₂.'
    },
    {
      module: 3,
      scenario: 'Why do farmers often rotate corn with clover or soybeans to rebuild soil fertility naturally?',
      options: ['Clover leaves absorb N₂ gas directly through their stomata', 'Soybeans turn sunlight into phosphorus rock', 'Clover stops water from evaporating into the atmosphere', 'Nitrogen-fixing bacteria in clover/soybean root nodules convert atmospheric N₂ into usable soil nitrogen'],
      correct: 3,
      explain: 'Plants cannot use atmospheric N₂ directly! Symbiotic nitrogen-fixing bacteria (Rhizobium) living in legume root nodules convert N₂ gas into ammonium that enriches the soil.'
    },

    // Module 4 (2 questions)
    {
      module: 4,
      scenario: 'A herd of deer has stabilized at Carrying Capacity K = 400 in a valley. Then a multi-year drought dries up half the valley\'s shrubs and streams. What happens to Carrying Capacity (K)?',
      options: ['K drops lower because available food and water shrunk, causing the deer population to decline toward the new K', 'K stays permanently fixed at 400 forever', 'The deer switch to exponential J-curve growth', 'Only density-independent species have a carrying capacity'],
      correct: 0,
      explain: 'Exactly right! Carrying capacity K is dynamic, not fixed. When resources drop during a drought, K drops too, and the population adjusts downward.'
    },
    {
      module: 4,
      scenario: 'Looking at a 50-year graph of Snowshoe Hares (prey) and Canada Lynx (predators), when do Lynx populations typically reach their highest peaks?',
      options: ['At the exact moment Hare populations hit rock bottom', 'Several years BEFORE Hare populations start growing', 'Shortly AFTER Hare populations peak (a classic time lag)', 'Lynx stay completely flat while only Hares cycle'],
      correct: 2,
      explain: 'Predator peaks lag slightly behind prey peaks! Abundant hares boost lynx survival and cub numbers, then high lynx numbers drive hares down, followed by a lynx decline.'
    },

    // Module 5 (2 questions)
    {
      module: 5,
      scenario: 'Five closely related warbler bird species all live in the exact same northern spruce forest without driving one another extinct. Observations show each species hunts insects in a different vertical zone of the tree. This is an example of:',
      options: ['Primary Succession', 'Resource Partitioning', 'Parasitism', 'Biomagnification'],
      correct: 1,
      explain: 'Classic ecology! By dividing up the spruce tree into separate feeding zones (resource partitioning), the five warblers reduce direct competition and coexist peacefully.'
    },
    {
      module: 5,
      scenario: 'Along the Pacific coast, sea otters eat sea urchins, and sea urchins eat giant kelp. When fur hunters removed sea otters, urchins exploded and chewed entire kelp forests down to bare rock ("urchin barrens"). Sea otters are acting as a:',
      options: ['Pioneer species', 'Parasite', 'Decomposer', 'Keystone species'],
      correct: 3,
      explain: 'Sea otters are one of ecology\'s most famous keystone species! Removing them triggers a dramatic top-down trophic cascade that transforms a lush kelp forest into an urchin barren.'
    },

    // Module 6 (2 questions)
    {
      module: 6,
      scenario: 'Moist Pacific winds rise over a tall coastal mountain range, dropping heavy rain on the ocean-facing slope. What biome is most likely to form immediately on the far inland (leeward) side of those mountains?',
      options: ['Dry Desert or Grassland (due to the rain shadow effect)', 'Tropical Rainforest', 'Arctic Tundra', 'Mangrove Estuary'],
      correct: 0,
      explain: 'That\'s the rain shadow effect! Air drops its moisture climbing the windward slope and descends dry and warm on the leeward side, creating deserts or dry grasslands.'
    },
    {
      module: 6,
      scenario: 'Why is the soil of a lush Tropical Rainforest surprisingly thin and nutrient-poor compared to a Temperate Grassland prairie?',
      options: ['Tropical plants don\'t need soil nutrients', 'Permafrost keeps tropical soil frozen all year', 'Warm, wet conditions make decomposers recycle fallen matter almost instantly back into living trees, while heavy rains leach leftovers', 'Rainforests have no fungi or bacteria'],
      correct: 2,
      explain: 'Great catch! In tropical rainforests, almost all nutrients are locked inside living biomass rather than stored in the soil — which is why cleared rainforest land loses fertility so quickly.'
    },

    // Module 7 (2 questions)
    {
      module: 7,
      scenario: 'A population of beetles lives on dark volcanic rock. Originally some beetles are born tan and some dark brown. Birds easily spot and eat the tan beetles. Over 20 generations, almost all beetles are dark brown. Why did this happen?',
      options: ['Tan beetles deliberately turned brown to hide from birds', 'Random heritable variation meant dark beetles survived and reproduced more (natural selection)', 'Volcanic rock stained the beetles\' DNA directly', 'The birds evolved into beetles'],
      correct: 1,
      explain: 'You nailed natural selection! Beetles never "choose" or "try" to change color. Existing heritable variation gave dark beetles higher survival and reproduction, shifting the population over generations.'
    },
    {
      module: 7,
      scenario: 'According to Island Biogeography Theory, which nature reserve will naturally sustain the HIGHEST number of species over the long run?',
      options: ['A small reserve isolated 80 km away from any other forest', 'A small reserve surrounded entirely by concrete highways', 'Reserve size and isolation make no difference to species richness', 'A large reserve connected closely to neighboring wild forest'],
      correct: 3,
      explain: 'Larger areas hold more habitats and bigger populations (lower extinction rate), and being closer/connected increases immigration — the exact insight conservationists use to design connected parks!'
    },

    // Module 8 (2 questions)
    {
      module: 8,
      scenario: 'Heavy spring rains wash excess nitrogen and phosphorus fertilizer off farm fields into a lake. Weeks later, thick green algae cover the lake and then die — causing fish to suffocate. What happened?',
      options: ['Eutrophication: bacteria decomposing the dead algae consumed the lake\'s dissolved oxygen', 'The fish froze from permafrost', 'Algae turned the lake into salt water', 'Photosynthesis removed all nitrogen from the air'],
      correct: 0,
      explain: 'That\'s eutrophication! Extra nutrients trigger an algal bloom; when the algae die and sink, aerobic decomposer bacteria multiply and burn up dissolved oxygen, creating hypoxic "dead zones."'
    },
    {
      module: 8,
      scenario: 'Which statement accurately describes the difference between Earth\'s natural greenhouse effect and modern climate change?',
      options: ['The greenhouse effect was invented in the 1900s and is entirely harmful', 'The natural greenhouse effect keeps Earth livably warm, while rapidly burning fossil fuels creates an ENHANCED greenhouse effect that warms Earth unusually fast', 'Greenhouse gases block sunlight from reaching Earth at all', 'Climate change only affects air temperature and has no effect on oceans'],
      correct: 1,
      explain: 'Crystal-clear science! Without the natural greenhouse effect, Earth would average a frozen −18°C. The challenge today is the enhanced greenhouse effect from rapidly adding excess CO₂ and methane.'
    }
  ];

  // Flashcard state
  let studyMode = 'flashcards'; // 'flashcards' | 'quiz'
  let fcFilter = 'all';
  let fcUnmasteredOnly = false;
  let fcDeck = FLASHCARDS.slice();
  let fcIndex = 0;
  let fcFlipped = false;

  function setStudyMode(mode) {
    studyMode = mode;
    document.querySelectorAll('[data-study-mode]').forEach((b) => b.classList.toggle('active', b.dataset.studyMode === mode));
    const fcView = document.getElementById('study-flashcards-view');
    const qView = document.getElementById('study-quiz-view');
    if (fcView) fcView.hidden = mode !== 'flashcards';
    if (qView) qView.hidden = mode !== 'quiz';
    if (mode === 'quiz') renderQuiz();
  }

  function buildFlashcardFilters() {
    const wrap = document.getElementById('fc-module-filters');
    if (!wrap) return;
    let html = '<button type="button" class="mini-chip active" data-fc-filter="all">All (32)</button>';
    for (let m = 1; m <= 8; m++) {
      html += '<button type="button" class="mini-chip" data-fc-filter="' + m + '">M' + m + '</button>';
    }
    wrap.innerHTML = html;
    wrap.querySelectorAll('.mini-chip').forEach((btn) => {
      btn.addEventListener('click', () => setFlashcardFilter(btn.dataset.fcFilter));
    });
  }

  function setFlashcardFilter(val) {
    fcFilter = val;
    document.querySelectorAll('[data-fc-filter]').forEach((b) => b.classList.toggle('active', b.dataset.fcFilter === val));
    rebuildFlashcardDeck(false);
  }

  function rebuildFlashcardDeck(doShuffle) {
    let list = FLASHCARDS.filter((c) => fcFilter === 'all' || String(c.module) === fcFilter);
    if (fcUnmasteredOnly) {
      list = list.filter((c) => !progressState.masteredCards.includes(c.id));
    }
    if (doShuffle) {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = list[i];
        list[i] = list[j];
        list[j] = tmp;
      }
    }
    fcDeck = list;
    fcIndex = 0;
    fcFlipped = false;
    renderFlashcard();
  }

  function renderFlashcard() {
    const counter = document.getElementById('fc-counter');
    const masteredBadge = document.getElementById('fc-mastered-count');
    const cardBtn = document.getElementById('flashcard-btn');
    const frontMod = document.getElementById('fc-front-module');
    const backMod = document.getElementById('fc-back-module');
    const frontTerm = document.getElementById('fc-front-term');
    const frontPrompt = document.getElementById('fc-front-prompt');
    const backAnswer = document.getElementById('fc-back-answer');
    const backHook = document.getElementById('fc-back-hook');
    const masterBtn = document.getElementById('fc-master-btn');

    if (masteredBadge) {
      masteredBadge.textContent = progressState.masteredCards.length + ' / ' + FLASHCARDS.length + ' mastered';
    }

    if (fcDeck.length === 0) {
      if (counter) counter.textContent = '0 cards match filter';
      if (cardBtn) cardBtn.classList.remove('flipped');
      if (frontMod) frontMod.textContent = 'All Caught Up!';
      if (frontTerm) frontTerm.textContent = 'Every card in this filter is mastered! 🎉';
      if (frontPrompt) frontPrompt.textContent = 'Uncheck "Unmastered only" or switch modules to keep practicing.';
      if (masterBtn) masterBtn.disabled = true;
      return;
    }

    if (masterBtn) masterBtn.disabled = false;
    const card = fcDeck[fcIndex];
    const isMastered = progressState.masteredCards.includes(card.id);

    if (counter) counter.textContent = 'Card ' + (fcIndex + 1) + ' of ' + fcDeck.length;
    if (cardBtn) cardBtn.classList.toggle('flipped', fcFlipped);
    if (frontMod) frontMod.textContent = 'Module ' + card.module + ' • ' + MODULES[card.module - 1].shortTitle;
    if (backMod) backMod.textContent = 'Module ' + card.module + ' • Answer';
    if (frontTerm) frontTerm.textContent = card.term;
    if (frontPrompt) frontPrompt.textContent = card.prompt;
    if (backAnswer) backAnswer.textContent = card.answer;
    if (backHook) backHook.textContent = card.hook;
    if (masterBtn) {
      masterBtn.textContent = isMastered ? '✓ Mastered' : 'Mark Mastered ✓';
      masterBtn.classList.toggle('is-active', isMastered);
    }
  }

  document.querySelectorAll('[data-study-mode]').forEach((btn) => {
    btn.addEventListener('click', () => setStudyMode(btn.dataset.studyMode));
  });

  const fcCardBtn = document.getElementById('flashcard-btn');
  const fcFlipBtn = document.getElementById('fc-flip-btn');
  const fcPrevBtn = document.getElementById('fc-prev-btn');
  const fcNextBtn = document.getElementById('fc-next-btn');
  const fcMasterBtn = document.getElementById('fc-master-btn');
  const fcShuffleBtn = document.getElementById('fc-shuffle-btn');
  const fcUnmasteredCb = document.getElementById('fc-unmastered-only');

  function flipCurrentCard() {
    if (fcDeck.length === 0) return;
    fcFlipped = !fcFlipped;
    renderFlashcard();
  }

  if (fcCardBtn) fcCardBtn.addEventListener('click', flipCurrentCard);
  if (fcFlipBtn) fcFlipBtn.addEventListener('click', flipCurrentCard);
  if (fcPrevBtn) {
    fcPrevBtn.addEventListener('click', () => {
      if (fcDeck.length === 0) return;
      fcIndex = (fcIndex - 1 + fcDeck.length) % fcDeck.length;
      fcFlipped = false;
      renderFlashcard();
    });
  }
  if (fcNextBtn) {
    fcNextBtn.addEventListener('click', () => {
      if (fcDeck.length === 0) return;
      fcIndex = (fcIndex + 1) % fcDeck.length;
      fcFlipped = false;
      renderFlashcard();
    });
  }
  if (fcMasterBtn) {
    fcMasterBtn.addEventListener('click', () => {
      if (fcDeck.length === 0) return;
      const id = fcDeck[fcIndex].id;
      const idx = progressState.masteredCards.indexOf(id);
      if (idx >= 0) progressState.masteredCards.splice(idx, 1);
      else progressState.masteredCards.push(id);
      saveProgress();
      updateHeaderProgress();
      if (fcUnmasteredOnly && idx < 0) {
        rebuildFlashcardDeck(false);
      } else {
        renderFlashcard();
      }
    });
  }
  if (fcShuffleBtn) {
    fcShuffleBtn.addEventListener('click', () => rebuildFlashcardDeck(true));
  }
  if (fcUnmasteredCb) {
    fcUnmasteredCb.addEventListener('change', () => {
      fcUnmasteredOnly = fcUnmasteredCb.checked;
      rebuildFlashcardDeck(false);
    });
  }

  document.addEventListener('keydown', (e) => {
    const quizPanel = document.getElementById('panel-quiz');
    if (!quizPanel || quizPanel.hidden || studyMode !== 'flashcards') return;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

    if (e.key === ' ' && e.target !== fcCardBtn && tag !== 'button') {
      e.preventDefault();
      flipCurrentCard();
    } else if (e.key === 'ArrowRight' && tag !== 'button') {
      if (fcDeck.length === 0) return;
      fcIndex = (fcIndex + 1) % fcDeck.length;
      fcFlipped = false;
      renderFlashcard();
    } else if (e.key === 'ArrowLeft' && tag !== 'button') {
      if (fcDeck.length === 0) return;
      fcIndex = (fcIndex - 1 + fcDeck.length) % fcDeck.length;
      fcFlipped = false;
      renderFlashcard();
    }
  });

  // Quiz state
  let quizIndex = 0;
  let quizAnswers = new Array(QUIZ_QUESTIONS.length).fill(null);
  let quizFinished = false;

  function renderQuiz() {
    const container = document.getElementById('quiz-container');
    if (!container) return;

    if (quizFinished) {
      renderQuizSummary(container);
      return;
    }

    const q = QUIZ_QUESTIONS[quizIndex];
    const chosen = quizAnswers[quizIndex];
    const answeredCount = quizAnswers.filter((a) => a !== null).length;
    const pct = Math.round(((quizIndex + (chosen !== null ? 1 : 0)) / QUIZ_QUESTIONS.length) * 100);
    const letters = ['A', 'B', 'C', 'D'];

    const optionsHtml = q.options.map((opt, idx) => {
      let cls = 'quiz-option-btn';
      if (chosen !== null) {
        if (idx === q.correct) cls += ' correct';
        else if (idx === chosen) cls += ' wrong';
      }
      return (
        '<button type="button" class="' + cls + '" data-opt-idx="' + idx + '"' + (chosen !== null ? ' disabled' : '') + '>' +
        '<span class="opt-letter">' + letters[idx] + '</span>' +
        '<span>' + opt + '</span>' +
        '</button>'
      );
    }).join('');

    let feedbackHtml = '';
    if (chosen !== null) {
      const isRight = chosen === q.correct;
      feedbackHtml =
        '<div class="quiz-feedback ' + (isRight ? 'is-correct' : 'is-wrong') + '">' +
        '<strong>' + (isRight ? 'Nice ecological reasoning!' : 'Good try — let\'s unpack why:') + '</strong> ' +
        q.explain +
        '</div>';
    }

    const isLast = quizIndex === QUIZ_QUESTIONS.length - 1;

    container.innerHTML =
      '<div class="quiz-top-bar">' +
      '<span class="badge badge-sage">Module ' + q.module + ': ' + MODULES[q.module - 1].shortTitle + '</span>' +
      '<span class="mono-val">Question ' + (quizIndex + 1) + ' of ' + QUIZ_QUESTIONS.length + ' (' + answeredCount + ' answered)</span>' +
      '</div>' +
      '<div class="quiz-progress-track"><div class="quiz-progress-fill" style="width:' + pct + '%;"></div></div>' +
      '<h3 class="quiz-question">' + q.scenario + '</h3>' +
      '<div class="quiz-options">' + optionsHtml + '</div>' +
      feedbackHtml +
      '<div class="quiz-footer">' +
      '<button type="button" class="btn btn-soft" id="quiz-prev-btn"' + (quizIndex === 0 ? ' disabled' : '') + '>← Back</button>' +
      (chosen !== null
        ? '<button type="button" class="btn btn-primary" id="quiz-next-btn">' + (isLast ? 'See Mastery Summary →' : 'Next Question →') + '</button>'
        : '<span class="field-hint">Choose an answer above for instant feedback.</span>') +
      '</div>';

    container.querySelectorAll('[data-opt-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        quizAnswers[quizIndex] = Number(btn.dataset.optIdx);
        renderQuiz();
      });
    });

    const prevBtn = document.getElementById('quiz-prev-btn');
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (quizIndex > 0) {
          quizIndex--;
          renderQuiz();
        }
      });
    }

    const nextBtn = document.getElementById('quiz-next-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (isLast) {
          quizFinished = true;
          const score = QUIZ_QUESTIONS.reduce((sum, item, i) => sum + (quizAnswers[i] === item.correct ? 1 : 0), 0);
          if (progressState.quizBestScore === null || score > progressState.quizBestScore) {
            progressState.quizBestScore = score;
            saveProgress();
            updateHeaderProgress();
          }
          renderQuiz();
        } else {
          quizIndex++;
          renderQuiz();
        }
      });
    }
  }

  function renderQuizSummary(container) {
    const score = QUIZ_QUESTIONS.reduce((sum, item, i) => sum + (quizAnswers[i] === item.correct ? 1 : 0), 0);
    const pct = Math.round((score / QUIZ_QUESTIONS.length) * 100);

    let title = 'Curious Field Apprentice';
    let praise = 'You\'ve built a strong start! Click any amber module below to explore its visual lab and retake anytime.';
    if (pct >= 88) {
      title = 'Master Ecologist!';
      praise = 'Outstanding work, Ryan — you connect energy, cycles, populations, food webs, biomes, and conservation like a true field scientist!';
    } else if (pct >= 68) {
      title = 'Ecosystem Explorer!';
      praise = 'Awesome job! You\'ve mastered most of Ecology already — review the highlighted modules below to lock in 100%.';
    }

    const modRowsHtml = MODULES.map((m) => {
      const qs = QUIZ_QUESTIONS.map((q, idx) => ({ q, idx })).filter((x) => x.q.module === m.id);
      const right = qs.filter((x) => quizAnswers[x.idx] === x.q.correct).length;
      const needsReview = right < qs.length;
      return (
        '<div class="summary-mod-row' + (needsReview ? ' needs-review' : '') + '">' +
        '<div><strong>M' + m.id + ': ' + m.shortTitle + '</strong><br><span class="mono-val">' + right + '/' + qs.length + ' correct</span></div>' +
        '<button type="button" class="mini-chip" data-review-mod="' + m.id + '">' + (needsReview ? 'Review →' : 'Revisit') + '</button>' +
        '</div>'
      );
    }).join('');

    container.innerHTML =
      '<div class="summary-hero">' +
      '<div class="summary-score-circle"><strong>' + score + '/' + QUIZ_QUESTIONS.length + '</strong><span>' + pct + '%</span></div>' +
      '<h3>' + title + '</h3>' +
      '<p class="calm-text" style="max-width:560px; margin:0.45rem auto 0;">' + praise + '</p>' +
      '</div>' +
      '<h4 style="margin-top:1.25rem; font-size:1rem;">Breakdown by Module (Modules 1–8)</h4>' +
      '<div class="summary-module-grid">' + modRowsHtml + '</div>' +
      '<div class="quiz-footer" style="justify-content:center; margin-top:1.45rem;">' +
      '<button type="button" class="btn btn-primary" id="quiz-retake-btn">Retake Scenario Quiz</button>' +
      '<button type="button" class="btn btn-soft" id="quiz-to-cards-btn">Review Flashcards</button>' +
      '</div>';

    container.querySelectorAll('[data-review-mod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modId = Number(btn.dataset.reviewMod);
        activeModuleId = modId;
        activateTab('map');
        renderModuleLadder();
        renderModuleDetail(modId);
      });
    });

    const retakeBtn = document.getElementById('quiz-retake-btn');
    if (retakeBtn) {
      retakeBtn.addEventListener('click', () => {
        quizIndex = 0;
        quizAnswers = new Array(QUIZ_QUESTIONS.length).fill(null);
        quizFinished = false;
        renderQuiz();
      });
    }

    const toCardsBtn = document.getElementById('quiz-to-cards-btn');
    if (toCardsBtn) {
      toCardsBtn.addEventListener('click', () => setStudyMode('flashcards'));
    }
  }

  /* ==================== RESET PROGRESS ==================== */

  const resetBtn = document.getElementById('reset-progress-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      const ok = window.confirm('Reset your saved Ecology Lab progress (explored modules, mastered flashcards, and best quiz score)?');
      if (!ok) return;
      progressState = { exploredModules: [], masteredCards: [], quizBestScore: null, quizTotal: 16 };
      saveProgress();
      updateHeaderProgress();
      renderModuleLadder();
      renderModuleDetail(activeModuleId);
      renderFlashcard();
    });
  }

  /* ==================== INITIALIZE ALL MODULES ==================== */

  updateHeaderProgress();
  renderModuleLadder();
  renderModuleDetail(activeModuleId);
  renderEnergyLab();
  renderCycleLab();
  renderPopulationLab();
  renderFoodWebLab();
  renderBiomePresets();
  syncBiomeSliders();
  renderBiomeLab();
  buildFlashcardFilters();
  renderFlashcard();
  renderQuiz();
})();
