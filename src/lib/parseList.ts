/**
 * Parses pasted student or team lists from newlines, commas, tabs,
 * numbered lists ("1. Name", "2) Name"), or bulleted lists ("- Name", "* Name").
 */
export function parseBulkNames(rawText: string, existingNames: string[] = []): {
  valid: string[];
  duplicatesInInput: string[];
  alreadyExists: string[];
} {
  const existingSet = new Set(existingNames.map((n) => n.trim().toLowerCase()));
  const seenInput = new Set<string>();

  const valid: string[] = [];
  const duplicatesInInput: string[] = [];
  const alreadyExists: string[] = [];

  // Split by newlines first; if a line contains commas (and not just "Last, First" pattern? treat commas as separator if multiple)
  const rawLines = rawText
    .split(/\r?\n/)
    .flatMap((line) => {
      // Split by comma or tab if line has separators
      if (line.includes('\t')) return line.split('\t');
      if (line.includes(',')) return line.split(',');
      return [line];
    });

  for (const chunk of rawLines) {
    // Strip leading numbering ("1.", "01)", "#1", "-", "*", "•")
    const cleaned = chunk
      .replace(/^\s*(?:[-*•]+|\d+[.)]\s*|#\d+\s*)/, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleaned) continue;

    const lower = cleaned.toLowerCase();
    if (seenInput.has(lower)) {
      duplicatesInInput.push(cleaned);
      continue;
    }
    seenInput.add(lower);

    if (existingSet.has(lower)) {
      alreadyExists.push(cleaned);
      continue;
    }

    valid.push(cleaned);
  }

  return { valid, duplicatesInInput, alreadyExists };
}
