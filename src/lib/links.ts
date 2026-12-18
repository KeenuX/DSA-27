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
