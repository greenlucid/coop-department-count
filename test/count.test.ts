import assert from "node:assert/strict";
import { test } from "node:test";
import { readBelenios } from "../src/belenios.ts";
import { count } from "../src/count.ts";
import { add, toText } from "../src/fraction.ts";

const repeat = (ballot: number[], times: number) => Array.from({ length: times }, () => ballot);
const one = (ballots: number[][]) => [{ name: "All", weight: 100, ballots }];
type R = ReturnType<typeof count>;
const shares = (r: R) => [...r.departments.map((d) => toText(d.share)), toText(r.generalBudget.share)];
const squares = (r: R) => [...r.departments.map((d) => toText(d.squaresPart)), toText(r.generalBudget.squaresPart)];
const medianParts = (r: R) => [...r.departments.map((d) => toText(d.medianPart)), toText(r.generalBudget.medianPart)];

test("the example in the resolution", () => {
  const r = count({ departments: ["A", "B", "C"], colleges: one([...repeat([50, 50, 0], 60), ...repeat([0, 0, 100], 40)]) });
  assert.deepEqual(squares(r), ["3/10", "3/10", "2/5", "0"]);
  assert.deepEqual(medianParts(r), ["1/2", "1/2", "0", "0"]);
  assert.deepEqual(shares(r), ["2/5", "2/5", "1/5", "0"]);
});

test("100% to one department each gives the proportional count in the squares part", () => {
  const r = count({ departments: ["A", "B"], colleges: one([...repeat([100, 0], 55), ...repeat([0, 100], 45)]) });
  assert.deepEqual(squares(r), ["11/20", "9/20", "0"]);
});

test("percentages that add up to more than 100% are scaled down", () => {
  const r = count({ departments: ["A", "B", "C"], colleges: one([[100, 100, 0], [60, 30, 30]]) });
  assert.deepEqual(r.departments.map((d) => toText(d.median)), ["1/2", "1/4", "0"]);
  assert.deepEqual(squares(r), ["7/12", "1/3", "1/12", "0"]);
});

test("squares favour what a ballot backs most and leave an even split even", () => {
  assert.deepEqual(squares(count({ departments: ["A", "B"], colleges: one([[80, 20]]) })), ["16/17", "1/17", "0"]);
  assert.deepEqual(squares(count({ departments: ["A", "B"], colleges: one([[50, 50]]) })), ["1/2", "1/2", "0"]);
  assert.deepEqual(squares(count({ departments: ["A", "B"], colleges: one([[50, 0]]) })), ["1/2", "0", "1/2"]);
});

test("what a ballot leaves under 100% goes to the general budget", () => {
  const r = count({ departments: ["A", "B", "C"], colleges: one([...repeat([100, 0, 0], 5), ...repeat([0, 30, 0], 3), ...repeat([0, 0, 0], 2)]) });
  assert.deepEqual(squares(r), ["1/2", "27/580", "0", "263/580"]);
  assert.deepEqual(shares(r), ["1/2", "27/580", "0", "263/580"]);
});

test("the general budget has a median like a department", () => {
  const r = count({ departments: ["A", "B"], colleges: one([...repeat([50, 0], 6), ...repeat([100, 0], 4)]) });
  assert.deepEqual(squares(r), ["7/10", "0", "3/10"]);
  assert.deepEqual(medianParts(r), ["1/2", "0", "1/2"]);
  assert.deepEqual(shares(r), ["3/5", "0", "2/5"]);
});

test("fielding more departments does not raise a group's total", () => {
  const colleges = (extra: number) => [
    { name: "Founders", weight: 40, ballots: [[0, 100, ...Array(extra).fill(100)], [100, 0, ...Array(extra).fill(0)]] },
    { name: "Others", weight: 60, ballots: repeat([100, 30, ...Array(extra).fill(0)], 12) },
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
      { name: "Founders", weight: 40, ballots: [[100, 0], [100, 0]] },
      { name: "Producers", weight: 35, ballots: repeat([0, 100], 7) },
      { name: "Users", weight: 25, ballots: repeat([0, 100], 50) },
    ],
  });
  assert.deepEqual(squares(r), ["2/5", "3/5", "0"]);
  assert.deepEqual(r.departments.map((d) => toText(d.median)), ["0", "1"]);
});

test("the weighted median is the smallest percentage reaching half of the weight", () => {
  const r = count({ departments: ["A", "B"], colleges: one([[20, 80], [80, 20]]) });
  assert.deepEqual(r.departments.map((d) => toText(d.median)), ["1/5", "1/5"]);
});

test("if every median is zero the median part equals the squares part", () => {
  const r = count({ departments: ["A", "B", "C"], colleges: one([[100, 0, 0], [0, 100, 0], [0, 0, 50], [0, 0, 50]]) });
  assert.deepEqual(medianParts(r), squares(r));
  assert.deepEqual(shares(r), ["1/4", "1/4", "1/4", "1/4"]);
});

test("if every ballot gives 0% everything stays in the general budget", () => {
  const r = count({ departments: ["A", "B"], colleges: one([[0, 0], [0, 0]]) });
  assert.deepEqual(shares(r), ["0", "0", "1"]);
});

test("a department below 1% is not created and its share goes to the others in proportion", () => {
  const r = count({ departments: ["A", "B", "C"], colleges: one([...repeat([100, 100, 0], 199), [0, 0, 100]]) });
  assert.equal(r.departments[2].created, false);
  assert.deepEqual(r.departments.map((d) => toText(d.shareAfterFloor)), ["1/2", "1/2", "0"]);
});

test("a college that casts no ballot carries no weight", () => {
  const r = count({ departments: ["A", "B"], colleges: [{ name: "Founders", weight: 40, ballots: [] }, { name: "Users", weight: 25, ballots: [[100, 0]] }] });
  assert.deepEqual(shares(r), ["1", "0", "0"]);
});

test("percentages outside 0 to 100 are refused", () => {
  assert.throws(() => count({ departments: ["A"], colleges: one([[110]]) }));
  assert.throws(() => count({ departments: ["A"], colleges: one([[-10]]) }));
  assert.throws(() => count({ departments: ["A", "B"], colleges: one([[50]]) }));
});

test("Belenios grades become percentages, blank ballots abstain, other values are invalid", () => {
  const read = readBelenios([[1, 11, 6], [0, 0, 0], [0, 3, 4], [12, 1, 1], [1, 2]], 3);
  assert.deepEqual(read.ballots, [[100, 0, 50]]);
  assert.equal(read.blank, 1);
  assert.equal(read.invalid.length, 3);
});

test("the departments and the general budget always add up to one", () => {
  const r = count({ departments: ["A", "B", "C"], colleges: one([[70, 30, 10], [0, 90, 90], [100, 0, 20], [40, 40, 40], [20, 0, 0]]) });
  assert.equal(toText(r.departments.map((d) => d.share).reduce(add, r.generalBudget.share)), "1");
  assert.equal(toText(r.departments.map((d) => d.shareAfterFloor).reduce(add, r.generalBudget.shareAfterFloor)), "1");
});
