// DeepSeek peak-hour schedule, matching ~/.config/opencode/switch-peak-model.sh.
//
// DeepSeek official peak hours (UTC): Mon-Fri 01:00-04:00 and 06:00-10:00.
// Asia/Tehran (UTC+3:30, no DST): Mon-Fri 04:30-07:30 and 09:30-13:30.
//
// Pure functions only, so the schedule can be tested outside QML.

var TEHRAN_OFFSET_MS = (3 * 60 + 30) * 60 * 1000
var MINUTE_MS = 60 * 1000
var TEHRAN_WINDOWS_MIN = [[270, 450], [570, 810]]
var UTC_WINDOWS_MIN = [[60, 240], [360, 600]]

function tehranParts(nowMs) {
  var d = new Date(nowMs + TEHRAN_OFFSET_MS)
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth(),
    day: d.getUTCDate(),
    minutes: d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60 + d.getUTCMilliseconds() / 60000,
    weekday: d.getUTCDay() // 0 Sun ... 6 Sat
  }
}

// ISO weekday (1 Mon ... 7 Sun) at the Tehran wall clock of nowMs.
function tehranWeekday(nowMs) {
  var d = new Date(nowMs + TEHRAN_OFFSET_MS)
  var wd = d.getUTCDay()
  return wd === 0 ? 7 : wd
}

// All peak windows that can matter around nowMs, in UTC milliseconds.
function windowsAround(nowMs) {
  var p = tehranParts(nowMs)
  var windows = []
  for (var offset = -1; offset <= 8; offset++) {
    var dayUtc = Date.UTC(p.year, p.month, p.day + offset)
    var weekday = new Date(dayUtc).getUTCDay()
    if (weekday < 1 || weekday > 5) continue
    var midnightMs = dayUtc - TEHRAN_OFFSET_MS
    for (var i = 0; i < TEHRAN_WINDOWS_MIN.length; i++) {
      windows.push({
        startMs: midnightMs + TEHRAN_WINDOWS_MIN[i][0] * MINUTE_MS,
        endMs: midnightMs + TEHRAN_WINDOWS_MIN[i][1] * MINUTE_MS
      })
    }
  }
  return windows
}

function status(nowMs) {
  var windows = windowsAround(nowMs)
  var current = null
  var nextStart = null
  var nextChange = null
  var nextChangeIsPeak = false
  for (var i = 0; i < windows.length; i++) {
    var w = windows[i]
    if (w.startMs <= nowMs && nowMs < w.endMs) current = w
    if (w.startMs > nowMs && (nextStart === null || w.startMs < nextStart)) nextStart = w.startMs
    if (w.startMs > nowMs && (nextChange === null || w.startMs < nextChange)) {
      nextChange = w.startMs
      nextChangeIsPeak = true
    }
    if (w.endMs > nowMs && (nextChange === null || w.endMs < nextChange)) {
      nextChange = w.endMs
      nextChangeIsPeak = false
    }
  }
  var nextEnd = null
  for (var j = 0; j < windows.length; j++) {
    if (windows[j].endMs > nowMs && (nextEnd === null || windows[j].endMs < nextEnd)) nextEnd = windows[j].endMs
  }
  return {
    peak: current !== null,
    windowStartMs: current ? current.startMs : 0,
    windowEndMs: current ? current.endMs : 0,
    nextStartMs: nextStart === null ? 0 : nextStart,
    nextEndMs: nextEnd === null ? 0 : nextEnd,
    nextChangeMs: nextChange === null ? 0 : nextChange,
    nextChangeIsPeak: nextChangeIsPeak
  }
}

// Milliseconds from nowMs to the first whole minute after nowMs.
function msUntilNextMinute(nowMs) {
  var next = (Math.floor(nowMs / MINUTE_MS) + 1) * MINUTE_MS
  return Math.max(1000, next - nowMs)
}

// Whole minutes shown to the reader. The small tolerance keeps a just-fired
// minute boundary from adding a phantom minute.
function minutesUntil(targetMs, nowMs) {
  var diff = targetMs - nowMs - 900
  return Math.max(1, Math.ceil(diff / MINUTE_MS))
}

// Static schedule labels for the popup. Clock parts are Tehran wall time.
function tehranClock(nowMs) {
  var d = new Date(nowMs + TEHRAN_OFFSET_MS)
  return { hour: d.getUTCHours(), minute: d.getUTCMinutes() }
}

if (typeof module !== "undefined") {
  module.exports = {
    TEHRAN_WINDOWS_MIN: TEHRAN_WINDOWS_MIN,
    UTC_WINDOWS_MIN: UTC_WINDOWS_MIN,
    windowsAround: windowsAround,
    status: status,
    tehranWeekday: tehranWeekday,
    msUntilNextMinute: msUntilNextMinute,
    minutesUntil: minutesUntil,
    tehranClock: tehranClock
  }
}
