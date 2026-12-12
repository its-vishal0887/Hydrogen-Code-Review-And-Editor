const aiService = require("../services/ai.services");

module.exports.getResponse = async (req, res) => {
  const prompt = req.body?.prompt ?? req.query?.prompt;
  const language = req.body?.language ?? req.query?.language;

  if (typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).send("Prompt is required");
  }

  const normalizedLanguage =
    typeof language === "string" && language.trim() ? language.trim() : undefined;

  try {
    const response = await aiService(prompt, normalizedLanguage);
    return res.status(200).send(response);
  } catch (error) {
    console.error("AI generation failed:", error);
    return res.status(500).send("Failed to generate AI response");
  }
};
