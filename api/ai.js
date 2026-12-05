
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.FREEMODEL_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: "AI service is not configured." });
  }

  const { text, task } = req.body || {};

  if (typeof text !== "string" || !text.trim() || text.length > 8000) {
    return res.status(400).json({ error: "Please provide valid text (maximum 8000 characters)." });
  }

  const tasks = {
    translation: "Translate the supplied Pali text into clear English. Explain important words when useful.",
    grammar: "Act as a Pali grammar tutor. Explain the grammar step by step with examples.",
    samasa: "Analyze the Pali compound (Samasa). Explain its type, component words, and meaning.",
    dhammapada: "Explain the supplied Dhammapada passage, its meaning, context, and moral lesson."
  };

  const instruction = tasks[task] || "Help the learner understand the supplied Pali text accurately.";

  try {
    const response = await fetch("https://freemodel.in/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "deepseek-v4.1-flash-1017",
        messages: [
          {
            role: "system",
            content: "You are a careful Pali language teacher. Be accurate, clear, and distinguish uncertain interpretations from established meanings."
          },
          {
            role: "user",
            content: `${instruction}\n\n${text}`
          }
        ]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "The AI provider returned an error."
      });
    }

    return res.status(200).json({
      answer: data.choices?.[0]?.message?.content || "No answer was returned."
    });
  } catch {
    return res.status(502).json({ error: "Could not connect to the AI service." });
  }
}
