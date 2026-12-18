export const JAVA_FUNDAMENTALS = [
  {
    title: 'Primitives vs. Wrappers & Overflow',
    points: [
      'Use int (up to ≈ 2.14 × 10⁹) and long (up to ≈ 9.22 × 10¹⁸).',
      'Prefer int[] over ArrayList<Integer> in tight loops and DP tables to avoid autoboxing overhead.',
      'Cast to long before multiplying two large int values: (long) a * b.',
    ],
  },
  {
    title: 'Control Flow, Methods & Arrays',
    points: [
      'Master loops, multidimensional arrays (int[][] grid), and defensive null checks.',
      'Object references are passed by value: mutating an array or object inside a method persists, while reassigning the reference does not.',
    ],
  },
  {
    title: 'OOP, Generics & Custom Nodes',
    points: [
      'Write clean static inner classes: static class Node { int val; Node next; }.',
      'Use generic containers like class Pair<K, V>.',
      'For custom sorting via Comparable<T> / Comparator<T>, always use Integer.compare(a, b) instead of a - b to prevent integer overflow.',
    ],
  },
  {
    title: 'Recursion & Call Stack',
    points: [
      'Every recursive call allocates a stack frame; Java default thread stack supports roughly 5,000–10,000 frames.',
      'On Codeforces with N = 2 × 10⁵ linear graphs, convert deep DFS to iterative stacks or spawn a larger stack thread if needed.',
      'Recursion Tree formula: Total Time = (Nodes in Tree) × (Work per Node), Stack Space = Maximum Depth.',
    ],
  },
];

export const FAST_IO_TEMPLATE = `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StringBuilder out = new StringBuilder();
        StringTokenizer st = new StringTokenizer(br.readLine());
        int t = Integer.parseInt(st.nextToken());
        while (t-- > 0) {
            st = new StringTokenizer(br.readLine());
            int n = Integer.parseInt(st.nextToken());
            out.append(n).append('\\n');
        }
        System.out.print(out);
    }
}`;

export const DSU_REFERENCE_CODE = `class DSU {
    int[] parent, size;

    DSU(int n) {
        parent = new int[n];
        size = new int[n];
        for (int i = 0; i < n; i++) {
            parent[i] = i;
            size[i] = 1;
        }
    }

    int find(int x) {
        return parent[x] == x ? x : (parent[x] = find(parent[x])); // Path compression
    }

    boolean union(int a, int b) {
        int ra = find(a), rb = find(b);
        if (ra == rb) return false; // Already connected (cycle detected)
        if (size[ra] < size[rb]) {
            int t = ra;
            ra = rb;
            rb = t;
        }
        parent[rb] = ra;
        size[ra] += size[rb];
        return true;
    }
}`;

export interface CollectionsComplexityRow {
  javaClass: string;
  coreOperations: string;
  timeComplexity: string;
  caveats: string;
}

export const JAVA_COLLECTIONS_TABLE: CollectionsComplexityRow[] = [
  {
    javaClass: 'ArrayList<T>',
    coreOperations: 'get, add(end), add(i)',
    timeComplexity: 'O(1), O(1) amort., O(N)',
    caveats: 'Backed by resizing array. remove(0) is O(N).',
  },
  {
    javaClass: 'StringBuilder',
    coreOperations: 'append, reverse, toString',
    timeComplexity: 'O(1) amort., O(N), O(N)',
    caveats: 'Mandatory for string building in loops; String + in loops is O(N²).',
  },
  {
    javaClass: 'HashMap / HashSet',
    coreOperations: 'get, put, containsKey',
    timeComplexity: 'O(1) avg / O(N) worst',
    caveats:
      'Use getOrDefault and computeIfAbsent. Worst-case O(log N) in Java 8+ with treeified buckets, but anti-hash tests exist on CF.',
  },
  {
    javaClass: 'TreeMap / TreeSet',
    coreOperations: 'put, floorKey, ceilingKey',
    timeComplexity: 'O(log N) guaranteed',
    caveats: 'Red-Black Tree. Essential for ordered range queries and sliding windows.',
  },
  {
    javaClass: 'ArrayDeque<T>',
    coreOperations: 'push/pop, offer/poll',
    timeComplexity: 'O(1) amortized',
    caveats: 'Preferred over legacy Stack and LinkedList. Does not allow null.',
  },
  {
    javaClass: 'PriorityQueue<T>',
    coreOperations: 'offer, poll, peek',
    timeComplexity: 'O(log N), O(log N), O(1)',
    caveats: 'Binary Min-Heap by default. remove(obj) is O(N) — avoid it.',
  },
  {
    javaClass: 'Arrays.sort()',
    coreOperations: 'Primitives vs. Objects',
    timeComplexity: 'O(N log N) avg',
    caveats:
      'Dual-Pivot Quicksort for int[] (can degrade to O(N²) on Codeforces hacks — shuffle or use Integer[] / TimSort).',
  },
];

export interface MathTopicRow {
  topic: string;
  formulas: string;
  javaNotes: string;
}

export const BASIC_MATH_TABLE: MathTopicRow[] = [
  {
    topic: 'Primes & Sieve',
    formulas: 'Trial division up to √N in O(√N). Sieve of Eratosthenes finds all primes ≤ N in O(N log log N).',
    javaNotes: 'Use boolean[] isComposite = new boolean[n + 1]; start inner loop at i * i.',
  },
  {
    topic: 'GCD & LCM',
    formulas: 'Euclidean: gcd(a, b) = gcd(b, a % b) in O(log(min(a, b))). lcm(a, b) = (a / gcd(a, b)) * b.',
    javaNotes: 'Always divide by gcd before multiplying to avoid long overflow.',
  },
  {
    topic: 'Modulo Arithmetic',
    formulas: '(a + b) % M, (a × b) % M, subtraction: ((a - b) % M + M) % M. Common modulus: M = 10⁹ + 7.',
    javaNotes: "Java's % can return negative values for negative dividends; always add M and mod again.",
  },
  {
    topic: 'Binary Exponentiation',
    formulas: 'Compute a^b mod M in O(log b) by squaring base and halving exponent.',
    javaNotes: "Also gives modular inverse when M is prime via Fermat's Little Theorem: a^(M−2) mod M.",
  },
  {
    topic: 'Divisibility & Factors',
    formulas: 'Iterate i = 1 to i * i ≤ n; if n % i == 0, both i and n / i are divisors.',
    javaNotes: "Watch for perfect squares (i != n / i) so you don't double-count.",
  },
  {
    topic: 'Digit Manipulation',
    formulas: 'Extract last digit via n % 10, drop last digit via n / 10. Digits = ⌊log10(n)⌋ + 1.',
    javaNotes: 'Check overflow before rev = rev * 10 + digit on 32-bit integer problems.',
  },
  {
    topic: 'Logarithms',
    formulas: 'log₂(N) = number of times N can be halved (binary search, balanced tree height, bit length).',
    javaNotes: 'Fast integer floor log₂ in Java: 31 - Integer.numberOfLeadingZeros(n).',
  },
  {
    topic: 'Permutations & Comb.',
    formulas: 'nPr = n! / (n − r)!, nCr = n! / (r!(n − r)!). Pascal: C(n, r) = C(n−1, r−1) + C(n−1, r).',
    javaNotes: 'Precompute factorials and inverse factorials mod 10⁹ + 7 for O(1) nCr queries.',
  },
];

export const CF_RATING_LADDER = [
  {
    stage: 1,
    range: '800–1000',
    min: 800,
    max: 1000,
    rankName: 'Newbie',
    focus: 'Implementation, basic math, fast I/O, simple arrays & strings.',
  },
  {
    stage: 2,
    range: '1100–1200',
    min: 1100,
    max: 1200,
    rankName: 'Pupil',
    focus: 'Greedy, sorting, basic binary search — build pattern fluency.',
  },
  {
    stage: 3,
    range: '1300–1400',
    min: 1300,
    max: 1400,
    rankName: 'Pupil / Specialist',
    focus: 'Two pointers, prefix sums, basic DP and graphs — develop consistency.',
  },
  {
    stage: 4,
    range: '1500–1600',
    min: 1500,
    max: 1600,
    rankName: 'Specialist / Expert',
    focus: 'Multi-concept problems, DSU, Dijkstra, state DP.',
  },
  {
    stage: 5,
    range: '1700–1900',
    min: 1700,
    max: 1900,
    rankName: 'Expert / Candidate Master',
    focus: 'Attempt only after strong foundations across Phases 1–5.',
  },
  {
    stage: 6,
    range: '2000+',
    min: 2000,
    max: 3500,
    rankName: 'Candidate Master+',
    focus: 'Optional expert material.',
  },
] as const;

export const CONTEST_CONSTRAINT_RULES = [
  { maxN: 10, complexity: 'O(N!) / O(2^N)', patterns: 'Permutations, brute force backtracking' },
  { maxN: 20, complexity: 'O(2^N) / O(N · 2^N)', patterns: 'Backtracking, subset enumeration, Bitmask DP' },
  { maxN: 500, complexity: 'O(N³)', patterns: 'Floyd-Warshall, Interval DP, 3D DP' },
  { maxN: 1000, complexity: 'O(N²)', patterns: '2D DP, nested loops, dense graph matrix' },
  { maxN: 100000, complexity: 'O(N log N) or O(N)', patterns: 'Sorting, Binary Search, Heap, Segment/Fenwick, DSU' },
  { maxN: 200000, complexity: 'O(N) or O(N log N)', patterns: 'Two Pointers, Sliding Window, Prefix Sum, BFS/DFS, Dijkstra' },
  { maxN: 1000000000, complexity: 'O(√N) or O(log N)', patterns: 'Math, Binary Search on Answer, Binary Exponentiation' },
] as const;
