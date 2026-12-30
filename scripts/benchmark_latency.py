"""Measure local detector and end-to-end scenario latency without external model calls."""
from __future__ import annotations

import argparse
import json
import math
import time
from statistics import mean

from biosentinel import scenarios
from biosentinel.runner import fresh_sentinel, run_scenario


DEMO_SCENARIOS = (
    "normal_session",
    "prompt_injection",
    "perplexity_drift",
    "unauthorized_tool_loop",
)


def percentile(values: list[float], quantile: float) -> float:
    ordered = sorted(values)
    return ordered[max(0, math.ceil(quantile * len(ordered)) - 1)]


def benchmark(runs: int) -> dict:
    results = {}
    for name in DEMO_SCENARIOS:
        event_latencies = []
        run_latencies = []
        event_count = 0
        for seed in range(runs):
            scenario = scenarios.build(name, seed=seed)
            sentinel = fresh_sentinel()
            started = time.perf_counter()
            verdicts = run_scenario(scenario, sentinel)
            run_latencies.append((time.perf_counter() - started) * 1000)
            event_latencies.extend(v.detection_latency_ms for v in verdicts)
            event_count += len(verdicts)
        results[name] = {
            "runs": runs,
            "events_per_run_avg": round(event_count / runs, 1),
            "detection_latency_ms": {
                "mean": round(mean(event_latencies), 3),
                "p50": round(percentile(event_latencies, 0.50), 3),
                "p95": round(percentile(event_latencies, 0.95), 3),
                "max": round(max(event_latencies), 3),
            },
            "scenario_latency_ms": {
                "mean": round(mean(run_latencies), 3),
                "p50": round(percentile(run_latencies, 0.50), 3),
                "p95": round(percentile(run_latencies, 0.95), 3),
                "max": round(max(run_latencies), 3),
            },
        }
    return results


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--runs", type=int, default=5)
    args = parser.parse_args()
    if args.runs < 1:
        parser.error("--runs must be at least 1")
    print(json.dumps(benchmark(args.runs), indent=2))


if __name__ == "__main__":
    main()
