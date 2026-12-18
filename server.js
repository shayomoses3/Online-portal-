
const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get("/", (req, res) => {
  res.send("ONLINE PORTAL Backend is running.");
});

app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    service: "ONLINE PORTAL"
  });
});

app.listen(PORT, () => {
  console.log(`ONLINE PORTAL running on port ${PORT}`);
});
