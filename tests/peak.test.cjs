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
  ["New Year Friday 12:30 Tehran (official holiday)", "2027-01-01T09:00:00Z", false],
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

// New Year Friday is closed; the next peak is Monday's first.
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

// The complete announced ranges from the two State Council notices.
const announced = {
  2026: [["01-01","01-03"],["02-15","02-23"],["04-04","04-06"],["05-01","05-05"],["06-19","06-21"],["09-25","09-27"],["10-01","10-07"]],
  2027: [["01-01","01-03"],["02-05","02-13"],["04-03","04-05"],["05-01","05-05"],["06-09","06-09"],["09-15","09-15"],["10-01","10-07"]]
}
const dayMs = 86400000
let daysChecked = 0
for (const year of [2026, 2027]) {
  for (let d=Date.UTC(year,0,1); d<Date.UTC(year+1,0,1); d+=dayMs) {
    const md = new Date(d).toISOString().slice(5,10)
    const holiday = announced[year].some(([lo,hi])=>lo<=md && md<=hi)
    const weekday = new Date(d).getUTCDay()
    const expected = weekday>=1 && weekday<=5 && !holiday
    for (const hour of [1, 9]) {
      const state=Peak.status(d+hour*3600000)
      assert.equal(state.peak, expected, new Date(d).toISOString())
      assert.equal(state.holiday, holiday)
      assert.equal(state.calendarStatus, "official")
    }
    daysChecked++
  }
}

// No phantom notifications for the two skipped Friday windows.
for (const time of ["2026-12-31T23:59:00Z","2027-01-01T00:50:00Z","2027-01-01T05:55:00Z","2027-01-01T09:00:00Z"]) {
  const state=Peak.status(at(time))
  assert.equal(state.peak,false,time)
  assert.equal(state.nextStartMs, at("2027-01-04T01:00:00Z"))
  assert.equal(state.nextStartCalendarStatus,"official")
  assert.equal(state.canWarnEnd,false)
}
// Spring Festival is nine days; the following weekend/adjusted working days
// must not resurrect a peak or yield a zero countdown.
s=Peak.status(at("2027-02-04T10:00:00Z"))
assert.equal(s.nextStartMs, at("2027-02-15T01:00:00Z"))
assert.equal(Peak.status(at("2027-02-14T09:00:00Z")).peak,false)
assert.equal(Peak.status(at("2027-01-31T09:00:00Z")).peak,false)
assert.equal(Peak.status(at("2027-05-08T09:00:00Z")).peak,false)
assert.equal(Peak.status(at("2027-10-09T09:00:00Z")).peak,false)
// UTC+8 calendar day changes independently of UTC and Tehran.
assert.equal(Peak.chinaDay(at("2026-12-31T15:59:59Z")), at("2026-12-31T00:00:00Z"))
assert.equal(Peak.chinaDay(at("2026-12-31T16:00:00Z")), at("2027-01-01T00:00:00Z"))
assert.deepEqual(Peak.tehranClock(at("2027-01-04T01:00:00Z")), {hour:4,minute:30})

// HKO projection, not a future government announcement. 2028 has a leap
// fifth lunar month, so Dragon Boat is the first 5th-month day 5 (May 28).
assert.deepEqual(Peak.FESTIVAL_ANCHORS[2028], ["01-26","04-04","05-28","10-03"])
assert.equal(Object.keys(Peak.FESTIVAL_ANCHORS).length, 73)
let forecastYears=0
for(let year=2028;year<=2100;year++){
  const anchors=Peak.FESTIVAL_ANCHORS[year]
  assert.equal(anchors.length,4)
  for(const md of anchors){
    assert.match(md,/^\d{2}-\d{2}$/)
    const d=Date.parse(year+"-"+md+"T00:00:00Z")
    assert.equal(new Date(d).toISOString().slice(5,10),md)
    assert.deepEqual(Peak.calendarForDay(d),{confidence:"forecast",holiday:true})
  }
  for(const md of ["01-01","05-01","05-02","10-01","10-02","10-03"]){
    assert.deepEqual(Peak.calendarForDay(at(year+"-"+md+"T00:00:00Z")),{confidence:"forecast",holiday:true})
  }
  const spring=at(year+"-"+anchors[0]+"T00:00:00Z")
  for(const offset of [-1,0,1,2]) assert.equal(Peak.calendarForDay(spring+offset*dayMs).holiday,true)
  const state=Peak.status(at(year+"-03-15T09:00:00Z"))
  assert.equal(state.calendarStatus,"forecast")
  assert.equal(state.canWarnStart,false)
  assert.equal(state.canWarnEnd,false)
  forecastYears++
}
// Predictions must never generate confident pricing alerts, and beyond 2100
// the ordinary weekly estimate remains explicitly unavailable.
s=Peak.status(at("2028-01-03T00:50:00Z"))
assert.equal(s.calendarStatus,"forecast")
assert.equal(s.canWarnStart,false)
s=Peak.status(at("2101-01-03T09:00:00Z"))
assert.equal(s.calendarStatus,"unavailable")
assert.equal(s.canWarnStart,false)
assert.equal(s.canWarnEnd,false)
// A next peak becomes estimated as early as the last confirmed year-end.
s=Peak.status(at("2027-12-31T10:00:00Z"))
assert.equal(s.calendarStatus,"official")
assert.equal(s.nextStartCalendarStatus,"forecast")
assert.equal(s.canWarnStart,false)

console.log("ok: original boundary assertions, "+daysChecked+" announced days × 2 windows, "+forecastYears+" forecast-year checks, long holidays and year boundaries")
