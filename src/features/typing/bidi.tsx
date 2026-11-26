import React from 'react';

export interface IndexedToken {
  text: string;
  startIndex: number;
  isWord: boolean;
  isBdi: boolean;
}

const LATIN_OR_DIGIT_RE = /^[A-Za-z0-9۰-۹]+(?:[._:/-][A-Za-z0-9۰-۹]+)*$/;

/**
 * Splits a string into tokens preserving exact character startIndex for per-char grading,
 * and flags Latin/numeric tokens so they are wrapped in <bdi>.
 */
export function tokenizeTextWithIndices(text: string): IndexedToken[] {
  const tokens: IndexedToken[] = [];
  let i = 0;

  while (i < text.length) {
    const ch = text[i];
    if (ch === ' ' || ch === '\n') {
      tokens.push({
        text: ch,
        startIndex: i,
        isWord: false,
        isBdi: false,
      });
      i += 1;
      continue;
    }

    let j = i;
    while (j < text.length && text[j] !== ' ' && text[j] !== '\n') {
      j += 1;
    }
    const word = text.slice(i, j);
    tokens.push({
      text: word,
      startIndex: i,
      isWord: true,
      isBdi: LATIN_OR_DIGIT_RE.test(word),
    });
    i = j;
  }

  return tokens;
}

export function renderBdiToken(
  token: IndexedToken,
  children: React.ReactNode,
  className?: string
): React.ReactNode {
  if (token.isBdi) {
    return (
      <bdi key={token.startIndex} dir="ltr" className={className}>
        {children}
      </bdi>
    );
  }
  return (
    <span key={token.startIndex} className={className}>
      {children}
    </span>
  );
}
