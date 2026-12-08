import { MAX_RATING } from "./count.ts";

export const GRADES = MAX_RATING + 1;

export type Read = { ballots: number[][]; blank: number; invalid: number[][] };

export const readBelenios = (raw: number[][], departments: number): Read => {
  const out: Read = { ballots: [], blank: 0, invalid: [] };
  for (const ballot of raw) {
    const sized = Array.isArray(ballot) && ballot.length === departments;
    if (sized && ballot.every((g) => g === 0)) out.blank++;
    else if (sized && ballot.every((g) => Number.isInteger(g) && g >= 1 && g <= GRADES)) out.ballots.push(ballot.map((g) => GRADES - g));
    else out.invalid.push(ballot);
  }
  return out;
};
