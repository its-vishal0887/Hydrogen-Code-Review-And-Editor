const express = require("express");
const cors = require("cors");

const aiRoutes = require("./routes/ai.routes");
const runnerRoutes = require("./routes/runner.router");
const { rateLimit } = require("express-rate-limit");

const app = express();


app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.set("trust proxy", 1);
app.use(cors({
  origin: ["https://its-vishal0887.github.io", "http://localhost:5173"],
}));

app.use(rateLimit({ windowMs: 60 * 1000, limit: 20 }));

app.get("/", (req, res) => {
  res.send("Hello world");
});

// const rateLimit = require("express-rate-limit");

app.set("trust proxy", 1);
app.use(cors({
  origin: ["https://its-vishal0887.github.io", "http://localhost:5173"],
}));
app.use(rateLimit({ windowMs: 60 * 1000, limit: 20 }));

app.use("/ai", aiRoutes);
app.use("/runner", runnerRoutes);

module.exports = app;