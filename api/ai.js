
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.FREEMODEL_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "AI service is not configured."
    });
  }

  const { text, task, targetLanguage } = req.body || {};

  if (
    typeof text !== "string" ||
    !text.trim() ||
    text.length > 8000
  ) {
    return res.status(400).json({
      error: "Please provide valid text (maximum 8000 characters)."
    });
  }

  const language = ["English", "Burmese", "Shan"].includes(targetLanguage)
    ? targetLanguage
    : "English";

  const tasks = {
    translation: `Translate the supplied Pāli text into ${language}. Preserve Pāli terms where useful and explain important words briefly. If a phrase is ambiguous, say so rather than guessing.`,

    grammar: "Act as a careful Pāli grammar tutor. Explain the grammar step by step, identify relevant forms and give simple examples.",

    samasa: "Analyze the supplied Pāli compound (Samāsa). Explain its component words, likely type, grammatical relationship and meaning. If more than one analysis is possible, explain the alternatives.",

    dhammapada: "Explain the supplied Dhammapada passage in clear language, including its meaning, important vocabulary and moral lesson. Do not invent historical details."
  };

  const instruction = tasks[task] ||
    "Help the learner understand the supplied Pāli text accurately.";

  try {
    const response = await fetch(
      "https://freemodel.in/v1/chat/completions",
      {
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
              content: "You are a careful Pāli language learning assistant. Be accurate, clear and respectful. Do not fabricate canonical references. If uncertain, say so."
            },
            {
              role: "user",
              content: `${instruction}\n\n${text}`
            }
          ]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message ||
          "The AI provider returned an error."
      });
    }

    return res.status(200).json({
      answer: data.choices?.[0]?.message?.content ||
        "No answer was returned."
    });

  } catch (error) {
    return res.status(502).json({
      error: "Could not connect to the AI service."
    });
  }
}
