import { nextRandom } from '../src/core/rng';

test('déterministe', () => expect(nextRandom(42)).toEqual(nextRandom(42)));
test('dans [0,1) et graine qui avance', () => {
  let seed = 1;
  for (let i = 0; i < 1000; i++) {
    const [v, next] = nextRandom(seed);
    expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); expect(next).not.toBe(seed);
    seed = next;
  }
});
