/**
 * Extends global Math interface for TC39 sumPrecise proposal.
 */
declare global {
  interface Math {
    sumPrecise?: (items: Iterable<number>) => number;
  }
}

/**
 * Ensures Node.js environment has necessary polyfills for pdfjs-dist.
 * Suppresses internal pdfjs warnings like "TypeError: Math.sumPrecise is not a function".
 */
export function initPdfPolyfills(): void {
  if (typeof Math.sumPrecise !== "function") {
    Math.sumPrecise = function (items: Iterable<number>): number {
      return Array.from(items).reduce((a, b) => a + Number(b), 0);
    };
  }
}

/**
 * Repairs common ligature gaps resulting from LaTeX PDF extraction where
 * ligatures like fi, fl, ff, ffi, ffl, ft are converted into spaces.
 */
export function repairLigatures(text: string): string {
  if (!text) return text;

  const replacements: [RegExp, string][] = [
    // --- ffi ligatures ---
    [/\be\s+cienc(y|ies)\b/gi, "efficienc$1"],
    [/\be\s+cient(ly)?\b/gi, "efficient$1"],
    [/\bsu\s+cient(ly)?\b/gi, "sufficient$1"],
    [/\bo\s+ce(s)?\b/gi, "office$1"],
    [/\bo\s+cial(ly)?\b/gi, "official$1"],
    [/\bdi\s+cult(y|ies)?\b/gi, "difficult$1"],
    [/\btra\s+c\b/gi, "traffic"],
    [/\bai\s+liat(e|ed|es|ing|ion|ions)?\b/gi, "affiliat$1"],
    [/\bco\s+e\s+cient(s)?\b/gi, "coefficient$1"],

    // --- ffl ligatures ---
    [/\ba\s+uent\b/gi, "affluent"],
    [/\ba\s+uence\b/gi, "affluence"],

    // --- fl ligatures ---
    [/\bwork\s+ow(s)?\b/gi, "workflow$1"],
    [
      /\b(work|data|cash|over|under|stack|out|in|air|re)\s+ow(s)?\b/gi,
      "$1flow$2",
    ],
    [/\bin\s+uenc(e|ed|es|ing|ial)?\b/gi, "influenc$1"],
    [/\bexibl(e|ity)?\b/gi, "flexible$1"],
    [/\bre\s+ect(ed|ing|ion|ions|ive)?\b/gi, "reflect$1"],
    [/\bcon\s+ict(s|ed|ing)?\b/gi, "conflict$1"],

    // --- fi ligatures ---
    [/\bcerti\s+(ed|cation|cations|cate|cates)\b/gi, "certifi$1"],
    [/\bpro\s+cient(ly)?\b/gi, "proficient$1"],
    [/\bpro\s+ciency\b/gi, "proficiency"],
    [/\barti\s+cial(ly)?\b/gi, "artificial$1"],
    [/\bspeci\s+(c|cally|cation|cations)\b/gi, "specifi$1"],
    [/\bsigni\s+cant(ly)?\b/gi, "significant$1"],
    [/\bpro\s+le(s)?\b/gi, "profile$1"],
    [/\bcon\s+gur(e|ed|es|ing|ation|ations)\b/gi, "configur$1"],
    [/\bde\s+n(e|ed|es|ing|ition|itions)\b/gi, "defin$1"],
    [/\bbene\s+t(s)?\b/gi, "benefit$1"],
    [/\bbene\s+cial\b/gi, "beneficial"],
    [/\bmodi\s+(y|ed|es|ing|cation|cations)\b/gi, "modifi$1"],
    [/\bveri\s+(y|ed|es|ing|cation|cations)\b/gi, "verifi$1"],
    [/\bnoti\s+(y|ed|es|ing|cation|cations)\b/gi, "notifi$1"],
    [/\bidenti\s+(y|ed|es|ing|cation|cations|er|ers)\b/gi, "identifi$1"],
    [/\bampli\s+(y|ed|es|ing|cation|cations)\b/gi, "amplifi$1"],
    [/\bsimpli\s+(y|ed|es|ing|cation|cations)\b/gi, "simplifi$1"],
    [/\bquali\s+(y|ed|es|ing|cation|cations)\b/gi, "qualifi$1"],
    [/\bquanti\s+(y|ed|es|ing|cation|cations)\b/gi, "quantifi$1"],
    [/\bsatis\s+(y|ed|es|ing|faction)\b/gi, "satisfi$1"],
    [/\bclassi\s+(y|ed|es|ing|cation|cations)\b/gi, "classifi$1"],
    [/(?<=\s|^)eld(s)?\b/gi, "field$1"],
    [/(?<=\s|^)nal(ly)?\b/gi, "final$1"],
    [/(?<=\s|^)nanc(e|ial|ially|es|ed|ing)?\b/gi, "financ$1"],
    [/(?<=\s|^)rst\b/gi, "first"],
    [/(?<=\s|^)gur(e|es|ed|ing)?\b/gi, "figur$1"],
    [/(?<=\s|^)lter(s|ed|ing)?\b/gi, "filter$1"],
    [/(?<=\s|^)l(e|es|ed|ing)?\b/gi, "file$1"],

    // --- ff ligatures ---
    [/\be\s+ort(s)?\b/gi, "effort$1"],
    [/\be\s+ect(s|ive|ively|ed|ing)?\b/gi, "effect$1"],
    [/\bo\s+er(s|ed|ing)?\b/gi, "offer$1"],
    [/\bbu\s+er(s|ed|ing)?\b/gi, "buffer$1"],
    [/\bdi\s+er(ent|ently|ence|ences)?\b/gi, "differ$1"],
    [/\bsta\s+\b/gi, "staff"],
    [/\bo\s+line\b/gi, "offline"],

    // --- ft ligatures ---
    [/\ba\s+er\b/gi, "after"],
    [/\bso\s+ware\b/gi, "software"],
  ];

  let repaired = text;
  for (const [pattern, replacement] of replacements) {
    repaired = repaired.replace(pattern, replacement);
  }

  return repaired;
}
