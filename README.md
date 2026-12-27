# DeepSeek Peak Hours (Omarchy plugin)

An Omarchy shell bar widget that shows a DeepSeek whale icon: **filled** during DeepSeek peak hours and **outlined** when off-peak. It warns 10 and 5 minutes before peak starts and before peak ends.

![Preview](preview.png)

## What it shows

- **Off-peak:** outlined DeepSeek whale.
- **Peak hours:** filled DeepSeek whale.
- **Tooltip:** current state and countdown (time left in peak, or time until next peak).
- **Popup (left click):** Tehran/UTC schedule and the next transition.
- **Notifications:** 10 and 5 minutes before entering peak, and 10 and 5 minutes before leaving peak.

## Schedule

Matches DeepSeek official peak windows:

- UTC: Mon–Fri 01:00–04:00 and 06:00–10:00
- Asia/Tehran (UTC+3:30): Mon–Fri 04:30–07:30 and 09:30–13:30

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
omarchy plugin validate .
```

## License

MIT
