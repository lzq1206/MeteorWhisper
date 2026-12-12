#!/usr/bin/env python3
"""
MeteorWhisper — Japanese RMOB Real-Time Meteor Radar Fetcher
Fetches hourly VHF forward-scatter radio meteor echo counts from active Japanese
RMOB stations and writes a compact same-origin JSON file: data/japan_radar_live.json.
Zero third-party dependencies (Python 3 stdlib only).
"""
import datetime as dt
import json
import math
import re
import statistics
import urllib.request
from pathlib import Path

STATIONS = [
    ("Sugimoto", "Tokyo (53.372 MHz)"),
    ("Kano_1", "Japan Kano-1"),
    ("Kano_2", "Japan Kano-2"),
    ("Kano_3", "Japan Kano-3"),
    ("Kano_4", "Japan Kano-4"),
]

BASE_URL = "https://www.rmob.org/livedata/live_datas/{prefix}_{mm}{yyyy}rmob.TXT"
OUT_PATH = Path(__file__).resolve().parent.parent / "data" / "japan_radar_live.json"


def fetch_text(url: str, timeout: int = 20) -> str | None:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "MeteorWhisper-RMOB-Sync/1.0 (+https://github.com/lzq1206)"},
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            if resp.status != 200:
                return None
            return resp.read().decode("latin-1", errors="ignore")
    except OSError as error:
        print(f"::warning::RMOB {url}: {error}")
        return None


def parse_rmob_txt(text: str, year: int, month: int) -> dict[int, float]:
    """Return mapping of UTC hour-center epoch ms -> hourly echo count."""
    out: dict[int, float] = {}
    for raw in text.splitlines():
        line = raw.strip()
        if not re.match(r"^\d{1,2}\s*\|", line):
            continue
        parts = [p.strip() for p in line.split("|")]
        try:
            day = int(parts[0])
        except ValueError:
            continue
        if not (1 <= day <= 31):
            continue
        for h in range(24):
            if h + 1 >= len(parts):
                break
            token = parts[h + 1]
            if not token or "?" in token:
                continue
            try:
                val = float(token)
            except ValueError:
                continue
            if not math.isfinite(val) or val < 0:
                continue
            try:
                ts = dt.datetime(year, month, day, h, 30, tzinfo=dt.timezone.utc)
            except ValueError:
                continue
            out[int(ts.timestamp() * 1000)] = val
    return out


def main() -> None:
    now = dt.datetime.now(dt.timezone.utc)
    months = [(now.year, now.month)]
    # Also fetch previous month if within first 8 days so cross-month peaks stay continuous
    if now.day <= 8:
        prev = (now.replace(day=1) - dt.timedelta(days=1))
        months.insert(0, (prev.year, prev.month))

    per_hour: dict[int, list[float]] = {}
    active_stations: list[str] = []

    for prefix, label in STATIONS:
        station_found = False
        for y, m in months:
            url = BASE_URL.format(prefix=prefix, mm=f"{m:02d}", yyyy=y)
            txt = fetch_text(url)
            if not txt:
                continue
            parsed = parse_rmob_txt(txt, y, m)
            if parsed:
                station_found = True
                for utc_ms, val in parsed.items():
                    per_hour.setdefault(utc_ms, []).append(val)
        if station_found:
            active_stations.append(label)

    # Keep rolling last 21 days to keep JSON compact (<30 KB)
    cutoff_ms = int((now - dt.timedelta(days=21)).timestamp() * 1000)
    hours_sorted = sorted(k for k in per_hour.keys() if k >= cutoff_ms)
    medians = [statistics.median(per_hour[k]) for k in hours_sorted]
    if not medians:
        raise RuntimeError("No recent RMOB data. Keeping the previous snapshot.")
    if OUT_PATH.exists():
        previous = json.loads(OUT_PATH.read_text(encoding="utf-8")).get("hourly", [])
        if previous and hours_sorted[-1] < previous[-1]["utc_ms"]:
            raise RuntimeError("RMOB returned older data. Keeping the previous snapshot.")
    latest = dt.datetime.fromtimestamp(hours_sorted[-1] / 1000, dt.timezone.utc)
    print(f"::notice::Latest RMOB hour (UTC midpoint): {latest}, {len(active_stations)} stations")
    sorted_meds = sorted(medians)
    sporadic_base = sorted_meds[int(len(sorted_meds) * 0.25)]

    hourly_rows = []
    for k in hours_sorted:
        vals = per_hour[k]
        med = round(statistics.median(vals), 1)
        zhrr = round(max(0.0, med - sporadic_base * 0.85) * 1.45, 1)
        hourly_rows.append({
            "utc_ms": k,
            "echoes": med,
            "zhrr": zhrr,
            "n": len(vals),
        })

    payload = {
        "source": "RMOB Japan VHF Radio Meteor Stations",
        "updated_utc": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "stations": active_stations,
        "sporadic_baseline": round(sporadic_base, 1),
        "hourly": hourly_rows,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Synced {len(hourly_rows)} hourly bins from {len(active_stations)} Japanese RMOB stations.")


if __name__ == "__main__":
    main()
