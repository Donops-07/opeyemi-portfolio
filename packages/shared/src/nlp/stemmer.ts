/**
 * Zero-dependency Deterministic NLP Normalizer & Porter Stemmer
 * Canonicalizes user queries into sorted stem tokens (e.g., 'stack:tech:use')
 */

const STOP_WORDS = new Set([
  "a", "about", "above", "after", "again", "against", "all", "am", "an", "and",
  "any", "are", "as", "at", "be", "because", "been", "before", "being", "below",
  "between", "both", "but", "by", "can", "could", "did", "do", "does", "doing",
  "down", "during", "each", "few", "for", "from", "further", "had", "has",
  "have", "having", "he", "her", "here", "hers", "herself", "him", "himself",
  "his", "how", "i", "if", "in", "into", "is", "it", "its", "itself", "just",
  "me", "more", "most", "my", "myself", "no", "nor", "not", "now", "of", "off",
  "on", "once", "only", "or", "other", "ought", "our", "ours", "ourselves",
  "out", "over", "own", "please", "same", "she", "should", "so", "some", "such",
  "than", "that", "the", "their", "theirs", "them", "themselves", "then",
  "there", "these", "they", "this", "those", "through", "to", "too", "under",
  "until", "up", "very", "was", "we", "were", "what", "when", "where", "which",
  "while", "who", "whom", "why", "with", "would", "you", "your", "yours",
  "yourself", "yourselves"
]);

const SLANG_MAP: Record<string, string> = {
  "u": "you",
  "ur": "your",
  "r": "are",
  "whats": "what is",
  "hows": "how is",
  "im": "i am",
  "cant": "cannot",
  "cv": "resume",
  "techs": "technologies",
  "langs": "languages",
  "repo": "project",
  "repos": "projects",
  "stack": "tech stack",
};

/**
 * Basic Porter-inspired algorithmic stemmer for English suffixes
 */
export function stemWord(word: string): string {
  if (word.length <= 2) return word;

  let w = word.toLowerCase();

  // Step 1: plural and past tense
  if (w.endsWith("sses")) w = w.slice(0, -2);
  else if (w.endsWith("ies")) w = w.slice(0, -2);
  else if (w.endsWith("ss")) { /* noop */ }
  else if (w.endsWith("s")) w = w.slice(0, -1);

  if (w.endsWith("eed")) {
    if (w.length > 4) w = w.slice(0, -1);
  } else if ((w.endsWith("ed") || w.endsWith("ing")) && w.length > 4) {
    w = w.endsWith("ed") ? w.slice(0, -2) : w.slice(0, -3);
    if (w.endsWith("at") || w.endsWith("bl") || w.endsWith("iz")) {
      w += "e";
    } else if (w.length > 1 && w[w.length - 1] === w[w.length - 2] && !["l", "s", "z"].includes(w[w.length - 1])) {
      w = w.slice(0, -1);
    }
  }

  // Step 2: endings
  if (w.endsWith("y") && w.length > 2) {
    w = w.slice(0, -1) + "i";
  }

  if (w.endsWith("tional")) w = w.slice(0, -4) + "e";
  else if (w.endsWith("enci")) w = w.slice(0, -1) + "e";
  else if (w.endsWith("izer")) w = w.slice(0, -1);
  else if (w.endsWith("ation")) w = w.slice(0, -3) + "e";
  else if (w.endsWith("ator")) w = w.slice(0, -2) + "e";
  else if (w.endsWith("alism")) w = w.slice(0, -3);
  else if (w.endsWith("ment")) w = w.slice(0, -4);
  else if (w.endsWith("ness")) w = w.slice(0, -4);

  return w;
}

/**
 * Normalizes input text into a sorted canonical token representation.
 * Example: "What tech stack do u use?" -> "stack:tech:use"
 */
export function canonicalizeQuery(rawText: string): string {
  if (!rawText || typeof rawText !== "string") return "";

  // 1. Lowercase & slang substitution
  let normalized = rawText.toLowerCase().trim();
  for (const [slang, replacement] of Object.entries(SLANG_MAP)) {
    const regex = new RegExp(`\\b${slang}\\b`, "g");
    normalized = normalized.replace(regex, replacement);
  }

  // 2. Tokenize and filter non-alphanumeric
  const tokens = normalized
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 0);

  // 3. Stopword removal & stemming
  const stems = tokens
    .filter((token) => !STOP_WORDS.has(token))
    .map((token) => stemWord(token))
    .filter((stem) => stem.length > 1);

  // 4. Deduplicate and sort lexicographically
  const uniqueSorted = Array.from(new Set(stems)).sort();

  return uniqueSorted.join(":");
}
