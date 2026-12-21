const express = require("express");
const path = require("path");
const crypto = require("crypto");
const { Pool } = require("pg");

const app = express();
const PORT = process.env.PORT || 3000;

// DATABASE
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL
    ? { rejectUnauthorized: false }
    : false
});

// CORS - Hoppscotch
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

// KUSOMA JSON
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// KUFICHA VOCHA KWA HASH
function hashVoucher(code) {
  return crypto.createHash("sha256")
    .update(code.trim().toUpperCase())
    .digest("hex");
}

// UCHUNGUZI WA MAOMBI YA VOCHA
app.use("/api/voucher/validate", (req, res, next) => {
  console.log("VOUCHER VALIDATION REQUEST:", {
    method: req.method,
    bodyReceived: Boolean(req.body),
    voucherReceived: Boolean(req.body?.voucher)
  });

  next();
});

// KUANDAA DATABASE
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

// UKURASA WA MWANZO
app.get("/", (req, res) => {
  res.send("ONLINE PORTAL Backend is running.");
});

// KUHAKIKI DATABASE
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

// KUTENGENEZA VOCHA
app.post("/api/vouchers/create", async (req, res) => {
  const suppliedKey = req.headers["x-admin-key"];
  const adminKey = process.env.ADMIN_API_KEY;

  if (!adminKey || !suppliedKey || suppliedKey !== adminKey) {
    console.log("Voucher creation rejected: Unauthorized");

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
      `INSERT INTO vouchers
       (code_hash, duration_minutes)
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

// KUHAKIKI VOCHA
app.post("/api/voucher/validate", async (req, res) => {
  const code = String(req.body?.voucher || "").trim();

  if (!code) {
    console.log("Voucher validation failed: Empty voucher");

    return res.status(400).json({
      valid: false,
      message: "Weka vocha."
    });
  }

  try {
    const result = await pool.query(
      `SELECT duration_minutes
       FROM vouchers
       WHERE code_hash = $1
       AND status = 'active'`,
      [hashVoucher(code)]
    );

    if (result.rows.length === 0) {
      console.log("Voucher validation failed: Invalid or inactive");

      return res.status(400).json({
        valid: false,
        message: "Vocha si sahihi au imeshatumika."
      });
    }

    console.log("Voucher validation successful.");

    return res.json({
      valid: true,
      duration_minutes: result.rows[0].duration_minutes,
      message: "Vocha imethibitishwa."
    });

  } catch (err) {
    console.error("Voucher validation error:", err);

    return res.status(500).json({
      valid: false,
      message: "Hitilafu ya mfumo."
    });
  }
});

// OMADA EXTERNAL PORTAL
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

// KUANZISHA SERVER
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
