import { type Fraction, ZERO, add, cmp, div, frac, isZero, mul, sub, sum } from "./fraction.ts";

const ONE = frac(1);

export const MAX_RATING = 10;
export const FULL_BALLOT = 100;
export const FLOOR = frac(1, 100);

export type College = { name: string; weight: number; ballots: number[][] };
export type Election = { departments: string[]; colleges: College[] };

export type DepartmentResult = {
  department: string;
  median: number;
  medianPart: Fraction;
  squaresPart: Fraction;
  share: Fraction;
  created: boolean;
  shareAfterFloor: Fraction;
};

export type Result = {
  ballotsCounted: number;
  generalBudgetSquaresPart: Fraction;
  generalBudgetShare: Fraction;
  departments: DepartmentResult[];
};

type Weighted = { weight: Fraction; ratings: number[] };

const checkBallot = (ratings: number[], count: number, where: string) => {
  if (ratings.length !== count) throw new Error(`${where}: expected ${count} ratings, got ${ratings.length}`);
  for (const r of ratings)
    if (!Number.isInteger(r) || r < 0 || r > MAX_RATING) throw new Error(`${where}: rating ${r} is not a whole number from 0 to ${MAX_RATING}`);
};

const weigh = (election: Election): Weighted[] => {
  const out: Weighted[] = [];
  for (const college of election.colleges) {
    if (!Number.isInteger(college.weight) || college.weight <= 0) throw new Error(`${college.name}: weight must be a positive whole number`);
    if (!college.ballots.length) continue;
    const weight = frac(college.weight, college.ballots.length);
    college.ballots.forEach((ratings, i) => {
      checkBallot(ratings, election.departments.length, `${college.name} ballot ${i + 1}`);
      out.push({ weight, ratings });
    });
  }
  return out;
};

const weightedMedian = (ballots: Weighted[], index: number, half: Fraction): number => {
  const byRating = new Map<number, Fraction>();
  for (const b of ballots) byRating.set(b.ratings[index], add(byRating.get(b.ratings[index]) ?? ZERO, b.weight));
  let carried = ZERO;
  for (let rating = 0; rating <= MAX_RATING; rating++) {
    carried = add(carried, byRating.get(rating) ?? ZERO);
    if (cmp(carried, half) >= 0) return rating;
  }
  return MAX_RATING;
};

const percentGiven = (ballots: Weighted[], count: number): Fraction[] => {
  const given = Array.from({ length: count }, () => ZERO);
  for (const b of ballots) {
    const squares = b.ratings.map((r) => r * r);
    const total = squares.reduce((a, s) => a + s, 0);
    const divisor = Math.max(total, FULL_BALLOT);
    squares.forEach((s, i) => {
      given[i] = add(given[i], mul(b.weight, frac(s, divisor)));
    });
  }
  return given;
};

export const count = (election: Election): Result => {
  const names = election.departments;
  if (new Set(names).size !== names.length) throw new Error("department names must be unique");
  const ballots = weigh(election);
  const empty = (department: string): DepartmentResult => ({
    department,
    median: 0,
    medianPart: ZERO,
    squaresPart: ZERO,
    share: ZERO,
    created: false,
    shareAfterFloor: ZERO,
  });
  if (!ballots.length) return { ballotsCounted: 0, generalBudgetSquaresPart: ONE, generalBudgetShare: ONE, departments: names.map(empty) };

  const weightTotal = sum(ballots.map((b) => b.weight));
  const half = div(weightTotal, frac(2));
  const medians = names.map((_, i) => weightedMedian(ballots, i, half));
  const given = percentGiven(ballots, names.length);
  const givenTotal = sum(given);
  if (isZero(givenTotal))
    return { ballotsCounted: ballots.length, generalBudgetSquaresPart: ONE, generalBudgetShare: ONE, departments: names.map((d, i) => ({ ...empty(d), median: medians[i] })) };

  const medianTotal = medians.reduce((a, m) => a + m, 0);
  const squaresParts = given.map((g) => div(g, weightTotal));
  const medianParts = medians.map((m, i) => (medianTotal ? frac(m, medianTotal) : div(given[i], givenTotal)));
  const shares = names.map((_, i) => div(add(medianParts[i], squaresParts[i]), frac(2)));
  const created = shares.map((s) => cmp(s, FLOOR) >= 0);
  const createdTotal = sum(shares.filter((_, i) => created[i]));
  const departmentsTotal = sum(shares);
  const noneCreated = isZero(createdTotal);

  return {
    ballotsCounted: ballots.length,
    generalBudgetSquaresPart: sub(ONE, sum(squaresParts)),
    generalBudgetShare: noneCreated ? ONE : sub(ONE, departmentsTotal),
    departments: names.map((department, i) => ({
      department,
      median: medians[i],
      medianPart: medianParts[i],
      squaresPart: squaresParts[i],
      share: shares[i],
      created: created[i],
      shareAfterFloor: created[i] ? div(mul(shares[i], departmentsTotal), createdTotal) : ZERO,
    })),
  };
};
