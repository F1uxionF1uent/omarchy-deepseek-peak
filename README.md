<div align="center">

<img src="assets/hero.webp" alt="Illustration of a blue whale crossing a global time orbit" width="100%">

# DeepSeek Peak Hours

**A small, global pricing clock for the Omarchy desktop.**

Know the reference pricing window before you start a long AI session.

![Omarchy](https://img.shields.io/badge/Omarchy-Quickshell-313244)
![Calendar](https://img.shields.io/badge/Calendar-2026%E2%80%932027-167d6c)
![Offline](https://img.shields.io/badge/Runtime-offline-2d5fca)
![License](https://img.shields.io/badge/License-MIT-6b7280)

[Install](#install) · [Features](#features) · [Settings](#settings) · [Calendar](#calendar-coverage) · [Development](#development)

</div>

*Cover illustration generated with ChatGPT for this project; not a screenshot or data visualization.*

## Features

- **Glanceable bar icon:** filled whale during peak, outlined outside peak; dimmed for projected calendars.
- **Worldwide clock:** defaults to the system time zone. Search and select any IANA identifier installed on Linux, including fractional offsets, daylight-saving transitions and date rollover, without changing the system clock.
- **One truth, many displays:** the pricing rule remains tied to Beijing/UTC; the popup and notification timestamps use your chosen display zone. Every upcoming window includes its local date and UTC offset.
- **Time horizon:** status and countdown, an elapsed 24-hour timeline, three upcoming peak windows.
- **Calendar-aware:** official holiday bands for 2026–2027, clearly distinguished statutory-date projections through 2100.
- **Configurable warnings:** 10 and 5 minutes before peak begins or ends, either direction or off. No alerts for forecast-only pricing windows.
- **Native look:** follows Omarchy theme and language, with English and Persian catalogs; 12/24-hour display.

> This is an **unofficial reference clock** for DeepSeek's direct API pricing rule. It does not inspect actual requests, bill you, change models or control OpenCode. Other providers/resellers may have different pricing.

## Preview

<img src="assets/bar-preview.png" width="280" alt="Actual 1.2.0 Omarchy bar preview, off-peak whale icon">

Actual 1.2.0 bar-render check using Omarchy’s preview tool.

<img src="assets/popup-preview.png" width="420" alt="Actual QML popup rendered with the New York time zone, timeline, upcoming windows, alert and clock settings">

Controlled offscreen render of the actual QML panel with a fixed example instant (2027-01-04T02:30Z), New York display timezone and alerts off. It is not a live billing screenshot. [Original desktop screenshot (1.0.0)](preview.png). The generated cover is not a representation of the running UI.

## Install

[Marketplace entry](https://omarchyplugins.com/plugin.html?id=f1uxionf1uent.deepseek-peak) · [Source](https://github.com/F1uxionF1uent/omarchy-deepseek-peak)

From the Omarchy shell:

```bash
omarchy plugin add https://github.com/F1uxionF1uent/omarchy-deepseek-peak.git --enable --before omarchy.weather
```

The listed marketplace snapshot and the repository's development version may differ. Consult the marketplace for the reviewed version. See [Development](#development) for checking a new version before installing it.

## Settings

Left-click the whale to view the popup and choose a timezone, alert mode, or clock format. Right-click closes it. Selections are saved to the widget's own inline Omarchy bar settings. No separate config or system-timezone change is required.

You can also set them via the standard Omarchy CLI:

```bash
omarchy bar set f1uxionf1uent.deepseek-peak timezone America/New_York
omarchy bar set f1uxionf1uent.deepseek-peak timezone system
omarchy bar set f1uxionf1uent.deepseek-peak clockFormat 12h
omarchy bar set f1uxionf1uent.deepseek-peak alerts both
```

| Setting | Values | Default |
|---|---|---|
| `timezone` | `system`, `UTC`, or any installed IANA zone (e.g. `Asia/Tehran`, `Asia/Kathmandu`, `Australia/Lord_Howe`) | `system` |
| `clockFormat` | `24h`, `12h` | `24h` |
| `alerts` | `both`, `start`, `end`, `off` | `both` |

The timeline covers **elapsed** 24 hours rather than a civil day (which can be 23 or 25 hours when clocks change). The selected timezone never changes the actual pricing windows. A missing/invalid timezone or conversion displays an explicit error instead of silently reporting another zone.

## Schedule

Based on the [published DeepSeek API pricing rule](https://api-docs.deepseek.com/quick_start/pricing/#model-details), which may change:

- UTC: Mon–Fri 01:00–04:00 and 06:00–10:00
- Asia/Tehran (UTC+3:30): Mon–Fri 04:30–07:30 and 09:30–13:30
- Saturdays, Sundays and mainland Chinese public holiday periods are off-peak; **weekend make-up workdays remain off-peak**. Billing dates follow Beijing (UTC+8); the displayed zone is independent: choose system, UTC, or any installed IANA zone.

### Calendar coverage

| Dates | Basis | Behavior |
|---|---|---|
| 2026–2027 | State Council annual holiday notices ([2026](https://www.beijing.gov.cn/cs/gncs/zcwj/202603/t20260327_4568275.html), [2027](https://www.forestry.gov.cn/lyj/1/szxx/20261105/695102.html)) | Full published holiday periods, including adjusted rest days |
| 2028–2100 | [Current nationwide holiday law (Order 795)](https://app.www.gov.cn/govdata/gov/202411/12/521605/article.html) + [Hong Kong Observatory calendar conversion tables](https://www.hko.gov.hk/en/gts/time/conversion1_text.htm) | Clearly labeled forecast of statutory festival dates only, not future bridge/rest days or pricing; alerts paused |
| Outside that range | No calendar table | Weekly estimate only, not a confirmed price; alerts paused |

The widget is offline at runtime (it reads the operating system's installed timezone database). It does not fetch prices, query your DeepSeek account, switch models, or execute a remotely downloaded calendar. HKO notes the possibility of one-day uncertainty for some far-future lunar/solar dates. A calendar projection is not a forecast of the provider's future policy. The current published pricing rule is evaluated against the calendar; this is not historical invoicing evidence for earlier dates.

### Keeping the calendar current

1. When a new State Council notice appears, verify its full nationwide holiday ranges against the original notice. Add that year to `OFFICIAL_HOLIDAYS` in `Peak.js` (split any cross-year periods by the actual civil year, updating both entries as needed). Keep the original URL with the data.
2. Do not copy make-up workdays as peak exceptions. DeepSeek's weekend rule is independent of working-day adjustments.
3. Verify the provider's pricing rule again; it is not automatically monitored by the widget.
4. Update the independent test table and run the Node test files. Verify with the Omarchy shell before publishing a new marketplace snapshot.

The bundled festival anchors are generated from HKO's public conversion tables, using the first regular lunar months (not leap repeats). To regenerate a **candidate** table for review, run:

```bash
python3 scripts/generate-forecast.py --start 2028 --end 2100 --output forecast.txt
```

This optional development utility retrieves only HKO text tables and validates each year's date count; no Python or network dependency for normal installation. Review the rows and replace the generated table in `Peak.js` if needed.

Design references: [dsh-deepseek-peak-clock](https://github.com/esketids/dsh-deepseek-peak-clock) (offline clock plus annual updates); [dsh-statusline-plus](https://github.com/overact/dsh-statusline-plus) (explicit uncertainty when a calendar is missing); [holiday-cn](https://github.com/NateScarlet/holiday-cn) and [Fly Island](https://github.com/flyl1u/fly-island/blob/main/docs/holidays.md) (official annual data distinct from lunar date conversion). They are references, not runtime dependencies.

## Development

### Requirements

- Native Omarchy shell/Quickshell with the UI kit (including SearchableDropdown and Dropdown).
- Standard Linux `tzdata`, GNU `date` and `cat` (already present on Omarchy).
- `omarchy-notification-send` from Omarchy. No extra runtime package, API key, or network access.
- Node.js for tests; Python is only needed to regenerate the long-range holiday forecast.

```bash
node tests/peak.test.cjs
node tests/zone.test.cjs
node tests/widget.test.cjs
omarchy plugin validate .
omarchy agent look plugin .
```

The first three commands validate the schedule, real GNU-date timezone conversions, and the widget's JavaScript alert/label behavior; the latter two check the actual Omarchy installation environment. The mocked tests do not prove the visual UI or OS notifications.

See [design notes and user feedback](docs/DESIGN.md), [contributing](CONTRIBUTING.md), and [changelog](CHANGELOG.md).

## Remove

```bash
omarchy plugin remove f1uxionf1uent.deepseek-peak
```

## License

MIT. DeepSeek is a trademark of its respective owner; this independently maintained widget is not affiliated with DeepSeek.
