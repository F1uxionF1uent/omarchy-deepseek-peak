// Test the actual QML JavaScript warning and label functions with host mocks.
// This does not substitute for launching the Omarchy/Quickshell UI.
const assert = require("node:assert/strict")
const fs = require("node:fs")
const vm = require("node:vm")
const path = require("node:path")
const Peak = require("../Peak.js")
const qml = fs.readFileSync(path.join(__dirname, "../BarWidget.qml"), "utf8")
const en = require("../i18n/en.json")
const fa = require("../i18n/fa.json")
for (const [,key] of qml.matchAll(/strings\.t\("([^"]+)"\)/g)) {
  assert.ok(en[key] && fa[key], "missing locale key: "+key)
}
// The actual functions are top-level, with two-space closing braces.
function source(name) {
  const match=qml.match(new RegExp("^  function "+name+"\\([^\\n]*\\) \\{[\\s\\S]*?^  \\}","m"))
  assert.ok(match, name)
  return match[0]
}
const context={
  Peak,
  root:{nowMs:0},
  strings:{t:key=>({arg:t=>key+":"+t,toString:()=>key})},
  formatClock:ms=>new Date(ms).toISOString(),
  events:[],
  fire:(key,title,body)=>context.events.push(key)
}
vm.createContext(context)
vm.runInContext(["checkNotifications","currentStatusLabel","calendarNote"].map(source).join("\n"), context)
function warnings(time){
  context.events.length=0
  context.root.nowMs=Date.parse(time)
  context.checkNotifications()
  return [...context.events]
}
assert.deepEqual(warnings("2027-01-01T00:50:00Z"),[])
assert.deepEqual(warnings("2027-01-01T05:55:00Z"),[])
assert.deepEqual(warnings("2027-02-05T00:50:00Z"),[])
assert.deepEqual(warnings("2027-01-04T00:50:00Z"),["start-10:"+Date.parse("2027-01-04T01:00:00Z")])
assert.deepEqual(warnings("2027-01-04T03:50:00Z"),["end-10:"+Date.parse("2027-01-04T04:00:00Z")])
assert.deepEqual(warnings("2028-01-03T00:50:00Z"),[])
assert.deepEqual(warnings("2028-01-03T03:50:00Z"),[])
assert.equal(String(context.calendarNote(Peak.status(Date.parse("2027-01-01T09:00:00Z")))),"calendar.holiday")
assert.equal(String(context.calendarNote(Peak.status(Date.parse("2027-12-31T10:00:00Z")))),"calendar.forecast")
assert.equal(String(context.currentStatusLabel(Peak.status(Date.parse("2028-01-03T09:00:00Z")))),"popup.status.estimatedPeak")
assert.equal(String(context.calendarNote(Peak.status(Date.parse("2101-01-03T09:00:00Z")))),"calendar.unavailable")
console.log("ok: 11 widget warning/label cases and bilingual translation keys (host mocked)")
