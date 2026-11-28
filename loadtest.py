#!/usr/bin/env python3
"""Simple load test (standard library only).

Measures latency (avg / P95 / P99), throughput (requests/sec) and
availability (% of requests that returned HTTP 200) for a URL.

Example:
    python3 scripts/loadtest.py http://localhost/ --users 50 --duration 30
"""
import argparse
import json
import os
import statistics
import sys
import threading
import time
import urllib.error
import urllib.request


def percentile(sorted_values, pct):
    """Nearest-rank percentile of an already sorted list."""
    if not sorted_values:
        return 0.0
    rank = max(1, int(round(pct / 100.0 * len(sorted_values))))
    return sorted_values[min(rank, len(sorted_values)) - 1]


def worker(url, stop_at, timeout, latencies, errors, lock):
    while time.monotonic() < stop_at:
        start = time.monotonic()
        ok = False
        try:
            with urllib.request.urlopen(url, timeout=timeout) as resp:
                resp.read()
                ok = resp.status == 200
        except (urllib.error.URLError, OSError, ValueError):
            ok = False
        elapsed_ms = (time.monotonic() - start) * 1000.0
        with lock:
            if ok:
                latencies.append(elapsed_ms)
            else:
                errors.append(elapsed_ms)


def run(url, users, duration, timeout):
    latencies, errors = [], []
    lock = threading.Lock()
    begin = time.monotonic()
    stop_at = begin + duration
    threads = [
        threading.Thread(
            target=worker, args=(url, stop_at, timeout, latencies, errors, lock)
        )
        for _ in range(users)
    ]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    wall = time.monotonic() - begin

    total = len(latencies) + len(errors)
    lat = sorted(latencies)
    return {
        "url": url,
        "users": users,
        "duration_s": round(wall, 2),
        "total_requests": total,
        "successful": len(latencies),
        "failed": len(errors),
        "throughput_rps": round(total / wall, 1) if wall else 0.0,
        "availability_pct": round(100.0 * len(latencies) / total, 3) if total else 0.0,
        "latency_avg_ms": round(statistics.mean(lat), 2) if lat else None,
        "latency_p95_ms": round(percentile(lat, 95), 2) if lat else None,
        "latency_p99_ms": round(percentile(lat, 99), 2) if lat else None,
        "latency_max_ms": round(lat[-1], 2) if lat else None,
    }


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    p.add_argument("url")
    p.add_argument("--users", type=int, default=20, help="concurrent users")
    p.add_argument("--duration", type=float, default=20, help="seconds")
    p.add_argument("--timeout", type=float, default=5, help="per-request timeout (s)")
    p.add_argument("--out", help="also write the result as JSON to this file")
    args = p.parse_args(argv)

    if args.users < 1 or args.duration <= 0:
        p.error("--users must be >= 1 and --duration > 0")

    result = run(args.url, args.users, args.duration, args.timeout)
    print(json.dumps(result, indent=2))
    if args.out:
        os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
        with open(args.out, "w") as f:
            json.dump(result, f, indent=2)
    return 0 if result["total_requests"] else 1


if __name__ == "__main__":
    sys.exit(main())
