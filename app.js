// TextKit AI — v0.1
const apiKeyEl = document.getElementById("apiKey");
const inputEl = document.getElementById("inputText");
const actionEl = document.getElementById("action");
const outputEl = document.getElementById("output");
const runBtn = document.getElementById("runBtn");
const copyBtn = document.getElementById("copyBtn");
const statusEl = document.getElementById("status");

// Load saved key from browser storage (if any)
apiKeyEl.value = localStorage.getItem("textkit_api_key") || "";

// Save key whenever user types
apiKeyEl.addEventListener("input", () => {
  localStorage.setItem("textkit_api_key", apiKeyEl.value.trim());
});

// Prompts for each action
const PROMPTS = {
  summarize: "Summarize the following text in 3-5 concise bullet points.",
  rewrite: "Rewrite the following text so it is clear, simple, and easy to read. Keep the meaning the same.",
  actions: "Extract all action items from the following text as a bullet list. If none, say 'No action items found.'",
  tone: "Rewrite the following text in a professional, polite tone."
};

runBtn.addEventListener("click", async () => {
  const key = apiKeyEl.value.trim();
  const text = inputEl.value.trim();
  const action = actionEl.value;

  if (!key) return setStatus("Please enter your DeepSeek API key.", true);
  if (!text) return setStatus("Please paste some text first.", true);

  runBtn.disabled = true;
  setStatus("Thinking...");

  try {
    const result = await callAI(key, PROMPTS[action], text);
    outputEl.value = result;
    setStatus("Done.");
  } catch (err) {
    console.error(err);
    setStatus("Error: " + err.message, true);
  } finally {
    runBtn.disabled = false;
  }
});

copyBtn.addEventListener("click", async () => {
  if (!outputEl.value) return;
  await navigator.clipboard.writeText(outputEl.value);
  setStatus("Copied to clipboard.");
});

function setStatus(msg, isError = false) {
  statusEl.textContent = msg;
  statusEl.style.color = isError ? "#dc2626" : "#2563eb";
}

// Calls the DeepSeek API (OpenAI-compatible)
async function callAI(apiKey, systemPrompt, userText) {
  const res = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + apiKey
    },
    body: JSON.stringify({
      model: "deepseek-chat",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userText }
      ],
      temperature: 0.3
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`API error ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || "No response.";
}