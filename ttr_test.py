#!/usr/bin/env python3
"""Failure-injection test that measures TTR (Time to Recovery).

TTR = Detection time + Diagnosis time + Recovery time + Verification time

Steps:
  1. Confirm the service is healthy.
  2. Run --fail-cmd (e.g. `docker kill golden-coast`)  -> t_fail
  3. Poll the health URL until it fails                -> t_detect
  4. Run --diag-cmd (optional, e.g. `docker ps -a`)     -> diagnosis time
  5. Run --recover-cmd (optional). If omitted we simply wait for
     auto-recovery (Docker restart policy / replaced instance).
     Poll until health is OK again                      -> t_up
  6. Verify: fetch the home page --verify-count times and check it
     returns 200 and contains --verify-text            -> verification time

Example (Docker restart policy does the recovery):
    python3 scripts/ttr_test.py http://localhost \
        --fail-cmd "docker kill golden-coast" \
        --diag-cmd "docker ps -a"
"""
import argparse
import json
import os
import shlex
import subprocess
import sys
import time
import urllib.error
import urllib.request


def fetch(url, timeout=2):
    """Return (status, body) or (None, '') on any connection problem."""
    try:
        with urllib.request.urlopen(url, timeout=timeout) as resp:
            return resp.status, resp.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, ""
    except (urllib.error.URLError, OSError, ValueError):
        return None, ""


def healthy(url):
    status, _ = fetch(url)
    return status == 200


def run_cmd(cmd):
    return subprocess.run(
        shlex.split(cmd), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True
    )


def wait_for(predicate, timeout, interval):
    """Poll predicate until True; return time it became True, or None."""
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if predicate():
            return time.monotonic()
        time.sleep(interval)
    return None


def run(args):
    health_url = args.base_url.rstrip("/") + args.health_path
    home_url = args.base_url.rstrip("/") + "/"

    if not healthy(health_url):
        return {"error": "service is not healthy before the test", "ok": False}

    # 2. inject failure
    t_fail = time.monotonic()
    fail = run_cmd(args.fail_cmd)
    if fail.returncode != 0:
        return {"error": "fail-cmd failed: " + fail.stdout.strip(), "ok": False}

    # 3. detection
    t_detect = wait_for(lambda: not healthy(health_url), args.timeout, args.interval)
    if t_detect is None:
        return {"error": "failure was never detected (service stayed healthy)", "ok": False}
    detection = t_detect - t_fail

    # 4. diagnosis
    t0 = time.monotonic()
    diag_output = ""
    if args.diag_cmd:
        diag_output = run_cmd(args.diag_cmd).stdout.strip()
    diagnosis = time.monotonic() - t0

    # 5. recovery
    t0 = time.monotonic()
    if args.recover_cmd:
        rec = run_cmd(args.recover_cmd)
        if rec.returncode != 0:
            return {"error": "recover-cmd failed: " + rec.stdout.strip(), "ok": False}
    t_up = wait_for(lambda: healthy(health_url), args.timeout, args.interval)
    if t_up is None:
        return {"error": "service did not recover within timeout", "ok": False}
    recovery = t_up - t0

    # 6. verification
    t0 = time.monotonic()
    verified = True
    for _ in range(args.verify_count):
        status, body = fetch(home_url)
        if status != 200 or args.verify_text not in body:
            verified = False
            break
        time.sleep(0.2)
    verification = time.monotonic() - t0

    ttr = detection + diagnosis + recovery + verification
    return {
        "ok": verified,
        "detection_s": round(detection, 2),
        "diagnosis_s": round(diagnosis, 2),
        "recovery_s": round(recovery, 2),
        "verification_s": round(verification, 2),
        "ttr_s": round(ttr, 2),
        "ttr_minutes": round(ttr / 60.0, 3),
        "target_ttr_s": args.target_ttr,
        "ttr_target_met": ttr <= args.target_ttr,
        "diagnosis_output": diag_output,
    }


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    p.add_argument("base_url", help="e.g. http://localhost or http://<ec2-ip>")
    p.add_argument("--health-path", default="/health")
    p.add_argument("--fail-cmd", required=True)
    p.add_argument("--diag-cmd", default="")
    p.add_argument("--recover-cmd", default="")
    p.add_argument("--verify-text", default="Golden Coast")
    p.add_argument("--verify-count", type=int, default=3)
    p.add_argument("--interval", type=float, default=0.25, help="poll interval (s)")
    p.add_argument("--timeout", type=float, default=120, help="max wait per phase (s)")
    p.add_argument("--target-ttr", type=float, default=60, help="TTR target in seconds")
    p.add_argument("--out", help="write JSON result to this file")
    args = p.parse_args(argv)

    result = run(args)
    print(json.dumps(result, indent=2))
    if args.out:
        os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
        with open(args.out, "w") as f:
            json.dump(result, f, indent=2)
    return 0 if result.get("ok") else 1


if __name__ == "__main__":
    sys.exit(main())
