"""Works out the score's numbers a second time, in another language and another way, and compares.

Usage: python3 tools/crosscheck.py
Also shows how often a test of 20 or 40 questions would call an understudy ahead, for understudies of known quality.
"""
import json, pathlib, random, subprocess, sys
from fractions import Fraction
from math import comb
from statistics import NormalDist

root = pathlib.Path(__file__).resolve().parent.parent
script = """
import { signTest, atLeast, between, compare, verdict } from './src/score.js';
const out = { sign: [], chance: [], range: [], verdicts: [] };
for (let a = 0; a <= 40; a++) for (let b = 0; b <= 40 - a; b++) out.sign.push([a, b, signTest(a, b)]);
for (let n = 1; n <= 40; n++) for (let k = 0; k <= n; k++) { out.chance.push([k, n, atLeast(k, n, 1 / 3)]); out.range.push([k, n, ...between(k, n)]); }
for (const n of [20, 40]) for (let both = 0; both <= n; both++) for (let only = 0; only <= n - both; only++) for (let other = 0; other <= n - both - only; other++) {
  const row = (hit, usual) => ({ hit, usual, stranger: null, sure: 50, grounded: true });
  const rows = [...Array(both).fill(row(true, true)), ...Array(only).fill(row(true, false)), ...Array(other).fill(row(false, true)), ...Array(n - both - only - other).fill(row(false, false))];
  out.verdicts.push([n, both, only, other, verdict(compare(rows, { asked: n })).level]);
}
console.log(JSON.stringify(out));
"""
data = json.loads(subprocess.run(["node", "--input-type=module", "-e", script], cwd=root, check=True, capture_output=True, text=True).stdout)

def tail(k, n, p):  # exact fractions, no rounding on the way
    return sum(comb(n, i) * p**i * (1 - p)**(n - i) for i in range(k, n + 1))

worst = {"sign test": 0.0, "pure chance": 0.0, "range": 0.0}
for a, b, p in data["sign"]:
    worst["sign test"] = max(worst["sign test"], abs(p - float(tail(a, a + b, Fraction(1, 2)))))
for k, n, p in data["chance"]:
    worst["pure chance"] = max(worst["pure chance"], abs(p - float(tail(k, n, Fraction(1, 3)))))
z = NormalDist().inv_cdf(0.975)
def edge(k, n, up):  # Wilson's range as what it means: the shares p for which k of n lies within z standard deviations
    lo, hi = (k / n, 1.0) if up else (0.0, k / n)
    for _ in range(200):
        m = (lo + hi) / 2
        inside = (k / n - m) ** 2 <= z * z * m * (1 - m) / n
        if up: lo, hi = (m, hi) if inside else (lo, m)
        else: lo, hi = (lo, m) if inside else (m, hi)
    return (lo + hi) / 2
for k, n, low, high in data["range"]:
    worst["range"] = max(worst["range"], abs(low - (0 if k == 0 else edge(k, n, False))), abs(high - (1 if k == n else edge(k, n, True))))
level = {(n, a, b, c): v for n, a, b, c, v in data["verdicts"]}
wrong = 0
for (n, both, only, other), said in level.items():
    ours, theirs = both + only, both + other
    p = max(tail(only, only + other, Fraction(1, 2)), tail(ours, n, Fraction(1, 3))) if ours > theirs and 3 * ours > n else None
    wrong += said != ("no" if p is None else "ahead" if p <= Fraction(1, 20) else "maybe")
for name, gap in worst.items():
    print(f"{'ok  ' if gap < 1e-6 else 'LOOK'} {name}: largest difference {gap:.1e}")
print(f"{'ok  ' if not wrong else 'LOOK'} verdicts: {len(level)} possible results worked out again, {wrong} differ")

random.seed(11)
def share(n, simple, good, tries=20000):
    """How often each verdict comes up. A hit of one does not depend on a hit of the other."""
    got = {"no": 0, "maybe": 0, "ahead": 0}
    for _ in range(tries):
        both = only = other = 0
        for _ in range(n):
            a, b = random.random() < good, random.random() < simple
            both += a and b; only += a and not b; other += b and not a
        got[level[n, both, only, other]] += 1
    return {k: v / tries for k, v in got.items()}
print("\nThe simple guess right in 45 of 100. How often a test calls the understudy clearly ahead / ahead, maybe luck / no better:")
for good in (0.45, 0.6, 0.7, 0.8):
    print(f"  understudy right in {good:.0%}: " + ", ".join(f"{n} questions {s['ahead']:.0%} / {s['maybe']:.0%} / {s['no']:.0%}" for n in (20, 40) for s in [share(n, 0.45, good)]))
false_alarm = max(share(n, s, s)["ahead"] for n in (20, 40) for s in (0.34, 0.45, 0.6))
print(f"{'ok  ' if false_alarm <= 0.055 else 'LOOK'} an understudy no better than the simple guess is called clearly ahead in at most {false_alarm:.1%} of tests")
sys.exit(1 if wrong or max(worst.values()) >= 1e-6 or false_alarm > 0.055 else 0)
