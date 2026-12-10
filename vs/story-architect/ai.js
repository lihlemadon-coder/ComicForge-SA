function manualCopy(text) {
  if (navigator.clipboard) return navigator.clipboard.writeText(text);
  const textarea = document.createElement("textarea");
  textarea.value = text;
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
  return Promise.resolve();
}

function buildContext(agentId, userMessage) {
  const project = getActiveProject();
  if (!project) return "";
  const memory = refreshStoryMemory();
  const active = getActiveAsset();
  const seed = "PROJECT SEED IDEA:\n" + (memory.seedIdea || "Not set yet.");
  const storyBible = "STORY BIBLE ENTRIES:\n" + (memory.storyBible.length
    ? memory.storyBible.map(asset => asset.title + " — " + asset.body).join("\n")
    : "None recorded yet.");
  const characters = "CURRENT CHARACTERS:\n" + (memory.characters.length
    ? memory.characters.map(asset => asset.title + " — " + asset.body.replace(/\s+/g, " ").slice(0, 180)).join("\n")
    : "None recorded yet.");
  let activeText = active ? "CURRENT ASSET:\n" + active.title + "\n" + active.body : "";
  const summaries = [];
  for (const section of ["characters", "world", "episodes"]) {
    for (const asset of project.assets[section]) {
      summaries.push(asset.title + " — " + asset.body.replace(/\s+/g, " ").slice(0, 60));
    }
  }
  const needle = (userMessage || "").toLowerCase();
  let related = "";
  for (const section of Object.keys(project.assets)) {
    for (const asset of project.assets[section]) {
      const title = asset.title.trim().toLowerCase();
      if (title && needle.includes(title) && asset !== active && related.length < 6000) {
        related += "\nRELATED ASSET " + asset.title + ":\n" + asset.body.slice(0, 6000 - related.length);
      }
    }
  }
  let context = [
    seed.slice(0, 1800),
    storyBible.slice(0, 4200),
    characters.slice(0, 4200),
    activeText.slice(0, 5000),
    summaries.join("\n").slice(0, 2000),
    related.slice(0, 6000)
  ].filter(Boolean).join("\n");
  if (context.length > 24000) {
    const excess = context.length - 24000;
    related = related.slice(0, Math.max(0, related.length - excess));
    context = [
      seed.slice(0, 1800),
      storyBible.slice(0, 4200),
      characters.slice(0, 4200),
      activeText.slice(0, 5000),
      summaries.join("\n").slice(0, 2000),
      related
    ].filter(Boolean).join("\n");
  }
  return context.slice(0, 24000);
}

async function callAI(agentId, userMessage) {
  const agent = AGENTS[agentId];
  const tier = document.getElementById("tierSelect").value;
  const context = buildContext(agentId, userMessage);
  const systemMessage = agent.system + "\n\nSTORY BIBLE CONTEXT:\n" + context;
  const messages = [
    { role: "system", content: systemMessage },
    { role: "user", content: userMessage }
  ];

  if (tier === "puter" || tier === "auto") {
    if (typeof window.puter !== "undefined" && window.puter.ai) {
      try {
        const result = await window.puter.ai.chat(messages, { model: "google/gemini-2.5-flash" });
        const text = typeof result === "string" ? result : (result.message && result.message.content);
        if (text) return { text, tier: "puter" };
      } catch (error) {}
    }
  }

  if (tier === "ollama" || tier === "auto") {
    try {
      const response = await fetch("http://localhost:11434/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "llama3.2", messages, stream: false })
      });
      if (response.ok) {
        const result = await response.json();
        const text = result.message && result.message.content;
        if (text) return { text, tier: "ollama" };
      }
    } catch (error) {}
  }

  if (tier !== "puter" && tier !== "ollama") {
    return { text: null, tier: "manual", prompt: messages.map(item => item.role.toUpperCase() + ":\n" + item.content).join("\n\n") };
  }
  return { text: null, tier: "manual", prompt: messages.map(item => item.role.toUpperCase() + ":\n" + item.content).join("\n\n") };
}
