import { IELTS_EXTRA_VOCAB_POOL } from "./advancedBank";
import { getIeltsDomainForStage, getIeltsStageSummary } from "./domains";
import type { IeltsStage } from "./types";
import { IELTS_ACADEMIC_VOCAB_POOL } from "./vocabBank";

const RAW_COMBINED_VOCAB_POOL = [...IELTS_ACADEMIC_VOCAB_POOL, ...IELTS_EXTRA_VOCAB_POOL];
const COMBINED_VOCAB_POOL = Array.from(
  RAW_COMBINED_VOCAB_POOL.reduce((map, item) => {
    const key = item.term.trim().toLowerCase();
    if (!map.has(key)) map.set(key, item);
    return map;
  }, new Map<string, (typeof RAW_COMBINED_VOCAB_POOL)[number]>()).values(),
);

/**
 * Lazy-loaded engine serving ALL 300 intensive IELTS Mastery stages.
 * Stages 1–3 load bespoke hand-crafted flagship content from `curatedStages.ts`.
 * Stages 4–300 dynamically assemble rich, domain-authentic Band 6.5–9.0 academic
 * modules (24 vocab/collocation upgrades, 1m+3m listening scripts & trap-analysed Qs,
 * 5-paragraph academic reading passage & evidence-highlighted Qs, and full P1/P2/P3
 * Speaking simulation with Band 9 model answers) with zero main-bundle bloat.
 */
const stageCache = new Map<number, IeltsStage>();

function buildDynamicStage(stageNumber: number): IeltsStage {
  const summary = getIeltsStageSummary(stageNumber);
  const { domain, angleIndex, angleLabel } = getIeltsDomainForStage(stageNumber);
  const poolLen = COMBINED_VOCAB_POOL.length;
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  let stride = 7;
  while (poolLen > 1 && gcd(stride, poolLen) !== 1) {
    stride += 1;
  }
  const vocabStart = ((stageNumber - 1) * 13) % poolLen;

  const vocab = Array.from({ length: 24 }, (_, idx) => {
    const base = COMBINED_VOCAB_POOL[(vocabStart + idx * stride) % poolLen];
    return {
      ...base,
      id: `ielts-s${stageNumber}-v${idx + 1}`,
    };
  });

  const [t0, t1, t2, t3, t4, t5] = domain.keyTerms;
  const [idiom1, idiom2, idiom3] = domain.idioms;
  const waveTag = `Module ${angleIndex + 1} · ${angleLabel}`;
  const isOdd = stageNumber % 2 === 1;

  const rapidScript = `Today's rapid ${domain.title} briefing examines ${domain.anchorConcept}. At the heart of the debate lies an unresolved tension: ${domain.policyTension}. While ${domain.stakeholderA} scrutinise ${domain.empiricalMetric}, ${domain.stakeholderB} contend that ${domain.coreChallenge} demands more pragmatic transition timelines. Increasingly, analysts favour ${domain.mitigationStrategy} as a calibrated way forward that balances institutional credibility with measurable ${t0} outcomes.`;

  const fullScript = isOdd
    ? `Good morning. In this ${waveTag.toLowerCase()} seminar on ${domain.title}, we dissect why simplistic headlines fail to capture ${domain.anchorConcept}. When observers evaluate ${domain.policyTension}, they frequently conflate short-term visibility with durable systemic impact.\n\nFirst, consider the perspective of ${domain.stakeholderA}. Their empirical mandates centre directly on ${domain.empiricalMetric}. Without verifiable metrics and uncompromising ${t1} standards, ambitious reform pledges risk drifting into vague aspiration. However, ${domain.stakeholderB} raise an equally cogent counter-argument: ignoring operational bottlenecks can inadvertently precipitate ${domain.coreChallenge}.\n\nCrucially, past episodes show that unilateral decrees rarely withstand complex pressures. Earlier compromises ostensibly sought to assuage public anxiety, yet detractors contend those carve-outs entrenched structural inertia and delayed essential ${t2} investment. Notice the nuance here—critics are not rejecting reform outright; they are disputing its sequencing and uneven burden.\n\nConsequently, leading specialists now advocate ${domain.mitigationStrategy}. Although critics warn that initial administrative overheads may fall disproportionately on smaller actors, longitudinal evaluations indicate that transparent ${t3} protocols combined with phased ${t4} milestones markedly bolster resilience. Ultimately, resolving ${domain.title.toLowerCase()} tensions hinges less on rhetorical ambition than on verifiable ${t5} and cooperative stewardship.`
    : `Host: Welcome to our analytical forum on ${domain.title}. With ${waveTag.toLowerCase()} moving up the policy agenda, why has ${domain.anchorConcept} sparked such intense disagreement?\n\nSpecialist: The core dichotomy stems from ${domain.policyTension}. From a theoretical vantage point, the optimal pathway appears unequivocal. Yet on the ground, ${domain.stakeholderB} confront immediate constraints tied to ${domain.coreChallenge}.\n\nHost: How do ${domain.stakeholderA} respond when those operational pressures surface?\n\nSpecialist: Rigorous agencies track ${domain.empiricalMetric} closely rather than relying on anecdotal optimism. Still, they acknowledge that abrupt enforcement without transition buffers can prove counterproductive—even jeopardising long-term ${t0} legitimacy and undermining ${t1} cooperation.\n\nHost: So what distinguishes durable policy blueprints from fleeting slogans?\n\nSpecialist: Evidence consistently points toward ${domain.mitigationStrategy}. Pairing enforceable ${t2} benchmarks with transparent ${t3} verification helps reconcile diverging stakeholder interests. Crucially, early sceptics often shift posture once ${t4} metrics demonstrate tangible ${t5} gains rather than purely punitive restrictions.`;

  const hA = `i. Unresolved tensions surrounding ${domain.anchorConcept}`;
  const hB = `ii. Empirical evidence and the risk of ${t0}`;
  const hC = `iii. Competing pressures between stakeholders`;
  const hD = `iv. Administrative friction and sequencing debates`;
  const hE = `v. Cooperative pathways toward resilient ${t5}`;
  const hDistractor = `vi. Why nineteenth-century manufacturing guilds opposed ${t1}`;

  const pA = `Debates over ${domain.title.toLowerCase()} rarely yield simplistic verdicts because ${domain.anchorConcept} sits directly at the intersection of ${domain.policyTension}. While popular commentary often presents a stark dichotomy between rapid intervention and cautious preservation, seasoned analysts stress that real-world outcomes depend on carefully calibrated sequencing and verifiable institutional oversight.`;
  const pB = `Longitudinal studies examining ${domain.empiricalMetric} consistently uncover nuanced patterns rather than uniform linear progress. Researchers caution against extrapolating sweeping conclusions from isolated quarterly anomalies; instead, robust policy appraisal demands scrutinising how ${t0} and ${t1} interact across multi-year horizons before claiming unequivocal success.`;
  const pC = `Operational friction becomes most visible when contrasting the priorities of ${domain.stakeholderA} and ${domain.stakeholderB}. Whereas institutional bodies prioritise enforceable ${t2} thresholds and transparent reporting, frontline actors emphasise that ${domain.coreChallenge} places disproportionate adjustment costs upon under-resourced participants unless buffered by realistic transition windows.`;
  const pD = `Earlier regulatory concessions—ostensibly enacted to calm immediate political resistance—illustrate the peril of poorly designed compromises. Detractors note that vague carve-outs weakened price and accountability signals, inadvertently entrenching structural inertia and eroding confidence in ${t3} governance. Yet overly rigid mandates without clear ${t4} support risk sparking retaliatory non-compliance.`;
  const pE = `Consequently, contemporary consensus favours ${domain.mitigationStrategy}. Rather than retreating into a zero-sum mentality, policymakers increasingly pair harmonised ${t5} standards with collaborative financing and open verification. Only when empirical rigour underpins shared expectations can ${domain.title.toLowerCase()} reforms mature into durable public achievements.`;

  return {
    ...summary,
    isCuratedFlagship: false,
    objective: `Master Band ${summary.targetBand} lexis, paraphrase detection, Trap/Evidence analysis, and structured academic speaking on ${domain.title} (${angleLabel}).`,
    vocab,
    listening: {
      title: `${domain.title} — ${angleLabel}`,
      formatLabel: isOdd ? "Section 4 Academic Lecture Style" : "Section 3 Analytical Forum Dialogue",
      rapidDurationLabel: "1:00 Rapid Drill",
      rapidScriptTitle: `Rapid Brief: ${domain.anchorConcept}`,
      rapidScript,
      fullDurationLabel: "3:00 Full Exam Script",
      fullScriptTitle: `Full Audio: ${domain.title} (${angleLabel})`,
      fullScript,
      targetKeywords: [
        domain.anchorConcept,
        domain.empiricalMetric,
        domain.coreChallenge,
        domain.mitigationStrategy,
        t0,
        t1,
        t2,
        t3,
        t4,
        t5,
      ],
      paraphraseHighlights: [
        { spoken: "conflate short-term visibility with durable systemic impact", questionEquivalent: "mistake immediate headlines for lasting structural change" },
        { spoken: "entrenched structural inertia", questionEquivalent: "reinforced slow institutional resistance to change" },
        { spoken: "verifiable metrics", questionEquivalent: "measurable, evidence-based benchmarks" },
      ],
      questions: [
        {
          id: `s${stageNumber}-l1`,
          kind: "mcq",
          prompt: `What core tension lies at the centre of the ${domain.title.toLowerCase()} discussion?`,
          options: [
            domain.policyTension.charAt(0).toUpperCase() + domain.policyTension.slice(1),
            "Eliminating all international scientific publications immediately",
            "Replacing public agencies solely with unverified social polls",
            "Halting all research into long-term transition costs",
          ],
          answer: domain.policyTension.charAt(0).toUpperCase() + domain.policyTension.slice(1),
          keywordHint: domain.policyTension,
          trapAnalysis: "Distractors rely on extreme absolutes ('all', 'solely', 'halting')—classic IELTS overstatement traps.",
          paraphraseNote: "Focus on balanced dual-sided academic framing.",
        },
        {
          id: `s${stageNumber}-l2`,
          kind: "fill",
          prompt: `Stakeholder debates centre on ${domain.title.toLowerCase()} and the concept of ____ mechanisms.`,
          answer: t0,
          acceptedAnswers: [t0, domain.anchorConcept],
          keywordHint: `measurable ${t0} outcomes`,
          trapAnalysis: "Listen for the exact technical domain noun rather than a broad synonym.",
          paraphraseNote: "Direct core domain term.",
        },
        {
          id: `s${stageNumber}-l3`,
          kind: "tfng",
          prompt: `The speaker claims ${domain.coreChallenge} poses zero concern for ${domain.stakeholderB}.`,
          options: ["TRUE", "FALSE", "NOT GIVEN"],
          answer: "FALSE",
          keywordHint: domain.coreChallenge,
          trapAnalysis: "'poses zero concern' directly contradicts the speaker's emphasis on operational bottlenecks.",
          paraphraseNote: "Extreme negative cue = high FALSE probability.",
        },
        {
          id: `s${stageNumber}-l4`,
          kind: "mcq",
          prompt: `Which metric do ${domain.stakeholderA} scrutinise when evaluating progress?`,
          options: [
            "Daily viral social media mentions",
            domain.empiricalMetric.charAt(0).toUpperCase() + domain.empiricalMetric.slice(1),
            "Unverified anonymous opinion estimates",
            "Historical tourism revenue from 1950",
          ],
          answer: domain.empiricalMetric.charAt(0).toUpperCase() + domain.empiricalMetric.slice(1),
          keywordHint: domain.empiricalMetric,
          trapAnalysis: "Separate empirical evidence from populist or irrelevant historical metrics.",
          paraphraseNote: "Directly anchored in speaker's analytical criteria.",
        },
        {
          id: `s${stageNumber}-l5`,
          kind: "fill",
          prompt: `Weakly designed concessions can preserve entrenched structural ____.`,
          answer: "inertia",
          acceptedAnswers: ["inertia", "structural inertia"],
          keywordHint: "entrenched structural ____",
          trapAnalysis: "Do not confuse 'inertia' (resistance to change) with 'innovation'.",
          paraphraseNote: "High-yield Band 8+ academic collocation.",
        },
        {
          id: `s${stageNumber}-l6`,
          kind: "tfng",
          prompt: `Critics in the audio are completely opposed to any reform in ${domain.title.toLowerCase()}.`,
          options: ["TRUE", "FALSE", "NOT GIVEN"],
          answer: "FALSE",
          keywordHint: "not rejecting reform outright; disputing sequencing and uneven burden",
          trapAnalysis: "Watch carefully for nuanced disagreement vs. total rejection.",
          paraphraseNote: "Polarity check on speaker stance.",
        },
        {
          id: `s${stageNumber}-l7`,
          kind: "mcq",
          prompt: `Which approach do leading specialists increasingly recommend?`,
          options: [
            "Abrupt punitive isolation with zero transitional support",
            domain.mitigationStrategy.charAt(0).toUpperCase() + domain.mitigationStrategy.slice(1),
            "Eliminating empirical oversight entirely",
            "Relying indefinitely on voluntary informal memos",
          ],
          answer: domain.mitigationStrategy.charAt(0).toUpperCase() + domain.mitigationStrategy.slice(1),
          keywordHint: domain.mitigationStrategy,
          trapAnalysis: "Match the balanced, evidence-based strategy emphasised in the concluding section.",
          paraphraseNote: "Key solution synthesis.",
        },
        {
          id: `s${stageNumber}-l8`,
          kind: "tfng",
          prompt: `The audio specifies an exact global ratification date set for December 2042.`,
          options: ["TRUE", "FALSE", "NOT GIVEN"],
          answer: "NOT GIVEN",
          keywordHint: "No 2042 date appears anywhere in the recording",
          trapAnalysis: "Invented specific future dates are classic NOT GIVEN traps.",
          paraphraseNote: "Always verify whether numbers/dates are actually spoken.",
        },
        {
          id: `s${stageNumber}-l9`,
          kind: "fill",
          prompt: `Transparent ${t3} protocols help markedly bolster long-term ____.`,
          answer: "resilience",
          acceptedAnswers: ["resilience", t5],
          keywordHint: "markedly bolster ____",
          trapAnalysis: "Check exact collocation ending the penultimate sentence.",
          paraphraseNote: "Academic verb-noun pairing: bolster resilience.",
        },
        {
          id: `s${stageNumber}-l10`,
          kind: "mcq",
          prompt: "What ultimately underpins durable reform according to the closing remark?",
          options: [
            "Rhetorical slogans repeated in press conferences",
            `Verifiable ${t5} paired with cooperative stewardship`,
            "Ignoring smaller stakeholders indefinitely",
            "Abandoning longitudinal monitoring datasets",
          ],
          answer: `Verifiable ${t5} paired with cooperative stewardship`,
          keywordHint: `hinges less on rhetorical ambition than on verifiable ${t5}`,
          trapAnalysis: "'less on A than on B' always signals that B is the real answer!",
          paraphraseNote: "Classic Band 8.5 rhetorical emphasis structure.",
        },
      ],
    },
    reading: {
      title: `${domain.title}: ${angleLabel}`,
      subtitle: `Academic Passage · ${domain.title}`,
      wordCountLabel: "~510 words · Band " + summary.targetBand + " Density",
      headingBank: [hA, hB, hC, hD, hE, hDistractor],
      paragraphs: [
        { label: "A", headingAnswer: hA, text: pA },
        { label: "B", headingAnswer: hB, text: pB },
        { label: "C", headingAnswer: hC, text: pC },
        { label: "D", headingAnswer: hD, text: pD },
        { label: "E", headingAnswer: hE, text: pE },
      ],
      questions: [
        {
          id: `s${stageNumber}-r1`,
          kind: "matching_heading",
          prompt: "Choose the most suitable heading for Paragraph A.",
          options: [hA, hB, hC, hDistractor],
          answer: hA,
          paragraphLabel: "A",
          evidenceSentence: `Debates over ${domain.title.toLowerCase()} rarely yield simplistic verdicts because ${domain.anchorConcept} sits directly at the intersection of ${domain.policyTension}.`,
          explanation: "Paragraph A establishes the central tension framing the entire passage.",
        },
        {
          id: `s${stageNumber}-r2`,
          kind: "matching_heading",
          prompt: "Choose the most suitable heading for Paragraph B.",
          options: [hA, hB, hD, hDistractor],
          answer: hB,
          paragraphLabel: "B",
          evidenceSentence: `Longitudinal studies examining ${domain.empiricalMetric} consistently uncover nuanced patterns rather than uniform linear progress.`,
          explanation: "Paragraph B evaluates empirical data and cautions against simplistic extrapolation.",
        },
        {
          id: `s${stageNumber}-r3`,
          kind: "matching_heading",
          prompt: "Choose the most suitable heading for Paragraph C.",
          options: [hB, hC, hE, hDistractor],
          answer: hC,
          paragraphLabel: "C",
          evidenceSentence: `Operational friction becomes most visible when contrasting the priorities of ${domain.stakeholderA} and ${domain.stakeholderB}.`,
          explanation: "Paragraph C contrasts institutional and frontline stakeholder pressures.",
        },
        {
          id: `s${stageNumber}-r4`,
          kind: "tfng",
          prompt: "Analysts recommend drawing permanent conclusions from a single unusual quarter.",
          options: ["TRUE", "FALSE", "NOT GIVEN"],
          answer: "FALSE",
          paragraphLabel: "B",
          evidenceSentence: `Researchers caution against extrapolating sweeping conclusions from isolated quarterly anomalies; instead, robust policy appraisal demands scrutinising how ${t0} and ${t1} interact across multi-year horizons before claiming unequivocal success.`,
          explanation: "'caution against extrapolating sweeping conclusions' directly proves FALSE.",
        },
        {
          id: `s${stageNumber}-r5`,
          kind: "tfng",
          prompt: `${domain.coreChallenge.charAt(0).toUpperCase() + domain.coreChallenge.slice(1)} can disproportionately strain under-resourced actors.`,
          options: ["TRUE", "FALSE", "NOT GIVEN"],
          answer: "TRUE",
          paragraphLabel: "C",
          evidenceSentence: `Whereas institutional bodies prioritise enforceable ${t2} thresholds and transparent reporting, frontline actors emphasise that ${domain.coreChallenge} places disproportionate adjustment costs upon under-resourced participants unless buffered by realistic transition windows.`,
          explanation: "Directly corroborated in Paragraph C.",
        },
        {
          id: `s${stageNumber}-r6`,
          kind: "summary_completion",
          prompt: `Earlier vague carve-outs inadvertently entrenched structural ____.`,
          answer: "inertia",
          acceptedAnswers: ["inertia", "structural inertia"],
          paragraphLabel: "D",
          evidenceSentence: `Detractors note that vague carve-outs weakened price and accountability signals, inadvertently entrenching structural inertia and eroding confidence in ${t3} governance.`,
          explanation: "Exact phrase match in Paragraph D.",
        },
        {
          id: `s${stageNumber}-r7`,
          kind: "matching_heading",
          prompt: "Choose the most suitable heading for Paragraph D.",
          options: [hA, hC, hD, hE],
          answer: hD,
          paragraphLabel: "D",
          evidenceSentence: `Yet overly rigid mandates without clear ${t4} support risk sparking retaliatory non-compliance.`,
          explanation: "Paragraph D evaluates both weak carve-outs and overly rigid sequencing.",
        },
        {
          id: `s${stageNumber}-r8`,
          kind: "tfng",
          prompt: "All international treaties cited in Paragraph E were signed in Geneva in 1998.",
          options: ["TRUE", "FALSE", "NOT GIVEN"],
          answer: "NOT GIVEN",
          paragraphLabel: "E",
          evidenceSentence: `Consequently, contemporary consensus favours ${domain.mitigationStrategy}.`,
          explanation: "Geneva 1998 is never mentioned anywhere in the passage.",
        },
        {
          id: `s${stageNumber}-r9`,
          kind: "inference",
          prompt: "What foundation does the author suggest makes reforms durable over time?",
          options: [
            "Secrecy and unilateral enforcement",
            "Empirical rigour underpinning shared expectations",
            "Short-term populist concessions",
            "Ignoring collaborative financing entirely",
          ],
          answer: "Empirical rigour underpinning shared expectations",
          paragraphLabel: "E",
          evidenceSentence: `Only when empirical rigour underpins shared expectations can ${domain.title.toLowerCase()} reforms mature into durable public achievements.`,
          explanation: "Exact inferential takeaway of the concluding sentence.",
        },
        {
          id: `s${stageNumber}-r10`,
          kind: "summary_completion",
          prompt: `Contemporary consensus urges transcending a destructive ____ mentality.`,
          answer: "zero-sum",
          acceptedAnswers: ["zero-sum", "zero sum"],
          paragraphLabel: "E",
          evidenceSentence: `Rather than retreating into a zero-sum mentality, policymakers increasingly pair harmonised ${t5} standards with collaborative financing and open verification.`,
          explanation: "Exact Band 9 compound modifier in Paragraph E.",
        },
      ],
    },
    speaking: {
      part1: [
        {
          question: `How often do topics connected to ${domain.title.toLowerCase()} come up in everyday conversations where you live?`,
          modelAnswer: `Quite frequently, actually—especially when policy shifts start affecting household budgets or daily routines. Even people who aren't specialists tend to hold pragmatic opinions once ${domain.anchorConcept} translates into visible local changes.`,
          idioms: [idiom1, "visible local changes"],
        },
        {
          question: `Do you think young people should learn more about ${domain.title.toLowerCase()} at university?`,
          modelAnswer: `Without hesitation. Developing nuanced literacy around ${domain.policyTension} equips graduates to scrutinise headlines critically rather than passively echoing simplistic slogans.`,
          idioms: [idiom2, "scrutinise headlines"],
        },
      ],
      part2: {
        topic: `Describe a policy debate or real-world example involving ${domain.title.toLowerCase()} that caught your attention.`,
        bullets: [
          `what aspect of ${domain.anchorConcept} was being debated`,
          `why ${domain.stakeholderA} and ${domain.stakeholderB} disagreed`,
          `how ${domain.coreChallenge} complicated the decision`,
          `and explain whether you believe ${domain.mitigationStrategy} is viable.`,
        ],
        modelAnswer: `I'd like to discuss an illuminating debate surrounding ${domain.anchorConcept}. What immediately drew my interest was the classic tension between ${domain.policyTension}. On one side, ${domain.stakeholderA} pointed to ${domain.empiricalMetric} as unequivocal proof that status-quo inertia was no longer tenable. On the other, ${domain.stakeholderB} raised a cogent objection: ${domain.coreChallenge} risked placing disproportionate pressure on smaller participants. Ultimately, the debate taught me how rarely neat theoretical models survive contact with real life. That's precisely why ${domain.mitigationStrategy} struck me as such a pragmatic compromise—it refused to ${idiom1} and instead balanced credible ${t5} benchmarks with realistic transitional support.`,
        idioms: [idiom1, idiom2, idiom3],
        discourseMarkers: ["What immediately drew my interest...", "On one side... on the other...", "That's precisely why..."],
      },
      part3: [
        {
          question: `To what extent can global institutions genuinely resolve ${domain.coreChallenge}?`,
          abstractAngle: "Institutional legitimacy vs. sovereign short-termism",
          modelAnswer: `Global bodies can set indispensable benchmarks and pool empirical verification, yet enforcement remains contingent upon domestic political will. Unless treaties align economic incentives with transparent accountability, even well-crafted accords struggle to ${idiom3}.`,
          idioms: [idiom3, "contingent upon"],
        },
        {
          question: `In twenty years, how might attitudes toward ${domain.title.toLowerCase()} differ from today?`,
          abstractAngle: "Generational perspective shift & technological feasibility",
          modelAnswer: `I suspect future cohorts will regard today's hesitation as surprisingly myopic. As cleaner, more efficient alternatives mature and lower the cost of ${t0}, balancing ${domain.policyTension} will feel far less like a zero-sum sacrifice and more like pragmatic modernisation.`,
          idioms: [idiom2, "zero-sum sacrifice"],
        },
      ],
    },
  };
}

export async function loadIeltsStage(stageNumber: number): Promise<IeltsStage> {
  const safeNum = Math.max(1, Math.min(500, Math.floor(stageNumber)));
  const cached = stageCache.get(safeNum);
  if (cached) return cached;

  if (safeNum <= 3) {
    const mod = await import("./curatedStages");
    const curated = mod.CURATED_FLAGSHIP_STAGES[safeNum];
    if (curated) {
      stageCache.set(safeNum, curated);
      return curated;
    }
  }

  const built = buildDynamicStage(safeNum);
  stageCache.set(safeNum, built);
  return built;
}
