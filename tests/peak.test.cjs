// Schedule tests: node tests/peak.test.cjs
const assert = require("node:assert/strict")
const Peak = require("../Peak.js")

const utc = (y, mo, d, h, mi, s = 0) => Date.UTC(y, mo - 1, d, h, mi, s)
const at = (iso) => Date.parse(iso)

// Weekday Tehran windows: 04:30-07:30 and 09:30-13:30 (UTC+3:30).
// Monday 2026-12-28.
const cases = [
  ["Mon 04:29:59 Tehran (off-peak, last second)", "2026-12-28T00:59:59Z", false],
  ["Mon 04:30:00 Tehran (peak start, inclusive)", "2026-12-28T01:00:00Z", true],
  ["Mon 06:00:00 Tehran (inside first window)", "2026-12-28T02:30:00Z", true],
  ["Mon 07:29:59 Tehran (still peak)", "2026-12-28T03:59:59Z", true],
  ["Mon 07:30:00 Tehran (peak end, exclusive)", "2026-12-28T04:00:00Z", false],
  ["Mon 09:30:00 Tehran (second window start)", "2026-12-28T06:00:00Z", true],
  ["Mon 12:30:00 Tehran (inside second window)", "2026-12-28T09:00:00Z", true],
  ["Mon 13:30:00 Tehran (second window ends)", "2026-12-28T10:00:00Z", false],
  ["Friday 12:30 Tehran (weekday peak)", "2027-01-01T09:00:00Z", true],
  ["Saturday 05:00 Tehran (weekend, off-peak)", "2027-01-02T01:30:00Z", false],
  ["Sunday 23:00 UTC = Monday 02:30 Tehran (off-peak)", "2026-12-27T23:00:00Z", false],
]

for (const [label, iso, expected] of cases) {
  assert.equal(Peak.status(at(iso)).peak, expected, label)
}

// Transitions point at the next boundary.
let s = Peak.status(utc(2026, 12, 28, 0, 59, 59))
assert.equal(s.nextChangeIsPeak, true)
assert.equal(s.nextChangeMs, utc(2026, 12, 28, 1, 0, 0))

s = Peak.status(utc(2026, 12, 28, 2, 30, 0))
assert.equal(s.nextChangeMs, utc(2026, 12, 28, 4, 0, 0))
assert.equal(s.windowEndMs, utc(2026, 12, 28, 4, 0, 0))
assert.equal(s.nextStartMs, utc(2026, 12, 28, 6, 0, 0))

s = Peak.status(utc(2026, 12, 28, 4, 0, 0))
assert.equal(s.nextStartMs, utc(2026, 12, 28, 6, 0, 0))

// After Friday's last window, the next peak is Monday's first.
s = Peak.status(utc(2027, 1, 1, 10, 0, 0))
assert.equal(s.peak, false)
assert.equal(s.nextStartMs, utc(2027, 1, 4, 1, 0, 0))

// Sunday 23:00 UTC -> Monday 04:30 Tehran is 2h away.
s = Peak.status(utc(2026, 12, 27, 23, 0, 0))
assert.equal(s.nextStartMs, utc(2026, 12, 28, 1, 0, 0))
assert.equal(Peak.minutesUntil(s.nextStartMs, utc(2026, 12, 27, 23, 0, 0)), 120)

// minutesUntil tolerance after a boundary.
assert.equal(Peak.minutesUntil(utc(2026, 12, 28, 3, 30, 0), utc(2026, 12, 28, 2, 30, 0) + 50), 60)

// Tehran ISO weekday helper: Monday 00:02 Tehran is still Sunday in UTC.
assert.equal(Peak.tehranWeekday(utc(2026, 12, 27, 20, 32, 0)), 1)
assert.equal(Peak.tehranWeekday(utc(2026, 12, 28, 9, 0, 0)), 1)

assert.equal(Peak.msUntilNextMinute(utc(2026, 12, 28, 0, 59, 30)), 30000)
assert.equal(Peak.msUntilNextMinute(utc(2026, 12, 28, 0, 59, 0)), 60000)

// nextEndMs present
s = Peak.status(utc(2026, 12, 28, 2, 30, 0))
assert.equal(s.nextEndMs, utc(2026, 12, 28, 4, 0, 0))

console.log(`ok: ${cases.length + 13} schedule assertions passed`)
