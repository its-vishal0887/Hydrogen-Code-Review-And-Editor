async function runCode(language, code, stdin = "") {
  const res = await fetch("http://localhost:2000/api/v2/execute", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      language,
      version: "*",
      files: [{ content: code }],
      stdin,
    }),
  });

  if (!res.ok) {
    throw new Error(`Runner failed with status ${res.status}`);
  }
  return res.json();
}

module.exports = runCode;