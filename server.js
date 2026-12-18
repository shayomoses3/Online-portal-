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

  const safeClient = escapeHTML(JSON.stringify(client));

  res.send(`
    <!DOCTYPE html>
    <html lang="sw">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport"
        content="width=device-width, initial-scale=1">
      <title>ONLINE PORTAL</title>
    </head>
    <body>
      <h2>ONLINE PORTAL</h2>
      <p>Portal imepokea ombi la muunganisho.</p>
      <p>Hatua inayofuata ni kuchagua kifurushi.</p>
      <script type="application/json" id="omada-data">${safeClient}</script>
    </body>
    </html>
  `);
});

app.listen(PORT, () => {
  console.log(`ONLINE PORTAL running on port ${PORT}`);
});
