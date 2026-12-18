export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first-solve',
    title: 'First Blood',
    description: 'Solve your first roadmap problem.',
    icon: 'Flame',
  },
  {
    id: 'indep-10-streak',
    title: 'Pure Recall',
    description: 'Solve 10 problems independently without hints.',
    icon: 'Sparkles',
  },
  {
    id: 'phase-1-complete',
    title: 'Foundation Solid',
    description: 'Complete all mandatory problems in Phase 1 (Steps 1–9).',
    icon: 'Layers',
  },
  {
    id: 'phase-5-complete',
    title: 'DP & Greedy Finisher',
    description: 'Complete all mandatory problems across all 27 steps.',
    icon: 'Crown',
  },
  {
    id: 'streak-7',
    title: '7-Day Momentum',
    description: 'Maintain an active study streak for 7 consecutive days.',
    icon: 'CalendarCheck',
  },
  {
    id: 'streak-30',
    title: '30-Day Ironclad',
    description: 'Maintain an active study streak for 30 consecutive days.',
    icon: 'Trophy',
  },
  {
    id: 'first-contest',
    title: 'Arena Entry',
    description: 'Log your first live or virtual contest.',
    icon: 'Swords',
  },
  {
    id: 'all-13-ds',
    title: 'Systems Crafter',
    description: 'Build all 13 core Java data structures from scratch in the Lab.',
    icon: 'Cpu',
  },
  {
    id: 'first-mastered',
    title: 'Locked In Memory',
    description: 'Advance a problem to Mastered (D30) in spaced repetition.',
    icon: 'Brain',
  },
];
