import QtQuick
import Quickshell
import qs.Commons
import qs.Commons as Commons
import qs.Ui
import "Peak.js" as Peak

BarWidget {
  id: root
  moduleName: "f1uxionf1uent.deepseek-peak"

  // Aligned to whole minutes by the timer below. Peak windows start and end
  // on whole minutes, so keeping this on a minute edge switches the icon on
  // time without waking every second.
  property real nowMs: Date.now()
  property bool popupOpen: false

  readonly property var peakState: Peak.status(root.nowMs)
  readonly property bool isPeak: peakState.peak
  readonly property color foreground: bar ? bar.foreground : Commons.Color.foreground
  readonly property color popupText: Commons.Color.popups.text
  readonly property color popupMuted: Util.alpha(Commons.Color.popups.text, 0.62)

  implicitWidth: button.implicitWidth
  implicitHeight: button.implicitHeight

  Commons.Translations { id: strings; directory: Qt.resolvedUrl("i18n") }

  property var fired: ({})

  function close() { popupOpen = false }

  function fire(key, title, body) {
    if (root.fired[key]) return
    var next = Object.assign({}, root.fired)
    next[key] = true
    // Keep only recent markers.
    var keys = Object.keys(next)
    if (keys.length > 32) {
      var trimmed = {}
      for (var i = Math.max(0, keys.length - 16); i < keys.length; i++) trimmed[keys[i]] = true
      next = trimmed
    }
    root.fired = next
    Quickshell.execDetached(["omarchy-notification-send", title, body])
  }

  function checkNotifications() {
    var now = root.nowMs
    var state = Peak.status(now)
    function near(targetMs, mins) { return Math.abs(targetMs - now) <= mins * 60 * 1000 + 45000 && now < targetMs }
    // Warn before peak starts.
    if (!state.peak && state.canWarnStart && state.nextStartMs > 0) {
      if (near(state.nextStartMs, 10)) fire("start-10:" + state.nextStartMs, strings.t("notify.title"), strings.t("notify.startIn10").arg(formatClock(state.nextStartMs)))
      if (near(state.nextStartMs, 5))  fire("start-5:"  + state.nextStartMs, strings.t("notify.title"), strings.t("notify.startIn5").arg(formatClock(state.nextStartMs)))
    }
    // Warn before peak ends.
    if (state.peak && state.canWarnEnd && state.windowEndMs > 0) {
      if (near(state.windowEndMs, 10)) fire("end-10:" + state.windowEndMs, strings.t("notify.title"), strings.t("notify.endIn10").arg(formatClock(state.windowEndMs)))
      if (near(state.windowEndMs, 5))  fire("end-5:"  + state.windowEndMs, strings.t("notify.title"), strings.t("notify.endIn5").arg(formatClock(state.windowEndMs)))
    }
  }

  function formatClock(ms) {
    var t = Peak.tehranClock(ms)
    return Qt.locale(Commons.I18n.formatLocale).toString(new Date(2000, 0, 1, t.hour, t.minute), "HH:mm")
  }

  function formatDayClock(ms) {
    var locale = Qt.locale(Commons.I18n.formatLocale)
    return locale.dayName(Peak.tehranWeekday(ms), Locale.ShortFormat) + " " + formatClock(ms)
  }

  function formatMinutesRange(pair) {
    var locale = Qt.locale(Commons.I18n.formatLocale)
    function at(minutes) {
      return locale.toString(new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60), "HH:mm")
    }
    return at(pair[0]) + "–" + at(pair[1])
  }

  function durationText(targetMs) {
    var mins = Peak.minutesUntil(targetMs, root.nowMs)
    var hours = Math.floor(mins / 60)
    var rest = mins % 60
    var num = Commons.I18n.formatNumber
    if (hours > 0 && rest > 0) return strings.t("duration.hoursMinutes").arg(num(hours)).arg(num(rest))
    if (hours > 0) return strings.t("duration.hours").arg(num(hours))
    return strings.t("duration.minutes").arg(num(rest))
  }

  function currentStatusLabel(s) {
    if (s.calendarStatus !== "official")
      return s.peak ? strings.t("popup.status.estimatedPeak") : strings.t("popup.status.estimatedOffpeak")
    return s.peak ? strings.t("popup.status.peak") : strings.t("popup.status.offpeak")
  }

  function calendarNote(s) {
    if (s.calendarStatus === "unavailable" || (!s.peak && s.nextStartCalendarStatus === "unavailable"))
      return strings.t("calendar.unavailable")
    if (s.calendarStatus === "forecast" || (!s.peak && s.nextStartCalendarStatus === "forecast"))
      return strings.t("calendar.forecast")
    if (s.holiday) return strings.t("calendar.holiday")
    return strings.t("calendar.official")
  }

  readonly property string tooltipText: {
    var s = root.peakState
    var text = s.peak ? strings.t("tooltip.peak").arg(formatClock(s.windowEndMs)).arg(durationText(s.windowEndMs))
      : s.nextStartMs > 0 ? strings.t("tooltip.offpeak").arg(formatDayClock(s.nextStartMs)).arg(durationText(s.nextStartMs))
      : strings.t("calendar.noNext")
    return text + " · " + calendarNote(s)
  }

  readonly property string popupStatus: {
    var s = root.peakState
    if (s.peak) return strings.t("popup.peakUntil").arg(formatClock(s.windowEndMs)).arg(durationText(s.windowEndMs))
    return s.nextStartMs > 0 ? strings.t("popup.nextPeak").arg(formatDayClock(s.nextStartMs)).arg(durationText(s.nextStartMs))
      : strings.t("calendar.noNext")
  }

  readonly property string tehranSchedule: {
    var windows = Peak.TEHRAN_WINDOWS_MIN
    return strings.t("popup.weekdays") + " · "
      + strings.t("popup.rangeJoin").arg(formatMinutesRange(windows[0])).arg(formatMinutesRange(windows[1]))
  }

  Timer {
    id: minuteTick
    running: true
    repeat: true
    interval: Peak.msUntilNextMinute(root.nowMs) + 100
    onTriggered: {
      root.nowMs = Date.now()
      root.checkNotifications()
      minuteTick.restart()
    }
  }

  // Poll lightly so warnings fire even when the minute tick is not aligned
  // to the 10/5-minute marks.
  Timer {
    running: true
    repeat: true
    interval: 30000
    onTriggered: {
      root.nowMs = Date.now()
      root.checkNotifications()
      minuteTick.interval = Peak.msUntilNextMinute(root.nowMs) + 100
      minuteTick.restart()
    }
  }

  Component.onCompleted: checkNotifications()

  BarIconButton {
    id: button
    anchors.fill: parent
    bar: root.bar
    tooltipText: root.popupOpen ? "" : root.tooltipText
    iconComponent: Component {
      DeepSeekIcon {
        filled: root.isPeak
        color: root.foreground
        opacity: root.peakState.calendarStatus !== "official" ? 0.45 : (root.isPeak ? 1 : 0.72)
      }
    }
    onPressed: function(mouseButton) {
      if (mouseButton === Qt.LeftButton) root.popupOpen = !root.popupOpen
      else if (mouseButton === Qt.RightButton) root.popupOpen = false
    }
  }

  PopupCard {
    id: popup
    anchorItem: root
    bar: root.bar
    owner: root
    open: root.popupOpen
    contentWidth: popup.fittedContentWidth(Style.space(310))
    contentHeight: popup.fittedContentHeight(column.implicitHeight)

    Column {
      id: column
      width: parent.width
      spacing: Style.space(8)

      Row {
        spacing: Style.space(10)

        DeepSeekIcon {
          width: Style.space(30)
          height: Style.space(30)
          anchors.verticalCenter: parent.verticalCenter
          filled: root.isPeak
          color: root.isPeak ? Commons.Color.accent : root.popupText
          opacity: root.peakState.calendarStatus !== "official" ? 0.45 : (root.isPeak ? 1 : 0.8)
        }

        Column {
          spacing: Style.space(2)
          anchors.verticalCenter: parent.verticalCenter

          Text {
            textFormat: Text.PlainText
            text: strings.t("popup.title")
            color: root.popupText
            font.family: Style.font.family
            font.pixelSize: Style.font.subtitle
            font.bold: true
          }

          Text {
            textFormat: Text.PlainText
            text: root.currentStatusLabel(root.peakState)
              + " · " + root.popupStatus
            color: root.isPeak ? Commons.Color.accent : root.popupMuted
            font.family: Style.font.family
            font.pixelSize: Style.font.body
            font.bold: root.isPeak
            elide: Text.ElideRight
            width: Math.min(implicitWidth, column.width - Style.space(40))
          }
        }
      }

      Rectangle {
        width: parent.width
        height: Math.max(1, Style.space(1))
        color: Util.alpha(root.popupText, 0.12)
      }

      Text {
        textFormat: Text.PlainText
        text: strings.t("popup.scheduleTitle")
        color: root.popupMuted
        font.family: Style.font.family
        font.pixelSize: Style.font.caption
      }

      Text {
        textFormat: Text.PlainText
        width: parent.width
        wrapMode: Text.WordWrap
        text: root.tehranSchedule
        color: root.popupText
        font.family: Style.font.family
        font.pixelSize: Style.font.body
      }

      Text {
        textFormat: Text.PlainText
        width: parent.width
        wrapMode: Text.WordWrap
        text: root.calendarNote(root.peakState) + "\n" + strings.t("popup.utc")
        color: root.popupMuted
        font.family: Style.font.family
        font.pixelSize: Style.font.caption
      }
    }
  }
}
