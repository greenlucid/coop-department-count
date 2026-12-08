import { type Fraction, ZERO, add, cmp, div, frac, isZero, mul, sub, sum } from "./fraction.ts";

export const FULL = 100;
export const FLOOR = frac(1, 100);
const ONE = frac(1);
const TWO = frac(2);

export type College = { name: string; weight: number; ballots: number[][] };
export type Election = { departments: string[]; colleges: College[] };

export type Line = {
  median: Fraction;
  medianPart: Fraction;
  squaresPart: Fraction;
  share: Fraction;
};

export type DepartmentResult = Line & { department: string; created: boolean; shareAfterFloor: Fraction };

export type Result = {
  ballotsCounted: number;
  departments: DepartmentResult[];
  generalBudget: Line & { shareAfterFloor: Fraction };
};

type Row = { weight: Fraction; gives: Fraction[]; squares: Fraction[] };

const toRow = (percentages: number[], count: number, weight: Fraction, where: string): Row => {
  if (percentages.length !== count) throw new Error(`${where}: expected ${count} percentages, got ${percentages.length}`);
  for (const p of percentages)
    if (!Number.isInteger(p) || p < 0 || p > FULL) throw new Error(`${where}: ${p} is not a whole percentage from 0 to ${FULL}`);
  const total = percentages.reduce((a, p) => a + p, 0);
  const divisor = Math.max(total, FULL);
  const departments = percentages.map((p) => frac(p, divisor));
  const gives = [...departments, sub(ONE, sum(departments))];
  const squared = gives.map((g) => mul(g, g));
  const squaredTotal = sum(squared);
  return { weight, gives, squares: squared.map((s) => div(s, squaredTotal)) };
};

const toRows = (election: Election): Row[] => {
  const rows: Row[] = [];
  for (const college of election.colleges) {
    if (!Number.isInteger(college.weight) || college.weight <= 0) throw new Error(`${college.name}: weight must be a positive whole number`);
    if (!college.ballots.length) continue;
    const weight = frac(college.weight, college.ballots.length);
    college.ballots.forEach((ballot, i) => rows.push(toRow(ballot, election.departments.length, weight, `${college.name} ballot ${i + 1}`)));
  }
  return rows;
};

const weightedMedian = (rows: Row[], column: number, half: Fraction): Fraction => {
  const sorted = rows.map((r) => ({ value: r.gives[column], weight: r.weight })).sort((a, b) => cmp(a.value, b.value));
  let carried = ZERO;
  for (const { value, weight } of sorted) {
    carried = add(carried, weight);
    if (cmp(carried, half) >= 0) return value;
  }
  return ZERO;
};

export const count = (election: Election): Result => {
  const names = election.departments;
  if (new Set(names).size !== names.length) throw new Error("department names must be unique");
  const rows = toRows(election);
  const none: Line = { median: ZERO, medianPart: ZERO, squaresPart: ZERO, share: ZERO };
  const all: Line = { median: ONE, medianPart: ONE, squaresPart: ONE, share: ONE };
  if (!rows.length)
    return {
      ballotsCounted: 0,
      departments: names.map((department) => ({ department, ...none, created: false, shareAfterFloor: ZERO })),
      generalBudget: { ...all, shareAfterFloor: ONE },
    };

  const columns = names.length + 1;
  const weightTotal = sum(rows.map((r) => r.weight));
  const half = div(weightTotal, TWO);
  const lines: Line[] = [];
  const medians = Array.from({ length: columns }, (_, c) => weightedMedian(rows, c, half));
  const medianTotal = sum(medians);
  for (let c = 0; c < columns; c++) {
    const squaresPart = div(sum(rows.map((r) => mul(r.weight, r.squares[c]))), weightTotal);
    const medianPart = isZero(medianTotal) ? squaresPart : div(medians[c], medianTotal);
    lines.push({ median: medians[c], medianPart, squaresPart, share: div(add(medianPart, squaresPart), TWO) });
  }

  const departmentLines = lines.slice(0, names.length);
  const generalBudget = lines[names.length];
  const created = departmentLines.map((l) => cmp(l.share, FLOOR) >= 0);
  const departmentsTotal = sum(departmentLines.map((l) => l.share));
  const createdTotal = sum(departmentLines.filter((_, i) => created[i]).map((l) => l.share));
  const noneCreated = isZero(createdTotal);

  return {
    ballotsCounted: rows.length,
    departments: names.map((department, i) => ({
      department,
      ...departmentLines[i],
      created: created[i],
      shareAfterFloor: created[i] ? div(mul(departmentLines[i].share, departmentsTotal), createdTotal) : ZERO,
    })),
    generalBudget: { ...generalBudget, shareAfterFloor: noneCreated ? ONE : generalBudget.share },
  };
};
