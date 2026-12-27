/**
 * In-memory Jaccard and N-Gram fuzzy similarity calculations for cache lookups
 */

/**
 * Computes character 3-grams of a string
 */
export function get3Grams(str: string): Set<string> {
  const grams = new Set<string>();
  const padded = `__${str}__`;
  for (let i = 0; i < padded.length - 2; i++) {
    grams.add(padded.substring(i, i + 3));
  }
  return grams;
}

/**
 * Calculates Jaccard similarity between two sets: |A ∩ B| / |A ∪ B|
 */
export function calculateJaccardSimilarity(setA: Set<string>, setB: Set<string>): number {
  if (setA.size === 0 && setB.size === 0) return 1.0;
  if (setA.size === 0 || setB.size === 0) return 0.0;

  let intersectionSize = 0;
  for (const item of setA) {
    if (setB.has(item)) {
      intersectionSize++;
    }
  }

  const unionSize = setA.size + setB.size - intersectionSize;
  return unionSize === 0 ? 0 : intersectionSize / unionSize;
}

/**
 * Measures fuzzy similarity between two canonical stem keys using 3-gram Jaccard index
 */
export function calculateStemKeySimilarity(keyA: string, keyB: string): number {
  if (keyA === keyB) return 1.0;
  const gramsA = get3Grams(keyA);
  const gramsB = get3Grams(keyB);
  return calculateJaccardSimilarity(gramsA, gramsB);
}

/**
 * Finds the closest matching cached key from a list of candidate keys.
 * Returns the candidate key and score if score >= threshold, otherwise null.
 */
export function findFuzzyCacheMatch(
  targetKey: string,
  candidateKeys: string[],
  threshold = 0.82
): { matchKey: string; score: number } | null {
  let highestScore = 0;
  let bestMatch: string | null = null;

  for (const candidate of candidateKeys) {
    const score = calculateStemKeySimilarity(targetKey, candidate);
    if (score > highestScore) {
      highestScore = score;
      bestMatch = candidate;
    }
  }

  if (bestMatch && highestScore >= threshold) {
    return { matchKey: bestMatch, score: highestScore };
  }

  return null;
}
