export type Fraction = { n: bigint; d: bigint };

const gcd = (a: bigint, b: bigint): bigint => {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y) [x, y] = [y, x % y];
  return x;
};

export const frac = (n: bigint | number, d: bigint | number = 1n): Fraction => {
  let a = BigInt(n);
  let b = BigInt(d);
  if (b === 0n) throw new Error("division by zero");
  if (b < 0n) [a, b] = [-a, -b];
  const g = gcd(a, b) || 1n;
  return { n: a / g, d: b / g };
};

export const ZERO = frac(0);
export const add = (a: Fraction, b: Fraction): Fraction => frac(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Fraction, b: Fraction): Fraction => frac(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Fraction, b: Fraction): Fraction => frac(a.n * b.n, a.d * b.d);
export const div = (a: Fraction, b: Fraction): Fraction => frac(a.n * b.d, a.d * b.n);
export const cmp = (a: Fraction, b: Fraction): number => {
  const l = a.n * b.d;
  const r = b.n * a.d;
  return l < r ? -1 : l > r ? 1 : 0;
};
export const isZero = (a: Fraction): boolean => a.n === 0n;
export const sum = (xs: Fraction[]): Fraction => xs.reduce(add, ZERO);
export const toNumber = (a: Fraction): number => Number((a.n * 10n ** 12n) / a.d) / 1e12;
export const toText = (a: Fraction): string => (a.d === 1n ? `${a.n}` : `${a.n}/${a.d}`);
