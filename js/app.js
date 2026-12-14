import { config } from "./config.js";

const panel = document.querySelector(".status-panel");
const title = document.querySelector("#status-title");
const message = document.querySelector("#status-message");

function setStatus(state, heading, detail) {
  panel.dataset.state = state;
  title.textContent = heading;
  message.textContent = detail;
}

function isConfigured() {
  return Boolean(
    config.supabaseUrl &&
    config.supabaseUrl.startsWith("https://") &&
    config.supabasePublishableKey &&
    !config.supabasePublishableKey.includes("PASTE_")
  );
}

if (isConfigured()) {
  setStatus(
    "ready",
    "Configuration found",
    "The local Supabase settings are present. Connection verification will be completed in the infrastructure setup."
  );
} else {
  setStatus(
    "setup",
    "Setup required",
    "The app shell is running. Add your Supabase publishable key to the ignored js/config.js file to prepare the connection."
  );
}
