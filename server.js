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

// CORS
app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (origin === "https://hoppscotch.io") {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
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

// HASH YA VOCHA
function hashVoucher(code) {
  return crypto
    .createHash("sha256")
    .update(code.trim().toUpperCase())
    .digest("hex");
}

// LOG ZA UHAKIKI WA VOCHA
app.use("/api/voucher/validate", (req, res, next) => {
  console.log("VOUCHER VALIDATION REQUEST:", {
    method: req.method,
    bodyReceived: Boolean(req.body),
    voucherReceived: Boolean(req.body?.voucher)
  });

  next();
});

// DATABASE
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

// HOME
app.get("/", (req, res) => {
  res.send("ONLINE PORTAL Backend is running.");
});

// HEALTH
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

// CREATE VOUCHER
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
    const code = crypto
      .randomBytes(5)
      .toString("hex")
      .toUpperCase();

    await pool.query(
      `INSERT INTO vouchers (code_hash, duration_minutes)
       VALUES ($1, $2)`,
      [hashVoucher(code), duration]
    );

    console.log("Voucher created successfully.");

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

// VALIDATE AND REDEEM VOUCHER
app.post("/api/voucher/validate", async (req, res) => {
  const code = String(req.body?.voucher || "").trim();

  if (!code) {
    return res.status(400).json({
      valid: false,
      message: "Weka vocha."
    });
  }

  try {
    const result = await pool.query(
      `UPDATE vouchers
       SET status = 'used',
           redeemed_at = NOW()
       WHERE code_hash = $1
         AND status = 'active'
       RETURNING duration_minutes`,
      [hashVoucher(code)]
    );

    if (result.rows.length === 0) {
      console.log("Voucher rejected: Invalid or already used.");

      return res.status(400).json({
        valid: false,
        message: "Vocha si sahihi au imeshatumika."
      });
    }

    const duration = result.rows[0].duration_minutes;

    console.log("Voucher redeemed successfully.");

    return res.json({
      valid: true,
      duration_minutes: duration,
      message: "Vocha imethibitishwa na imetumika."
    });

  } catch (err) {
    console.error("Voucher validation error:", err);

    return res.status(500).json({
      valid: false,
      message: "Hitilafu ya mfumo."
    });
  }
});

// OMADA PORTAL
app.get("/portal", (req, res) => {
  const portalData = {
    clientMac: req.query.clientMac || null,
    clientIp: req.query.clientIp || null,
    apMac: req.query.apMac || null,
    ssidName: req.query.ssidName || null,
    site: req.query.site || null,
    radioId: req.query.radioId || null,
    time: req.query.t || null,
    redirectUrl: req.query.redirectUrl || null
  };

  console.log("OMADA PORTAL CLIENT DETAILS:", portalData);

  res.sendFile(
    path.join(__dirname, "public", "index.html")
  );
});

// START SERVER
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
