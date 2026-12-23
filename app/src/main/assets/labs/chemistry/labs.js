/* ==========================================================================
   Complete Chemistry for Ryan — 6 Interactive Chemistry Labs
   100% self-contained offline module (window.ChemistryLabs)
   ========================================================================== */

(function (global) {
  "use strict";

  const STORAGE_KEYS = {
    BALANCED: "ryanChem_balancedEquations_v1",
    QUIZ: "ryanChem_quizProgress_v1",
  };

  function safeReadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_e) {
      return fallback;
    }
  }

  function safeWriteJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_e) {
      // Ignore storage quota or private-mode restrictions
    }
  }

  function escHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatFormulaHtml(formula) {
    // Converts H2O -> H<sub>2</sub>O, Ca(NO3)2 -> Ca(NO<sub>3</sub>)<sub>2</sub>
    return escHtml(formula).replace(/(\d+)/g, "<sub>$1</sub>");
  }

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b !== 0) {
      const t = b;
      b = a % b;
      a = t;
    }
    return a || 1;
  }

  function gcdList(arr) {
    return arr.reduce((acc, n) => gcd(acc, n), arr[0] || 1);
  }

  // =========================================================================
  // DATASET: ALL 118 ELEMENTS (IUPAC accurate)
  // Format: [z, sym, name, mass, cat, period, group, state, en, radiusPm, ieKj, shells, config, uses]
  // =========================================================================
  const CATEGORY_META = {
    alkali: { label: "Alkali Metal", cls: "cat-alkali" },
    alkaline: { label: "Alkaline Earth", cls: "cat-alkaline" },
    transition: { label: "Transition Metal", cls: "cat-transition" },
    "post-transition": { label: "Post-Transition", cls: "cat-post-transition" },
    metalloid: { label: "Metalloid", cls: "cat-metalloid" },
    nonmetal: { label: "Reactive Nonmetal", cls: "cat-nonmetal" },
    halogen: { label: "Halogen", cls: "cat-halogen" },
    noble: { label: "Noble Gas", cls: "cat-noble" },
    lanthanide: { label: "Lanthanide", cls: "cat-lanthanide" },
    actinide: { label: "Actinide", cls: "cat-actinide" },
  };

  const RAW_ELEMENTS = [
    [1,"H","Hydrogen","1.008","nonmetal",1,1,"gas",2.20,53,1312,[1],"1s¹","Powers stars via nuclear fusion, makes up water (H₂O), and fuels clean hydrogen fuel cells."],
    [2,"He","Helium","4.0026","noble",1,18,"gas",null,31,2372,[2],"1s²","Lifts party balloons safely (non-flammable!) and cools superconducting MRI hospital magnets."],
    [3,"Li","Lithium","6.94","alkali",2,1,"solid",0.98,167,520,[2,1],"[He] 2s¹","Lightest metal on Earth; powers rechargeable batteries in phones, laptops, and electric cars."],
    [4,"Be","Beryllium","9.0122","alkaline",2,2,"solid",1.57,112,900,[2,2],"[He] 2s²","Ultra-stiff, lightweight metal used in the James Webb Space Telescope's gold-coated mirrors and emeralds."],
    [5,"B","Boron","10.81","metalloid",2,13,"solid",2.04,87,801,[2,3],"[He] 2s² 2p¹","Strengthens heat-resistant borosilicate lab glass (Pyrex) and makes super-strong neodymium magnets."],
    [6,"C","Carbon","12.011","nonmetal",2,14,"solid",2.55,67,1086,[2,4],"[He] 2s² 2p²","Backbone of every living organism, DNA, plastics, pencil graphite, and sparkling diamonds."],
    [7,"N","Nitrogen","14.007","nonmetal",2,15,"gas",3.04,56,1402,[2,5],"[He] 2s² 2p³","Makes up 78% of Earth's air, keeps chip bags fresh, and builds essential proteins and fertilizers."],
    [8,"O","Oxygen","15.999","nonmetal",2,16,"gas",3.44,48,1314,[2,6],"[He] 2s² 2p⁴","Makes up 21% of air, fuels cellular respiration in every breath, and forms the protective ozone layer."],
    [9,"F","Fluorine","18.998","halogen",2,17,"gas",3.98,42,1681,[2,7],"[He] 2s² 2p⁵","Most electronegative element! As fluoride ion (F⁻) strengthens tooth enamel; also makes nonstick Teflon."],
    [10,"Ne","Neon","20.180","noble",2,18,"gas",null,38,2081,[2,8],"[He] 2s² 2p⁶","Glows vivid reddish-orange when electricity excites its electrons in classic neon signs and lasers."],
    [11,"Na","Sodium","22.990","alkali",3,1,"solid",0.93,190,496,[2,8,1],"[Ne] 3s¹","Soft reactive metal that pairs with chlorine to form table salt (NaCl) and carries nerve signals."],
    [12,"Mg","Magnesium","24.305","alkaline",3,2,"solid",1.31,145,738,[2,8,2],"[Ne] 3s²","Sits right at the center of chlorophyll molecules in green leaves and burns with dazzling white sparkler light."],
    [13,"Al","Aluminum","26.982","post-transition",3,13,"solid",1.61,118,578,[2,8,3],"[Ne] 3s² 3p¹","Most abundant metal in Earth's crust; lightweight and rust-resistant for airplanes, foil, and soda cans."],
    [14,"Si","Silicon","28.085","metalloid",3,14,"solid",1.90,111,787,[2,8,4],"[Ne] 3s² 3p²","Heart of computer microchips, solar panels, quartz crystals, glass, and beach sand (SiO₂)."],
    [15,"P","Phosphorus","30.974","nonmetal",3,15,"solid",2.19,98,1012,[2,8,5],"[Ne] 3s² 3p³","Forms the backbone of DNA, powers cells inside ATP molecules, and coats matchbox striker strips."],
    [16,"S","Sulfur","32.06","nonmetal",3,16,"solid",2.58,88,1000,[2,8,6],"[Ne] 3s² 3p⁴","Bright yellow crystal used to vulcanize car tires, build proteins, and make industrial sulfuric acid."],
    [17,"Cl","Chlorine","35.45","halogen",3,17,"gas",3.16,79,1251,[2,8,7],"[Ne] 3s² 3p⁵","Disinfects drinking water and swimming pools, makes PVC pipes, and forms table salt (NaCl)."],
    [18,"Ar","Argon","39.948","noble",3,18,"gas",null,71,1521,[2,8,8],"[Ne] 3s² 3p⁶","Makes up nearly 1% of air; fills insulating double-pane windows and shields hot welding metal."],
    [19,"K","Potassium","39.098","alkali",4,1,"solid",0.82,243,419,[2,8,8,1],"[Ar] 4s¹","Vital electrolyte in bananas and nerve cells that helps your heart beat rhythmically."],
    [20,"Ca","Calcium","40.078","alkaline",4,2,"solid",1.00,194,590,[2,8,8,2],"[Ar] 4s²","Builds strong bones, teeth, seashells, chalk, and limestone cliffs."],
    [21,"Sc","Scandium","44.956","transition",4,3,"solid",1.36,184,633,[2,8,9,2],"[Ar] 3d¹ 4s²","Blended with aluminum to create ultra-strong, lightweight bicycle frames and baseball bats."],
    [22,"Ti","Titanium","47.867","transition",4,4,"solid",1.54,176,659,[2,8,10,2],"[Ar] 3d² 4s²","Strong as steel at half the weight; used in spacecraft, artificial joints, and bright white sunscreen (TiO₂)."],
    [23,"V","Vanadium","50.942","transition",4,5,"solid",1.63,171,651,[2,8,11,2],"[Ar] 3d³ 4s²","Makes tough chrome-vanadium steel wrenches and giant grid-scale vanadium flow batteries."],
    [24,"Cr","Chromium","51.996","transition",4,6,"solid",1.66,166,653,[2,8,13,1],"[Ar] 3d⁵ 4s¹","Gives stainless steel rust resistance, car trim its mirror shine, and rubies their deep red color."],
    [25,"Mn","Manganese","54.938","transition",4,7,"solid",1.55,161,717,[2,8,13,2],"[Ar] 3d⁵ 4s²","Essential for steelmaking, alkaline batteries, and the enzyme plants use to split water in photosynthesis."],
    [26,"Fe","Iron","55.845","transition",4,8,"solid",1.83,156,762,[2,8,14,2],"[Ar] 3d⁶ 4s²","Forms Earth's magnetic core, builds skyscrapers as steel, and carries oxygen in red blood hemoglobin."],
    [27,"Co","Cobalt","58.933","transition",4,9,"solid",1.88,152,760,[2,8,15,2],"[Ar] 3d⁷ 4s²","Creates rich cobalt-blue stained glass, heat-resistant jet-engine alloys, and sits inside Vitamin B12."],
    [28,"Ni","Nickel","58.693","transition",4,10,"solid",1.91,149,737,[2,8,16,2],"[Ar] 3d⁸ 4s²","Used in coins, stainless steel, guitar strings, and corrosion-resistant metal coatings."],
    [29,"Cu","Copper","63.546","transition",4,11,"solid",1.90,145,745,[2,8,18,1],"[Ar] 3d¹⁰ 4s¹","Superb electrical conductor in home wiring and electronics; forms the Statue of Liberty's green patina."],
    [30,"Zn","Zinc","65.38","transition",4,12,"solid",1.65,142,906,[2,8,18,2],"[Ar] 3d¹⁰ 4s²","Galvanizes steel against rust, forms brass with copper, and protects skin in mineral sunscreens (ZnO)."],
    [31,"Ga","Gallium","69.723","post-transition",4,13,"solid",1.81,136,579,[2,8,18,3],"[Ar] 3d¹⁰ 4s² 4p¹","Melts right in the palm of your hand (29.8 °C!) and builds high-efficiency blue and white LEDs."],
    [32,"Ge","Germanium","72.630","metalloid",4,14,"solid",2.01,125,762,[2,8,18,4],"[Ar] 3d¹⁰ 4s² 4p²","Semiconductor used in fiber-optic internet cables, infrared night-vision lenses, and early transistors."],
    [33,"As","Arsenic","74.922","metalloid",4,15,"solid",2.18,114,947,[2,8,18,5],"[Ar] 3d¹⁰ 4s² 4p³","Toxic metalloid that also teams up with gallium in ultra-fast GaAs smartphone wireless chips."],
    [34,"Se","Selenium","78.971","nonmetal",4,16,"solid",2.55,103,941,[2,8,18,6],"[Ar] 3d¹⁰ 4s² 4p⁴","Conducts electricity better in light (used in photocopiers and solar cells) and acts as a trace antioxidant."],
    [35,"Br","Bromine","79.904","halogen",4,17,"liquid",2.96,94,1140,[2,8,18,7],"[Ar] 3d¹⁰ 4s² 4p⁵","One of only two elements liquid at room temperature! Used in flame retardants and photography chemistry."],
    [36,"Kr","Krypton","83.798","noble",4,18,"gas",3.00,88,1351,[2,8,18,8],"[Ar] 3d¹⁰ 4s² 4p⁶","Fills ultra-bright camera flashes, high-speed airport runway lights, and insulating glass."],
    [37,"Rb","Rubidium","85.468","alkali",5,1,"solid",0.82,265,403,[2,8,18,8,1],"[Kr] 5s¹","Super-reactive alkali metal used inside precision atomic clocks that keep GPS satellites synchronized."],
    [38,"Sr","Strontium","87.62","alkaline",5,2,"solid",0.95,219,549,[2,8,18,8,2],"[Kr] 5s²","Produces brilliant crimson-red flames in fireworks and emergency road flares."],
    [39,"Y","Yttrium","88.906","transition",5,3,"solid",1.22,212,600,[2,8,18,9,2],"[Kr] 4d¹ 5s²","Powers white LED phosphors, surgical YAG lasers, and high-temperature superconductors."],
    [40,"Zr","Zirconium","91.224","transition",5,4,"solid",1.33,206,640,[2,8,18,10,2],"[Kr] 4d² 5s²","Forms sparkling cubic zirconia gemstones and corrosion-proof linings in nuclear reactors."],
    [41,"Nb","Niobium","92.906","transition",5,5,"solid",1.60,198,652,[2,8,18,12,1],"[Kr] 4d⁴ 5s¹","Makes superconducting magnet coils for MRI scanners and particle accelerators like CERN's LHC."],
    [42,"Mo","Molybdenum","95.95","transition",5,6,"solid",2.16,190,684,[2,8,18,13,1],"[Kr] 4d⁵ 5s¹","Withstands extreme furnace heat in jet engines and helps soil bacteria turn air nitrogen into plant food."],
    [43,"Tc","Technetium","[98]","transition",5,7,"solid",1.90,183,702,[2,8,18,13,2],"[Kr] 4d⁵ 5s²","Lightest purely radioactive element; Tc-99m is used in millions of safe medical imaging scans every year."],
    [44,"Ru","Ruthenium","101.07","transition",5,8,"solid",2.20,178,710,[2,8,18,15,1],"[Kr] 4d⁷ 5s¹","Hard platinum-group metal used in chip resistors, fountain-pen nibs, and Nobel-winning organic catalysts."],
    [45,"Rh","Rhodium","102.91","transition",5,9,"solid",2.28,173,720,[2,8,18,16,1],"[Kr] 4d⁸ 5s¹","Rare mirror-bright metal inside car catalytic converters that breaks down smog-causing nitrogen oxides."],
    [46,"Pd","Palladium","106.42","transition",5,10,"solid",2.20,169,804,[2,8,18,18],"[Kr] 4d¹⁰","Soaks up 900 times its own volume of hydrogen gas and cleans car exhaust in catalytic converters."],
    [47,"Ag","Silver","107.87","transition",5,11,"solid",1.93,165,731,[2,8,18,18,1],"[Kr] 4d¹⁰ 5s¹","Best electrical and thermal conductor of any element; used in solar panels, mirrors, and jewelry."],
    [48,"Cd","Cadmium","112.41","transition",5,12,"solid",1.69,161,868,[2,8,18,18,2],"[Kr] 4d¹⁰ 5s²","Used in thin-film CdTe solar panels and bright quantum dots (handled carefully because it is toxic)."],
    [49,"In","Indium","114.82","post-transition",5,13,"solid",1.78,156,558,[2,8,18,18,3],"[Kr] 4d¹⁰ 5s² 5p¹","Forms transparent conductive indium tin oxide (ITO) coatings that make smartphone touchscreens work!"],
    [50,"Sn","Tin","118.71","post-transition",5,14,"solid",1.96,145,709,[2,8,18,18,4],"[Kr] 4d¹⁰ 5s² 5p²","Blended with copper to make Bronze Age tools and used in lead-free electronics solder."],
    [51,"Sb","Antimony","121.76","metalloid",5,15,"solid",2.05,133,834,[2,8,18,18,5],"[Kr] 4d¹⁰ 5s² 5p³","Used in flame-retardant fabrics, infrared detectors, and hardening lead car-battery plates."],
    [52,"Te","Tellurium","127.60","metalloid",5,16,"solid",2.10,123,869,[2,8,18,18,6],"[Kr] 4d¹⁰ 5s² 5p⁴","Powers thermoelectric coolers and high-efficiency cadmium telluride solar panels."],
    [53,"I","Iodine","126.90","halogen",5,17,"solid",2.66,115,1008,[2,8,18,18,7],"[Kr] 4d¹⁰ 5s² 5p⁵","Shiny violet-black solid that turns purple vapor; added to table salt to keep your thyroid gland healthy."],
    [54,"Xe","Xenon","131.29","noble",5,18,"gas",2.60,108,1170,[2,8,18,18,8],"[Kr] 4d¹⁰ 5s² 5p⁶","Propels deep-space ion thrusters on NASA probes and fills ultra-bright cinema projector lamps."],
    [55,"Cs","Cesium","132.91","alkali",6,1,"solid",0.79,298,376,[2,8,18,18,8,1],"[Xe] 6s¹","Its exact electron frequency officially defines the length of 1 second on Earth in atomic clocks!"],
    [56,"Ba","Barium","137.33","alkaline",6,2,"solid",0.89,253,503,[2,8,18,18,8,2],"[Xe] 6s²","Creates bright emerald-green fireworks and safe insoluble barium sulfate X-ray contrast drinks."],
    [57,"La","Lanthanum","138.91","lanthanide",6,3,"solid",1.10,195,538,[2,8,18,18,9,2],"[Xe] 5d¹ 6s²","Boosts clarity in high-end camera and telescope lenses and powers hybrid-car batteries."],
    [58,"Ce","Cerium","140.12","lanthanide",6,3,"solid",1.12,185,534,[2,8,18,19,9,2],"[Xe] 4f¹ 5d¹ 6s²","Most abundant rare-earth metal; creates sparks in lighter flints and polishes precision glass mirrors."],
    [59,"Pr","Praseodymium","140.91","lanthanide",6,3,"solid",1.13,247,527,[2,8,18,21,8,2],"[Xe] 4f³ 6s²","Tints protective glassblower goggles yellow-green to block blinding sodium glare."],
    [60,"Nd","Neodymium","144.24","lanthanide",6,3,"solid",1.14,206,533,[2,8,18,22,8,2],"[Xe] 4f⁴ 6s²","Builds the world's strongest permanent magnets inside headphones, wind turbines, and EV motors."],
    [61,"Pm","Promethium","[145]","lanthanide",6,3,"solid",1.13,205,540,[2,8,18,23,8,2],"[Xe] 4f⁵ 6s²","Radioactive rare-earth element once used in tiny nuclear batteries for watches and spacecraft."],
    [62,"Sm","Samarium","150.36","lanthanide",6,3,"solid",1.17,238,545,[2,8,18,24,8,2],"[Xe] 4f⁶ 6s²","Creates heat-proof samarium-cobalt magnets that stay magnetized even inside blazing aerospace motors."],
    [63,"Eu","Europium","151.96","lanthanide",6,3,"solid",1.20,231,547,[2,8,18,25,8,2],"[Xe] 4f⁷ 6s²","Glows vivid red and blue under UV light—used in anti-counterfeit banknote ink and LED displays."],
    [64,"Gd","Gadolinium","157.25","lanthanide",6,3,"solid",1.20,233,593,[2,8,18,25,9,2],"[Xe] 4f⁷ 5d¹ 6s²","Strongly magnetic rare-earth used in hospital MRI contrast dyes to make organs stand out sharply."],
    [65,"Tb","Terbium","158.93","lanthanide",6,3,"solid",1.20,225,566,[2,8,18,27,8,2],"[Xe] 4f⁹ 6s²","Emits glowing green phosphor light in energy-saving lamps and smart alloys that flex in magnetic fields."],
    [66,"Dy","Dysprosium","162.50","lanthanide",6,3,"solid",1.22,228,573,[2,8,18,28,8,2],"[Xe] 4f¹⁰ 6s²","Added to neodymium magnets in electric vehicles so they don't lose magnetism when motors get hot."],
    [67,"Ho","Holmium","164.93","lanthanide",6,3,"solid",1.23,226,581,[2,8,18,29,8,2],"[Xe] 4f¹¹ 6s²","Possesses the strongest magnetic moment of any naturally occurring element; used in medical lasers."],
    [68,"Er","Erbium","167.26","lanthanide",6,3,"solid",1.24,226,589,[2,8,18,30,8,2],"[Xe] 4f¹² 6s²","Amplifies light signals inside undersea fiber-optic cables that carry the global internet."],
    [69,"Tm","Thulium","168.93","lanthanide",6,3,"solid",1.25,222,597,[2,8,18,31,8,2],"[Xe] 4f¹³ 6s²","Rarest stable rare-earth metal; powers portable medical X-ray sources and surgical lasers."],
    [70,"Yb","Ytterbium","173.05","lanthanide",6,3,"solid",1.10,222,603,[2,8,18,32,8,2],"[Xe] 4f¹⁴ 6s²","Used in ultra-accurate optical lattice atomic clocks and industrial fiber lasers."],
    [71,"Lu","Lutetium","174.97","lanthanide",6,3,"solid",1.27,217,524,[2,8,18,32,9,2],"[Xe] 4f¹⁴ 5d¹ 6s²","Densest and hardest lanthanide; its crystals detect gamma rays inside hospital PET scanners."],
    [72,"Hf","Hafnium","178.49","transition",6,4,"solid",1.30,208,659,[2,8,18,32,10,2],"[Xe] 4f¹⁴ 5d² 6s²","Acts as a tiny atomic-scale insulator inside modern billion-transistor computer processors."],
    [73,"Ta","Tantalum","180.95","transition",6,5,"solid",1.50,200,761,[2,8,18,32,11,2],"[Xe] 4f¹⁴ 5d³ 6s²","Ultra-corrosion-resistant metal used in microscopic smartphone capacitors and surgical bone implants."],
    [74,"W","Tungsten","183.84","transition",6,6,"solid",2.36,193,770,[2,8,18,32,12,2],"[Xe] 4f¹⁴ 5d⁴ 6s²","Highest melting point of any pure metal (3,422 °C!); used in light bulb filaments and ultra-hard drill bits."],
    [75,"Re","Rhenium","186.21","transition",6,7,"solid",1.90,188,760,[2,8,18,32,13,2],"[Xe] 4f¹⁴ 5d⁵ 6s²","One of Earth's rarest metals; helps jet-engine turbine blades survive glowing-hot exhaust."],
    [76,"Os","Osmium","190.23","transition",6,8,"solid",2.20,185,840,[2,8,18,32,14,2],"[Xe] 4f¹⁴ 5d⁶ 6s²","Densest naturally occurring element on Earth—twice as dense as lead!"],
    [77,"Ir","Iridium","192.22","transition",6,9,"solid",2.20,180,880,[2,8,18,32,15,2],"[Xe] 4f¹⁴ 5d⁷ 6s²","Super corrosion-proof metal found in high concentration in the asteroid rock layer from dinosaur extinction."],
    [78,"Pt","Platinum","195.08","transition",6,10,"solid",2.28,177,870,[2,8,18,32,17,1],"[Xe] 4f¹⁴ 5d⁹ 6s¹","Precious catalytic powerhouse inside fuel cells, car exhaust converters, and life-saving cancer drugs."],
    [79,"Au","Gold","196.97","transition",6,11,"solid",2.54,174,890,[2,8,18,32,18,1],"[Xe] 4f¹⁴ 5d¹⁰ 6s¹","Never tarnishes, reflects infrared heat on astronaut visors, and wires reliable microchips."],
    [80,"Hg","Mercury","200.59","transition",6,12,"liquid",2.00,171,1007,[2,8,18,32,18,2],"[Xe] 4f¹⁴ 5d¹⁰ 6s²","The only metal liquid at room temperature! Historically used in thermometers and barometers (toxic)."],
    [81,"Tl","Thallium","204.38","post-transition",6,13,"solid",1.62,156,589,[2,8,18,32,18,3],"[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p¹","Soft toxic metal whose special crystals detect infrared light in night-vision optics."],
    [82,"Pb","Lead","207.2","post-transition",6,14,"solid",2.33,154,716,[2,8,18,32,18,4],"[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p²","Dense metal that blocks hospital X-rays in protective aprons and powers car starter batteries."],
    [83,"Bi","Bismuth","208.98","post-transition",6,15,"solid",2.02,143,703,[2,8,18,32,18,5],"[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p³","Grows stunning rainbow stair-step hopper crystals and is the active ingredient in Pepto-Bismol!"],
    [84,"Po","Polonium","[209]","post-transition",6,16,"solid",2.00,135,812,[2,8,18,32,18,6],"[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁴","Intensely radioactive element discovered by Marie and Pierre Curie in 1898 and named for Poland."],
    [85,"At","Astatine","[210]","halogen",6,17,"solid",2.20,127,899,[2,8,18,32,18,7],"[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁵","Rarest naturally occurring element in Earth's crust—less than a few grams exist on the entire planet!"],
    [86,"Rn","Radon","[222]","noble",6,18,"gas",null,120,1037,[2,8,18,32,18,8],"[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁶","Heavy radioactive noble gas that seeps naturally from granite soil; homes test basements for safety."],
    [87,"Fr","Francium","[223]","alkali",7,1,"solid",0.70,348,380,[2,8,18,32,18,8,1],"[Rn] 7s¹","Extremely rare radioactive alkali metal with a half-life of only 22 minutes."],
    [88,"Ra","Radium","[226]","alkaline",7,2,"solid",0.90,283,509,[2,8,18,32,18,8,2],"[Rn] 7s²","Glowing radioactive element isolated by Marie Curie; Ra-223 is used today in targeted bone-cancer therapy."],
    [89,"Ac","Actinium","[227]","actinide",7,3,"solid",1.10,195,499,[2,8,18,32,18,9,2],"[Rn] 6d¹ 7s²","Silvery radioactive metal that glows pale blue in the dark from ionizing surrounding air."],
    [90,"Th","Thorium","232.04","actinide",7,3,"solid",1.30,180,587,[2,8,18,32,18,10,2],"[Rn] 6d² 7s²","Weakly radioactive element named after Thor; studied as an abundant future nuclear reactor fuel."],
    [91,"Pa","Protactinium","231.04","actinide",7,3,"solid",1.50,180,568,[2,8,18,32,20,9,2],"[Rn] 5f² 6d¹ 7s²","Scarce radioactive metal formed in uranium decay chains, used to date ancient ocean sediments."],
    [92,"U","Uranium","238.03","actinide",7,3,"solid",1.38,175,598,[2,8,18,32,21,9,2],"[Rn] 5f³ 6d¹ 7s²","Its U-235 isotope undergoes nuclear fission to generate low-carbon electricity worldwide."],
    [93,"Np","Neptunium","[237]","actinide",7,3,"solid",1.36,175,605,[2,8,18,32,22,9,2],"[Rn] 5f⁴ 6d¹ 7s²","First synthetic transuranium element, named after planet Neptune; used in neutron detectors."],
    [94,"Pu","Plutonium","[244]","actinide",7,3,"solid",1.28,175,585,[2,8,18,32,24,8,2],"[Rn] 5f⁶ 7s²","Pu-238 radioisotope generators power NASA's Voyager probes and Perseverance Mars rover!"],
    [95,"Am","Americium","[243]","actinide",7,3,"solid",1.30,175,578,[2,8,18,32,25,8,2],"[Rn] 5f⁷ 7s²","A tiny, sealed speck of Am-241 inside household ionization smoke detectors saves lives every day."],
    [96,"Cm","Curium","[247]","actinide",7,3,"solid",1.30,176,581,[2,8,18,32,25,9,2],"[Rn] 5f⁷ 6d¹ 7s²","Named for Marie & Pierre Curie; emits alpha particles inside Mars rovers' rock-analyzing X-ray spectrometers."],
    [97,"Bk","Berkelium","[247]","actinide",7,3,"solid",1.30,176,601,[2,8,18,32,27,8,2],"[Rn] 5f⁹ 7s²","Synthetic actinide made in Berkeley, California; served as the target that created Tennessine (117)."],
    [98,"Cf","Californium","[251]","actinide",7,3,"solid",1.30,176,608,[2,8,18,32,28,8,2],"[Rn] 5f¹⁰ 7s²","Powerful neutron emitter used to jump-start nuclear reactors and detect gold and oil underground."],
    [99,"Es","Einsteinium","[252]","actinide",7,3,"solid",1.30,176,619,[2,8,18,32,29,8,2],"[Rn] 5f¹¹ 7s²","Named for Albert Einstein; produced only in microscopic amounts for nuclear physics research."],
    [100,"Fm","Fermium","[257]","actinide",7,3,"solid",1.30,176,627,[2,8,18,32,30,8,2],"[Rn] 5f¹² 7s²","Heaviest element that can be formed by neutron bombardment of lighter nuclei in reactors."],
    [101,"Md","Mendelevium","[258]","actinide",7,3,"solid",1.30,176,635,[2,8,18,32,31,8,2],"[Rn] 5f¹³ 7s²","Honors Dmitri Mendeleev, creator of the periodic table; made one atom at a time in cyclotrons."],
    [102,"No","Nobelium","[259]","actinide",7,3,"solid",1.30,176,642,[2,8,18,32,32,8,2],"[Rn] 5f¹⁴ 7s²","Named for Alfred Nobel; exists only for minutes in nuclear research labs."],
    [103,"Lr","Lawrencium","[266]","actinide",7,3,"solid",1.30,171,470,[2,8,18,32,32,8,3],"[Rn] 5f¹⁴ 7s² 7p¹","Final member of the actinide series; named after cyclotron inventor Ernest Lawrence."],
    [104,"Rf","Rutherfordium","[267]","transition",7,4,"unknown",null,157,580,[2,8,18,32,32,10,2],"[Rn] 5f¹⁴ 6d² 7s²","Honors Ernest Rutherford, who discovered the atomic nucleus in the gold-foil experiment."],
    [105,"Db","Dubnium","[268]","transition",7,5,"unknown",null,149,665,[2,8,18,32,32,11,2],"[Rn] 5f¹⁴ 6d³ 7s²","Synthetic superheavy metal named after the nuclear research center in Dubna, Russia."],
    [106,"Sg","Seaborgium","[269]","transition",7,6,"unknown",null,143,757,[2,8,18,32,32,12,2],"[Rn] 5f¹⁴ 6d⁴ 7s²","Honors Glenn Seaborg, who redesigned the modern periodic table by placing the actinides underneath."],
    [107,"Bh","Bohrium","[270]","transition",7,7,"unknown",null,141,740,[2,8,18,32,32,13,2],"[Rn] 5f¹⁴ 6d⁵ 7s²","Honors Niels Bohr, pioneer of quantized electron energy levels and atomic spectra."],
    [108,"Hs","Hassium","[269]","transition",7,8,"unknown",null,134,730,[2,8,18,32,32,14,2],"[Rn] 5f¹⁴ 6d⁶ 7s²","Named after the German state of Hesse; scientists studied single atoms forming volatile HsO₄."],
    [109,"Mt","Meitnerium","[278]","transition",7,9,"unknown",null,129,800,[2,8,18,32,32,15,2],"[Rn] 5f¹⁴ 6d⁷ 7s²","Honors Lise Meitner, the physicist who explained how nuclear fission splits heavy atoms."],
    [110,"Ds","Darmstadtium","[281]","transition",7,10,"unknown",null,128,960,[2,8,18,32,32,17,1],"[Rn] 5f¹⁴ 6d⁹ 7s¹","Synthetic superheavy element created at GSI in Darmstadt, Germany, lasting fractions of a second."],
    [111,"Rg","Roentgenium","[282]","transition",7,11,"unknown",null,121,1020,[2,8,18,32,32,18,1],"[Rn] 5f¹⁴ 6d¹⁰ 7s¹","Honors Wilhelm Röntgen, who discovered X-rays; predicted to sit right below gold in Group 11."],
    [112,"Cn","Copernicium","[285]","transition",7,12,"unknown",null,122,1155,[2,8,18,32,32,18,2],"[Rn] 5f¹⁴ 6d¹⁰ 7s²","Honors astronomer Nicolaus Copernicus; relativistic effects make it unusually volatile like a noble gas!"],
    [113,"Nh","Nihonium","[286]","post-transition",7,13,"unknown",null,136,705,[2,8,18,32,32,18,3],"[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p¹","First element discovered in Asia (at RIKEN in Japan); Nihon means Japan."],
    [114,"Fl","Flerovium","[289]","post-transition",7,14,"unknown",null,143,824,[2,8,18,32,32,18,4],"[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p²","Superheavy element near the predicted 'island of nuclear stability' studied in particle accelerators."],
    [115,"Mc","Moscovium","[290]","post-transition",7,15,"unknown",null,162,538,[2,8,18,32,32,18,5],"[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p³","Synthetic Group 15 element lasting fractions of a second before decaying into Nihonium."],
    [116,"Lv","Livermorium","[293]","post-transition",7,16,"unknown",null,175,664,[2,8,18,32,32,18,6],"[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁴","Named after Lawrence Livermore National Laboratory; synthesized by colliding calcium and curium."],
    [117,"Ts","Tennessine","[294]","halogen",7,17,"unknown",null,165,743,[2,8,18,32,32,18,7],"[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁵","Second-heaviest known element, honoring research labs in Tennessee; sits at the bottom of Group 17."],
    [118,"Og","Oganesson","[294]","noble",7,18,"unknown",null,157,860,[2,8,18,32,32,18,8],"[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁶","Heaviest known element on the periodic table! Relativistic electrons may make it a reactive solid rather than a gas."]
  ];

  const ELEMENTS_118 = RAW_ELEMENTS.map((r) => ({
    z: r[0],
    sym: r[1],
    name: r[2],
    mass: r[3],
    cat: r[4],
    period: r[5],
    group: r[6],
    state: r[7],
    en: r[8],
    radius: r[9],
    ie: r[10],
    shells: r[11],
    config: r[12],
    uses: r[13],
  }));

  // Helper: map 0..1 to smooth heatmap color
  function heatmapColor(t) {
    const clamped = Math.max(0, Math.min(1, t));
    // Cool blue -> teal -> amber -> coral red
    const stops = [
      [219, 234, 254],
      [56, 189, 248],
      [13, 148, 136],
      [245, 158, 11],
      [239, 68, 68],
    ];
    const scaled = clamped * (stops.length - 1);
    const idx = Math.min(stops.length - 2, Math.floor(scaled));
    const frac = scaled - idx;
    const c1 = stops[idx];
    const c2 = stops[idx + 1];
    const r = Math.round(c1[0] + (c2[0] - c1[0]) * frac);
    const g = Math.round(c1[1] + (c2[1] - c1[1]) * frac);
    const b = Math.round(c1[2] + (c2[2] - c1[2]) * frac);
    return `rgba(${r}, ${g}, ${b}, 0.55)`;
  }

  function renderMiniBohrSvg(shells, sym) {
    const size = 128;
    const cx = size / 2;
    const cy = size / 2;
    const count = shells.length;
    const maxR = 56;
    const minR = 20;
    let rings = "";
    let dots = "";

    shells.forEach((eCount, idx) => {
      const r = count === 1 ? 36 : minR + (idx / (count - 1)) * (maxR - minR);
      rings += `<circle cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" fill="none" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.2"/>`;
      const showDots = Math.min(eCount, 18);
      for (let i = 0; i < showDots; i++) {
        const angle = (i / showDots) * Math.PI * 2 - Math.PI / 2;
        const ex = cx + r * Math.cos(angle);
        const ey = cy + r * Math.sin(angle);
        const isValence = idx === count - 1;
        dots += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="${isValence ? 3.1 : 2.2}" fill="${isValence ? "#0d9488" : "#3b82f6"}"/>`;
      }
    });

    return `
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Electron shells for ${escHtml(sym)}">
        ${rings}
        <circle cx="${cx}" cy="${cy}" r="13" fill="#0d9488" fill-opacity="0.2" stroke="#0d9488" stroke-width="1.5"/>
        <text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="11" font-weight="800" fill="currentColor">${escHtml(sym)}</text>
        ${dots}
      </svg>
    `;
  }

  // =========================================================================
  // LAB 1: INTERACTIVE PERIODIC TABLE (ALL 118 ELEMENTS)
  // =========================================================================
  const ptState = {
    selectedZ: 6, // Carbon default
    familyFilter: "all",
    stateFilter: "all",
    heatmap: "category", // category | radius | en | ie
    query: "",
  };

  function renderPeriodicTableLab(container) {
    const heatmapMeta = {
      category: { label: "Element Families", trend: "Color-coded by chemical family — columns share valence electrons and personality!" },
      radius: { label: "Atomic Radius (pm)", min: 31, max: 348, unit: "pm", trend: "Trend: Atoms grow BIGGER going DOWN a group (more shells) and SMALLER going RIGHT (stronger nuclear pull)." },
      en: { label: "Electronegativity (Pauling)", min: 0.7, max: 3.98, unit: "", trend: "Trend: Electronegativity rises UP and RIGHT toward Fluorine (3.98) — the ultimate electron tug-of-war champion!" },
      ie: { label: "1st Ionization Energy (kJ/mol)", min: 376, max: 2372, unit: "kJ/mol", trend: "Trend: Energy to pull off an electron rises UP and RIGHT toward Helium (2,372 kJ/mol) — tight small shells hold on fiercely!" },
    };

    function matchesFilters(el) {
      if (ptState.familyFilter !== "all" && el.cat !== ptState.familyFilter) return false;
      if (ptState.stateFilter !== "all" && el.state !== ptState.stateFilter) return false;
      if (ptState.query.trim()) {
        const q = ptState.query.trim().toLowerCase();
        const hit =
          el.name.toLowerCase().includes(q) ||
          el.sym.toLowerCase() === q ||
          el.sym.toLowerCase().startsWith(q) ||
          String(el.z) === q;
        if (!hit) return false;
      }
      return true;
    }

    function cellStyleAndMetric(el) {
      const mode = ptState.heatmap;
      if (mode === "category") {
        return { cls: CATEGORY_META[el.cat].cls, style: "", metric: el.mass };
      }
      const meta = heatmapMeta[mode];
      const val = el[mode];
      if (val === null || val === undefined) {
        return { cls: "pt-no-data", style: "", metric: "—" };
      }
      const norm = (val - meta.min) / (meta.max - meta.min);
      return {
        cls: "",
        style: `background: ${heatmapColor(norm)}; border-color: rgba(15,23,42,0.18);`,
        metric: mode === "en" ? val.toFixed(2) : String(val),
      };
    }

    function buildCell(el, gridRow, gridCol) {
      const matched = matchesFilters(el);
      const selected = el.z === ptState.selectedZ;
      const sm = cellStyleAndMetric(el);
      return `
        <button
          type="button"
          class="pt-cell ${sm.cls} ${selected ? "selected" : ""} ${matched ? "" : "dimmed"}"
          style="grid-row:${gridRow};grid-column:${gridCol};${sm.style}"
          data-pt-z="${el.z}"
          title="${el.z} ${escHtml(el.name)} (${el.sym}) — ${CATEGORY_META[el.cat].label}"
        >
          <span class="pt-z">${el.z}</span>
          <span class="pt-sym">${escHtml(el.sym)}</span>
          <span class="pt-name">${escHtml(el.name)}</span>
          <span class="pt-metric">${escHtml(sm.metric)}</span>
        </button>
      `;
    }

    let gridHtml = "";
    // Main table (periods 1-7; 57-71 and 89-103 go to rows 9 and 10)
    ELEMENTS_118.forEach((el) => {
      if (el.z >= 57 && el.z <= 71) {
        gridHtml += buildCell(el, 9, el.z - 57 + 4);
      } else if (el.z >= 89 && el.z <= 103) {
        gridHtml += buildCell(el, 10, el.z - 89 + 4);
      } else {
        gridHtml += buildCell(el, el.period, el.group);
      }
    });

    // Placeholders in main table for Lanthanides & Actinides
    gridHtml += `<div class="pt-cell pt-placeholder" style="grid-row:6;grid-column:3">57–71<br/>La–Lu</div>`;
    gridHtml += `<div class="pt-cell pt-placeholder" style="grid-row:7;grid-column:3">89–103<br/>Ac–Lr</div>`;
    gridHtml += `<div class="pt-gap-row" style="grid-row:8;grid-column:1 / -1"></div>`;
    gridHtml += `<div class="pt-series-label" style="grid-row:9;grid-column:1 / 4">Lanthanides (57–71) →</div>`;
    gridHtml += `<div class="pt-series-label" style="grid-row:10;grid-column:1 / 4">Actinides (89–103) →</div>`;

    const sel = ELEMENTS_118[ptState.selectedZ - 1];
    const selCat = CATEGORY_META[sel.cat];
    const outerE = sel.shells[sel.shells.length - 1];
    const hmInfo = heatmapMeta[ptState.heatmap];

    container.innerHTML = `
      <div class="lab-header-card">
        <span class="meta-chip accent">Lab 1 of 6 · Complete 118-Element Explorer</span>
        <h1>Interactive Periodic Table</h1>
        <p>Explore all 118 elements, switch property heatmaps to spot periodic trends visually, filter by family or state of matter, and click any tile for its plain-English story.</p>
      </div>

      <div class="lab-panel">
        <div class="lab-toolbar">
          <input id="pt-search" class="lab-input" type="search" value="${escHtml(ptState.query)}" placeholder="Find element (e.g. Gold, Fe, 79)..." aria-label="Search periodic table" />
          <div class="lab-pill-row" role="group" aria-label="Heatmap mode">
            ${["category", "radius", "en", "ie"]
              .map(
                (m) => `<button type="button" class="chip-btn ${ptState.heatmap === m ? "active" : ""}" data-pt-heat="${m}">${heatmapMeta[m].label}</button>`
              )
              .join("")}
          </div>
          <select id="pt-state-select" class="lab-select" aria-label="Filter by state of matter at 25°C">
            <option value="all" ${ptState.stateFilter === "all" ? "selected" : ""}>State at 25°C: All</option>
            <option value="solid" ${ptState.stateFilter === "solid" ? "selected" : ""}>Solids</option>
            <option value="liquid" ${ptState.stateFilter === "liquid" ? "selected" : ""}>Liquids (Br, Hg)</option>
            <option value="gas" ${ptState.stateFilter === "gas" ? "selected" : ""}>Gases</option>
            <option value="unknown" ${ptState.stateFilter === "unknown" ? "selected" : ""}>Synthetic / Unknown</option>
          </select>
        </div>

        <div class="pt-legend-bar" role="group" aria-label="Filter by element family">
          <button type="button" class="chip-btn ${ptState.familyFilter === "all" ? "active" : ""}" data-pt-fam="all">All 118</button>
          ${Object.entries(CATEGORY_META)
            .map(
              ([key, info]) =>
                `<button type="button" class="chip-btn ${info.cls} ${ptState.familyFilter === key ? "active" : ""}" data-pt-fam="${key}">${info.label}</button>`
            )
            .join("")}
        </div>

        <div class="heatmap-legend">
          ${ptState.heatmap !== "category" ? `<span>Low</span><span class="heatmap-gradient"></span><span>High</span>` : `<span><strong>Tip:</strong></span>`}
          <span>${escHtml(hmInfo.trend)}</span>
        </div>

        <div class="pt-scroll-wrap">
          <div class="pt-grid">${gridHtml}</div>
        </div>

        <div class="element-detail-card" id="pt-detail-card">
          <div class="element-big-tile ${selCat.cls}">
            <div class="big-z">#${sel.z}</div>
            <div class="big-sym">${escHtml(sel.sym)}</div>
            <div class="big-mass">${escHtml(sel.mass)} u</div>
          </div>

          <div>
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:6px;">
              <h2 style="margin:0;font-size:1.35rem;">${escHtml(sel.name)} (${escHtml(sel.sym)})</h2>
              <span class="meta-chip accent">${selCat.label}</span>
              <span class="meta-chip">Period ${sel.period} · Group ${sel.group}</span>
              <span class="meta-chip">25°C: ${sel.state.toUpperCase()}</span>
            </div>
            <p style="margin:4px 0 10px;color:var(--text-secondary);"><strong>Everyday Life & Why It Matters:</strong> ${escHtml(sel.uses)}</p>

            <div class="element-stats-grid">
              <div class="stat-mini">
                <span class="stat-mini-label">Electron Shells</span>
                <span class="stat-mini-val">${sel.shells.join(" · ")}</span>
              </div>
              <div class="stat-mini">
                <span class="stat-mini-label">Configuration</span>
                <span class="stat-mini-val">${escHtml(sel.config)}</span>
              </div>
              <div class="stat-mini">
                <span class="stat-mini-label">Outer Shell e⁻</span>
                <span class="stat-mini-val">${outerE} e⁻</span>
              </div>
              <div class="stat-mini">
                <span class="stat-mini-label">Electronegativity</span>
                <span class="stat-mini-val">${sel.en !== null ? sel.en.toFixed(2) + " (Pauling)" : "Not defined"}</span>
              </div>
              <div class="stat-mini">
                <span class="stat-mini-label">Atomic Radius</span>
                <span class="stat-mini-val">${sel.radius} pm</span>
              </div>
              <div class="stat-mini">
                <span class="stat-mini-label">1st Ionization Energy</span>
                <span class="stat-mini-val">${sel.ie.toLocaleString()} kJ/mol</span>
              </div>
            </div>

            <div style="display:flex;gap:8px;margin-top:10px;">
              <button type="button" class="btn-secondary" id="pt-prev-btn" ${sel.z <= 1 ? "disabled" : ""}>← Previous (#${Math.max(1, sel.z - 1)})</button>
              <button type="button" class="btn-secondary" id="pt-next-btn" ${sel.z >= 118 ? "disabled" : ""}>Next (#${Math.min(118, sel.z + 1)}) →</button>
            </div>
          </div>

          <div style="text-align:center;">
            ${renderMiniBohrSvg(sel.shells, sel.sym)}
            <div style="font-size:0.74rem;color:var(--text-muted);margin-top:2px;">Shell Diagram (${sel.z} e⁻)</div>
          </div>
        </div>
      </div>
    `;

    // Wire events
    container.querySelectorAll("[data-pt-z]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ptState.selectedZ = Number(btn.getAttribute("data-pt-z"));
        renderPeriodicTableLab(container);
      });
    });

    container.querySelectorAll("[data-pt-heat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ptState.heatmap = btn.getAttribute("data-pt-heat");
        renderPeriodicTableLab(container);
      });
    });

    container.querySelectorAll("[data-pt-fam]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ptState.familyFilter = btn.getAttribute("data-pt-fam");
        renderPeriodicTableLab(container);
      });
    });

    const stateSel = container.querySelector("#pt-state-select");
    if (stateSel) {
      stateSel.addEventListener("change", (e) => {
        ptState.stateFilter = e.target.value;
        renderPeriodicTableLab(container);
      });
    }

    const searchInput = container.querySelector("#pt-search");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        ptState.query = e.target.value;
        // Re-render smoothly and preserve cursor focus
        renderPeriodicTableLab(container);
        const again = container.querySelector("#pt-search");
        if (again) {
          again.focus();
          again.setSelectionRange(again.value.length, again.value.length);
        }
      });
    }

    const prevBtn = container.querySelector("#pt-prev-btn");
    const nextBtn = container.querySelector("#pt-next-btn");
    if (prevBtn) prevBtn.addEventListener("click", () => { if (ptState.selectedZ > 1) { ptState.selectedZ--; renderPeriodicTableLab(container); } });
    if (nextBtn) nextBtn.addEventListener("click", () => { if (ptState.selectedZ < 118) { ptState.selectedZ++; renderPeriodicTableLab(container); } });
  }

  // =========================================================================
  // LAB 2: ATOM & ELECTRON SHELL BUILDER (Z = 1..20)
  // =========================================================================
  const STABLE_NEUTRONS = {
    1: [0, 1],
    2: [1, 2],
    3: [3, 4],
    4: [5],
    5: [5, 6],
    6: [6, 7],
    7: [7, 8],
    8: [8, 9, 10],
    9: [10],
    10: [10, 11, 12],
    11: [12],
    12: [12, 13, 14],
    13: [14],
    14: [14, 15, 16],
    15: [16],
    16: [16, 17, 18, 20],
    17: [18, 20],
    18: [18, 20, 22],
    19: [20, 22],
    20: [20, 22, 23, 24, 26],
  };

  const atomState = { p: 6, n: 6, e: 6 };

  function computeShells20(electrons) {
    const caps = [2, 8, 8, 2];
    let rem = Math.max(0, Math.min(20, electrons));
    const shells = [];
    for (const cap of caps) {
      if (rem <= 0) break;
      const take = Math.min(rem, cap);
      shells.push(take);
      rem -= take;
    }
    return shells;
  }

  function computeElectronConfig20(electrons) {
    if (electrons <= 0) return "(no electrons — bare nucleus)";
    const subshells = [
      ["1s", 2],
      ["2s", 2],
      ["2p", 6],
      ["3s", 2],
      ["3p", 6],
      ["4s", 2],
    ];
    const supDigits = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
    let rem = electrons;
    const parts = [];
    for (const [label, cap] of subshells) {
      if (rem <= 0) break;
      const take = Math.min(rem, cap);
      const sup = String(take).split("").map((d) => supDigits[d]).join("");
      parts.push(`${label}${sup}`);
      rem -= take;
    }
    return parts.join(" ");
  }

  function formatCharge(charge) {
    if (charge === 0) return "";
    if (charge === 1) return "+";
    if (charge === -1) return "−";
    return charge > 0 ? `${charge}+` : `${Math.abs(charge)}−`;
  }

  function renderAtomSvg(p, n, e) {
    const size = 360;
    const cx = size / 2;
    const cy = size / 2;
    const shellRadii = [50, 82, 114, 144];
    const shells = computeShells20(e);

    // Draw concentric shell rings
    let ringsSvg = "";
    shellRadii.forEach((r, idx) => {
      const active = idx < shells.length;
      const isValence = idx === shells.length - 1;
      ringsSvg += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${isValence ? "#0d9488" : "#94a3b8"}" stroke-width="${isValence ? 2 : 1.2}" stroke-dasharray="${active ? "none" : "4 4"}" stroke-opacity="${active ? 0.75 : 0.32}"/>`;
      ringsSvg += `<text x="${cx + r + 3}" y="${cy - 4}" font-size="9.5" fill="#64748b" font-weight="700">n=${idx + 1}</text>`;
    });

    // Pack protons and neutrons in a tidy spiral nucleus
    const nucleons = [];
    for (let i = 0; i < Math.max(p, n); i++) {
      if (i < p) nucleons.push("p");
      if (i < n) nucleons.push("n");
    }
    const goldenAngle = 2.3999632;
    let nucSvg = "";
    nucleons.forEach((kind, idx) => {
      const rad = idx === 0 ? 0 : Math.min(28, 6.2 * Math.sqrt(idx));
      const ang = idx * goldenAngle;
      const nx = cx + rad * Math.cos(ang);
      const ny = cy + rad * Math.sin(ang);
      const fill = kind === "p" ? "#ef4444" : "#64748b";
      const stroke = kind === "p" ? "#b91c1c" : "#334155";
      nucSvg += `<circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="6.3" fill="${fill}" stroke="${stroke}" stroke-width="1"/>`;
      if (nucleons.length <= 24) {
        nucSvg += `<text x="${nx.toFixed(1)}" y="${(ny + 3).toFixed(1)}" text-anchor="middle" font-size="7.5" font-weight="800" fill="#ffffff">${kind === "p" ? "+" : ""}</text>`;
      }
    });

    // Electrons on shells
    let eSvg = "";
    shells.forEach((count, sIdx) => {
      const r = shellRadii[sIdx];
      const isValence = sIdx === shells.length - 1;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 - Math.PI / 2;
        const ex = cx + r * Math.cos(ang);
        const ey = cy + r * Math.sin(ang);
        eSvg += `
          <g>
            <circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="${isValence ? 8 : 6.8}" fill="${isValence ? "#0d9488" : "#2563eb"}" stroke="#ffffff" stroke-width="1.5"/>
            <text x="${ex.toFixed(1)}" y="${(ey + 3).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="800" fill="#ffffff">−</text>
          </g>
        `;
      }
    });

    return `
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Bohr atom diagram">
        ${ringsSvg}
        <circle cx="${cx}" cy="${cy}" r="34" fill="rgba(239, 68, 68, 0.08)"/>
        ${nucSvg}
        ${eSvg}
      </svg>
    `;
  }

  function renderAtomBuilderLab(container) {
    const { p, n, e } = atomState;
    const el = ELEMENTS_118[p - 1];
    const massNum = p + n;
    const charge = p - e;
    const isStable = (STABLE_NEUTRONS[p] || []).includes(n);
    const shells = computeShells20(e);
    const valence = shells.length ? shells[shells.length - 1] : 0;
    const config = computeElectronConfig20(e);

    let chargeLabel = "Neutral Atom";
    let chargeClass = "good";
    let chargeExplain = "Equal protons (+) and electrons (−), so the electrical charges cancel to 0.";
    if (charge > 0) {
      chargeLabel = `Cation (+${charge})`;
      chargeClass = "info";
      chargeExplain = `Has ${charge} fewer electron${charge > 1 ? "s" : ""} than protons — positive net charge!`;
    } else if (charge < 0) {
      chargeLabel = `Anion (${charge})`;
      chargeClass = "warn";
      chargeExplain = `Has ${Math.abs(charge)} extra electron${Math.abs(charge) > 1 ? "s" : ""} compared to protons — negative net charge!`;
    }

    const isMetal = ["alkali", "alkaline", "transition", "post-transition"].includes(el.cat);
    let valenceHint = "";
    if (p === 1) {
      if (e === 0) {
        valenceHint = "Bare proton (H⁺ ion) — the exact particle that makes acids acidic!";
      } else if (e === 1) {
        valenceHint = "1 valence electron (nonmetal!) — Hydrogen loves sharing 1 electron in covalent bonds (or gaining 1 to become H⁻) to complete its n=1 duet shell!";
      } else if (e === 2) {
        valenceHint = "Full n=1 duet shell (H⁻ hydride ion — same 2-electron shell as Helium!).";
      } else {
        valenceHint = "Extra electrons beyond Hydrogen's 1st shell — extremely unstable anion!";
      }
    } else if (e === 0) {
      valenceHint = "Bare nucleus — zero electrons present.";
    } else if ((shells.length === 1 && valence === 2) || (shells.length > 1 && valence === 8)) {
      valenceHint = "Full outer shell (Noble Gas stability — very happy and unreactive!).";
    } else if (valence <= 3) {
      if (isMetal) {
        valenceHint = `${valence} valence electron${valence > 1 ? "s" : ""} — metals like ${el.name} tend to LOSE outer electrons to reveal a full inner shell.`;
      } else if (el.cat === "metalloid") {
        valenceHint = `${valence} valence electron${valence > 1 ? "s" : ""} — metalloids like ${el.name} usually share electrons in covalent bonds (Boron even stabilizes with 6 shared electrons!).`;
      } else {
        valenceHint = `${valence} outer electron${valence > 1 ? "s" : ""} currently present on this ${el.name} ion — as a nonmetal, ${el.name} normally holds onto or gains electrons rather than losing them.`;
      }
    } else if (valence >= 5) {
      const need = 8 - valence;
      valenceHint = `${valence} valence electrons — needs just ${need} more electron${need > 1 ? "s" : ""} to complete a full octet!`;
    } else {
      valenceHint = "4 valence electrons — right in the middle! Loves sharing electrons via covalent bonds.";
    }

    const presets = [
      { label: "Neutral Carbon-12", p: 6, n: 6, e: 6 },
      { label: "Carbon-14 (Radioactive)", p: 6, n: 8, e: 6 },
      { label: "Sodium Ion (Na⁺)", p: 11, n: 12, e: 10 },
      { label: "Chloride Ion (Cl⁻)", p: 17, n: 18, e: 18 },
      { label: "Oxide Ion (O²⁻)", p: 8, n: 8, e: 10 },
      { label: "Calcium (Ca)", p: 20, n: 20, e: 20 },
    ];

    container.innerHTML = `
      <div class="lab-header-card">
        <span class="meta-chip accent">Lab 2 of 6 · Atomic Structure & Shells (Z = 1–20)</span>
        <h1>Atom & Electron Shell Builder</h1>
        <p>Add or remove protons, neutrons, and electrons. Watch how <strong>protons</strong> decide the element's identity, <strong>neutrons</strong> affect isotope stability, and <strong>electrons</strong> set charge and chemical personality!</p>
      </div>

      <div class="lab-panel">
        <div class="lab-pill-row" style="margin-bottom:16px;">
          <span style="font-size:0.8rem;font-weight:700;color:var(--text-muted);align-self:center;">Quick Presets:</span>
          ${presets
            .map(
              (pr, idx) => `<button type="button" class="chip-btn" data-atom-preset="${idx}">${escHtml(pr.label)}</button>`
            )
            .join("")}
        </div>

        <div class="lab-two-col">
          <div class="svg-stage">
            ${renderAtomSvg(p, n, e)}
            <div style="display:flex;gap:14px;font-size:0.78rem;color:var(--text-muted);margin-top:6px;">
              <span><strong style="color:#ef4444;">●</strong> Proton (+)</span>
              <span><strong style="color:#64748b;">●</strong> Neutron (0)</span>
              <span><strong style="color:#2563eb;">●</strong> Core e⁻</span>
              <span><strong style="color:#0d9488;">●</strong> Valence e⁻</span>
            </div>
          </div>

          <div>
            <div class="nuclide-card">
              <div class="nuclide-symbol-box" aria-label="Nuclide notation">
                <div class="nuclide-nums">
                  <span title="Mass Number A">${massNum}</span>
                  <span title="Atomic Number Z">${p}</span>
                </div>
                <div class="nuclide-sym">${escHtml(el.sym)}</div>
                <div class="nuclide-charge">${escHtml(formatCharge(charge))}</div>
              </div>
              <div>
                <h2 style="margin:0 0 4px;font-size:1.3rem;">${escHtml(el.name)}-${massNum}</h2>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">
                  <span class="status-pill ${chargeClass}">${escHtml(chargeLabel)}</span>
                  <span class="status-pill ${isStable ? "good" : "danger"}">${isStable ? "✓ Stable Isotope" : "☢ Unstable / Radioactive"}</span>
                </div>
              </div>
            </div>

            <!-- Particle Steppers -->
            <div class="particle-stepper">
              <div>
                <strong style="color:#ef4444;">Protons (p⁺)</strong>
                <div style="font-size:0.75rem;color:var(--text-muted);">Sets element identity (Z = 1–20)</div>
              </div>
              <div class="stepper-controls">
                <button type="button" class="step-btn" data-atom-adj="p,-1" ${p <= 1 ? "disabled" : ""}>−</button>
                <span class="step-val" id="atom-p-val">${p}</span>
                <button type="button" class="step-btn" data-atom-adj="p,1" ${p >= 20 ? "disabled" : ""}>+</button>
              </div>
            </div>

            <div class="particle-stepper">
              <div>
                <strong style="color:#64748b;">Neutrons (n⁰)</strong>
                <div style="font-size:0.75rem;color:var(--text-muted);">Adds mass & glues nucleus (0–24)</div>
              </div>
              <div class="stepper-controls">
                <button type="button" class="step-btn" data-atom-adj="n,-1" ${n <= 0 ? "disabled" : ""}>−</button>
                <span class="step-val" id="atom-n-val">${n}</span>
                <button type="button" class="step-btn" data-atom-adj="n,1" ${n >= 24 ? "disabled" : ""}>+</button>
              </div>
            </div>

            <div class="particle-stepper">
              <div>
                <strong style="color:#2563eb;">Electrons (e⁻)</strong>
                <div style="font-size:0.75rem;color:var(--text-muted);">Controls charge & bonding (0–20)</div>
              </div>
              <div class="stepper-controls">
                <button type="button" class="step-btn" data-atom-adj="e,-1" ${e <= 0 ? "disabled" : ""}>−</button>
                <span class="step-val" id="atom-e-val">${e}</span>
                <button type="button" class="step-btn" data-atom-adj="e,1" ${e >= 20 ? "disabled" : ""}>+</button>
              </div>
            </div>

            <div class="element-stats-grid">
              <div class="stat-mini">
                <span class="stat-mini-label">Mass Number (A = p+n)</span>
                <span class="stat-mini-val">${massNum}</span>
              </div>
              <div class="stat-mini">
                <span class="stat-mini-label">Net Charge (p − e)</span>
                <span class="stat-mini-val">${charge > 0 ? "+" + charge : charge}</span>
              </div>
              <div class="stat-mini">
                <span class="stat-mini-label">Shell Filling (2,8,8,2)</span>
                <span class="stat-mini-val">${shells.length ? shells.join(" · ") : "0"}</span>
              </div>
              <div class="stat-mini">
                <span class="stat-mini-label">Valence Electrons</span>
                <span class="stat-mini-val">${valence}</span>
              </div>
            </div>

            <div class="stat-mini" style="margin-bottom:10px;">
              <span class="stat-mini-label">Electron Configuration</span>
              <span class="stat-mini-val" style="font-family:var(--font-mono);">${escHtml(config)}</span>
            </div>

            <div class="callout callout-idea" style="margin:0;font-size:0.86rem;">
              <div><strong>Charge:</strong> ${escHtml(chargeExplain)}</div>
              <div style="margin-top:4px;"><strong>Chemistry Clue:</strong> ${escHtml(valenceHint)}</div>
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-atom-adj]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [part, deltaStr] = btn.getAttribute("data-atom-adj").split(",");
        const d = Number(deltaStr);
        if (part === "p") atomState.p = Math.max(1, Math.min(20, atomState.p + d));
        if (part === "n") atomState.n = Math.max(0, Math.min(24, atomState.n + d));
        if (part === "e") atomState.e = Math.max(0, Math.min(20, atomState.e + d));
        renderAtomBuilderLab(container);
      });
    });

    container.querySelectorAll("[data-atom-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pr = presets[Number(btn.getAttribute("data-atom-preset"))];
        atomState.p = pr.p;
        atomState.n = pr.n;
        atomState.e = pr.e;
        renderAtomBuilderLab(container);
      });
    });
  }

  // =========================================================================
  // LAB 3: CHEMICAL BOND & POLARITY EXPLORER
  // =========================================================================
  const BOND_ELEMENTS = [
    { sym: "H", name: "Hydrogen", en: 2.20, kind: "nonmetal", valence: 1, ion: "H⁺" },
    { sym: "Li", name: "Lithium", en: 0.98, kind: "metal", valence: 1, ion: "Li⁺" },
    { sym: "Be", name: "Beryllium", en: 1.57, kind: "metal", valence: 2, ion: "Be²⁺" },
    { sym: "B", name: "Boron", en: 2.04, kind: "metalloid", valence: 3, ion: "B³⁺" },
    { sym: "C", name: "Carbon", en: 2.55, kind: "nonmetal", valence: 4, ion: "C⁴⁻" },
    { sym: "N", name: "Nitrogen", en: 3.04, kind: "nonmetal", valence: 5, ion: "N³⁻" },
    { sym: "O", name: "Oxygen", en: 3.44, kind: "nonmetal", valence: 6, ion: "O²⁻" },
    { sym: "F", name: "Fluorine", en: 3.98, kind: "nonmetal", valence: 7, ion: "F⁻" },
    { sym: "Na", name: "Sodium", en: 0.93, kind: "metal", valence: 1, ion: "Na⁺" },
    { sym: "Mg", name: "Magnesium", en: 1.31, kind: "metal", valence: 2, ion: "Mg²⁺" },
    { sym: "Al", name: "Aluminum", en: 1.61, kind: "metal", valence: 3, ion: "Al³⁺" },
    { sym: "Si", name: "Silicon", en: 1.90, kind: "metalloid", valence: 4, ion: "Si⁴⁻" },
    { sym: "P", name: "Phosphorus", en: 2.19, kind: "nonmetal", valence: 5, ion: "P³⁻" },
    { sym: "S", name: "Sulfur", en: 2.58, kind: "nonmetal", valence: 6, ion: "S²⁻" },
    { sym: "Cl", name: "Chlorine", en: 3.16, kind: "nonmetal", valence: 7, ion: "Cl⁻" },
    { sym: "K", name: "Potassium", en: 0.82, kind: "metal", valence: 1, ion: "K⁺" },
    { sym: "Ca", name: "Calcium", en: 1.00, kind: "metal", valence: 2, ion: "Ca²⁺" },
    { sym: "Fe", name: "Iron", en: 1.83, kind: "metal", valence: 2, ion: "Fe²⁺" },
    { sym: "Cu", name: "Copper", en: 1.90, kind: "metal", valence: 1, ion: "Cu²⁺" },
    { sym: "Br", name: "Bromine", en: 2.96, kind: "nonmetal", valence: 7, ion: "Br⁻" },
    { sym: "Ag", name: "Silver", en: 1.93, kind: "metal", valence: 1, ion: "Ag⁺" },
    { sym: "I", name: "Iodine", en: 2.66, kind: "nonmetal", valence: 7, ion: "I⁻" },
  ];

  const bondState = { a: "H", b: "O" };

  function classifyBond(elA, elB) {
    const diff = Math.abs(elA.en - elB.en);
    const bothMetals = elA.kind === "metal" && elB.kind === "metal";
    const oneMetal = (elA.kind === "metal") !== (elB.kind === "metal");

    if (bothMetals) {
      return {
        type: "Metallic Bond",
        badgeClass: "warn",
        diff,
        mode: "metallic",
        summary: "Both atoms are metals with loosely held outer electrons. Instead of locking electrons between two atoms, they pool them into a mobile 'sea of electrons'!",
        properties: "Shiny luster, conducts heat & electricity as a solid, bends into sheets/wires without shattering.",
      };
    }
    if (oneMetal && diff >= 1.7) {
      return {
        type: "Ionic Bond",
        badgeClass: "danger",
        diff,
        mode: "ionic",
        summary: "Metal + nonmetal with a lopsided electronegativity tug-of-war (ΔEN ≥ 1.7)! The nonmetal pulls electron(s) away from the metal, forming oppositely charged ions that lock together.",
        properties: "High melting point, forms brittle crystal lattices, conducts electricity when dissolved in water or melted.",
      };
    }
    if (!oneMetal && diff >= 1.7) {
      return {
        type: "Strongly Polar Covalent Bond",
        badgeClass: "info",
        diff,
        mode: "polar",
        summary: "Even though ΔEN ≥ 1.7, both atoms are nonmetals/metalloids — neither readily gives up electrons to build an ionic salt lattice! Instead, they share electrons very unequally with strong δ+ and δ− partial charges (just like HF or BF₃).",
        properties: "Discrete molecules (often gases or liquids at room temperature) with powerful bond dipoles and strong intermolecular attractions.",
      };
    }
    if (diff >= 0.4) {
      const note = oneMetal
        ? " (Metal + nonmetal with borderline ΔEN < 1.7: shows significant covalent sharing alongside strong polarity!)"
        : "";
      return {
        type: "Polar Covalent Bond",
        badgeClass: "info",
        diff,
        mode: "polar",
        summary: `The two atoms share electrons, but unequally (0.4 ≤ ΔEN < 1.7). The stronger atom pulls the electron cloud closer, creating partial charges δ+ and δ−!${note}`,
        properties: "Has a permanent bond dipole; molecules like H₂O and HCl attract other polar molecules strongly.",
      };
    }
    return {
      type: "Nonpolar Covalent Bond",
      badgeClass: "good",
      diff,
      mode: "nonpolar",
      summary: "The electronegativity tug-of-war is a tie or near-tie (ΔEN < 0.4)! Electrons are shared fairly right down the middle with no significant partial charges.",
      properties: "Symmetric electron cloud; tends to dissolve in oily/nonpolar solvents rather than water.",
    };
  }

  function renderBondSvg(elA, elB, info) {
    // Orient so left = lower EN, right = higher EN for super clear dipole/transfer arrows
    let left = elA;
    let right = elB;
    if (elA.en > elB.en) {
      left = elB;
      right = elA;
    }

    if (info.mode === "metallic") {
      let lattice = "";
      const xs = [90, 165, 240, 315];
      const ys = [72, 138];
      ys.forEach((y, row) => {
        xs.forEach((x, col) => {
          const sym = (row + col) % 2 === 0 ? elA.sym : elB.sym;
          lattice += `
            <circle cx="${x}" cy="${y}" r="22" fill="#f59e0b" fill-opacity="0.28" stroke="#d97706" stroke-width="2"/>
            <text x="${x}" y="${y + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="currentColor">${escHtml(sym)}⁺</text>
          `;
        });
      });
      const eDots = [[60,55],[128,45],[205,52],[280,48],[345,62],[125,105],[200,108],[278,104],[72,165],[150,172],[232,168],[322,168]];
      const sea = eDots
        .map(([ex, ey]) => `<circle cx="${ex}" cy="${ey}" r="5.5" fill="#2563eb"/><text x="${ex}" y="${ey + 2.5}" text-anchor="middle" font-size="7" font-weight="800" fill="#fff">−</text>`)
        .join("");

      return `
        <svg width="410" height="215" viewBox="0 0 410 215" role="img" aria-label="Metallic bond electron sea">
          <rect x="24" y="22" width="362" height="170" rx="18" fill="#3b82f6" fill-opacity="0.12" stroke="#3b82f6" stroke-dasharray="6 4"/>
          ${lattice}
          ${sea}
          <text x="205" y="206" text-anchor="middle" font-size="11.5" font-weight="700" fill="#64748b">Delocalized 'Sea of Electrons' flowing freely among metal cations</text>
        </svg>
      `;
    }

    if (info.mode === "ionic") {
      return `
        <svg width="410" height="215" viewBox="0 0 410 215" role="img" aria-label="Ionic bond electron transfer">
          <defs>
            <marker id="arrow-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#e11d48"/>
            </marker>
          </defs>
          <!-- Electron transfer arc -->
          <path d="M 130 74 Q 205 18 274 70" fill="none" stroke="#e11d48" stroke-width="2.6" stroke-dasharray="5 3" marker-end="url(#arrow-red)"/>
          <text x="205" y="34" text-anchor="middle" font-size="11.5" font-weight="800" fill="#e11d48">Electron(s) transferred!</text>

          <!-- Cation (smaller) -->
          <circle cx="115" cy="116" r="34" fill="#ef4444" fill-opacity="0.16" stroke="#ef4444" stroke-width="2.5"/>
          <text x="115" y="121" text-anchor="middle" font-size="20" font-weight="800" fill="currentColor">${escHtml(left.ion)}</text>
          <text x="115" y="168" text-anchor="middle" font-size="11.5" font-weight="700" fill="#ef4444">Cation (+)</text>

          <!-- Electrostatic attraction -->
          <line x1="158" y1="116" x2="235" y2="116" stroke="#0d9488" stroke-width="2.5" stroke-dasharray="4 4"/>
          <text x="196" y="106" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0d9488">Electrostatic Pull</text>

          <!-- Anion (larger with gained electron cloud) -->
          <circle cx="290" cy="116" r="46" fill="#2563eb" fill-opacity="0.18" stroke="#2563eb" stroke-width="2.5"/>
          <text x="290" y="121" text-anchor="middle" font-size="20" font-weight="800" fill="currentColor">${escHtml(right.ion)}</text>
          <text x="290" y="180" text-anchor="middle" font-size="11.5" font-weight="700" fill="#2563eb">Anion (−)</text>
          <!-- Extra valence dots on anion -->
          <circle cx="248" cy="110" r="4.5" fill="#e11d48"/>
          <circle cx="248" cy="123" r="4.5" fill="#2563eb"/>
        </svg>
      `;
    }

    if (info.mode === "polar") {
      return `
        <svg width="410" height="215" viewBox="0 0 410 215" role="img" aria-label="Polar covalent bond visualization">
          <defs>
            <linearGradient id="polar-cloud" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#ef4444" stop-opacity="0.14"/>
              <stop offset="45%" stop-color="#3b82f6" stop-opacity="0.2"/>
              <stop offset="100%" stop-color="#2563eb" stop-opacity="0.46"/>
            </linearGradient>
            <marker id="dipole-tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563eb"/>
            </marker>
          </defs>
          <!-- Pear-shaped unequal electron cloud -->
          <path d="M 122 86 C 175 74, 240 50, 294 56 C 344 62, 358 100, 358 118 C 358 136, 344 174, 294 180 C 240 186, 175 162, 122 150 C 86 142, 78 132, 78 118 C 78 104, 86 94, 122 86 Z" fill="url(#polar-cloud)" stroke="#2563eb" stroke-width="1.8"/>

          <!-- Dipole arrow above -->
          <line x1="120" y1="36" x2="290" y2="36" stroke="#2563eb" stroke-width="2.5" marker-end="url(#dipole-tip)"/>
          <line x1="134" y1="27" x2="134" y2="45" stroke="#2563eb" stroke-width="2.5"/>
          <text x="205" y="24" text-anchor="middle" font-size="11" font-weight="700" fill="#2563eb">Bond Dipole (e⁻ pulled toward ${escHtml(right.sym)})</text>

          <!-- Atom nuclei -->
          <circle cx="122" cy="118" r="24" fill="var(--bg-surface)" stroke="#ef4444" stroke-width="2"/>
          <text x="122" y="124" text-anchor="middle" font-size="18" font-weight="800" fill="currentColor">${escHtml(left.sym)}</text>
          <text x="122" y="176" text-anchor="middle" font-size="15" font-weight="800" fill="#ef4444">δ+</text>

          <circle cx="290" cy="118" r="26" fill="var(--bg-surface)" stroke="#2563eb" stroke-width="2"/>
          <text x="290" y="124" text-anchor="middle" font-size="18" font-weight="800" fill="currentColor">${escHtml(right.sym)}</text>
          <text x="290" y="198" text-anchor="middle" font-size="15" font-weight="800" fill="#2563eb">δ−</text>

          <!-- Shared electron pair shifted right -->
          <circle cx="234" cy="111" r="5.5" fill="#0d9488" stroke="#fff" stroke-width="1.2"/>
          <circle cx="234" cy="126" r="5.5" fill="#0d9488" stroke="#fff" stroke-width="1.2"/>
        </svg>
      `;
    }

    // Nonpolar covalent
    return `
      <svg width="410" height="215" viewBox="0 0 410 215" role="img" aria-label="Nonpolar covalent bond visualization">
        <rect x="76" y="68" width="258" height="96" rx="48" fill="#10b981" fill-opacity="0.18" stroke="#059669" stroke-width="2"/>
        <circle cx="136" cy="116" r="25" fill="var(--bg-surface)" stroke="#059669" stroke-width="2"/>
        <text x="136" y="122" text-anchor="middle" font-size="18" font-weight="800" fill="currentColor">${escHtml(left.sym)}</text>

        <circle cx="274" cy="116" r="25" fill="var(--bg-surface)" stroke="#059669" stroke-width="2"/>
        <text x="274" y="122" text-anchor="middle" font-size="18" font-weight="800" fill="currentColor">${escHtml(right.sym)}</text>

        <!-- Shared electron pair centered -->
        <circle cx="205" cy="108" r="5.5" fill="#059669" stroke="#fff" stroke-width="1.2"/>
        <circle cx="205" cy="124" r="5.5" fill="#059669" stroke="#fff" stroke-width="1.2"/>
        <text x="205" y="190" text-anchor="middle" font-size="11.5" font-weight="700" fill="#059669">Balanced electron cloud — shared equally down the middle!</text>
      </svg>
    `;
  }

  function renderBondingLab(container) {
    const elA = BOND_ELEMENTS.find((x) => x.sym === bondState.a) || BOND_ELEMENTS[0];
    const elB = BOND_ELEMENTS.find((x) => x.sym === bondState.b) || BOND_ELEMENTS[6];
    const info = classifyBond(elA, elB);
    const gaugePct = Math.min(100, (info.diff / 3.3) * 100);

    const presets = [
      { label: "H – H (Nonpolar)", a: "H", b: "H" },
      { label: "C – H (Nonpolar)", a: "C", b: "H" },
      { label: "H – O (Polar / Water)", a: "H", b: "O" },
      { label: "H – Cl (Polar)", a: "H", b: "Cl" },
      { label: "Na – Cl (Ionic / Salt)", a: "Na", b: "Cl" },
      { label: "Mg – O (Strong Ionic)", a: "Mg", b: "O" },
      { label: "Cu – Cu (Metallic)", a: "Cu", b: "Cu" },
    ];

    container.innerHTML = `
      <div class="lab-header-card">
        <span class="meta-chip accent">Lab 3 of 6 · Electronegativity & Bonding Spectrum</span>
        <h1>Chemical Bond & Polarity Explorer</h1>
        <p>Pick any two elements to watch the electronegativity tug-of-war! See instantly whether they share electrons equally, share unequally (δ+/δ−), transfer electrons to form ions, or pool them into a metallic sea.</p>
      </div>

      <div class="lab-panel">
        <div class="lab-pill-row" style="margin-bottom:16px;">
          <span style="font-size:0.8rem;font-weight:700;color:var(--text-muted);align-self:center;">Classic Pairs:</span>
          ${presets
            .map((pr, idx) => `<button type="button" class="chip-btn" data-bond-preset="${idx}">${escHtml(pr.label)}</button>`)
            .join("")}
        </div>

        <div class="lab-two-col">
          <div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;">
              <label style="display:flex;flex-direction:column;gap:5px;font-size:0.82rem;font-weight:700;">
                Atom A
                <select id="bond-sel-a" class="lab-select">
                  ${BOND_ELEMENTS.map((x) => `<option value="${x.sym}" ${x.sym === elA.sym ? "selected" : ""}>${x.sym} — ${x.name} (EN ${x.en.toFixed(2)})</option>`).join("")}
                </select>
              </label>
              <label style="display:flex;flex-direction:column;gap:5px;font-size:0.82rem;font-weight:700;">
                Atom B
                <select id="bond-sel-b" class="lab-select">
                  ${BOND_ELEMENTS.map((x) => `<option value="${x.sym}" ${x.sym === elB.sym ? "selected" : ""}>${x.sym} — ${x.name} (EN ${x.en.toFixed(2)})</option>`).join("")}
                </select>
              </label>
            </div>

            <div class="svg-stage">
              ${renderBondSvg(elA, elB, info)}
            </div>
          </div>

          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
              <h2 style="margin:0;font-size:1.35rem;">${escHtml(elA.sym)} + ${escHtml(elB.sym)}</h2>
              <span class="status-pill ${info.badgeClass}" style="font-size:0.88rem;padding:5px 12px;">${escHtml(info.type)}</span>
            </div>

            <div class="element-stats-grid">
              <div class="stat-mini">
                <span class="stat-mini-label">${escHtml(elA.name)} EN</span>
                <span class="stat-mini-val">${elA.en.toFixed(2)} (${elA.kind})</span>
              </div>
              <div class="stat-mini">
                <span class="stat-mini-label">${escHtml(elB.name)} EN</span>
                <span class="stat-mini-val">${elB.en.toFixed(2)} (${elB.kind})</span>
              </div>
              <div class="stat-mini">
                <span class="stat-mini-label">Difference ΔEN</span>
                <span class="stat-mini-val" style="color:var(--accent-text);">${info.diff.toFixed(2)}</span>
              </div>
            </div>

            <div class="en-gauge-wrap">
              <div style="font-size:0.78rem;font-weight:700;color:var(--text-muted);">Electronegativity Difference Spectrum (ΔEN = |EN₁ − EN₂|)</div>
              <div class="en-gauge-bar">
                <div class="en-gauge-marker" style="left:${gaugePct.toFixed(1)}%;" title="ΔEN = ${info.diff.toFixed(2)}"></div>
              </div>
              <div class="en-gauge-ticks" aria-hidden="true">
                <span class="en-tick tick-left">0.0 Nonpolar</span>
                <span class="en-tick tick-mid" style="left:12.1%;">0.4</span>
                <span class="en-tick tick-mid" style="left:31.8%;">Polar Covalent</span>
                <span class="en-tick tick-mid" style="left:51.5%;">1.7 Ionic*</span>
                <span class="en-tick tick-right">3.3</span>
              </div>
              <div style="font-size:0.7rem;color:var(--text-muted);margin-top:2px;">*Ionic lattices typically require ΔEN ≥ 1.7 AND a metal + nonmetal pair.</div>
            </div>

            <div class="callout callout-idea" style="margin:12px 0;font-size:0.9rem;">
              <strong>What's Happening:</strong> ${escHtml(info.summary)}
            </div>

            <div class="callout callout-note" style="margin:0;font-size:0.88rem;">
              <strong>Everyday Properties:</strong> ${escHtml(info.properties)}
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelector("#bond-sel-a").addEventListener("change", (e) => {
      bondState.a = e.target.value;
      renderBondingLab(container);
    });
    container.querySelector("#bond-sel-b").addEventListener("change", (e) => {
      bondState.b = e.target.value;
      renderBondingLab(container);
    });
    container.querySelectorAll("[data-bond-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pr = presets[Number(btn.getAttribute("data-bond-preset"))];
        bondState.a = pr.a;
        bondState.b = pr.b;
        renderBondingLab(container);
      });
    });
  }

  // =========================================================================
  // LAB 4: CHEMICAL EQUATION BALANCER LAB (12 CURATED REAL REACTIONS)
  // =========================================================================
  const EQUATIONS_12 = [
    {
      id: "eq1",
      title: "Water Synthesis",
      type: "Synthesis",
      difficulty: "Easy",
      reactants: [{ formula: "H2", atoms: { H: 2 } }, { formula: "O2", atoms: { O: 2 } }],
      products: [{ formula: "H2O", atoms: { H: 2, O: 1 } }],
      solution: [2, 1, 2],
      hint: "Oxygen starts with 2 on the left but only 1 in H₂O. Put a 2 in front of H₂O, then fix H₂!",
    },
    {
      id: "eq2",
      title: "Table Salt Formation",
      type: "Synthesis",
      difficulty: "Easy",
      reactants: [{ formula: "Na", atoms: { Na: 1 } }, { formula: "Cl2", atoms: { Cl: 2 } }],
      products: [{ formula: "NaCl", atoms: { Na: 1, Cl: 1 } }],
      solution: [2, 1, 2],
      hint: "Chlorine comes as a pair (Cl₂). Make 2 NaCl on the right, then balance Na on the left.",
    },
    {
      id: "eq3",
      title: "Haber-Bosch Ammonia",
      type: "Synthesis",
      difficulty: "Medium",
      reactants: [{ formula: "N2", atoms: { N: 2 } }, { formula: "H2", atoms: { H: 2 } }],
      products: [{ formula: "NH3", atoms: { N: 1, H: 3 } }],
      solution: [1, 3, 2],
      hint: "Balance Nitrogen first by putting 2 in front of NH₃. Now count how many H atoms are on the right (2 × 3 = 6)!",
    },
    {
      id: "eq4",
      title: "Hydrogen Peroxide Breakdown",
      type: "Decomposition",
      difficulty: "Easy",
      reactants: [{ formula: "H2O2", atoms: { H: 2, O: 2 } }],
      products: [{ formula: "H2O", atoms: { H: 2, O: 1 } }, { formula: "O2", atoms: { O: 2 } }],
      solution: [2, 2, 1],
      hint: "Right side has an odd number of O atoms (1 + 2 = 3). Put 2 in front of H₂O to make O even, then match H₂O₂!",
    },
    {
      id: "eq5",
      title: "Potassium Chlorate Decomposition",
      type: "Decomposition",
      difficulty: "Medium",
      reactants: [{ formula: "KClO3", atoms: { K: 1, Cl: 1, O: 3 } }],
      products: [{ formula: "KCl", atoms: { K: 1, Cl: 1 } }, { formula: "O2", atoms: { O: 2 } }],
      solution: [2, 2, 3],
      hint: "O has 3 on the left and 2 on the right! Least common multiple of 3 and 2 is 6: use 2 KClO₃ and 3 O₂.",
    },
    {
      id: "eq6",
      title: "Methane Combustion (Stove Gas)",
      type: "Combustion",
      difficulty: "Easy",
      reactants: [{ formula: "CH4", atoms: { C: 1, H: 4 } }, { formula: "O2", atoms: { O: 2 } }],
      products: [{ formula: "CO2", atoms: { C: 1, O: 2 } }, { formula: "H2O", atoms: { H: 2, O: 1 } }],
      solution: [1, 2, 1, 2],
      hint: "Always balance C, then H, and save O₂ for last! C is already 1; put 2 H₂O to get 4 H; then count total O on the right.",
    },
    {
      id: "eq7",
      title: "Propane Grill Combustion",
      type: "Combustion",
      difficulty: "Challenge",
      reactants: [{ formula: "C3H8", atoms: { C: 3, H: 8 } }, { formula: "O2", atoms: { O: 2 } }],
      products: [{ formula: "CO2", atoms: { C: 1, O: 2 } }, { formula: "H2O", atoms: { H: 2, O: 1 } }],
      solution: [1, 5, 3, 4],
      hint: "3 Carbons → 3 CO₂. 8 Hydrogens → 4 H₂O. Total O on right = (3×2) + 4 = 10 → needs 5 O₂!",
    },
    {
      id: "eq8",
      title: "Ethane Combustion (Even-Odd Trick!)",
      type: "Combustion",
      difficulty: "Challenge",
      reactants: [{ formula: "C2H6", atoms: { C: 2, H: 6 } }, { formula: "O2", atoms: { O: 2 } }],
      products: [{ formula: "CO2", atoms: { C: 1, O: 2 } }, { formula: "H2O", atoms: { H: 2, O: 1 } }],
      solution: [2, 7, 4, 6],
      hint: "With 1 C₂H₆ you need 3.5 O₂ (7 oxygen atoms). Double EVERY coefficient so C₂H₆ starts at 2!",
    },
    {
      id: "eq9",
      title: "Zinc + Hydrochloric Acid",
      type: "Single Replacement",
      difficulty: "Easy",
      reactants: [{ formula: "Zn", atoms: { Zn: 1 } }, { formula: "HCl", atoms: { H: 1, Cl: 1 } }],
      products: [{ formula: "ZnCl2", atoms: { Zn: 1, Cl: 2 } }, { formula: "H2", atoms: { H: 2 } }],
      solution: [1, 2, 1, 1],
      hint: "Right side has 2 Cl and 2 H. Putting a single 2 in front of HCl balances BOTH at once!",
    },
    {
      id: "eq10",
      title: "Iron Rusting (Iron(III) Oxide)",
      type: "Synthesis / Redox",
      difficulty: "Medium",
      reactants: [{ formula: "Fe", atoms: { Fe: 1 } }, { formula: "O2", atoms: { O: 2 } }],
      products: [{ formula: "Fe2O3", atoms: { Fe: 2, O: 3 } }],
      solution: [4, 3, 2],
      hint: "Balance O₂ (2) and O₃ (3) by aiming for 6 oxygens: 3 O₂ → 2 Fe₂O₃. Then count Fe on the right!",
    },
    {
      id: "eq11",
      title: "Silver Chloride Precipitation",
      type: "Double Replacement",
      difficulty: "Medium",
      reactants: [
        { formula: "AgNO3", atoms: { Ag: 1, N: 1, O: 3 } },
        { formula: "CaCl2", atoms: { Ca: 1, Cl: 2 } },
      ],
      products: [
        { formula: "AgCl", atoms: { Ag: 1, Cl: 1 } },
        { formula: "Ca(NO3)2", atoms: { Ca: 1, N: 2, O: 6 } },
      ],
      solution: [2, 1, 2, 1],
      hint: "Treat NO₃ as a single chunk! Ca(NO₃)₂ needs 2 nitrate chunks → put 2 in front of AgNO₃, then balance AgCl.",
    },
    {
      id: "eq12",
      title: "Phosphoric Acid + Sodium Hydroxide",
      type: "Acid-Base Neutralization",
      difficulty: "Challenge",
      reactants: [
        { formula: "H3PO4", atoms: { H: 3, P: 1, O: 4 } },
        { formula: "NaOH", atoms: { Na: 1, O: 1, H: 1 } },
      ],
      products: [
        { formula: "Na3PO4", atoms: { Na: 3, P: 1, O: 4 } },
        { formula: "H2O", atoms: { H: 2, O: 1 } },
      ],
      solution: [1, 3, 1, 3],
      hint: "Na₃PO₄ needs 3 Na → put 3 in front of NaOH. That gives 3 H⁺ + 3 OH⁻ → 3 H₂O!",
    },
  ];

  const eqState = {
    idx: 0,
    coeffs: {}, // eqId -> array of ints
    showHint: false,
    solved: safeReadJSON(STORAGE_KEYS.BALANCED, {}),
  };

  function getEqCoeffs(eq) {
    if (!eqState.coeffs[eq.id]) {
      eqState.coeffs[eq.id] = new Array(eq.reactants.length + eq.products.length).fill(1);
    }
    return eqState.coeffs[eq.id];
  }

  function evaluateEquation(eq, coeffs) {
    const leftCounts = {};
    const rightCounts = {};
    const allElements = new Set();

    eq.reactants.forEach((sp, i) => {
      const c = coeffs[i];
      Object.entries(sp.atoms).forEach(([el, cnt]) => {
        allElements.add(el);
        leftCounts[el] = (leftCounts[el] || 0) + cnt * c;
      });
    });

    eq.products.forEach((sp, j) => {
      const c = coeffs[eq.reactants.length + j];
      Object.entries(sp.atoms).forEach(([el, cnt]) => {
        allElements.add(el);
        rightCounts[el] = (rightCounts[el] || 0) + cnt * c;
      });
    });

    const elements = Array.from(allElements);
    const atomsEqual = elements.every((el) => (leftCounts[el] || 0) === (rightCounts[el] || 0));
    const divisor = gcdList(coeffs);
    const simplest = divisor === 1;

    return { elements, leftCounts, rightCounts, atomsEqual, simplest, divisor };
  }

  function renderEquationBalancerLab(container) {
    const eq = EQUATIONS_12[eqState.idx];
    const coeffs = getEqCoeffs(eq);
    const res = evaluateEquation(eq, coeffs);

    if (res.atomsEqual && res.simplest && !eqState.solved[eq.id]) {
      eqState.solved[eq.id] = true;
      safeWriteJSON(STORAGE_KEYS.BALANCED, eqState.solved);
    }

    const solvedCount = Object.keys(eqState.solved).length;
    const maxAtom = Math.max(
      1,
      ...res.elements.map((el) => Math.max(res.leftCounts[el] || 0, res.rightCounts[el] || 0))
    );

    const renderSpecies = (sp, coeffIdx) => `
      <div class="eq-term">
        <div class="eq-coeff-ctrl">
          <button type="button" class="eq-mini-btn" data-eq-step="${coeffIdx},1" aria-label="Increase coefficient for ${escHtml(sp.formula)}">+</button>
          <span class="eq-coeff-num">${coeffs[coeffIdx]}</span>
          <button type="button" class="eq-mini-btn" data-eq-step="${coeffIdx},-1" aria-label="Decrease coefficient for ${escHtml(sp.formula)}">−</button>
        </div>
        <span class="eq-formula">${formatFormulaHtml(sp.formula)}</span>
      </div>
    `;

    const reactantsHtml = eq.reactants
      .map((sp, i) => renderSpecies(sp, i))
      .join(`<span class="eq-op">+</span>`);
    const productsHtml = eq.products
      .map((sp, j) => renderSpecies(sp, eq.reactants.length + j))
      .join(`<span class="eq-op">+</span>`);

    let statusBanner = "";
    if (res.atomsEqual && res.simplest) {
      statusBanner = `
        <div class="callout callout-tip" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div><strong>🎉 Perfectly Balanced!</strong> Law of Conservation of Mass satisfied — every single atom is accounted for in simplest whole-number ratio!</div>
          ${eqState.idx < EQUATIONS_12.length - 1 ? `<button type="button" class="btn-primary" id="eq-next-btn">Next Reaction →</button>` : ""}
        </div>
      `;
    } else if (res.atomsEqual && !res.simplest) {
      statusBanner = `
        <div class="callout callout-trap">
          <strong>Almost there!</strong> Your atoms are equal on both sides, nicely done! Now divide all coefficients by <strong>${res.divisor}</strong> to put the equation in its simplest whole-number ratio.
        </div>
      `;
    } else {
      statusBanner = `
        <div class="callout callout-note">
          <strong>Not balanced yet:</strong> Adjust the front coefficients (never change subscripts!) until every bar below turns green and matches Reactants = Products.
        </div>
      `;
    }

    container.innerHTML = `
      <div class="lab-header-card">
        <span class="meta-chip accent">Lab 4 of 6 · Conservation of Mass (${solvedCount} / ${EQUATIONS_12.length} Solved)</span>
        <h1>Chemical Equation Balancer Lab</h1>
        <p>Atoms are never created or destroyed in chemical reactions — only rearranged! Step the coefficients (1–12) and watch the live Reactant vs. Product atom balance bars lock into place.</p>
      </div>

      <div class="lab-panel">
        <div class="lab-pill-row" style="margin-bottom:14px;">
          ${EQUATIONS_12.map(
            (item, i) => `
              <button type="button" class="chip-btn ${i === eqState.idx ? "active" : ""}" data-eq-select="${i}">
                ${eqState.solved[item.id] ? "✓ " : ""}${i + 1}. ${escHtml(item.title)}
              </button>
            `
          ).join("")}
        </div>

        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
          <div>
            <h2 style="margin:0;font-size:1.25rem;">#${eqState.idx + 1}: ${escHtml(eq.title)}</h2>
            <div style="display:flex;gap:6px;margin-top:4px;">
              <span class="meta-chip accent">${escHtml(eq.type)}</span>
              <span class="meta-chip">${escHtml(eq.difficulty)}</span>
            </div>
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn-secondary" id="eq-hint-btn">${eqState.showHint ? "Hide Hint" : "💡 Need a Hint?"}</button>
            <button type="button" class="btn-secondary" id="eq-reset-btn">Reset to 1s</button>
          </div>
        </div>

        <div class="eq-reaction-display">
          ${reactantsHtml}
          <span class="eq-op" style="color:var(--accent);font-size:1.6rem;">→</span>
          ${productsHtml}
        </div>

        ${eqState.showHint ? `<div class="callout callout-idea"><strong>Strategy Hint:</strong> ${escHtml(eq.hint)}</div>` : ""}

        ${statusBanner}

        <h3 style="margin:16px 0 6px;font-size:0.95rem;color:var(--text-secondary);">Live Atom Count Balance (Reactants ← vs → Products)</h3>
        <div class="balance-bars-grid">
          ${res.elements
            .map((el) => {
              const l = res.leftCounts[el] || 0;
              const r = res.rightCounts[el] || 0;
              const matched = l === r;
              const lPct = (l / maxAtom) * 100;
              const rPct = (r / maxAtom) * 100;
              return `
                <div class="balance-row ${matched ? "matched" : ""}">
                  <strong style="font-size:1rem;">${escHtml(el)}</strong>
                  <div class="bar-track-left" title="Reactants: ${l}">
                    <div class="bar-fill-reactant" style="width:${lPct.toFixed(1)}%;"></div>
                  </div>
                  <div style="text-align:center;font-family:var(--font-mono);font-size:0.86rem;font-weight:800;">
                    ${l} ${matched ? "=" : "≠"} ${r} ${matched ? "✓" : ""}
                  </div>
                  <div class="bar-track-right" title="Products: ${r}">
                    <div class="bar-fill-product" style="width:${rPct.toFixed(1)}%;"></div>
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      </div>
    `;

    container.querySelectorAll("[data-eq-select]").forEach((btn) => {
      btn.addEventListener("click", () => {
        eqState.idx = Number(btn.getAttribute("data-eq-select"));
        eqState.showHint = false;
        renderEquationBalancerLab(container);
      });
    });

    container.querySelectorAll("[data-eq-step]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [cIdxStr, dStr] = btn.getAttribute("data-eq-step").split(",");
        const cIdx = Number(cIdxStr);
        const d = Number(dStr);
        coeffs[cIdx] = Math.max(1, Math.min(12, coeffs[cIdx] + d));
        renderEquationBalancerLab(container);
      });
    });

    const hintBtn = container.querySelector("#eq-hint-btn");
    if (hintBtn) {
      hintBtn.addEventListener("click", () => {
        eqState.showHint = !eqState.showHint;
        renderEquationBalancerLab(container);
      });
    }

    const resetBtn = container.querySelector("#eq-reset-btn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        eqState.coeffs[eq.id] = new Array(eq.reactants.length + eq.products.length).fill(1);
        eqState.showHint = false;
        renderEquationBalancerLab(container);
      });
    }

    const nextBtn = container.querySelector("#eq-next-btn");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        eqState.idx = Math.min(EQUATIONS_12.length - 1, eqState.idx + 1);
        eqState.showHint = false;
        renderEquationBalancerLab(container);
      });
    }
  }

  // =========================================================================
  // LAB 5: pH SCALE & ACID-BASE EXPLORER
  // =========================================================================
  const PH_SUBSTANCES = [
    { name: "Battery Acid", ph: 0.5 },
    { name: "Stomach Acid", ph: 1.5 },
    { name: "Lemon Juice", ph: 2.2 },
    { name: "Cola / Soda", ph: 2.8 },
    { name: "Vinegar", ph: 3.0 },
    { name: "Tomato Juice", ph: 4.2 },
    { name: "Black Coffee", ph: 5.0 },
    { name: "Rainwater", ph: 5.6 },
    { name: "Milk", ph: 6.5 },
    { name: "Pure Water", ph: 7.0 },
    { name: "Human Blood", ph: 7.4 },
    { name: "Seawater", ph: 8.1 },
    { name: "Baking Soda", ph: 8.4 },
    { name: "Hand Soap", ph: 9.5 },
    { name: "Ammonia", ph: 11.5 },
    { name: "Bleach", ph: 12.6 },
    { name: "Drain Cleaner", ph: 13.8 },
  ];

  const phState = {
    ph: 7.0,
    dissocMode: "strong-acid", // strong-acid | weak-acid | strong-base | weak-base
  };

  function phToIndicatorColor(ph) {
    const stops = [
      [0, [220, 38, 38]],
      [2, [234, 88, 12]],
      [4, [245, 158, 11]],
      [6, [234, 179, 8]],
      [7, [34, 197, 94]],
      [8.5, [20, 184, 166]],
      [10.5, [37, 99, 235]],
      [12.5, [109, 40, 217]],
      [14, [76, 29, 149]],
    ];
    for (let i = 0; i < stops.length - 1; i++) {
      const [p1, c1] = stops[i];
      const [p2, c2] = stops[i + 1];
      if (ph >= p1 && ph <= p2) {
        const f = (ph - p1) / (p2 - p1);
        const r = Math.round(c1[0] + (c2[0] - c1[0]) * f);
        const g = Math.round(c1[1] + (c2[1] - c1[1]) * f);
        const b = Math.round(c1[2] + (c2[2] - c1[2]) * f);
        return `rgb(${r}, ${g}, ${b})`;
      }
    }
    return "rgb(34, 197, 94)";
  }

  function formatSciNotationHtml(val) {
    if (val === 0) return "0";
    const exp = Math.floor(Math.log10(val));
    const mantissa = val / Math.pow(10, exp);
    const roundedM = mantissa.toFixed(2);
    // Avoid 10.00 x 10^k edge case
    if (roundedM === "10.00") {
      return `1.00 × 10<sup>${exp + 1}</sup> M`;
    }
    return `${roundedM} × 10<sup>${exp}</sup> M`;
  }

  function renderDissociationSvg(mode) {
    const configs = {
      "strong-acid": {
        title: "Strong Acid (HCl in Water) — ~100% Dissociated!",
        explain: "All 8 HCl molecules split apart completely into H⁺ and Cl⁻ ions. Lots of free H⁺ means a very LOW pH!",
        intact: 0,
        split: 8,
        cation: "H⁺",
        anion: "Cl⁻",
        intactLabel: "HCl",
        catColor: "#ef4444",
        anColor: "#0d9488",
      },
      "weak-acid": {
        title: "Weak Acid (Vinegar, CH₃COOH) — Only Partially Dissociated!",
        explain: "Even at the SAME concentration, only 1 out of 8 molecules splits into H⁺ + A⁻; the other 7 stay bonded together as neutral HA! Fewer free H⁺ ions = higher (gentler) pH.",
        intact: 7,
        split: 1,
        cation: "H⁺",
        anion: "A⁻",
        intactLabel: "HA",
        catColor: "#ef4444",
        anColor: "#f59e0b",
      },
      "strong-base": {
        title: "Strong Base (NaOH in Water) — ~100% Dissociated!",
        explain: "Every NaOH formula unit splits completely into Na⁺ and OH⁻ ions. Floods the water with OH⁻ → very HIGH pH!",
        intact: 0,
        split: 8,
        cation: "Na⁺",
        anion: "OH⁻",
        intactLabel: "NaOH",
        catColor: "#6366f1",
        anColor: "#2563eb",
      },
      "weak-base": {
        title: "Weak Base (Ammonia, NH₃) — Only Partially Ionized!",
        explain: "Most NH₃ molecules stay neutral in water; only a small fraction grab H⁺ from water to make NH₄⁺ and OH⁻ ions.",
        intact: 7,
        split: 1,
        cation: "NH₄⁺",
        anion: "OH⁻",
        intactLabel: "NH₃",
        catColor: "#8b5cf6",
        anColor: "#2563eb",
      },
    };

    const cfg = configs[mode];
    const slots = [
      [58, 52], [132, 48], [210, 56], [286, 50],
      [70, 108], [150, 114], [228, 104], [298, 112],
      [62, 162], [136, 166], [216, 162], [292, 164],
      [96, 80], [188, 82], [262, 82], [176, 140],
    ];

    let particles = "";
    let sIdx = 0;

    // Intact pairs
    for (let i = 0; i < cfg.intact; i++) {
      const [x, y] = slots[sIdx++];
      particles += `
        <g>
          <rect x="${x - 24}" y="${y - 13}" width="48" height="26" rx="13" fill="#94a3b8" fill-opacity="0.28" stroke="#64748b" stroke-width="1.6"/>
          <text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="800" fill="currentColor">${escHtml(cfg.intactLabel)}</text>
        </g>
      `;
    }

    // Split ions
    for (let i = 0; i < cfg.split; i++) {
      const [x1, y1] = slots[sIdx++];
      const [x2, y2] = slots[sIdx++];
      particles += `
        <circle cx="${x1}" cy="${y1}" r="14" fill="${cfg.catColor}" fill-opacity="0.22" stroke="${cfg.catColor}" stroke-width="1.8"/>
        <text x="${x1}" y="${y1 + 4}" text-anchor="middle" font-size="10.5" font-weight="800" fill="${cfg.catColor}">${escHtml(cfg.cation)}</text>
        <circle cx="${x2}" cy="${y2}" r="14" fill="${cfg.anColor}" fill-opacity="0.22" stroke="${cfg.anColor}" stroke-width="1.8"/>
        <text x="${x2}" y="${y2 + 4}" text-anchor="middle" font-size="10.5" font-weight="800" fill="${cfg.anColor}">${escHtml(cfg.anion)}</text>
      `;
    }

    return {
      cfg,
      svg: `
        <svg width="356" height="202" viewBox="0 0 356 202" role="img" aria-label="${escHtml(cfg.title)}">
          <rect x="14" y="16" width="328" height="174" rx="14" fill="#38bdf8" fill-opacity="0.09" stroke="#0284c7" stroke-width="2"/>
          <path d="M 14 34 Q 95 26, 178 34 T 342 34" fill="none" stroke="#38bdf8" stroke-width="1.5" stroke-opacity="0.6"/>
          ${particles}
        </svg>
      `,
    };
  }

  function formatPhTimes(times) {
    if (times >= 1e5) return formatSciNotationHtml(times).replace(" M", "");
    if (times < 10) return times.toFixed(1);
    return Math.round(times).toLocaleString();
  }

  function buildPhTubeSvg(ph, liquidColor) {
    return `
      <svg width="210" height="280" viewBox="0 0 210 280" role="img" aria-label="Universal indicator color tube at pH ${ph.toFixed(1)}">
        <rect x="65" y="24" width="80" height="224" rx="40" fill="none" stroke="var(--border-strong)" stroke-width="4"/>
        <clipPath id="tube-clip">
          <rect x="69" y="28" width="72" height="216" rx="36"/>
        </clipPath>
        <g clip-path="url(#tube-clip)">
          <rect x="65" y="92" width="80" height="160" fill="${liquidColor}" fill-opacity="0.88"/>
          <ellipse cx="105" cy="92" rx="36" ry="7" fill="${liquidColor}"/>
          <circle cx="92" cy="185" r="5" fill="#ffffff" fill-opacity="0.35"/>
          <circle cx="116" cy="155" r="3.5" fill="#ffffff" fill-opacity="0.35"/>
          <circle cx="102" cy="128" r="2.5" fill="#ffffff" fill-opacity="0.4"/>
        </g>
        <rect x="57" y="18" width="96" height="11" rx="5.5" fill="var(--bg-surface)" stroke="var(--border-strong)" stroke-width="2.5"/>
        <line x1="80" y1="54" x2="80" y2="210" stroke="#ffffff" stroke-opacity="0.45" stroke-width="4" stroke-linecap="round"/>
        <text x="105" y="270" text-anchor="middle" font-size="13" font-weight="800" fill="currentColor">Universal Indicator · pH ${ph.toFixed(1)}</text>
      </svg>
    `;
  }

  function updatePhReadoutInPlace(container) {
    const ph = Number(phState.ph.toFixed(1));
    const poh = Number((14 - ph).toFixed(1));
    const hConc = Math.pow(10, -ph);
    const ohConc = Math.pow(10, -poh);
    const liquidColor = phToIndicatorColor(ph);

    let kindLabel = "Neutral";
    let kindCls = "good";
    let powerNote = "Equal [H⁺] and [OH⁻] — perfectly balanced pure water!";
    if (ph < 6.95) {
      kindLabel = ph < 3 ? "Strongly Acidic" : "Acidic";
      kindCls = "danger";
      powerNote = `${formatPhTimes(Math.pow(10, 7 - ph))}× more H⁺ than neutral water!`;
    } else if (ph > 7.05) {
      kindLabel = ph > 11 ? "Strongly Basic (Alkaline)" : "Basic (Alkaline)";
      kindCls = "info";
      powerNote = `${formatPhTimes(Math.pow(10, ph - 7))}× more OH⁻ than neutral water!`;
    }

    let closest = PH_SUBSTANCES[0];
    let minD = 99;
    PH_SUBSTANCES.forEach((s) => {
      const d = Math.abs(s.ph - ph);
      if (d < minD) {
        minD = d;
        closest = s;
      }
    });

    const titleEl = container.querySelector("#ph-val-heading");
    const kindEl = container.querySelector("#ph-kind-pill");
    const markerEl = container.querySelector("#ph-rainbow-marker");
    const sliderEl = container.querySelector("#ph-slider");
    const hEl = container.querySelector("#ph-h-conc");
    const ohEl = container.querySelector("#ph-oh-conc");
    const pohEl = container.querySelector("#ph-poh-val");
    const sumEl = container.querySelector("#ph-sum-val");
    const calloutEl = container.querySelector("#ph-log-callout");
    const tubeEl = container.querySelector("#ph-tube-stage");

    if (titleEl) titleEl.textContent = `pH = ${ph.toFixed(1)}`;
    if (kindEl) {
      kindEl.textContent = kindLabel;
      kindEl.className = `status-pill ${kindCls}`;
    }
    if (markerEl) markerEl.style.left = `${((ph / 14) * 100).toFixed(1)}%`;
    if (sliderEl && Number(sliderEl.value) !== ph) sliderEl.value = ph.toFixed(1);
    if (hEl) hEl.innerHTML = formatSciNotationHtml(hConc);
    if (ohEl) ohEl.innerHTML = formatSciNotationHtml(ohConc);
    if (pohEl) pohEl.textContent = poh.toFixed(1);
    if (sumEl) sumEl.textContent = `${(ph + poh).toFixed(1)} (at 25°C)`;
    if (calloutEl) {
      calloutEl.innerHTML = `
        <strong>Logarithmic Scale Check:</strong> ${powerNote}<br/>
        <strong>Closest Everyday Match:</strong> ${escHtml(closest.name)} (pH ~${closest.ph.toFixed(1)})
      `;
    }
    if (tubeEl) tubeEl.innerHTML = buildPhTubeSvg(ph, liquidColor);

    container.querySelectorAll("[data-ph-val]").forEach((btn) => {
      const val = parseFloat(btn.getAttribute("data-ph-val"));
      btn.classList.toggle("active", Math.abs(val - ph) < 0.06);
    });
  }

  function updateDissociationInPlace(container) {
    const dissoc = renderDissociationSvg(phState.dissocMode);
    const stageEl = container.querySelector("#ph-dissoc-stage");
    const infoEl = container.querySelector("#ph-dissoc-info");
    if (stageEl) stageEl.innerHTML = dissoc.svg;
    if (infoEl) {
      infoEl.innerHTML = `
        <h3 style="margin:0 0 8px;font-size:1.05rem;">${escHtml(dissoc.cfg.title)}</h3>
        <p style="margin:0 0 12px;font-size:0.92rem;color:var(--text-secondary);">${escHtml(dissoc.cfg.explain)}</p>
        <div class="element-stats-grid">
          <div class="stat-mini">
            <span class="stat-mini-label">Dissociated Pairs</span>
            <span class="stat-mini-val">${dissoc.cfg.split} / 8 (${Math.round((dissoc.cfg.split / 8) * 100)}%)</span>
          </div>
          <div class="stat-mini">
            <span class="stat-mini-label">Intact Molecules</span>
            <span class="stat-mini-val">${dissoc.cfg.intact} / 8</span>
          </div>
        </div>
      `;
    }
    container.querySelectorAll("[data-ph-dissoc]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-ph-dissoc") === phState.dissocMode);
    });
  }

  function renderPhLab(container) {
    const ph = Number(phState.ph.toFixed(1));

    container.innerHTML = `
      <div class="lab-header-card">
        <span class="meta-chip accent">Lab 5 of 6 · Powers of 10 & Proton Concentration</span>
        <h1>pH Scale & Acid-Base Explorer</h1>
        <p>Every single 1-unit step on the pH scale changes hydrogen ion concentration [H⁺] by a factor of <strong>10×</strong>! Slide from pH 0 to 14 or tap everyday substances to watch universal indicator color and ion math respond live.</p>
      </div>

      <div class="lab-panel">
        <div class="lab-two-col">
          <div>
            <div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px;">
              <h2 id="ph-val-heading" style="margin:0;font-size:1.5rem;">pH = ${ph.toFixed(1)}</h2>
              <span id="ph-kind-pill" class="status-pill good">Neutral</span>
            </div>

            <div class="ph-rainbow-track">
              <div id="ph-rainbow-marker" class="en-gauge-marker" style="left:${((ph / 14) * 100).toFixed(1)}%;"></div>
            </div>

            <input id="ph-slider" class="ph-slider" type="range" min="0" max="14" step="0.1" value="${ph.toFixed(1)}" aria-label="Adjust pH from 0 to 14" />

            <div class="en-gauge-labels" style="margin-bottom:14px;">
              <span>0 (Strong Acid)</span>
              <span>7 (Neutral)</span>
              <span>14 (Strong Base)</span>
            </div>

            <div class="ph-math-grid">
              <div class="stat-mini">
                <span class="stat-mini-label">[H⁺] Concentration</span>
                <span id="ph-h-conc" class="stat-mini-val" style="color:var(--rose);"></span>
              </div>
              <div class="stat-mini">
                <span class="stat-mini-label">[OH⁻] Concentration</span>
                <span id="ph-oh-conc" class="stat-mini-val" style="color:var(--blue);"></span>
              </div>
              <div class="stat-mini">
                <span class="stat-mini-label">pOH (14 − pH)</span>
                <span id="ph-poh-val" class="stat-mini-val"></span>
              </div>
              <div class="stat-mini">
                <span class="stat-mini-label">Check: pH + pOH</span>
                <span id="ph-sum-val" class="stat-mini-val"></span>
              </div>
            </div>

            <div id="ph-log-callout" class="callout callout-idea" style="font-size:0.88rem;margin:10px 0;"></div>

            <div style="font-size:0.78rem;font-weight:700;color:var(--text-muted);margin-top:12px;">Jump to Everyday Substances:</div>
            <div class="ph-marker-grid">
              ${PH_SUBSTANCES.map(
                (s) =>
                  `<button type="button" class="chip-btn" data-ph-val="${s.ph}">${escHtml(s.name)} (${s.ph})</button>`
              ).join("")}
            </div>
          </div>

          <div id="ph-tube-stage" class="svg-stage"></div>
        </div>
      </div>

      <div class="lab-panel">
        <h2 style="margin:0 0 8px;font-size:1.2rem;">Strong vs. Weak Acids & Bases (What's Happening Inside?)</h2>
        <p style="margin:0 0 12px;font-size:0.9rem;color:var(--text-secondary);"><strong>Big Misconception Buster:</strong> "Strong" doesn't mean "concentrated"! A <em>strong</em> acid breaks apart ~100% into ions; a <em>weak</em> acid keeps most molecules stuck together.</p>

        <div class="lab-pill-row" style="margin-bottom:14px;">
          <button type="button" class="chip-btn" data-ph-dissoc="strong-acid">Strong Acid (HCl)</button>
          <button type="button" class="chip-btn" data-ph-dissoc="weak-acid">Weak Acid (Vinegar)</button>
          <button type="button" class="chip-btn" data-ph-dissoc="strong-base">Strong Base (NaOH)</button>
          <button type="button" class="chip-btn" data-ph-dissoc="weak-base">Weak Base (NH₃)</button>
        </div>

        <div class="lab-two-col">
          <div id="ph-dissoc-stage" class="svg-stage"></div>
          <div id="ph-dissoc-info"></div>
        </div>
      </div>
    `;

    updatePhReadoutInPlace(container);
    updateDissociationInPlace(container);

    const slider = container.querySelector("#ph-slider");
    slider.addEventListener("input", (e) => {
      phState.ph = parseFloat(e.target.value);
      updatePhReadoutInPlace(container);
    });

    container.querySelectorAll("[data-ph-val]").forEach((btn) => {
      btn.addEventListener("click", () => {
        phState.ph = parseFloat(btn.getAttribute("data-ph-val"));
        updatePhReadoutInPlace(container);
      });
    });

    container.querySelectorAll("[data-ph-dissoc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        phState.dissocMode = btn.getAttribute("data-ph-dissoc");
        updateDissociationInPlace(container);
      });
    });
  }

  // =========================================================================
  // LAB 6: CHEMISTRY MASTERY QUIZ & FLASHCARD ARENA (36 CURATED QUESTIONS)
  // =========================================================================
  const QUIZ_BANK = [
    // Part 1: Foundations (6)
    {
      id: "q01", part: 1, topic: "Density & Matter",
      q: "A solid metal block has a mass of 54.0 g and a volume of 20.0 cm³. What is its density, and will it sink or float in pure water (density 1.00 g/cm³)?",
      options: ["0.37 g/cm³ — it floats", "2.70 g/cm³ — it sinks", "2.70 g/cm³ — it floats", "1080 g/cm³ — it sinks"],
      answer: 1,
      explain: "Density = mass ÷ volume = 54.0 g ÷ 20.0 cm³ = 2.70 g/cm³ (which is aluminum!). Because 2.70 g/cm³ > 1.00 g/cm³, it sinks in water.",
    },
    {
      id: "q02", part: 1, topic: "Physical vs Chemical Change",
      q: "Which of the following is a PHYSICAL change rather than a chemical change?",
      options: ["Iron nails rusting in humid air", "Boiling liquid water into steam", "Baking a cake in an oven", "Vinegar fizzing with baking soda"],
      answer: 1,
      explain: "Boiling water only separates H₂O molecules from each other (breaking intermolecular forces) without changing the H₂O molecules themselves!",
    },
    {
      id: "q03", part: 1, topic: "Inside the Atom",
      q: "What single subatomic particle ALWAYS determines which element an atom is?",
      options: ["Number of neutrons", "Number of valence electrons", "Number of protons (atomic number Z)", "Total mass number A"],
      answer: 2,
      explain: "Every carbon atom has 6 protons, every oxygen has 8, and every gold atom has 79. Changing neutrons creates an isotope; changing electrons creates an ion.",
    },
    {
      id: "q04", part: 1, topic: "Isotopes & Ions",
      q: "An ion has 12 protons, 12 neutrons, and 10 electrons. What is its exact identity and net charge?",
      options: ["Neon-24 with charge 2−", "Magnesium-24 with charge 2+", "Carbon-24 with charge 2+", "Magnesium-22 with charge 2−"],
      answer: 1,
      explain: "12 protons = Magnesium (Mg). Mass number A = 12 + 12 = 24. Net charge = 12 − 10 = +2 (Mg²⁺ cation).",
    },
    {
      id: "q05", part: 1, topic: "Electron Configurations",
      q: "What is the ground-state electron configuration of a neutral Oxygen atom (Z = 8)?",
      options: ["1s² 2s² 2p⁴", "1s² 2s² 2p⁶", "1s² 2s⁴ 2p²", "1s² 2s² 2p³ 3s¹"],
      answer: 0,
      explain: "The 1s orbital holds 2 electrons, 2s holds 2, and the remaining 4 go into the 2p subshell (2 + 2 + 4 = 8 electrons, with 6 valence electrons).",
    },
    {
      id: "q06", part: 1, topic: "Periodic Trends",
      q: "Why do atoms actually get SMALLER as you move left-to-right across a period on the periodic table?",
      options: ["They lose electron shells", "Stronger nuclear charge pulls electrons in the same shell tighter", "Neutrons repel electrons inward", "Electrons shrink in mass"],
      answer: 1,
      explain: "Across a period, you add protons to the nucleus (higher effective nuclear charge Z_eff) while adding electrons to the same outer shell, pulling the electron cloud tighter!",
    },

    // Part 2: Bonding, Shapes & Forces (6)
    {
      id: "q07", part: 2, topic: "Ionic vs Covalent Bonding",
      q: "Why does solid table salt (NaCl) NOT conduct electricity, while salt dissolved in water conducts easily?",
      options: ["Water turns sodium into copper", "Solid NaCl has locked ions in a crystal lattice; dissolving frees ions to move", "Salt molecules only carry charges when wet", "Dissolving breaks covalent Na–Cl bonds into atoms"],
      answer: 1,
      explain: "Electricity requires moving charges. In solid NaCl, Na⁺ and Cl⁻ ions are locked tightly in place; in water (or molten salt), they can swim freely and carry current.",
    },
    {
      id: "q08", part: 2, topic: "Chemical Naming",
      q: "What is the correct IUPAC name for FeCl₃?",
      options: ["Iron trichloride", "Iron(III) chloride", "Iron(I) chloride", "Monoiron chloride"],
      answer: 1,
      explain: "Iron is a transition metal with multiple possible charges. Three Cl⁻ ions total −3, so Iron must be Fe³⁺ → Iron(III) chloride.",
    },
    {
      id: "q09", part: 2, topic: "Resonance Truth",
      q: "Ozone (O₃) has two equivalent Lewis resonance structures. What does a real ozone molecule actually look like?",
      options: ["It flips rapidly back and forth between the two drawings", "One O–O bond is permanently shorter than the other", "It is ONE single blended hybrid with two identical 1.5-order bonds", "Its electrons stop moving"],
      answer: 2,
      explain: "Resonance NEVER flips back and forth! Just like a mule isn't a horse half the time and a donkey half the time, O₃ is a single blended hybrid with delocalized electrons.",
    },
    {
      id: "q10", part: 2, topic: "VSEPR & Molecular Polarity",
      q: "Both CO₂ and H₂O contain polar covalent bonds. Why is H₂O polar while CO₂ is nonpolar overall?",
      options: ["Oxygen is less electronegative in CO₂", "CO₂ is linear so its two opposing bond dipoles cancel; H₂O is bent (2 lone pairs) so dipoles add up", "H₂O is ionic while CO₂ is covalent", "Carbon has no valence electrons"],
      answer: 1,
      explain: "3D symmetry decides molecular polarity! Linear O=C=O pulls equally in opposite directions (net dipole = 0), while bent H₂O has both H's on one side.",
    },
    {
      id: "q11", part: 2, topic: "Intermolecular Forces",
      q: "Why does solid ice FLOAT on liquid water (unlike almost every other substance)?",
      options: ["Ice traps air bubbles automatically", "Hydrogen bonds lock frozen H₂O into an open hexagonal lattice that is LESS dense than liquid water", "Covalent O–H bonds lengthen by 50% when cold", "Liquid water has heavier oxygen isotopes"],
      answer: 1,
      explain: "Directional hydrogen bonds hold ice molecules in an airy crystal lattice with empty space inside, making ice (~0.92 g/cm³) less dense than liquid water (~1.00 g/cm³)!",
    },
    {
      id: "q12", part: 2, topic: "Ideal Gas Law",
      q: "According to the Ideal Gas Law (PV = nRT), if you hold temperature and gas moles constant and cut a sealed syringe's volume in HALF, what happens to the gas pressure?",
      options: ["It cuts in half", "It stays the same", "It doubles", "It drops to zero"],
      answer: 2,
      explain: "Boyle's Law! Half the volume means the same gas particles collide with the container walls twice as frequently, doubling the pressure.",
    },

    // Part 3: Counting Atoms, Reactions & Solutions (5)
    {
      id: "q13", part: 3, topic: "The Mole",
      q: "How many water molecules are in 1.00 mole of H₂O (about 18.02 grams — roughly one tablespoon)?",
      options: ["18.02 molecules", "1.00 × 10⁶ molecules", "6.022 × 10²³ molecules", "12.04 × 10²³ molecules"],
      answer: 2,
      explain: "One mole of ANY substance always contains Avogadro's number (6.022 × 10²³) of particles — whether atoms, molecules, or ions!",
    },
    {
      id: "q14", part: 3, topic: "Balancing Equations",
      q: "When balancing a chemical equation like H₂ + O₂ → H₂O, why can you NEVER change H₂O to H₂O₂?",
      options: ["Because 2 is an even number", "Changing subscripts changes the actual chemical substance (water → toxic hydrogen peroxide!)", "Subscripts can only be changed on the reactant side", "Because oxygen cannot have a subscript of 2"],
      answer: 1,
      explain: "Coefficients tell you HOW MANY molecules you have; subscripts define WHAT the molecule IS. Only adjust front coefficients!",
    },
    {
      id: "q15", part: 3, topic: "Limiting Reactant",
      q: "In 2 H₂ + O₂ → 2 H₂O, suppose you mix 6 moles of H₂ with 2 moles of O₂. Which reactant is limiting, and how many moles of H₂O can form?",
      options: ["H₂ is limiting; 6 mol H₂O form", "O₂ is limiting; 4 mol H₂O form", "O₂ is limiting; 2 mol H₂O form", "Neither is limiting; 8 mol H₂O form"],
      answer: 1,
      explain: "2 mol O₂ reacts with 4 mol H₂ to make 4 mol H₂O, leaving 2 mol H₂ left over in excess. Thus O₂ runs out first (limiting reactant)!",
    },
    {
      id: "q16", part: 3, topic: "Molarity & Dilutions",
      q: "You have 100 mL of a 2.0 M salt solution and add pure water until the total volume is 400 mL. What is the new molarity?",
      options: ["0.50 M", "1.0 M", "4.0 M", "8.0 M"],
      answer: 0,
      explain: "Use M₁V₁ = M₂V₂: (2.0 M)(100 mL) = M₂(400 mL) → M₂ = 200 / 400 = 0.50 M. Quadrupling the volume quarters the concentration!",
    },
    {
      id: "q17", part: 3, topic: "Colligative Properties",
      q: "Why do road crews spread salt on icy winter roads?",
      options: ["Salt generates flames on contact with snow", "Dissolved ions disrupt water's crystal formation, lowering its freezing point (freezing-point depression)", "Salt raises water's freezing point above 0 °C", "Salt turns water into a nonpolar liquid"],
      answer: 1,
      explain: "Dissolved Na⁺ and Cl⁻ ions get in the way of water molecules trying to lock into an ice crystal, so the water has to get much colder than 0 °C to freeze!",
    },

    // Part 4: Physical Chemistry (6)
    {
      id: "q18", part: 4, topic: "Bond Energy Myth-Buster",
      q: "Which statement about chemical bond energy is 100% ALWAYS true?",
      options: ["Breaking bonds releases energy, making bonds absorbs energy", "Breaking bonds ALWAYS absorbs energy; forming new bonds ALWAYS releases energy", "Only ionic bonds absorb energy when broken", "Exothermic reactions don't break any bonds"],
      answer: 1,
      explain: "Separating attracted atoms ALWAYS takes work (absorbs energy). A reaction is exothermic when forming the stronger product bonds releases MORE energy than breaking the reactant bonds cost!",
    },
    {
      id: "q19", part: 4, topic: "Gibbs Free Energy",
      q: "A reaction has ΔH < 0 (exothermic) and ΔS > 0 (greater entropy/freedom). Based on ΔG = ΔH − TΔS, when is it spontaneous?",
      options: ["Never spontaneous", "Spontaneous ONLY at high temperatures", "Spontaneous ONLY at low temperatures", "Spontaneous at ALL temperatures!"],
      answer: 3,
      explain: "When ΔH is negative and ΔS is positive, both terms in ΔG = ΔH − TΔS are negative (since Kelvin T > 0), so ΔG < 0 at EVERY temperature!",
    },
    {
      id: "q20", part: 4, topic: "Kinetics & Catalysts",
      q: "How does a catalyst (or enzyme) speed up a chemical reaction?",
      options: ["By increasing the temperature of the beaker", "By providing an alternate pathway with a LOWER activation energy (Eₐ) without being consumed", "By making ΔH more negative", "By shifting chemical equilibrium toward products"],
      answer: 1,
      explain: "A catalyst opens a lower tunnel through the activation energy mountain. It speeds up BOTH forward and reverse rates equally, so it reaches equilibrium faster without changing K!",
    },
    {
      id: "q21", part: 4, topic: "Dynamic Equilibrium",
      q: "When a reversible reaction reaches dynamic chemical equilibrium, what is GUARANTEED to be equal?",
      options: ["The concentrations of reactants and products", "The forward reaction rate and the reverse reaction rate", "The number of moles on both sides", "Both reaction rates drop to zero"],
      answer: 1,
      explain: "Equilibrium means forward rate = reverse rate, so macroscopic amounts stay constant (NOT necessarily equal concentrations!). Both directions are still running briskly.",
    },
    {
      id: "q22", part: 4, topic: "pH Scale Math",
      q: "Lemon juice has a pH of 2, and black coffee has a pH of 5. How many times higher is the [H⁺] concentration in lemon juice compared to black coffee?",
      options: ["3 times higher", "30 times higher", "100 times higher", "1,000 times higher"],
      answer: 3,
      explain: "pH is a base-10 log scale! A difference of 5 − 2 = 3 pH units means 10³ = 1,000 times higher hydrogen ion concentration!",
    },
    {
      id: "q23", part: 4, topic: "Electrochemistry (Redox)",
      q: "Remember 'OIL RIG' and 'An Ox, Red Cat'! Inside a galvanic battery, what happens at the ANODE?",
      options: ["Oxidation (loss of electrons)", "Reduction (gain of electrons)", "Protons flow through the wire", "Electrons are destroyed"],
      answer: 0,
      explain: "An Ox (Anode = Oxidation) and OIL (Oxidation Is Loss of electrons)! Electrons leave the anode and travel through the external circuit to the cathode (where reduction occurs).",
    },

    // Part 5: Organic Chemistry (5)
    {
      id: "q24", part: 5, topic: "Hydrocarbons",
      q: "An acyclic (non-ring) alkane has 6 carbon atoms (hexane). Using the general alkane formula CₙH₂ₙ₊₂, how many hydrogen atoms does it have?",
      options: ["12 hydrogens (C₆H₁₂)", "14 hydrogens (C₆H₁₄)", "10 hydrogens (C₆H₁₀)", "6 hydrogens (C₆H₆)"],
      answer: 1,
      explain: "For n = 6, 2(6) + 2 = 14 hydrogens → C₆H₁₄ (hexane). Every carbon forms 4 single bonds.",
    },
    {
      id: "q25", part: 5, topic: "Chirality & Enantiomers",
      q: "(R)-carvone smells like spearmint, while its mirror-image twin (S)-carvone smells like caraway seeds. Why do mirror-image molecules behave differently in our bodies?",
      options: ["They have different molecular formulas", "Biological smell receptors and enzymes are chiral too — like a right glove fitting a right hand differently than a left hand", "One is ionic and the other is metallic", "They have different boiling points"],
      answer: 1,
      explain: "Enantiomers have identical formulas, masses, and boiling points, but our nose receptors are chiral proteins that feel left-handed and right-handed shapes differently!",
    },
    {
      id: "q26", part: 5, topic: "Functional Groups",
      q: "Which functional group gives bananas, pineapples, and apples many of their fruity fragrances?",
      options: ["Ester (–COOR)", "Thiol (–SH)", "Alkane (C–C)", "Carboxylic acid (–COOH)"],
      answer: 0,
      explain: "Esters (formed from a carboxylic acid + an alcohol) create pleasant fruity aromas! (Meanwhile, thiols –SH give garlic and skunk spray their pungent odor.)",
    },
    {
      id: "q27", part: 5, topic: "Organic Mechanisms",
      q: "In organic reaction mechanisms, what do curved arrows ALWAYS show?",
      options: ["The movement of positively charged nuclei", "The movement of electron pairs from an electron-rich nucleophile toward an electron-poor electrophile", "The direction of gravity", "Only the movement of hydrogen atoms"],
      answer: 1,
      explain: "Curved arrows ALWAYS track electrons! They start at a lone pair or bond (nucleophile) and point to an electron-poor atom (electrophile).",
    },
    {
      id: "q28", part: 5, topic: "Polymers",
      q: "What is the key difference between addition polymerization (like polyethylene) and condensation polymerization (like nylon or PET)?",
      options: ["Addition opens double bonds with NO small molecule lost; condensation links monomers while releasing a small molecule like H₂O", "Condensation only works on metals", "Addition polymers always dissolve in water", "Condensation uses zero carbon atoms"],
      answer: 0,
      explain: "Addition polymers zip double-bonded monomers together atom-for-atom; condensation polymers join two functional groups and pop out a small byproduct like H₂O.",
    },

    // Part 6: Frontiers of Chemistry (4)
    {
      id: "q29", part: 6, topic: "Biochemistry",
      q: "Both starch (potatoes) and cellulose (wood) are long chains of glucose. Why can humans digest starch for energy but NOT wood?",
      options: ["Wood glucose has sulfur atoms", "Starch has α-linkages our enzymes recognize, while cellulose has flipped β-linkages that don't fit our digestive enzyme active sites", "Cellulose has too few carbon atoms", "Starch is a lipid"],
      answer: 1,
      explain: "One tiny 3D flip at the glycosidic bond changes everything! Enzymes fit substrates like a lock and key, so human amylase breaks α-bonds in starch but can't break β-bonds in cellulose.",
    },
    {
      id: "q30", part: 6, topic: "Transition Metal Colors",
      q: "Why are transition metal compounds like copper(II) sulfate (bright blue) and rubies (deep red) so vividly colored?",
      options: ["They glow via radioactivity", "Ligands split their d-orbitals in energy so electrons absorb one color of visible light, letting us see the complementary color", "Their nuclei reflect light", "They only exist as gases"],
      answer: 1,
      explain: "Crystal Field Theory! When ligands surround a transition metal ion, d-orbitals split by a small visible-light energy gap. Absorbing orange light makes CuSO₄ solution look bright blue!",
    },
    {
      id: "q31", part: 6, topic: "Nuclear Chemistry & Half-Life",
      q: "A radioactive medical sample has a half-life of 6 hours. If you start with 80 grams, how much of that isotope remains after 18 hours?",
      options: ["40 grams", "20 grams", "10 grams", "0 grams"],
      answer: 2,
      explain: "18 hours ÷ 6 hours = 3 half-lives. Cut in half 3 times: 80 g → 40 g → 20 g → 10 g! (Formula: 80 × (1/2)³ = 10 g.)",
    },
    {
      id: "q32", part: 6, topic: "Analytical & Environmental Chemistry",
      q: "How does Infrared (IR) spectroscopy identify a molecule — and why does that same physics explain greenhouse gases like CO₂ and CH₄?",
      options: ["IR light splits atomic nuclei", "Chemical bonds vibrate at specific IR frequencies; molecules whose vibrations change dipole moment absorb IR heat!", "IR light only reflects off metals", "Greenhouse gases freeze in the stratosphere"],
      answer: 1,
      explain: "Bonds act like tiny springs! Stretching and bending modes in CO₂, H₂O, and CH₄ absorb outgoing infrared Earth heat (while symmetric N₂ and O₂ let IR pass right through).",
    },

    // Part 7: Mastery & Everyday Mysteries (4)
    {
      id: "q33", part: 7, topic: "Everyday Mystery: Soap",
      q: "How does soap wash greasy oil off your hands using plain water, even though oil and water don't mix?",
      options: ["Soap chemically turns oil into pure water", "Soap molecules have a nonpolar oily tail and a polar ionic head, forming micelles that trap grease inside and rinse away in water", "Soap melts oil by raising water's boiling point", "Soap neutralizes oil via nuclear fission"],
      answer: 1,
      explain: "Soap is a molecular bridge! Nonpolar tails dive into the grease droplet while polar heads face outward to hug water molecules, carrying the trapped grease right down the drain.",
    },
    {
      id: "q34", part: 7, topic: "Everyday Mystery: Toast",
      q: "What chemical reaction makes toasted bread, seared steak, and roasted coffee turn golden brown and develop hundreds of delicious aroma molecules?",
      options: ["Photosynthesis", "The Maillard reaction (between amino acids and reducing sugars under heat)", "Alpha radioactive decay", "Electrolysis of water"],
      answer: 1,
      explain: "Above ~140 °C, amino acids (proteins) react with sugars in the Maillard cascade, creating brown melanoidin pigments and rich savory/roasty aromas!",
    },
    {
      id: "q35", part: 7, topic: "Everyday Mystery: Metal vs Wood",
      q: "A metal spoon and a wooden spoon sit in the same 22 °C room all day. Why does the metal spoon feel much colder when you pick it up?",
      options: ["Metal is actually at a lower temperature than the room", "Metal's sea of mobile electrons conducts heat AWAY from your warm 37 °C hand far faster than insulating wood", "Wood generates its own exothermic heat", "Metal absorbs oxygen from your skin"],
      answer: 1,
      explain: "Both spoons are at 22 °C! Your skin senses the RATE of heat leaving your fingers. Metallic bonding gives metal a superhighway of mobile electrons that whisks heat away rapidly.",
    },
    {
      id: "q36", part: 7, topic: "Grand Unified Chemistry",
      q: "If you boil all 24 chapters of Chemistry down to ONE master driving rule, what is happening underneath almost every chemical process?",
      options: ["Atoms try to become heavier elements", "Tiny electrical charges rearrange to reach lower potential energy and greater freedom (entropy)", "Molecules memorize IUPAC names", "Electrons always stop moving at room temperature"],
      answer: 1,
      explain: "That's the One Big Secret of Chemistry! Lower electrostatic potential energy (ΔH) and greater particle/energy freedom (ΔS) unite bonding, phases, reactions, life, and materials.",
    },
  ];

  const quizState = {
    mode: "quiz", // quiz | flashcards
    partFilter: "all", // all | 1..7
    currentIdx: 0,
    selectedOpt: null,
    flipped: false,
    progress: safeReadJSON(STORAGE_KEYS.QUIZ, {
      streak: 0,
      bestStreak: 0,
      answered: 0,
      correct: 0,
      masteredIds: {},
    }),
  };

  function getFilteredQuestions() {
    if (quizState.partFilter === "all") return QUIZ_BANK;
    const pNum = Number(quizState.partFilter);
    return QUIZ_BANK.filter((q) => q.part === pNum);
  }

  function renderQuizLab(container) {
    const list = getFilteredQuestions();
    if (quizState.currentIdx >= list.length) quizState.currentIdx = 0;
    const item = list[quizState.currentIdx];
    const prog = quizState.progress;
    const masteredCount = Object.keys(prog.masteredIds || {}).length;
    const accuracy = prog.answered > 0 ? Math.round((prog.correct / prog.answered) * 100) : 0;

    let bodyHtml = "";
    if (quizState.mode === "quiz") {
      const answered = quizState.selectedOpt !== null;
      const isRight = answered && quizState.selectedOpt === item.answer;
      const letters = ["A", "B", "C", "D"];

      bodyHtml = `
        <div class="quiz-question-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
            <span class="meta-chip accent">Part ${item.part} · ${escHtml(item.topic)}</span>
            <span class="meta-chip">Question ${quizState.currentIdx + 1} of ${list.length} ${prog.masteredIds[item.id] ? "· ✓ Mastered" : ""}</span>
          </div>

          <h2 style="margin:0 0 14px;font-size:1.18rem;line-height:1.45;">${escHtml(item.q)}</h2>

          <div class="quiz-options">
            ${item.options
              .map((opt, idx) => {
                let cls = "";
                if (answered) {
                  if (idx === item.answer) cls = "correct";
                  else if (idx === quizState.selectedOpt) cls = "wrong";
                }
                return `
                  <button type="button" class="quiz-option-btn ${cls}" data-quiz-opt="${idx}" ${answered ? "disabled" : ""}>
                    <span class="quiz-opt-letter">${letters[idx]}</span>
                    <span>${escHtml(opt)}</span>
                  </button>
                `;
              })
              .join("")}
          </div>

          ${
            answered
              ? `
            <div class="callout ${isRight ? "callout-tip" : "callout-trap"}" style="margin-top:12px;">
              <strong>${isRight ? "✓ Spot on!" : "Not quite — great learning moment!"}</strong> ${escHtml(item.explain)}
            </div>
          `
              : ""
          }

          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;gap:10px;">
            <button type="button" class="btn-secondary" id="quiz-prev-btn">← Previous</button>
            <button type="button" class="btn-primary" id="quiz-next-btn">${answered ? "Next Question →" : "Skip →"}</button>
          </div>
        </div>
      `;
    } else {
      // Flashcard Mode
      bodyHtml = `
        <div class="flashcard-stage">
          <div class="flashcard ${quizState.flipped ? "flipped" : ""}" id="flashcard-btn" role="button" tabindex="0" aria-label="Flip flashcard">
            <div style="display:flex;gap:8px;margin-bottom:14px;">
              <span class="meta-chip accent">Part ${item.part} · ${escHtml(item.topic)}</span>
              <span class="meta-chip">Card ${quizState.currentIdx + 1} / ${list.length}</span>
              ${prog.masteredIds[item.id] ? `<span class="status-pill good">✓ Mastered</span>` : ""}
            </div>

            ${
              !quizState.flipped
                ? `
              <h2 style="margin:0 0 14px;font-size:1.22rem;max-width:60ch;line-height:1.45;">${escHtml(item.q)}</h2>
              <span style="font-size:0.84rem;color:var(--text-muted);font-weight:600;">Click card to flip & reveal answer ↻</span>
            `
                : `
              <div style="font-size:0.78rem;font-weight:800;text-transform:uppercase;color:var(--emerald);letter-spacing:0.06em;margin-bottom:6px;">Answer</div>
              <h2 style="margin:0 0 12px;font-size:1.25rem;color:var(--text-primary);">${escHtml(item.options[item.answer])}</h2>
              <p style="margin:0;max-width:58ch;font-size:0.94rem;color:var(--text-secondary);">${escHtml(item.explain)}</p>
              <span style="font-size:0.78rem;color:var(--text-muted);margin-top:14px;">Click card to flip back</span>
            `
            }
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <button type="button" class="btn-secondary" id="quiz-prev-btn">← Previous Card</button>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn-secondary" id="fc-review-btn">Review Again</button>
            <button type="button" class="btn-primary btn-done" id="fc-gotit-btn">Got It! ✓</button>
          </div>
          <button type="button" class="btn-secondary" id="quiz-next-btn">Next Card →</button>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="lab-header-card">
        <span class="meta-chip accent">Lab 6 of 6 · Active Recall & Spaced Mastery (${QUIZ_BANK.length} Curated Items)</span>
        <h1>Chemistry Mastery Quiz & Flashcard Arena</h1>
        <p>Test your understanding across all 7 Parts of the curriculum with zero stress. Every answer explains <em>why</em> so every guess makes your intuition stronger!</p>
      </div>

      <div class="lab-panel">
        <div class="quiz-stats-bar">
          <div class="quiz-stat-box">
            <span class="stat-mini-label">Current Streak</span>
            <span class="stat-mini-val" style="font-size:1.2rem;color:var(--amber);">🔥 ${prog.streak}</span>
          </div>
          <div class="quiz-stat-box">
            <span class="stat-mini-label">Best Streak</span>
            <span class="stat-mini-val" style="font-size:1.2rem;">🏆 ${prog.bestStreak}</span>
          </div>
          <div class="quiz-stat-box">
            <span class="stat-mini-label">Mastered Cards</span>
            <span class="stat-mini-val" style="font-size:1.2rem;color:var(--emerald);">${masteredCount} / ${QUIZ_BANK.length}</span>
          </div>
          <div class="quiz-stat-box">
            <span class="stat-mini-label">Quiz Accuracy</span>
            <span class="stat-mini-val" style="font-size:1.2rem;">${prog.answered > 0 ? accuracy + "%" : "—"}</span>
          </div>
        </div>

        <div class="lab-toolbar" style="justify-content:space-between;">
          <div class="focus-toggle-group" role="group" aria-label="Study mode">
            <button type="button" class="focus-mode-btn ${quizState.mode === "quiz" ? "active" : ""}" data-qmode="quiz">Multiple-Choice Quiz</button>
            <button type="button" class="focus-mode-btn ${quizState.mode === "flashcards" ? "active" : ""}" data-qmode="flashcards">Flip Flashcards</button>
          </div>

          <button type="button" class="mini-link-btn" id="quiz-reset-score">Reset Mastery Stats</button>
        </div>

        <div class="lab-pill-row" style="margin-bottom:16px;">
          <button type="button" class="chip-btn ${quizState.partFilter === "all" ? "active" : ""}" data-qpart="all">All Mixed (${QUIZ_BANK.length})</button>
          ${[1, 2, 3, 4, 5, 6, 7]
            .map((p) => {
              const cnt = QUIZ_BANK.filter((x) => x.part === p).length;
              return `<button type="button" class="chip-btn ${String(quizState.partFilter) === String(p) ? "active" : ""}" data-qpart="${p}">Part ${p} (${cnt})</button>`;
            })
            .join("")}
        </div>

        ${bodyHtml}
      </div>
    `;

    // Wire mode switches
    container.querySelectorAll("[data-qmode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        quizState.mode = btn.getAttribute("data-qmode");
        quizState.selectedOpt = null;
        quizState.flipped = false;
        renderQuizLab(container);
      });
    });

    container.querySelectorAll("[data-qpart]").forEach((btn) => {
      btn.addEventListener("click", () => {
        quizState.partFilter = btn.getAttribute("data-qpart");
        quizState.currentIdx = 0;
        quizState.selectedOpt = null;
        quizState.flipped = false;
        renderQuizLab(container);
      });
    });

    container.querySelectorAll("[data-quiz-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (quizState.selectedOpt !== null) return;
        const chosen = Number(btn.getAttribute("data-quiz-opt"));
        quizState.selectedOpt = chosen;
        prog.answered += 1;
        if (chosen === item.answer) {
          prog.correct += 1;
          prog.streak += 1;
          prog.bestStreak = Math.max(prog.bestStreak, prog.streak);
          prog.masteredIds[item.id] = true;
        } else {
          prog.streak = 0;
        }
        safeWriteJSON(STORAGE_KEYS.QUIZ, prog);
        renderQuizLab(container);
      });
    });

    const fc = container.querySelector("#flashcard-btn");
    if (fc) {
      const doFlip = () => {
        quizState.flipped = !quizState.flipped;
        renderQuizLab(container);
      };
      fc.addEventListener("click", doFlip);
      fc.addEventListener("keydown", (e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          doFlip();
        }
      });
    }

    const gotIt = container.querySelector("#fc-gotit-btn");
    if (gotIt) {
      gotIt.addEventListener("click", () => {
        prog.masteredIds[item.id] = true;
        safeWriteJSON(STORAGE_KEYS.QUIZ, prog);
        quizState.currentIdx = (quizState.currentIdx + 1) % list.length;
        quizState.flipped = false;
        renderQuizLab(container);
      });
    }

    const revAgain = container.querySelector("#fc-review-btn");
    if (revAgain) {
      revAgain.addEventListener("click", () => {
        delete prog.masteredIds[item.id];
        safeWriteJSON(STORAGE_KEYS.QUIZ, prog);
        quizState.currentIdx = (quizState.currentIdx + 1) % list.length;
        quizState.flipped = false;
        renderQuizLab(container);
      });
    }

    const prevBtn = container.querySelector("#quiz-prev-btn");
    const nextBtn = container.querySelector("#quiz-next-btn");
    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        quizState.currentIdx = (quizState.currentIdx - 1 + list.length) % list.length;
        quizState.selectedOpt = null;
        quizState.flipped = false;
        renderQuizLab(container);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        quizState.currentIdx = (quizState.currentIdx + 1) % list.length;
        quizState.selectedOpt = null;
        quizState.flipped = false;
        renderQuizLab(container);
      });
    }

    const resetBtn = container.querySelector("#quiz-reset-score");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        quizState.progress = { streak: 0, bestStreak: 0, answered: 0, correct: 0, masteredIds: {} };
        safeWriteJSON(STORAGE_KEYS.QUIZ, quizState.progress);
        quizState.selectedOpt = null;
        quizState.flipped = false;
        renderQuizLab(container);
      });
    }
  }

  // =========================================================================
  // PUBLIC LAB REGISTRY
  // =========================================================================
  const LAB_LIST = [
    {
      id: "periodic-table",
      name: "Periodic Table (118)",
      shortTag: "Heatmaps & Element Cards",
      icon: "🧪",
      wide: true,
      description: "Explore all 118 elements with family filters, state filters, Atomic Radius / Electronegativity / Ionization heatmaps, and shell diagrams.",
      render: renderPeriodicTableLab,
    },
    {
      id: "atom-builder",
      name: "Atom & Shell Builder",
      shortTag: "Protons, Neutrons & e⁻",
      icon: "⚛️",
      wide: false,
      description: "Build elements Z = 1–20 live, test isotopes and ions, and watch electron shells (2, 8, 8, 2) and configurations update instantly.",
      render: renderAtomBuilderLab,
    },
    {
      id: "bond-explorer",
      name: "Bond & Polarity Lab",
      shortTag: "ΔEN Tug-of-War Visualizer",
      icon: "🧲",
      wide: false,
      description: "Pair any two elements to predict Nonpolar Covalent, Polar Covalent (δ+/δ−), Ionic, or Metallic bonds with live diagrams.",
      render: renderBondingLab,
    },
    {
      id: "equation-balancer",
      name: "Equation Balancer",
      shortTag: "12 Interactive Reactions",
      icon: "⚖️",
      wide: false,
      description: "Balance 12 real reactions from synthesis to combustion and acid-base with live Reactant vs. Product atom balance bars.",
      render: renderEquationBalancerLab,
    },
    {
      id: "ph-explorer",
      name: "pH & Acid-Base Lab",
      shortTag: "Indicator Tube & Ions",
      icon: "🧫",
      wide: false,
      description: "Slide across pH 0–14 to see [H⁺], [OH⁻], universal indicator color, everyday substances, and Strong vs. Weak acid dissociation.",
      render: renderPhLab,
    },
    {
      id: "mastery-quiz",
      name: "Quiz & Flashcards",
      shortTag: "36 Active-Recall Cards",
      icon: "🎯",
      wide: false,
      description: "Practice Parts 1–7 in Multiple-Choice Quiz or Flip-Flashcard mode with explanations, streak counters, and mastery tracking.",
      render: renderQuizLab,
    },
  ];

  global.ChemistryLabs = {
    LAB_LIST,
    ELEMENTS_118,
    EQUATIONS_12,
    QUIZ_BANK,
    STABLE_NEUTRONS,
    computeShells20,
    computeElectronConfig20,
    classifyBond,
    evaluateEquation,
    renderLab(labId, container) {
      const lab = LAB_LIST.find((l) => l.id === labId);
      if (!lab) return false;
      lab.render(container);
      return true;
    },
  };
})(window);
