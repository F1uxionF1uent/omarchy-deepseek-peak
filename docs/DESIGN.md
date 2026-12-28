# Design notes: a reference clock, not an API controller

## Product decisions grounded in public feedback

| Evidence (public) | What users need | Decision in 1.2 |
|---|---|---|
| [VS Code DeepSeek chat issue #22](https://github.com/Laurent00TT/deepseek-v4-vscode-chat/issues/22) | A visible peak/off-peak hint at a glance, with alerts | Keep a compact bar icon; hover gives countdown; selectable alert directions |
| [OpenCode issue #36827](https://github.com/anomalyco/opencode/issues/36827) | Avoid unexpected charges from long unattended sessions | Alerts and next windows; no automatic cancellation or model switching in a clock widget |
| [Omarchy clock locale issue #8600](https://github.com/omacom/omarchy/issues/8600) | Weekday/AM–PM should respect the displayed language | Use Omarchy's locale, localized digits, complete EN/FA strings |
| [Omarchy midnight DST issue #13599](https://github.com/omacom/omarchy/issues/13599) | Civil-day arithmetic must not repeat or skip dates | Schedule in UTC/Beijing, convert actual instants through system tzdata, render an elapsed 24-hour horizon |
| [Omarchy timezone discussion #20867](https://github.com/omacom/omarchy/discussions/20867) | Use updated timezone data instead of stale offsets | Use installed GNU date / tzdata, not fixed offsets, a bundled old ICU table, or a guessed timezone |

Related product precedents: [Omarchy World Clock](https://github.com/olivoil/omarchy-world-clock) (saved zones and time conversion), [DSH peak clock](https://github.com/esketids/dsh-deepseek-peak-clock) (offline status/countdown), [DSH Statusline Plus](https://github.com/overact/dsh-statusline-plus) (uncertainty for incomplete holiday calendars and local/Beijing timeline), [DeepSeek Peak Hours web clock](https://github.com/DeepSeek-Peak-Hours/DeepSeek-Peak-Hours.github.io) (visual horizon), [DeepSeek tray indicator](https://github.com/RealWof/deepseek-peak-tray-indicator) (notification preferences, clock format), and [Fly Island](https://github.com/flyl1u/fly-island/blob/main/docs/holidays.md) (annual holiday data separate from lunar dates). These are inspiration and feedback, not dependencies or evidence of measured adoption.

## Implementation boundary

- `Peak.js`: pure pricing-window rules, official holiday ranges, calendar forecasts, next events and elapsed timeline. No UI and no I/O.
- `Zone.js`: pure validation, exact zone allowlist parsing from the host's tzdata, epoch input/output for GNU date, alert stage and preference rules.
- `BarWidget.qml`: Omarchy-native view, persisted inline settings, minute timer and bounded local conversion process. The timezone picker does not modify `/etc/localtime`.
- `i18n/`: English and Persian strings, with Omarchy fallback for other languages.
- `tests/`: calendar and boundary cases, real local tzdata and timezone conversion, QML JavaScript functions with mock host.
- `scripts/`: maintainer-only forecast regeneration from HKO.
- `assets/`: generated editorial cover, optimized for README; distinguish from actual UI captures.

## Safety and accuracy

The current state is computed from the actual instant, not the user's chosen clock. A timezone change cannot change price status or the next peak instant. Only recognized timezone IDs from the system tzdata are accepted. No shell interpolation, no remotely loaded JS, no runtime network access. The system timezone option follows /etc/localtime. Unknown zones or malformed conversion results are visible and pause warnings. Forecasts are not official future rates, and unavailable data is explicit.

The two annual official calendar notices and DeepSeek pricing page are cited in README. Keep calendar confidence and billing-policy revision distinct. The displayed price factor 1×/2× is a reference, not a billing calculation.

## Scope kept intentionally small

Automatic work pause, provider switching, wallet balances, token accounting and live rate checks are not included. They need integration with the actual client/provider and authorization beyond a desktop indicator. Don't add them just because a sibling requests them.
