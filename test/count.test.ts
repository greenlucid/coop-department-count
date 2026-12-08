import assert from "node:assert/strict";
import { test } from "node:test";
import { readBelenios } from "../src/belenios.ts";
import { count } from "../src/count.ts";
import { add, toText } from "../src/fraction.ts";

const repeat = (ballot: number[], times: number) => Array.from({ length: times }, () => ballot);
const one = (ballots: number[][]) => [{ name: "All", weight: 100, ballots }];
const shares = (r: ReturnType<typeof count>) => r.departments.map((d) => toText(d.share));

test("the example in the resolution", () => {
  const r = count({ departments: ["A", "B", "C"], colleges: one([...repeat([10, 10, 0], 60), ...repeat([0, 0, 10], 40)]) });
  assert.deepEqual(r.departments.map((d) => toText(d.medianPart)), ["1/2", "1/2", "0"]);
  assert.deepEqual(r.departments.map((d) => toText(d.squaresPart)), ["3/10", "3/10", "2/5"]);
  assert.deepEqual(shares(r), ["2/5", "2/5", "1/5"]);
});

test("one department rated 10 and the rest 0 gives the proportional count in the squares part", () => {
  const r = count({ departments: ["A", "B"], colleges: one([...repeat([10, 0], 55), ...repeat([0, 10], 45)]) });
  assert.deepEqual(r.departments.map((d) => toText(d.squaresPart)), ["11/20", "9/20"]);
});

test("fielding more departments does not raise a group's total", () => {
  const colleges = (extra: number) => [
    { name: "Founders", weight: 40, ballots: [[0, 10, ...Array(extra).fill(10)], [10, 0, ...Array(extra).fill(0)]] },
    { name: "Others", weight: 60, ballots: repeat([10, 3, ...Array(extra).fill(0)], 12) },
  ];
  const alone = count({ departments: ["A", "B"], colleges: colleges(0) });
  const cloned = count({ departments: ["A", "B", "B2", "B3"], colleges: colleges(2) });
  const group = cloned.departments.slice(1).map((d) => d.share).reduce(add);
  assert.equal(toText(group), toText(alone.departments[1].share));
});

test("college weights are split among the ballots cast in each college", () => {
  const r = count({
    departments: ["A", "B"],
    colleges: [
      { name: "Founders", weight: 40, ballots: [[10, 0], [10, 0]] },
      { name: "Producers", weight: 35, ballots: repeat([0, 10], 7) },
      { name: "Users", weight: 25, ballots: repeat([0, 10], 50) },
    ],
  });
  assert.deepEqual(r.departments.map((d) => toText(d.squaresPart)), ["2/5", "3/5"]);
  assert.deepEqual(r.departments.map((d) => d.median), [0, 10]);
});

test("the weighted median is the smallest rating reaching half of the weight", () => {
  const r = count({ departments: ["A", "B"], colleges: one([[2, 10], [8, 10]]) });
  assert.equal(r.departments[0].median, 2);
});

test("if every median is zero the median part equals the squares part", () => {
  const r = count({ departments: ["A", "B", "C"], colleges: one([[10, 0, 0], [0, 10, 0], [0, 0, 5], [0, 0, 5]]) });
  assert.deepEqual(r.departments.map((d) => d.median), [0, 0, 0]);
  assert.deepEqual(shares(r), ["13/40", "13/40", "13/80"]);
  assert.equal(toText(r.generalBudgetShare), "3/16");
});

test("what ballots do not give to departments stays in the general budget", () => {
  const r = count({ departments: ["A", "B", "C"], colleges: one([...repeat([10, 0, 0], 5), ...repeat([0, 5, 0], 3), ...repeat([0, 0, 0], 2)]) });
  assert.deepEqual(r.departments.map((d) => toText(d.squaresPart)), ["1/2", "3/40", "0"]);
  assert.equal(toText(r.generalBudgetSquaresPart), "17/40");
  assert.deepEqual(shares(r), ["63/92", "189/1840", "0"]);
  assert.equal(toText(r.generalBudgetShare), "17/80");
});

test("a ballot of low ratings shares out less than a ballot with a 10", () => {
  const r = count({ departments: ["A", "B"], colleges: one([[10, 0], [0, 5]]) });
  assert.deepEqual(r.departments.map((d) => toText(d.squaresPart)), ["1/2", "1/8"]);
  assert.equal(toText(r.generalBudgetSquaresPart), "3/8");
});

test("squares that add up to 100 or less are not scaled", () => {
  const r = count({ departments: ["A", "B"], colleges: one([[8, 6], [0, 10]]) });
  assert.deepEqual(r.departments.map((d) => toText(d.squaresPart)), ["8/25", "17/25"]);
});

test("if no ballot rates anything above 0 the half stays in the general budget", () => {
  const r = count({ departments: ["A", "B"], colleges: one([[0, 0], [0, 0]]) });
  assert.equal(toText(r.generalBudgetShare), "1");
  assert.deepEqual(shares(r), ["0", "0"]);
});

test("a department below 1% is not created and its share goes to the others in proportion", () => {
  const r = count({ departments: ["A", "B", "C"], colleges: one([...repeat([10, 10, 0], 199), [0, 0, 10]]) });
  assert.equal(r.departments[2].created, false);
  assert.deepEqual(r.departments.map((d) => toText(d.shareAfterFloor)), ["1/2", "1/2", "0"]);
});

test("a college that casts no ballot carries no weight", () => {
  const r = count({ departments: ["A", "B"], colleges: [{ name: "Founders", weight: 40, ballots: [] }, { name: "Users", weight: 25, ballots: [[10, 0]] }] });
  assert.deepEqual(shares(r), ["1", "0"]);
});

test("ratings outside 0 to 10 are refused", () => {
  assert.throws(() => count({ departments: ["A"], colleges: one([[11]]) }));
  assert.throws(() => count({ departments: ["A", "B"], colleges: one([[5]]) }));
});

test("Belenios grades become ratings, blank ballots abstain, other values are invalid", () => {
  const read = readBelenios([[1, 11, 6], [0, 0, 0], [0, 3, 4], [12, 1, 1], [1, 2]], 3);
  assert.deepEqual(read.ballots, [[10, 0, 5]]);
  assert.equal(read.blank, 1);
  assert.equal(read.invalid.length, 3);
});

test("the departments and the general budget always add up to one", () => {
  const r = count({ departments: ["A", "B", "C"], colleges: one([[7, 3, 1], [0, 9, 9], [10, 0, 2], [4, 4, 4], [2, 0, 0]]) });
  assert.equal(toText(r.departments.map((d) => d.share).reduce(add, r.generalBudgetShare)), "1");
  assert.equal(toText(r.departments.map((d) => d.shareAfterFloor).reduce(add, r.generalBudgetShare)), "1");
});
