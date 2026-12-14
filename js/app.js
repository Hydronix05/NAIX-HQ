const panel = document.querySelector(".status-panel");
const title = document.querySelector("#status-title");
const message = document.querySelector("#status-message");

function setStatus(state, heading, detail) {
  panel.dataset.state = state;
  title.textContent = heading;
  message.textContent = detail;
}

function isConfigured(config) {
  return Boolean(
    config?.supabaseUrl &&
    config.supabaseUrl.startsWith("https://") &&
    config.supabasePublishableKey &&
    !config.supabasePublishableKey.includes("PASTE_")
  );
}

// Use the private local config when present; otherwise use the safe template
// so a fresh clone still starts without a missing-module error.
let config;
let usingExampleConfig = false;
try {
  ({ config } = await import("./config.js"));
} catch {
  ({ config } = await import("./config.example.js"));
  usingExampleConfig = true;
}

if (isConfigured(config) && !usingExampleConfig) {
  setStatus(
    "ready",
    "Configuration found",
    "Local Supabase settings are present. Connection verification is still pending."
  );
} else {
  setStatus(
    "setup",
    "Setup required",
    "The app shell is running. Copy config.example.js to config.js and add your Supabase publishable key."
  );
}
