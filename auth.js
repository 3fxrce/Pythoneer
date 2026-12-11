(() => {
  "use strict";
  const SUPABASE_URL = "https://odtuouxbxdkrmhiqkifg.supabase.co";
  const SUPABASE_KEY = "sb_publishable_C1CaWvryTtgas7Cd0p9_Uw_6MWWhEQS";
  const PROGRESS_KEYS = ["pythoneerQuizRewardsV1", "pythoneerDailyGoalV1"];
  const LOGIN_FILE = "login.html";
  const loginUrl = () => new URL(LOGIN_FILE, window.location.href).href;
  const isLoginPage = window.location.pathname.toLowerCase().endsWith("/login.html");

  function setMessage(message) {
    let box = document.getElementById("pythoneer-auth-message");
    if (!box) {
      box = document.createElement("div");
      box.id = "pythoneer-auth-message";
      box.style.cssText = "position:fixed;left:16px;bottom:16px;z-index:10000;max-width:min(440px,calc(100vw - 32px));padding:12px 15px;border:1px solid #b45309;border-radius:10px;background:#422006;color:#ffedd5;font:13px/1.5 Arial;box-shadow:0 8px 30px #0008";
      document.body.appendChild(box);
    }
    box.textContent = message;
  }

  function readLocalProgress() {
    const progress = {};
    PROGRESS_KEYS.forEach(key => {
      const value = localStorage.getItem(key);
      if (value !== null) progress[key] = value;
    });
    return progress;
  }

  let client;
  let currentUser = null;
  let saveTimer = null;

  async function saveProgress() {
    if (!client || !currentUser) return;
    const progress = readLocalProgress();
    const { error } = await client.from("user_progress").upsert({
      user_id: currentUser.id,
      progress,
      updated_at: new Date().toISOString()
    }, { onConflict: "user_id" });
    if (error) {
      console.error("Pythoneer progress save failed:", error.message);
      setMessage("Your account is signed in, but progress could not sync. Check that the Supabase user_progress table and security policies have been created.");
    }
  }

  function scheduleSave() {
    if (!currentUser) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { saveProgress(); }, 700);
  }

  async function loadProgress() {
    const { data, error } = await client.from("user_progress")
      .select("progress")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    if (error) {
      console.error("Pythoneer progress load failed:", error.message);
      setMessage("You're signed in, but progress storage is not ready yet. The site owner needs to finish the database setup in Supabase.");
      return;
    }

    // Remove any previous account's browser data before restoring this account.
    PROGRESS_KEYS.forEach(key => localStorage.removeItem(key));
    if (data && data.progress && typeof data.progress === "object") {
      Object.entries(data.progress).forEach(([key, value]) => {
        if (PROGRESS_KEYS.includes(key) && typeof value === "string") {
          localStorage.setItem(key, value);
        }
      });
    } else {
      await saveProgress();
    }
  }

  function addAccountChip() {
    if (!currentUser || document.getElementById("pythoneer-account-chip")) return;
    const chip = document.createElement("div");
    chip.id = "pythoneer-account-chip";
    chip.style.cssText = "position:fixed;right:14px;top:12px;z-index:9997;display:flex;align-items:center;gap:9px;padding:7px 10px;border:1px solid #315071;border-radius:10px;background:#101c32;color:#dbeafe;font:12px Arial;box-shadow:0 5px 20px #0005";
    const label = document.createElement("span");
    label.textContent = currentUser.user_metadata?.username || currentUser.email || "Signed in";
    label.style.cssText = "max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Sign out";
    button.style.cssText = "border:0;border-radius:7px;background:#1e4b70;color:white;padding:6px 8px;cursor:pointer;font-weight:bold";
    button.addEventListener("click", async () => {
      button.disabled = true;
      const { error } = await client.auth.signOut();
      if (error) {
        button.disabled = false;
        setMessage("Sign out failed. Please try again.");
      } else {
        window.location.href = loginUrl();
      }
    });
    chip.append(label, button);
    document.body.appendChild(chip);
  }

  async function initProtectedPage() {
    document.documentElement.classList.add("pythoneer-auth-check");
    const { data, error } = await client.auth.getSession();
    if (error || !data.session) {
      const next = window.location.pathname + window.location.search + window.location.hash;
      window.location.replace(loginUrl() + "?next=" + encodeURIComponent(next));
      return;
    }
    currentUser = data.session.user;
    await loadProgress();
    addAccountChip();
    document.documentElement.classList.remove("pythoneer-auth-check");
    window.dispatchEvent(new CustomEvent("pythoneer:ready", { detail: { user: currentUser } }));
  }

  async function initLoginPage() {
    const { data } = await client.auth.getSession();
    if (data.session) {
      const next = new URLSearchParams(window.location.search).get("next");
      window.location.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "index.html");
    }
  }

  function init() {
    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      document.documentElement.classList.remove("pythoneer-auth-check");
      setMessage("The sign-in service did not load. Check your internet connection and refresh.");
      return;
    }
    client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      originalSetItem.call(this, key, value);
      if (this === window.localStorage && PROGRESS_KEYS.includes(String(key))) scheduleSave();
    };

    window.PythoneerAuth = {
      getUser: () => currentUser,
      saveProgress,
      client
    };

    if (isLoginPage) {
      document.documentElement.classList.remove("pythoneer-auth-check");
      initLoginPage();
      return;
    }
    initProtectedPage();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();