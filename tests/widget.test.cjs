// Test the actual QML JS functions with host mocks, not a real UI run.
const assert=require("node:assert/strict")
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path")
const Peak=require("../Peak.js"),Zone=require("../Zone.js")
const qml=fs.readFileSync(path.join(__dirname,"../BarWidget.qml"),"utf8")
const en=require("../i18n/en.json"),fa=require("../i18n/fa.json")
for(const [,key] of qml.matchAll(/strings\.t\("([^"]+)"\)/g)) assert.ok(en[key] && fa[key],"missing locale key: "+key)
function source(name){
 const match=qml.match(new RegExp("^  function "+name+"\\([^\\n]*\\) \\{[\\s\\S]*?^  \\}","m"))
 assert.ok(match,name);return match[0]
}
function string(key){return {value:key,arg(x){this.value+=":"+x;return this},toString(){return this.value}}}
const context={Peak,Zone,selectedZone:"system",wallZone:"system",alertMode:"both",
  nowMs:0,peakState:null,strings:{t:string},durationText:()=>"...",formatDayClock:()=>"...",
  wall:()=>({}),events:[],fire:(key,title,body)=>context.events.push(key)}
vm.createContext(context)
vm.runInContext(["checkNotifications","currentStatusLabel","calendarNote","tooltipLabel"].map(source).join("\n"),context)
function warnings(time,mode="both",valid=true){
 context.events.length=0
 context.nowMs=Date.parse(time);context.peakState=Peak.status(context.nowMs)
 context.alertMode=mode;context.wallZone=valid?"system":"wrong"
 context.checkNotifications();return [...context.events]
}
assert.deepEqual(warnings("2027-01-01T00:50:00Z"),[])
assert.deepEqual(warnings("2027-01-01T05:55:00Z"),[])
assert.deepEqual(warnings("2027-02-05T00:50:00Z"),[])
assert.deepEqual(warnings("2027-01-04T00:50:00Z"),["start-10:"+Date.parse("2027-01-04T01:00:00Z")])
assert.deepEqual(warnings("2027-01-04T00:56:00Z"),["start-5:"+Date.parse("2027-01-04T01:00:00Z")])
assert.deepEqual(warnings("2027-01-04T03:50:00Z"),["end-10:"+Date.parse("2027-01-04T04:00:00Z")])
assert.deepEqual(warnings("2027-01-04T00:50:00Z","off"),[])
assert.deepEqual(warnings("2027-01-04T00:50:00Z","end"),[])
assert.deepEqual(warnings("2027-01-04T03:50:00Z","start"),[])
assert.deepEqual(warnings("2027-01-04T00:50:00Z","both",false),[])
assert.deepEqual(warnings("2028-01-03T00:50:00Z"),[])
assert.deepEqual(warnings("2028-01-03T03:50:00Z"),[])
assert.equal(String(context.calendarNote(Peak.status(Date.parse("2027-01-01T09:00:00Z")))),"calendar.holiday")
assert.equal(String(context.calendarNote(Peak.status(Date.parse("2027-12-31T10:00:00Z")))),"calendar.forecast")
assert.equal(String(context.currentStatusLabel(Peak.status(Date.parse("2028-01-03T09:00:00Z")))),"popup.status.estimatedPeak")
assert.equal(String(context.calendarNote(Peak.status(Date.parse("2101-01-03T09:00:00Z")))),"calendar.unavailable")
console.log("16 warning/label cases passed (host mocked); bilingual key check passed")

// The minimal hover has one status and one duration, not popup/date/zone details.
for (const [time, expected] of [
 ["2027-01-04T02:00:00Z", "tooltip.countdownPeak:popup.status.peak:..."],
 ["2027-01-04T00:00:00Z", "tooltip.countdownOffpeak:popup.status.offpeak:..."],
 ["2027-12-31T10:00:00Z", "popup.status.offpeak"],
 ["2028-01-03T02:00:00Z", "popup.status.estimatedPeak"],
]) {
 context.nowMs=Date.parse(time)
 assert.equal(String(context.tooltipLabel(Peak.status(context.nowMs))),expected)
}
for (const lang of [en,fa]) for (const key of ["tooltip.countdownPeak","tooltip.countdownOffpeak"]) {
 assert.ok(lang[key] && !lang[key].includes("\n") && lang[key].includes("%1") && lang[key].includes("%2"))
}
assert.ok(qml.includes('readonly property string tooltipText: tooltipLabel(peakState)'))
console.log("4 minimal hover cases and one-line bilingual templates passed")
