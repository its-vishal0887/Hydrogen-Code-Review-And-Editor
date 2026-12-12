const express = require("express");
const cors = require("cors");

const aiRoutes = require("./routes/ai.routes");
const runnerRoutes = require("./routes/runner.router");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.send("Hello world");
});

app.use("/ai", aiRoutes);
app.use("/runner", runnerRoutes);

module.exports = app;