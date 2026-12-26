/** Shared maths for the infinite look carousel and the footwear arc. Pure, so it can be unit tested. */
export const mod = (n: number, m: number) => ((n % m) + m) % m;

/** Signed shortest distance from position `pos` to item `i` on a loop of `n`: always in [-n/2, n/2). */
export const wrapDistance = (i: number, pos: number, n: number) => mod(i - pos + n / 2, n) - n / 2;

/** Nearest position congruent to `index` (mod n), so a jump always takes the short way round. */
export const nearestTarget = (index: number, pos: number, n: number) => pos + wrapDistance(index, pos, n);

/** Where a drag should land: velocity is in items per second. */
export const snapTarget = (pos: number, velocity: number) =>
  Math.round(pos + Math.max(-1.4, Math.min(1.4, velocity * 0.18)));

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Smooth (monotone-tangent) interpolation through evenly spaced integer keyframes starting at `from`. */
export function keyframe(values: number[], at: number, from = 0) {
  const t = clamp(at - from, 0, values.length - 1);
  const i = Math.min(values.length - 2, Math.floor(t));
  const f = t - i, p = (k: number) => values[clamp(k, 0, values.length - 1)];
  const slope = (k: number) => {
    const a = p(k) - p(k - 1), b = p(k + 1) - p(k);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const a = p(i), b = p(i + 1), m0 = slope(i), m1 = slope(i + 1), f2 = f * f, f3 = f2 * f;
  return (2 * f3 - 3 * f2 + 1) * a + (f3 - 2 * f2 + f) * m0 + (-2 * f3 + 3 * f2) * b + (f3 - f2) * m1;
}
