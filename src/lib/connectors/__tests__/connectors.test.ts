import { describe, expect, it } from 'vitest';
import { parseLeetCodeBulkInput } from '@/lib/connectors/leetcode';

describe('LeetCode bulk import parser', () => {
  it('parses problem numbers, #numbers, slugs, and full URLs into roadmap IDs', () => {
    const input = `
      1, #53, lc-1929
      https://leetcode.com/problems/koko-eating-bananas/
      https://leetcode.com/problems/powx-n/description/
      merge-intervals
      999999
    `;
    const result = parseLeetCodeBulkInput(input);
    expect(result.matchedIds).toEqual(
      expect.arrayContaining(['lc-1', 'lc-53', 'lc-1929', 'lc-875', 'lc-50', 'lc-56'])
    );
    expect(result.matchedIds).toHaveLength(6);
    expect(result.unmatchedTokens).toEqual(['999999']);
  });
});
