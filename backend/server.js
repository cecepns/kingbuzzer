const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'kingbuzzer_secret_jwt_key_2026';

// 1. MySQL Pool Setup
const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'kingbuzzer_db',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 15,
  queueLimit: 0,
});

// Test DB Connection & ensure schema upgrades
async function ensureSchemaUpgrades() {
  try {
    const [cols] = await pool.execute(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'services' AND COLUMN_NAME = 'show_on_home'`,
      [process.env.DB_NAME || 'kingbuzzer_db']
    );
    if (cols.length === 0) {
      await pool.execute(
        'ALTER TABLE services ADD COLUMN show_on_home TINYINT(1) NOT NULL DEFAULT 0 AFTER is_active'
      );
      await pool.execute(
        'UPDATE services SET show_on_home = 1 WHERE is_active = 1 LIMIT 12'
      );
      console.log('✅ Added show_on_home column to services table');
    }
  } catch (err) {
    console.error('⚠️ Schema upgrade check warning:', err.message);
  }
}

pool.getConnection()
  .then(async conn => {
    console.log('✅ Connected to MySQL database:', process.env.DB_NAME || 'kingbuzzer_db');
    conn.release();
    await ensureSchemaUpgrades();
  })
  .catch(err => {
    console.error('❌ Database connection failed:', err.message);
  });

// 2. Security & Core Middlewares
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

const allowedCorsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map(o => o.trim()).filter(Boolean)
  : null;

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || !allowedCorsOrigins) return cb(null, true);
      if (allowedCorsOrigins.includes(origin)) return cb(null, true);
      return cb(new Error('Origin tidak diizinkan oleh kebijakan CORS.'));
    },
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Upload directory setup: uploads-kingbuzzer
const uploadDirName = 'uploads-kingbuzzer';
const uploadDirPath = path.join(__dirname, '..', uploadDirName);
if (!fs.existsSync(uploadDirPath)) {
  fs.mkdirSync(uploadDirPath, { recursive: true });
}
app.use(
  '/uploads',
  express.static(uploadDirPath, {
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', 'inline');
    },
  })
);

// Multer Storage Configuration (Strict Extension + MIME Type Check)
const ALLOWED_UPLOAD_EXT = /^\.(jpeg|jpg|png|webp|pdf)$/;
const ALLOWED_UPLOAD_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirPath);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_UPLOAD_EXT.test(ext) ? ext : '.bin';
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `proof-${uniqueSuffix}${safeExt}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_UPLOAD_EXT.test(ext) && ALLOWED_UPLOAD_MIME.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Hanya file gambar (jpg, png, webp) atau PDF yang diperbolehkan!'));
    }
  },
});

// Simple In-Memory Sliding-Window Rate Limiter (Anti-Spam / Brute-Force)
function createRateLimiter({ windowMs, max, keyFn, message }) {
  const store = new Map();
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [k, hits] of store.entries()) {
      const fresh = hits.filter(t => now - t < windowMs);
      if (fresh.length === 0) store.delete(k);
      else store.set(k, fresh);
    }
  }, Math.min(windowMs, 60000));
  if (timer.unref) timer.unref();

  return (req, res, next) => {
    const key = keyFn ? keyFn(req) : req.ip || 'unknown';
    const now = Date.now();
    const hits = (store.get(key) || []).filter(t => now - t < windowMs);
    if (hits.length >= max) {
      return res.status(429).json({
        success: false,
        message: message || 'Terlalu banyak permintaan. Silakan coba beberapa saat lagi.',
      });
    }
    hits.push(now);
    store.set(key, hits);
    next();
  };
}

const registerLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Terlalu banyak percobaan registrasi dari IP ini. Coba lagi dalam 15 menit.',
});

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Terlalu banyak percobaan login. Silakan tunggu beberapa menit.',
});

const orderLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  keyFn: (req) => `order:${req.user?.id || req.ip}`,
  message: 'Terlalu banyak permintaan order dalam 1 menit. Harap tunggu sebentar.',
});

const depositLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 10,
  keyFn: (req) => `dep:${req.user?.id || req.ip}`,
  message: 'Terlalu banyak pembuatan tiket deposit. Harap tunggu sebentar.',
});

const trackLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: 'Terlalu banyak permintaan pelacakan order. Harap tunggu sebentar.',
});

const checkStatusLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 15,
  keyFn: (req) => `chk:${req.user?.id || req.ip}`,
  message: 'Terlalu sering mengecek status pesanan. Tunggu sebentar sebelum mencoba lagi.',
});

function maskApiKey(key) {
  if (!key || typeof key !== 'string') return '';
  const trimmed = key.trim();
  if (trimmed.length <= 4) return '••••';
  return '••••••••••••' + trimmed.slice(-4);
}

function sanitizeProviderError(msg) {
  return String(msg || 'Terjadi kesalahan koneksi ke provider.')
    .replace(/key=[^&\s]+/gi, 'key=***')
    .slice(0, 300);
}

function isSafeProviderUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    const host = u.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('169.254.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

// 3. Helper Functions & Settings Cache
async function getSetting(key, defaultValue = '') {
  try {
    const [rows] = await pool.execute('SELECT setting_value FROM settings WHERE setting_key = ?', [key]);
    if (rows.length > 0) return rows[0].setting_value;
    return defaultValue;
  } catch (err) {
    console.error('Error getSetting:', err.message);
    return defaultValue;
  }
}

async function getAllSettings() {
  const [rows] = await pool.execute('SELECT setting_key, setting_value FROM settings');
  const result = {};
  for (const r of rows) {
    result[r.setting_key] = r.setting_value;
  }
  return result;
}

// Calculate Selling Price IDR per 1,000 for a service
function calculateSellingRateIdr(rateUsd, customRateIdr, customMarkupPercent, usdToIdrRate, globalMarkupPercent) {
  if (customRateIdr !== null && customRateIdr !== undefined && Number(customRateIdr) > 0) {
    return Math.ceil(Number(customRateIdr));
  }
  const baseRateIdr = Number(rateUsd) * Number(usdToIdrRate);
  let markup = Number(globalMarkupPercent);
  if (customMarkupPercent !== null && customMarkupPercent !== undefined && !isNaN(customMarkupPercent)) {
    markup = Number(customMarkupPercent);
  }
  return Math.ceil(baseRateIdr * (1 + markup / 100));
}

// Shared JAP HTTP POST helper using native Node.js fetch
async function postJapForm(apiUrl, formData, timeoutMs = 30000) {
  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formData.toString(),
    signal: AbortSignal.timeout(timeoutMs),
  });

  const rawText = await response.text();
  let data;
  try {
    data = JSON.parse(rawText);
  } catch {
    throw new Error(`Respon provider bukan JSON valid (HTTP ${response.status}).`);
  }

  if (!response.ok) {
    throw new Error(data?.error ? String(data.error) : `HTTP ${response.status} dari provider.`);
  }

  return data;
}

// JAP Provider API Caller
async function callJapApi(action, params = {}, timeoutMs = 30000) {
  const apiUrl = await getSetting('jap_api_url', 'https://justanotherpanel.com/api/v2');
  const apiKey = await getSetting('jap_api_key', '');

  if (!apiKey) {
    throw new Error('API Key JAP belum diisi di Pengaturan Admin.');
  }
  if (!isSafeProviderUrl(apiUrl)) {
    throw new Error('URL API JAP tidak valid atau tidak diizinkan.');
  }

  const formData = new URLSearchParams();
  formData.append('key', apiKey);
  formData.append('action', action);
  for (const key in params) {
    if (params[key] !== undefined && params[key] !== null) {
      formData.append(key, params[key]);
    }
  }

  return postJapForm(apiUrl, formData, timeoutMs);
}

const ORDER_ACTIVE_STATUSES = new Set(['Pending', 'Processing', 'In Progress']);
const ORDER_STATUS_COOLDOWN_SEC = 60;

function normalizeTargetLink(raw) {
  return String(raw || '').trim().toLowerCase().replace(/\/+$/, '');
}

function mapJapStatus(provStatus) {
  const raw = String(provStatus || '').trim();
  const lower = raw.toLowerCase();
  if (lower === 'completed') return 'Completed';
  if (lower === 'in progress') return 'In Progress';
  if (lower === 'processing') return 'Processing';
  if (lower === 'pending') return 'Pending';
  if (lower === 'partial') return 'Partial';
  if (lower === 'canceled' || lower === 'cancelled') return 'Canceled';
  if (lower === 'error' || lower === 'fail' || lower === 'failed') return 'Error';
  return 'Processing';
}

// Atomically apply JAP order status + auto-refund for Canceled/Partial transitions
async function applyJapOrderStatusUpdate(orderId, info) {
  const provStatus = String(info?.status || '').trim() || 'Processing';
  const mappedStatus = mapJapStatus(provStatus);
  const nextStartCount = info?.start_count !== undefined && info?.start_count !== null ? String(info.start_count) : null;
  const nextRemains = info?.remains !== undefined && info?.remains !== null ? String(info.remains) : null;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.execute('SELECT * FROM orders WHERE id = ? FOR UPDATE', [orderId]);
    if (rows.length === 0) {
      await conn.rollback();
      return { updated: false, refundedAmount: 0, status: mappedStatus };
    }
    const order = rows[0];

    let refundedAmount = 0;
    const notYetRefunded = order.status !== 'Canceled' && order.status !== 'Partial';

    if (notYetRefunded && mappedStatus === 'Canceled') {
      refundedAmount = Math.max(0, Number(order.price_idr));
      if (refundedAmount > 0) {
        const [uRows] = await conn.execute('SELECT balance FROM users WHERE id = ? FOR UPDATE', [order.user_id]);
        if (uRows.length > 0) {
          const curBal = Number(uRows[0].balance);
          const newBal = curBal + refundedAmount;
          await conn.execute('UPDATE users SET balance = ? WHERE id = ?', [newBal, order.user_id]);
          await conn.execute(
            `INSERT INTO balance_mutations (user_id, type, amount, balance_before, balance_after, reference_type, reference_id, description)
             VALUES (?, 'credit', ?, ?, ?, 'refund', ?, ?)`,
            [order.user_id, refundedAmount, curBal, newBal, order.id, `Refund otomatis order ${order.order_code} dibatalkan oleh provider`]
          );
        }
      }
    } else if (notYetRefunded && mappedStatus === 'Partial') {
      const qty = Math.max(1, Number(order.quantity));
      const remainsNum = Math.max(0, Math.min(qty, parseInt(nextRemains || '0', 10) || 0));
      refundedAmount = Math.floor((remainsNum / qty) * Number(order.price_idr));
      if (refundedAmount > 0) {
        const [uRows] = await conn.execute('SELECT balance FROM users WHERE id = ? FOR UPDATE', [order.user_id]);
        if (uRows.length > 0) {
          const curBal = Number(uRows[0].balance);
          const newBal = curBal + refundedAmount;
          await conn.execute('UPDATE users SET balance = ? WHERE id = ?', [newBal, order.user_id]);
          await conn.execute(
            `INSERT INTO balance_mutations (user_id, type, amount, balance_before, balance_after, reference_type, reference_id, description)
             VALUES (?, 'credit', ?, ?, ?, 'refund', ?, ?)`,
            [order.user_id, refundedAmount, curBal, newBal, order.id, `Refund sisa (${remainsNum}) order ${order.order_code} status Partial`]
          );
        }
      }
    }

    await conn.execute(
      `UPDATE orders
       SET status = ?,
           provider_status = ?,
           start_count = COALESCE(?, start_count),
           remains = COALESCE(?, remains),
           updated_at = NOW()
       WHERE id = ?`,
      [mappedStatus, provStatus, nextStartCount, nextRemains, order.id]
    );

    await conn.commit();
    return { updated: true, refundedAmount, status: mappedStatus };
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    conn.release();
  }
}

// On-demand single order JAP status check with cooldown cache (no background polling needed)
async function syncSingleOrderWithJap(orderRow) {
  if (!ORDER_ACTIVE_STATUSES.has(orderRow.status)) {
    return {
      cached: true,
      cooldown_remaining: 0,
      refunded: false,
      message: `Pesanan sudah berstatus final (${orderRow.status}).`,
    };
  }

  if (!orderRow.provider_order_id || String(orderRow.provider_order_id).startsWith('SIM-')) {
    return {
      cached: true,
      cooldown_remaining: 0,
      refunded: false,
      message: 'Pesanan ini berjalan dalam mode simulasi lokal.',
    };
  }

  const secSinceUpdate = Number(orderRow.seconds_since_update ?? ORDER_STATUS_COOLDOWN_SEC);
  if (secSinceUpdate < ORDER_STATUS_COOLDOWN_SEC) {
    const remaining = Math.max(1, ORDER_STATUS_COOLDOWN_SEC - secSinceUpdate);
    return {
      cached: true,
      cooldown_remaining: remaining,
      refunded: false,
      message: `Status baru saja diperiksa. Bisa cek ulang ke provider dalam ${remaining} detik.`,
    };
  }

  const apiKey = await getSetting('jap_api_key', '');
  if (!apiKey || !apiKey.trim()) {
    return {
      cached: true,
      cooldown_remaining: 0,
      refunded: false,
      message: 'Koneksi API provider JAP belum dikonfigurasi.',
    };
  }

  const info = await callJapApi('status', { order: orderRow.provider_order_id }, 20000);
  if (!info || info.error) {
    const safeErr = sanitizeProviderError(info?.error ? String(info.error) : 'Respon provider tidak valid');
    throw new Error(safeErr);
  }

  const applied = await applyJapOrderStatusUpdate(orderRow.id, info);
  return {
    cached: false,
    cooldown_remaining: ORDER_STATUS_COOLDOWN_SEC,
    refunded: applied.refundedAmount > 0,
    refunded_amount: applied.refundedAmount,
    message:
      applied.refundedAmount > 0
        ? `Status diperbarui ke ${applied.status}. Refund Rp ${applied.refundedAmount.toLocaleString('id-ID')} masuk ke saldo.`
        : `Status pesanan berhasil diperbarui: ${applied.status}.`,
  };
}

// Authentication Middlewares (Always verify user exists & is active in DB)
const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Akses ditolak. Token autentikasi tidak valid.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const [users] = await pool.execute(
      'SELECT id, username, role, status FROM users WHERE id = ?',
      [decoded.id]
    );

    if (users.length === 0) {
      return res.status(401).json({ success: false, message: 'Akun tidak ditemukan. Silakan login kembali.' });
    }

    const dbUser = users[0];
    if (dbUser.status === 'suspended') {
      return res.status(403).json({ success: false, message: 'Akun Anda sedang ditangguhkan. Hubungi Customer Support.' });
    }

    req.user = { id: dbUser.id, username: dbUser.username, role: dbUser.role };
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Sesi kedaluwarsa atau token tidak valid. Silakan login kembali.' });
  }
};

const verifyAdmin = (req, res, next) => {
  verifyToken(req, res, () => {
    if (req.user && req.user.role === 'admin') {
      next();
    } else {
      return res.status(403).json({ success: false, message: 'Akses terlarang. Hanya admin yang dapat mengakses.' });
    }
  });
};

// ==========================================
// 4. AUTH & PROFILE ROUTES
// ==========================================

// Register (Strict Validation + Rate Limited + Safe Defaults)
app.post('/api/auth/register', registerLimiter, async (req, res) => {
  try {
    const { name, username, email, password, phone } = req.body;

    if (!name || !username || !email || !password) {
      return res.status(400).json({ success: false, message: 'Nama, username, email, dan password wajib diisi!' });
    }

    const cleanName = String(name).trim();
    const cleanUsername = String(username).trim();
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanPhone = phone ? String(phone).trim() : '';
    const cleanPassword = String(password);

    if (cleanName.length < 2 || cleanName.length > 80) {
      return res.status(400).json({ success: false, message: 'Nama lengkap harus antara 2 hingga 80 karakter.' });
    }

    if (!/^[a-zA-Z0-9_]{3,30}$/.test(cleanUsername)) {
      return res.status(400).json({
        success: false,
        message: 'Username hanya boleh berisi huruf, angka, dan garis bawah (3-30 karakter).',
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 100) {
      return res.status(400).json({ success: false, message: 'Format alamat email tidak valid.' });
    }

    if (cleanPhone && !/^[0-9+\-\s()]{6,25}$/.test(cleanPhone)) {
      return res.status(400).json({ success: false, message: 'Format nomor WhatsApp tidak valid.' });
    }

    if (cleanPassword.length < 6 || cleanPassword.length > 72) {
      return res.status(400).json({ success: false, message: 'Kata sandi harus terdiri dari 6 hingga 72 karakter.' });
    }

    // Check unique username & email
    const [existing] = await pool.execute(
      'SELECT id, username, email FROM users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)',
      [cleanUsername, cleanEmail]
    );
    if (existing.length > 0) {
      const match = existing[0];
      if (match.username.toLowerCase() === cleanUsername.toLowerCase()) {
        return res.status(400).json({ success: false, message: 'Username sudah digunakan, silakan pilih yang lain.' });
      }
      return res.status(400).json({ success: false, message: 'Email sudah terdaftar, silakan gunakan email lain.' });
    }

    const hashedPassword = await bcrypt.hash(cleanPassword, 10);
    const [result] = await pool.execute(
      'INSERT INTO users (name, username, email, password, phone, balance, role, status) VALUES (?, ?, ?, ?, ?, 0.00, "user", "active")',
      [cleanName, cleanUsername, cleanEmail, hashedPassword, cleanPhone]
    );

    const token = jwt.sign(
      { id: result.insertId, username: cleanUsername, role: 'user' },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      success: true,
      message: 'Registrasi berhasil! Selamat datang di KingBuzzer.',
      token,
      user: {
        id: result.insertId,
        name: cleanName,
        username: cleanUsername,
        email: cleanEmail,
        phone: cleanPhone,
        balance: 0,
        role: 'user',
      },
    });
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ success: false, message: 'Username atau email sudah terdaftar.' });
    }
    console.error('Register error:', err);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server saat registrasi.' });
  }
});

// Login (Rate Limited)
app.post('/api/auth/login', loginLimiter, async (req, res) => {
  try {
    const { usernameOrEmail, password } = req.body;

    if (!usernameOrEmail || !password) {
      return res.status(400).json({ success: false, message: 'Username/email dan password wajib diisi!' });
    }

    const identifier = String(usernameOrEmail).trim();
    const [users] = await pool.execute(
      'SELECT * FROM users WHERE username = ? OR LOWER(email) = LOWER(?)',
      [identifier, identifier]
    );

    if (users.length === 0) {
      return res.status(401).json({ success: false, message: 'Username atau email tidak terdaftar.' });
    }

    const user = users[0];
    if (user.status === 'suspended') {
      return res.status(403).json({ success: false, message: 'Akun Anda sedang ditangguhkan. Hubungi Customer Support.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Password yang Anda masukkan salah.' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      message: 'Login berhasil!',
      token,
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        phone: user.phone,
        balance: Number(user.balance),
        role: user.role,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server saat login.' });
  }
});

// Profile
app.get('/api/auth/profile', verifyToken, async (req, res) => {
  try {
    const [users] = await pool.execute(
      'SELECT id, name, username, email, phone, balance, role, status, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }

    const user = users[0];
    // Stats for customer
    const [orderStats] = await pool.execute(
      'SELECT COUNT(*) as total_orders, COALESCE(SUM(price_idr), 0) as total_spent FROM orders WHERE user_id = ?',
      [req.user.id]
    );

    res.json({
      success: true,
      data: {
        ...user,
        balance: Number(user.balance),
        total_orders: orderStats[0].total_orders,
        total_spent: Number(orderStats[0].total_spent),
      },
    });
  } catch (err) {
    console.error('Profile error:', err);
    res.status(500).json({ success: false, message: 'Gagal mengambil data profil.' });
  }
});

// Update Profile
app.put('/api/auth/profile', verifyToken, async (req, res) => {
  try {
    const { name, username, email, phone, oldPassword, newPassword } = req.body;

    const [users] = await pool.execute('SELECT * FROM users WHERE id = ?', [req.user.id]);
    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }
    const user = users[0];

    const cleanName = name !== undefined ? String(name).trim() : user.name;
    if (cleanName.length < 2 || cleanName.length > 80) {
      return res.status(400).json({ success: false, message: 'Nama lengkap harus antara 2 hingga 80 karakter.' });
    }

    const cleanUsername = username !== undefined ? String(username).trim() : user.username;
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(cleanUsername)) {
      return res.status(400).json({
        success: false,
        message: 'Username harus 3–30 karakter (hanya huruf, angka, dan underscore).',
      });
    }

    const cleanEmail = email !== undefined ? String(email).trim().toLowerCase() : user.email;
    if (cleanEmail.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'Format email tidak valid.' });
    }

    const cleanPhone = phone !== undefined ? String(phone).trim() : (user.phone || '');
    if (cleanPhone && !/^[0-9+\-\s()]{6,25}$/.test(cleanPhone)) {
      return res.status(400).json({ success: false, message: 'Format nomor WhatsApp tidak valid.' });
    }

    if (cleanUsername.toLowerCase() !== String(user.username).toLowerCase()) {
      const [dupUser] = await pool.execute('SELECT id FROM users WHERE username = ? AND id != ?', [cleanUsername, req.user.id]);
      if (dupUser.length > 0) {
        return res.status(400).json({ success: false, message: 'Username sudah digunakan oleh akun lain.' });
      }
    }

    if (cleanEmail !== String(user.email).toLowerCase()) {
      const [dupEmail] = await pool.execute('SELECT id FROM users WHERE email = ? AND id != ?', [cleanEmail, req.user.id]);
      if (dupEmail.length > 0) {
        return res.status(400).json({ success: false, message: 'Email sudah digunakan oleh akun lain.' });
      }
    }

    let query = 'UPDATE users SET name = ?, username = ?, email = ?, phone = ?';
    const params = [cleanName, cleanUsername, cleanEmail, cleanPhone];

    if (newPassword) {
      if (!oldPassword) {
        return res.status(400).json({ success: false, message: 'Password lama wajib diisi untuk mengganti password baru!' });
      }
      const cleanNewPass = String(newPassword);
      if (cleanNewPass.length < 6 || cleanNewPass.length > 72) {
        return res.status(400).json({ success: false, message: 'Password baru harus antara 6 hingga 72 karakter.' });
      }
      const isMatch = await bcrypt.compare(oldPassword, user.password);
      if (!isMatch) {
        return res.status(400).json({ success: false, message: 'Password lama tidak cocok!' });
      }
      const hashedNew = await bcrypt.hash(cleanNewPass, 10);
      query += ', password = ?';
      params.push(hashedNew);
    }

    query += ' WHERE id = ?';
    params.push(req.user.id);

    await pool.execute(query, params);

    const [updatedRows] = await pool.execute(
      'SELECT id, name, username, email, phone, role, balance, status, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    const updatedUser = updatedRows[0]
      ? { ...updatedRows[0], balance: Number(updatedRows[0].balance) }
      : null;

    res.json({ success: true, message: 'Profil berhasil diperbarui!', data: updatedUser });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ success: false, message: 'Username atau email sudah digunakan oleh akun lain.' });
    }
    console.error('Update profile error:', err);
    res.status(500).json({ success: false, message: 'Gagal memperbarui profil.' });
  }
});

// ==========================================
// 5. PUBLIC ROUTES
// ==========================================

// Public Settings
app.get('/api/public/settings', async (req, res) => {
  try {
    const settings = await getAllSettings();
    let bankAccounts = [];
    try {
      bankAccounts = JSON.parse(settings.bank_accounts || '[]');
    } catch (e) {
      bankAccounts = [];
    }

    res.json({
      success: true,
      data: {
        site_name: settings.site_name || 'KingBuzzer',
        site_tagline: settings.site_tagline || 'Pusat Layanan Social Media Panel #1',
        site_announcement: settings.site_announcement || '',
        contact_whatsapp: (settings.contact_whatsapp && settings.contact_whatsapp.trim()) || '082214094779',
        contact_telegram: settings.contact_telegram || '',
        contact_email: settings.contact_email || '',
        min_deposit: Number(settings.min_deposit || 10000),
        bank_accounts: bankAccounts,
      },
    });
  } catch (err) {
    console.error('Public settings error:', err);
    res.status(500).json({ success: false, message: 'Gagal memuat pengaturan situs.' });
  }
});

// Public Stats (Landing page counters)
app.get('/api/public/stats', async (req, res) => {
  try {
    const [userCount] = await pool.execute('SELECT COUNT(*) as count FROM users');
    const [orderCount] = await pool.execute('SELECT COUNT(*) as count FROM orders');
    const [serviceCount] = await pool.execute('SELECT COUNT(*) as count FROM services WHERE is_active = 1');

    res.json({
      success: true,
      data: {
        total_users: userCount[0].count + 2850, // Base marketing proof boost
        total_orders: orderCount[0].count + 48200,
        total_services: serviceCount[0].count,
        uptime_percent: 99.9,
      },
    });
  } catch (err) {
    console.error('Public stats error:', err);
    res.status(500).json({ success: false, message: 'Gagal memuat statistik.' });
  }
});

// Public Categories
app.get('/api/public/categories', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT DISTINCT category FROM services WHERE is_active = 1 ORDER BY category ASC'
    );
    const categories = rows.map(r => r.category);
    res.json({ success: true, data: categories });
  } catch (err) {
    console.error('Public categories error:', err);
    res.status(500).json({ success: false, message: 'Gagal memuat kategori.' });
  }
});

// Public Services Catalog with Pagination & Filter
app.get('/api/public/services', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, Math.min(200, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;
    const search = req.query.search ? req.query.search.trim() : '';
    const category = req.query.category ? req.query.category.trim() : '';
    const homeOnly = req.query.home === '1' || req.query.home === 'true';
    const sortBy = req.query.sortBy || 'id';
    const sortOrder = req.query.sortOrder === 'DESC' ? 'DESC' : 'ASC';

    const settings = await getAllSettings();
    const usdToIdrRate = Number(settings.usd_to_idr_rate || 16000);
    const globalMarkupPercent = Number(settings.global_markup_percent || 25);

    let whereClause = 'WHERE is_active = 1';
    const whereParams = [];

    if (homeOnly) {
      whereClause += ' AND show_on_home = 1';
    }

    if (search) {
      whereClause += ' AND (name LIKE ? OR category LIKE ? OR provider_service_id LIKE ?)';
      whereParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (category) {
      whereClause += ' AND category = ?';
      whereParams.push(category);
    }

    // Count Total
    const [countRows] = await pool.execute(
      `SELECT COUNT(*) as total FROM services ${whereClause}`,
      whereParams
    );
    const total = countRows[0].total;
    const totalPages = Math.ceil(total / limit);

    // Allowed sort columns
    const allowedSort = ['id', 'name', 'category', 'min_quantity', 'max_quantity'];
    const sortField = allowedSort.includes(sortBy) ? sortBy : 'id';

    // Fetch Items
    const [items] = await pool.execute(
      `SELECT id, provider_service_id, category, name, type, rate_usd, min_quantity, max_quantity, refill, cancel, custom_rate_idr, custom_markup_percent, description 
       FROM services 
       ${whereClause} 
       ORDER BY ${sortField} ${sortOrder} 
       LIMIT ? OFFSET ?`,
      [...whereParams, String(limit), String(offset)]
    );

    const formattedData = items.map(item => {
      const pricePer1kIdr = calculateSellingRateIdr(
        item.rate_usd,
        item.custom_rate_idr,
        item.custom_markup_percent,
        usdToIdrRate,
        globalMarkupPercent
      );
      return {
        id: item.id,
        provider_service_id: item.provider_service_id,
        category: item.category,
        name: item.name,
        type: item.type,
        min_quantity: item.min_quantity,
        max_quantity: item.max_quantity,
        refill: Boolean(item.refill),
        cancel: Boolean(item.cancel),
        price_per_1000: pricePer1kIdr,
        description: item.description,
      };
    });

    res.json({
      success: true,
      data: formattedData,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    console.error('Public services error:', err);
    res.status(500).json({ success: false, message: 'Gagal mengambil daftar layanan.' });
  }
});

// Track Order Publicly (No login required, only by unique order_code + rate limited)
app.get('/api/public/track-order/:code', trackLimiter, async (req, res) => {
  try {
    const code = req.params.code ? req.params.code.trim() : '';
    if (!code || code.length > 50) {
      return res.status(400).json({ success: false, message: 'Nomor Order / Kode Pesanan wajib diisi.' });
    }

    const [rows] = await pool.execute(
      `SELECT o.order_code, o.quantity, o.price_idr, o.start_count, o.remains, o.status, o.created_at, 
              s.name as service_name, s.category, s.refill
       FROM orders o
       JOIN services s ON o.service_id = s.id
       WHERE o.order_code = ?`,
      [code]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pesanan dengan kode tersebut tidak ditemukan.' });
    }

    const order = rows[0];
    res.json({
      success: true,
      data: {
        order_code: order.order_code,
        service_name: order.service_name,
        category: order.category,
        quantity: order.quantity,
        price_idr: Number(order.price_idr),
        start_count: order.start_count,
        remains: order.remains,
        status: order.status,
        refill: Boolean(order.refill),
        created_at: order.created_at,
      },
    });
  } catch (err) {
    console.error('Track order error:', err);
    res.status(500).json({ success: false, message: 'Gagal mencari status pesanan.' });
  }
});

// Public On-Demand Status Refresh (Cooldown cached per order + rate limited)
app.post('/api/public/track-order/:code/check-status', trackLimiter, async (req, res) => {
  try {
    const code = req.params.code ? req.params.code.trim() : '';
    if (!code || code.length > 50) {
      return res.status(400).json({ success: false, message: 'Kode pesanan tidak valid.' });
    }

    const [rows] = await pool.execute(
      `SELECT o.*, TIMESTAMPDIFF(SECOND, o.updated_at, NOW()) AS seconds_since_update
       FROM orders o
       WHERE o.order_code = ?`,
      [code]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pesanan dengan kode tersebut tidak ditemukan.' });
    }

    const syncResult = await syncSingleOrderWithJap(rows[0]);

    const [freshRows] = await pool.execute(
      `SELECT o.order_code, o.quantity, o.price_idr, o.start_count, o.remains, o.status, o.created_at,
              s.name as service_name, s.category, s.refill
       FROM orders o
       JOIN services s ON o.service_id = s.id
       WHERE o.order_code = ?`,
      [code]
    );
    const order = freshRows[0];

    res.json({
      success: true,
      ...syncResult,
      data: {
        order_code: order.order_code,
        service_name: order.service_name,
        category: order.category,
        quantity: order.quantity,
        price_idr: Number(order.price_idr),
        start_count: order.start_count,
        remains: order.remains,
        status: order.status,
        refill: Boolean(order.refill),
        created_at: order.created_at,
      },
    });
  } catch (err) {
    console.error('Public check status error:', err.message);
    res.status(502).json({ success: false, message: 'Gagal memeriksa status ke provider saat ini. Coba lagi nanti.' });
  }
});

// ==========================================
// 6. CUSTOMER ORDER ROUTES
// ==========================================

// Get Customer Orders
app.get('/api/orders', verifyToken, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;
    const search = req.query.search ? req.query.search.trim() : '';
    const status = req.query.status ? req.query.status.trim() : '';

    let whereClause = 'WHERE o.user_id = ?';
    const whereParams = [req.user.id];

    if (search) {
      whereClause += ' AND (o.order_code LIKE ? OR o.target_link LIKE ? OR s.name LIKE ?)';
      whereParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (status && status !== 'All') {
      whereClause += ' AND o.status = ?';
      whereParams.push(status);
    }

    const [countRows] = await pool.execute(
      `SELECT COUNT(*) as total FROM orders o JOIN services s ON o.service_id = s.id ${whereClause}`,
      whereParams
    );
    const total = countRows[0].total;
    const totalPages = Math.ceil(total / limit);

    const [orders] = await pool.execute(
      `SELECT o.*, s.name as service_name, s.category, s.refill as service_refill
       FROM orders o 
       JOIN services s ON o.service_id = s.id 
       ${whereClause} 
       ORDER BY o.id DESC 
       LIMIT ? OFFSET ?`,
      [...whereParams, String(limit), String(offset)]
    );

    res.json({
      success: true,
      data: orders.map(o => ({
        ...o,
        service_refill: Boolean(o.service_refill),
        price_idr: Number(o.price_idr),
        rate_idr_per_1k: Number(o.rate_idr_per_1k),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    console.error('Customer orders error:', err);
    res.status(500).json({ success: false, message: 'Gagal memuat riwayat pesanan.' });
  }
});

// Create New Order (Rate limited + Strict Integer & Price Guards + Row Lock)
app.post('/api/orders', verifyToken, orderLimiter, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { service_id, target_link, quantity } = req.body;

    if (!service_id || !target_link || quantity === undefined || quantity === null || quantity === '') {
      return res.status(400).json({ success: false, message: 'Layanan, link target, dan jumlah pesanan wajib diisi.' });
    }

    const cleanTarget = String(target_link).trim();
    if (cleanTarget.length < 3 || cleanTarget.length > 500) {
      return res.status(400).json({ success: false, message: 'Link target atau username harus antara 3 hingga 500 karakter.' });
    }

    if (!/^\d+$/.test(String(quantity).trim())) {
      return res.status(400).json({ success: false, message: 'Jumlah pesanan harus berupa bilangan bulat positif.' });
    }
    const qty = Number(String(quantity).trim());
    if (!Number.isSafeInteger(qty) || qty <= 0) {
      return res.status(400).json({ success: false, message: 'Jumlah pesanan tidak valid.' });
    }

    // Get service details
    const [services] = await conn.execute('SELECT * FROM services WHERE id = ? AND is_active = 1', [service_id]);
    if (services.length === 0) {
      return res.status(404).json({ success: false, message: 'Layanan tidak ditemukan atau sedang tidak aktif.' });
    }
    const service = services[0];

    // Check min & max limits
    if (qty < service.min_quantity) {
      return res.status(400).json({
        success: false,
        message: `Jumlah pesanan minimal untuk layanan ini adalah ${service.min_quantity.toLocaleString('id-ID')}.`,
      });
    }
    if (qty > service.max_quantity) {
      return res.status(400).json({
        success: false,
        message: `Jumlah pesanan maksimal untuk layanan ini adalah ${service.max_quantity.toLocaleString('id-ID')}.`,
      });
    }

    // Calculate Price IDR (guard against 0/negative prices)
    const settings = await getAllSettings();
    const usdToIdrRate = Math.max(1, Number(settings.usd_to_idr_rate || 16000));
    const globalMarkupPercent = Math.max(0, Number(settings.global_markup_percent || 25));
    const ratePer1kIdr = calculateSellingRateIdr(
      service.rate_usd,
      service.custom_rate_idr,
      service.custom_markup_percent,
      usdToIdrRate,
      globalMarkupPercent
    );

    if (!Number.isFinite(ratePer1kIdr) || ratePer1kIdr <= 0) {
      return res.status(400).json({ success: false, message: 'Harga layanan sedang tidak valid. Hubungi admin.' });
    }

    const totalPriceIdr = Math.max(1, Math.ceil((ratePer1kIdr / 1000) * qty));
    if (!Number.isSafeInteger(totalPriceIdr) || totalPriceIdr > 1000000000) {
      return res.status(400).json({ success: false, message: 'Total biaya pesanan melebihi batas transaksi.' });
    }
    const costUsd = Number(((Number(service.rate_usd) / 1000) * qty).toFixed(4));

    await conn.beginTransaction();

    // Check User Balance & Active Status with Row Lock
    const [userRows] = await conn.execute('SELECT balance, status FROM users WHERE id = ? FOR UPDATE', [req.user.id]);
    if (userRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }
    if (userRows[0].status === 'suspended') {
      await conn.rollback();
      return res.status(403).json({ success: false, message: 'Akun Anda sedang ditangguhkan.' });
    }

    // Prevent ordering the same service + target link while an order is still active
    const [activeSameService] = await conn.execute(
      `SELECT id, order_code, target_link, status
       FROM orders
       WHERE user_id = ? AND service_id = ? AND status IN ('Pending', 'Processing', 'In Progress')`,
      [req.user.id, service.id]
    );
    const normalizedTarget = normalizeTargetLink(cleanTarget);
    const duplicateActive = activeSameService.find(
      (o) => normalizeTargetLink(o.target_link) === normalizedTarget
    );
    if (duplicateActive) {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: `Pesanan ${duplicateActive.order_code} untuk layanan dan target link ini masih berstatus ${duplicateActive.status}. Tunggu hingga pesanan selesai sebelum order ulang.`,
      });
    }

    const currentBalance = Number(userRows[0].balance);
    if (currentBalance < totalPriceIdr) {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: `Saldo tidak mencukupi! Total biaya: Rp ${totalPriceIdr.toLocaleString('id-ID')}, Saldo Anda: Rp ${currentBalance.toLocaleString('id-ID')}. Silakan lakukan Top Up.`,
      });
    }

    const newBalance = currentBalance - totalPriceIdr;

    // Deduct user balance
    await conn.execute('UPDATE users SET balance = ? WHERE id = ?', [newBalance, req.user.id]);

    // Generate Order Code KB-YYYYMMDD-XXXX
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderCode = `KB-${dateStr}-${randSuffix}`;

    // Insert Order
    const [insertResult] = await conn.execute(
      `INSERT INTO orders (order_code, user_id, service_id, target_link, quantity, price_idr, rate_idr_per_1k, cost_usd, status, start_count, remains)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending', '0', ?)`,
      [orderCode, req.user.id, service.id, cleanTarget, qty, totalPriceIdr, ratePer1kIdr, costUsd, String(qty)]
    );
    const orderId = insertResult.insertId;

    // Record Balance Mutation
    await conn.execute(
      `INSERT INTO balance_mutations (user_id, type, amount, balance_before, balance_after, reference_type, reference_id, description)
       VALUES (?, 'debit', ?, ?, ?, 'order', ?, ?)`,
      [req.user.id, totalPriceIdr, currentBalance, newBalance, orderId, `Pemesanan ${orderCode} - ${service.name.slice(0, 120)}`]
    );

    await conn.commit();

    // Attempt provider dispatch to JAP
    let providerOrderId = null;
    let providerStatus = null;
    let orderStatus = 'Pending';
    let errorMessage = null;

    try {
      const japApiKey = settings.jap_api_key;
      if (japApiKey && japApiKey.trim().length > 0) {
        const japResponse = await callJapApi('add', {
          service: service.provider_service_id,
          link: cleanTarget,
          quantity: qty,
        });

        if (japResponse && japResponse.order) {
          providerOrderId = String(japResponse.order);
          orderStatus = 'In Progress';
          providerStatus = 'In Progress';
        } else if (japResponse && japResponse.error) {
          errorMessage = sanitizeProviderError(typeof japResponse.error === 'string' ? japResponse.error : JSON.stringify(japResponse.error));
        }
      } else {
        // Simulated / Queue mode when key not configured yet
        orderStatus = 'In Progress';
        providerOrderId = 'SIM-' + Date.now();
      }

      await pool.execute(
        'UPDATE orders SET provider_order_id = ?, status = ?, provider_status = ?, error_message = ? WHERE id = ?',
        [providerOrderId, orderStatus, providerStatus, errorMessage, orderId]
      );
    } catch (providerErr) {
      const safeErr = sanitizeProviderError(providerErr.message);
      console.error('Provider dispatch error:', safeErr);
      await pool.execute(
        'UPDATE orders SET error_message = ? WHERE id = ?',
        [`Gagal terhubung ke provider: ${safeErr}`, orderId]
      );
    }

    res.status(201).json({
      success: true,
      message: 'Pesanan berhasil dibuat dan sedang diproses!',
      data: {
        order_id: orderId,
        order_code: orderCode,
        price_idr: totalPriceIdr,
        remaining_balance: newBalance,
      },
    });
  } catch (err) {
    await conn.rollback();
    console.error('Create order error:', err);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan sistem saat membuat pesanan.' });
  } finally {
    conn.release();
  }
});

// Refill Order Request
app.post('/api/orders/:id/refill', verifyToken, async (req, res) => {
  try {
    const [orders] = await pool.execute(
      `SELECT o.*, s.refill as service_refill, s.provider_service_id 
       FROM orders o 
       JOIN services s ON o.service_id = s.id 
       WHERE o.id = ? AND o.user_id = ?`,
      [req.params.id, req.user.id]
    );

    if (orders.length === 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }

    const order = orders[0];
    if (!order.service_refill) {
      return res.status(400).json({ success: false, message: 'Layanan ini tidak mendukung fitur refill (garansi).' });
    }

    if (order.status !== 'Completed' && order.status !== 'Partial') {
      return res.status(400).json({ success: false, message: 'Refill hanya bisa diajukan untuk pesanan yang sudah selesai.' });
    }

    if (order.refill_status) {
      return res.status(400).json({ success: false, message: 'Permintaan refill untuk pesanan ini sudah diajukan sebelumnya.' });
    }

    const settings = await getAllSettings();
    if (settings.jap_api_key && order.provider_order_id) {
      try {
        const refillRes = await callJapApi('refill', { order: order.provider_order_id });
        const refillId = refillRes.refill || 'Submitted';
        await pool.execute('UPDATE orders SET refill_status = ? WHERE id = ?', [String(refillId), order.id]);
      } catch (e) {
        console.error('JAP Refill error:', e.message);
      }
    } else {
      await pool.execute('UPDATE orders SET refill_status = "Refill Requested" WHERE id = ?', [order.id]);
    }

    res.json({ success: true, message: 'Permintaan refill berhasil diajukan!' });
  } catch (err) {
    console.error('Refill error:', err);
    res.status(500).json({ success: false, message: 'Gagal mengajukan refill.' });
  }
});

// Customer On-Demand Order Status Check (Cooldown cached 60s + rate limited + atomic refund)
app.post('/api/orders/:id/check-status', verifyToken, checkStatusLimiter, async (req, res) => {
  try {
    const orderId = Number(req.params.id);
    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({ success: false, message: 'ID pesanan tidak valid.' });
    }

    const [orders] = await pool.execute(
      `SELECT o.*, TIMESTAMPDIFF(SECOND, o.updated_at, NOW()) AS seconds_since_update
       FROM orders o
       WHERE o.id = ? AND o.user_id = ?`,
      [orderId, req.user.id]
    );

    if (orders.length === 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }

    const syncResult = await syncSingleOrderWithJap(orders[0]);

    const [freshRows] = await pool.execute(
      `SELECT o.*, s.name as service_name, s.category, s.refill as service_refill
       FROM orders o
       JOIN services s ON o.service_id = s.id
       WHERE o.id = ? AND o.user_id = ?`,
      [orderId, req.user.id]
    );
    const o = freshRows[0];

    res.json({
      success: true,
      ...syncResult,
      data: o
        ? {
            ...o,
            service_refill: Boolean(o.service_refill),
            price_idr: Number(o.price_idr),
            rate_idr_per_1k: Number(o.rate_idr_per_1k),
          }
        : null,
    });
  } catch (err) {
    console.error('Customer check status error:', err.message);
    res.status(502).json({ success: false, message: 'Gagal memeriksa status ke provider saat ini. Silakan coba lagi nanti.' });
  }
});

// ==========================================
// 7. CUSTOMER DEPOSIT / TOP UP ROUTES
// ==========================================

// Get Deposits
app.get('/api/deposits', verifyToken, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;
    const status = req.query.status ? req.query.status.trim() : '';

    let whereClause = 'WHERE user_id = ?';
    const whereParams = [req.user.id];

    if (status && status !== 'All') {
      whereClause += ' AND status = ?';
      whereParams.push(status);
    }

    const [countRows] = await pool.execute(
      `SELECT COUNT(*) as total FROM deposits ${whereClause}`,
      whereParams
    );
    const total = countRows[0].total;
    const totalPages = Math.ceil(total / limit);

    const [deposits] = await pool.execute(
      `SELECT * FROM deposits ${whereClause} ORDER BY id DESC LIMIT ? OFFSET ?`,
      [...whereParams, String(limit), String(offset)]
    );

    res.json({
      success: true,
      data: deposits.map(d => ({
        ...d,
        amount: Number(d.amount),
        total_transfer: Number(d.total_transfer),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    console.error('Customer deposits error:', err);
    res.status(500).json({ success: false, message: 'Gagal memuat riwayat deposit.' });
  }
});

// Create Deposit Request (Rate limited + Pending limit + Amount & Method Validation)
app.post('/api/deposits', verifyToken, depositLimiter, async (req, res) => {
  try {
    const { amount, payment_method } = req.body;
    const minDep = Number(await getSetting('min_deposit', '10000'));

    if (amount === undefined || amount === null || !/^\d+$/.test(String(amount).trim())) {
      return res.status(400).json({
        success: false,
        message: 'Nominal deposit harus berupa angka bulat valid.',
      });
    }

    const numAmount = Number(String(amount).trim());
    if (!Number.isSafeInteger(numAmount) || numAmount < minDep || numAmount > 100000000) {
      return res.status(400).json({
        success: false,
        message: `Nominal deposit harus antara Rp ${minDep.toLocaleString('id-ID')} hingga Rp 100.000.000.`,
      });
    }

    const cleanMethod = payment_method ? String(payment_method).trim() : '';
    if (!cleanMethod || cleanMethod.length > 50) {
      return res.status(400).json({ success: false, message: 'Pilih metode pembayaran deposit yang valid.' });
    }

    // Validate against configured bank accounts if present
    const rawBanks = await getSetting('bank_accounts', '[]');
    try {
      const banks = JSON.parse(rawBanks || '[]');
      if (Array.isArray(banks) && banks.length > 0) {
        const matched = banks.some((b) => String(b.bank || '').trim().toLowerCase() === cleanMethod.toLowerCase());
        if (!matched) {
          return res.status(400).json({ success: false, message: 'Metode pembayaran tidak tersedia.' });
        }
      }
    } catch {
      // ignore malformed JSON fallback
    }

    // Prevent spam of open pending deposit tickets
    const [pendingRows] = await pool.execute(
      'SELECT COUNT(*) as cnt FROM deposits WHERE user_id = ? AND status = "pending"',
      [req.user.id]
    );
    if (Number(pendingRows[0]?.cnt || 0) >= 3) {
      return res.status(400).json({
        success: false,
        message: 'Anda masih memiliki 3 tiket deposit menunggu verifikasi. Selesaikan atau tunggu konfirmasi admin terlebih dahulu.',
      });
    }

    // Unique 3-digit code for bank transfer verification
    const uniqueCode = Math.floor(100 + Math.random() * 899);
    const totalTransfer = numAmount + uniqueCode;

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randSuffix = Math.floor(1000 + Math.random() * 9000);
    const depositCode = `DEP-${dateStr}-${randSuffix}`;

    const [result] = await pool.execute(
      `INSERT INTO deposits (deposit_code, user_id, amount, unique_code, total_transfer, payment_method, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`,
      [depositCode, req.user.id, numAmount, uniqueCode, totalTransfer, cleanMethod, `Menunggu pembayaran via ${cleanMethod}`]
    );

    res.status(201).json({
      success: true,
      message: 'Tiket deposit berhasil dibuat! Silakan transfer sesuai nominal yang tertera.',
      data: {
        id: result.insertId,
        deposit_code: depositCode,
        amount: numAmount,
        unique_code: uniqueCode,
        total_transfer: totalTransfer,
        payment_method: cleanMethod,
      },
    });
  } catch (err) {
    console.error('Create deposit error:', err);
    res.status(500).json({ success: false, message: 'Gagal membuat tiket deposit.' });
  }
});

// Upload Payment Proof for Deposit (Only when status is pending)
app.post('/api/deposits/:id/proof', verifyToken, upload.single('proof'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'File bukti pembayaran wajib diunggah!' });
    }

    const [rows] = await pool.execute('SELECT * FROM deposits WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Tiket deposit tidak ditemukan.' });
    }

    if (rows[0].status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Bukti hanya dapat diunggah untuk tiket deposit berstatus pending.' });
    }

    const proofFilename = req.file.filename;
    await pool.execute(
      'UPDATE deposits SET proof_image = ?, notes = "Bukti transfer telah diunggah. Menunggu konfirmasi admin." WHERE id = ?',
      [proofFilename, req.params.id]
    );

    res.json({
      success: true,
      message: 'Bukti transfer berhasil diunggah! Admin akan segera memverifikasi.',
      file: `/uploads/${proofFilename}`,
    });
  } catch (err) {
    console.error('Upload proof error:', err);
    res.status(500).json({ success: false, message: 'Gagal mengunggah bukti pembayaran.' });
  }
});

// Balance Mutations
app.get('/api/balance/mutations', verifyToken, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;
    const type = req.query.type ? req.query.type.trim() : '';

    let whereClause = 'WHERE user_id = ?';
    const whereParams = [req.user.id];

    if (type && (type === 'credit' || type === 'debit')) {
      whereClause += ' AND type = ?';
      whereParams.push(type);
    }

    const [countRows] = await pool.execute(`SELECT COUNT(*) as total FROM balance_mutations ${whereClause}`, whereParams);
    const total = countRows[0].total;
    const totalPages = Math.ceil(total / limit);

    const [mutations] = await pool.execute(
      `SELECT * FROM balance_mutations ${whereClause} ORDER BY id DESC LIMIT ? OFFSET ?`,
      [...whereParams, String(limit), String(offset)]
    );

    res.json({
      success: true,
      data: mutations.map(m => ({
        ...m,
        amount: Number(m.amount),
        balance_before: Number(m.balance_before),
        balance_after: Number(m.balance_after),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    console.error('Balance mutations error:', err);
    res.status(500).json({ success: false, message: 'Gagal memuat mutasi saldo.' });
  }
});

// ==========================================
// 8. ADMIN ROUTES
// ==========================================

// Admin Dashboard Summary
app.get('/api/admin/dashboard', verifyAdmin, async (req, res) => {
  try {
    const [userStats] = await pool.execute('SELECT COUNT(*) as total_users, COALESCE(SUM(balance), 0) as total_balances FROM users');
    const [orderStats] = await pool.execute(
      `SELECT COUNT(*) as total_orders, 
              COALESCE(SUM(price_idr), 0) as total_revenue,
              COUNT(CASE WHEN status IN ('Pending', 'Processing', 'In Progress') THEN 1 END) as active_orders,
              COUNT(CASE WHEN status = 'Completed' THEN 1 END) as completed_orders
       FROM orders`
    );
    const [depositStats] = await pool.execute(
      'SELECT COUNT(*) as total_deposits, COUNT(CASE WHEN status = "pending" THEN 1 END) as pending_deposits FROM deposits'
    );
    const [serviceStats] = await pool.execute('SELECT COUNT(*) as total_services FROM services');

    // Recent orders
    const [recentOrders] = await pool.execute(
      `SELECT o.id, o.order_code, o.price_idr, o.quantity, o.status, o.created_at, u.username, s.name as service_name 
       FROM orders o 
       JOIN users u ON o.user_id = u.id 
       JOIN services s ON o.service_id = s.id 
       ORDER BY o.id DESC LIMIT 5`
    );

    // Recent deposits
    const [recentDeposits] = await pool.execute(
      `SELECT d.id, d.deposit_code, d.amount, d.total_transfer, d.payment_method, d.status, d.created_at, u.username 
       FROM deposits d 
       JOIN users u ON d.user_id = u.id 
       ORDER BY d.id DESC LIMIT 5`
    );

    // Provider live balance check (safe)
    let japBalance = null;
    let japCurrency = 'USD';
    let japError = null;
    const settings = await getAllSettings();
    if (settings.jap_api_key && settings.jap_api_key.trim().length > 0) {
      try {
        const balData = await callJapApi('balance');
        if (balData && balData.balance !== undefined) {
          japBalance = balData.balance;
          japCurrency = balData.currency || 'USD';
        } else if (balData && balData.error) {
          japError = balData.error;
        }
      } catch (e) {
        japError = e.message;
      }
    } else {
      japBalance = '0.00 (API Key Belum Diisi)';
    }

    res.json({
      success: true,
      data: {
        total_users: userStats[0].total_users,
        total_user_balances: Number(userStats[0].total_balances),
        total_orders: orderStats[0].total_orders,
        total_revenue: Number(orderStats[0].total_revenue),
        active_orders: orderStats[0].active_orders,
        completed_orders: orderStats[0].completed_orders,
        total_deposits: depositStats[0].total_deposits,
        pending_deposits: depositStats[0].pending_deposits,
        total_services: serviceStats[0].total_services,
        jap_balance: japBalance,
        jap_currency: japCurrency,
        jap_error: japError,
        recent_orders: recentOrders.map(o => ({ ...o, price_idr: Number(o.price_idr) })),
        recent_deposits: recentDeposits.map(d => ({
          ...d,
          amount: Number(d.amount),
          total_transfer: Number(d.total_transfer),
        })),
      },
    });
  } catch (err) {
    console.error('Admin dashboard error:', err);
    res.status(500).json({ success: false, message: 'Gagal memuat data dashboard admin.' });
  }
});

// Admin Service Categories & Summary Counts (includes inactive/draft JAP services)
app.get('/api/admin/services/categories', verifyAdmin, async (req, res) => {
  try {
    const [catRows] = await pool.execute(
      'SELECT DISTINCT category FROM services ORDER BY category ASC'
    );
    const [summaryRows] = await pool.execute(
      `SELECT 
         COUNT(*) as total,
         SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_count,
         SUM(CASE WHEN show_on_home = 1 AND is_active = 1 THEN 1 ELSE 0 END) as home_count
       FROM services`
    );
    const summary = summaryRows[0] || { total: 0, active_count: 0, home_count: 0 };
    res.json({
      success: true,
      data: catRows.map(r => r.category),
      summary: {
        total: Number(summary.total || 0),
        active_count: Number(summary.active_count || 0),
        home_count: Number(summary.home_count || 0),
      },
    });
  } catch (err) {
    console.error('Admin service categories error:', err);
    res.status(500).json({ success: false, message: 'Gagal memuat kategori layanan.' });
  }
});

// Admin Services List (Full details with markup & USD rates)
app.get('/api/admin/services', verifyAdmin, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;
    const search = req.query.search ? req.query.search.trim() : '';
    const category = req.query.category ? req.query.category.trim() : '';
    const isActive = req.query.is_active;
    const visibility = req.query.visibility ? req.query.visibility.trim() : 'all';

    const settings = await getAllSettings();
    const usdToIdrRate = Number(settings.usd_to_idr_rate || 16000);
    const globalMarkupPercent = Number(settings.global_markup_percent || 25);

    let whereClause = 'WHERE 1=1';
    const whereParams = [];

    if (search) {
      whereClause += ' AND (name LIKE ? OR category LIKE ? OR provider_service_id LIKE ?)';
      whereParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (category) {
      whereClause += ' AND category = ?';
      whereParams.push(category);
    }

    if (visibility === 'active') {
      whereClause += ' AND is_active = 1';
    } else if (visibility === 'inactive') {
      whereClause += ' AND is_active = 0';
    } else if (visibility === 'home') {
      whereClause += ' AND is_active = 1 AND show_on_home = 1';
    } else if (isActive !== undefined && isActive !== '') {
      whereClause += ' AND is_active = ?';
      whereParams.push(isActive === '1' || isActive === 'true' ? 1 : 0);
    }

    const [countRows] = await pool.execute(`SELECT COUNT(*) as total FROM services ${whereClause}`, whereParams);
    const total = countRows[0].total;
    const totalPages = Math.ceil(total / limit);

    const [items] = await pool.execute(
      `SELECT * FROM services ${whereClause} ORDER BY is_active DESC, show_on_home DESC, id ASC LIMIT ? OFFSET ?`,
      [...whereParams, String(limit), String(offset)]
    );

    const formatted = items.map(s => {
      const pricePer1kIdr = calculateSellingRateIdr(
        s.rate_usd,
        s.custom_rate_idr,
        s.custom_markup_percent,
        usdToIdrRate,
        globalMarkupPercent
      );
      return {
        ...s,
        rate_usd: Number(s.rate_usd),
        custom_rate_idr: s.custom_rate_idr !== null ? Number(s.custom_rate_idr) : null,
        custom_markup_percent: s.custom_markup_percent !== null ? Number(s.custom_markup_percent) : null,
        effective_price_idr: pricePer1kIdr,
        refill: Boolean(s.refill),
        cancel: Boolean(s.cancel),
        is_active: Boolean(s.is_active),
        show_on_home: Boolean(s.show_on_home),
      };
    });

    res.json({
      success: true,
      data: formatted,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    console.error('Admin services error:', err);
    res.status(500).json({ success: false, message: 'Gagal memuat layanan admin.' });
  }
});

// Admin Update Single Service (Custom markup %, Custom IDR Rate, Active & Home visibility)
app.put('/api/admin/services/:id', verifyAdmin, async (req, res) => {
  try {
    const { custom_rate_idr, custom_markup_percent, is_active, show_on_home, min_quantity, max_quantity, description, name } = req.body;

    const [existing] = await pool.execute('SELECT * FROM services WHERE id = ?', [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Layanan tidak ditemukan.' });
    }

    const current = existing[0];
    const customRate = custom_rate_idr === undefined
      ? current.custom_rate_idr
      : (custom_rate_idr === '' || custom_rate_idr === null ? null : Number(custom_rate_idr));
    const customMarkup = custom_markup_percent === undefined
      ? current.custom_markup_percent
      : (custom_markup_percent === '' || custom_markup_percent === null ? null : Number(custom_markup_percent));

    let active = is_active !== undefined ? (is_active ? 1 : 0) : current.is_active;
    let showHome = show_on_home !== undefined ? (show_on_home ? 1 : 0) : current.show_on_home;

    // Keep Home visibility consistent with Active status
    if (show_on_home === true) {
      active = 1;
    } else if (is_active === false) {
      showHome = 0;
    }

    await pool.execute(
      `UPDATE services 
       SET custom_rate_idr = ?, 
           custom_markup_percent = ?, 
           is_active = ?, 
           show_on_home = ?,
           min_quantity = COALESCE(?, min_quantity), 
           max_quantity = COALESCE(?, max_quantity), 
           description = COALESCE(?, description),
           name = COALESCE(?, name)
       WHERE id = ?`,
      [
        customRate,
        customMarkup,
        active,
        showHome,
        min_quantity !== undefined ? min_quantity : null,
        max_quantity !== undefined ? max_quantity : null,
        description !== undefined ? description : null,
        name !== undefined ? name : null,
        req.params.id,
      ]
    );

    res.json({ success: true, message: 'Layanan berhasil diperbarui!' });
  } catch (err) {
    console.error('Update service error:', err);
    res.status(500).json({ success: false, message: 'Gagal memperbarui layanan.' });
  }
});

// Admin Bulk Visibility Update (Select services to show on Catalog / Home)
app.post('/api/admin/services/bulk-visibility', verifyAdmin, async (req, res) => {
  try {
    const { ids, category, is_active, show_on_home } = req.body;

    if ((!Array.isArray(ids) || ids.length === 0) && !category) {
      return res.status(400).json({ success: false, message: 'Pilih minimal satu layanan atau kategori.' });
    }

    const setClauses = [];
    const setParams = [];

    if (is_active !== undefined) {
      setClauses.push('is_active = ?');
      setParams.push(is_active ? 1 : 0);
      if (!is_active && show_on_home === undefined) {
        setClauses.push('show_on_home = 0');
      }
    }

    if (show_on_home !== undefined) {
      setClauses.push('show_on_home = ?');
      setParams.push(show_on_home ? 1 : 0);
      if (show_on_home && is_active === undefined) {
        setClauses.push('is_active = 1');
      }
    }

    if (setClauses.length === 0) {
      return res.status(400).json({ success: false, message: 'Tidak ada perubahan visibilitas yang dikirim.' });
    }

    let whereClause = 'WHERE 1=1';
    const whereParams = [];

    if (Array.isArray(ids) && ids.length > 0) {
      const cleanIds = ids.map(Number).filter(n => Number.isInteger(n) && n > 0);
      if (cleanIds.length === 0) {
        return res.status(400).json({ success: false, message: 'ID layanan tidak valid.' });
      }
      whereClause += ` AND id IN (${cleanIds.map(() => '?').join(',')})`;
      whereParams.push(...cleanIds);
    } else if (category && category !== 'All') {
      whereClause += ' AND category = ?';
      whereParams.push(category);
    }

    const [result] = await pool.execute(
      `UPDATE services SET ${setClauses.join(', ')} ${whereClause}`,
      [...setParams, ...whereParams]
    );

    res.json({
      success: true,
      message: `Berhasil memperbarui ${result.affectedRows} layanan!`,
      affectedRows: result.affectedRows,
    });
  } catch (err) {
    console.error('Bulk visibility error:', err);
    res.status(500).json({ success: false, message: 'Gagal memperbarui visibilitas layanan.' });
  }
});

// Admin Bulk Markup per Category or Global
app.post('/api/admin/services/bulk-markup', verifyAdmin, async (req, res) => {
  try {
    const { category, markup_percent, reset_custom_rate } = req.body;

    if (markup_percent === undefined || isNaN(markup_percent)) {
      return res.status(400).json({ success: false, message: 'Persentase markup wajib berupa angka valid.' });
    }

    let query = 'UPDATE services SET custom_markup_percent = ?';
    const params = [Number(markup_percent)];

    if (reset_custom_rate) {
      query += ', custom_rate_idr = NULL';
    }

    if (category && category !== 'All') {
      query += ' WHERE category = ?';
      params.push(category);
    }

    await pool.execute(query, params);

    res.json({
      success: true,
      message: `Markup ${markup_percent}% berhasil diterapkan untuk ${category && category !== 'All' ? `kategori ${category}` : 'seluruh layanan'}!`,
    });
  } catch (err) {
    console.error('Bulk markup error:', err);
    res.status(500).json({ success: false, message: 'Gagal menerapkan markup massal.' });
  }
});

// Admin Sync Services from JAP API (saves all services into DB in fast batches)
app.post('/api/admin/services/sync-jap', verifyAdmin, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { default_active = false, default_home = false } = req.body || {};
    const servicesFromJap = await callJapApi('services', {}, 60000);

    if (!Array.isArray(servicesFromJap)) {
      return res.status(400).json({
        success: false,
        message: 'Respon dari JAP tidak valid atau API Key salah: ' + JSON.stringify(servicesFromJap),
      });
    }

    const [existingRows] = await conn.execute('SELECT id, provider_service_id FROM services');
    const existingMap = new Map();
    for (const r of existingRows) {
      existingMap.set(Number(r.provider_service_id), r.id);
    }

    const toInsert = [];
    const toUpdate = [];
    const defaultActiveFlag = default_active ? 1 : 0;
    const defaultHomeFlag = default_active && default_home ? 1 : 0;

    for (const item of servicesFromJap) {
      const providerId = Number(item.service);
      if (!providerId) continue;

      const category = String(item.category || 'General').slice(0, 100);
      const name = String(item.name || `Service #${providerId}`).slice(0, 255);
      const type = String(item.type || 'Default').slice(0, 50);
      const rateUsd = parseFloat(item.rate) || 0;
      const minQty = parseInt(item.min) || 10;
      const maxQty = parseInt(item.max) || 100000;
      const refill = item.refill ? 1 : 0;
      const cancel = item.cancel ? 1 : 0;

      if (existingMap.has(providerId)) {
        toUpdate.push([category, name, type, rateUsd, minQty, maxQty, refill, cancel, providerId]);
      } else {
        toInsert.push([
          providerId,
          category,
          name,
          type,
          rateUsd,
          minQty,
          maxQty,
          refill,
          cancel,
          defaultActiveFlag,
          defaultHomeFlag,
        ]);
      }
    }

    await conn.beginTransaction();

    // Batch insert new services in chunks of 300
    const chunkSize = 300;
    for (let i = 0; i < toInsert.length; i += chunkSize) {
      const chunk = toInsert.slice(i, i + chunkSize);
      const placeholders = chunk.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
      const flatParams = chunk.flat();
      await conn.execute(
        `INSERT INTO services (provider_service_id, category, name, type, rate_usd, min_quantity, max_quantity, refill, cancel, is_active, show_on_home)
         VALUES ${placeholders}`,
        flatParams
      );
    }

    // Update existing services (keeps admin's is_active, show_on_home, custom rates, and description)
    for (const params of toUpdate) {
      await conn.execute(
        `UPDATE services 
         SET category = ?, name = ?, type = ?, rate_usd = ?, min_quantity = ?, max_quantity = ?, refill = ?, cancel = ?
         WHERE provider_service_id = ?`,
        params
      );
    }

    await conn.commit();

    res.json({
      success: true,
      message: `Sinkronisasi selesai! ${toInsert.length} layanan baru disimpan ke database dan ${toUpdate.length} layanan diperbarui dari JAP.`,
      syncedCount: toInsert.length,
      updatedCount: toUpdate.length,
      totalProviderServices: servicesFromJap.length,
    });
  } catch (err) {
    await conn.rollback().catch(() => {});
    console.error('Sync JAP error:', err);
    res.status(500).json({ success: false, message: `Gagal sinkronisasi dari JAP: ${err.message}` });
  } finally {
    conn.release();
  }
});

// Admin Delete Service
app.delete('/api/admin/services/:id', verifyAdmin, async (req, res) => {
  try {
    const [orders] = await pool.execute('SELECT id FROM orders WHERE service_id = ? LIMIT 1', [req.params.id]);
    if (orders.length > 0) {
      // Soft deactivate instead of hard delete to preserve foreign key constraints
      await pool.execute('UPDATE services SET is_active = 0, show_on_home = 0 WHERE id = ?', [req.params.id]);
      return res.json({ success: true, message: 'Layanan memiliki riwayat order, status dinonaktifkan.' });
    }

    await pool.execute('DELETE FROM services WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Layanan berhasil dihapus!' });
  } catch (err) {
    console.error('Delete service error:', err);
    res.status(500).json({ success: false, message: 'Gagal menghapus layanan.' });
  }
});

// Admin Bulk Delete Services (Hard deletes unused services, soft deactivates services with orders)
app.post('/api/admin/services/bulk-delete', verifyAdmin, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { ids } = req.body || {};
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Pilih minimal satu layanan untuk dihapus.' });
    }

    const cleanIds = [...new Set(ids.map(Number).filter((n) => Number.isInteger(n) && n > 0))];
    if (cleanIds.length === 0) {
      return res.status(400).json({ success: false, message: 'ID layanan tidak valid.' });
    }
    if (cleanIds.length > 500) {
      return res.status(400).json({ success: false, message: 'Maksimal 500 layanan dapat dihapus sekaligus.' });
    }

    const placeholders = cleanIds.map(() => '?').join(',');

    await conn.beginTransaction();

    const [orderRows] = await conn.execute(
      `SELECT DISTINCT service_id FROM orders WHERE service_id IN (${placeholders})`,
      cleanIds
    );
    const hasOrdersSet = new Set(orderRows.map((r) => Number(r.service_id)));

    const toDeactivate = cleanIds.filter((id) => hasOrdersSet.has(id));
    const toDelete = cleanIds.filter((id) => !hasOrdersSet.has(id));

    let deletedCount = 0;
    let deactivatedCount = 0;

    if (toDeactivate.length > 0) {
      const deactPh = toDeactivate.map(() => '?').join(',');
      const [updRes] = await conn.execute(
        `UPDATE services SET is_active = 0, show_on_home = 0 WHERE id IN (${deactPh})`,
        toDeactivate
      );
      deactivatedCount = updRes.affectedRows || 0;
    }

    if (toDelete.length > 0) {
      const delPh = toDelete.map(() => '?').join(',');
      const [delRes] = await conn.execute(
        `DELETE FROM services WHERE id IN (${delPh})`,
        toDelete
      );
      deletedCount = delRes.affectedRows || 0;
    }

    await conn.commit();

    let message = 'Tidak ada layanan yang diproses.';
    if (deletedCount > 0 && deactivatedCount > 0) {
      message = `${deletedCount} layanan dihapus permanen, ${deactivatedCount} layanan dinonaktifkan karena memiliki riwayat order.`;
    } else if (deletedCount > 0) {
      message = `${deletedCount} layanan berhasil dihapus!`;
    } else if (deactivatedCount > 0) {
      message = `${deactivatedCount} layanan dinonaktifkan karena memiliki riwayat order.`;
    }

    res.json({
      success: true,
      message,
      deletedCount,
      deactivatedCount,
    });
  } catch (err) {
    await conn.rollback().catch(() => {});
    console.error('Bulk delete services error:', err);
    res.status(500).json({ success: false, message: 'Gagal menghapus layanan terpilih.' });
  } finally {
    conn.release();
  }
});

// Admin Orders List
app.get('/api/admin/orders', verifyAdmin, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;
    const search = req.query.search ? req.query.search.trim() : '';
    const status = req.query.status ? req.query.status.trim() : '';

    let whereClause = 'WHERE 1=1';
    const whereParams = [];

    if (search) {
      whereClause += ' AND (o.order_code LIKE ? OR o.target_link LIKE ? OR u.username LIKE ? OR s.name LIKE ? OR o.provider_order_id LIKE ?)';
      whereParams.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (status && status !== 'All') {
      whereClause += ' AND o.status = ?';
      whereParams.push(status);
    }

    const [countRows] = await pool.execute(
      `SELECT COUNT(*) as total 
       FROM orders o 
       JOIN users u ON o.user_id = u.id 
       JOIN services s ON o.service_id = s.id 
       ${whereClause}`,
      whereParams
    );
    const total = countRows[0].total;
    const totalPages = Math.ceil(total / limit);

    const [orders] = await pool.execute(
      `SELECT o.*, u.username, u.name as user_name, s.name as service_name, s.category, s.provider_service_id
       FROM orders o 
       JOIN users u ON o.user_id = u.id 
       JOIN services s ON o.service_id = s.id 
       ${whereClause} 
       ORDER BY o.id DESC 
       LIMIT ? OFFSET ?`,
      [...whereParams, String(limit), String(offset)]
    );

    res.json({
      success: true,
      data: orders.map(o => ({
        ...o,
        price_idr: Number(o.price_idr),
        rate_idr_per_1k: Number(o.rate_idr_per_1k),
        cost_usd: Number(o.cost_usd),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    console.error('Admin orders error:', err);
    res.status(500).json({ success: false, message: 'Gagal memuat pesanan admin.' });
  }
});

// Admin Update Order Status (With atomic FOR UPDATE lock to prevent double refund)
const VALID_ORDER_STATUSES = new Set(['Pending', 'Processing', 'In Progress', 'Completed', 'Partial', 'Canceled', 'Error']);

app.put('/api/admin/orders/:id/status', verifyAdmin, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { status, refund_balance, start_count, remains } = req.body;

    if (!VALID_ORDER_STATUSES.has(status)) {
      return res.status(400).json({ success: false, message: 'Status pesanan tidak valid.' });
    }

    await conn.beginTransaction();

    const [orders] = await conn.execute('SELECT * FROM orders WHERE id = ? FOR UPDATE', [req.params.id]);
    if (orders.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }
    const order = orders[0];

    // If changing to Canceled and refund requested (only once when not already Canceled)
    if (status === 'Canceled' && order.status !== 'Canceled' && refund_balance) {
      const refundAmount = Number(order.price_idr);
      const [userRows] = await conn.execute('SELECT balance FROM users WHERE id = ? FOR UPDATE', [order.user_id]);
      if (userRows.length > 0) {
        const curBal = Number(userRows[0].balance);
        const newBal = curBal + refundAmount;
        await conn.execute('UPDATE users SET balance = ? WHERE id = ?', [newBal, order.user_id]);
        await conn.execute(
          `INSERT INTO balance_mutations (user_id, type, amount, balance_before, balance_after, reference_type, reference_id, description)
           VALUES (?, 'credit', ?, ?, ?, 'refund', ?, ?)`,
          [order.user_id, refundAmount, curBal, newBal, order.id, `Pengembalian dana untuk order ${order.order_code} yang dibatalkan`]
        );
      }
    }

    await conn.execute(
      `UPDATE orders 
       SET status = ?, 
           start_count = COALESCE(?, start_count), 
           remains = COALESCE(?, remains) 
       WHERE id = ?`,
      [status, start_count !== undefined ? String(start_count) : null, remains !== undefined ? String(remains) : null, req.params.id]
    );

    await conn.commit();
    res.json({ success: true, message: `Status pesanan berhasil diubah menjadi ${status}!` });
  } catch (err) {
    await conn.rollback();
    console.error('Update order status error:', err);
    res.status(500).json({ success: false, message: 'Gagal memperbarui status pesanan.' });
  } finally {
    conn.release();
  }
});

// Admin Delete Single Order
app.delete('/api/admin/orders/:id', verifyAdmin, async (req, res) => {
  try {
    const orderId = Number(req.params.id);
    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({ success: false, message: 'ID pesanan tidak valid.' });
    }

    const [result] = await pool.execute('DELETE FROM orders WHERE id = ?', [orderId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }

    res.json({ success: true, message: 'Pesanan berhasil dihapus!' });
  } catch (err) {
    console.error('Delete order error:', err);
    res.status(500).json({ success: false, message: 'Gagal menghapus pesanan.' });
  }
});

// Admin Bulk Delete Orders
app.post('/api/admin/orders/bulk-delete', verifyAdmin, async (req, res) => {
  try {
    const { ids } = req.body || {};
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Pilih minimal satu pesanan untuk dihapus.' });
    }

    const cleanIds = [...new Set(ids.map(Number).filter((n) => Number.isInteger(n) && n > 0))];
    if (cleanIds.length === 0) {
      return res.status(400).json({ success: false, message: 'ID pesanan tidak valid.' });
    }
    if (cleanIds.length > 500) {
      return res.status(400).json({ success: false, message: 'Maksimal 500 pesanan dapat dihapus sekaligus.' });
    }

    const placeholders = cleanIds.map(() => '?').join(',');
    const [result] = await pool.execute(
      `DELETE FROM orders WHERE id IN (${placeholders})`,
      cleanIds
    );

    res.json({
      success: true,
      message: `${result.affectedRows || 0} pesanan berhasil dihapus!`,
      deletedCount: result.affectedRows || 0,
    });
  } catch (err) {
    console.error('Bulk delete orders error:', err);
    res.status(500).json({ success: false, message: 'Gagal menghapus pesanan terpilih.' });
  }
});

// Admin Sync Order Status from JAP Massal (Batch up to 100 orders + atomic auto-refund)
app.post('/api/admin/orders/sync-jap-status', verifyAdmin, async (req, res) => {
  try {
    const [pendingOrders] = await pool.execute(
      `SELECT id, order_code, provider_order_id, user_id, price_idr
       FROM orders
       WHERE provider_order_id IS NOT NULL
         AND provider_order_id NOT LIKE 'SIM-%'
         AND status IN ('Pending', 'Processing', 'In Progress')
       ORDER BY updated_at ASC
       LIMIT 100`
    );

    if (pendingOrders.length === 0) {
      return res.json({ success: true, message: 'Tidak ada pesanan aktif dari JAP yang perlu diperbarui.', synced: 0 });
    }

    const orderMap = {};
    const providerIds = [];
    for (const o of pendingOrders) {
      orderMap[o.provider_order_id] = o;
      providerIds.push(o.provider_order_id);
    }

    // Call JAP multiple order status check
    const statusData = await callJapApi('status', { orders: providerIds.join(',') });

    let updated = 0;
    let refunded = 0;
    for (const provId in statusData) {
      const info = statusData[provId];
      if (info && !info.error && orderMap[provId]) {
        const ourOrder = orderMap[provId];
        const applied = await applyJapOrderStatusUpdate(ourOrder.id, info);
        if (applied.updated) updated++;
        if (applied.refundedAmount > 0) refunded++;
      }
    }

    res.json({
      success: true,
      message:
        refunded > 0
          ? `Status ${updated} pesanan disinkronkan dengan JAP (${refunded} pesanan mendapat refund saldo otomatis)!`
          : `Status ${updated} pesanan berhasil disinkronkan dengan JAP!`,
      synced: updated,
      refunded,
    });
  } catch (err) {
    console.error('Sync order status error:', err);
    res.status(500).json({ success: false, message: `Gagal sinkronisasi status: ${err.message}` });
  }
});

// Admin Deposits List
app.get('/api/admin/deposits', verifyAdmin, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;
    const search = req.query.search ? req.query.search.trim() : '';
    const status = req.query.status ? req.query.status.trim() : '';

    let whereClause = 'WHERE 1=1';
    const whereParams = [];

    if (search) {
      whereClause += ' AND (d.deposit_code LIKE ? OR u.username LIKE ? OR u.email LIKE ?)';
      whereParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (status && status !== 'All') {
      whereClause += ' AND d.status = ?';
      whereParams.push(status);
    }

    const [countRows] = await pool.execute(
      `SELECT COUNT(*) as total FROM deposits d JOIN users u ON d.user_id = u.id ${whereClause}`,
      whereParams
    );
    const total = countRows[0].total;
    const totalPages = Math.ceil(total / limit);

    const [deposits] = await pool.execute(
      `SELECT d.*, u.username, u.name as user_name, u.email as user_email
       FROM deposits d 
       JOIN users u ON d.user_id = u.id 
       ${whereClause} 
       ORDER BY d.id DESC 
       LIMIT ? OFFSET ?`,
      [...whereParams, String(limit), String(offset)]
    );

    res.json({
      success: true,
      data: deposits.map(d => ({
        ...d,
        amount: Number(d.amount),
        total_transfer: Number(d.total_transfer),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    console.error('Admin deposits error:', err);
    res.status(500).json({ success: false, message: 'Gagal memuat deposit admin.' });
  }
});

// Admin Approve Deposit (Atomic FOR UPDATE lock inside transaction)
app.put('/api/admin/deposits/:id/approve', verifyAdmin, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [deposits] = await conn.execute('SELECT * FROM deposits WHERE id = ? FOR UPDATE', [req.params.id]);
    if (deposits.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Tiket deposit tidak ditemukan.' });
    }
    const deposit = deposits[0];

    if (deposit.status !== 'pending') {
      await conn.rollback();
      return res.status(400).json({ success: false, message: `Deposit ini sudah berstatus ${deposit.status} dan tidak dapat disetujui ulang.` });
    }

    const addAmount = Number(deposit.total_transfer);
    const [userRows] = await conn.execute('SELECT balance FROM users WHERE id = ? FOR UPDATE', [deposit.user_id]);
    if (userRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }

    const curBal = Number(userRows[0].balance);
    const newBal = curBal + addAmount;

    // Update user balance
    await conn.execute('UPDATE users SET balance = ? WHERE id = ?', [newBal, deposit.user_id]);

    // Update deposit status
    await conn.execute(
      'UPDATE deposits SET status = "approved", notes = "Disetujui oleh admin" WHERE id = ?',
      [deposit.id]
    );

    // Record mutation
    await conn.execute(
      `INSERT INTO balance_mutations (user_id, type, amount, balance_before, balance_after, reference_type, reference_id, description)
       VALUES (?, 'credit', ?, ?, ?, 'deposit', ?, ?)`,
      [deposit.user_id, addAmount, curBal, newBal, deposit.id, `Top Up Saldo disetujui (${deposit.deposit_code}) via ${deposit.payment_method}`]
    );

    await conn.commit();
    res.json({ success: true, message: `Deposit berhasil disetujui! Saldo pengguna bertambah Rp ${addAmount.toLocaleString('id-ID')}.` });
  } catch (err) {
    await conn.rollback();
    console.error('Approve deposit error:', err);
    res.status(500).json({ success: false, message: 'Gagal menyetujui deposit.' });
  } finally {
    conn.release();
  }
});

// Admin Reject Deposit (Only pending deposits can be rejected)
app.put('/api/admin/deposits/:id/reject', verifyAdmin, async (req, res) => {
  try {
    const { reason } = req.body;
    const [deposits] = await pool.execute('SELECT * FROM deposits WHERE id = ?', [req.params.id]);
    if (deposits.length === 0) {
      return res.status(404).json({ success: false, message: 'Deposit tidak ditemukan.' });
    }
    if (deposits[0].status !== 'pending') {
      return res.status(400).json({ success: false, message: `Deposit berstatus ${deposits[0].status} tidak dapat ditolak.` });
    }

    const cleanReason = reason ? String(reason).trim().slice(0, 500) : '';
    await pool.execute(
      'UPDATE deposits SET status = "rejected", notes = ? WHERE id = ?',
      [cleanReason || 'Deposit ditolak oleh admin (bukti tidak sesuai / dana tidak masuk).', req.params.id]
    );

    res.json({ success: true, message: 'Deposit berhasil ditolak.' });
  } catch (err) {
    console.error('Reject deposit error:', err);
    res.status(500).json({ success: false, message: 'Gagal menolak deposit.' });
  }
});

function removeProofFiles(filenames = []) {
  for (const rawName of filenames) {
    if (!rawName) continue;
    const safeName = path.basename(String(rawName));
    if (!safeName) continue;
    const fullPath = path.join(uploadDirPath, safeName);
    try {
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
    } catch (e) {
      console.error('Failed to remove proof image:', safeName, e.message);
    }
  }
}

// Admin Delete Single Deposit
app.delete('/api/admin/deposits/:id', verifyAdmin, async (req, res) => {
  try {
    const depId = Number(req.params.id);
    if (!Number.isInteger(depId) || depId <= 0) {
      return res.status(400).json({ success: false, message: 'ID deposit tidak valid.' });
    }

    const [rows] = await pool.execute('SELECT id, proof_image FROM deposits WHERE id = ?', [depId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Data deposit tidak ditemukan.' });
    }

    await pool.execute('DELETE FROM deposits WHERE id = ?', [depId]);
    removeProofFiles([rows[0].proof_image]);

    res.json({ success: true, message: 'Data deposit berhasil dihapus!' });
  } catch (err) {
    console.error('Delete deposit error:', err);
    res.status(500).json({ success: false, message: 'Gagal menghapus data deposit.' });
  }
});

// Admin Bulk Delete Deposits
app.post('/api/admin/deposits/bulk-delete', verifyAdmin, async (req, res) => {
  try {
    const { ids } = req.body || {};
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Pilih minimal satu deposit untuk dihapus.' });
    }

    const cleanIds = [...new Set(ids.map(Number).filter((n) => Number.isInteger(n) && n > 0))];
    if (cleanIds.length === 0) {
      return res.status(400).json({ success: false, message: 'ID deposit tidak valid.' });
    }
    if (cleanIds.length > 500) {
      return res.status(400).json({ success: false, message: 'Maksimal 500 deposit dapat dihapus sekaligus.' });
    }

    const placeholders = cleanIds.map(() => '?').join(',');
    const [rows] = await pool.execute(
      `SELECT proof_image FROM deposits WHERE id IN (${placeholders}) AND proof_image IS NOT NULL`,
      cleanIds
    );
    const [result] = await pool.execute(`DELETE FROM deposits WHERE id IN (${placeholders})`, cleanIds);

    removeProofFiles(rows.map((r) => r.proof_image));

    res.json({
      success: true,
      message: `${result.affectedRows || 0} data deposit berhasil dihapus!`,
      deletedCount: result.affectedRows || 0,
    });
  } catch (err) {
    console.error('Bulk delete deposits error:', err);
    res.status(500).json({ success: false, message: 'Gagal menghapus data deposit terpilih.' });
  }
});

// Admin Users List
app.get('/api/admin/users', verifyAdmin, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;
    const search = req.query.search ? req.query.search.trim() : '';
    const role = req.query.role ? req.query.role.trim() : '';

    let whereClause = 'WHERE 1=1';
    const whereParams = [];

    if (search) {
      whereClause += ' AND (name LIKE ? OR username LIKE ? OR email LIKE ? OR phone LIKE ?)';
      whereParams.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (role && role !== 'All') {
      whereClause += ' AND role = ?';
      whereParams.push(role);
    }

    const [countRows] = await pool.execute(`SELECT COUNT(*) as total FROM users ${whereClause}`, whereParams);
    const total = countRows[0].total;
    const totalPages = Math.ceil(total / limit);

    const [users] = await pool.execute(
      `SELECT u.id, u.name, u.username, u.email, u.phone, u.balance, u.role, u.status, u.created_at,
              COUNT(o.id) as total_orders
       FROM users u 
       LEFT JOIN orders o ON u.id = o.user_id 
       ${whereClause} 
       GROUP BY u.id 
       ORDER BY u.id DESC 
       LIMIT ? OFFSET ?`,
      [...whereParams, String(limit), String(offset)]
    );

    res.json({
      success: true,
      data: users.map(u => ({ ...u, balance: Number(u.balance) })),
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    console.error('Admin users error:', err);
    res.status(500).json({ success: false, message: 'Gagal memuat pengguna.' });
  }
});

// Admin Adjust User Balance
app.put('/api/admin/users/:id/balance', verifyAdmin, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { action, amount, note } = req.body; // action: 'add' or 'subtract'
    const adjAmount = parseFloat(amount);

    if (isNaN(adjAmount) || adjAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Jumlah nominal penyesuaian wajib berupa angka positif.' });
    }

    await conn.beginTransaction();

    const [userRows] = await conn.execute('SELECT balance, username FROM users WHERE id = ? FOR UPDATE', [req.params.id]);
    if (userRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }

    const curBal = Number(userRows[0].balance);
    let newBal = curBal;
    const type = action === 'add' ? 'credit' : 'debit';

    if (action === 'add') {
      newBal = curBal + adjAmount;
    } else if (action === 'subtract') {
      if (curBal < adjAmount) {
        await conn.rollback();
        return res.status(400).json({ success: false, message: 'Saldo pengguna tidak mencukupi untuk pengurangan ini.' });
      }
      newBal = curBal - adjAmount;
    } else {
      await conn.rollback();
      return res.status(400).json({ success: false, message: 'Aksi harus berupa add atau subtract.' });
    }

    await conn.execute('UPDATE users SET balance = ? WHERE id = ?', [newBal, req.params.id]);

    await conn.execute(
      `INSERT INTO balance_mutations (user_id, type, amount, balance_before, balance_after, reference_type, description)
       VALUES (?, ?, ?, ?, ?, 'admin_adjustment', ?)`,
      [req.params.id, type, adjAmount, curBal, newBal, note || `Penyesuaian saldo oleh admin (${action === 'add' ? '+' : '-'} Rp ${adjAmount.toLocaleString('id-ID')})`]
    );

    await conn.commit();
    res.json({
      success: true,
      message: `Saldo pengguna ${userRows[0].username} berhasil diperbarui! Saldo sekarang: Rp ${newBal.toLocaleString('id-ID')}.`,
      balance: newBal,
    });
  } catch (err) {
    await conn.rollback();
    console.error('Adjust balance error:', err);
    res.status(500).json({ success: false, message: 'Gagal memperbarui saldo pengguna.' });
  } finally {
    conn.release();
  }
});

// Admin Update User Status (active / suspended - cannot suspend self)
app.put('/api/admin/users/:id/status', verifyAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (status !== 'active' && status !== 'suspended') {
      return res.status(400).json({ success: false, message: 'Status tidak valid.' });
    }

    if (Number(req.params.id) === Number(req.user.id) && status === 'suspended') {
      return res.status(400).json({ success: false, message: 'Anda tidak dapat menangguhkan akun admin Anda sendiri.' });
    }

    await pool.execute('UPDATE users SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ success: true, message: `Status pengguna berhasil diubah menjadi ${status}!` });
  } catch (err) {
    console.error('Update user status error:', err);
    res.status(500).json({ success: false, message: 'Gagal mengubah status pengguna.' });
  }
});

// Admin Update User Account & Optional Password Reset
app.put('/api/admin/users/:id', verifyAdmin, async (req, res) => {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ success: false, message: 'ID pengguna tidak valid.' });
    }

    const { name, username, email, phone, role, status, newPassword } = req.body || {};

    const [rows] = await pool.execute('SELECT * FROM users WHERE id = ?', [userId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }
    const existing = rows[0];

    const cleanName = name !== undefined ? String(name).trim() : existing.name;
    if (cleanName.length < 2 || cleanName.length > 80) {
      return res.status(400).json({ success: false, message: 'Nama lengkap harus antara 2 hingga 80 karakter.' });
    }

    const cleanUsername = username !== undefined ? String(username).trim() : existing.username;
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(cleanUsername)) {
      return res.status(400).json({
        success: false,
        message: 'Username harus 3–30 karakter (hanya huruf, angka, dan underscore).',
      });
    }

    const cleanEmail = email !== undefined ? String(email).trim().toLowerCase() : existing.email;
    if (cleanEmail.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'Format email tidak valid.' });
    }

    const cleanPhone = phone !== undefined ? String(phone).trim() : (existing.phone || '');
    if (cleanPhone && !/^[0-9+\-\s()]{6,25}$/.test(cleanPhone)) {
      return res.status(400).json({ success: false, message: 'Format nomor WhatsApp tidak valid.' });
    }

    const nextRole = role !== undefined ? String(role).trim() : existing.role;
    if (nextRole !== 'user' && nextRole !== 'admin') {
      return res.status(400).json({ success: false, message: 'Role pengguna tidak valid.' });
    }

    const nextStatus = status !== undefined ? String(status).trim() : existing.status;
    if (nextStatus !== 'active' && nextStatus !== 'suspended') {
      return res.status(400).json({ success: false, message: 'Status pengguna tidak valid.' });
    }

    if (userId === Number(req.user.id)) {
      if (nextRole !== 'admin') {
        return res.status(400).json({ success: false, message: 'Anda tidak dapat menurunkan role admin Anda sendiri.' });
      }
      if (nextStatus === 'suspended') {
        return res.status(400).json({ success: false, message: 'Anda tidak dapat menangguhkan akun admin Anda sendiri.' });
      }
    }

    if (cleanUsername.toLowerCase() !== String(existing.username).toLowerCase()) {
      const [dupUser] = await pool.execute('SELECT id FROM users WHERE username = ? AND id != ?', [cleanUsername, userId]);
      if (dupUser.length > 0) {
        return res.status(400).json({ success: false, message: 'Username sudah digunakan oleh akun lain.' });
      }
    }

    if (cleanEmail !== String(existing.email).toLowerCase()) {
      const [dupEmail] = await pool.execute('SELECT id FROM users WHERE email = ? AND id != ?', [cleanEmail, userId]);
      if (dupEmail.length > 0) {
        return res.status(400).json({ success: false, message: 'Email sudah digunakan oleh akun lain.' });
      }
    }

    let query = 'UPDATE users SET name = ?, username = ?, email = ?, phone = ?, role = ?, status = ?';
    const params = [cleanName, cleanUsername, cleanEmail, cleanPhone, nextRole, nextStatus];

    if (newPassword !== undefined && String(newPassword).length > 0) {
      const cleanPass = String(newPassword);
      if (cleanPass.length < 6 || cleanPass.length > 72) {
        return res.status(400).json({ success: false, message: 'Password baru harus antara 6 hingga 72 karakter.' });
      }
      const hashed = await bcrypt.hash(cleanPass, 10);
      query += ', password = ?';
      params.push(hashed);
    }

    query += ' WHERE id = ?';
    params.push(userId);

    await pool.execute(query, params);

    const [updatedRows] = await pool.execute(
      'SELECT id, name, username, email, phone, role, balance, status, created_at FROM users WHERE id = ?',
      [userId]
    );
    const updatedUser = updatedRows[0]
      ? { ...updatedRows[0], balance: Number(updatedRows[0].balance) }
      : null;

    res.json({ success: true, message: 'Data akun pengguna berhasil diperbarui!', data: updatedUser });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ success: false, message: 'Username atau email sudah digunakan oleh akun lain.' });
    }
    console.error('Admin update user error:', err);
    res.status(500).json({ success: false, message: 'Gagal memperbarui data pengguna.' });
  }
});

// Admin Delete Single User (Cannot delete self; cascades orders, deposits & mutations)
app.delete('/api/admin/users/:id', verifyAdmin, async (req, res) => {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ success: false, message: 'ID pengguna tidak valid.' });
    }
    if (userId === Number(req.user.id)) {
      return res.status(400).json({ success: false, message: 'Anda tidak dapat menghapus akun admin Anda sendiri.' });
    }

    const [rows] = await pool.execute('SELECT id FROM users WHERE id = ?', [userId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }

    const [proofRows] = await pool.execute(
      'SELECT proof_image FROM deposits WHERE user_id = ? AND proof_image IS NOT NULL',
      [userId]
    );
    await pool.execute('DELETE FROM users WHERE id = ?', [userId]);
    removeProofFiles(proofRows.map((r) => r.proof_image));

    res.json({ success: true, message: 'Akun pengguna berhasil dihapus!' });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ success: false, message: 'Gagal menghapus akun pengguna.' });
  }
});

// Admin Bulk Delete Users (Excludes self; cascades orders, deposits & mutations)
app.post('/api/admin/users/bulk-delete', verifyAdmin, async (req, res) => {
  try {
    const { ids } = req.body || {};
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Pilih minimal satu pengguna untuk dihapus.' });
    }

    const cleanIds = [...new Set(ids.map(Number).filter((n) => Number.isInteger(n) && n > 0))];
    if (cleanIds.length === 0) {
      return res.status(400).json({ success: false, message: 'ID pengguna tidak valid.' });
    }
    if (cleanIds.includes(Number(req.user.id))) {
      return res.status(400).json({ success: false, message: 'Anda tidak dapat menghapus akun admin Anda sendiri.' });
    }
    if (cleanIds.length > 500) {
      return res.status(400).json({ success: false, message: 'Maksimal 500 pengguna dapat dihapus sekaligus.' });
    }

    const placeholders = cleanIds.map(() => '?').join(',');
    const [proofRows] = await pool.execute(
      `SELECT proof_image FROM deposits WHERE user_id IN (${placeholders}) AND proof_image IS NOT NULL`,
      cleanIds
    );
    const [result] = await pool.execute(`DELETE FROM users WHERE id IN (${placeholders})`, cleanIds);
    removeProofFiles(proofRows.map((r) => r.proof_image));

    res.json({
      success: true,
      message: `${result.affectedRows || 0} akun pengguna berhasil dihapus!`,
      deletedCount: result.affectedRows || 0,
    });
  } catch (err) {
    console.error('Bulk delete users error:', err);
    res.status(500).json({ success: false, message: 'Gagal menghapus pengguna terpilih.' });
  }
});

// Admin Get Settings (Never expose raw jap_api_key over HTTP)
app.get('/api/admin/settings', verifyAdmin, async (req, res) => {
  try {
    const settings = await getAllSettings();
    let bankAccounts = [];
    try {
      bankAccounts = JSON.parse(settings.bank_accounts || '[]');
    } catch (e) {
      bankAccounts = [];
    }

    const hasJapKey = Boolean(settings.jap_api_key && settings.jap_api_key.trim().length > 0);

    res.json({
      success: true,
      data: {
        ...settings,
        jap_api_key: '',
        jap_api_key_masked: hasJapKey ? maskApiKey(settings.jap_api_key) : '',
        has_jap_api_key: hasJapKey,
        bank_accounts: bankAccounts,
      },
    });
  } catch (err) {
    console.error('Admin settings error:', err);
    res.status(500).json({ success: false, message: 'Gagal mengambil pengaturan.' });
  }
});

// Admin Update Settings (Preserves existing jap_api_key unless a new one is provided)
app.put('/api/admin/settings', verifyAdmin, async (req, res) => {
  try {
    const {
      jap_api_url,
      jap_api_key,
      clear_jap_api_key,
      usd_to_idr_rate,
      global_markup_percent,
      site_name,
      site_tagline,
      site_announcement,
      contact_whatsapp,
      contact_telegram,
      contact_email,
      min_deposit,
      bank_accounts,
    } = req.body;

    if (jap_api_url && !isSafeProviderUrl(String(jap_api_url).trim())) {
      return res.status(400).json({ success: false, message: 'URL API JAP tidak valid atau mengarah ke jaringan lokal.' });
    }

    if (usd_to_idr_rate !== undefined && usd_to_idr_rate !== '') {
      const rateNum = Number(usd_to_idr_rate);
      if (!Number.isFinite(rateNum) || rateNum <= 0) {
        return res.status(400).json({ success: false, message: 'Kurs USD ke IDR harus lebih dari 0.' });
      }
    }

    if (global_markup_percent !== undefined && global_markup_percent !== '') {
      const markupNum = Number(global_markup_percent);
      if (!Number.isFinite(markupNum) || markupNum < 0 || markupNum > 1000) {
        return res.status(400).json({ success: false, message: 'Markup global harus antara 0% hingga 1000%.' });
      }
    }

    if (min_deposit !== undefined && min_deposit !== '') {
      const minDepNum = Number(min_deposit);
      if (!Number.isFinite(minDepNum) || minDepNum < 1000) {
        return res.status(400).json({ success: false, message: 'Minimal deposit minimal Rp 1.000.' });
      }
    }

    // Only update jap_api_key if admin typed a new non-masked key or requested clearing
    let nextJapKey;
    if (clear_jap_api_key === true) {
      nextJapKey = '';
    } else if (typeof jap_api_key === 'string' && jap_api_key.trim().length > 0 && !jap_api_key.includes('••')) {
      nextJapKey = jap_api_key.trim();
    }

    const updates = {
      jap_api_url: jap_api_url !== undefined ? String(jap_api_url).trim() : undefined,
      jap_api_key: nextJapKey,
      usd_to_idr_rate: usd_to_idr_rate !== undefined && usd_to_idr_rate !== '' ? String(Number(usd_to_idr_rate)) : undefined,
      global_markup_percent: global_markup_percent !== undefined && global_markup_percent !== '' ? String(Number(global_markup_percent)) : undefined,
      site_name,
      site_tagline,
      site_announcement,
      contact_whatsapp: contact_whatsapp !== undefined ? (String(contact_whatsapp).trim() || '082214094779') : undefined,
      contact_telegram,
      contact_email,
      min_deposit: min_deposit !== undefined && min_deposit !== '' ? String(Number(min_deposit)) : undefined,
      bank_accounts: bank_accounts ? (typeof bank_accounts === 'string' ? bank_accounts : JSON.stringify(bank_accounts)) : undefined,
    };

    for (const key in updates) {
      if (updates[key] !== undefined) {
        await pool.execute(
          'INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?',
          [key, updates[key], updates[key]]
        );
      }
    }

    res.json({ success: true, message: 'Pengaturan website berhasil disimpan!' });
  } catch (err) {
    console.error('Update settings error:', err);
    res.status(500).json({ success: false, message: 'Gagal menyimpan pengaturan.' });
  }
});

// Admin Test JAP Connection (Uses stored key if input is blank/masked)
app.post('/api/admin/settings/test-jap', verifyAdmin, async (req, res) => {
  try {
    const { api_url, api_key } = req.body;
    const url = (api_url && String(api_url).trim()) || (await getSetting('jap_api_url', 'https://justanotherpanel.com/api/v2'));
    const submittedKey = typeof api_key === 'string' && !api_key.includes('••') ? api_key.trim() : '';
    const key = submittedKey || (await getSetting('jap_api_key', ''));

    if (!isSafeProviderUrl(url)) {
      return res.status(400).json({ success: false, message: 'URL API JAP tidak valid atau tidak diizinkan.' });
    }

    if (!key) {
      return res.status(400).json({ success: false, message: 'Masukkan API Key JAP untuk melakukan pengujian.' });
    }

    const formData = new URLSearchParams();
    formData.append('key', key);
    formData.append('action', 'balance');

    const data = await postJapForm(url, formData, 15000);

    if (data && data.balance !== undefined) {
      return res.json({
        success: true,
        message: 'Koneksi ke JAP berhasil terhubung!',
        balance: data.balance,
        currency: data.currency || 'USD',
      });
    }

    res.status(400).json({
      success: false,
      message: 'Koneksi gagal atau API Key salah: ' + sanitizeProviderError(JSON.stringify(data)),
    });
  } catch (err) {
    const safeErr = sanitizeProviderError(err.message);
    console.error('Test JAP error:', safeErr);
    res.status(500).json({
      success: false,
      message: `Gagal terhubung ke JAP (${safeErr}). Pastikan URL dan API Key benar.`,
    });
  }
});

// Root & Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', server: 'KingBuzzer API Server', time: new Date() });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Express Error:', err);
  res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
});

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 KingBuzzer Backend API is running on http://localhost:${PORT}`);
});
