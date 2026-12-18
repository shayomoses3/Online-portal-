
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.get("/", (req, res) => {
  res.send("ONLINE PORTAL Backend is running.");
});

app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    service: "ONLINE PORTAL"
  });
});

// Omada External Portal
app.get("/portal", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"), (err) => {
    if (err) {
      console.error("Portal file error:", err);
      res.status(500).send("ONLINE PORTAL: HTML file not found.");
    }
  });
});

app.listen(PORT, () => {
  console.log(`ONLINE PORTAL running on port ${PORT}`);
});
