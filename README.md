# DeepSeek Peak Hours (Omarchy plugin)

An Omarchy shell bar widget that shows a DeepSeek whale icon: **filled** during DeepSeek peak hours and **outlined** when off-peak. It warns 10 and 5 minutes before peak starts and before peak ends when the annual holiday calendar is confirmed.

![Preview](preview.png)

## What it shows

- **Off-peak:** outlined DeepSeek whale.
- **Peak hours:** filled DeepSeek whale.
- **Tooltip:** current state and countdown (time left in peak, or time until next peak).
- **Popup (left click):** Tehran/UTC schedule and the next transition.
- **Notifications:** 10 and 5 minutes before entering/leaving a confirmed calendar window. Forecast-only dates do not send pricing alerts.
- **Calendar confidence:** confirmed annual calendar, long-range estimate, or unavailable; estimated states are marked in the popup and tooltip.

## Schedule

Based on the [published DeepSeek API pricing rule](https://api-docs.deepseek.com/quick_start/pricing/#model-details), which may change:

- UTC: Mon–Fri 01:00–04:00 and 06:00–10:00
- Asia/Tehran (UTC+3:30): Mon–Fri 04:30–07:30 and 09:30–13:30
- Saturdays, Sundays and mainland Chinese public holiday periods are off-peak; **weekend make-up workdays remain off-peak**. Billing dates follow Beijing (UTC+8); displayed times follow Tehran regardless of host timezone.

### Calendar coverage

| Dates | Basis | Behavior |
|---|---|---|
| 2026–2027 | State Council annual holiday notices ([2026](https://www.beijing.gov.cn/cs/gncs/zcwj/202603/t20260327_4568275.html), [2027](https://www.forestry.gov.cn/lyj/1/szxx/20261105/695102.html)) | Full published holiday periods, including adjusted rest days |
| 2028–2100 | [Current nationwide holiday law (Order 795)](https://app.www.gov.cn/govdata/gov/202411/12/521605/article.html) + [Hong Kong Observatory calendar conversion tables](https://www.hko.gov.hk/en/gts/time/conversion1_text.htm) | Clearly labeled forecast of statutory festival dates only, not future bridge/rest days or pricing; alerts paused |
| Outside that range | No calendar table | Weekly estimate only, not a confirmed price; alerts paused |

The widget is offline at runtime. It does not fetch prices, query your DeepSeek account, switch models, or execute a remotely downloaded calendar. HKO notes the possibility of one-day uncertainty for some far-future lunar/solar dates. A calendar projection is not a forecast of the provider's future policy. The current published pricing rule is evaluated against the calendar; this is not historical invoicing evidence for earlier dates.

### Keeping the calendar current

1. When a new State Council notice appears, verify its full nationwide holiday ranges against the original notice. Add that year to `OFFICIAL_HOLIDAYS` in `Peak.js` (split any cross-year periods by the actual civil year, updating both entries as needed). Keep the original URL with the data.
2. Do not copy make-up workdays as peak exceptions. DeepSeek's weekend rule is independent of working-day adjustments.
3. Verify the provider's pricing rule again; it is not automatically monitored by the widget.
4. Update the independent test table and run both Node test files. Verify with the Omarchy shell before publishing a new marketplace snapshot.

The bundled festival anchors are generated from HKO's public conversion tables, using the first regular lunar months (not leap repeats). To regenerate a **candidate** table for review, run:

```bash
python3 scripts/generate-forecast.py --start 2028 --end 2100 --output forecast.txt
```

This optional development utility retrieves only HKO text tables and validates each year's date count; no Python or network dependency for normal installation. Review the rows and replace the generated table in `Peak.js` if needed.

Design references: [dsh-deepseek-peak-clock](https://github.com/esketids/dsh-deepseek-peak-clock) (offline clock plus annual updates); [dsh-statusline-plus](https://github.com/overact/dsh-statusline-plus) (explicit uncertainty when a calendar is missing); [holiday-cn](https://github.com/NateScarlet/holiday-cn) and [Fly Island](https://github.com/flyl1u/fly-island/blob/main/docs/holidays.md) (official annual data distinct from lunar date conversion). They are references, not runtime dependencies.

## Install

```bash
omarchy plugin add https://github.com/F1uxionF1uent/omarchy-deepseek-peak.git --enable --before omarchy.weather
```

Or place it manually:

```bash
git clone https://github.com/F1uxionF1uent/omarchy-deepseek-peak.git ~/.config/omarchy/plugins/f1uxionf1uent.deepseek-peak
omarchy plugin enable f1uxionf1uent.deepseek-peak --before omarchy.weather
```

## Usage

- Hover: see status/countdown.
- Left click: open the schedule popup.
- The icon updates on whole-minute boundaries (no per-second polling).

## Dependencies

- Omarchy 4.5 / 4.6+ shell (Quickshell/QML plugin host).
- `omarchy-notification-send` for warning notifications (part of Omarchy).

## Removal

```bash
omarchy plugin remove f1uxionf1uent.deepseek-peak
```

## Development

```bash
node tests/peak.test.cjs
node tests/widget.test.cjs
omarchy plugin validate .
```

## License

MIT
