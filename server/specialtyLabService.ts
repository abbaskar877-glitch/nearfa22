import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDefaultSpecialtyLabPayload,
  CLINICAL_LAB_MARKERS,
  INFUSION_BANNER_BASE,
  LAB_RANGES,
  MEDICAL_CASES,
  MEDICAL_FORMULAS,
  type SpecialtyLabPayload,
} from "../src/lib/specialtyLabsData.ts";
import { isBritishLang, toBritishEnglishText } from "./britishEnglish.ts";
import { readJsonCompressed, writeJsonCompressed } from "./compressedFs.ts";
import {
  isTargetForeignLang,
  normalizeTargetLang,
  translateUniqueStrings,
} from "./targetLangService.ts";
import {
  isArabicScriptUi,
  localizeMeaningListAsync,
  localizePronForUiLang,
  normalizeUiLang,
} from "./uiContentLocalizer.ts";
import { loadUiBundle, translateUiBatch } from "./uiTranslateService.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LAB_CACHE_DIR = path.join(__dirname, "..", "data", "ui-i18n", "specialty-labs");
const ARABIC_CHAR_RE = /[\u0600-\u06FF]/;

const memLabCache = new Map<string, SpecialtyLabPayload>();
const pendingLabJobs = new Map<string, Promise<SpecialtyLabPayload>>();

async function translateArabicBatchMap(
  texts: string[],
  cleanUi: string,
): Promise<Record<string, string>> {
  const bLang = cleanUi === "zh-tw" || cleanUi === "zh-hant" ? "zh" : cleanUi.split("-")[0] || "ar";
  const bundle = loadUiBundle(bLang);
  const out: Record<string, string> = {};
  const missing: string[] = [];

  for (const raw of texts) {
    const clean = raw.trim();
    if (!clean) continue;
    const hit = bundle[clean] || bundle[raw];
    if (hit) {
      out[raw] = hit;
      out[clean] = hit;
    } else if (ARABIC_CHAR_RE.test(clean)) {
      missing.push(clean);
    } else {
      out[raw] = raw;
      out[clean] = clean;
    }
  }

  const uniqueMissing = Array.from(new Set(missing));
  if (uniqueMissing.length > 0) {
    const chunks: string[][] = [];
    for (let i = 0; i < uniqueMissing.length; i += 60) {
      chunks.push(uniqueMissing.slice(i, i + 60));
    }
    for (let i = 0; i < chunks.length; i += 4) {
      const parts = await Promise.all(
        chunks.slice(i, i + 4).map((chunk) => translateUiBatch(cleanUi, cleanUi, chunk)),
      );
      for (const part of parts) {
        Object.assign(out, part);
      }
    }
  }
  return out;
}

export async function getLocalizedSpecialtyLab(
  rawLang: string,
  rawUiLang: string,
): Promise<SpecialtyLabPayload> {
  const cleanLang = normalizeTargetLang(rawLang || "en");
  const cleanUi = normalizeUiLang(rawUiLang || "ar");
  const cacheKey = `${cleanLang}::${cleanUi}`;

  const mem = memLabCache.get(cacheKey);
  if (mem) return mem;

  const existingJob = pendingLabJobs.get(cacheKey);
  if (existingJob) return existingJob;

  const job = (async () => {
    const diskPath = path.join(LAB_CACHE_DIR, `${cleanLang}__${cleanUi}.json`);
    const disk = readJsonCompressed<SpecialtyLabPayload>(diskPath);
    if (disk && Array.isArray(disk.markers) && Array.isArray(disk.cases)) {
      memLabCache.set(cacheKey, disk);
      return disk;
    }

    const payload = buildDefaultSpecialtyLabPayload(cleanLang, cleanUi);
    const british = isBritishLang(cleanLang);
    const foreign = isTargetForeignLang(cleanLang);

    // 1) Localize all target-language medical phrases & terms into `cleanLang`
    const enTargetTexts: string[] = [
      ...CLINICAL_LAB_MARKERS.map((m) => m.en),
      ...CLINICAL_LAB_MARKERS.map((m) => m.phraseEn),
      ...MEDICAL_CASES.map((c) => c.keyPhraseEn),
      ...MEDICAL_FORMULAS.map((f) => f.en),
      INFUSION_BANNER_BASE.phraseEn,
    ];

    const withTimeout = <T>(p: Promise<T>, ms: number, fallback: T): Promise<T> =>
      Promise.race([
        p,
        new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms)),
      ]);

    const targetPairMap = foreign
      ? await withTimeout(
          translateUniqueStrings(enTargetTexts, cleanLang, { chunkSize: 30, concurrency: 3 }),
          15000,
          null,
        )
      : null;

    const resolveTarget = (enText: string): { text: string; pron: string } => {
      if (foreign && targetPairMap) {
        const hit = targetPairMap.get(enText);
        const target = hit?.text || enText;
        const pron = localizePronForUiLang(hit?.pron || "", target, cleanLang, cleanUi);
        return { text: target, pron };
      }
      const adjusted = british ? toBritishEnglishText(enText) : enText;
      const pron = localizePronForUiLang("", adjusted, cleanLang, cleanUi);
      return { text: adjusted, pron };
    };

    payload.markers = payload.markers.map((m) => {
      const nameHit = resolveTarget(m.en);
      const phraseHit = resolveTarget(m.phraseEn);
      return {
        ...m,
        targetName: nameHit.text,
        pron: nameHit.pron,
        targetPhrase: phraseHit.text,
        phrasePron: phraseHit.pron,
      };
    });

    payload.cases = payload.cases.map((c) => {
      const kp = resolveTarget(c.keyPhraseEn);
      return {
        ...c,
        targetKeyPhrase: kp.text,
        keyPhrasePron: kp.pron,
      };
    });

    payload.formulas = payload.formulas.map((f) => {
      const nm = resolveTarget(f.en);
      return {
        ...f,
        targetName: nm.text,
        pron: nm.pron,
      };
    });

    const bannerTarget = resolveTarget(INFUSION_BANNER_BASE.phraseEn);
    payload.infusionBanner = {
      ...payload.infusionBanner,
      targetPhrase: bannerTarget.text,
      pron: bannerTarget.pron,
    };

    // 2) Localize all UI explanations/scenarios/labels into `cleanUi`
    if (cleanUi !== "ar") {
      const arabicUi = isArabicScriptUi(cleanUi);

      // Pair English keys with Arabic labels for crisp clinical meanings
      const pairedEntries = [
        ...CLINICAL_LAB_MARKERS.map((m) => ({ enKey: m.en, arabic: m.ar })),
        ...MEDICAL_CASES.map((c) => ({ enKey: c.keyPhraseEn, arabic: c.keyPhraseAr })),
        ...MEDICAL_FORMULAS.map((f) => ({ enKey: f.en, arabic: f.nameAr })),
        { enKey: INFUSION_BANNER_BASE.phraseEn, arabic: INFUSION_BANNER_BASE.meaningAr },
      ];

      const arOnlyTexts: string[] = [];
      for (const m of CLINICAL_LAB_MARKERS) {
        arOnlyTexts.push(m.highMeaningAr, m.lowMeaningAr);
      }
      for (const r of LAB_RANGES) {
        arOnlyTexts.push(r.ar, r.lowAr, r.highAr);
      }
      for (const c of MEDICAL_CASES) {
        arOnlyTexts.push(c.titleAr, c.scenarioAr, c.explanationAr, c.keyPhraseAr, ...c.options);
      }
      for (const f of MEDICAL_FORMULAS) {
        arOnlyTexts.push(f.noteAr);
      }
      arOnlyTexts.push(INFUSION_BANNER_BASE.meaningAr);

      const [pairedOut, batchMap] = await withTimeout(
        Promise.all([
          localizeMeaningListAsync(
            pairedEntries.map((e) => ({
              enKey: ARABIC_CHAR_RE.test(e.enKey) ? undefined : e.enKey,
              arabic: e.arabic,
            })),
            cleanUi,
          ),
          translateArabicBatchMap(arOnlyTexts, cleanUi),
        ]),
        15000,
        [[] as string[], {} as Record<string, string>],
      );

      const pickUi = (rawAr: string, fallbackEn?: string): string => {
        const hit = batchMap[rawAr] || batchMap[rawAr.trim()];
        if (hit && (arabicUi || !ARABIC_CHAR_RE.test(hit))) return hit;
        return !arabicUi && fallbackEn ? fallbackEn : rawAr;
      };

      const mCount = CLINICAL_LAB_MARKERS.length;
      payload.markers = payload.markers.map((m, idx) => ({
        ...m,
        meaning: pairedOut[idx] || pickUi(m.ar, m.en),
        highMeaning: pickUi(m.highMeaningAr, m.highMeaningAr),
        lowMeaning: pickUi(m.lowMeaningAr, m.lowMeaningAr),
      }));

      payload.labRanges = payload.labRanges.map((r) => ({
        ...r,
        label: pickUi(r.ar, r.id.toUpperCase()),
        lowLabel: pickUi(r.lowAr, r.lowAr),
        highLabel: pickUi(r.highAr, r.highAr),
      }));

      const kpOffset = mCount;
      payload.cases = payload.cases.map((c, idx) => ({
        ...c,
        title: pickUi(c.titleAr, c.titleAr),
        scenario: pickUi(c.scenarioAr, c.scenarioAr),
        options: c.options.map((o) => pickUi(o, o)),
        explanation: pickUi(c.explanationAr, c.explanationAr),
        keyPhraseMeaning: pairedOut[kpOffset + idx] || pickUi(c.keyPhraseAr, c.keyPhraseEn),
      }));

      const formOffset = kpOffset + MEDICAL_CASES.length;
      payload.formulas = payload.formulas.map((f, idx) => ({
        ...f,
        name: pairedOut[formOffset + idx] || pickUi(f.nameAr, f.en),
        note: pickUi(f.noteAr, f.noteAr),
      }));

      const bannerOffset = formOffset + MEDICAL_FORMULAS.length;
      payload.infusionBanner = {
        ...payload.infusionBanner,
        meaning:
          pairedOut[bannerOffset] ||
          pickUi(INFUSION_BANNER_BASE.meaningAr, INFUSION_BANNER_BASE.phraseEn),
      };
    }

    memLabCache.set(cacheKey, payload);
    try {
      writeJsonCompressed(diskPath, payload, 6);
    } catch {
      // ignore disk errors
    }
    return payload;
  })();

  pendingLabJobs.set(cacheKey, job);
  try {
    return await job;
  } finally {
    pendingLabJobs.delete(cacheKey);
  }
}
