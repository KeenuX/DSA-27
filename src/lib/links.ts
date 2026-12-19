export function toLeetCodeSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function buildLeetCodeUrl(title: string, slugOverride?: string): string {
  const slug = slugOverride ?? toLeetCodeSlug(title);
  return `https://leetcode.com/problems/${slug}/`;
}

export function parseCodeforcesId(cfId: string): { contest: string; index: string } {
  const match = /^(\d+)([A-Z]\d?)$/.exec(cfId.trim());
  if (!match || !match[1] || !match[2]) {
    throw new Error(`Invalid Codeforces problem ID: "${cfId}"`);
  }
  return { contest: match[1], index: match[2] };
}

export function buildCodeforcesUrl(cfId: string): string {
  const { contest, index } = parseCodeforcesId(cfId);
  return `https://codeforces.com/problemset/problem/${contest}/${index}`;
}

export function buildContestUrl(contest: {
  id: string;
  platform: 'lc' | 'cf';
  name: string;
  url?: string;
}): string {
  if (contest.url && /^https?:\/\//i.test(contest.url)) {
    return contest.url;
  }

  if (contest.platform === 'cf') {
    const cfMatch = /^cf-rc-(\d+)$/.exec(contest.id.trim());
    if (cfMatch && cfMatch[1]) {
      return `https://codeforces.com/contest/${cfMatch[1]}`;
    }
    return 'https://codeforces.com/contests';
  }

  const trimmedName = contest.name.trim();
  if (/^(bi)?weekly\s+contest\s+\d+/i.test(trimmedName)) {
    return `https://leetcode.com/contest/${toLeetCodeSlug(trimmedName)}/`;
  }
  return 'https://leetcode.com/contest/';
}
