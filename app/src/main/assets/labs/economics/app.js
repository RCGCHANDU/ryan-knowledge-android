/* ==========================================================================
   Complete Economics for Ryan — Interactive Study Studio Application Engine
   100% Offline, Vanilla JS, LocalStorage Persistence
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "econ_ryan_studio_v1";

  // 40 High-Signal Mastery Quiz Questions (5 per Module)
  const QUIZ_BANK = [
    // --- MODULE 1 ---
    {
      id: "q1",
      module: 1,
      q: "You get a free ticket to a 3-hour concert. If you didn't go, your next-best choice would be working a 3-hour shift paying $12/hour. What is your opportunity cost of attending the concert?",
      options: [
        "$0, because the ticket is free",
        "$12, the value of one hour of work",
        "$36, the wages you gave up from your next-best alternative",
        "$36 plus the price someone else paid for the ticket",
      ],
      answer: 2,
      explain: "Opportunity cost is the value of the NEXT-BEST alternative you give up. Even with a $0 ticket, attending costs you the $36 you could have earned working those 3 hours.",
    },
    {
      id: "q2",
      module: 1,
      q: "You spent $15 on a non-refundable movie ticket, and 20 minutes in you realize the movie is terrible. What does marginal thinking advise?",
      options: [
        "Stay until the end so you don't waste the $15 you already paid",
        "Leave if doing something else for the next 90 minutes gives you more benefit than sitting through a bad movie",
        "Buy popcorn so the trip feels more worthwhile",
        "Stay only if the ticket cost more than $10",
      ],
      answer: 1,
      explain: "The $15 is a sunk cost — it's gone whether you stay or leave. Smart marginal decisions compare only FUTURE marginal benefits and marginal costs.",
    },
    {
      id: "q3",
      module: 1,
      q: "Why is a typical Production Possibilities Frontier (PPF) bowed outward instead of a straight line?",
      options: [
        "Because prices always rise over time",
        "Because resources are not equally good at producing every good (increasing opportunity cost)",
        "Because governments limit how much factories can produce",
        "Because consumers only want one good at a time",
      ],
      answer: 1,
      explain: "Some workers and machines are much better at making robots than pizzas (and vice versa). As you push production toward one extreme, you must pull less-suited resources over, raising the opportunity cost.",
    },
    {
      id: "q4",
      module: 1,
      q: "If an economy is operating at a point strictly INSIDE its Production Possibilities Frontier, what does that mean?",
      options: [
        "The point is impossible to reach without new technology",
        "The economy is maximizing efficiency",
        "Resources are sitting idle or wasted — it could produce more of BOTH goods without a trade-off",
        "Opportunity cost has dropped to infinity",
      ],
      answer: 2,
      explain: "Points inside the PPF represent inefficiency (like unemployment or unused factories). Putting idle resources to work moves the economy outward toward the curve with no sacrifice.",
    },
    {
      id: "q5",
      module: 1,
      q: "Which of the following is a POSITIVE economic statement (a testable claim) rather than a NORMATIVE value judgment?",
      options: [
        "The government should cut taxes on textbooks because education is priceless.",
        "Ticket resellers ought to be banned because high prices are unfair.",
        "When City X raised transit fares by 20%, ridership fell by 6% over the next year.",
        "Society deserves a four-day school week to improve student happiness.",
      ],
      answer: 2,
      explain: "Positive economics asks 'what is' and can be tested with data. Normative economics asks 'what should be' and depends on personal values.",
    },

    // --- MODULE 2 ---
    {
      id: "q6",
      module: 2,
      q: "Fresh strawberries go on sale from $5 per box down to $3 per box, and shoppers buy twice as many boxes. How do economists describe this?",
      options: [
        "A rightward shift of the Demand curve",
        "A leftward shift of the Demand curve",
        "An increase in Quantity Demanded (a movement down along the existing Demand curve)",
        "An increase in Supply caused by buyers",
      ],
      answer: 2,
      explain: "A change in the good's OWN price never shifts its demand curve — it causes a movement along the curve, changing Quantity Demanded.",
    },
    {
      id: "q7",
      module: 2,
      q: "Console A and Console B are close substitutes. If Console A cuts its price by $150, what happens in the market for Console B?",
      options: [
        "Demand for Console B shifts left, lowering its equilibrium price and quantity",
        "Demand for Console B shifts right, raising its equilibrium price",
        "Supply of Console B shifts right immediately",
        "Nothing changes because they are different brands",
      ],
      answer: 0,
      explain: "Because the two consoles are substitutes, a cheaper Console A attracts buyers away from Console B — shifting Demand for Console B to the left.",
    },
    {
      id: "q8",
      module: 2,
      q: "A city passes a binding price ceiling (maximum legal price) strictly BELOW the market equilibrium price for apartments. What is the direct economic result?",
      options: [
        "A surplus of empty apartments sitting unrented",
        "A shortage where quantity demanded exceeds quantity supplied, plus deadweight loss",
        "No effect at all because ceilings only matter above equilibrium",
        "Higher profits for apartment builders",
      ],
      answer: 1,
      explain: "A binding price ceiling keeps price artificially low: more renters want apartments while fewer landlords offer or build them, causing a persistent shortage (Qd > Qs) and deadweight loss.",
    },
    {
      id: "q9",
      module: 2,
      q: "Demand for a school's graduation hoodies is price INELASTIC (|Ed| = 0.4). If the school store raises the price by 10%, what happens to its Total Revenue?",
      options: [
        "Total Revenue falls sharply because nobody buys overpriced hoodies",
        "Total Revenue stays exactly the same",
        "Total Revenue RISES, because quantity sold drops by only about 4% while price rose 10%",
        "Total Revenue drops to zero",
      ],
      answer: 2,
      explain: "Total Revenue Test: when demand is inelastic (|Ed| < 1), buyers are relatively insensitive to price. The +10% price gain outweighs the ~4% dip in units sold, so Total Revenue goes UP.",
    },
    {
      id: "q10",
      module: 2,
      q: "Suppose a government adds a $5 per-unit tax on a life-saving medicine with very INELASTIC demand and fairly ELASTIC supply. Who ends up bearing most of the tax burden?",
      options: [
        "Buyers, because they have few alternatives and can't easily walk away",
        "Sellers, if the law requires sellers to mail the tax check to the government",
        "Exactly 50% buyers and 50% sellers in every market",
        "Neither side — the tax disappears in equilibrium",
      ],
      answer: 0,
      explain: "Tax incidence depends on relative elasticity, NOT who writes the check. Whoever is less flexible (more inelastic — here, buyers) bears the bigger share of the tax.",
    },

    // --- MODULE 3 ---
    {
      id: "q11",
      module: 3,
      q: "Maya quits a $30,000/year job to run her own bakery. Her bakery earns $80,000 in revenue and pays $50,000 in ingredients, rent, and wages. What are her accounting profit and economic profit?",
      options: [
        "Accounting profit: $80,000; Economic profit: $50,000",
        "Accounting profit: $30,000; Economic profit: $30,000",
        "Accounting profit: $30,000; Economic profit: $0 (she's earning a normal return)",
        "Accounting profit: $0; Economic profit: -$30,000",
      ],
      answer: 2,
      explain: "Accounting profit = $80k - $50k = $30k. Economic profit ALSO subtracts her $30k implicit opportunity cost (forgone salary): $30k - $30k = $0, meaning she earns just as well as her next-best job!",
    },
    {
      id: "q12",
      module: 3,
      q: "A custom skateboard shop finds that producing its 12th board brings in $60 of Marginal Revenue (MR) and adds $48 of Marginal Cost (MC). What should the shop do to maximize profit?",
      options: [
        "Stop at 11 boards so costs stay lower",
        "Produce the 12th board (and keep expanding until MR = MC), since it adds +$12 to profit",
        "Cut output in half to raise average revenue",
        "Shut down because MC is positive",
      ],
      answer: 1,
      explain: "Whenever MR > MC, making one more unit adds more to revenue than to cost — strictly increasing profit. Profit peaks right where MR = MC.",
    },
    {
      id: "q13",
      module: 3,
      q: "Which market structure has MANY competing firms, relatively easy entry, and products that are slightly different through branding or style (like coffee shops or sneakers)?",
      options: [
        "Perfect Competition",
        "Monopolistic Competition",
        "Natural Monopoly",
        "Pure Oligopoly",
      ],
      answer: 1,
      explain: "Monopolistic competition blends competition (many sellers, easy entry) with a tiny bit of market power from product differentiation (flavor, brand, design).",
    },
    {
      id: "q14",
      module: 3,
      q: "A factory releases $15 of river pollution damage for every ton of steel it makes, but doesn't pay for cleanup. Compared to the socially optimal output, the unregulated market produces:",
      options: [
        "Too much steel, because Marginal Social Cost exceeds Marginal Private Cost; a $15/ton Pigouvian tax fixes the incentive",
        "Too little steel, because pollution reduces demand",
        "The exact socially optimal amount automatically",
        "Zero steel unless the government subsidizes the factory",
      ],
      answer: 0,
      explain: "With a negative externality, private costs ignore external harm, leading to overproduction. A Pigouvian tax equal to the $15 external damage internalizes the cost.",
    },
    {
      id: "q15",
      module: 3,
      q: "Why do unregulated open-ocean fisheries suffer from the 'Tragedy of the Commons' while national defense suffers from the 'Free-Rider Problem'?",
      options: [
        "Fisheries are rival & non-excludable (common resource: my catch leaves fewer fish for you), whereas national defense is non-rival & non-excludable (public good)",
        "Both are private goods traded in supermarkets",
        "Fisheries are excludable while national defense is rival",
        "Neither involves non-excludability",
      ],
      answer: 0,
      explain: "Common resources (like open fisheries) are non-excludable AND rival, inviting overuse. Public goods (like lighthouses or defense) are non-excludable AND non-rival, inviting people to enjoy them without paying.",
    },

    // --- MODULE 4 ---
    {
      id: "q16",
      module: 4,
      q: "A farmer sells $1 of wheat to a miller, who sells $2 of flour to a baker, who sells a $6 loaf of bread to Ryan. How much does this chain add to GDP?",
      options: [
        "$9 ($1 + $2 + $6)",
        "$6 — only the final loaf counts, avoiding double-counting intermediate goods",
        "$3 ($6 minus $1 minus $2)",
        "$2, the value of the flour",
      ],
      answer: 1,
      explain: "GDP counts only FINAL goods and services. The $1 wheat and $2 flour are intermediate inputs already built into the $6 price of the bread!",
    },
    {
      id: "q17",
      module: 4,
      q: "Country Z's Nominal GDP grew by 7% last year, while overall inflation (price level) rose by 5%. Roughly how much did Country Z's REAL output of goods and services grow?",
      options: [
        "12%",
        "7%",
        "About 2% (Nominal growth minus inflation)",
        "-2%",
      ],
      answer: 2,
      explain: "Real GDP strips out price inflation to measure true production volume: 7% nominal growth minus 5% inflation leaves roughly 2% real growth.",
    },
    {
      id: "q18",
      module: 4,
      q: "Using the Rule of 70, if an economy's GDP per capita grows steadily at 3.5% per year, approximately how many years will it take for average income to DOUBLE?",
      options: [
        "10 years",
        "20 years",
        "35 years",
        "70 years",
      ],
      answer: 1,
      explain: "Rule of 70: Years to double ≈ 70 / growth rate = 70 / 3.5 = 20 years!",
    },
    {
      id: "q19",
      module: 4,
      q: "A skilled typewriter repair technician loses their job because everyone switched to laptops, and needs retraining for a new field. What type of unemployment is this?",
      options: [
        "Frictional unemployment",
        "Cyclical unemployment",
        "Structural unemployment",
        "Seasonal unemployment",
      ],
      answer: 2,
      explain: "Structural unemployment happens when technological or long-term shifts create a mismatch between workers' skills and the jobs employers actually need.",
    },
    {
      id: "q20",
      module: 4,
      q: "You earn a 3% pay raise at your part-time job, but inflation (CPI) over the same year is 5%. What happened to your REAL wage (your actual buying power)?",
      options: [
        "It rose by 8%",
        "It rose by 3%",
        "It stayed unchanged",
        "It fell by roughly 2%",
      ],
      answer: 3,
      explain: "Real wage change ≈ Nominal wage change - Inflation = 3% - 5% = -2%. Even though your paycheck shows more dollars, those dollars buy ~2% less stuff.",
    },

    // --- MODULE 5 ---
    {
      id: "q21",
      module: 5,
      q: "A bank receives a brand-new $1,000 deposit. If the required reserve ratio is 20% (0.20) and banks lend out all excess reserves with no cash leakage, what is the maximum total money supply this deposit can support?",
      options: [
        "$1,200",
        "$2,000",
        "$5,000 (Simple Money Multiplier = 1 / 0.20 = 5)",
        "$20,000",
      ],
      answer: 2,
      explain: "Simple Money Multiplier = 1 / Reserve Ratio = 1 / 0.20 = 5. So $1,000 × 5 = $5,000 total deposits ($1,000 original + $4,000 in newly created loans).",
    },
    {
      id: "q22",
      module: 5,
      q: "Inflation surges to 8% while unemployment is very low and the economy is overheating. Which monetary policy action would a Central Bank typically take?",
      options: [
        "Raise policy interest rates (contractionary policy) to cool borrowing and slow Aggregate Demand",
        "Cut interest rates to 0% so loans are cheaper",
        "Print more currency to give households extra spending cash",
        "Lower reserve requirements to expand bank lending",
      ],
      answer: 0,
      explain: "Fighting high demand-pull inflation requires hitting the brake: raising interest rates makes borrowing pricier, cooling spending and bringing inflation back toward target.",
    },
    {
      id: "q23",
      module: 5,
      q: "Suppose households spend 75 cents of every extra dollar they receive (MPC = 0.75). What is the simple fiscal spending multiplier?",
      options: [
        "0.75",
        "1.33",
        "3",
        "4 (calculated as 1 / (1 - 0.75) = 1 / 0.25)",
      ],
      answer: 3,
      explain: "Spending Multiplier = 1 / (1 - MPC) = 1 / (1 - 0.75) = 1 / 0.25 = 4. Each dollar spent becomes someone else's income, sparking cascading rounds of spending.",
    },
    {
      id: "q24",
      module: 5,
      q: "In a progressive tax system, income up to $10,000 is taxed at 10%, and income ABOVE $10,000 is taxed at 20%. If your pay rises from $10,000 to $11,000, how much EXTRA tax do you pay?",
      options: [
        "$1,200 — because all $11,000 jumps into the 20% bracket",
        "$200 — only the extra $1,000 above $10,000 is taxed at 20%, so you still keep $800 more!",
        "$100 — because your average rate stays 10%",
        "$1,100 — making you take home less money after the raise",
      ],
      answer: 1,
      explain: "Marginal tax bracket myth busted! Higher brackets apply ONLY to dollars earned inside that bracket. You pay 10% on the first $10,000 ($1,000) and 20% only on the extra $1,000 ($200). Moving into a higher bracket NEVER reduces your take-home pay.",
    },
    {
      id: "q25",
      module: 5,
      q: "How does a government's Budget Deficit differ from its National Debt?",
      options: [
        "They are two words for the exact same number",
        "A Deficit is one year's shortfall (a flow), while National Debt is the cumulative total owed from all past deficits minus surpluses (a stock)",
        "Deficit is money owed to foreign countries; Debt is owed to local citizens",
        "National Debt resets to zero every January",
      ],
      answer: 1,
      explain: "Think of a bathtub: the annual deficit is water flowing in this year (a flow), while the national debt is the total water accumulated in the tub (a stock).",
    },

    // --- MODULE 6 ---
    {
      id: "q26",
      module: 6,
      q: "In one hour, Alex can write 4 essays OR code 2 mini-games. Sam can write 2 essays OR code 2 mini-games. Who has the COMPARATIVE advantage in coding mini-games?",
      options: [
        "Alex, because Alex is faster overall",
        "Sam — coding 1 game costs Sam only 1 essay, whereas it costs Alex 2 essays",
        "Neither, because both code 2 games per hour",
        "Both have comparative advantage in coding",
      ],
      answer: 1,
      explain: "Comparative advantage is about the LOWEST opportunity cost. Sam gives up 2/2 = 1 essay per game; Alex gives up 4/2 = 2 essays per game. Sam should specialize in games and Alex in essays!",
    },
    {
      id: "q27",
      module: 6,
      q: "Using the same example (Sam's opportunity cost of 1 game = 1 essay; Alex's opportunity cost of 1 game = 2 essays), which trade price makes BOTH Alex and Sam strictly better off?",
      options: [
        "0.5 essays per game",
        "1.5 essays per game (strictly between 1 and 2)",
        "2.5 essays per game",
        "No trade price can help Alex since Alex is better at writing",
      ],
      answer: 1,
      explain: "Mutually beneficial terms of trade ALWAYS lie strictly between the two opportunity costs (1 < 1.5 < 2). Sam sells games for 1.5 essays (>1 cost) and Alex buys games for 1.5 essays (<2 cost)!",
    },
    {
      id: "q28",
      module: 6,
      q: "Suppose the U.S. Dollar APPRECIATES strongly against the Euro (1 Dollar now buys MORE Euros). Who benefits most from this stronger dollar?",
      options: [
        "American tourists traveling to Europe and U.S. shoppers buying European imports",
        "American factories trying to export machines to European buyers",
        "European tourists visiting New York City",
        "Nobody — currency shifts never change prices",
      ],
      answer: 0,
      explain: "A stronger dollar stretches further abroad, making foreign vacations and imports cheaper for Americans — while making U.S. exports pricier for foreign customers.",
    },
    {
      id: "q29",
      module: 6,
      q: "Why do economists say a country running a Trade Deficit (importing more goods than it exports) is NOT automatically 'losing money'?",
      options: [
        "Because imports are always free",
        "Because citizens receive valuable real goods, and the dollars sent abroad generally flow back into the Financial Account as investment in local companies, bonds, or factories",
        "Because exports don't count in GDP",
        "Because trade deficits only happen in poor countries",
      ],
      answer: 1,
      explain: "You run a 'trade deficit' with your grocery store every week — you give them cash and get food! Nationally, a Current Account deficit is balanced by a Financial Account surplus (foreign investment flowing in).",
    },
    {
      id: "q30",
      module: 6,
      q: "In Development Economics, what is the biggest deep reason why two neighboring regions with similar geography can end up vastly different in living standards?",
      options: [
        "Whether they have gold mines",
        "Inclusive institutions (secure property rights, rule of law, fair courts, education) vs. extractive institutions that block opportunity",
        "The size of their population alone",
        "How much paper currency their central bank prints",
      ],
      answer: 1,
      explain: "Economists like Acemoglu, Johnson, and Robinson showed that inclusive institutions reward innovation, investment, and human capital — driving sustained long-run prosperity.",
    },

    // --- MODULE 7 ---
    {
      id: "q31",
      module: 7,
      q: "Most people feel roughly twice as upset about losing a $20 bill as they feel happy about finding a $20 bill. What behavioral economics concept is this?",
      options: [
        "Comparative advantage",
        "Loss Aversion",
        "Diminishing marginal returns",
        "Moral hazard",
      ],
      answer: 1,
      explain: "Discovered by Daniel Kahneman and Amos Tversky, Loss Aversion shows that losses loom much larger psychologically than equivalent gains.",
    },
    {
      id: "q32",
      module: 7,
      q: "When companies automatically enroll employees into a retirement savings plan (while letting them opt out anytime for free), participation jumps from ~45% to ~90%. What explains this?",
      options: [
        "Employees are forced by law",
        "A Default Nudge (Choice Architecture) working WITH human inertia and present bias",
        "Interest rates doubled automatically",
        "Rational 'Econs' only save when told to",
      ],
      answer: 1,
      explain: "Richard Thaler's Choice Architecture shows that smart defaults preserve freedom of choice while helping people overcome procrastination and present bias.",
    },
    {
      id: "q33",
      module: 7,
      q: "In a ONE-SHOT Prisoner's Dilemma, why do both rational players end up Defecting even though Mutual Cooperation would give both a higher reward?",
      options: [
        "Because they can't do simple addition",
        "Because Defect is a dominant strategy for each player individually — neither can gain by switching alone (Nash Equilibrium)",
        "Because Cooperate gives negative points no matter what",
        "Because game theory forbids cooperation even in repeated games",
      ],
      answer: 1,
      explain: "In a single round, Defect beats Cooperate regardless of what the other player picks. So (Defect, Defect) is the unique Nash Equilibrium — until repeated play introduces trust and retaliation (like Tit-for-Tat)!",
    },
    {
      id: "q34",
      module: 7,
      q: "Why do financial economists emphasize low-cost, broadly diversified index funds rather than putting all your savings into a single hyped stock?",
      options: [
        "Index funds guarantee you can never lose money in a market crash",
        "Diversification spreads out company-specific risk across hundreds of firms while keeping fees tiny",
        "Single stocks are illegal for young investors",
        "Diversification always beats the single best stock in hindsight",
      ],
      answer: 1,
      explain: "While the overall market still rises and falls, owning a broad index protects you from any single company going bankrupt — capturing market growth without putting all eggs in one basket.",
    },
    {
      id: "q35",
      module: 7,
      q: "If Ryan invests $100/month starting at age 14 (and stops at 24 — putting in $12,000 total) at 8% annual return, he can end up with MORE at age 65 than someone who starts at 24 and invests $100/month for 41 years ($49,200 total). Why?",
      options: [
        "Because teen savings accounts are tax-exempt by 500%",
        "Because compound interest grows exponentially — early dollars get extra full doubling cycles where returns earn returns",
        "Because inflation only affects people over age 24",
        "Because simple interest adds a fixed bonus each decade",
      ],
      answer: 1,
      explain: "Time is the most powerful variable in compound interest. At 8% (doubling roughly every 9 years), dollars invested in your teens get 4 to 5 extra doublings!",
    },

    // --- MODULE 8 ---
    {
      id: "q36",
      module: 8,
      q: "Which economist revolutionized macroeconomics during the 1930s Great Depression by arguing that collapsing Aggregate Demand can trap an economy in unemployment unless fiscal policy steps in?",
      options: [
        "Adam Smith",
        "David Ricardo",
        "John Maynard Keynes",
        "Alfred Marshall",
      ],
      answer: 2,
      explain: "John Maynard Keynes showed that economies don't always bounce back quickly on their own during severe demand slumps, inspiring modern stabilization policy.",
    },
    {
      id: "q37",
      module: 8,
      q: "What was Friedrich Hayek's core insight about how market prices work?",
      options: [
        "Prices are set by central planners using supercomputers",
        "Prices act as a real-time information network summarizing dispersed local knowledge about scarcity and preferences",
        "Prices should never change even when supply shrinks",
        "Prices only measure labor hours",
      ],
      answer: 1,
      explain: "Hayek explained that no single planner knows everyone's local needs or resource bottlenecks — rising and falling prices automatically transmit that information across millions of people.",
    },
    {
      id: "q38",
      module: 8,
      q: "Why do digital platforms (like messaging apps or social networks) often tend toward just one or two dominant giants?",
      options: [
        "Because software has huge marginal cost per extra user",
        "Because of Network Effects (each new user makes the platform more valuable to everyone else) combined with near-zero marginal cost",
        "Because governments assign each app a monopoly",
        "Because users prefer switching platforms every week",
      ],
      answer: 1,
      explain: "Strong network effects create a snowball effect: you join where your friends already are, making big platforms even more attractive and hard for tiny rivals to dislodge.",
    },
    {
      id: "q39",
      module: 8,
      q: "Why is cutting global greenhouse gas emissions one of the hardest economic coordination problems in the world?",
      options: [
        "Because renewable energy never gets cheaper",
        "Because a stable global climate is a shared public good — each country bears local transition costs while benefits are shared globally, inviting free-riding",
        "Because climate economics doesn't involve incentives",
        "Because carbon pricing increases emissions",
      ],
      answer: 1,
      explain: "Carbon emissions cross borders freely. Without international agreements, carbon pricing, or clean-tech innovation that makes green energy cheaper than fossil fuels, individual nations face a classic global free-rider dilemma.",
    },
    {
      id: "q40",
      module: 8,
      q: "A viral chart shows that months with higher ice cream sales also have higher rates of sunburn, and concludes 'Ice cream makes skin burn!' What critical-thinking error is this?",
      options: [
        "Nominal vs. real confusion",
        "Missing opportunity cost",
        "Correlation vs. Causation — a hidden third factor (hot sunny summer weather) causes BOTH",
        "Diminishing marginal utility",
      ],
      answer: 2,
      explain: "Always check for a confounding (omitted) variable! Summer heat and sunlight drive both ice cream demand and sunburns — the two move together without one causing the other.",
    },
  ];

  const SUN_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>';
  const MOON_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  // App state
  const data = window.ECON_CURRICULUM || { modules: [], glossary: [], stats: {} };

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          completedModules: Array.isArray(parsed.completedModules) ? parsed.completedModules : [],
          exploredLabs: Array.isArray(parsed.exploredLabs) ? parsed.exploredLabs : [],
          lastModule: parsed.lastModule || 1,
          readingMode: parsed.readingMode === "focus" ? "focus" : "full",
          focusSteps: parsed.focusSteps || {},
          flashMastered: parsed.flashMastered || {},
          flashReview: parsed.flashReview || {},
          quizAnswers: parsed.quizAnswers || {},
        };
      }
    } catch (e) {}
    return {
      completedModules: [],
      exploredLabs: [],
      lastModule: 1,
      readingMode: "full",
      focusSteps: {},
      flashMastered: {},
      flashReview: {},
      quizAnswers: {},
    };
  }

  const progress = loadProgress();
  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (e) {}
    updateMasteryUI();
    renderSidebarModules();
  }

  const ui = {
    view: "home", // home | module | labs | flashcards | quiz | glossary
    activeModule: 1,
    activeLab: "lab-1",
    // Flashcards
    fcModule: "all",
    fcBucket: "all",
    fcDeck: [],
    fcIdx: 0,
    fcFlipped: false,
    // Quiz
    quizFilter: "all", // all | missed | 1..8
    quizIdx: 0,
    // Glossary
    glQuery: "",
    glModule: "all",
    glLetter: "ALL",
  };

  let tocObserver = null;

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getModule(num) {
    return (data.modules || []).find(function (m) { return m.number === num; }) || (data.modules || [])[0];
  }

  function markLabExplored(labId) {
    if (progress.exploredLabs.indexOf(labId) === -1) {
      progress.exploredLabs.push(labId);
      saveProgress();
      // Update lab tab pill checkmark without re-mounting active lab
      const tab = document.querySelector('[data-lab-tab="' + labId + '"]');
      if (tab && !tab.querySelector(".lab-done-mark")) {
        const span = document.createElement("span");
        span.className = "lab-done-mark";
        span.innerHTML = " &#10003;";
        tab.appendChild(span);
      }
    }
  }

  function countCorrectQuiz() {
    let correct = 0;
    QUIZ_BANK.forEach(function (q) {
      if (progress.quizAnswers[q.id] === q.answer) correct += 1;
    });
    return correct;
  }

  function updateMasteryUI() {
    const modDone = progress.completedModules.length;
    const labDone = progress.exploredLabs.length;
    const quizOk = countCorrectQuiz();

    // 50% modules + 25% labs + 25% quiz mastery
    const pct = Math.round((modDone / 8) * 50 + (labDone / 8) * 25 + (quizOk / QUIZ_BANK.length) * 25);
    const pctEl = document.getElementById("masteryPct");
    const fillEl = document.getElementById("masteryFill");
    const trackEl = document.getElementById("masteryTrack");
    const metaEl = document.getElementById("masteryMeta");
    if (pctEl) pctEl.textContent = pct + "%";
    if (fillEl) fillEl.style.width = pct + "%";
    if (trackEl) trackEl.setAttribute("aria-valuenow", String(pct));
    if (metaEl) metaEl.textContent = modDone + "/8 modules · " + labDone + "/8 labs · Quiz " + quizOk + "/" + QUIZ_BANK.length;

    const glCount = (data.glossary || []).length;
    const navFc = document.getElementById("navFlashCount");
    const navGl = document.getElementById("navGlossaryCount");
    if (navFc) navFc.textContent = String(glCount);
    if (navGl) navGl.textContent = String(glCount);
  }

  function renderSidebarModules() {
    const list = document.getElementById("moduleNavList");
    if (!list) return;
    list.innerHTML = (data.modules || [])
      .map(function (m) {
        const done = progress.completedModules.indexOf(m.number) !== -1;
        const active = ui.view === "module" && ui.activeModule === m.number;
        const shortTime = (m.readingTime || "~15–20 min").replace(/\s*\(.*?\)/g, "");
        return (
          '<button type="button" class="nav-item module-nav-item' +
          (active ? " active" : "") +
          (done ? " completed" : "") +
          '" data-open-module="' + m.number + '">' +
          '<span class="mod-num-pill">' + (done ? "&#10003;" : m.number) + "</span>" +
          '<span class="mod-nav-info">' +
            '<span class="mod-nav-title">' + esc(m.shortTitle) + "</span>" +
            '<span class="mod-nav-meta">' + esc(shortTime) + (m.available ? "" : " · Soon") + "</span>" +
          "</span>" +
          "</button>"
        );
      })
      .join("");
  }

  function syncTopNavActive() {
    document.querySelectorAll(".sidebar [data-view]").forEach(function (btn) {
      if (btn.classList.contains("brand-btn")) return;
      btn.classList.toggle("active", btn.getAttribute("data-view") === ui.view);
    });
    renderSidebarModules();

    const modeToggle = document.getElementById("moduleModeToggle");
    if (modeToggle) {
      modeToggle.classList.toggle("hidden", ui.view !== "module");
      modeToggle.querySelectorAll("[data-reading-mode]").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-reading-mode") === progress.readingMode);
      });
    }
  }

  function setBreadcrumb(text) {
    const el = document.getElementById("topbarBreadcrumb");
    if (el) el.textContent = text;
  }

  function closeMobileSidebar() {
    const sb = document.getElementById("sidebar");
    const bd = document.getElementById("sidebarBackdrop");
    if (sb) sb.classList.remove("open");
    if (bd) bd.classList.remove("open");
  }

  /* ========================================================================
     Navigation & Routing
     ======================================================================== */
  function navigate(view, param, skipScroll) {
    if (tocObserver) {
      tocObserver.disconnect();
      tocObserver = null;
    }

    ui.view = view;
    if (view === "module") {
      ui.activeModule = Number(param) || 1;
      progress.lastModule = ui.activeModule;
      saveProgress();
    } else if (view === "labs" && param) {
      ui.activeLab = String(param);
    }

    syncTopNavActive();
    closeMobileSidebar();

    const main = document.getElementById("mainContent");
    if (view === "home") renderHome(main);
    else if (view === "module") renderModule(main, ui.activeModule);
    else if (view === "labs") renderLabs(main, ui.activeLab);
    else if (view === "flashcards") renderFlashcards(main);
    else if (view === "quiz") renderQuiz(main);
    else if (view === "glossary") renderGlossary(main);

    if (!skipScroll) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }

  /* ========================================================================
     VIEW 1: Welcome & Big Map
     ======================================================================== */
  function renderHome(main) {
    setBreadcrumb("Welcome & Big Map");
    const modDone = progress.completedModules.length;
    const labDone = progress.exploredLabs.length;
    const quizOk = countCorrectQuiz();
    const glTotal = (data.glossary || []).length;
    const resumeMod = getModule(progress.lastModule) || getModule(1);
    const totalWords = (data.stats && data.stats.totalWords) || 0;

    const mapCards = (data.modules || [])
      .map(function (m) {
        const done = progress.completedModules.indexOf(m.number) !== -1;
        return (
          '<article class="module-map-card' + (done ? " done" : "") + '">' +
            '<div class="map-card-top">' +
              '<span class="pill ' + (done ? "pill-accent" : "") + '">Module ' + m.number + " · " + esc(m.part) + "</span>" +
              '<span class="pill">' + (done ? "&#10003; Completed" : esc((m.readingTime || "~15–20 min").replace(/\s*\(.*?\)/g, ""))) + "</span>" +
            "</div>" +
            '<h3 class="map-card-title">' + esc(m.title) + "</h3>" +
            '<p class="map-card-q">' + esc(m.bigQuestion) + "</p>" +
            '<div class="map-card-actions">' +
              '<button type="button" class="btn btn-sm btn-primary" data-open-module="' + m.number + '">' + (done ? "Review Chapter" : "Start Reading") + "</button>" +
              '<button type="button" class="btn btn-sm btn-soft" data-open-lab="' + esc(m.labId) + '">Lab: ' + esc(m.labTitle.split(" ")[0] === "Economic" ? "Growth & Inflation" : m.labTitle) + "</button>" +
            "</div>" +
          "</article>"
        );
      })
      .join("");

    main.innerHTML =
      '<section class="hero-welcome">' +
        '<div class="hero-eyebrow">Complete Economics for Ryan · Grades 7–9 &amp; Beyond</div>' +
        "<h1>Master all of Economics — one calm, crystal-clear idea at a time.</h1>" +
        '<p class="hero-lead">No dense textbook walls. Every module starts with an everyday story, builds plain-English intuition before jargon, lets you pause &amp; predict, and pairs with an interactive simulator so you can see the economy move with your own hands.</p>' +
        '<div class="hero-actions">' +
          '<button type="button" class="btn btn-primary" data-open-module="' + (resumeMod ? resumeMod.number : 1) + '">' +
            (modDone > 0 ? "Continue Module " + resumeMod.number + " &rarr;" : "Start Module 1: Foundations &rarr;") +
          "</button>" +
          '<button type="button" class="btn btn-soft" data-view="labs">Explore 8 Interactive Labs</button>' +
          '<button type="button" class="btn" data-view="quiz">Take Mastery Quiz (40 Qs)</button>' +
        "</div>" +
      "</section>" +
      '<section class="stats-strip">' +
        '<div class="stat-tile"><div class="stat-num">' + modDone + ' / 8</div><div class="stat-lbl">Modules Completed</div></div>' +
        '<div class="stat-tile"><div class="stat-num">' + labDone + ' / 8</div><div class="stat-lbl">Interactive Labs Explored</div></div>' +
        '<div class="stat-tile"><div class="stat-num">' + quizOk + " / " + QUIZ_BANK.length + '</div><div class="stat-lbl">Mastery Quiz Score</div></div>' +
        '<div class="stat-tile"><div class="stat-num">' + (glTotal || "100+") + '</div><div class="stat-lbl">Glossary &amp; Flashcards' + (totalWords ? " · " + Math.round(totalWords / 1000) + "k words" : "") + "</div></div>" +
      "</section>" +
      '<div class="section-heading">' +
        "<h2>The Big Map: All 8 Modules</h2>" +
        "<p>Scarcity &rarr; Markets &rarr; Firms &rarr; Macro &rarr; Money &rarr; Global Trade &rarr; Behavior &rarr; Future</p>" +
      "</div>" +
      '<section class="big-map-grid">' + mapCards + "</section>" +
      '<section class="study-tips-card">' +
        '<h3 style="margin:0;font-family:var(--font-serif)">How to Study Without Ever Feeling Overwhelmed</h3>' +
        '<div class="study-tips-grid">' +
          '<div class="tip-box"><h4>1. Go 15 Minutes at a Time</h4><p>Switch on <strong>Bite-Sized Focus Mode</strong> inside any module to read one short lesson per sitting — zero scrolling fatigue.</p></div>' +
          '<div class="tip-box"><h4>2. Always Pause &amp; Predict</h4><p>Guess BEFORE clicking "Check Your Thinking." Making a quick prediction wires concepts into long-term memory 3x faster.</p></div>' +
          '<div class="tip-box"><h4>3. Play the Paired Lab</h4><p>Every chapter links straight to its own simulator. Dragging supply curves, taxes, or interest rates turns equations into intuition.</p></div>' +
        "</div>" +
      "</section>";
  }

  /* ========================================================================
     VIEW 2: Module Reading View (Full Chapter + Bite-Sized Focus Mode)
     ======================================================================== */
  function renderModule(main, modNum) {
    const mod = getModule(modNum);
    if (!mod) {
      main.innerHTML = '<div class="empty-state">Module data not found. Please run <code>python scripts/build_app_data.py</code>.</div>';
      return;
    }

    setBreadcrumb("Module " + mod.number + " · " + mod.shortTitle);
    const done = progress.completedModules.indexOf(mod.number) !== -1;
    const isFocus = progress.readingMode === "focus";
    const sections = mod.sections || [];
    let stepIdx = progress.focusSteps[mod.number] || 0;
    if (stepIdx >= sections.length) stepIdx = 0;

    const heroHtml =
      '<header class="module-hero">' +
        '<div class="module-hero-meta">' +
          '<span class="pill pill-accent">Module ' + mod.number + " of 8 · " + esc(mod.part) + "</span>" +
          '<span class="pill">' + esc(mod.readingTime) + "</span>" +
          '<span class="pill">Prerequisites: ' + esc(mod.prerequisites) + "</span>" +
        "</div>" +
        "<h1>" + esc(mod.title) + "</h1>" +
        (mod.bigQuestion
          ? '<div class="big-question-box"><strong>Big Question:</strong> ' + esc(mod.bigQuestion) + "</div>"
          : "") +
        '<div class="module-hero-actions">' +
          '<button type="button" class="btn btn-primary btn-sm" data-open-lab="' + esc(mod.labId) + '">Open Paired Lab: ' + esc(mod.labTitle) + " &rarr;</button>" +
          '<button type="button" class="btn btn-sm ' + (done ? "btn-success" : "btn-soft") + '" id="toggleCompleteTop">' +
            (done ? "&#10003; Module Completed" : "Mark Module Complete") +
          "</button>" +
          '<button type="button" class="btn btn-sm" data-quiz-module="' + mod.number + '">Module ' + mod.number + " Quiz (5 Qs)</button>" +
        "</div>" +
      "</header>";

    function renderSectionCard(sec) {
      const kickerMap = {
        roadmap: "Chapter Roadmap",
        lesson: "Bite-Sized Lesson",
        myths: "Myth Busting",
        spotlight: "Real-World Case",
        cheatsheet: "Quick Review",
        selfcheck: "Active Recall",
        capstone: "Grand Synthesis",
        intro: "Overview",
        section: "Module Section",
      };
      return (
        '<section id="' + esc(sec.id) + '" class="chapter-section kind-' + esc(sec.kind) + '">' +
          '<div class="section-kicker">' + esc(kickerMap[sec.kind] || "Section") + "</div>" +
          "<h2>" + esc(sec.title) + "</h2>" +
          '<div class="prose">' + sec.html + "</div>" +
        "</section>"
      );
    }

    const nextMod = mod.number < 8 ? getModule(mod.number + 1) : null;
    const prevMod = mod.number > 1 ? getModule(mod.number - 1) : null;

    const footerHtml =
      '<footer class="module-footer">' +
        '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">' +
          '<button type="button" class="btn ' + (done ? "btn-success" : "btn-primary") + '" id="toggleCompleteBottom">' +
            (done ? "&#10003; Completed Module " + mod.number : "Mark Module " + mod.number + " Complete &#10003;") +
          "</button>" +
          '<button type="button" class="btn btn-soft" data-open-lab="' + esc(mod.labId) + '">Try Lab ' + mod.number + ": " + esc(mod.labTitle) + "</button>" +
        "</div>" +
        '<div style="display:flex;gap:8px">' +
          (prevMod ? '<button type="button" class="btn btn-sm" data-open-module="' + prevMod.number + '">&larr; Module ' + prevMod.number + "</button>" : "") +
          (nextMod ? '<button type="button" class="btn btn-sm btn-primary" data-open-module="' + nextMod.number + '">Next: Module ' + nextMod.number + " &rarr;</button>" : '<button type="button" class="btn btn-sm btn-primary" data-view="quiz">Take Full 40-Q Quiz &rarr;</button>') +
        "</div>" +
      "</footer>";

    if (isFocus && sections.length > 0) {
      const curSec = sections[stepIdx];
      const pills = sections
        .map(function (s, idx) {
          const short = s.kind === "lesson" ? "L" + (s.shortLabel.split(":")[0] || idx) : s.shortLabel.split(" ")[0];
          return (
            '<button type="button" class="step-pill' + (idx === stepIdx ? " active" : "") + '" data-focus-step="' + idx + '" title="' + esc(s.title) + '">' +
            esc(short) +
            "</button>"
          );
        })
        .join("");

      const focusNav =
        '<div class="focus-nav-footer">' +
          '<button type="button" class="btn btn-sm" id="focusPrevBtn"' + (stepIdx === 0 ? " disabled" : "") + ">&larr; Previous Part</button>" +
          '<span style="font-size:0.82rem;color:var(--text-muted)">Part ' + (stepIdx + 1) + " of " + sections.length + "</span>" +
          (stepIdx < sections.length - 1
            ? '<button type="button" class="btn btn-sm btn-primary" id="focusNextBtn">Next Part &rarr;</button>'
            : '<button type="button" class="btn btn-sm btn-soft" id="focusExitFull">View Full Chapter</button>') +
        "</div>";

      main.innerHTML =
        '<div class="module-layout focus-layout">' +
          '<div class="module-column">' +
            heroHtml +
            '<div class="focus-stepper">' +
              '<div class="focus-stepper-top">' +
                '<strong style="font-size:0.86rem">Bite-Sized Focus Mode · Part ' + (stepIdx + 1) + " of " + sections.length + "</strong>" +
                '<span style="font-size:0.78rem;color:var(--text-muted)">' + esc(curSec.shortLabel) + "</span>" +
              "</div>" +
              '<div class="focus-step-pills">' + pills + "</div>" +
            "</div>" +
            renderSectionCard(curSec) +
            focusNav +
            '<div style="margin-top:20px">' + footerHtml + "</div>" +
          "</div>" +
        "</div>";

      main.querySelectorAll("[data-focus-step]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          progress.focusSteps[mod.number] = Number(btn.getAttribute("data-focus-step"));
          saveProgress();
          renderModule(main, mod.number);
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
      });
      const prevBtn = main.querySelector("#focusPrevBtn");
      if (prevBtn) {
        prevBtn.addEventListener("click", function () {
          if (stepIdx > 0) {
            progress.focusSteps[mod.number] = stepIdx - 1;
            saveProgress();
            renderModule(main, mod.number);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        });
      }
      const nextBtn = main.querySelector("#focusNextBtn");
      if (nextBtn) {
        nextBtn.addEventListener("click", function () {
          if (stepIdx < sections.length - 1) {
            progress.focusSteps[mod.number] = stepIdx + 1;
            saveProgress();
            renderModule(main, mod.number);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        });
      }
      const exitBtn = main.querySelector("#focusExitFull");
      if (exitBtn) {
        exitBtn.addEventListener("click", function () {
          progress.readingMode = "full";
          saveProgress();
          syncTopNavActive();
          renderModule(main, mod.number);
        });
      }
    } else {
      // Full Chapter View with Sticky Right Mini-TOC
      const tocItems = sections
        .map(function (s, idx) {
          return (
            '<li><button type="button" class="toc-link' + (idx === 0 ? " active" : "") + '" data-jump-sec="' + esc(s.id) + '">' +
            esc(s.shortLabel) +
            "</button></li>"
          );
        })
        .join("");

      const mobileTocOpts = sections
        .map(function (s) {
          return '<option value="' + esc(s.id) + '">' + esc(s.shortLabel) + "</option>";
        })
        .join("");

      main.innerHTML =
        '<div class="module-layout">' +
          '<div class="module-column">' +
            heroHtml +
            '<div class="mobile-toc-bar">' +
              '<label for="mobileTocSelect" style="display:block;font-size:0.74rem;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:5px">Jump to Lesson / Section</label>' +
              '<select id="mobileTocSelect">' + mobileTocOpts + "</select>" +
            "</div>" +
            sections.map(renderSectionCard).join("") +
            footerHtml +
          "</div>" +
          '<aside class="module-toc" aria-label="In This Module">' +
            '<div class="toc-heading">In This Module</div>' +
            '<ul class="toc-list">' + tocItems + "</ul>" +
          "</aside>" +
        "</div>";

      // TOC smooth jump handlers
      main.querySelectorAll("[data-jump-sec]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const target = document.getElementById(btn.getAttribute("data-jump-sec"));
          if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      });

      const mobSel = main.querySelector("#mobileTocSelect");
      if (mobSel) {
        mobSel.addEventListener("change", function () {
          const target = document.getElementById(mobSel.value);
          if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }

      // Highlight active TOC item while scrolling
      if ("IntersectionObserver" in window && sections.length > 0) {
        tocObserver = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              if (entry.isIntersecting) {
                const id = entry.target.id;
                main.querySelectorAll(".toc-link").forEach(function (lnk) {
                  lnk.classList.toggle("active", lnk.getAttribute("data-jump-sec") === id);
                });
                if (mobSel) mobSel.value = id;
              }
            });
          },
          { rootMargin: "-15% 0px -70% 0px", threshold: 0 }
        );
        sections.forEach(function (s) {
          const el = document.getElementById(s.id);
          if (el) tocObserver.observe(el);
        });
      }
    }

    // Complete toggle buttons
    function toggleComplete() {
      const idx = progress.completedModules.indexOf(mod.number);
      if (idx === -1) progress.completedModules.push(mod.number);
      else progress.completedModules.splice(idx, 1);
      saveProgress();
      renderModule(main, mod.number);
    }

    const tTop = main.querySelector("#toggleCompleteTop");
    const tBot = main.querySelector("#toggleCompleteBottom");
    if (tTop) tTop.addEventListener("click", toggleComplete);
    if (tBot) tBot.addEventListener("click", toggleComplete);
  }

  /* ========================================================================
     VIEW 3: Interactive Labs (8 Simulators)
     ======================================================================== */
  function renderLabs(main, labId) {
    const sims = window.ECON_SIMULATORS;
    if (!sims) {
      main.innerHTML = '<div class="empty-state">Simulators failed to load.</div>';
      return;
    }

    const selected = sims.catalog.find(function (c) { return c.id === labId; }) || sims.catalog[0];
    ui.activeLab = selected.id;
    setBreadcrumb("Interactive Labs · " + selected.title);

    const tabsHtml = sims.catalog
      .map(function (c) {
        const explored = progress.exploredLabs.indexOf(c.id) !== -1;
        return (
          '<button type="button" class="lab-tab-btn' + (c.id === selected.id ? " active" : "") + '" data-lab-tab="' + esc(c.id) + '">' +
          esc(c.shortName) +
          (explored ? '<span class="lab-done-mark"> &#10003;</span>' : "") +
          "</button>"
        );
      })
      .join("");

    main.innerHTML =
      '<div class="section-heading" style="margin-top:0">' +
        "<h2>Interactive Economics Labs</h2>" +
        "<p>Hands-on visual models for every single module (100% offline SVG).</p>" +
      "</div>" +
      '<div class="labs-tabs" role="tablist">' + tabsHtml + "</div>" +
      '<div id="labMountPoint"></div>';

    const mountPoint = main.querySelector("#labMountPoint");
    sims.mount(selected.id, mountPoint, markLabExplored);

    main.querySelectorAll("[data-lab-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        renderLabs(main, btn.getAttribute("data-lab-tab"));
      });
    });
  }

  /* ========================================================================
     VIEW 4: Flashcards (Spaced Practice from Glossary)
     ======================================================================== */
  function buildFlashcardDeck(shuffle) {
    const all = data.glossary || [];
    let filtered = all.filter(function (g) {
      if (ui.fcModule !== "all" && String(g.moduleNum) !== String(ui.fcModule)) return false;
      const isM = !!progress.flashMastered[g.id];
      const isR = !!progress.flashReview[g.id];
      if (ui.fcBucket === "review") return isR;
      if (ui.fcBucket === "mastered") return isM;
      if (ui.fcBucket === "unmastered") return !isM;
      return true;
    });
    if (shuffle) {
      filtered = filtered.slice();
      for (let i = filtered.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = filtered[i];
        filtered[i] = filtered[j];
        filtered[j] = tmp;
      }
    }
    ui.fcDeck = filtered;
    if (ui.fcIdx >= ui.fcDeck.length) ui.fcIdx = 0;
    ui.fcFlipped = false;
  }

  function renderFlashcards(main) {
    setBreadcrumb("Active-Recall Flashcards");
    if (!ui.fcDeck.length && (data.glossary || []).length > 0 && ui.fcBucket === "all" && ui.fcModule === "all") {
      buildFlashcardDeck(false);
    }

    const totalTerms = (data.glossary || []).length;
    const masteredCount = Object.keys(progress.flashMastered).filter(function (k) { return progress.flashMastered[k]; }).length;
    const reviewCount = Object.keys(progress.flashReview).filter(function (k) { return progress.flashReview[k]; }).length;

    const modOpts =
      '<option value="all">All Modules</option>' +
      [1, 2, 3, 4, 5, 6, 7, 8]
        .map(function (n) {
          return '<option value="' + n + '"' + (String(ui.fcModule) === String(n) ? " selected" : "") + ">Module " + n + "</option>";
        })
        .join("");

    let stageHtml = "";
    if (totalTerms === 0) {
      stageHtml =
        '<div class="empty-state"><strong>Glossary terms are being authored!</strong><p>Once <code>glossary.md</code> is verified and bundled, 100+ flashcards will populate here automatically.</p></div>';
    } else if (ui.fcDeck.length === 0) {
      stageHtml =
        '<div class="empty-state"><strong>No flashcards match this filter!</strong><p>Switch back to "All Cards" or another module to keep practicing.</p>' +
        '<button type="button" class="btn btn-primary btn-sm" id="fcResetFilters">Show All Cards</button></div>';
    } else {
      const card = ui.fcDeck[ui.fcIdx];
      const isM = !!progress.flashMastered[card.id];
      const isR = !!progress.flashReview[card.id];
      const statusBadge = isM
        ? '<span class="pill" style="background:var(--success-soft);color:var(--success);border-color:var(--success-border)">&#10003; Got It</span>'
        : isR
        ? '<span class="pill pill-warm">Review Again</span>'
        : '<span class="pill">New Card</span>';

      stageHtml =
        '<div class="flashcard-stage">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:0.84rem;color:var(--text-secondary)">' +
            "<span>Card <strong>" + (ui.fcIdx + 1) + "</strong> of <strong>" + ui.fcDeck.length + "</strong></span>" +
            "<span>Mastered: <strong>" + masteredCount + "</strong> · Review Queue: <strong>" + reviewCount + "</strong></span>" +
          "</div>" +
          '<div class="flashcard-scene">' +
            '<div class="flashcard-card' + (ui.fcFlipped ? " flipped" : "") + '" id="fcCard" tabindex="0" role="button" aria-label="Flip flashcard">' +
              '<div class="flashcard-face flashcard-front">' +
                '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px">' +
                  '<span class="pill pill-accent">' + esc(card.moduleLabel) + "</span>" +
                  statusBadge +
                "</div>" +
                '<div class="fc-term">' + esc(card.term) + "</div>" +
                '<div class="fc-hint">Click card or press <strong>Space</strong> to reveal meaning &amp; example</div>' +
              "</div>" +
              '<div class="flashcard-face flashcard-back">' +
                '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px">' +
                  '<span class="pill pill-accent">' + esc(card.term) + "</span>" +
                  '<span class="pill">' + esc(card.moduleLabel) + "</span>" +
                "</div>" +
                '<div class="fc-meaning">' + (card.meaningHtml || esc(card.meaning)) + "</div>" +
                (card.example
                  ? '<div class="fc-example"><strong>Example:</strong> ' + (card.exampleHtml || esc(card.example)) + "</div>"
                  : "") +
              "</div>" +
            "</div>" +
          "</div>" +
          '<div class="flashcard-actions">' +
            '<button type="button" class="btn btn-sm" id="fcPrev">&larr; Prev</button>' +
            '<button type="button" class="btn btn-warm" id="fcReviewBtn">Review Again</button>' +
            '<button type="button" class="btn btn-soft" id="fcFlipBtn">Flip Card</button>' +
            '<button type="button" class="btn btn-success" id="fcGotItBtn">Got It &#10003;</button>' +
            '<button type="button" class="btn btn-sm" id="fcNext">Next &rarr;</button>' +
          "</div>" +
        "</div>";
    }

    main.innerHTML =
      '<div class="section-heading" style="margin-top:0">' +
        "<h2>Active-Recall Flashcards</h2>" +
        "<p>Powered directly from the Master Glossary. Sort cards into Got It vs. Review Again.</p>" +
      "</div>" +
      '<div class="tool-toolbar">' +
        '<div class="filter-row">' +
          '<select class="filter-select" id="fcModSel" aria-label="Filter by module">' + modOpts + "</select>" +
          '<select class="filter-select" id="fcBucketSel" aria-label="Filter by practice bucket">' +
            '<option value="all"' + (ui.fcBucket === "all" ? " selected" : "") + ">All Cards</option>" +
            '<option value="unmastered"' + (ui.fcBucket === "unmastered" ? " selected" : "") + ">Still Learning</option>" +
            '<option value="review"' + (ui.fcBucket === "review" ? " selected" : "") + ">Review Again (" + reviewCount + ")</option>" +
            '<option value="mastered"' + (ui.fcBucket === "mastered" ? " selected" : "") + ">Mastered (" + masteredCount + ")</option>" +
          "</select>" +
        "</div>" +
        '<div class="filter-row">' +
          '<button type="button" class="btn btn-sm" id="fcShuffleBtn">Shuffle Deck</button>' +
        "</div>" +
      "</div>" +
      stageHtml;

    const modSel = main.querySelector("#fcModSel");
    const bucketSel = main.querySelector("#fcBucketSel");
    if (modSel) {
      modSel.addEventListener("change", function () {
        ui.fcModule = modSel.value;
        ui.fcIdx = 0;
        buildFlashcardDeck(false);
        renderFlashcards(main);
      });
    }
    if (bucketSel) {
      bucketSel.addEventListener("change", function () {
        ui.fcBucket = bucketSel.value;
        ui.fcIdx = 0;
        buildFlashcardDeck(false);
        renderFlashcards(main);
      });
    }
    const shufBtn = main.querySelector("#fcShuffleBtn");
    if (shufBtn) {
      shufBtn.addEventListener("click", function () {
        ui.fcIdx = 0;
        buildFlashcardDeck(true);
        renderFlashcards(main);
      });
    }
    const resetFilters = main.querySelector("#fcResetFilters");
    if (resetFilters) {
      resetFilters.addEventListener("click", function () {
        ui.fcModule = "all";
        ui.fcBucket = "all";
        buildFlashcardDeck(false);
        renderFlashcards(main);
      });
    }

    const cardEl = main.querySelector("#fcCard");
    function toggleFlip() {
      ui.fcFlipped = !ui.fcFlipped;
      if (cardEl) cardEl.classList.toggle("flipped", ui.fcFlipped);
    }
    if (cardEl) {
      cardEl.addEventListener("click", toggleFlip);
    }
    const flipBtn = main.querySelector("#fcFlipBtn");
    if (flipBtn) flipBtn.addEventListener("click", toggleFlip);

    function stepCard(delta) {
      if (!ui.fcDeck.length) return;
      ui.fcIdx = (ui.fcIdx + delta + ui.fcDeck.length) % ui.fcDeck.length;
      ui.fcFlipped = false;
      renderFlashcards(main);
    }

    const prevBtn = main.querySelector("#fcPrev");
    const nextBtn = main.querySelector("#fcNext");
    if (prevBtn) prevBtn.addEventListener("click", function () { stepCard(-1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { stepCard(1); });

    const gotBtn = main.querySelector("#fcGotItBtn");
    if (gotBtn) {
      gotBtn.addEventListener("click", function () {
        const cur = ui.fcDeck[ui.fcIdx];
        if (!cur) return;
        progress.flashMastered[cur.id] = true;
        delete progress.flashReview[cur.id];
        saveProgress();
        if (ui.fcBucket === "review" || ui.fcBucket === "unmastered") {
          buildFlashcardDeck(false);
        } else {
          ui.fcIdx = (ui.fcIdx + 1) % ui.fcDeck.length;
          ui.fcFlipped = false;
        }
        renderFlashcards(main);
      });
    }

    const revBtn = main.querySelector("#fcReviewBtn");
    if (revBtn) {
      revBtn.addEventListener("click", function () {
        const cur = ui.fcDeck[ui.fcIdx];
        if (!cur) return;
        progress.flashReview[cur.id] = true;
        delete progress.flashMastered[cur.id];
        saveProgress();
        if (ui.fcBucket === "mastered") {
          buildFlashcardDeck(false);
        } else {
          ui.fcIdx = (ui.fcIdx + 1) % ui.fcDeck.length;
          ui.fcFlipped = false;
        }
        renderFlashcards(main);
      });
    }
  }

  /* ========================================================================
     VIEW 5: Mastery Quiz (40 Questions — 5 per Module)
     ======================================================================== */
  function getFilteredQuestions() {
    if (ui.quizFilter === "all") return QUIZ_BANK;
    if (ui.quizFilter === "missed") {
      return QUIZ_BANK.filter(function (q) {
        return progress.quizAnswers[q.id] !== undefined && progress.quizAnswers[q.id] !== q.answer;
      });
    }
    const mNum = Number(ui.quizFilter);
    return QUIZ_BANK.filter(function (q) { return q.module === mNum; });
  }

  function renderQuiz(main) {
    setBreadcrumb("Mastery Quiz (40 Questions)");
    const qs = getFilteredQuestions();
    if (ui.quizIdx >= qs.length) ui.quizIdx = 0;

    const answeredTotal = Object.keys(progress.quizAnswers).length;
    const correctTotal = countCorrectQuiz();
    const missedTotal = QUIZ_BANK.filter(function (q) {
      return progress.quizAnswers[q.id] !== undefined && progress.quizAnswers[q.id] !== q.answer;
    }).length;

    const filterOpts =
      '<option value="all"' + (ui.quizFilter === "all" ? " selected" : "") + ">All 40 Questions</option>" +
      '<option value="missed"' + (ui.quizFilter === "missed" ? " selected" : "") + ">Review Missed (" + missedTotal + ")</option>" +
      [1, 2, 3, 4, 5, 6, 7, 8]
        .map(function (n) {
          return '<option value="' + n + '"' + (String(ui.quizFilter) === String(n) ? " selected" : "") + ">Module " + n + " Only (5 Qs)</option>";
        })
        .join("");

    let bodyHtml = "";
    if (qs.length === 0) {
      bodyHtml =
        '<div class="empty-state"><strong>Zero missed questions to review!</strong>' +
        '<p>You haven\'t missed any answered questions yet. Keep testing yourself across all 8 modules!</p>' +
        '<button type="button" class="btn btn-primary btn-sm" id="qShowAllBtn">Back to All 40 Questions</button></div>';
    } else {
      const q = qs[ui.quizIdx];
      const chosen = progress.quizAnswers[q.id];
      const answered = chosen !== undefined;
      const letters = ["A", "B", "C", "D"];

      const optsHtml = q.options
        .map(function (opt, idx) {
          let cls = "quiz-opt-btn";
          if (answered) {
            if (idx === q.answer) cls += " correct";
            else if (idx === chosen) cls += " wrong";
          }
          return (
            '<button type="button" class="' + cls + '" data-q-opt="' + idx + '"' + (answered ? " disabled" : "") + ">" +
              '<span class="opt-letter">' + letters[idx] + "</span>" +
              "<span>" + esc(opt) + "</span>" +
            "</button>"
          );
        })
        .join("");

      const expHtml = answered
        ? '<div class="quiz-explanation ' + (chosen === q.answer ? "is-right" : "is-wrong") + '">' +
          "<strong>" + (chosen === q.answer ? "Correct! " : "Not quite — ") + "</strong>" +
          esc(q.explain) +
          "</div>"
        : "";

      bodyHtml =
        '<div class="quiz-card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">' +
            '<span class="pill pill-accent">Module ' + q.module + " · Question " + (ui.quizIdx + 1) + " of " + qs.length + "</span>" +
            '<span class="pill">Overall Score: ' + correctTotal + " / " + answeredTotal + " answered</span>" +
          "</div>" +
          '<div class="quiz-q-text">' + esc(q.q) + "</div>" +
          '<div class="quiz-options">' + optsHtml + "</div>" +
          expHtml +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:20px;gap:10px">' +
            '<button type="button" class="btn btn-sm" id="qPrevBtn"' + (ui.quizIdx === 0 ? " disabled" : "") + ">&larr; Previous</button>" +
            (answered
              ? '<button type="button" class="btn btn-sm btn-soft" id="qRetryOneBtn">Retry Question</button>'
              : '<span style="font-size:0.8rem;color:var(--text-muted)">Pick an answer for instant feedback</span>') +
            '<button type="button" class="btn btn-sm btn-primary" id="qNextBtn"' + (ui.quizIdx >= qs.length - 1 ? " disabled" : "") + ">Next &rarr;</button>" +
          "</div>" +
        "</div>";
    }

    // Score breakdown by module
    const breakdownHtml = [1, 2, 3, 4, 5, 6, 7, 8]
      .map(function (mNum) {
        const mQs = QUIZ_BANK.filter(function (q) { return q.module === mNum; });
        const mRight = mQs.filter(function (q) { return progress.quizAnswers[q.id] === q.answer; }).length;
        return (
          '<button type="button" class="q-mod-box" style="text-align:left;cursor:pointer" data-quiz-module="' + mNum + '">' +
            '<div style="font-weight:700;color:var(--accent)">Module ' + mNum + "</div>" +
            '<div style="font-family:var(--font-mono);font-weight:700;font-size:0.95rem">' + mRight + " / " + mQs.length + "</div>" +
          "</button>"
        );
      })
      .join("");

    // Completion banner if all questions in current set are answered (skip for "missed" filter)
    const setAnswered = qs.filter(function (q) { return progress.quizAnswers[q.id] !== undefined; }).length;
    const setRight = qs.filter(function (q) { return progress.quizAnswers[q.id] === q.answer; }).length;
    let setDoneBanner = "";
    if (ui.quizFilter === "missed" && qs.length > 0) {
      setDoneBanner =
        '<div class="insight-banner" style="margin-bottom:16px">' +
        "<strong>Reviewing Missed Questions (" + qs.length + "):</strong> Read the explanation below, then click <strong>Retry Question</strong> to master it and clear it from this queue." +
        "</div>";
    } else if (ui.quizFilter !== "missed" && qs.length > 0 && setAnswered === qs.length) {
      setDoneBanner =
        '<div class="insight-banner ' + (setRight === qs.length ? "success" : "warn") + '" style="margin-bottom:16px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px">' +
          "<span><strong>Set Complete!</strong> You scored <strong>" + setRight + " / " + qs.length + " (" + Math.round((setRight / qs.length) * 100) + "%)</strong> in this set.</span>" +
          (setRight < qs.length
            ? '<button type="button" class="btn btn-sm btn-primary" id="qJumpMissedBtn">Review Missed Questions</button>'
            : '<span class="pill pill-accent">Perfect Score!</span>') +
        "</div>";
    }

    main.innerHTML =
      '<div class="quiz-wrap">' +
        '<div class="section-heading" style="margin-top:0">' +
          "<h2>Economics Mastery Quiz</h2>" +
          "<p>40 concept-first questions (5 per module) with plain-English explanations.</p>" +
        "</div>" +
        '<div class="tool-toolbar">' +
          '<div class="filter-row">' +
            '<select class="filter-select" id="quizFilterSel" aria-label="Filter quiz questions">' + filterOpts + "</select>" +
          "</div>" +
          '<div class="filter-row">' +
            '<button type="button" class="btn btn-sm" id="quizResetBtn">Reset All Quiz Answers</button>' +
          "</div>" +
        "</div>" +
        setDoneBanner +
        bodyHtml +
        '<div class="section-heading" style="margin-top:24px"><h2 style="font-size:1.1rem">Score by Module (Click to Practice)</h2></div>' +
        '<div class="quiz-mod-breakdown">' + breakdownHtml + "</div>" +
      "</div>";

    const jumpMissed = main.querySelector("#qJumpMissedBtn");
    if (jumpMissed) {
      jumpMissed.addEventListener("click", function () {
        ui.quizFilter = "missed";
        ui.quizIdx = 0;
        renderQuiz(main);
      });
    }

    const sel = main.querySelector("#quizFilterSel");
    if (sel) {
      sel.addEventListener("change", function () {
        ui.quizFilter = sel.value;
        ui.quizIdx = 0;
        renderQuiz(main);
      });
    }
    const showAll = main.querySelector("#qShowAllBtn");
    if (showAll) {
      showAll.addEventListener("click", function () {
        ui.quizFilter = "all";
        ui.quizIdx = 0;
        renderQuiz(main);
      });
    }
    const resetBtn = main.querySelector("#quizResetBtn");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        if (Object.keys(progress.quizAnswers).length === 0) return;
        progress.quizAnswers = {};
        ui.quizIdx = 0;
        saveProgress();
        renderQuiz(main);
      });
    }

    main.querySelectorAll("[data-q-opt]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const q = qs[ui.quizIdx];
        if (!q) return;
        progress.quizAnswers[q.id] = Number(btn.getAttribute("data-q-opt"));
        saveProgress();
        renderQuiz(main);
      });
    });

    const retryOne = main.querySelector("#qRetryOneBtn");
    if (retryOne) {
      retryOne.addEventListener("click", function () {
        const q = qs[ui.quizIdx];
        if (!q) return;
        delete progress.quizAnswers[q.id];
        saveProgress();
        renderQuiz(main);
      });
    }
    const prevBtn = main.querySelector("#qPrevBtn");
    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        if (ui.quizIdx > 0) { ui.quizIdx -= 1; renderQuiz(main); }
      });
    }
    const nextBtn = main.querySelector("#qNextBtn");
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        if (ui.quizIdx < qs.length - 1) { ui.quizIdx += 1; renderQuiz(main); }
      });
    }
  }

  /* ========================================================================
     VIEW 6: Searchable Glossary (Instant Search + A-Z Jump Bar + Module Filter)
     ======================================================================== */
  function renderGlossary(main) {
    setBreadcrumb("Searchable Economics Glossary");
    const all = data.glossary || [];
    const q = ui.glQuery.trim().toLowerCase();

    // Filter by search + module first so A-Z bar accurately shows available letters
    const baseFiltered = all.filter(function (g) {
      if (ui.glModule !== "all" && String(g.moduleNum) !== String(ui.glModule)) return false;
      if (q) {
        const hay = (g.term + " " + g.meaning + " " + g.example + " " + g.moduleLabel).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    const letterCounts = {};
    baseFiltered.forEach(function (g) {
      letterCounts[g.letter] = (letterCounts[g.letter] || 0) + 1;
    });

    const visible =
      ui.glLetter === "ALL"
        ? baseFiltered
        : baseFiltered.filter(function (g) { return g.letter === ui.glLetter; });

    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    const azHtml =
      '<button type="button" class="az-btn' + (ui.glLetter === "ALL" ? " active" : "") + '" data-az="ALL" style="padding:0 9px">All</button>' +
      alphabet
        .map(function (ch) {
          const cnt = letterCounts[ch] || 0;
          return (
            '<button type="button" class="az-btn' + (ui.glLetter === ch ? " active" : "") + '" data-az="' + ch + '"' + (cnt === 0 ? " disabled" : "") + ">" +
            ch +
            "</button>"
          );
        })
        .join("");

    const modOpts =
      '<option value="all">All Modules</option>' +
      [1, 2, 3, 4, 5, 6, 7, 8]
        .map(function (n) {
          return '<option value="' + n + '"' + (String(ui.glModule) === String(n) ? " selected" : "") + ">Module " + n + "</option>";
        })
        .join("");

    let gridHtml = "";
    if (all.length === 0) {
      gridHtml =
        '<div class="empty-state"><strong>Master Glossary is being compiled!</strong><p>Once <code>glossary.md</code> is verified and bundled, 100+ searchable economics terms will appear here.</p></div>';
    } else if (visible.length === 0) {
      gridHtml =
        '<div class="empty-state"><strong>No matching terms found.</strong><p>Try clearing your search box or selecting "All" letters.</p></div>';
    } else {
      gridHtml =
        '<div class="glossary-grid">' +
        visible
          .map(function (g) {
            return (
              '<article class="glossary-card">' +
                '<div class="glossary-card-head">' +
                  '<h3 class="glossary-term">' + esc(g.term) + "</h3>" +
                  (g.moduleNum
                    ? '<button type="button" class="pill pill-accent" style="cursor:pointer" data-open-module="' + g.moduleNum + '">' + esc(g.moduleLabel) + "</button>"
                    : '<span class="pill">' + esc(g.moduleLabel) + "</span>") +
                "</div>" +
                '<p class="glossary-meaning">' + (g.meaningHtml || esc(g.meaning)) + "</p>" +
                (g.example
                  ? '<p class="glossary-example"><strong>Example:</strong> ' + (g.exampleHtml || esc(g.example)) + "</p>"
                  : "") +
              "</article>"
            );
          })
          .join("") +
        "</div>";
    }

    main.innerHTML =
      '<div class="section-heading" style="margin-top:0">' +
        "<h2>Master Economics Glossary</h2>" +
        '<p id="glCountLabel">Showing ' + visible.length + " of " + all.length + " plain-English terms.</p>" +
      "</div>" +
      '<div class="tool-toolbar">' +
        '<input type="search" id="glSearchInput" class="search-input" placeholder="Search any term, meaning, or example (e.g. elasticity, GDP, Nash)..." value="' + esc(ui.glQuery) + '" />' +
        '<select id="glModSelect" class="filter-select" aria-label="Filter glossary by module">' + modOpts + "</select>" +
      "</div>" +
      '<div class="az-bar" id="glAzBar" role="navigation" aria-label="Alphabetical Jump Bar">' + azHtml + "</div>" +
      '<div id="glResults">' + gridHtml + "</div>";

    function updateGlossaryDynamic() {
      const q2 = ui.glQuery.trim().toLowerCase();
      const base2 = all.filter(function (g) {
        if (ui.glModule !== "all" && String(g.moduleNum) !== String(ui.glModule)) return false;
        if (q2) {
          const hay = (g.term + " " + g.meaning + " " + g.example + " " + g.moduleLabel).toLowerCase();
          if (hay.indexOf(q2) === -1) return false;
        }
        return true;
      });
      const lCounts = {};
      base2.forEach(function (g) { lCounts[g.letter] = (lCounts[g.letter] || 0) + 1; });
      const vis2 = ui.glLetter === "ALL" ? base2 : base2.filter(function (g) { return g.letter === ui.glLetter; });

      const cntEl = main.querySelector("#glCountLabel");
      if (cntEl) cntEl.textContent = "Showing " + vis2.length + " of " + all.length + " plain-English terms.";

      const azBar = main.querySelector("#glAzBar");
      if (azBar) {
        azBar.innerHTML =
          '<button type="button" class="az-btn' + (ui.glLetter === "ALL" ? " active" : "") + '" data-az="ALL" style="padding:0 9px">All</button>' +
          alphabet
            .map(function (ch) {
              const cnt = lCounts[ch] || 0;
              return '<button type="button" class="az-btn' + (ui.glLetter === ch ? " active" : "") + '" data-az="' + ch + '"' + (cnt === 0 ? " disabled" : "") + ">" + ch + "</button>";
            })
            .join("");
        azBar.querySelectorAll("[data-az]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            ui.glLetter = btn.getAttribute("data-az");
            updateGlossaryDynamic();
          });
        });
      }

      const resEl = main.querySelector("#glResults");
      if (resEl) {
        if (all.length === 0) {
          resEl.innerHTML = '<div class="empty-state"><strong>Master Glossary is being compiled!</strong></div>';
        } else if (vis2.length === 0) {
          resEl.innerHTML = '<div class="empty-state"><strong>No matching terms found.</strong><p>Try clearing your search box or selecting "All" letters.</p></div>';
        } else {
          resEl.innerHTML =
            '<div class="glossary-grid">' +
            vis2
              .map(function (g) {
                return (
                  '<article class="glossary-card">' +
                    '<div class="glossary-card-head">' +
                      '<h3 class="glossary-term">' + esc(g.term) + "</h3>" +
                      (g.moduleNum
                        ? '<button type="button" class="pill pill-accent" style="cursor:pointer" data-open-module="' + g.moduleNum + '">' + esc(g.moduleLabel) + "</button>"
                        : '<span class="pill">' + esc(g.moduleLabel) + "</span>") +
                    "</div>" +
                    '<p class="glossary-meaning">' + (g.meaningHtml || esc(g.meaning)) + "</p>" +
                    (g.example
                      ? '<p class="glossary-example"><strong>Example:</strong> ' + (g.exampleHtml || esc(g.example)) + "</p>"
                      : "") +
                  "</article>"
                );
              })
              .join("") +
            "</div>";
        }
      }
    }

    const searchIn = main.querySelector("#glSearchInput");
    if (searchIn) {
      searchIn.addEventListener("input", function () {
        ui.glQuery = searchIn.value;
        ui.glLetter = "ALL";
        updateGlossaryDynamic();
      });
    }

    const modSel = main.querySelector("#glModSelect");
    if (modSel) {
      modSel.addEventListener("change", function () {
        ui.glModule = modSel.value;
        ui.glLetter = "ALL";
        updateGlossaryDynamic();
      });
    }

    main.querySelectorAll("[data-az]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ui.glLetter = btn.getAttribute("data-az");
        updateGlossaryDynamic();
      });
    });
  }

  /* ========================================================================
     Theme, Font Size, & Global Event Delegation
     ======================================================================== */
  function syncThemeIcons() {
    const theme = document.documentElement.getAttribute("data-theme") || "light";
    const isDark = theme === "dark";
    const iconHtml = isDark ? SUN_SVG : MOON_SVG;
    const tIcon = document.getElementById("themeIcon");
    const topIcon = document.getElementById("topThemeIcon");
    const tLbl = document.getElementById("themeLabel");
    if (tIcon) tIcon.innerHTML = iconHtml;
    if (topIcon) topIcon.innerHTML = iconHtml;
    if (tLbl) tLbl.textContent = isDark ? "Light Mode" : "Dark Mode";
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute("data-theme") || "light";
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("econ_ryan_theme", next); } catch (e) {}
    syncThemeIcons();
  }

  function syncFontSizeLabel() {
    const cur = document.documentElement.getAttribute("data-font-size") || "normal";
    const lbl = document.getElementById("fontSizeLabel");
    if (lbl) lbl.textContent = cur === "large" ? "A-" : "A+";
  }

  function toggleFontSize() {
    const cur = document.documentElement.getAttribute("data-font-size") || "normal";
    const next = cur === "large" ? "normal" : "large";
    document.documentElement.setAttribute("data-font-size", next);
    try { localStorage.setItem("econ_ryan_fontsize", next); } catch (e) {}
    syncFontSizeLabel();
  }

  function init() {
    syncThemeIcons();
    syncFontSizeLabel();
    updateMasteryUI();

    document.getElementById("themeToggleBtn").addEventListener("click", toggleTheme);
    document.getElementById("topThemeBtn").addEventListener("click", toggleTheme);
    document.getElementById("fontSizeBtn").addEventListener("click", toggleFontSize);

    document.getElementById("openSidebarBtn").addEventListener("click", function () {
      document.getElementById("sidebar").classList.add("open");
      document.getElementById("sidebarBackdrop").classList.add("open");
    });
    document.getElementById("closeSidebarBtn").addEventListener("click", closeMobileSidebar);
    document.getElementById("sidebarBackdrop").addEventListener("click", closeMobileSidebar);

    // Reading mode toggle in topbar
    document.querySelectorAll("[data-reading-mode]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        progress.readingMode = btn.getAttribute("data-reading-mode");
        saveProgress();
        syncTopNavActive();
        if (ui.view === "module") {
          renderModule(document.getElementById("mainContent"), ui.activeModule);
        }
      });
    });

    // Global click delegation for navigation triggers anywhere in the app
    document.addEventListener("click", function (e) {
      const viewBtn = e.target.closest("[data-view]");
      if (viewBtn) {
        navigate(viewBtn.getAttribute("data-view"));
        return;
      }
      const modBtn = e.target.closest("[data-open-module], [data-jump-module], [data-module-link]");
      if (modBtn) {
        e.preventDefault();
        const mNum = modBtn.getAttribute("data-open-module") || modBtn.getAttribute("data-jump-module") || modBtn.getAttribute("data-module-link");
        navigate("module", Number(mNum));
        return;
      }
      const navLink = e.target.closest("[data-nav-link]");
      if (navLink) {
        e.preventDefault();
        navigate(navLink.getAttribute("data-nav-link"));
        return;
      }
      const labBtn = e.target.closest("[data-open-lab]");
      if (labBtn) {
        navigate("labs", labBtn.getAttribute("data-open-lab"));
        return;
      }
      const quizModBtn = e.target.closest("[data-quiz-module]");
      if (quizModBtn) {
        ui.quizFilter = String(quizModBtn.getAttribute("data-quiz-module"));
        ui.quizIdx = 0;
        navigate("quiz");
      }
    });

    // Flashcard keyboard shortcuts (Space flip, Arrows navigate)
    document.addEventListener("keydown", function (e) {
      if (ui.view !== "flashcards") return;
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.code === "Space") {
        e.preventDefault();
        const flip = document.getElementById("fcFlipBtn");
        if (flip) flip.click();
      } else if (e.key === "ArrowRight") {
        const nxt = document.getElementById("fcNext");
        if (nxt) nxt.click();
      } else if (e.key === "ArrowLeft") {
        const prv = document.getElementById("fcPrev");
        if (prv) prv.click();
      }
    });

    navigate("home");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
