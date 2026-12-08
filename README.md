# coop-department-count

Counts a rating ballot that divides a budget among departments, for a cooperative whose associates vote in weighted colleges.

Each associate rates each department with a whole number from 0 to 10. The program reads the ballots and prints each department's share. It uses exact fractions, so two people running it on the same ballots always get the same result.

## The count

Each ballot carries its college's weight divided by the number of ballots cast in that college.

For each department:

1. **Median part.** Take the weighted median of the ratings the department received: the smallest rating such that the ballots giving at most that rating carry at least half of the total weight. Divide each department's median by the sum of all medians. If every median is zero, the median part equals the squares part.
2. **Squares part.** Each ballot shares out at most 100%. On each ballot, square each rating and read the square as a percentage, so a 10 gives 100% and a 5 gives 25%. If the percentages add up to 100% or less, each department receives its percentage. If they add up to more, each is divided by their sum, so that they add up to 100%. A ballot with a 10 on it therefore shares out exactly 100%, however many departments it rates; a ballot of lower ratings may share out less. A department's squares part is the weighted sum of the percentages it receives, divided by the same sum for all departments.
3. **Share.** Half the median part plus half the squares part.

If no ballot rates any department above 0, nothing is shared out.

A department whose share is below 1% is not created; its share goes to the others in proportion to theirs. The program prints the shares before and after this floor.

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
5. Tell voters to give at least one department a 10, so that their ballot counts in full.

When the election closes, Belenios shuffles the ballots in a verifiable way, decrypts them and publishes them in random order, so no ballot can be linked to a voter. It records the top grade as 1 and the bottom grade as 11. The program turns a recorded grade g into the rating 11 − g, drops blank ballots (all zeros), and lists any other ballot as invalid without counting it.

Belenios also displays a result under its own majority-judgment rule. Ignore it: the result is the one this count gives.

Published ballots are anonymous, but they are whole ballots. In a college with very few voters, each voter can work out the others' ballots, as in any secret vote of that college.

## Check it by hand

The count is a few lines of arithmetic. `examples/resolution-example.json` reproduces the table above, and `test/count.test.ts` holds the cases the program is checked against.

## Licence

MIT
