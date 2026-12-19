import { describe, expect, it } from 'vitest';
import {
  buildCodeforcesUrl,
  buildContestUrl,
  buildLeetCodeUrl,
  parseCodeforcesId,
  toLeetCodeSlug,
} from '@/lib/links';

describe('URL builders', () => {
  it('builds canonical LeetCode slugs and URLs', () => {
    expect(toLeetCodeSlug('Two Sum')).toBe('two-sum');
    expect(toLeetCodeSlug('Two Sum II - Input Array Is Sorted')).toBe(
      'two-sum-ii-input-array-is-sorted'
    );
    expect(toLeetCodeSlug('Range Sum Query - Immutable')).toBe('range-sum-query-immutable');
    expect(buildLeetCodeUrl('Pow(x, n)', 'powx-n')).toBe('https://leetcode.com/problems/powx-n/');
  });

  it('parses Codeforces contest and index IDs correctly', () => {
    expect(parseCodeforcesId('4A')).toEqual({ contest: '4', index: 'A' });
    expect(parseCodeforcesId('670D1')).toEqual({ contest: '670', index: 'D1' });
    expect(parseCodeforcesId('1579E1')).toEqual({ contest: '1579', index: 'E1' });
    expect(buildCodeforcesUrl('670D1')).toBe('https://codeforces.com/problemset/problem/670/D1');
  });

  it('throws on invalid Codeforces IDs', () => {
    expect(() => parseCodeforcesId('invalid')).toThrow();
  });

  it('builds contest URLs for Codeforces and LeetCode entries', () => {
    expect(
      buildContestUrl({ id: 'cf-rc-2095', platform: 'cf', name: 'Codeforces Round 1095 (Div. 2)' })
    ).toBe('https://codeforces.com/contest/2095');
    expect(
      buildContestUrl({ id: 'manual-1', platform: 'cf', name: 'Codeforces Round 999' })
    ).toBe('https://codeforces.com/contests');
    expect(
      buildContestUrl({ id: 'lc-rc-1', platform: 'lc', name: 'Biweekly Contest 180' })
    ).toBe('https://leetcode.com/contest/biweekly-contest-180/');
    expect(
      buildContestUrl({ id: 'lc-rc-2', platform: 'lc', name: 'Weekly Contest 445' })
    ).toBe('https://leetcode.com/contest/weekly-contest-445/');
  });
});
