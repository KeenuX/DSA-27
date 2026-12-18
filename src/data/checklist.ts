export interface ReadinessChecklistItem {
  key: string;
  order: number;
  label: string;
  autoDerivable: boolean;
  description: string;
}

export const READINESS_CHECKLIST: ReadinessChecklistItem[] = [
  {
    key: 'complexity-on-sight',
    order: 1,
    label: 'Can analyze time/space complexity (including recursion stack) of any Java solution on sight.',
    autoDerivable: false,
    description: 'Includes Big-O, Ω, Θ, auxiliary space vs. input space, and recursion tree stack depth.',
  },
  {
    key: 'java-toolkit-fluent',
    order: 2,
    label: 'Fluent with ArrayDeque, PriorityQueue, HashMap, TreeMap, StringBuilder, and Fast I/O.',
    autoDerivable: false,
    description: 'Knows exact complexities, null-safety rules, and Codeforces anti-hack caveats.',
  },
  {
    key: 'all-27-steps',
    order: 3,
    label: 'Completed all 27 steps, including mandatory LeetCode Level A/B/C and rated Codeforces sets.',
    autoDerivable: true,
    description: 'Auto-checked when every mandatory problem across Steps 1–27 is marked solved.',
  },
  {
    key: 'all-13-lab-ds',
    order: 4,
    label: 'Built all 13 core data structures from scratch in Java without reference code.',
    autoDerivable: true,
    description: 'Auto-checked when all 13 Implementation Lab entries have Implemented (or From Memory) checked.',
  },
  {
    key: 'fifteen-contests',
    order: 5,
    label: 'Active, consistent LeetCode and Codeforces profiles with 15+ rated/virtual contests completed.',
    autoDerivable: true,
    description: 'Auto-checked when logged contests + profile LC contest total reaches 15+.',
  },
  {
    key: 'five-mock-interviews',
    order: 6,
    label: 'Completed at least 5 timed mock interviews practicing verbal explanation and manual dry runs.',
    autoDerivable: true,
    description: 'Auto-checked when 5+ mock interviews are logged in the Mock Interview module.',
  },
];
