export interface PhaseAssessmentDef {
  phase: number;
  title: string;
  recommendedMinutes: number;
  summary: string;
  criteria: { id: string; label: string }[];
}

export const PHASE_ASSESSMENTS: PhaseAssessmentDef[] = [
  {
    phase: 1,
    title: 'End of Phase 1 Mastery Assessment',
    recommendedMinutes: 75,
    summary:
      'Solve 3 unseen LeetCode Mediums (Sliding Window, Prefix Sum, Binary Search on Answer) in 75 minutes + 2 Codeforces 1100–1200 problems cleanly.',
    criteria: [
      { id: 'p1-1', label: 'Unseen LC Medium #1 (Sliding Window) solved cleanly' },
      { id: 'p1-2', label: 'Unseen LC Medium #2 (Prefix Sum + HashMap) solved cleanly' },
      { id: 'p1-3', label: 'Unseen LC Medium #3 (Binary Search on Answer) solved cleanly' },
      { id: 'p1-4', label: 'Completed all 3 LC Mediums within 75 minutes total' },
      { id: 'p1-5', label: 'Solved 2 unseen Codeforces 1100–1200 problems cleanly' },
    ],
  },
  {
    phase: 2,
    title: 'End of Phase 2 Mastery Assessment',
    recommendedMinutes: 25,
    summary:
      'Implement LRU Cache from scratch in 25 minutes without hints + solve 1 Monotonic Stack Medium and 1 Linked List pointer-manipulation Medium.',
    criteria: [
      { id: 'p2-1', label: 'Implemented LRU Cache (DLL + HashMap) from scratch in <= 25 min without hints' },
      { id: 'p2-2', label: 'Solved 1 unseen Monotonic Stack Medium' },
      { id: 'p2-3', label: 'Solved 1 unseen Linked List pointer-manipulation Medium' },
    ],
  },
  {
    phase: 3,
    title: 'End of Phase 3 Mastery Assessment',
    recommendedMinutes: 90,
    summary:
      'Solve 1 Backtracking Medium, 1 Tree DFS/LCA Medium, and 1 Heap/Trie Medium in 90 minutes with zero NullPointerException bugs.',
    criteria: [
      { id: 'p3-1', label: 'Solved 1 unseen Backtracking Medium' },
      { id: 'p3-2', label: 'Solved 1 unseen Tree DFS / LCA Medium' },
      { id: 'p3-3', label: 'Solved 1 unseen Heap / Trie Medium' },
      { id: 'p3-4', label: 'Completed all 3 within 90 minutes with zero NullPointerException bugs' },
    ],
  },
  {
    phase: 4,
    title: 'End of Phase 4 Mastery Assessment',
    recommendedMinutes: 75,
    summary:
      "Implement Kahn's Topo Sort, DSU, and Dijkstra from memory + solve 2 unseen Graph Mediums (1 grid BFS/DFS, 1 weighted/dependency graph).",
    criteria: [
      { id: 'p4-1', label: "Implemented Kahn's Topological Sort from memory" },
      { id: 'p4-2', label: 'Implemented DSU (Path Compression + Union by Size) from memory' },
      { id: 'p4-3', label: 'Implemented Dijkstra with PriorityQueue + stale skipping from memory' },
      { id: 'p4-4', label: 'Solved 1 unseen Grid BFS/DFS Medium' },
      { id: 'p4-5', label: 'Solved 1 unseen Weighted / Dependency Graph Medium' },
    ],
  },
  {
    phase: 5,
    title: 'End of Phase 5 Mastery Assessment',
    recommendedMinutes: 90,
    summary:
      'Convert 2 unseen DP problems through all 4 stages (Recursion -> Memoization -> Tabulation -> Space Optimization) and solve 1 Codeforces 1400+ DP/Greedy problem.',
    criteria: [
      { id: 'p5-1', label: 'Unseen DP #1 converted through all 4 stages (Rec -> Memo -> Tab -> Space Opt)' },
      { id: 'p5-2', label: 'Unseen DP #2 converted through all 4 stages (Rec -> Memo -> Tab -> Space Opt)' },
      { id: 'p5-3', label: 'Solved 1 unseen Codeforces 1400+ DP or Greedy problem' },
    ],
  },
];

export const MOCK_INTERVIEW_PHASES = [
  {
    rangeLabel: 'Min 0–5',
    startMin: 0,
    endMin: 5,
    title: 'Clarify Constraints & Edge Cases',
    guidance:
      'Clarify input sizes (N, value ranges, overflow risk), edge cases (empty, single element, duplicates, negatives), and expected return format.',
  },
  {
    rangeLabel: 'Min 5–15',
    startMin: 5,
    endMin: 15,
    title: 'Brute Force → Optimal & O(T)/O(S)',
    guidance:
      'State the brute-force baseline first, identify the bottleneck, derive the optimal approach, and confirm time/space complexity with the interviewer.',
  },
  {
    rangeLabel: 'Min 15–35',
    startMin: 15,
    endMin: 35,
    title: 'Write Clean Modular Java While Narrating',
    guidance:
      'Write clean, idiomatic Java using helper methods, meaningful variable names, and defensive guards while explaining each block aloud.',
  },
  {
    rangeLabel: 'Min 35–45',
    startMin: 35,
    endMin: 45,
    title: 'Dry Run + Edge Cases',
    guidance:
      'Trace through a small non-trivial example line-by-line, then verify empty input, single element, duplicates, and integer overflow.',
  },
] as const;
