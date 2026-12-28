// Pure, QML-compatible helpers. The system's tzdata and GNU date do the
// actual IANA conversion; no JS Intl, fixed Tehran offset or network.
var SYSTEM = "system"

function validZoneName(name) {
  return typeof name === "string" && name.length <= 100 &&
    /^[A-Za-z0-9_+.-]+(\/[A-Za-z0-9_+.-]+)*$/.test(name) &&
    name.split("/").every(function(part) { return part !== "." && part !== ".." })
}
function parseZones(data) {
  if (typeof data !== "string" || data.length > 3000000) return ["UTC"]
  var zones = ["UTC"]
  var lines = data.split(/\r?\n/)
  for (var i=0; i<lines.length; i++) {
    var fields = lines[i].split(/\s+/)
    var name = fields[0] === "Z" || fields[0] === "Zone" ? fields[1]
      : fields[0] === "L" || fields[0] === "Link" ? fields[2] : ""
    if (validZoneName(name) && zones.indexOf(name) < 0) zones.push(name)
  }
  return zones.sort()
}

function resolveZone(value, zones) {
  if (value === SYSTEM) return SYSTEM
  return validZoneName(value) && zones.indexOf(value) >= 0 ? value : null
}
function environmentFor(zone) {
  // Never interpolate settings into a shell command. For explicit zones,
  // the leading colon instructs libc to load the installed tzdata file.
  // The system clock follows the host's /etc/localtime even if the long-lived
  // QML host inherited a TZ environment variable before the user travelled.
  return { LC_ALL: "C", TZ: zone === SYSTEM ? ":/etc/localtime" : ":/usr/share/zoneinfo/" + zone }
}
function minuteKey(ms) { return String(Math.floor(ms / 60000) * 60000) }
function requestTimes(now, state, windows) {
  var keys = [minuteKey(now), minuteKey(now + 86400000)]
  function add(t) {
    if (typeof t === "number" && isFinite(t) && t > 0) {
      var key = minuteKey(t)
      if (keys.indexOf(key) < 0) keys.push(key)
    }
  }
  add(state.nextStartMs); add(state.windowEndMs); add(state.nextChangeMs)
  for (var i=0;i<windows.length;i++) {add(windows[i].startMs); add(windows[i].endMs)}
  return keys
}
function dateInput(keys) {
  return keys.map(function(key) { return "@" + Math.floor(Number(key)/1000) }).join("\n") + "\n"
}
// LC_ALL=C, GNU date +%Y-%m-%d|%H|%M|%u|%z. Output must match the request
// exactly in count and contain only valid numeric fields, never markup.
function parseDateOutput(output, keys) {
  if (typeof output !== "string" || output.length > 20000) return null
  var rows = output.trim().split(/\r?\n/)
  if (rows.length !== keys.length) return null
  var out={}
  for (var i=0;i<rows.length;i++) {
    var m=/^(\d{4})-(\d{2})-(\d{2})\|(\d{2})\|(\d{2})\|([1-7])\|([+-]\d{4})$/.exec(rows[i])
    if (!m) return null
    var y=+m[1], mo=+m[2], day=+m[3], h=+m[4], min=+m[5], weekday=+m[6]
    var d=new Date(Date.UTC(y,mo-1,day))
    if (mo<1 || mo>12 || day<1 || d.getUTCDate()!==day || d.getUTCMonth()!==mo-1 ||
        (d.getUTCDay()||7)!==weekday || h>23 || min>59 || +m[7].slice(1,3)>14 ||
        +m[7].slice(3,5)>59) return null
    out[keys[i]]={year:y,month:mo,day:day,hour:h,minute:min,weekday:weekday,offset:m[7]}
  }
  return out
}
function warningStage(targetMs, nowMs) {
  var delta=targetMs-nowMs
  if (delta<=0 || delta>10*60000+45000) return 0
  // If the machine resumes inside the five-minute window, send one current
  // warning, not both stale "10 minutes" and "5 minutes" notices.
  return delta<=5*60000+45000 ? 5 : 10
}
function alertMode(mode) {
  return ["both","start","end","off"].indexOf(mode)>=0 ? mode : "both"
}
function clockFormat(format) {return format==="12h" ? "12h" : "24h"}

if (typeof module !== "undefined") module.exports={
  SYSTEM:SYSTEM,validZoneName:validZoneName,parseZones:parseZones,resolveZone:resolveZone,
  environmentFor:environmentFor,minuteKey:minuteKey,requestTimes:requestTimes,dateInput:dateInput,
  parseDateOutput:parseDateOutput,warningStage:warningStage,alertMode:alertMode,clockFormat:clockFormat
}
