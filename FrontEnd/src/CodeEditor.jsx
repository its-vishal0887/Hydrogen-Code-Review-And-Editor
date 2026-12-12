import { useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { FaPlay } from "react-icons/fa";
import ReactMarkdown from "react-markdown";
import logo from "./assets/hydrogen-logo.png";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Legend,
  ResponsiveContainer,
} from "recharts";

const LANGUAGES = {
  javascript: "// JavaScript\nconsole.log('Hello, world!');\n",
  python: "# Python\nprint('Hello, world!')\n",
  java: '// Java\npublic class Main {\n  public static void main(String[] args) {\n    System.out.println("Hello, world!");\n  }\n}\n',
  cpp: '// C++\n#include <iostream>\nint main() {\n  std::cout << "Hello, world!";\n  return 0;\n}\n',
};

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

const PISTON_LANG = {
  javascript: "javascript",
  python: "python",
  java: "java",
  cpp: "c++",
};
const FILE_EXT = {
  javascript: "js",
  python: "py",
  java: "java",
  cpp: "cpp",
};

function formatResult(data) {
  const compile = data.compile;
  if (compile && compile.code !== 0) {
    return {
      text: "Compilation error:\n" + (compile.output || compile.stderr),
      isError: true,
    };
  }
  const run = data.run || {};
  let text = run.output || "(no output)";
  if (run.signal) text += `\n\nStopped by signal: ${run.signal}`;
  else if (run.code !== 0) text += `\n\nExited with code ${run.code}`;
  return { text, isError: run.code !== 0 };
}

function factorial(n) {
  return n <= 1 ? 1 : n * factorial(n - 1);
}

const CURVES = [
  { key: "const", label: "O(1)", f: () => 1 },
  { key: "log", label: "O(log n)", f: (n) => Math.max(Math.log2(n), 1) },
  { key: "linear", label: "O(n)", f: (n) => n },
  {
    key: "nlogn",
    label: "O(n log n)",
    f: (n) => Math.max(n * Math.log2(n), 1),
  },
  { key: "quad", label: "O(n²)", f: (n) => n ** 2 },
  { key: "cubic", label: "O(n³)", f: (n) => n ** 3 },
  { key: "exp", label: "O(2ⁿ)", f: (n) => 2 ** n },
  { key: "fact", label: "O(n!)", f: factorial },
];

const CHART_DATA = Array.from({ length: 10 }, (_, i) => {
  const n = i + 1;
  const row = { n };
  CURVES.forEach((c) => (row[c.key] = c.f(n)));
  return row;
});

function toKey(text = "") {
  const s = text.toLowerCase().replace(/[\s\\$]/g, "");
  if (s.includes("n!")) return "fact";
  if (s.includes("2^n") || s.includes("2ⁿ")) return "exp";
  if (s.includes("n^3") || s.includes("n³")) return "cubic";
  if (s.includes("n^2") || s.includes("n²") || s.includes("n*n")) return "quad";
  if (s.includes("nlogn") || s.includes("n*logn")) return "nlogn";
  if (s.includes("logn")) return "log";
  if (s.includes("(n)")) return "linear";
  if (s.includes("(1)")) return "const";
  return null;
}

// Strip outer code fences, extract COMPLEXITY header, and normalize $O(...)$ to backticks
function parseReview(text) {
  let clean = text
    .trim()
    .replace(/^`{4,}\w*\n/, "")
    .replace(/\n`{4,}$/, "");

  const m = clean.match(/^COMPLEXITY:\s*time=([^;\n]+);\s*space=([^\n]+)/im);

  clean = clean
    .replace(/^COMPLEXITY:.*\n?/im, "")
    .replace(/\$(O\([^$]*\))\$/g, "`$1`");

  clean = clean.replace(
    /(## Optimized Code\s*\n)(?!\s*```)([\s\S]*)$/i,
    (_, head, code) => `${head}\`\`\`\n${code.trim()}\n\`\`\``,
  );
  return { time: m?.[1]?.trim(), space: m?.[2]?.trim(), body: clean };
}

function ComplexityChart({ time, space }) {
  const active = toKey(time);
  return (
    <div className="mb-4 p-3 rounded-lg bg-gray-800">
      <div className="flex gap-6 text-sm mb-2">
        <span>
          Time: <b className="text-yellow-400">{time}</b>
        </span>
        <span>
          Space: <b className="text-green-400">{space}</b>
        </span>
      </div>
      <div style={{ height: 220 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={CHART_DATA}>
            <XAxis dataKey="n" stroke="#9ca3af" />
            <YAxis scale="log" domain={[1, "auto"]} hide />
            <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
            {CURVES.map((c) => (
              <Line
                key={c.key}
                type="monotone"
                dataKey={c.key}
                name={c.label}
                dot={false}
                isAnimationActive={false}
                stroke={c.key === active ? "#facc15" : "#4b5563"}
                strokeWidth={c.key === active ? 3 : 1}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function CodeBlock({ children }) {
  const preRef = useRef(null);
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const text = preRef.current?.textContent ?? "";
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      alert("Copy failed. Select the code and press Ctrl+C.");
    }
  }

  return (
    <div className="codebox relative my-3">
      <button
        onClick={handleCopy}
        className="absolute top-2 right-2 px-2 py-0.5 text-xs rounded bg-gray-600 text-white hover:bg-blue-600"
      >
        {copied ? "Copied!" : "Copy"}
      </button>
      <pre ref={preRef}>{children}</pre>
    </div>
  );
}

const CREATOR = {
  name: "Vishal Sarvade",
  role: "Web & AI Developer",
  college: "Dr D Y Patil Institute of technology, Pimpri",
  github: "https://github.com/its-vishal0887",
  linkedin: "www.linkedin.com/in/vishal-sarvade-47764031b",
};

export default function CodeEditor() {
  const editorRef = useRef(null);
  const [language, setLanguage] = useState("javascript");
  const [code, setCode] = useState(LANGUAGES.javascript);
  const [theme, setTheme] = useState("vs-dark");
  const [output, setOutput] = useState("");
  const runningRef = useRef(false);
  const [isError, setIsError] = useState(false);
  const [running, setRunning] = useState(false);
  const [review, setReview] = useState("");
  const [reviewing, setReviewing] = useState(false);

  function handleMount(editor, monaco) {
    editorRef.current = editor;
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, handleRun);
  }

  function handleLanguageChange(e) {
    const lang = e.target.value;
    setLanguage(lang);
    setCode(LANGUAGES[lang]);
  }

  async function handleRun() {
    if (runningRef.current) return;

    const editor = editorRef.current;
    const currentCode = editor?.getValue() ?? "";
    const monacoLang = editor?.getModel()?.getLanguageId() ?? "javascript";

    if (!currentCode.trim()) {
      setIsError(true);
      setOutput("Write some code first.");
      return;
    }

    runningRef.current = true;
    setRunning(true);
    setIsError(false);
    setOutput("Running...");

    try {
      const res = await fetch(`${API_URL}/runner/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: PISTON_LANG[monacoLang],
          code: currentCode,
        }),
      });
      if (!res.ok) throw new Error(await res.text());

      const result = formatResult(await res.json());
      setOutput(result.text);
      setIsError(result.isError);
    } catch (err) {
      setIsError(true);
      setOutput("Could not run the code: " + err.message);
    } finally {
      runningRef.current = false;
      setRunning(false);
    }
  }
  function handleReset() {
    if (!window.confirm("Reset the editor? Your current code will be lost."))
      return;

    setCode(LANGUAGES[language]);
    setOutput("");
    setIsError(false);
    setReview("");
  }

  async function handleReview() {
    const currentCode = editorRef.current?.getValue() ?? "";
    const monacoLang =
      editorRef.current?.getModel()?.getLanguageId() ?? "javascript";

    if (!currentCode.trim()) {
      setReview("Write some code first.");
      return;
    }

    setReviewing(true);
    setReview("Reviewing your code...");

    try {
      const res = await fetch(`${API_URL}/ai/get-response`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: currentCode, language: monacoLang }),
      });

      const text = await res.text();
      if (!res.ok) throw new Error(text);
      setReview(text);
    } catch (err) {
      setReview("Review failed: " + err.message);
    } finally {
      setReviewing(false);
    }
  }

  function handleDownload() {
    const currentCode = editorRef.current?.getValue() ?? "";
    const lang = editorRef.current?.getModel()?.getLanguageId() ?? "javascript";

    // Java requires the filename to match the public class name
    const name = lang === "java" ? "Main" : "code";

    const blob = new Blob([currentCode], { type: "text/plain" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}.${FILE_EXT[lang] ?? "txt"}`;
    a.click();

    URL.revokeObjectURL(url);
  }
  const parsed = parseReview(review);

  return (
    <div className="h-screen w-full flex flex-col bg-black">
      <header className="h-12 shrink-0 flex items-center gap-3 px-4 bg-black text-white border-b border-gray-700">
        <img src={logo} alt="Hydrogen logo" className="h-8 w-auto" />
        <span className="text-xl font-bold tracking-wide">Hydrogen</span>
        <span className="text-xs text-gray-400 hidden sm:inline">
          Code Review
        </span>
      </header>
      <div className="flex-1 min-h-0">
        <PanelGroup direction="horizontal">
          <Panel defaultSize={60} minSize={30}>
            <div className="h-full flex flex-col">
              <div className="bg-black text-white h-10 flex justify-around items-center">
                <select
                  value={language}
                  onChange={handleLanguageChange}
                  className="bg-gray-500 text-white p-1 rounded  hover:bg-blue-700"
                >
                  {Object.keys(LANGUAGES).map((lang) => (
                    <option
                      key={lang}
                      value={lang}
                      className="bg-gray-500 text-white p-1 rounded hover:bg-blue-700"
                    >
                      {lang}
                    </option>
                  ))}
                </select>

                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  className="bg-gray-500 text-white p-1 rounded "
                >
                  <option className="hover:bg-black" value="vs-dark">
                    Dark
                  </option>
                  <option
                    className="hover:bg-white hover:text-black"
                    value="light"
                  >
                    Light
                  </option>
                  <option
                    value="hc-black"
                    className="hover:bg-yellow-500 hover:text-black"
                  >
                    High contrast
                  </option>
                </select>

                <button
                  disabled={running}
                  className="bg-gray-500 px-3 py-1.5 text-white rounded-lg hover:bg-blue-700 active:scale-95 disabled:opacity-50"
                  onClick={handleRun}
                >
                  <FaPlay />
                </button>
                <button
                  className="bg-gray-500 px-5 py-1 text-white font-medium rounded-lg transition-transform duration-100 ease-in-out hover:bg-blue-700 active:scale-95"
                  onClick={handleDownload}
                >
                  Save
                </button>
                <button
                  disabled={reviewing}
                  className="bg-gray-500 px-5 py-1 text-white font-medium rounded-lg transition-transform duration-100 ease-in-out hover:bg-blue-700 active:scale-95 disabled:opacity-50"
                  onClick={handleReview}
                >
                  {reviewing ? "Reviewing..." : "Review"}
                </button>
                <button
                  className="bg-gray-500 px-5 py-1 text-white font-medium rounded-lg transition-transform duration-100 ease-in-out hover:bg-red-600 active:scale-95"
                  onClick={handleReset}
                >
                  Reset
                </button>
              </div>

              <PanelGroup direction="vertical" className="flex-1 min-h-0">
                <Panel defaultSize={70} minSize={20}>
                  <Editor
                    height="100%"
                    width="100%"
                    language={language}
                    theme={theme}
                    value={code}
                    onChange={(value) => setCode(value ?? "")}
                    onMount={handleMount}
                    loading="Loading editor..."
                    options={{
                      fontSize: 14,
                      minimap: { enabled: false },
                      automaticLayout: true,
                      scrollBeyondLastLine: false,
                      tabSize: 2,
                      wordWrap: "on",
                    }}
                  />
                </Panel>

                <PanelResizeHandle className="h-1.5 bg-gray-700 cursor-row-resize hover:bg-blue-500 data-[resize-handle-active]:bg-blue-500" />

                <Panel defaultSize={30} minSize={10}>
                  <pre
                    style={{
                      background: "#111",
                      color: "#0f0",
                      padding: 12,
                      margin: 0,
                      height: "100%",
                      overflow: "auto",
                      boxSizing: "border-box",
                    }}
                  >
                    {output || "Output will appear here..."}
                  </pre>
                </Panel>
              </PanelGroup>
            </div>
          </Panel>

          <PanelResizeHandle className="w-1.5 bg-gray-700 cursor-col-resize hover:bg-blue-500 data-[resize-handle-active]:bg-blue-500" />

          <Panel defaultSize={40} minSize={15}>
            <div className="h-full overflow-auto p-4 bg-gray-900 text-white review">
              {review ? (
                <>
                  {parsed.time && (
                    <ComplexityChart time={parsed.time} space={parsed.space} />
                  )}
                  <ReactMarkdown components={{ pre: CodeBlock }}>
                    {parsed.body}
                  </ReactMarkdown>
                </>
              ) : (
                "Review result will appear here..."
              )}
            </div>
          </Panel>
        </PanelGroup>
      </div>
      <footer className="h-9 shrink-0 flex items-center justify-between px-4 bg-black text-gray-400 text-xs border-t border-gray-700">
        <span>
          Created by <b className="text-white">{CREATOR.name}</b> ·{" "}
          {CREATOR.role} · {CREATOR.college}
        </span>
        <span className="flex gap-4">
          <a
            href={CREATOR.github}
            target="_blank"
            rel="noreferrer"
            className="hover:text-white"
          >
            GitHub
          </a>
          <a
            href={CREATOR.linkedin}
            target="_blank"
            rel="noreferrer"
            className="hover:text-white"
          >
            LinkedIn
          </a>
        </span>
      </footer>
    </div>
  );
}
