const { GoogleGenAI } = require("@google/genai");
const buildReviewPrompt = require("./review-prompt");

let ai;

function getClient() {
  const apiKey = process.env.GOOGLE_GEMINI_KEY?.trim();
  if (!apiKey) {
    throw new Error("GOOGLE_GEMINI_KEY is not configured");
  }
  if (!ai) {
    ai = new GoogleGenAI({ apiKey });
  }
  return ai;
}

async function generateContent(prompt, language) {
  const client = getClient();

  const interaction = await client.interactions.create({
    model: "gemini-3.5-flash-lite",
    input: buildReviewPrompt(prompt, language),
  });

  if (!interaction?.output_text) {
    throw new Error("Model did not return any output text");
  }

  return interaction.output_text;
}

module.exports = generateContent;