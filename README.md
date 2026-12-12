# Hydrogen - AI Code Review

Hydrogen is a web app where you write code, run it, and get an AI review of it.

You write code in an online editor. You click **Run** to see the output. You click **Review** and the app runs your code first, then asks Gemini AI to review it. The review shows where the code is wrong, a corrected version, a time complexity graph, and a short math proof.

---

## What it can do

- Write code in JavaScript, Python, Java and C++ (Monaco editor, the same editor used in VS Code)
- Run code safely and see the real output or error
- AI review with one click
- If the code fails: shows the error, where it is wrong, and the corrected code
- If the code is good: says "Your code looks good", names the algorithm, and gives a short proof
- Time complexity graph (like LeetCode) with the matching curve highlighted
- Copy button on code blocks
- Save code as a file, and Reset button
- Resizable panels: drag the bars to change the size of the editor, output and review

---

## System architecture

The project has 3 parts. Each part runs separately.

```
        +---------------------+
        |   User's browser    |
        |  FrontEnd (React)   |
        |  editor + review    |
        +----------+----------+
                   |
                   |  HTTP requests (JSON)
                   v
        +---------------------+
        |   BackEnd (Express) |
        |      Node.js        |
        |  /runner   /ai      |
        +-----+---------+-----+
              |         |
   run code   |         |  review request
              v         v
     +-----------+   +-----------------+
     |  Piston   |   |   Gemini API    |
     | (Docker)  |   |  (Google AI)    |
     | runs code |   |  reviews code   |
     +-----------+   +-----------------+
```

### The 3 parts in simple words

| Part | Folder | What it does |
|---|---|---|
| FrontEnd | `FrontEnd/` | The website. Shows the editor, output and review. Sends requests to the backend. |
| BackEnd | `BackEnd/` | The middle man. It talks to Piston and Gemini, and keeps the secret API key safe. |
| Code runner | `code-runner/` | Piston in Docker. It runs the user's code in a sandbox and returns the output. |

**Why the browser never talks to Piston or Gemini directly:** the API key must stay secret, and running code is dangerous. The backend controls both.

---

## How it works step by step

### When you click Run

1. The frontend takes the code from the editor.
2. It sends `POST /runner/run` to the backend with the language and the code.
3. The backend sends the code to Piston.
4. Piston runs the code in a safe sandbox and returns the output, errors and exit code.
5. The frontend shows the result in the output panel (green for success, red for error).

### When you click Review

1. The frontend first runs the code in the same way as Run.
2. It turns the run result into a short summary: `STATUS: OK` or `STATUS: FAILED` with the error message.
3. It sends `POST /ai/get-response` with the code, the language and the run summary.
4. The backend builds a prompt (in `review-prompt.js`):
   - It adds the review rules.
   - If the run failed, it adds extra rules: show the error, where it is wrong, the corrected code, and a short proof.
   - It adds the real run result, so the AI does not have to guess.
5. The backend sends the prompt to the Gemini API and returns the answer.
6. The frontend reads the first line of the answer (`COMPLEXITY: time=...; space=...`), draws the graph, and shows the rest as formatted text.

```mermaid
sequenceDiagram
    participant U as User
    participant F as FrontEnd
    participant B as BackEnd
    participant P as Piston
    participant G as Gemini

    U->>F: Click Review
    F->>B: POST /runner/run (code)
    B->>P: Execute code
    P-->>B: Output / error
    B-->>F: Run result
    F->>B: POST /ai/get-response (code + run result)
    B->>G: Prompt with rules + code + run result
    G-->>B: Review text
    B-->>F: Review text
    F-->>U: Graph + review + corrected code
```

---

## Folder structure

```
code-review/
├── BackEnd/
│   ├── server.js                 starts the server
│   └── src/
│       ├── app.js                sets up Express, CORS and routes
│       ├── .env                  secret keys (not uploaded to Git)
│       ├── routes/
│       │   ├── ai.routes.js      POST /ai/get-response
│       │   └── runner.routes.js  POST /runner/run
│       ├── controllers/
│       │   ├── ai.controller.js
│       │   └── runner.controller.js
│       └── services/
│           ├── ai.services.js    talks to Gemini
│           ├── review-prompt.js  builds the review prompt
│           └── runner.services.js talks to Piston
├── FrontEnd/                     React + Vite website
│   └── src/                      editor, panels, chart, buttons
└── code-runner/
    ├── docker-compose.yml        starts Piston
    └── piston-data/              installed languages (not uploaded to Git)
```

---

## Tech used

- **FrontEnd:** React, Vite, Tailwind CSS, Monaco Editor, react-resizable-panels, Recharts, react-markdown
- **BackEnd:** Node.js, Express, `@google/genai`, dotenv, cors
- **Code runner:** Piston (open source) inside Docker
- **AI:** Google Gemini API

---

## API

### `POST /runner/run`

Runs code.

Request body:

```json
{ "language": "python", "code": "print(2+2)" }
```

Response: JSON from Piston. The output is in `run.stdout`, errors are in `run.stderr`, and the exit code is in `run.code`. Compiled languages (C++, Java) also have a `compile` section.

### `POST /ai/get-response`

Gets the AI review.

Request body:

```json
{
  "prompt": "the user's code",
  "language": "python",
  "runResult": "STATUS: OK\nOutput:\n4"
}
```

Response: plain text (Markdown). The first line is `COMPLEXITY: time=O(...); space=O(...)`.

---

## Run it on your computer

### What you need

- Node.js 18 or newer
- Docker Desktop (must be open and running)
- A Gemini API key from https://aistudio.google.com/apikey

### 1. Start the code runner

```powershell
cd code-runner
docker compose up -d
```

Install the languages once. Look at the list first, then install with a version from the list:

```powershell
Invoke-RestMethod http://localhost:2000/api/v2/packages
```

```powershell
$pkg = @{ language = "python"; version = "VERSION_FROM_LIST" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://localhost:2000/api/v2/packages -ContentType "application/json" -Body $pkg
```

Do this for `python`, `node`, `java` and `gcc` (gcc gives you C and C++).

### 2. Start the backend

Create the file `BackEnd/src/.env`:

```
GOOGLE_GEMINI_KEY=your_key_here
```

Then:

```powershell
cd BackEnd
npm install
npm start
```

You should see `server is started on 3000`.

### 3. Start the frontend

```powershell
cd FrontEnd
npm install
npm run dev
```

Open the link shown in the terminal (usually http://localhost:5173).

---

## Settings

| Name | Where | Meaning |
|---|---|---|
| `GOOGLE_GEMINI_KEY` | BackEnd `.env` | Your Gemini API key. Keep it secret. |
| `PISTON_URL` | BackEnd (optional) | Address of Piston. Default is `http://localhost:2000`. |
| `PORT` | BackEnd (optional) | Server port. Default is `3000`. |
| `VITE_API_URL` | FrontEnd (optional) | Address of the backend. Default is `http://localhost:3000`. |

The Gemini model name is set in `BackEnd/src/services/ai.services.js`.

---

## Deploying to the internet

A good setup:

- **FrontEnd:** Firebase Hosting
- **BackEnd:** Google Cloud Run (a Dockerfile is needed)
- **Piston:** its own Linux VM with Docker, kept private

Piston runs unknown code, so keep it on its own machine, away from your keys. Never open Piston's port 2000 to the whole internet.

---

## Limits to know

- The AI **reads** the code. It does not test it with thousands of cases, so it can be wrong. Treat the review as help, not proof.
- The complexity graph shows how a complexity class grows. It is not the measured speed of the code.
- A program that waits for user input may fail, because no input is sent.
- The free Gemini plan has limits. Many fast requests can give a "quota exceeded" error.
- If a public user can run code and call the AI, they can also misuse it. Before sharing the site widely, add login, rate limits and a budget alert.

---

## Security notes

- Never put the Gemini key in the frontend or push it to GitHub.
- The `.env` file is ignored by `.gitignore`.
- Keep Piston private. Only the backend should be able to reach it.

---

## Author

**Vishal Sarvade** - Web & AI Developer, Dr D Y Patil institute of technology, Pimpri

GitHub: https://github.com/its-vishal0887
LinkedIn: www.linkedin.com/in/vishal-sarvade-47764031b
