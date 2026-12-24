// From Pixel Agents, MIT, see licenses/Pixel-Agents.txt. Inlined constants for standalone use.
type Blinker = { blinkIn: number; blinkShut: number };
export const BLINK_SHUT_SEC = [0.1, 0.17] as const;
export const BLINK_GAP_MIN_SEC = 1.5;
export const BLINK_GAP_MEAN_SEC = 3.5;
export const BLINK_GAP_MAX_SEC = 11;
export const BLINK_FOCUS_STRETCH = 1.5;
export const BLINK_DOUBLE_CHANCE = 0.15;
export const BLINK_DOUBLE_GAP_SEC = [0.15, 0.3] as const;
type Rand = () => number;

const between = ([min, max]: readonly [number, number], rand: Rand) =>
  min + rand() * (max - min);

/** The wait before the next blink: a floor, then an exponential wait, capped. */
export function blinkGap(focused: boolean, rand: Rand = Math.random): number {
  const wait = -Math.log(1 - rand()) * BLINK_GAP_MEAN_SEC;
  const gap = Math.min(BLINK_GAP_MIN_SEC + wait, BLINK_GAP_MAX_SEC);
  return focused ? gap * BLINK_FOCUS_STRETCH : gap;
}

/** A fresh clock, its first blink anywhere in a normal gap (so new characters are out of step). */
export function startBlink(rand: Rand = Math.random): Blinker {
  return { blinkIn: rand() * blinkGap(false, rand), blinkShut: 0 };
}

/** Advance a character's blink by `dt` seconds; returns whether its eyes are shut. */
export function tickBlink(
  b: Blinker,
  dt: number,
  focused: boolean,
  rand: Rand = Math.random,
): boolean {
  if (b.blinkShut > 0) {
    b.blinkShut = Math.max(0, b.blinkShut - dt);
    return b.blinkShut > 0;
  }
  b.blinkIn -= dt;
  if (b.blinkIn > 0) return false;
  b.blinkShut = between(BLINK_SHUT_SEC, rand);
  // The next wait starts once the eyes open again (blinkIn doesn't run while shut).
  b.blinkIn =
    rand() < BLINK_DOUBLE_CHANCE
      ? between(BLINK_DOUBLE_GAP_SEC, rand)
      : blinkGap(focused, rand);
  return true;
}
