import { buildCodeforcesUrl, buildLeetCodeUrl, toLeetCodeSlug } from '@/lib/links';
import type { Difficulty, Level, Problem, Req } from '@/types';

function lc(
  step: number,
  level: Level,
  number: number,
  title: string,
  difficulty: Difficulty,
  req: Req,
  pattern: string,
  why: string,
  slugOverride?: string
): Problem {
  const slug = slugOverride ?? toLeetCodeSlug(title);
  return {
    id: `lc-${number}`,
    platform: 'lc',
    step,
    number,
    title,
    slug,
    difficulty,
    level,
    req,
    pattern,
    why,
    url: buildLeetCodeUrl(title, slug),
  };
}

function cf(
  step: number,
  cfId: string,
  title: string,
  rating: number,
  tags: string[],
  why: string,
  req: Req = 'M'
): Problem {
  return {
    id: `cf-${cfId}`,
    platform: 'cf',
    step,
    cfId,
    title,
    rating,
    req,
    pattern: tags.join(', '),
    tags,
    why,
    url: buildCodeforcesUrl(cfId),
  };
}

export const PROBLEMS: Problem[] = [
  // =========================================================================
  // STEP 1 — Arrays & Matrices (12 LC, 8 CF)
  // =========================================================================
  lc(1, 'A', 1929, 'Concatenation of Array', 'Easy', 'M', 'Array indexing', 'Basic array allocation and index mapping.'),
  lc(1, 'A', 1480, 'Running Sum of 1d Array', 'Easy', 'M', 'In-place accumulation', 'Introduces cumulative state transitions.'),
  lc(1, 'A', 217, 'Contains Duplicate', 'Easy', 'M', 'Arrays / HashSet', 'Time-vs-space tradeoff (sorting vs. hashing).'),
  lc(1, 'A', 1572, 'Matrix Diagonal Sum', 'Easy', 'M', '2D Matrix / Diagonals', 'Primary/secondary diagonal indexing & center overlap.'),
  lc(1, 'B', 53, 'Maximum Subarray', 'Medium', 'M', "Kadane's Algorithm", 'Canonical O(N) contiguous subarray optimization.'),
  lc(1, 'B', 238, 'Product of Array Except Self', 'Medium', 'M', 'Prefix/Suffix products', 'O(1) extra space prefix-suffix decomposition.'),
  lc(1, 'B', 56, 'Merge Intervals', 'Medium', 'M', 'Intervals / Sorting', 'Top-frequency interview pattern for overlapping ranges.'),
  lc(1, 'B', 54, 'Spiral Matrix', 'Medium', 'M', '2D Matrix / Boundaries', 'Four-boundary simulation without out-of-bounds bugs.'),
  lc(1, 'B', 48, 'Rotate Image', 'Medium', 'M', '2D Matrix / In-place', 'Transpose + reverse rows trick for 90° rotation.'),
  lc(1, 'B', 73, 'Set Matrix Zeroes', 'Medium', 'O', '2D Matrix / Markers', 'Using first row/column as O(1) space markers.'),
  lc(1, 'C', 31, 'Next Permutation', 'Medium', 'M', 'Array / Greedy', 'Lexicographical ordering and in-place suffix reversal.'),
  lc(1, 'C', 41, 'First Missing Positive', 'Hard', 'M', 'Cyclic Sort / In-place', 'Index-as-hash-key trick to achieve O(N) time, O(1) space.'),

  cf(1, '4A', 'Watermelon', 800, ['brute force', 'math'], 'First CF submission; edge-case parity check (n=2).'),
  cf(1, '231A', 'Team', 800, ['brute force', 'greedy'], 'Fast I/O loop and simple counting.'),
  cf(1, '263A', 'Beautiful Matrix', 800, ['implementation'], '2D grid coordinates and Manhattan distance.'),
  cf(1, '158A', 'Next Round', 800, ['implementation'], '1-indexed vs 0-indexed array thresholds.'),
  cf(1, '1915C', 'Can I Square?', 800, ['implementation', 'math'], 'Using long for array sums and integer sqrt check.'),
  cf(1, '1850D', 'Balanced Round', 900, ['greedy', 'sortings'], 'Longest valid contiguous segment after sorting.'),
  cf(1, '1899C', 'Yarik and Array', 1100, ['dp', 'greedy'], "Modified Kadane's algorithm with alternating parity."),
  cf(1, '1914D', 'Three Activities', 1200, ['greedy', 'implementation'], 'Top-3 candidate tracking across 3 arrays in O(N).'),

  // =========================================================================
  // STEP 2 — Hashing (11 LC, 7 CF)
  // =========================================================================
  lc(2, 'A', 1, 'Two Sum', 'Easy', 'M', 'HashMap / Complement', 'Classic one-pass complement lookup pattern.'),
  lc(2, 'A', 242, 'Valid Anagram', 'Easy', 'M', 'Frequency array', 'Using int[26] instead of HashMap for speed.'),
  lc(2, 'A', 383, 'Ransom Note', 'Easy', 'M', 'Frequency counting', 'Basic supply-and-demand character counting.'),
  lc(2, 'A', 205, 'Isomorphic Strings', 'Easy', 'M', 'Bijective mapping', 'Tracking two-way 1-to-1 character mappings.'),
  lc(2, 'B', 49, 'Group Anagrams', 'Medium', 'M', 'HashMap / Canonical key', 'Designing canonical frequency keys for grouping.'),
  lc(2, 'B', 347, 'Top K Frequent Elements', 'Medium', 'M', 'HashMap / Bucket Sort', 'Achieving O(N) via frequency buckets.'),
  lc(2, 'B', 128, 'Longest Consecutive Sequence', 'Medium', 'M', 'HashSet / Sequence start', 'O(N) sequence expansion only from start elements.'),
  lc(2, 'B', 36, 'Valid Sudoku', 'Medium', 'M', 'HashSet / 2D indexing', 'Mapping 3×3 sub-boxes via (r/3)*3 + c/3.'),
  lc(2, 'B', 454, '4Sum II', 'Medium', 'O', 'Meet-in-the-middle', 'Splitting 4 arrays into 2+2 pair sums in O(N²).'),
  lc(2, 'C', 380, 'Insert Delete GetRandom O(1)', 'Medium', 'M', 'HashMap + ArrayList', 'Swap-with-last trick for O(1) array deletion.', 'insert-delete-getrandom-o1'),
  lc(2, 'C', 992, 'Subarrays with K Different Integers', 'Hard', 'O', 'HashMap / Sliding Window', 'exactly(K) = atMost(K) - atMost(K-1) trick.'),

  cf(2, '4C', 'Registration System', 1300, ['data structures', 'hashing'], 'Direct HashMap<String, Integer> counter application.'),
  cf(2, '520A', 'Pangram', 800, ['implementation', 'strings'], 'Case-insensitive HashSet / boolean[26] check.'),
  cf(2, '1692A', 'Marathon', 800, ['implementation'], 'Simple comparison counting.'),
  cf(2, '1703B', 'ICPC Balloons', 800, ['data structures'], 'First-occurrence bonus tracking with a set.'),
  cf(2, '1742C', 'Stripes', 900, ['implementation'], 'Row/column frequency verification.'),
  cf(2, '1832B', 'Maximum Sum', 1100, ['sortings', 'two pointers'], 'Combining frequency/prefix sums cleanly.'),
  cf(2, '1915E', 'Romantic Glasses', 1300, ['data structures', 'math'], 'Alternating sign prefix sum + HashSet collision detection.'),

  // =========================================================================
  // STEP 3 — Strings (10 LC, 6 CF)
  // =========================================================================
  lc(3, 'A', 125, 'Valid Palindrome', 'Easy', 'M', 'Two Pointers / ASCII', 'Alphanumeric filtering with Character.isLetterOrDigit.'),
  lc(3, 'A', 14, 'Longest Common Prefix', 'Easy', 'M', 'String scanning', 'Vertical scanning and boundary termination.'),
  lc(3, 'A', 28, 'Find the Index of the First Occurrence in a String', 'Easy', 'M', 'Pattern Matching / KMP', 'Implement KMP (LPS array) here for O(N + M).'),
  lc(3, 'A', 13, 'Roman to Integer', 'Easy', 'O', 'String parsing', 'Lookahead subtraction rules in parsing.'),
  lc(3, 'B', 151, 'Reverse Words in a String', 'Medium', 'M', 'StringBuilder / Parsing', 'Handling multiple spaces cleanly without regex traps.'),
  lc(3, 'B', 5, 'Longest Palindromic Substring', 'Medium', 'M', 'Expand around center', 'Handling odd and even length palindromes in O(N²).'),
  lc(3, 'B', 647, 'Palindromic Substrings', 'Medium', 'M', 'Expand around center', 'Counting all palindromic substrings cleanly.'),
  lc(3, 'B', 8, 'String to Integer (atoi)', 'Medium', 'O', 'State machine / Overflow', 'Strict 32-bit clamping and edge-case parsing.'),
  lc(3, 'C', 686, 'Repeated String Match', 'Medium', 'O', 'Rabin-Karp / KMP', 'Practical application of substring search bounds.'),
  lc(3, 'C', 214, 'Shortest Palindrome', 'Hard', 'O', 'KMP / Rolling Hash', 'Finding longest palindromic prefix via s + "#" + rev(s).'),

  cf(3, '71A', 'Way Too Long Words', 800, ['strings'], 'Basic string length and character indexing.'),
  cf(3, '112A', 'Petya and Strings', 800, ['strings'], 'Lexicographical comparison (compareToIgnoreCase).'),
  cf(3, '118A', 'String Task', 1000, ['implementation', 'strings'], 'Filtering vowels and building output with StringBuilder.'),
  cf(3, '58A', 'Chat room', 1000, ['greedy', 'strings'], 'Subsequence matching with a target pointer.'),
  cf(3, '1791C', 'Prepend and Append', 800, ['strings', 'two pointers'], 'Shrinking opposite ends of a binary string.'),
  cf(3, '126B', 'Password', 1700, ['strings', 'hashing', 'KMP'], 'Classic KMP prefix-function / Z-algorithm challenge.'),

  // =========================================================================
  // STEP 4 — Bit Manipulation (10 LC, 5 CF)
  // =========================================================================
  lc(4, 'A', 136, 'Single Number', 'Easy', 'M', 'XOR cancellation', 'O(N) time, O(1) space via a ^ a = 0.'),
  lc(4, 'A', 191, 'Number of 1 Bits', 'Easy', 'M', 'Brian Kernighan', 'Clearing lowest set bit with n &= (n - 1).'),
  lc(4, 'A', 338, 'Counting Bits', 'Easy', 'M', 'Bits / 1D DP', 'Recurrence dp[i] = dp[i >> 1] + (i & 1).'),
  lc(4, 'A', 268, 'Missing Number', 'Easy', 'M', 'XOR / Math', 'XORing indices and values without overflow.'),
  lc(4, 'A', 231, 'Power of Two', 'Easy', 'M', 'Bit check', 'n > 0 && (n & (n - 1)) == 0 idiom.'),
  lc(4, 'B', 371, 'Sum of Two Integers', 'Medium', 'M', 'Half-adder logic', 'XOR for sum without carry, AND + shift for carry.'),
  lc(4, 'B', 137, 'Single Number II', 'Medium', 'M', 'Bit counting mod 3', 'Counting set bits per bit position across 32 bits.'),
  lc(4, 'B', 260, 'Single Number III', 'Medium', 'M', 'Rightmost set bit', 'Partitioning array by xor & -xor.'),
  lc(4, 'B', 201, 'Bitwise AND of Numbers Range', 'Medium', 'O', 'Common bit prefix', 'Finding common binary prefix of [left, right].'),
  lc(4, 'C', 421, 'Maximum XOR of Two Numbers in an Array', 'Medium', 'O', 'Bitwise Trie / HashSet', 'Greedy bit-by-bit maximization from MSB to LSB.'),

  cf(4, '579A', 'Raising Bacteria', 1000, ['bitmasks'], 'Answer is simply Integer.bitCount(x).'),
  cf(4, '1527A', 'And Then There Were K', 800, ['bitmasks'], 'Finding highest power of 2 less than or equal to n.'),
  cf(4, '1097B', 'Petr and a Combination Lock', 1200, ['bitmasks', 'brute force'], 'Classic 2^N bitmask subset enumeration.'),
  cf(4, '1602C', 'Array Elimination', 1300, ['bitmasks', 'math'], 'GCD of bit-position counts across an array.'),
  cf(4, '1516B', 'AGAGA XOOORRR', 1500, ['bitmasks', 'greedy'], 'Prefix XOR properties and 2-vs-3 segment reduction.'),

  // =========================================================================
  // STEP 5 — Sorting (9 LC, 5 CF)
  // =========================================================================
  lc(5, 'A', 88, 'Merge Sorted Array', 'Easy', 'M', 'Merge step / Backward', 'In-place merging from the back without extra space.'),
  lc(5, 'A', 977, 'Squares of a Sorted Array', 'Easy', 'M', 'Sorting / Two Pointers', 'O(N) merge of negative and positive squares.'),
  lc(5, 'A', 169, 'Majority Element', 'Easy', 'M', 'Sorting / Boyer-Moore', 'O(N) time, O(1) space voting algorithm.'),
  lc(5, 'B', 75, 'Sort Colors', 'Medium', 'M', 'Dutch National Flag', 'One-pass 3-way partitioning (low, mid, high).'),
  lc(5, 'B', 912, 'Sort an Array', 'Medium', 'M', 'Merge Sort / Heap Sort', 'Implementing guaranteed O(N log N) sort from scratch.'),
  lc(5, 'B', 179, 'Largest Number', 'Medium', 'M', 'Custom Comparator', 'Comparing (b + a).compareTo(a + b).'),
  lc(5, 'B', 215, 'Kth Largest Element in an Array', 'Medium', 'M', 'QuickSelect / Heap', 'O(N) average selection via Hoare/Lomuto partition.'),
  lc(5, 'C', 493, 'Reverse Pairs', 'Hard', 'M', 'Merge Sort / Counting', 'Counting cross-half inversions during Merge Sort.'),
  lc(5, 'C', 315, 'Count of Smaller Numbers After Self', 'Hard', 'O', 'Merge Sort / Index map', 'Tracking original indices while merge-sorting.'),

  cf(5, '339A', 'Helpful Maths', 800, ['sortings', 'strings'], 'Parsing tokens and sorting digits.'),
  cf(5, '405A', 'Gravity Flip', 900, ['sortings', 'greedy'], 'Recognizing that physical gravity equals sorting.'),
  cf(5, '230A', 'Dragons', 1000, ['greedy', 'sortings'], 'Sorting 2D pairs int[][] by first element.'),
  cf(5, '492B', 'Vanya and Lanterns', 1200, ['sortings', 'binary search'], 'Max adjacent gap and boundary distance check.'),
  cf(5, '451B', 'Sort the Array', 1300, ['sortings', 'implementation'], 'Checking if reversing one segment sorts the array.'),

  // =========================================================================
  // STEP 6 — Two Pointers (8 LC, 5 CF)
  // =========================================================================
  lc(6, 'A', 283, 'Move Zeroes', 'Easy', 'M', 'Same-direction pointers', 'In-place compaction preserving relative order.'),
  lc(6, 'A', 26, 'Remove Duplicates from Sorted Array', 'Easy', 'M', 'Read/Write pointers', 'Canonical slow/fast deduplication pattern.'),
  lc(6, 'A', 344, 'Reverse String', 'Easy', 'M', 'Opposite pointers', 'Basic symmetric swap loop.'),
  lc(6, 'B', 167, 'Two Sum II - Input Array Is Sorted', 'Medium', 'M', 'Converging pointers', 'O(1) space sorted pair search.'),
  lc(6, 'B', 15, '3Sum', 'Medium', 'M', 'Sorting + Two Pointers', 'Skipping duplicates cleanly without a HashSet.'),
  lc(6, 'B', 11, 'Container With Most Water', 'Medium', 'M', 'Greedy + Two Pointers', 'Why moving the shorter wall never misses the optimum.'),
  lc(6, 'B', 881, 'Boats to Save People', 'Medium', 'O', 'Greedy + Two Pointers', 'Pairing lightest with heaviest efficiently.'),
  lc(6, 'C', 42, 'Trapping Rain Water', 'Hard', 'M', 'Two Pointers / Prefix Max', 'Reducing O(N) space prefix/suffix max to O(1) space.'),

  cf(6, '381A', 'Sereja and Dima', 800, ['greedy', 'two pointers'], 'Simulating alternating picks from both ends.'),
  cf(6, '1462A', 'Favorite Sequence', 800, ['two pointers'], 'Reconstructing an array from alternating ends.'),
  cf(6, '279B', 'Books', 1400, ['two pointers', 'binary search'], 'Classic variable-length contiguous segment search.'),
  cf(6, '1354B', 'Ternary String', 1200, ['two pointers', 'strings'], 'Shortest substring containing all of {1, 2, 3}.'),
  cf(6, '1692E', 'Binary Deque', 1200, ['two pointers', 'binary search'], 'Reframing minimum removals as longest subarray with sum S.'),

  // =========================================================================
  // STEP 7 — Sliding Window (9 LC, 4 CF)
  // =========================================================================
  lc(7, 'A', 121, 'Best Time to Buy and Sell Stock', 'Easy', 'M', 'Running min / Window', 'Tracking minimum buy price while scanning right.'),
  lc(7, 'A', 643, 'Maximum Average Subarray I', 'Easy', 'M', 'Fixed window', 'Canonical add-right, subtract-left fixed window.'),
  lc(7, 'B', 3, 'Longest Substring Without Repeating Characters', 'Medium', 'M', 'Variable window / Map', 'Jumping left pointer via last-seen index array.'),
  lc(7, 'B', 424, 'Longest Repeating Character Replacement', 'Medium', 'M', 'Window / Max freq', 'Condition windowLen - maxFreq <= k.'),
  lc(7, 'B', 567, 'Permutation in String', 'Medium', 'M', 'Fixed window / Freq', 'Matching character counts in O(N) with 26-letter array.'),
  lc(7, 'B', 1004, 'Max Consecutive Ones III', 'Medium', 'M', 'Variable window', 'At most K zeros inside the active window.'),
  lc(7, 'B', 209, 'Minimum Size Subarray Sum', 'Medium', 'M', 'Shrinking window', 'Positive-only array guarantees monotonic shrinking.'),
  lc(7, 'C', 76, 'Minimum Window Substring', 'Hard', 'M', 'Window / Freq Map', 'The gold-standard interview sliding window problem.'),
  lc(7, 'C', 239, 'Sliding Window Maximum', 'Hard', 'M', 'Monotonic Deque', 'O(N) window max using decreasing ArrayDeque.'),

  cf(7, '1690D', 'Black and White Stripe', 1000, ['two pointers', 'prefix'], "Fixed-size window counting minimum 'W' cells."),
  cf(7, '363B', 'Fence', 1100, ['dp', 'brute force'], 'Fixed-size window minimum sum with 1-based index.'),
  cf(7, '1341B', 'Nastya and Door', 1300, ['two pointers', 'greedy'], 'Counting strict interior peaks inside a window of size K.'),
  cf(7, '1790D', 'Matryoshkas', 1200, ['data structures', 'greedy'], 'Frequency transitions across consecutive values.'),

  // =========================================================================
  // STEP 8 — Prefix Sum and Difference Arrays (8 LC, 4 CF)
  // =========================================================================
  lc(8, 'A', 303, 'Range Sum Query - Immutable', 'Easy', 'M', '1D Prefix Sum', 'O(1) range sum query after O(N) build.'),
  lc(8, 'A', 724, 'Find Pivot Index', 'Easy', 'M', 'Prefix / Total sum', 'Comparing left sum against total - left - nums[i].'),
  lc(8, 'B', 560, 'Subarray Sum Equals K', 'Medium', 'M', 'Prefix Sum + HashMap', 'Essential pattern when negatives break sliding window.'),
  lc(8, 'B', 525, 'Contiguous Array', 'Medium', 'M', 'Prefix Sum + HashMap', 'Replacing 0 with -1 to find longest zero-sum subarray.'),
  lc(8, 'B', 974, 'Subarray Sums Divisible by K', 'Medium', 'M', 'Prefix Mod + HashMap', 'Handling negative remainders with ((rem % k) + k) % k.'),
  lc(8, 'B', 304, 'Range Sum Query 2D - Immutable', 'Medium', 'M', '2D Prefix Sum', 'Inclusion-exclusion formula for submatrix sums.'),
  lc(8, 'B', 1109, 'Corporate Flight Bookings', 'Medium', 'M', 'Difference Array', 'O(1) range additions followed by prefix sum sweep.'),
  lc(8, 'C', 1074, 'Number of Submatrices That Sum to Target', 'Hard', 'O', '2D Prefix + HashMap', 'Compressing 2D column pairs into 1D Subarray Sum Equals K.'),

  cf(8, '433B', "Kuriyama Mirai's Stones", 1200, ['dp', 'sortings'], 'Two prefix sum arrays (original & sorted) using long[].'),
  cf(8, '816B', 'Karen and Coffee', 1400, ['data structures', 'prefix'], 'Difference array + second prefix sum for range queries.'),
  cf(8, '276C', 'Little Girl and Maximum Sum', 1500, ['greedy', 'sortings'], 'Difference array to count query overlaps + greedy pairing.'),
  cf(8, '1398C', 'Good Subarrays', 1600, ['data structures', 'math'], 'Algebraic transform pre[r] - r == pre[l] - l + HashMap.'),

  // =========================================================================
  // STEP 9 — Binary Search (11 LC, 5 CF)
  // =========================================================================
  lc(9, 'A', 704, 'Binary Search', 'Easy', 'M', 'Standard BS', 'Exact match loop invariant (l <= r).'),
  lc(9, 'A', 35, 'Search Insert Position', 'Easy', 'M', 'Lower Bound', 'Canonical lower bound template.'),
  lc(9, 'A', 69, 'Sqrt(x)', 'Easy', 'M', 'BS on Answer', 'Overflow-safe integer square root (mid <= x / mid).', 'sqrtx'),
  lc(9, 'B', 34, 'Find First and Last Position of Element in Sorted Array', 'Medium', 'M', 'Lower & Upper Bound', 'Finding exact range of duplicates in O(log N).'),
  lc(9, 'B', 74, 'Search a 2D Matrix', 'Medium', 'M', 'Flattened 2D BS', 'Mapping 1D index to (mid / cols, mid % cols).'),
  lc(9, 'B', 153, 'Find Minimum in Rotated Sorted Array', 'Medium', 'M', 'Rotated BS', 'Comparing nums[mid] with nums[r].'),
  lc(9, 'B', 33, 'Search in Rotated Sorted Array', 'Medium', 'M', 'Rotated BS', 'Identifying which half is sorted at every step.'),
  lc(9, 'B', 875, 'Koko Eating Bananas', 'Medium', 'M', 'BS on Answer', 'Classic feasibility check predicate.'),
  lc(9, 'B', 1011, 'Capacity To Ship Packages Within D Days', 'Medium', 'M', 'BS on Answer', 'Min-max partitioning predicate pattern.'),
  lc(9, 'C', 410, 'Split Array Largest Sum', 'Hard', 'M', 'BS on Answer', 'Minimize the maximum subarray sum.'),
  lc(9, 'C', 4, 'Median of Two Sorted Arrays', 'Hard', 'O', 'Partition BS', 'O(log(min(M, N))) partition binary search.'),

  cf(9, '706B', 'Interesting drink', 1100, ['binary search', 'sortings'], 'Direct upper bound query after sorting.'),
  cf(9, '474B', 'Worms', 1200, ['binary search'], 'Prefix sums + lower bound lookup.'),
  cf(9, '1613C', 'Poisoned Dagger', 1200, ['binary search'], 'Clean introduction to Binary Search on Answer on CF.'),
  cf(9, '670D1', 'Magic Powder - 1', 1400, ['binary search', 'greedy'], 'BS on Answer with resource deficit tracking.'),
  cf(9, '371C', 'Hamburgers', 1600, ['binary search', 'brute force'], 'BS on Answer up to 10^13 using long.'),

  // =========================================================================
  // STEP 10 — Stacks (9 LC, 3 CF)
  // =========================================================================
  lc(10, 'A', 20, 'Valid Parentheses', 'Easy', 'M', 'Stack matching', 'Foundational LIFO nesting verification.'),
  lc(10, 'A', 496, 'Next Greater Element I', 'Easy', 'M', 'Monotonic Stack + Map', 'Introduces monotonic decreasing stack.'),
  lc(10, 'B', 155, 'Min Stack', 'Medium', 'M', 'Auxiliary state stack', 'O(1) minimum retrieval with paired state.'),
  lc(10, 'B', 150, 'Evaluate Reverse Polish Notation', 'Medium', 'M', 'Expression parsing', 'Operand pop order (b = pop(); a = pop(); a - b).'),
  lc(10, 'B', 739, 'Daily Temperatures', 'Medium', 'M', 'Monotonic Stack', 'Storing indices in stack to compute distances.'),
  lc(10, 'B', 735, 'Asteroid Collision', 'Medium', 'M', 'Simulation Stack', 'Multi-case collision resolution loop.'),
  lc(10, 'B', 853, 'Car Fleet', 'Medium', 'O', 'Sorting + Stack', 'Arrival-time monotonicity from target backward.'),
  lc(10, 'C', 84, 'Largest Rectangle in Histogram', 'Hard', 'M', 'Monotonic Stack', 'Finding previous & next smaller element in one pass.'),
  lc(10, 'C', 224, 'Basic Calculator', 'Hard', 'O', 'Expression Stack', 'Handling nested parentheses and unary signs.'),

  cf(10, '158C', 'Cd and pwd commands', 1400, ['data structures', 'implementation'], 'Directory path simulation using a stack.'),
  cf(10, '343B', 'Alternating Current', 1600, ['data structures', 'greedy'], 'Adjacent cancellation via stack (parentheses-like).'),
  cf(10, '5C', 'Longest Regular Bracket Sequence', 1900, ['data structures', 'dp'], 'Classic stack + DP bracket length counting.'),

  // =========================================================================
  // STEP 11 — Queues and Deques (6 LC, 3 CF)
  // =========================================================================
  lc(11, 'A', 232, 'Implement Queue using Stacks', 'Easy', 'M', 'Two Stacks', 'Amortized O(1) dequeue via lazy transfer.'),
  lc(11, 'A', 225, 'Implement Stack using Queues', 'Easy', 'M', 'Single Queue rotation', 'Rotating N-1 elements on push.'),
  lc(11, 'A', 933, 'Number of Recent Calls', 'Easy', 'M', 'Time-window Queue', 'Evicting expired timestamps from queue front.'),
  lc(11, 'B', 622, 'Design Circular Queue', 'Medium', 'M', 'Ring buffer', 'Modulo arithmetic (rear + 1) % capacity.'),
  lc(11, 'B', 649, 'Dota2 Senate', 'Medium', 'O', 'Two Queues / Greedy', 'Round-robin simulation with index offsets.'),
  lc(11, 'C', 862, 'Shortest Subarray with Sum at Least K', 'Hard', 'O', 'Prefix Sum + Monotonic Deque', 'Handling negative values in shortest subarray sum.'),

  cf(11, '266B', 'Queue at the School', 800, ['implementation'], 'Discrete-time queue swap simulation.'),
  cf(11, '1579E1', 'Permutation Minimization by Deque', 1000, ['greedy', 'data structures'], 'Direct greedy addFirst vs addLast on ArrayDeque.'),
  cf(11, '1180C', 'Valeriy and Deque', 1500, ['data structures', 'implementation'], 'Recognizing periodic cycle after max reaches front.'),

  // =========================================================================
  // STEP 12 — Linked Lists (10 LC, 0 CF)
  // =========================================================================
  lc(12, 'A', 206, 'Reverse Linked List', 'Easy', 'M', 'Pointer reversal', 'Master both iterative (3-pointer) and recursive forms.'),
  lc(12, 'A', 21, 'Merge Two Sorted Lists', 'Easy', 'M', 'Dummy node', 'Eliminates null-head edge cases cleanly.'),
  lc(12, 'A', 141, 'Linked List Cycle', 'Easy', 'M', 'Fast/Slow pointers', "Floyd's cycle detection in O(1) space."),
  lc(12, 'A', 876, 'Middle of the Linked List', 'Easy', 'M', 'Fast/Slow pointers', 'Foundation for merge-sorting and palindrome lists.'),
  lc(12, 'B', 19, 'Remove Nth Node From End of List', 'Medium', 'M', 'Fixed-gap pointers', 'One-pass removal using dummy + N-step lead pointer.'),
  lc(12, 'B', 143, 'Reorder List', 'Medium', 'M', 'Mid + Reverse + Merge', 'Combines three core linked list primitives.'),
  lc(12, 'B', 138, 'Copy List with Random Pointer', 'Medium', 'M', 'HashMap / Interweaving', 'Deep-copying arbitrary graph-like node references.'),
  lc(12, 'B', 146, 'LRU Cache', 'Medium', 'M', 'DLL + HashMap', 'One of the most frequently asked design problems.'),
  lc(12, 'C', 23, 'Merge k Sorted Lists', 'Hard', 'M', 'Min-Heap / Divide and Conquer', 'O(N log K) k-way merge using PriorityQueue.'),
  lc(12, 'C', 25, 'Reverse Nodes in k-Group', 'Hard', 'M', 'Group pointer wiring', 'Ultimate test of clean pointer rewiring.'),

  // =========================================================================
  // STEP 13 — Recursion (2 LC, 0 CF)
  // =========================================================================
  lc(13, 'A', 509, 'Fibonacci Number', 'Easy', 'M', 'Recursion tree', 'Visualizing overlapping subproblems (2^N vs N).'),
  lc(13, 'B', 50, 'Pow(x, n)', 'Medium', 'M', 'Binary Exponentiation', 'O(log N) divide & conquer; watch Integer.MIN_VALUE.', 'powx-n'),

  // =========================================================================
  // STEP 14 — Backtracking (8 LC, 0 CF)
  // =========================================================================
  lc(14, 'B', 22, 'Generate Parentheses', 'Medium', 'M', 'Backtracking / Pruning', 'Pruning invalid branches via open < n and close < open.'),
  lc(14, 'B', 78, 'Subsets', 'Medium', 'M', 'Backtracking', 'Include/exclude binary decision tree (2^N).'),
  lc(14, 'B', 39, 'Combination Sum', 'Medium', 'M', 'Backtracking', 'Unlimited reuse of elements with start index.'),
  lc(14, 'B', 46, 'Permutations', 'Medium', 'M', 'Backtracking / Visited', 'N! permutation tree with boolean[] used.'),
  lc(14, 'B', 79, 'Word Search', 'Medium', 'M', 'Grid Backtracking', '4-directional DFS with in-place visited marking.'),
  lc(14, 'B', 131, 'Palindrome Partitioning', 'Medium', 'O', 'Backtracking / Strings', 'Partitioning string prefixes recursively.'),
  lc(14, 'C', 51, 'N-Queens', 'Hard', 'M', 'Constraint Backtracking', 'O(1) diagonal attack checks using r-c and r+c.'),
  lc(14, 'C', 37, 'Sudoku Solver', 'Hard', 'O', 'Constraint Backtracking', 'Row, column, and 3×3 box state pruning.'),

  // =========================================================================
  // STEP 15 — Binary Trees (8 LC, 0 CF)
  // =========================================================================
  lc(15, 'A', 104, 'Maximum Depth of Binary Tree', 'Easy', 'M', 'Tree DFS', 'Foundational bottom-up tree recursion.'),
  lc(15, 'A', 226, 'Invert Binary Tree', 'Easy', 'M', 'Tree DFS', 'Swapping left/right subtrees recursively.'),
  lc(15, 'A', 543, 'Diameter of Binary Tree', 'Easy', 'M', 'Tree DFS / Global max', 'Updating global answer while returning subtree height.'),
  lc(15, 'B', 102, 'Binary Tree Level Order Traversal', 'Medium', 'M', 'Tree BFS', 'Level-by-level Queue size snapshot loop.'),
  lc(15, 'B', 236, 'Lowest Common Ancestor of a Binary Tree', 'Medium', 'M', 'Tree DFS', 'Post-order bubbling of found target nodes.'),
  lc(15, 'B', 105, 'Construct Binary Tree from Preorder and Inorder Traversal', 'Medium', 'M', 'Tree + HashMap', 'O(N) reconstruction using inorder index map.'),
  lc(15, 'C', 124, 'Binary Tree Maximum Path Sum', 'Hard', 'M', 'Tree DFS / DP', 'Clamping negative gains to 0; split vs. straight path.'),
  lc(15, 'C', 297, 'Serialize and Deserialize Binary Tree', 'Hard', 'M', 'Preorder / BFS', 'Encoding null markers for exact structural recovery.'),

  // =========================================================================
  // STEP 16 — Binary Search Trees (4 LC, 0 CF)
  // =========================================================================
  lc(16, 'A', 700, 'Search in a Binary Search Tree', 'Easy', 'M', 'BST Search', 'O(H) left/right pruning.'),
  lc(16, 'B', 98, 'Validate Binary Search Tree', 'Medium', 'M', 'BST Bounds', 'Passing (Long.MIN_VALUE, Long.MAX_VALUE) down.'),
  lc(16, 'B', 230, 'Kth Smallest Element in a BST', 'Medium', 'M', 'BST Inorder', 'Early termination during iterative/recursive inorder.'),
  lc(16, 'B', 450, 'Delete Node in a BST', 'Medium', 'M', 'BST Mutation', 'Replacing 2-child node with inorder successor.'),

  // =========================================================================
  // STEP 17 — Heaps (PriorityQueue) (5 LC, 0 CF)
  // =========================================================================
  lc(17, 'A', 703, 'Kth Largest Element in a Stream', 'Easy', 'M', 'Min-Heap (size K)', 'Core streaming Top-K heap maintenance.'),
  lc(17, 'A', 1046, 'Last Stone Weight', 'Easy', 'M', 'Max-Heap', 'Repeatedly extracting top two elements.'),
  lc(17, 'B', 973, 'K Closest Points to Origin', 'Medium', 'M', 'Max-Heap / Comparator', 'Comparing squared Euclidean distances without sqrt.'),
  lc(17, 'B', 621, 'Task Scheduler', 'Medium', 'M', 'Max-Heap + Queue', 'Cooldown scheduling with greedy frequency priority.'),
  lc(17, 'C', 295, 'Find Median from Data Stream', 'Hard', 'M', 'Two Heaps', 'Balancing lower Max-Heap and upper Min-Heap.'),

  // =========================================================================
  // STEP 18 — Tries (3 LC, 0 CF)
  // =========================================================================
  lc(18, 'B', 208, 'Implement Trie (Prefix Tree)', 'Medium', 'M', 'Trie', 'Core insert, search, and startsWith implementation.'),
  lc(18, 'B', 211, 'Design Add and Search Words Data Structure', 'Medium', 'M', 'Trie + DFS', "Wildcard '.' branching inside a Trie."),
  lc(18, 'C', 212, 'Word Search II', 'Hard', 'M', 'Trie + Grid Backtrack', 'Pruning dead Trie branches for massive speedup.'),

  // =========================================================================
  // STEP 19 — BFS (3 LC, 1 CF)
  // =========================================================================
  lc(19, 'B', 200, 'Number of Islands', 'Medium', 'M', 'Grid BFS / DFS', 'Connected components on a 2D grid.'),
  lc(19, 'B', 994, 'Rotting Oranges', 'Medium', 'M', 'Multi-Source BFS', 'Simultaneous wave propagation from all sources.'),
  lc(19, 'C', 127, 'Word Ladder', 'Hard', 'M', 'Implicit Graph BFS', 'Shortest transformation sequence in O(M²·N).'),

  cf(19, '520B', 'Two Buttons', 1400, ['bfs', 'greedy', 'graphs'], 'Shortest path on state-space graph via BFS.'),

  // =========================================================================
  // STEP 20 — DFS (2 LC, 2 CF)
  // =========================================================================
  lc(20, 'B', 133, 'Clone Graph', 'Medium', 'M', 'DFS + HashMap', 'Deep-cloning cyclic graphs without infinite loops.'),
  lc(20, 'B', 417, 'Pacific Atlantic Water Flow', 'Medium', 'M', 'Reverse Multi-DFS', 'Flowing uphill from ocean borders inward.'),

  cf(20, '500A', 'New Year Transportation', 1000, ['dfs', 'graphs'], 'Simple directed graph reachability.'),
  cf(20, '580C', 'Kefa and Park', 1500, ['dfs', 'trees'], 'Tree DFS tracking consecutive state constraints.'),

  // =========================================================================
  // STEP 21 — Topological Sort (2 LC, 1 CF)
  // =========================================================================
  lc(21, 'B', 207, 'Course Schedule', 'Medium', 'M', 'Topo Sort / Cycle', "Directed cycle detection via Kahn's algorithm."),
  lc(21, 'B', 210, 'Course Schedule II', 'Medium', 'M', 'Topo Sort', 'Returning a valid topological ordering.'),

  cf(21, '510C', 'Fox And Names', 1600, ['graphs', 'topo sort'], "Building character DAG + Kahn's topological sort."),

  // =========================================================================
  // STEP 22 — DSU / Union-Find (3 LC, 1 CF)
  // =========================================================================
  lc(22, 'B', 547, 'Number of Provinces', 'Medium', 'M', 'DSU / Adjacency Matrix', 'Counting disjoint components with Union-Find.'),
  lc(22, 'B', 684, 'Redundant Connection', 'Medium', 'M', 'DSU Cycle Detection', 'Detecting the first edge that closes a cycle.'),
  lc(22, 'B', 721, 'Accounts Merge', 'Medium', 'O', 'DSU + HashMap', 'Unioning string entities into equivalence classes.'),

  cf(22, '1167C', 'News Distribution', 1400, ['dsu', 'dfs'], 'DSU component size tracking across groups.'),

  // =========================================================================
  // STEP 23 — Dijkstra and Advanced Shortest Paths (3 LC, 1 CF)
  // =========================================================================
  lc(23, 'B', 743, 'Network Delay Time', 'Medium', 'M', 'Dijkstra', 'Canonical single-source weighted shortest path.'),
  lc(23, 'B', 787, 'Cheapest Flights Within K Stops', 'Medium', 'M', 'Bellman-Ford / BFS', 'K+1 edge-relaxation rounds with temp array copy.'),
  lc(23, 'B', 1631, 'Path With Minimum Effort', 'Medium', 'M', 'Minimax Dijkstra', 'Modifying relaxation to max(effort, absDiff).'),

  cf(23, '20C', 'Dijkstra?', 1900, ['graphs', 'shortest paths'], 'Full Dijkstra with long[] dist & path reconstruction.'),

  // =========================================================================
  // STEP 24 — Minimum Spanning Tree (1 LC, 0 CF)
  // =========================================================================
  lc(24, 'B', 1584, 'Min Cost to Connect All Points', 'Medium', 'M', 'Prim / Kruskal MST', 'Complete graph MST; great for comparing Prim vs Kruskal.'),

  // =========================================================================
  // STEP 25 — Greedy (4 LC, 1 CF)
  // =========================================================================
  lc(25, 'B', 55, 'Jump Game', 'Medium', 'M', 'Greedy reachability', 'Tracking farthest reachable index in O(N).'),
  lc(25, 'B', 45, 'Jump Game II', 'Medium', 'M', 'Greedy BFS-like', 'Minimum jumps via level-end boundary tracking.'),
  lc(25, 'B', 134, 'Gas Station', 'Medium', 'M', 'Greedy reset', 'Why a negative tank eliminates all prior starts.'),
  lc(25, 'B', 435, 'Non-overlapping Intervals', 'Medium', 'M', 'Interval Greedy', 'Sort by end time to maximize kept intervals.'),

  cf(25, '996A', 'Hit the Lottery', 800, ['dp', 'greedy'], 'When canonical coin denominations allow greedy.'),

  // =========================================================================
  // STEP 26 — 1D DP (5 LC, 4 CF)
  // =========================================================================
  lc(26, 'A', 70, 'Climbing Stairs', 'Easy', 'M', '1D DP', 'Practice all 4 stages (Rec -> Memo -> Tab -> O(1)).'),
  lc(26, 'B', 198, 'House Robber', 'Medium', 'M', '1D DP (Take/Skip)', 'Core non-adjacent selection recurrence.'),
  lc(26, 'B', 322, 'Coin Change', 'Medium', 'M', 'Unbounded Knapsack', 'Minimum coins to form target amount.'),
  lc(26, 'B', 300, 'Longest Increasing Subsequence', 'Medium', 'M', '1D DP / Patience BS', 'Learn both O(N²) DP and O(N log N) binary search.'),
  lc(26, 'B', 139, 'Word Break', 'Medium', 'M', '1D DP + HashSet', 'Prefix segmentation DP.'),

  cf(26, '189A', 'Cut Ribbon', 1300, ['dp', 'brute force'], 'Classic 1D unbounded knapsack maximization.'),
  cf(26, '455A', 'Boredom', 1500, ['dp'], 'House Robber on value frequencies using long[].'),
  cf(26, '698A', 'Vacations', 1400, ['dp'], 'State-machine DP with 3 daily choices.'),
  cf(26, '1195C', 'Basketball Exercise', 1400, ['dp'], 'Two-row alternating selection DP.'),

  // =========================================================================
  // STEP 27 — 2D DP (5 LC, 0 CF)
  // =========================================================================
  lc(27, 'B', 62, 'Unique Paths', 'Medium', 'M', 'Grid 2D DP', 'Introduces 2D grid transitions & 1D row rolling.'),
  lc(27, 'B', 1143, 'Longest Common Subsequence', 'Medium', 'M', 'Two-String 2D DP', 'Foundation for almost all string DP problems.'),
  lc(27, 'B', 416, 'Partition Equal Subset Sum', 'Medium', 'M', '0/1 Knapsack', 'Backward inner loop for O(Target) space.'),
  lc(27, 'B', 72, 'Edit Distance', 'Medium', 'M', 'Two-String 2D DP', 'Insert, delete, replace state transitions.'),
  lc(27, 'C', 312, 'Burst Balloons', 'Hard', 'O', 'Interval DP', 'Thinking in reverse: choosing the last balloon to burst.'),
];

export const PROBLEMS_BY_ID: Record<string, Problem> = Object.fromEntries(
  PROBLEMS.map((p) => [p.id, p])
);

export const LC_PROBLEMS = PROBLEMS.filter((p) => p.platform === 'lc');
export const CF_PROBLEMS = PROBLEMS.filter((p) => p.platform === 'cf');
