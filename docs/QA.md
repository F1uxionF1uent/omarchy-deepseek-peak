# Verification — 1.2.0 development

The final feature code was checked on Omarchy dev (4d9abe893) on December 28, 2026, in an isolated temporary checkout. No installed widget, bar settings or OpenCode settings were changed.

- `node tests/peak.test.cjs`: 730 officially covered days at both pricing windows, 73 forecast years, long holidays and boundary cases.
- `node tests/zone.test.cjs`: 598 locally installed IANA identifiers; real GNU date with the machine's tzdata (DST gap/fold, quarter-hour and half-hour offsets, local day rollover), rejected malformed and unknown input, timeline checks.
- `node tests/widget.test.cjs`: 16 mocked QML notification/label cases and both locales' keys.
- `omarchy plugin validate .` and `omarchy agent look plugin .`: passed; real 45×43 bar widget captured with no plugin errors.
- A separate temporary Quickshell fixture instantiated the actual widget, disabled alerts, loaded the installed timezone catalog, and confirmed five wall-clock conversions: New York DST gap at 07:00Z (03:00 −04:00), New York fold at 06:30Z (01:30 −05:00), Kathmandu (+05:45), Tehran (+03:30), Lord Howe (+10:30). An invalid traversal-shaped value was rejected instead of reporting a false local time.
- The actual popup was rendered offscreen at a fixed example instant with a mock bar host and a capture-only alias; see the README preview. The mock environment does not implement compositor focus/grab behavior.

Not yet verified: interactive clicking/search and saving settings on the actual running bar, real desktop notification delivery, different Omarchy release versions, or marketplace publication of this development snapshot. No metered DeepSeek charge was measured. The cover artwork is generated; UI screenshots are labeled controlled captures.
