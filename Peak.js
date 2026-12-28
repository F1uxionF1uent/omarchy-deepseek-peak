// DeepSeek published peak schedule: Mon-Fri 01:00-04:00 and 06:00-10:00 UTC,
// excluding Chinese public holidays. Weekends stay off-peak even on make-up workdays.
// China calendar determines billing windows; Tehran is only a display timezone.
// https://api-docs.deepseek.com/quick_start/pricing/#model-details
//
// Pure functions only, so the schedule can be tested outside QML.

var TEHRAN_OFFSET_MS = (3 * 60 + 30) * 60 * 1000
var CHINA_OFFSET_MS = 8 * 60 * 60 * 1000
var DAY_MS = 24 * 60 * 60 * 1000
var MINUTE_MS = 60 * 1000
var TEHRAN_WINDOWS_MIN = [[270, 450], [570, 810]]
var UTC_WINDOWS_MIN = [[60, 240], [360, 600]]
var CHINA_WINDOWS_MIN = [[540, 720], [840, 1080]]

// Inclusive Mainland China nationwide holiday periods from the annual State Council notices.
// 2026: https://www.beijing.gov.cn/cs/gncs/zcwj/202603/t20260327_4568275.html
// 2027: https://www.forestry.gov.cn/lyj/1/szxx/20261105/695102.html
// For a new announced year, add a full entry here. Do not copy make-up workdays.
var OFFICIAL_HOLIDAYS = {
  2026: [["01-01","01-03"],["02-15","02-23"],["04-04","04-06"],["05-01","05-05"],["06-19","06-21"],["09-25","09-27"],["10-01","10-07"]],
  2027: [["01-01","01-03"],["02-05","02-13"],["04-03","04-05"],["05-01","05-05"],["06-09","06-09"],["09-15","09-15"],["10-01","10-07"]]
}

// Forecast anchors: [Lunar New Year, Qingming, Dragon Boat, Mid-Autumn].
// Derived from HKO's Gregorian-Lunar conversion tables, NOT future State Council notices.
// https://www.hko.gov.hk/en/gts/time/conversion1_text.htm
// Regenerate with scripts/generate-forecast.py; review before replacing.
// BEGIN GENERATED FORECAST
var FESTIVAL_ANCHORS = {
  2028: ["01-26", "04-04", "05-28", "10-03"],
  2029: ["02-13", "04-04", "06-16", "09-22"],
  2030: ["02-03", "04-05", "06-05", "09-12"],
  2031: ["01-23", "04-05", "06-24", "10-01"],
  2032: ["02-11", "04-04", "06-12", "09-19"],
  2033: ["01-31", "04-04", "06-01", "09-08"],
  2034: ["02-19", "04-05", "06-20", "09-27"],
  2035: ["02-08", "04-05", "06-10", "09-16"],
  2036: ["01-28", "04-04", "05-30", "10-04"],
  2037: ["02-15", "04-04", "06-18", "09-24"],
  2038: ["02-04", "04-05", "06-07", "09-13"],
  2039: ["01-24", "04-05", "05-27", "10-02"],
  2040: ["02-12", "04-04", "06-14", "09-20"],
  2041: ["02-01", "04-04", "06-03", "09-10"],
  2042: ["01-22", "04-04", "06-22", "09-28"],
  2043: ["02-10", "04-05", "06-11", "09-17"],
  2044: ["01-30", "04-04", "05-31", "10-05"],
  2045: ["02-17", "04-04", "06-19", "09-25"],
  2046: ["02-06", "04-04", "06-08", "09-15"],
  2047: ["01-26", "04-05", "05-29", "10-04"],
  2048: ["02-14", "04-04", "06-15", "09-22"],
  2049: ["02-02", "04-04", "06-04", "09-11"],
  2050: ["01-23", "04-04", "06-23", "09-30"],
  2051: ["02-11", "04-05", "06-13", "09-19"],
  2052: ["02-01", "04-04", "06-01", "09-07"],
  2053: ["02-19", "04-04", "06-20", "09-26"],
  2054: ["02-08", "04-04", "06-10", "09-16"],
  2055: ["01-28", "04-05", "05-30", "10-05"],
  2056: ["02-15", "04-04", "06-17", "09-24"],
  2057: ["02-04", "04-04", "06-06", "09-13"],
  2058: ["01-24", "04-04", "06-25", "10-02"],
  2059: ["02-12", "04-05", "06-14", "09-21"],
  2060: ["02-02", "04-04", "06-03", "09-09"],
  2061: ["01-21", "04-04", "06-22", "09-28"],
  2062: ["02-09", "04-04", "06-11", "09-17"],
  2063: ["01-29", "04-05", "06-01", "10-06"],
  2064: ["02-17", "04-04", "06-19", "09-25"],
  2065: ["02-05", "04-04", "06-08", "09-15"],
  2066: ["01-26", "04-04", "05-28", "10-03"],
  2067: ["02-14", "04-05", "06-16", "09-23"],
  2068: ["02-03", "04-04", "06-04", "09-11"],
  2069: ["01-23", "04-04", "06-23", "09-29"],
  2070: ["02-11", "04-04", "06-13", "09-19"],
  2071: ["01-31", "04-05", "06-02", "09-08"],
  2072: ["02-19", "04-04", "06-20", "09-26"],
  2073: ["02-07", "04-04", "06-10", "09-16"],
  2074: ["01-27", "04-04", "05-30", "10-05"],
  2075: ["02-15", "04-04", "06-17", "09-24"],
  2076: ["02-05", "04-04", "06-06", "09-12"],
  2077: ["01-24", "04-04", "06-24", "10-01"],
  2078: ["02-12", "04-04", "06-14", "09-20"],
  2079: ["02-02", "04-04", "06-04", "09-10"],
  2080: ["01-22", "04-04", "06-22", "09-28"],
  2081: ["02-09", "04-04", "06-11", "09-17"],
  2082: ["01-29", "04-04", "06-01", "10-06"],
  2083: ["02-17", "04-04", "06-19", "09-26"],
  2084: ["02-06", "04-04", "06-07", "09-14"],
  2085: ["01-26", "04-04", "05-27", "10-03"],
  2086: ["02-14", "04-04", "06-15", "09-22"],
  2087: ["02-03", "04-04", "06-05", "09-11"],
  2088: ["01-24", "04-04", "06-23", "09-29"],
  2089: ["02-10", "04-04", "06-13", "09-18"],
  2090: ["01-30", "04-04", "06-02", "09-08"],
  2091: ["02-18", "04-04", "06-21", "09-27"],
  2092: ["02-07", "04-04", "06-09", "09-16"],
  2093: ["01-27", "04-04", "05-29", "10-05"],
  2094: ["02-15", "04-04", "06-17", "09-24"],
  2095: ["02-05", "04-04", "06-06", "09-13"],
  2096: ["01-25", "04-04", "06-24", "09-30"],
  2097: ["02-12", "04-04", "06-14", "09-20"],
  2098: ["02-01", "04-04", "06-04", "09-09"],
  2099: ["01-21", "04-04", "06-23", "09-29"],
  2100: ["02-09", "04-05", "06-12", "09-18"],
}
// END GENERATED FORECAST

function dayParts(dayUtc) {
  var d = new Date(dayUtc)
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1,
    day: d.getUTCDate(), weekday: d.getUTCDay() }
}

function monthDay(parts) {
  return (parts.month < 10 ? "0" : "") + parts.month + "-" +
    (parts.day < 10 ? "0" : "") + parts.day
}

function dateOf(year, mmdd) {
  return Date.UTC(year, Number(mmdd.slice(0, 2)) - 1, Number(mmdd.slice(3, 5)))
}

// Observed announced schedule overrides the projection. The forecast covers only
// the dates granted by the current national holiday law (Order 795, effective 2025).
// https://app.www.gov.cn/govdata/gov/202411/12/521605/article.html
// Bridge days, substitute rest days and future policy changes cannot be known yet.
function calendarForDay(dayUtc) {
  var p = dayParts(dayUtc)
  var official = OFFICIAL_HOLIDAYS[p.year]
  var md = monthDay(p)
  if (official) {
    for (var i = 0; i < official.length; i++) {
      if (official[i][0] <= md && md <= official[i][1])
        return { confidence: "official", holiday: true }
    }
    return { confidence: "official", holiday: false }
  }
  var a = FESTIVAL_ANCHORS[p.year]
  if (!a) return { confidence: "unavailable", holiday: false }
  var spring = dateOf(p.year, a[0])
  var holiday = md === "01-01" || md === "05-01" || md === "05-02"
    || ("10-01" <= md && md <= "10-03")
    || (spring - DAY_MS <= dayUtc && dayUtc <= spring + 2 * DAY_MS)
    || md === a[1] || md === a[2] || md === a[3]
  return { confidence: "forecast", holiday: holiday }
}

function chinaDay(nowMs) {
  var d = new Date(nowMs + CHINA_OFFSET_MS)
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
}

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

// Scan the official provider day, including long holidays and year boundaries.
function windowsAround(nowMs) {
  var day = chinaDay(nowMs)
  var windows = []
  for (var offset = -1; offset <= 32; offset++) {
    var dayUtc = day + offset * DAY_MS
    var weekday = new Date(dayUtc).getUTCDay()
    if (weekday < 1 || weekday > 5) continue
    var calendar = calendarForDay(dayUtc)
    if (calendar.holiday) continue
    var midnightMs = dayUtc - CHINA_OFFSET_MS
    for (var i = 0; i < CHINA_WINDOWS_MIN.length; i++) {
      windows.push({
        startMs: midnightMs + CHINA_WINDOWS_MIN[i][0] * MINUTE_MS,
        endMs: midnightMs + CHINA_WINDOWS_MIN[i][1] * MINUTE_MS,
        confidence: calendar.confidence
      })
    }
  }
  return windows
}

// Ordered windows regardless of the display zone; include a current window.
function upcoming(nowMs, count) {
  return windowsAround(nowMs).filter(function(w) {return w.endMs > nowMs}).slice(0,count)
}
// Clip absolute elapsed time; unlike a local-midnight calendar grid this remains
// correct across DST gaps, folds, and local date changes.
function rollingSegments(nowMs, hours) {
  var span = hours*3600000, end = nowMs+span
  return windowsAround(nowMs).filter(function(w) {return w.startMs<end && w.endMs>nowMs})
    .map(function(w) {return {
      start: (Math.max(nowMs,w.startMs)-nowMs)/span,
      length: (Math.min(end,w.endMs)-Math.max(nowMs,w.startMs))/span,
      confidence:w.confidence
    }})
}

function status(nowMs) {
  var windows = windowsAround(nowMs)
  var current = null
  var nextStart = null
  var nextStartCalendarStatus = null
  var currentCalendar = calendarForDay(chinaDay(nowMs))
  var nextChange = null
  var nextChangeIsPeak = false
  for (var i = 0; i < windows.length; i++) {
    var w = windows[i]
    if (w.startMs <= nowMs && nowMs < w.endMs) current = w
    if (w.startMs > nowMs && (nextStart === null || w.startMs < nextStart)) {
      nextStart = w.startMs
      nextStartCalendarStatus = w.confidence
    }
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
    calendarStatus: currentCalendar.confidence,
    holiday: currentCalendar.holiday,
    nextStartCalendarStatus: nextStartCalendarStatus || "unavailable",
    // Pricing warnings are deliberately disabled for unannounced calendar years.
    canWarnStart: nextStartCalendarStatus === "official",
    canWarnEnd: current !== null && current.confidence === "official",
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
    OFFICIAL_HOLIDAYS: OFFICIAL_HOLIDAYS,
    FESTIVAL_ANCHORS: FESTIVAL_ANCHORS,
    calendarForDay: calendarForDay,
    chinaDay: chinaDay,
    TEHRAN_WINDOWS_MIN: TEHRAN_WINDOWS_MIN,
    UTC_WINDOWS_MIN: UTC_WINDOWS_MIN,
    windowsAround: windowsAround,
    status: status,
    upcoming: upcoming,
    rollingSegments: rollingSegments,
    tehranWeekday: tehranWeekday,
    msUntilNextMinute: msUntilNextMinute,
    minutesUntil: minutesUntil,
    tehranClock: tehranClock
  }
}
