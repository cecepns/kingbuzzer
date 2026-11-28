const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function seed() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'kingbuzzer_db',
    port: process.env.DB_PORT || 3306,
  });

  console.log('🌱 Connected to MySQL. Seeding KingBuzzer data...');

  const adminPass = await bcrypt.hash('admin123', 10);
  const userPass = await bcrypt.hash('user123', 10);

  // 1. Insert Users
  await connection.execute(`
    INSERT INTO users (name, username, email, password, phone, balance, role, status)
    VALUES 
    ('Super Admin KingBuzzer', 'admin', 'admin@kingbuzzer.id', ?, '081234567890', 1000000.00, 'admin', 'active'),
    ('Demo Customer', 'customer', 'customer@gmail.com', ?, '089876543210', 250000.00, 'user', 'active')
    ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP
  `, [adminPass, userPass]);

  // 2. Insert Sample SMM Services (JAP model)
  const sampleServices = [
    // Instagram
    {
      provider_service_id: 101,
      category: 'Instagram Followers',
      name: 'Instagram Followers Indonesia [Real Aktif - Garansi 30 Hari - Kecepatan 5K/Hari]',
      type: 'Default',
      rate_usd: 1.25, // ~$1.25 per 1k
      min_quantity: 100,
      max_quantity: 50000,
      refill: 1,
      cancel: 1,
      custom_rate_idr: null,
      custom_markup_percent: null,
      description: 'Followers real Indonesia bergaransi 30 hari. Input link profil Instagram lengkap. Akun jangan di-private!'
    },
    {
      provider_service_id: 102,
      category: 'Instagram Followers',
      name: 'Instagram Followers Worldwide [Instant - HQ - Non Drop]',
      type: 'Default',
      rate_usd: 0.85,
      min_quantity: 50,
      max_quantity: 100000,
      refill: 1,
      cancel: 1,
      custom_rate_idr: null,
      custom_markup_percent: null,
      description: 'Layanan followers global kualitas terbaik. Mulai 0-10 menit setelah order.'
    },
    {
      provider_service_id: 103,
      category: 'Instagram Likes',
      name: 'Instagram Likes Real HQ [Proses Kilat 1-5 Menit - Murah]',
      type: 'Default',
      rate_usd: 0.18,
      min_quantity: 50,
      max_quantity: 50000,
      refill: 0,
      cancel: 0,
      custom_rate_idr: null,
      custom_markup_percent: null,
      description: 'Likes instan untuk postingan Instagram (foto/reels). Masukkan link postingan valid.'
    },
    {
      provider_service_id: 104,
      category: 'Instagram Views',
      name: 'Instagram Reels Views [Super Instant - Hingga 1 Juta Views]',
      type: 'Default',
      rate_usd: 0.05,
      min_quantity: 500,
      max_quantity: 1000000,
      refill: 0,
      cancel: 0,
      custom_rate_idr: null,
      custom_markup_percent: null,
      description: 'Views reels langsung masuk, meningkatkan algoritma FYP Instagram Anda.'
    },
    // TikTok
    {
      provider_service_id: 201,
      category: 'TikTok Followers',
      name: 'TikTok Followers Aktif [High Quality - Garansi Refill 30 Hari]',
      type: 'Default',
      rate_usd: 2.10,
      min_quantity: 100,
      max_quantity: 30000,
      refill: 1,
      cancel: 1,
      custom_rate_idr: null,
      custom_markup_percent: null,
      description: 'Menambah followers akun TikTok untuk membuka fitur live stream dan keranjang kuning.'
    },
    {
      provider_service_id: 202,
      category: 'TikTok Views',
      name: 'TikTok Video Views [FYP Booster - Sangat Cepat - Max 10M]',
      type: 'Default',
      rate_usd: 0.02,
      min_quantity: 1000,
      max_quantity: 10000000,
      refill: 0,
      cancel: 0,
      custom_rate_idr: null,
      custom_markup_percent: null,
      description: 'Views TikTok langsung meluncur dalam hitungan detik. Bagus untuk trigger FYP.'
    },
    {
      provider_service_id: 203,
      category: 'TikTok Likes',
      name: 'TikTok Likes Indonesia & Global [Real Quality - Instant]',
      type: 'Default',
      rate_usd: 0.45,
      min_quantity: 100,
      max_quantity: 50000,
      refill: 1,
      cancel: 0,
      custom_rate_idr: null,
      custom_markup_percent: null,
      description: 'Likes video TikTok real, stabil dan aman untuk akun.'
    },
    // YouTube
    {
      provider_service_id: 301,
      category: 'YouTube Subscribers',
      name: 'YouTube Subscribers [Non Drop - Monetisasi Safe - Garansi 60 Hari]',
      type: 'Default',
      rate_usd: 8.50,
      min_quantity: 50,
      max_quantity: 10000,
      refill: 1,
      cancel: 1,
      custom_rate_idr: null,
      custom_markup_percent: null,
      description: 'Subscribers organik aman monetisasi AdSense. Masukkan link channel YouTube.'
    },
    {
      provider_service_id: 302,
      category: 'YouTube Views',
      name: 'YouTube Video Views [High Retention 2-5 Menit - Garansi Non Drop]',
      type: 'Default',
      rate_usd: 1.80,
      min_quantity: 500,
      max_quantity: 200000,
      refill: 1,
      cancel: 1,
      custom_rate_idr: null,
      custom_markup_percent: null,
      description: 'Jam tayang dan views berkualitas untuk video YouTube Anda.'
    },
    // Twitter / X
    {
      provider_service_id: 401,
      category: 'Twitter / X',
      name: 'Twitter (X) Followers [Real Profiles - Stable Speed]',
      type: 'Default',
      rate_usd: 3.20,
      min_quantity: 100,
      max_quantity: 20000,
      refill: 1,
      cancel: 1,
      custom_rate_idr: null,
      custom_markup_percent: null,
      description: 'Followers akun Twitter / X berprofil lengkap.'
    },
    // Telegram
    {
      provider_service_id: 501,
      category: 'Telegram',
      name: 'Telegram Channel / Group Members [Global HQ - Non Drop 30D]',
      type: 'Default',
      rate_usd: 1.10,
      min_quantity: 100,
      max_quantity: 50000,
      refill: 1,
      cancel: 1,
      custom_rate_idr: null,
      custom_markup_percent: null,
      description: 'Member channel/grup publik Telegram. Masukkan link t.me/username.'
    }
  ];

  await connection.execute('DELETE FROM services');
  for (const s of sampleServices) {
    await connection.execute(`
      INSERT INTO services (provider_service_id, category, name, type, rate_usd, min_quantity, max_quantity, refill, cancel, custom_rate_idr, custom_markup_percent, is_active, show_on_home, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?)
    `, [
      s.provider_service_id,
      s.category,
      s.name,
      s.type,
      s.rate_usd,
      s.min_quantity,
      s.max_quantity,
      s.refill,
      s.cancel,
      s.custom_rate_idr,
      s.custom_markup_percent,
      s.description
    ]);
  }

  // 3. Insert Sample Orders
  const [userRows] = await connection.execute('SELECT id FROM users WHERE username = "customer"');
  const userId = userRows[0]?.id;
  const [serviceRows] = await connection.execute('SELECT id, rate_usd FROM services LIMIT 3');

  if (userId && serviceRows.length > 0) {
    await connection.execute('DELETE FROM orders');
    const sampleOrders = [
      {
        order_code: 'KB-20261012-0001',
        service_id: serviceRows[0].id,
        target_link: 'https://instagram.com/fashion_trend_id',
        quantity: 1000,
        price_idr: 25000.00,
        rate_idr_per_1k: 25000.00,
        cost_usd: 1.25,
        status: 'Completed',
        start_count: '1240',
        remains: '0'
      },
      {
        order_code: 'KB-20261012-0002',
        service_id: serviceRows[1].id,
        target_link: 'https://tiktok.com/@creative_creator_id',
        quantity: 500,
        price_idr: 8500.00,
        rate_idr_per_1k: 17000.00,
        cost_usd: 0.425,
        status: 'In Progress',
        start_count: '5400',
        remains: '200'
      },
      {
        order_code: 'KB-20261012-0003',
        service_id: serviceRows[2].id,
        target_link: 'https://instagram.com/p/C89xYz1234',
        quantity: 2000,
        price_idr: 7200.00,
        rate_idr_per_1k: 3600.00,
        cost_usd: 0.36,
        status: 'Pending',
        start_count: '82',
        remains: '2000'
      }
    ];

    for (const ord of sampleOrders) {
      await connection.execute(`
        INSERT INTO orders (order_code, user_id, service_id, target_link, quantity, price_idr, rate_idr_per_1k, cost_usd, status, start_count, remains)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        ord.order_code,
        userId,
        ord.service_id,
        ord.target_link,
        ord.quantity,
        ord.price_idr,
        ord.rate_idr_per_1k,
        ord.cost_usd,
        ord.status,
        ord.start_count,
        ord.remains
      ]);
    }

    // Insert sample deposit
    await connection.execute('DELETE FROM deposits');
    await connection.execute(`
      INSERT INTO deposits (deposit_code, user_id, amount, unique_code, total_transfer, payment_method, status, notes)
      VALUES 
      ('DEP-20261012-0001', ?, 250000, 142, 250142, 'BCA', 'approved', 'Topup saldo pertama via transfer BCA'),
      ('DEP-20261012-0002', ?, 100000, 319, 100319, 'QRIS', 'pending', 'Menunggu pembayaran QRIS')
    `, [userId, userId]);

    // Insert balance mutation
    await connection.execute('DELETE FROM balance_mutations');
    await connection.execute(`
      INSERT INTO balance_mutations (user_id, type, amount, balance_before, balance_after, reference_type, description)
      VALUES 
      (?, 'credit', 250000.00, 0.00, 250000.00, 'deposit', 'Deposit Saldo ID DEP-20261012-0001 via BCA'),
      (?, 'debit', 25000.00, 250000.00, 225000.00, 'order', 'Pemesanan KB-20261012-0001')
    `, [userId, userId]);
  }

  console.log('✅ Seed successful!');
  console.log('👤 Admin: admin / admin123');
  console.log('👤 Customer: customer / user123');
  await connection.end();
}

seed().catch(err => {
  console.error('❌ Seed error:', err);
  process.exit(1);
});
