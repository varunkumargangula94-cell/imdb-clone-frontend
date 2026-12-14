const PROFANE_WORDS = [
  "spammer",
  "scamlink",
  "dumbass",
  "shithead",
  "motherfucker",
  "asshole",
];

/**
 * Lower bound of Wilson score confidence interval (z = 1.96, 95% confidence).
 * Used to rank "Most Helpful" reviews reliably regardless of small sample bias.
 */
export function wilsonScore(up: number, down: number): number {
  const n = up + down;
  if (n === 0) return 0;
  const z = 1.96;
  const p = up / n;
  const z2 = z * z;
  const numerator =
    p + z2 / (2 * n) - z * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n);
  const denominator = 1 + z2 / n;
  return numerator / denominator;
}

/**
 * Controversial score rewards high total engagement with balanced up/down splits.
 */
export function controversialScore(up: number, down: number): number {
  const total = up + down;
  if (total === 0 || up === 0 || down === 0) return 0;
  const balance = Math.min(up, down) / Math.max(up, down);
  return Math.pow(total, balance);
}

export function moderateReviewContent(text: string): {
  clean: string;
  flaggedTerms: string[];
  blocked: boolean;
} {
  const found: string[] = [];
  let clean = text;
  for (const word of PROFANE_WORDS) {
    const regex = new RegExp(`\\b${word}\\b`, "gi");
    if (regex.test(clean)) {
      found.push(word);
      clean = clean.replace(regex, "*".repeat(word.length));
    }
  }
  const hasExcessiveUrls = (text.match(/https?:\/\//gi) ?? []).length > 2;
  return {
    clean,
    flaggedTerms: found,
    blocked: hasExcessiveUrls,
  };
}

export function computeWordDiff(
  prevText: string,
  nextText: string
): Array<{ op: "add" | "remove" | "same"; text: string }> {
  const prevWords = prevText.split(/\s+/).filter(Boolean);
  const nextWords = nextText.split(/\s+/).filter(Boolean);

  // LCS matrix for concise word-level revision diffs
  const m = prevWords.length;
  const n = nextWords.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0)
  );
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (prevWords[i] === nextWords[j]) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const diff: Array<{ op: "add" | "remove" | "same"; text: string }> = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (prevWords[i] === nextWords[j]) {
      diff.push({ op: "same", text: prevWords[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      diff.push({ op: "remove", text: prevWords[i] });
      i++;
    } else {
      diff.push({ op: "add", text: nextWords[j] });
      j++;
    }
  }
  while (i < m) {
    diff.push({ op: "remove", text: prevWords[i++] });
  }
  while (j < n) {
    diff.push({ op: "add", text: nextWords[j++] });
  }
  return diff;
}
