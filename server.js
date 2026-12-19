
const express = require("express");
const path = require("path");
const crypto = require("crypto");
const { Pool } = require("pg");

const app = express();
const PORT = process.env.PORT || 3000;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL
    ? { rejectUnauthorized: false }
    : false
});

// CORS - kuruhusu Hoppscotch
app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (origin === "https://hoppscotch.io") {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader(
      "Access-Control-Allow-Methods",
      "GET, POST, OPTIONS"
    );
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type, x-admin-key"
    );
  }

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

function hashVoucher(code) {
  return crypto.createHash("sha256")
    .update(code.trim().toUpperCase())
    .digest("hex");
}

// Kuandaa database
async function initializeDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS vouchers (
      id BIGSERIAL PRIMARY KEY,
      code_hash CHAR(64) UNIQUE NOT NULL,
      duration_minutes INTEGER NOT NULL,
      status VARCHAR(20) DEFAULT 'active',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      redeemed_at TIMESTAMPTZ
    )
  `);

  console.log("ONLINE PORTAL database ready.");
}

// Ukurasa wa mwanzo
app.get("/", (req, res) => {
  res.send("ONLINE PORTAL Backend is running.");
});

// Kuhakiki database
app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({
      status: "OK",
      database: "connected"
    });
  } catch (err) {
    console.error("Health error:", err);
    res.status(500).json({
      status: "ERROR",
      database: "disconnected"
    });
  }
});

// Kutengeneza vocha kupitia admin
app.post("/api/vouchers/create", async (req, res) => {
  const suppliedKey = req.headers["x-admin-key"];
  const adminKey = process.env.ADMIN_API_KEY;

  if (!adminKey || !suppliedKey || suppliedKey !== adminKey) {
    return res.status(401).json({
      error: "Unauthorized"
    });
  }

  const duration = Number(req.body.duration_minutes);

  if (
    !Number.isInteger(duration) ||
    duration < 1 ||
    duration > 10080
  ) {
    return res.status(400).json({
      error: "Invalid duration"
    });
  }

  try {
    const code = crypto.randomBytes(5)
      .toString("hex")
      .toUpperCase();

    await pool.query(
      `INSERT INTO vouchers (code_hash, duration_minutes)
       VALUES ($1, $2)`,
      [hashVoucher(code), duration]
    );

    res.json({
      success: true,
      voucher: code,
      duration_minutes: duration
    });
  } catch (err) {
    console.error("Voucher creation error:", err);

    res.status(500).json({
      error: "Could not create voucher"
    });
  }
});

// Kuhakiki vocha
app.post("/api/voucher/validate", async (req, res) => {
  const code = String(req.body.voucher || "").trim();

  if (!code) {
    return res.status(400).json({
      valid: false,
      message: "Weka vocha."
    });
  }

  try {
    const result = await pool.query(
      `SELECT duration_minutes FROM vouchers
       WHERE code_hash = $1 AND status = 'active'`,
      [hashVoucher(code)]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({
        valid: false,
        message: "Vocha si sahihi au imeshatumika."
      });
    }

    res.json({
      valid: true,
      duration_minutes: result.rows[0].duration_minutes,
      message: "Vocha imethibitishwa."
    });
  } catch (err) {
    console.error("Voucher validation error:", err);

    res.status(500).json({
      valid: false,
      message: "Hitilafu ya mfumo."
    });
  }
});

// Omada External Portal
app.get("/portal", (req, res) => {
  console.log("Omada Portal Request:", {
    clientMacReceived: Boolean(req.query.clientMac),
    clientIpReceived: Boolean(req.query.clientIp),
    apMacReceived: Boolean(req.query.apMac),
    ssidNameReceived: Boolean(req.query.ssidName),
    siteReceived: Boolean(req.query.site)
  });

  res.sendFile(
    path.join(__dirname, "public", "index.html")
  );
});

// Kuanzisha server
initializeDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`ONLINE PORTAL running on port ${PORT}`);
    });
  })
  .catch(err => {
    console.error("Database startup error:", err);
    process.exit(1);
  });
