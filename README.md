# coop-department-count

Counts a rating ballot that divides a budget among departments, for a cooperative whose associates vote in weighted colleges.

Each associate rates each department with a whole number from 0 to 10. The program reads the ballots and prints each department's share. It uses exact fractions, so two people running it on the same ballots always get the same result.

## The count

Each ballot carries its college's weight divided by the number of ballots cast in that college.

For each department:

1. **Median part.** Take the weighted median of the ratings the department received: the smallest rating such that the ballots giving at most that rating carry at least half of the total weight. Divide each department's median by the sum of all medians. If every median is zero, the median part is shared among the departments in proportion to what the ballots give them under the squares part.
2. **Squares part.** Each ballot shares out exactly 100%, among the departments and the general budget. On each ballot, square each rating and read the square as a percentage, so a 10 gives 100% and a 5 gives 25%. If the percentages add up to more than 100%, each is divided by their sum, so that they add up to 100%. If they add up to less, the ballot gives the rest to the general budget. A ballot with a 10 on it therefore gives everything to departments; a ballot that rates every department 0 gives everything to the general budget. A department's squares part is the weighted average of the percentages the ballots give it. The general budget's squares part is the weighted average of what the ballots give it.
3. **Share.** A department's share is half its median part plus half its squares part. Half of the general budget's squares part is the share that stays in the general budget.

If no ballot gives any department anything, everything stays in the general budget.

A department whose share is below 1% is not created; its share goes to the other departments in proportion to theirs. The program prints the shares before and after this floor.

### Example

Three departments. 60% of the weight rates A 10, B 10 and C 0. 40% rates A 0, B 0 and C 10.

| | Median part | Squares part | Share |
| --- | --- | --- | --- |
| A | 50% | 30% | 40% |
| B | 50% | 30% | 40% |
| C | 0% | 40% | 20% |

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
    { "name": "Founders", "weight": 40, "ballots": [[10, 0, 0], [0, 10, 3]] },
    { "name": "Users", "weight": 25, "belenios": [[[1, 11, 11], [0, 0, 0]]] }
  ]
}
```

Each college gives its weight and either:

- `ballots`: one list of ratings per ballot, in the order of `departments`; or
- `belenios`: the raw result Belenios publishes for that college's election, pasted as is.

## A secret vote with Belenios

[Belenios](https://www.belenios.org) can run this ballot without revealing who voted what.

1. Create one election per college.
2. Add one question of the type "grade the propositions". The propositions are the departments, in the same order as in the input file.
3. Give it eleven grades, labelled 10, 9, 8, down to 0, with 10 at the top.
4. Allow the blank vote. A blank vote is an abstention.
5. Tell voters that a ballot gives the general budget whatever it does not give to departments, and that a ballot with at least one 10 gives everything to departments. A ballot that rates every department 0 is not a blank vote.

When the election closes, Belenios shuffles the ballots in a verifiable way, decrypts them and publishes them in random order, so no ballot can be linked to a voter. It records the top grade as 1 and the bottom grade as 11. The program turns a recorded grade g into the rating 11 − g, drops blank ballots (all zeros), and lists any other ballot as invalid without counting it.

Belenios also displays a result under its own majority-judgment rule. Ignore it: the result is the one this count gives.

Published ballots are anonymous, but they are whole ballots. In a college with very few voters, each voter can work out the others' ballots, as in any secret vote of that college.

## Check it by hand

The count is a few lines of arithmetic. `examples/resolution-example.json` reproduces the table above, and `test/count.test.ts` holds the cases the program is checked against.

## Licence

MIT
