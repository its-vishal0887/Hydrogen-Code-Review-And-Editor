const runCode = require("../services/runner.services");

module.exports.run = async (req, res) => {
  const { language, code, stdin } = req.body || {};

  if (!language || typeof code !== "string" || !code.trim()) {
    return res.status(400).send("language and code are required");
  }

  try {
    const result = await runCode(language, code, stdin);
    return res.status(200).json(result);
  } catch (error) {
    console.error("Code run failed:", error);
    return res.status(500).send("Failed to run code");
  }
};