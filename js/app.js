import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const panel = document.querySelector(".status-panel");
const title = document.querySelector("#status-title");
const message = document.querySelector("#status-message");
const authView = document.querySelector("#auth-view");
const workspaceView = document.querySelector("#workspace-view");
const authForm = document.querySelector("#auth-form");
const authSubmit = document.querySelector("#auth-submit");
const authModeButton = document.querySelector("#auth-mode-toggle");
const authName = document.querySelector("#display-name");
const authEmail = document.querySelector("#auth-email");
const authPassword = document.querySelector("#auth-password");
const authFeedback = document.querySelector("#auth-feedback");
const memberName = document.querySelector("#member-name");
const memberRole = document.querySelector("#member-role");
const memberStatus = document.querySelector("#member-status");
const signOutButton = document.querySelector("#sign-out");
const authHeading = document.querySelector("#auth-heading");
const authDescription = document.querySelector("#auth-description");
const authNameField = document.querySelector("#auth-name-field");
const authModeLabel = document.querySelector("#auth-mode-label");

let supabase;
let isSignUp = false;
let busy = false;

function setStatus(state, heading, detail) {
  panel.dataset.state = state;
  title.textContent = heading;
  message.textContent = detail;
}

function setFeedback(text, kind = "info") {
  authFeedback.textContent = text;
  authFeedback.dataset.kind = kind;
  authFeedback.hidden = !text;
}

function setBusy(value) {
  busy = value;
  authSubmit.disabled = value;
  authSubmit.textContent = value ? "Please wait…" : (isSignUp ? "Create account" : "Sign in");
  authModeButton.disabled = value;
}

function showAuth() {
  authView.hidden = false;
  workspaceView.hidden = true;
}

function showWorkspace() {
  authView.hidden = true;
  workspaceView.hidden = false;
}

function updateAuthMode() {
  authHeading.textContent = isSignUp ? "Join NAIX HQ" : "Welcome back.";
  authDescription.textContent = isSignUp
    ? "Create your account. HQ access will be reviewed by an administrator."
    : "Sign in to your NAIX Studio workspace.";
  authNameField.hidden = !isSignUp;
  authName.required = isSignUp;
  authSubmit.textContent = isSignUp ? "Create account" : "Sign in";
  authModeLabel.textContent = isSignUp ? "Already registered?" : "New to NAIX HQ?";
  authModeButton.textContent = isSignUp ? "Sign in" : "Create an account";
}

async function loadMember(user) {
  const [{ data: profile, error: profileError }, { data: membership, error: membershipError }] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
    supabase.from("hq_memberships").select("role,status").eq("user_id", user.id).maybeSingle()
  ]);

  if (profileError || membershipError) {
    showAuth();
    setStatus("error", "Could not load your membership", "Please refresh and try again. If this continues, ask an HQ administrator to check your account.");
    setFeedback(profileError?.message || membershipError?.message || "Membership lookup failed.", "error");
    return;
  }

  if (!membership) {
    showAuth();
    setStatus("pending", "Membership setup is incomplete", "Your account exists, but no HQ membership record was found. Contact the HQ owner.");
    return;
  }

  memberName.textContent = (profile?.display_name && profile.display_name !== "New member")
    ? profile.display_name
    : (user.user_metadata?.display_name || user.email?.split("@")[0] || "NAIX member");
  memberRole.textContent = membership.role;
  memberStatus.textContent = membership.status;

  if (membership.status !== "active") {
    showWorkspace();
    document.querySelector("#workspace-heading").textContent = "Access pending";
    document.querySelector("#workspace-message").textContent =
      membership.status === "suspended"
        ? "Your HQ access is currently suspended. Contact the HQ owner if you believe this is a mistake."
        : "Your account has been created successfully. An HQ administrator must approve your membership before you can access workspace features.";
    setStatus("pending", "Account verified", membership.status === "suspended" ? "Your HQ membership is suspended." : "Your membership is awaiting approval.");
    return;
  }

  document.querySelector("#workspace-heading").textContent = "You're in.";
  document.querySelector("#workspace-message").textContent = "Your NAIX HQ account is active. The workspace modules will arrive in upcoming phases.";
  setStatus("ready", "Membership active", "Your account is authenticated and your HQ access is active.");
  showWorkspace();
}

authModeButton.addEventListener("click", () => {
  if (busy) return;
  isSignUp = !isSignUp;
  setFeedback("");
  updateAuthMode();
});

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy || !supabase) return;
  setBusy(true);
  setFeedback("");

  try {
    if (isSignUp) {
      const displayName = authName.value.trim();
      const { data, error } = await supabase.auth.signUp({
        email: authEmail.value.trim(),
        password: authPassword.value,
        options: { data: { display_name: displayName } }
      });
      if (error) throw error;

      if (data.session) {
        await loadMember(data.user);
      } else {
        setFeedback("Account created. Check your email for the confirmation link, then return here to sign in.", "success");
        isSignUp = false;
        updateAuthMode();
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: authEmail.value.trim(),
        password: authPassword.value
      });
      if (error) throw error;
      await loadMember(data.user);
    }
  } catch (error) {
    setFeedback(error.message || "Something went wrong. Please try again.", "error");
  } finally {
    setBusy(false);
  }
});

signOutButton.addEventListener("click", async () => {
  signOutButton.disabled = true;
  const { error } = await supabase.auth.signOut();
  signOutButton.disabled = false;
  if (error) {
    setFeedback(error.message, "error");
    return;
  }
  showAuth();
  authForm.reset();
  setFeedback("You have been signed out.", "success");
  setStatus("setup", "Signed out", "Sign in to continue to NAIX HQ.");
});

async function start() {
  try {
    const { config } = await import("./config.js");
    if (!config?.supabaseUrl || !config?.supabasePublishableKey) {
      throw new Error("Supabase configuration is missing.");
    }

    supabase = createClient(config.supabaseUrl, config.supabasePublishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });

    setStatus("ready", "Connected to NAIX HQ", "Checking your account…");
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;

    if (session?.user) {
      await loadMember(session.user);
    } else {
      showAuth();
      setStatus("setup", "Sign in required", "Your workspace is ready for authentication.");
    }

    supabase.auth.onAuthStateChange((event, sessionState) => {
      if (event === "SIGNED_OUT") {
        showAuth();
        setStatus("setup", "Signed out", "Sign in to continue to NAIX HQ.");
      } else if (event === "SIGNED_IN" && sessionState?.user) {
        queueMicrotask(() => loadMember(sessionState.user));
      }
    });
  } catch (error) {
    setStatus("error", "Setup could not finish", error.message || "Check your connection and refresh.");
    showAuth();
    setFeedback("NAIX HQ could not connect to Supabase. Please try again later.", "error");
  }
}

updateAuthMode();
start();
