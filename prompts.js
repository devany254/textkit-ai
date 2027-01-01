// prompts.js — Prompt engineering logic separated from UI/API
window.TextKitPrompts = (function () {
  const TONE_MAP = {
    professional: "professional, clear, and business-appropriate",
    friendly: "warm, friendly, approachable, and natural",
    concise: "short, direct, and punchy with no fluff",
    persuasive: "persuasive, compelling, and benefit-driven",
    academic: "formal, objective, and academically rigorous",
    executive: "executive-ready, high-level, and decision-oriented"
  };

  function buildSystemPrompt(action, tone, customInstruction) {
    let base = "";
    switch (action) {
      case "summarize":
        base = "Summarize the user's text into 3 to 5 concise bullet points. Preserve key facts, names, numbers, and deadlines.";
        break;
      case "rewrite":
        base = "Rewrite the user's text so it is clearer, better structured, and easier to read while preserving the original meaning.";
        break;
      case "actions":
        base = "Extract every action item from the user's text as a checklist. Include owner/deadline if mentioned. If none exist, say: 'No clear action items found.'";
        break;
      case "tone":
        const toneDesc = TONE_MAP[tone] || TONE_MAP.professional;
        base = `Rewrite the user's text in a ${toneDesc} tone while preserving the original meaning and key facts.`;
        break;
      case "bullets":
        base = "Convert the user's text into a clean list of key bullet points grouped logically. Keep it scannable.";
        break;
      case "questions":
        base = "Read the user's text and generate 5 insightful clarifying or follow-up questions that would improve understanding or execution.";
        break;
      default:
        base = "Process the user's text accurately and concisely.";
    }

    if (customInstruction && customInstruction.trim()) {
      base += ` Additional user instruction: ${customInstruction.trim()}`;
    }

    base += " Output only the final result, with no preamble.";
    return base;
  }

  return {
    buildSystemPrompt,
    TONE_MAP
  };
})();