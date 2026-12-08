# coop-department-count

Counts a ballot that divides a budget among departments, for a cooperative whose associates vote in weighted colleges.

Each associate gives each department a percentage of the budget. Whatever they leave under 100% goes to the general budget. The program reads the ballots and prints each department's share and the general budget's. It uses exact fractions, so two people running it on the same ballots always get the same result.

## The ballot

- Each associate gives each department 0%, 10%, 20% and so on, up to 100%.
- Whatever an associate leaves under 100% goes to the general budget.
- If an associate's percentages add up to more than 100%, they are scaled down in proportion, so that they add up to 100%. No ballot is thrown out for adding up wrong.

Every ballot therefore shares out exactly 100%, among the departments and the general budget.

## The count

Each ballot carries its college's weight divided by the number of ballots cast in that college. The general budget is counted like a department.

1. **Median part.** For each department, and for the general budget, take the weighted median of the percentages the ballots give it: the smallest percentage such that the ballots giving at most that percentage carry at least half of the total weight. Divide each median by the sum of all the medians. If every median is zero, the median part equals the squares part.
2. **Squares part.** On each ballot, square each percentage, the general budget's included, and scale the squares so that they add up to 100% again. A ballot that gives 80% and 20% counts as about 94% and 6%; a ballot that gives 50% and 50% still counts as 50% and 50%. For each department, and for the general budget, take the weighted average of these scaled squares.
3. **Share.** Half the median part plus half the squares part. The general budget's share stays in the general budget.

A department whose share is below 1% is not created; its share goes to the other departments in proportion to theirs. The program prints the shares before and after this floor.

### Example

Three departments. 60% of the weight gives A 50% and B 50%. 40% gives C 100%.

| | Median part | Squares part | Share |
| --- | --- | --- | --- |
| A | 50% | 30% | 40% |
| B | 50% | 30% | 40% |
| C | 0% | 40% | 20% |
| General budget | 0% | 0% | 0% |

## Run it

Needs Node.js 22.18 or later. There is nothing to install to run a count.

```bash
node src/cli.ts examples/resolution-example.json
```

Add `--json` for exact fractions in JSON.

To run the tests and the type check:

```bash
pnpm install
pnpm test
pnpm check
```

## Input

```json
{
  "departments": ["A", "B", "C"],
  "colleges": [
    { "name": "Founders", "weight": 40, "ballots": [[100, 0, 0], [0, 70, 30]] },
    { "name": "Users", "weight": 25, "belenios": [[[1, 11, 11], [0, 0, 0]]] }
  ]
}
```

Each college gives its weight and either:

- `ballots`: one list of percentages per ballot, in the order of `departments`; or
- `belenios`: the raw result Belenios publishes for that college's election, pasted as is.

## A secret vote with Belenios

[Belenios](https://www.belenios.org) can run this ballot without revealing who voted what.

1. Create one election per college.
2. Add one question of the type "grade the propositions". The propositions are the departments, in the same order as in the input file.
3. Give it eleven grades, labelled 100%, 90%, 80%, down to 0%, with 100% at the top.
4. Allow the blank vote. A blank vote is an abstention.
5. Tell voters that whatever they leave under 100% goes to the general budget, that percentages adding up to more than 100% are scaled down, and that giving every department 0% is not a blank vote: it gives everything to the general budget.

When the election closes, Belenios shuffles the ballots in a verifiable way, decrypts them and publishes them in random order, so no ballot can be linked to a voter. It records the top grade as 1 and the bottom grade as 11. The program turns a recorded grade g into the percentage (11 − g) × 10%, drops blank ballots (all zeros), and lists any other ballot as invalid without counting it.

Belenios also displays a result under its own majority-judgment rule. Ignore it: the result is the one this count gives.

Published ballots are anonymous, but they are whole ballots. In a college with very few voters, each voter can work out the others' ballots, as in any secret vote of that college.

## Check it by hand

The count is a median and an average of squares. `examples/resolution-example.json` reproduces the table above, and `test/count.test.ts` holds the cases the program is checked against.

## Licence

MIT
