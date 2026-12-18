const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

app.get("/", (req, res) => {
  res.send("ONLINE PORTAL Backend is running.");
});

app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    service: "ONLINE PORTAL"
  });
});

// Receive Omada External Portal information
app.get("/portal", (req, res) => {
  const client = {
    clientMac: req.query.clientMac || "",
    clientIp: req.query.clientIp || "",
    apMac: req.query.apMac || "",
    gatewayMac: req.query.gatewayMac || "",
    ssidName: req.query.ssidName || "",
    radioId: req.query.radioId || "",
    site: req.query.site || "",
    redirectUrl: req.query.redirectUrl || "",
    vid: req.query.vid || "",
    t: req.query.t || ""
  };

  res.sendFile(__dirname + "/public/index.html");
});
app.listen(PORT, () => {
  console.log(`ONLINE PORTAL running on port ${PORT}`);
});
