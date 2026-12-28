#!/usr/bin/env python3
"""Regenerate factual calendar anchors only (NOT China's annual holiday schedules).

Source: Hong Kong Observatory's Gregorian-Lunar conversion tables, 1901–2100.
https://www.hko.gov.hk/en/gts/time/conversion1_text.htm
No runtime network access. The script downloads text, never executes it.
"""
import argparse
import calendar
import concurrent.futures
import datetime as dt
import re
from pathlib import Path
from urllib.request import urlopen


def anchors(year: int) -> list[str]:
    url = f"https://www.hko.gov.hk/en/gts/time/calendar/text/files/T{year}e.txt"
    with urlopen(url, timeout=30) as response:
        lines = response.read().decode("utf-8-sig").splitlines()
    dates = {}
    for line in lines:
        match = re.match(r"^(\d{4})/(\d{1,2})/(\d{1,2})\s+(.*)$", line.strip())
        if not match:
            continue
        date = dt.date(*map(int, match.groups()[:3]))
        if date.year != year or date in dates:
            raise ValueError(f"{year}: duplicate or wrong-year date {date}")
        dates[date] = match[4]
    if len(dates) != (366 if calendar.isleap(year) else 365):
        raise ValueError(f"{year}: incomplete date table")
    def first_month(ordinal: str) -> dt.date:
        found = [d for d, s in sorted(dates.items()) if s.startswith(ordinal + " Lunar Month")]
        if not found:
            raise ValueError(f"{year}: no {ordinal} lunar month")
        # HKO English file repeats month name for leap months; regular month is first.
        return found[0]
    spring = first_month("1st")
    dragon = first_month("5th") + dt.timedelta(days=4)
    midautumn = first_month("8th") + dt.timedelta(days=14)
    qingming = [d for d, s in dates.items() if "Bright & Clear" in s]
    if len(qingming) != 1 or not (spring.month in (1, 2) and qingming[0].month == 4 and dragon.month in (5, 6) and midautumn.month in (9, 10)):
        raise ValueError(f"{year}: unexpected festival anchors")
    return [d.isoformat()[5:] for d in (spring, qingming[0], dragon, midautumn)]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--start", type=int, default=2028)
    parser.add_argument("--end", type=int, default=2100)
    parser.add_argument("--output", type=Path, help="Write table to a separate file for review.")
    args = parser.parse_args()
    if not 1901 <= args.start <= args.end <= 2100:
        parser.error("HKO tables cover 1901–2100")
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        rows = list(pool.map(anchors, range(args.start, args.end + 1)))
    output = "\n".join(f'  {year}: ["' + '", "'.join(row) + '"],' for year, row in zip(range(args.start, args.end + 1), rows)) + "\n"
    if args.output:
        args.output.write_text(output, encoding="utf-8")
    else:
        print(output, end="")
