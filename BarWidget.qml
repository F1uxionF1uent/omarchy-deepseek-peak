import QtQuick
import Quickshell
import Quickshell.Io
import qs.Commons
import qs.Commons as Commons
import qs.Ui
import "Peak.js" as Peak
import "Zone.js" as Zone

BarWidget {
  id: root
  moduleName: "f1uxionf1uent.deepseek-peak"

  property real nowMs: Date.now()
  property bool popupOpen: false
  property var zones: ["UTC"]
  property bool catalogReady: false
  property var wallTimes: ({})
  property string wallZone: ""
  property bool conversionFailed: false
  property var fired: ({})
  readonly property string requestedZone: typeof setting("timezone", "system") === "string" ? setting("timezone", "system") : ""
  readonly property var selectedZone: Zone.resolveZone(requestedZone, zones)
  readonly property string alertMode: Zone.alertMode(setting("alerts", "both"))
  readonly property string clockFormat: Zone.clockFormat(setting("clockFormat", "24h"))
  readonly property var windows: Peak.upcoming(nowMs, 3)
  readonly property var peakState: Peak.status(nowMs)
  readonly property var timeline: Peak.rollingSegments(nowMs, 24)
  readonly property bool isPeak: peakState.peak
  readonly property color foreground: bar ? bar.foreground : Commons.Color.foreground
  readonly property color popupText: Commons.Color.popups.text
  readonly property color popupMuted: Util.alpha(Commons.Color.popups.text, 0.62)
  readonly property var zoneOptions: [{ value:"system", label:strings.t("timezone.system") }].concat(
    zones.map(function(z) {return {value:z, label:z.replace(/_/g, " ")} }))

  implicitWidth: button.implicitWidth
  implicitHeight: button.implicitHeight
  Commons.Translations { id: strings; directory: Qt.resolvedUrl("i18n") }

  function close() { popupOpen = false }
  function saveSetting(key, value) {
    var entry = {id: root.moduleName}
    for (var k in root.settings) if (k !== "id") entry[k] = root.settings[k]
    entry[key] = value
    root.settings = entry
    if (root.bar && root.bar.shell && typeof root.bar.shell.updateEntryInline === "function")
      root.bar.shell.updateEntryInline(root.moduleName, entry)
  }

  // Read the installed operating system tzdata catalog once. It is a fixed
  // local path, not a remote dependency or user-supplied command.
  Process {
    id: catalog
    command: ["/usr/bin/cat", "/usr/share/zoneinfo/tzdata.zi"]
    stdout: StdioCollector { id: catalogText }
    onExited: function(code) {
      root.zones = code === 0 ? Zone.parseZones(catalogText.text) : ["UTC"]
      root.catalogReady = true
      root.refreshWallTimes()
    }
  }
  // One small, bounded batch of local timezone conversions per minute.
  // Epochs and numeric output, with no shell, no network, no machine timezone changes.
  Process {
    id: converter
    property string zoneForRun: ""
    property var keysForRun: []
    command: ["/usr/bin/date", "--file=-", "+%Y-%m-%d|%H|%M|%u|%z"]
    stdout: StdioCollector { id: converted }
    onStarted: {
      write(Zone.dateInput(keysForRun))
      stdinEnabled = false
    }
    onExited: function(code) {
      if (zoneForRun !== root.selectedZone || keysForRun[0] !== Zone.minuteKey(root.nowMs)) {
        Qt.callLater(root.refreshWallTimes)
        return
      }
      var data = code === 0 ? Zone.parseDateOutput(converted.text, keysForRun) : null
      root.conversionFailed = data === null
      if (data !== null) {
        root.wallTimes = data
        root.wallZone = zoneForRun
        root.checkNotifications()
      } else {
        root.wallTimes = ({})
        root.wallZone = ""
      }
    }
  }

  function refreshWallTimes() {
    if (converter.running || selectedZone === null) return
    converter.zoneForRun = selectedZone
    converter.keysForRun = Zone.requestTimes(nowMs, peakState, windows)
    converter.environment = Zone.environmentFor(selectedZone)
    converter.stdinEnabled = true
    converter.running = true
  }
  onSelectedZoneChanged: {
    root.wallTimes = ({})
    root.wallZone = ""
    root.conversionFailed = false
    Qt.callLater(root.refreshWallTimes)
  }
  function resync() {
    root.nowMs = Date.now()
    root.refreshWallTimes()
    minuteTick.restart()
  }
  function wall(ms) {
    if (wallZone !== selectedZone) return null
    return wallTimes[Zone.minuteKey(ms)] || null
  }
  function digits(value, width) {
    var s=String(value)
    while(s.length<(width||0)) s="0"+s
    return s.split("").map(function(d){return Commons.I18n.formatNumber(Number(d))}).join("")
  }
  function formatClock(ms) {
    var p=wall(ms)
    if (!p) return "—"
    if (clockFormat === "12h") {
      return strings.t("clock.withMeridiem")
        .arg(digits(p.hour%12||12,1)+":"+digits(p.minute,2))
        .arg(strings.t(p.hour<12 ? "clock.am" : "clock.pm"))
    }
    return digits(p.hour,2)+":"+digits(p.minute,2)
  }
  function formatOffset(p) {
    return p ? "UTC"+p.offset.slice(0,3)+":"+p.offset.slice(3) : "—"
  }
  function formatDayClock(ms) {
    var p=wall(ms)
    if (!p) return "—"
    var locale=Qt.locale(Commons.I18n.formatLocale)
    return strings.t("clock.dayTime").arg(locale.dayName(p.weekday, Locale.ShortFormat))
      .arg(digits(p.year,4)+"-"+digits(p.month,2)+"-"+digits(p.day,2)).arg(formatClock(ms)).arg(formatOffset(p))
  }
  function sameWallDate(a,b) {
    return a && b && a.year===b.year && a.month===b.month && a.day===b.day && a.offset===b.offset
  }
  function windowLabel(win) {
    var a=wall(win.startMs), b=wall(win.endMs)
    if (sameWallDate(a,b))
      return strings.t(win.confidence==="official"?"windows.compact":"windows.compactEstimated")
        .arg(formatDayClock(win.startMs)).arg(formatClock(win.endMs))
    return strings.t(win.confidence==="official"?"windows.range":"windows.estimated")
      .arg(formatDayClock(win.startMs)).arg(formatDayClock(win.endMs))
  }
  function durationText(targetMs) {
    var mins=Peak.minutesUntil(targetMs, nowMs)
    var days=Math.floor(mins/1440), hours=Math.floor((mins%1440)/60), rest=mins%60
    var num=Commons.I18n.formatNumber
    if (days>0) return strings.t("duration.daysHours").arg(num(days)).arg(num(hours))
    if (hours>0 && rest>0) return strings.t("duration.hoursMinutes").arg(num(hours)).arg(num(rest))
    if (hours>0) return strings.t("duration.hours").arg(num(hours))
    return strings.t("duration.minutes").arg(num(rest))
  }
  function fire(key, title, body) {
    if (fired[key]) return
    // At most one bar instance delivers notifications on a multi-monitor host.
    if (bar && typeof bar.moduleWidgets === "function") {
      var peers=bar.moduleWidgets(moduleName)
      if (peers.length && peers[0] !== root) return
    }
    var next=Object.assign({},fired); next[key]=true
    var keys=Object.keys(next)
    if (keys.length>32) {
      var trimmed={}
      for(var i=keys.length-16;i<keys.length;i++) trimmed[keys[i]]=true
      next=trimmed
    }
    fired=next
    Quickshell.execDetached(["omarchy-notification-send",title,body])
  }
  function checkNotifications() {
    if (alertMode === "off" || selectedZone === null || wallZone !== selectedZone) return
    var s=peakState, entering=!s.peak
    if (entering ? (alertMode==="end" || !s.canWarnStart) : (alertMode==="start" || !s.canWarnEnd)) return
    var target=entering ? s.nextStartMs : s.windowEndMs
    var stage=Zone.warningStage(target,nowMs)
    if (!stage || !wall(target)) return
    var key=(entering?"start-":"end-")+stage+":"+target
    fire(key,strings.t("notify.title"),strings.t(entering?"notify.start":"notify.end")
      .arg(durationText(target)).arg(formatDayClock(target)))
  }
  function currentStatusLabel(s) {
    if(s.calendarStatus!=="official")
      return s.peak?strings.t("popup.status.estimatedPeak"):strings.t("popup.status.estimatedOffpeak")
    return s.peak?strings.t("popup.status.peak"):strings.t("popup.status.offpeak")
  }
  function calendarNote(s) {
    if (s.calendarStatus==="unavailable" || (!s.peak && s.nextStartCalendarStatus==="unavailable"))
      return strings.t("calendar.unavailable")
    if (s.calendarStatus==="forecast" || (!s.peak && s.nextStartCalendarStatus==="forecast"))
      return strings.t("calendar.forecast")
    if (s.holiday) return strings.t("calendar.holiday")
    return strings.t("calendar.official")
  }
  function zoneNote() {
    if (requestedZone!=="system" && !catalogReady) return strings.t("timezone.loading")
    if (selectedZone===null) return strings.t("timezone.invalid")
    if (conversionFailed) return strings.t("timezone.error")
    if (!wall(nowMs)) return strings.t("timezone.loading")
    return strings.t("timezone.current").arg(selectedZone==="system"?strings.t("timezone.system"):selectedZone)
      .arg(formatClock(nowMs)).arg(formatOffset(wall(nowMs)))
  }

  readonly property string popupStatus: {
    var s=peakState
    if(s.peak) return strings.t("popup.peakUntil").arg(formatDayClock(s.windowEndMs)).arg(durationText(s.windowEndMs))
    return s.nextStartMs>0?strings.t("popup.nextPeak").arg(formatDayClock(s.nextStartMs)).arg(durationText(s.nextStartMs)):strings.t("calendar.noNext")
  }
  // Hover is a single glance; exact times, zone and calendar details live in the popup.
  function tooltipLabel(s) {
    var label=currentStatusLabel(s)
    var target=s.peak?s.windowEndMs:s.nextStartMs
    if (!(target>nowMs) || !(s.peak?s.canWarnEnd:s.canWarnStart)) return label
    return strings.t(s.peak?"tooltip.countdownPeak":"tooltip.countdownOffpeak")
      .arg(label).arg(durationText(target))
  }
  readonly property string tooltipText: tooltipLabel(peakState)

  Timer {
    id: minuteTick
    running: true
    repeat: false
    interval: Peak.msUntilNextMinute(root.nowMs)+100
    onTriggered: root.resync()
  }
  // Triggered when the shell asks its widgets to resync or when time changes.
  Component.onCompleted: { catalog.running=true; root.refreshWallTimes() }

  BarIconButton {
    id: button
    anchors.fill: parent
    bar: root.bar
    tooltipText: root.popupOpen ? "" : root.tooltipText
    iconComponent: Component {
      DeepSeekIcon {
        filled: root.isPeak
        color: root.foreground
        opacity: root.peakState.calendarStatus!=="official" ? 0.45 : (root.isPeak ? 1 : 0.72)
      }
    }
    onPressed: function(mouseButton) {
      if(mouseButton===Qt.LeftButton){ root.popupOpen=!root.popupOpen; if(root.popupOpen) root.resync() }
      else if(mouseButton===Qt.RightButton) root.popupOpen=false
    }
  }

  PopupCard {
    id: popup
    anchorItem: root
    bar: root.bar
    owner: root
    open: root.popupOpen
    contentWidth: popup.fittedContentWidth(Style.space(365))
    contentHeight: popup.fittedContentHeight(column.implicitHeight)

    Flickable {
      id: panelScroll
      width: parent.width
      contentWidth: width
      height: Math.min(column.implicitHeight,parent.height)
      contentHeight: column.implicitHeight
      clip: true
      boundsBehavior: Flickable.StopAtBounds
      Column {
      id: column
      width: panelScroll.width
      spacing: Style.space(6)
      Row {
        spacing: Style.space(10)
        DeepSeekIcon {
          width: Style.space(32); height: Style.space(32)
          anchors.verticalCenter: parent.verticalCenter
          filled: root.isPeak
          color: root.isPeak?Commons.Color.accent:root.popupText
          opacity: root.peakState.calendarStatus!=="official"?0.45:1
        }
        Column {
          spacing: Style.space(2)
          Text {
            textFormat: Text.PlainText
            text: strings.t("popup.title")
            color: root.popupText
            font.family: Style.font.family; font.pixelSize: Style.font.subtitle; font.bold: true
          }
          Text {
            textFormat: Text.PlainText
            text: strings.t("popup.rate").arg(root.currentStatusLabel(root.peakState)).arg(root.isPeak?"2×":"1×")
            color: root.isPeak?Commons.Color.accent:root.popupMuted
            font.family: Style.font.family; font.pixelSize: Style.font.body
          }
        }
      }
      Text {
        width: parent.width; wrapMode: Text.WordWrap; textFormat: Text.PlainText
        color: root.popupText; font.family: Style.font.family; font.pixelSize: Style.font.body
        text: root.popupStatus
      }
      Text {
        width: parent.width; wrapMode: Text.WordWrap; textFormat: Text.PlainText
        color: root.popupMuted; font.family: Style.font.family; font.pixelSize: Style.font.caption
        text: root.zoneNote()
      }
      Rectangle { width: parent.width; height: Math.max(1, Style.space(1)); color: Util.alpha(root.popupText,0.12) }
      Text {
        textFormat: Text.PlainText; text: strings.t("timeline.title")
        color: root.popupText; font.family: Style.font.family; font.pixelSize: Style.font.caption; font.bold: true
      }
      Item {
        width: parent.width; height: Style.space(12)
        // Absolute 24-hour horizon, not a local civil day. Time always runs left-to-right.
        LayoutMirroring.enabled: false
        Rectangle { anchors.fill: parent; radius: Style.space(4); color: Util.alpha(root.popupText,0.16) }
        Repeater {
          model: root.timeline
          Rectangle {
            required property var modelData
            x: parent.width*modelData.start
            width: Math.max(1,parent.width*modelData.length)
            height: parent.height
            radius: Style.space(2)
            color: Commons.Color.accent
            opacity: modelData.confidence==="official"?1:0.4
          }
        }
      }
      Text {
        width:parent.width; textFormat: Text.PlainText; wrapMode: Text.WordWrap
        text: strings.t("timeline.legend").arg(root.formatClock(root.nowMs)).arg(root.formatClock(root.nowMs+86400000))
        color: root.popupMuted; font.family: Style.font.family; font.pixelSize: Style.font.caption
      }
      Text {
        textFormat: Text.PlainText; text: strings.t("windows.title")
        color: root.popupText; font.family: Style.font.family; font.pixelSize: Style.font.caption; font.bold: true
      }
      Repeater {
        model: root.windows
        Text {
          required property var modelData
          width: column.width; wrapMode: Text.WordWrap; textFormat: Text.PlainText
          color: root.popupText; font.family: Style.font.family; font.pixelSize: Style.font.caption
          text: root.windowLabel(modelData)
        }
      }
      Rectangle { width: parent.width; height: Math.max(1, Style.space(1)); color: Util.alpha(root.popupText,0.12) }
      SearchableDropdown {
        width: parent.width
        label: strings.t("timezone.title")
        options: root.zoneOptions
        value: root.selectedZone===null?"":root.selectedZone
        onChanged: function(value) { if(Zone.resolveZone(value,root.zones)!==null) root.saveSetting("timezone",value) }
      }
      Row {
        width: parent.width
        spacing: Style.space(6)
      Dropdown {
        width: (parent.width-parent.spacing)*0.62
        label: strings.t("alerts.title")
        value: root.alertMode
        options: [
          {value:"both",label:strings.t("alerts.both")},
          {value:"start",label:strings.t("alerts.start")},
          {value:"end",label:strings.t("alerts.end")},
          {value:"off",label:strings.t("alerts.off")}
        ]
        onChanged: function(value) { root.saveSetting("alerts",Zone.alertMode(value)) }
      }
      Dropdown {
        width: (parent.width-parent.spacing)*0.38
        label: strings.t("clock.title")
        value: root.clockFormat
        options: [{value:"24h",label:strings.t("clock.24h")},{value:"12h",label:strings.t("clock.12h")}]
        onChanged: function(value) { root.saveSetting("clockFormat",Zone.clockFormat(value)) }
      }
      }
      Text {
        width: parent.width; wrapMode: Text.WordWrap; textFormat: Text.PlainText
        color: root.popupMuted; font.family: Style.font.family; font.pixelSize: Style.font.caption
        text: root.calendarNote(root.peakState)+"\n"+strings.t("popup.utc")
      }
      }
    }
  }
}
