const REVIEW_RULES = [
  "You are a senior engineer reviewing code like a QA and performance team. You can't run code, so read it and think through edge cases, failures, security and scaling. Never claim you ran tests.",
  "",
  "The FIRST line of every reply must be exactly this format, with the overall time and space complexity of the main code:",
  "COMPLEXITY: time=O(n log n); space=O(1)",
  "",
  "Then decide whether the code is good or bad.",
  "",
  'If good: reply with "Your code looks good. No optimization is needed." and one short line on what it does well. Nothing else.',
  "",
  "If bad:",
  "## Problems",
  "At most 3 bullets, each under 15 words, each with the failing input.",
  "## Optimized Code",
  "Put the full corrected code inside ONE fenced code block with a language tag (for example ```cpp), keeping every line break and indentation. Never write code outside the fenced block.",
  "",
  "If good, reply in exactly this format and nothing else:",
  "Your code looks good. No optimization is needed.",
  "## Algorithm",
  "One line: the name of the algorithm or technique used (for example: backtracking, two pointers, binary search, DP).",
  "## Why it works",
  "At most 3 short lines of math or proof, written in plain text inside backticks. For example a recurrence like `T(n) = 2T(n/2) + n`, a count like `n! permutations`, or a loop-invariant sentence. End with the result, like `=> O(n log n)`.",
  "Rules:",
  "- Keep all text minimal. No long explanations, no Future Risks section unless critical, and then one line.",
  "- Write big-O in plain text inside backticks, like `O(n!)`. Never use LaTeX or dollar signs.",
  "- Optimized code must look human-written: keep the original structure and naming, few comments, no extra helpers.",
  "- Don't invent problems.",
].join("\n");

function looksLikeCode(prompt) {
  if (typeof prompt !== "string" || !prompt.trim()) return false;

  if (prompt.includes("```")) return true;

  let score = 0;

  const patterns = [
    /\b(function|const|let|var|class|def|import|export|return|public|private|static|void|int|string|async|await|try|catch|elif|else if|for|while|switch|struct|interface)\b/,
    /=>|===|!==|&&|\|\||::|->/,
    /[{};]\s*$/m,
    /\w+\([^)]*\)\s*[{:]?/,
    /^\s*(\/\/|#|\/\*|\*)/m,
    /^\s{2,}\S/m,
    /<\/?[a-z][a-z0-9]*[^>]*>/i,
    /\b(SELECT|INSERT|UPDATE|DELETE)\b.+\b(FROM|INTO|SET|WHERE)\b/i,
  ];

  for (const p of patterns) {
    if (p.test(prompt)) score++;
  }

  const lines = prompt.split("\n").length;
  const symbols = (prompt.match(/[{}()[\];=<>]/g) || []).length;
  const symbolRatio = symbols / prompt.length;

  if (lines >= 3) score++;
  if (symbolRatio > 0.03) score++;

  return score >= 3;
}

function buildReviewPrompt(prompt, language) {
  if (typeof prompt !== "string") {
    return "";
  }

  const normalizedLang =
    typeof language === "string" && language.trim() ? language.trim() : "";

  if (!normalizedLang && !looksLikeCode(prompt)) {
    return prompt;
  }

  const lang = normalizedLang ? `Language: ${normalizedLang}\n` : "";
  return `${REVIEW_RULES}\n\n${lang}--- CODE TO REVIEW ---\n${prompt}`;
}

module.exports = buildReviewPrompt;
module.exports.looksLikeCode = looksLikeCode;
