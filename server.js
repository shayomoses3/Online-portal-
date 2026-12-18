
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

  console.log("Omada Portal Request:", {
    clientMacReceived: Boolean(client.clientMac),
    clientIpReceived: Boolean(client.clientIp),
    apMacReceived: Boolean(client.apMac),
    ssidNameReceived: Boolean(client.ssidName),
    siteReceived: Boolean(client.site)
  });

  res.sendFile(
    path.join(__dirname, "public", "index.html"),
    (err) => {
      if (err) {
        console.error("Portal file error:", err);
        if (!res.headersSent) {
          res.status(500).send("ONLINE PORTAL: HTML file not found.");
        }
      }
    }
  );
});

app.listen(PORT, () => {
  console.log(`ONLINE PORTAL running on port ${PORT}`);
});
