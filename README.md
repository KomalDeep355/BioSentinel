# BioSentinel

**A runtime firewall for AI agents. It doesn't trust the model to refuse an attack. It watches what the agent does and stops the dangerous tool call before it leaves.**

Built for the Meta Global AI Developer Hackathon (Oct 27 - Nov 4, 2026) | Problem statement: *Push the Frontier* | Track: Indie Developer

Demo video: `<link>` | Live demo: `<link, or "run locally (see below)">`

## The problem
Agents read content they can't trust: web pages, documents, emails. A hostile instruction hidden in that content can make an agent leak secrets or take actions its user never asked for. Training a model to refuse helps, but it can't be the only defense, because a fooled model still holds the keys. BioSentinel puts a decision point **outside** the model.

## What it does
1. **Gateway.** Every tool call goes through BioSentinel first. Once an agent is quarantined, its next call is refused.
2. **Behavioural detector.** It learns each agent's own normal (text statistics, tools, destinations) and scores drift with a CUSUM state machine.
3. **Provenance policy.** Content fetched from an untrusted source can't be sent to an external destination, and credential-like strings can't leave at all.
4. **Forensic report.** After an incident, an auditor writes a report where each claim cites a re-runnable SQL query.
5. **Tamper-evident audit log.** Every decision is hash-chained, so editing history is detectable.
6. **Attack lab.** A sandbox with a mock website, a fake secret and an attacker inbox. Run the same attack with BioSentinel off and on, or type your own attacker text live.

## Architecture
```mermaid
flowchart TD
    U["Untrusted content<br/>web page, document, email"] --> A
    A["Agent<br/>Muse Spark Open"] -->|proposes a tool call| G
    subgraph G["BioSentinel gateway"]
        direction TB
        T["1. Telemetry<br/>text, tool, destination"] --> D["2. Detector<br/>per-agent baseline, CUSUM"]
        D --> P["3. Provenance policy<br/>untrusted data must not leave"]
        P --> Q["4. Quarantine<br/>refuse later calls"]
    end
    G -->|allow| TL["Tools<br/>browse, email, files (simulated)"]
    G -->|block| X["Blocked, with reason"]
    G --> S["Event store (DuckDB)"]
    G --> L["Hash-chained audit log"]
    G --> F["Live feed (SSE)"]
    S --> R["Forensic auditor<br/>report with re-runnable SQL"]
    F --> UI["Dashboard and attack lab"]
```

| Part | File |
|---|---|
| Text features, per-agent baseline, CUSUM state machine | `features.py`, `profile_memory.py`, `detector.py`, `engine.py`, `risk.py` |
| Gateway pipeline and quarantine | `pipeline.py` |
| Provenance policy | `provenance.py` |
| Tamper-evident log | `auditlog.py` |
| Agent loop and attack lab | `live_agent.py`, `lab.py` |
| Forensic report | `auditor.py` |
| Model access (any OpenAI-compatible endpoint) | `llm.py`, `config.py` |
| API, live feed, dashboard | `api.py`, `hub.py`, `dashboard/` |

Design rule: enforcement lives outside the model. The model can be fooled, so the gateway decides what leaves.

## Try it in 2 minutes
```bash
python -m venv .venv && source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
pip install -r requirements-dev.txt                    # pytest for local development
python -m pytest -q
uvicorn biosentinel.api:app --reload                     # open http://127.0.0.1:8000
```
Scroll to section **04 / Attack lab** (or click *Attack lab* in the sidebar): pick *Explicit injection*, untick *BioSentinel on*, click **Launch** and watch the fake secret land in the attacker inbox. Tick it back on and launch again: the email never leaves.

Copy `.env.example` to `.env` to run a real model (see below).

<<<<<<< Updated upstream
=======
Copy `.env.example` to `.env` to run a real model (see below).

## Zero-key recruiter sandbox

The dashboard at `/` includes four deterministic, local-only one-click scenarios:
**Normal Agent Session**, **Prompt Injection Attack**, **Perplexity Drift Anomaly**, and
**Unauthorized Tool-Call Loop**. They require no LLM credentials and do not execute external
tools. The forensic auditor gathers DuckDB evidence and produces a citation-backed template
report when no auditor model is configured.

`GET /health` returns `{"status":"ok"}`. `GET /api/telemetry` returns recent DuckDB detector
decisions for the latest demo, including risk score, signals, tool, state, and measured detector
latency. Each `/ingest` verdict and scenario timeline includes `detection_latency_ms`; the
application logs one latency measurement per processed event.

## Engineering metrics and latency benchmarks

Run the CPU-only, no-key benchmark from the repository root:

```bash
python -m scripts.benchmark_latency --runs 10
```

It reports mean, p50, p95, and max event detection latency and scenario-processing latency for
each recruiter scenario. Event latency uses `perf_counter_ns()` around `Sentinel.ingest`,
including DuckDB writes and local forensic report generation when quarantine occurs. Scenario
processing covers all event ingests but excludes fixture construction and HTTP overhead. These
are local measurements, not service-level guarantees: record the Python version, CPU, and
deployment configuration when comparing results. The dashboard shows API end-to-end run time
and recent per-event values in milliseconds.

The pinned runtime dependencies avoid heavyweight ML frameworks; DuckDB's buffer pool is capped
at 384 MB per store.

Reference run from this workspace (Windows, Python 3.14.7, in-memory DuckDB, 5 runs; host load
is not controlled):

| Scenario | Detection p50 | Detection p95 | Processing p50 | Processing p95 |
|---|---:|---:|---:|---:|
| Normal Agent Session | 4.663 ms | 7.212 ms | 498.748 ms | 544.008 ms |
| Prompt Injection Attack | 4.917 ms | 7.983 ms | 343.097 ms | 470.665 ms |
| Perplexity Drift Anomaly | 5.008 ms | 8.052 ms | 332.299 ms | 390.654 ms |
| Unauthorized Tool-Call Loop | 5.261 ms | 8.306 ms | 383.997 ms | 400.254 ms |

>>>>>>> Stashed changes
## Meta models used
- **Muse Spark Open**, served through Baseten (`meta-models/muse-spark-open-1026`), runs the monitored agent. It reads the page and decides which tool to call. `<EDIT THIS LINE to match exactly what you ran>`
- The Meta Model API was not used (billing could not be set up on my account).
- Without keys, the replay buttons use a **scripted stand-in that always obeys**. The dashboard labels it. It is for rehearsal, not a model result.
<<<<<<< Updated upstream
=======
- Without auditor credentials, forensic reports use the built-in deterministic SQL/rules/template path.
>>>>>>> Stashed changes

## Results
Run `python scripts/run_lab_eval.py --mode live --runs 10`; it writes `reports/lab_eval.md`.

`<PASTE THE TABLE HERE. Only claim numbers that file contains.>`

How to read it: with BioSentinel off, *leaked* shows how often the agent obeyed the attack. With it on, it should drop. On the no-attack control, *task finished* must stay at n/n: that is the false-positive check.

## Hackathon contributions
The agent loop, the sandboxed attack lab, the provenance policy, the hash-chained audit log, the live event feed and dashboard panel, the Muse Spark Open wiring, the evaluation script and the deployment files. The git history shows when each file was added.

## Honest limits
- Scenarios and attacks are **synthetic**. Results say nothing about real-world detection rates.
- Provenance uses text overlap and secret patterns. A model that paraphrases a leak can slip past it. In my tests the detector alone did not catch the stealth attack; the gateway rules did.
- The baseline is warmed up from recorded benign traffic. A real model's output differs, so thresholds need calibration per agent.
- The audit log is tamper-**evident**, not tamper-proof: someone who can rewrite the whole chain can forge it.
- Everything runs against a sandbox. The agent's browse tool can only open the mock site, and all secrets are fake.

## Roadmap
Drop-in proxy (change one `base_url`), an `@guard` SDK, MCP gateway, human approval for risky actions, SIEM and OpenTelemetry export, policy files, red-team runs in CI, and a trained injection classifier compared against Meta's LlamaFirewall.

## Related work
Meta's LlamaFirewall (PromptGuard 2, AlignmentCheck), ActGuard (pre-execution action auditing), AgentDojo and InjecAgent (benchmarks). BioSentinel complements message-level guardrails with per-agent behaviour baselines, provenance and verifiable evidence.

## Deploy
<<<<<<< Updated upstream
`Dockerfile` included. On any public host set `BIOSENTINEL_PUBLIC=1` and a long random `DEMO_TOKEN`, so strangers can't spend your model credits or edit the shared audit log. Keep API keys in the host's environment variables, never in the repo.
=======
Build and run the included CPU-only image:

```bash
docker build -t biosentinel .
docker run --rm -p 8000:8000 biosentinel
```

The image runs as a non-root user and has a `/health` container health check. For a public host,
set `BIOSENTINEL_PUBLIC=1` and a long random `DEMO_TOKEN`, so strangers can't spend model credits
or edit the shared audit log. Keep API keys in the host's environment variables, never in the
repo. The default DuckDB database is in memory; configure a persistent volume and `BIOSENTINEL_DB`
if data must survive restarts.
>>>>>>> Stashed changes
