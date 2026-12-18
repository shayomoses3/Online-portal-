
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

// External Portal endpoint
app.get("/portal", (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>ONLINE PORTAL</title>
    </head>
    <body>
      <h2>ONLINE PORTAL</h2>
      <p>Portal endpoint is ready.</p>
      <p>Omada connection parameters received:
      ${Object.keys(req.query).length}</p>
    </body>
    </html>
  `);
});

app.listen(PORT, () => {
  console.log(`ONLINE PORTAL running on port ${PORT}`);
});
