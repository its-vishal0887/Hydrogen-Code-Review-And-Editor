const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "src", ".env") });
require("dotenv").config();

const app = require("./src/app");

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});

