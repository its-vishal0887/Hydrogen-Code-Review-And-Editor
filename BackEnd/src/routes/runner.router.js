const express = require("express");
const runnerController = require("../controllers/runner.controller");

const router = express.Router();

router.post("/run", runnerController.run);

module.exports = router;