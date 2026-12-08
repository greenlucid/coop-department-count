import { readFileSync } from "node:fs";
import { readBelenios } from "./belenios.ts";
import { type College, type Line, count } from "./count.ts";
import { type Fraction, toNumber, toText } from "./fraction.ts";

type CollegeInput = { name: string; weight: number; ballots?: number[][]; belenios?: number[][][] };
type Input = { departments: string[]; colleges: CollegeInput[] };

const args = process.argv.slice(2);
const json = args.includes("--json");
const path = args.find((a) => !a.startsWith("--"));
if (!path) {
  console.error("usage: node src/cli.ts <election.json> [--json]");
  process.exit(1);
}

const input = JSON.parse(readFileSync(path, "utf8")) as Input;
const notes: string[] = [];
const colleges: College[] = input.colleges.map((c) => {
  if (c.ballots && c.belenios) throw new Error(`${c.name}: give "ballots" or "belenios", not both`);
  if (!c.belenios) return { name: c.name, weight: c.weight, ballots: c.ballots ?? [] };
  if (c.belenios.length !== 1) throw new Error(`${c.name}: the Belenios result must hold exactly one question`);
  const read = readBelenios(c.belenios[0], input.departments.length);
  notes.push(`${c.name}: ${read.ballots.length} counted, ${read.blank} blank, ${read.invalid.length} invalid${read.invalid.length ? " " + JSON.stringify(read.invalid) : ""}`);
  return { name: c.name, weight: c.weight, ballots: read.ballots };
});

const result = count({ departments: input.departments, colleges });
const pct = (f: Fraction) => (toNumber(f) * 100).toFixed(2) + "%";
const exact = (l: Line) => ({ median: toText(l.median), medianPart: toText(l.medianPart), squaresPart: toText(l.squaresPart), share: toText(l.share) });

if (json) {
  console.log(
    JSON.stringify(
      {
        ballotsCounted: result.ballotsCounted,
        notes,
        departments: result.departments.map((d) => ({ department: d.department, ...exact(d), created: d.created, shareAfterFloor: toText(d.shareAfterFloor) })),
        generalBudget: { ...exact(result.generalBudget), shareAfterFloor: toText(result.generalBudget.shareAfterFloor) },
      },
      null,
      2,
    ),
  );
} else {
  for (const n of notes) console.log(n);
  console.log(`Ballots counted: ${result.ballotsCounted}`);
  const row = (name: string, l: Line, after: string) => [name, pct(l.median), pct(l.medianPart), pct(l.squaresPart), pct(l.share), after];
  const rows = [
    ["", "Median", "Median part", "Squares part", "Share", "After the 1% floor"],
    ...result.departments.map((d) => row(d.department, d, d.created ? pct(d.shareAfterFloor) : "not created")),
    row("General budget", result.generalBudget, pct(result.generalBudget.shareAfterFloor)),
  ];
  const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)));
  for (const r of rows) console.log(r.map((c, i) => c.padEnd(widths[i])).join("  "));
  console.log("Exact shares: " + [...result.departments.map((d) => `${d.department} ${toText(d.share)}`), `General budget ${toText(result.generalBudget.share)}`].join(", "));
}
