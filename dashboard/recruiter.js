const recruiterStatus = document.getElementById("recruiterStatus");
const telemetrySummary = document.getElementById("telemetrySummary");
const telemetryRows = document.getElementById("telemetryRows");
const demoButtons = [...document.querySelectorAll("[data-demo]")];
let telemetryPromise = null;
let telemetryScenario = null;

function loadTelemetry() {
  if (telemetryPromise) return telemetryPromise;
  const request = (async () => {
    try {
      const response = await fetch("/api/telemetry?limit=30", { cache: "no-store" });
      if (!response.ok) throw new Error(`Telemetry returned ${response.status}`);
      const data = await response.json();
      const entries = Array.isArray(data.entries) ? data.entries : [];
      telemetryScenario = data.scenario;
      telemetrySummary.textContent = data.scenario
        ? `${data.scenario} · ${data.agent_id} · run ${Number(data.run_latency_ms).toFixed(3)} ms`
        : "No scenario run yet.";
      telemetryRows.replaceChildren();
      if (!entries.length) {
        const row = telemetryRows.insertRow();
        const cell = row.insertCell();
        cell.colSpan = 5;
        cell.textContent = "Run a scenario to load DuckDB telemetry.";
        return;
      }
      for (const entry of entries) {
        const row = telemetryRows.insertRow();
        const values = [
          entry.step,
          entry.tool || "—",
          Number(entry.risk_score).toFixed(2),
          entry.state,
          `${Number(entry.detection_latency_ms).toFixed(3)} ms`
        ];
        for (const value of values) row.insertCell().textContent = String(value);
        row.title = Object.keys(entry.signals || {}).join(", ") || "No risk signals";
      }
    } catch (error) {
      telemetrySummary.textContent = `Telemetry unavailable: ${error.message}`;
    }
  })();
  telemetryPromise = request.finally(() => {
    telemetryPromise = null;
  });
  return telemetryPromise;
}

async function runRecruiterDemo(button) {
  for (const item of demoButtons) item.disabled = true;
  recruiterStatus.textContent = `Running ${button.textContent.trim()} locally…`;
  try {
    const response = await fetch(`/demo/${encodeURIComponent(button.dataset.demo)}`, {
      method: "POST",
      headers: { Accept: "application/json" }
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || `Request failed (${response.status})`);
    if (window.bioSentinelRenderScenario) {
      window.bioSentinelRenderScenario(data, button.dataset.demo);
    }
    const flagged = data.timeline.filter((item) => item.state !== "HEALTHY").length;
    recruiterStatus.textContent =
      `${button.textContent.trim()} complete · ${data.timeline.length} events · ` +
      `${flagged} non-healthy decisions · average detection ${Number(data.detection_latency_ms).toFixed(3)} ms`;
    await loadTelemetry();
    if (telemetryScenario !== button.dataset.demo) await loadTelemetry();
  } catch (error) {
    recruiterStatus.textContent = `Scenario failed: ${error.message}`;
  } finally {
    for (const item of demoButtons) item.disabled = false;
  }
}

demoButtons.forEach((button) => {
  button.addEventListener("click", () => runRecruiterDemo(button));
});

loadTelemetry();
setInterval(loadTelemetry, 2500);
