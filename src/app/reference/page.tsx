'use client';

import * as React from 'react';
import { BookOpen, Check, Copy, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  BASIC_MATH_TABLE,
  DSU_REFERENCE_CODE,
  FAST_IO_TEMPLATE,
  JAVA_COLLECTIONS_TABLE,
  JAVA_FUNDAMENTALS,
} from '@/data/reference';

function CopyCodeBlock({ title, code }: { title: string; code: string }) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
      <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-100 px-4 py-2 text-xs font-semibold dark:border-zinc-800 dark:bg-zinc-900">
        <span>{title}</span>
        <Button type="button" size="sm" variant="ghost" onClick={() => void handleCopy()} className="h-7 px-2 text-xs">
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <pre className="overflow-x-auto bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export default function ReferencePage() {
  const [q, setQ] = React.useState('');
  const ql = q.trim().toLowerCase();

  const filteredCollections = JAVA_COLLECTIONS_TABLE.filter(
    (r) =>
      !ql ||
      r.javaClass.toLowerCase().includes(ql) ||
      r.coreOperations.toLowerCase().includes(ql) ||
      r.caveats.toLowerCase().includes(ql)
  );

  const filteredMath = BASIC_MATH_TABLE.filter(
    (r) =>
      !ql ||
      r.topic.toLowerCase().includes(ql) ||
      r.formulas.toLowerCase().includes(ql) ||
      r.javaNotes.toLowerCase().includes(ql)
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-[#ffa116]" />
            Step 0 Java Reference
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Java basics, Fast I/O, collections complexity, math formulas, and DSU template.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter tables..."
            aria-label="Filter reference tables"
            className="pl-9"
          />
        </div>
      </div>

      {/* 2.1 Core Java Fundamentals */}
      <section id="java-toolkit" className="scroll-mt-20 space-y-4">
        <h2 className="text-lg font-bold">Java Basics</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {JAVA_FUNDAMENTALS.map((sec) => (
            <Card key={sec.title}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{sec.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                  {sec.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* 2.2 Fast I/O Template */}
      <section id="fast-io" className="scroll-mt-20 space-y-3">
        <div>
          <h2 className="text-lg font-bold">Fast I/O Template (Codeforces)</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Use <code>BufferedReader</code> + <code>StringTokenizer</code> +{' '}
            <code>StringBuilder</code> instead of <code>Scanner</code> to avoid TLE when N ≥ 10⁵.
          </p>
        </div>
        <CopyCodeBlock title="Main.java — Fast I/O Template" code={FAST_IO_TEMPLATE} />
      </section>

      {/* 2.3 Collections Complexity */}
      <section id="collections" className="scroll-mt-20">
        <Card>
          <CardHeader>
            <CardTitle>Java Collections Complexity</CardTitle>
            <CardDescription>
              Time complexities and common interview/Codeforces gotchas.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                  <th className="px-3 py-2.5">Java Class</th>
                  <th className="px-3 py-2.5">Core Operations</th>
                  <th className="px-3 py-2.5">Time Complexity</th>
                  <th className="px-3 py-2.5">Key Caveats &amp; Interview Notes</th>
                </tr>
              </thead>
              <tbody>
                {filteredCollections.map((row) => (
                  <tr
                    key={row.javaClass}
                    className="border-b border-zinc-100 last:border-0 dark:border-zinc-800/70"
                  >
                    <td className="px-3 py-2.5 font-mono font-semibold text-[#c97800] dark:text-[#ffa116]">
                      {row.javaClass}
                    </td>
                    <td className="px-3 py-2.5 font-mono">{row.coreOperations}</td>
                    <td className="px-3 py-2.5 font-mono">{row.timeComplexity}</td>
                    <td className="px-3 py-2.5 text-zinc-600 dark:text-zinc-300">{row.caveats}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </section>

      {/* 3. Basic Mathematics */}
      <section id="math-table" className="scroll-mt-20">
        <Card>
          <CardHeader>
            <CardTitle>Basic Math (8 Topics)</CardTitle>
            <CardDescription>
              Number theory &amp; combinatorics formulas for Java.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                  <th className="px-3 py-2.5">Math Topic</th>
                  <th className="px-3 py-2.5">Core Formulas &amp; Algorithms</th>
                  <th className="px-3 py-2.5">Java Implementation Notes</th>
                </tr>
              </thead>
              <tbody>
                {filteredMath.map((row) => (
                  <tr
                    key={row.topic}
                    className="border-b border-zinc-100 last:border-0 dark:border-zinc-800/70"
                  >
                    <td className="px-3 py-2.5 font-semibold whitespace-nowrap">{row.topic}</td>
                    <td className="px-3 py-2.5 text-zinc-700 dark:text-zinc-300">{row.formulas}</td>
                    <td className="px-3 py-2.5 text-zinc-600 dark:text-zinc-400">{row.javaNotes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </section>

      {/* DSU Reference Implementation */}
      <section id="dsu-reference" className="scroll-mt-20 space-y-3">
        <div>
          <h2 className="text-lg font-bold">
            DSU Template (Path Compression + Union by Size)
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Used in Step 22 (Union-Find) and Step 24 (Kruskal&apos;s MST).
          </p>
        </div>
        <CopyCodeBlock title="DSU.java — Path Compression + Union by Size" code={DSU_REFERENCE_CODE} />
      </section>
    </div>
  );
}
