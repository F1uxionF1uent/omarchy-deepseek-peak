# Contributing

Report a reproducible issue with Omarchy version, exact timezone ID, date/UTC instant, expected status and actual label. Avoid sharing credentials or API usage logs.

When changing schedule, provide a primary source and a boundary case. When changing timezone conversion, keep the underlying Beijing/UTC rule fixed, and verify both a DST transition and a fractional offset using real tzdata. Run all three Node tests, then validate and preview on Omarchy. Include actual screenshots for UI changes; distinguish render checks from mocked logic tests.

For a new Chinese holiday year, update the verified annual ranges and corresponding tests using the official notice, not a forecast. Read [design notes](docs/DESIGN.md) before expanding scope.

The runtime must remain offline, dependency-light, and free of automatic account or provider changes.
