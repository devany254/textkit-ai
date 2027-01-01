// app.js — UI state, history, interaction handlers (separated from API)
(function () {
  const apiKeyEl = document.getElementById("apiKey");
  const rememberKeyEl = document.getElementById("rememberKey");
  const forgetKeyBtn = document.getElementById("forgetKeyBtn");
  const inputTextEl = document.getElementById("inputText");
  const actionEl = document.getElementById("action");
  const toneEl = document.getElementById("tone");
  const toneFieldEl = document.getElementById("toneField");
  const customInstructionEl = document.getElementById("customInstruction");
  const outputEl = document.getElementById("output");
  const runBtn = document.getElementById("runBtn");
  const cancelBtn = document.getElementById("cancelBtn");
  const copyBtn = document.getElementById("copyBtn");
  const clearInputBtn = document.getElementById("clearInputBtn");
  const clearOutputBtn = document.getElementById("clearOutputBtn");
  const statusBox = document.getElementById("statusBox");
  const inputStatsEl = document.getElementById("inputStats");
  const outputStatsEl = document.getElementById("outputStats");
  const lastActionMetaEl = document.getElementById("lastActionMeta");
  const historyListEl = document.getElementById("historyList");
  const clearHistoryBtn = document.getElementById("clearHistoryBtn");

  const SESSION_KEY = "textkit_session_api_key";
  let abortController = null;
  let history = [];

  // --- Key management: memory default, optional sessionStorage ---
  const savedSessionKey = sessionStorage.getItem(SESSION_KEY);
  if (savedSessionKey) {
    apiKeyEl.value = savedSessionKey;
    rememberKeyEl.checked = true;
  }

  rememberKeyEl.addEventListener("change", () => {
    if (rememberKeyEl.checked) {
      sessionStorage.setItem(SESSION_KEY, apiKeyEl.value.trim());
      showStatus("Key will be remembered in this browser tab (sessionStorage).", "info");
    } else {
      sessionStorage.removeItem(SESSION_KEY);
      showStatus("Session storage disabled. Key stays in memory only.", "info");
    }
  });

  apiKeyEl.addEventListener("input", () => {
    if (rememberKeyEl.checked) {
      sessionStorage.setItem(SESSION_KEY, apiKeyEl.value.trim());
    }
  });

  forgetKeyBtn.addEventListener("click", () => {
    apiKeyEl.value = "";
    rememberKeyEl.checked = false;
    sessionStorage.removeItem(SESSION_KEY);
    showStatus("API key cleared from memory and session storage.", "info");
  });

  // --- Show/hide tone selector ---
  function syncToneVisibility() {
    toneFieldEl.style.visibility = actionEl.value === "tone" ? "visible" : "hidden";
  }
  actionEl.addEventListener("change", syncToneVisibility);
  syncToneVisibility();

  // --- Live stats ---
  function updateStats(text, el) {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    el.textContent = `${words} word${words === 1 ? "" : "s"} · ${text.length} chars`;
  }
  inputTextEl.addEventListener("input", () => updateStats(inputTextEl.value, inputStatsEl));
  outputEl.addEventListener("input", () => updateStats(outputEl.value, outputStatsEl));

  // --- Status banner ---
  function showStatus(message, type = "info") {
    statusBox.textContent = message;
    statusBox.className = `status-box ${type}`;
  }
  function hideStatus() {
    statusBox.className = "status-box hidden";
    statusBox.textContent = "";
  }

  // --- Loading state ---
  function setLoading(isLoading) {
    runBtn.disabled = isLoading;
    cancelBtn.classList.toggle("hidden", !isLoading);
    runBtn.innerHTML = isLoading
      ? '<span class="spinner"></span>Processing...'
      : "Run AI";
  }

  // --- Clear actions ---
  clearInputBtn.addEventListener("click", () => {
    inputTextEl.value = "";
    updateStats("", inputStatsEl);
    hideStatus();
  });

  clearOutputBtn.addEventListener("click", () => {
    outputEl.value = "";
    updateStats("", outputStatsEl);
    lastActionMetaEl.textContent = "";
    hideStatus();
  });

  // --- Copy output ---
  copyBtn.addEventListener("click", async () => {
    if (!outputEl.value.trim()) {
      showStatus("Nothing to copy yet.", "info");
      return;
    }
    try {
      await navigator.clipboard.writeText(outputEl.value);
      showStatus("Result copied to clipboard.", "success");
    } catch (_) {
      showStatus("Could not copy automatically. Select the text and copy manually.", "error");
    }
  });

  // --- Cancel request ---
  cancelBtn.addEventListener("click", () => {
    if (abortController) {
      abortController.abort();
    }
  });

  // --- History ---
  function renderHistory() {
    historyListEl.innerHTML = "";
    if (history.length === 0) {
      historyListEl.innerHTML = '<p class="empty-history">No runs yet. Results will appear here during this session.</p>';
      return;
    }
    history.forEach((item) => {
      const row = document.createElement("div");
      row.className = "history-item";

      const info = document.createElement("div");
      info.className = "history-item-info";
      info.textContent = `[${item.actionLabel}] ${item.inputPreview} → ${item.outputPreview}`;

      const actions = document.createElement("div");
      actions.className = "history-actions";

      const restoreBtn = document.createElement("button");
      restoreBtn.className = "btn-secondary";
      restoreBtn.type = "button";
      restoreBtn.textContent = "Restore";
      restoreBtn.addEventListener("click", () => {
        inputTextEl.value = item.input;
        outputEl.value = item.output;
        actionEl.value = item.action;
        toneEl.value = item.tone;
        customInstructionEl.value = item.customInstruction || "";
        syncToneVisibility();
        updateStats(inputTextEl.value, inputStatsEl);
        updateStats(outputEl.value, outputStatsEl);
        lastActionMetaEl.textContent = `Restored: ${item.actionLabel} (${item.time})`;
        showStatus("Restored previous result from history.", "info");
      });

      actions.appendChild(restoreBtn);
      row.appendChild(info);
      row.appendChild(actions);
      historyListEl.appendChild(row);
    });
  }

  clearHistoryBtn.addEventListener("click", () => {
    history = [];
    renderHistory();
    showStatus("Session history cleared.", "info");
  });

  function addHistory(entry) {
    history.unshift(entry);
    if (history.length > 20) history.pop();
    renderHistory();
  }

  // --- Run AI ---
  runBtn.addEventListener("click", async () => {
    const apiKey = apiKeyEl.value.trim();
    const text = inputTextEl.value.trim();
    const action = actionEl.value;
    const tone = toneEl.value;
    const customInstruction = customInstructionEl.value.trim();

    if (!apiKey) {
      showStatus("Please enter your DeepSeek API key first.", "error");
      apiKeyEl.focus();
      return;
    }
    if (!text) {
      showStatus("Please paste some text to process.", "error");
      inputTextEl.focus();
      return;
    }

    const systemPrompt = window.TextKitPrompts.buildSystemPrompt(action, tone, customInstruction);

    abortController = new AbortController();
    setLoading(true);
    showStatus("Sending request to DeepSeek...", "info");

    try {
      const result = await window.TextKitAPI.callDeepSeek({
        apiKey,
        systemPrompt,
        userText: text,
        signal: abortController.signal
      });

      outputEl.value = result;
      updateStats(result, outputStatsEl);

      const actionLabel = actionEl.options[actionEl.selectedIndex]?.text || action;
      const timeStr = new Date().toLocaleTimeString();
      lastActionMetaEl.textContent = `${actionLabel}${action === "tone" ? ` (${tone})` : ""} · ${timeStr}`;

      addHistory({
        action,
        actionLabel: actionLabel + (action === "tone" ? ` / ${tone}` : ""),
        tone,
        customInstruction,
        input: text,
        output: result,
        inputPreview: text.slice(0, 42) + (text.length > 42 ? "…" : ""),
        outputPreview: result.slice(0, 42) + (result.length > 42 ? "…" : ""),
        time: timeStr
      });

      showStatus("Done. Result generated successfully.", "success");
    } catch (err) {
      if (err.message === "MISSING_KEY") {
        showStatus("API key is required.", "error");
      } else if (err.message === "REQUEST_CANCELLED") {
        showStatus("Request cancelled by user.", "info");
      } else {
        showStatus(err.message || "Unexpected error occurred.", "error");
      }
    } finally {
      setLoading(false);
      abortController = null;
    }
  });

  // Initial stats
  updateStats("", inputStatsEl);
  updateStats("", outputStatsEl);
  renderHistory();
})();