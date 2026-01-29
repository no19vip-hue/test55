const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();

// إعدادات CORS للسماح بالاتصال من أي مكان (خصوصاً لملفات الـ HTML المحلية)
app.use(cors());
app.use(express.json());

// الربط بقاعدة البيانات باستخدام المتغير اللي ضفته في ريلواي
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false // ضروري جداً للاتصال بقواعد بيانات ريلواي الخارجية
    }
});

// وظيفة إنشاء الجداول تلقائياً
const initDB = async () => {
    try {
        const client = await pool.connect();
        console.log("Successfully connected to Postgres!");
        
        // إنشاء الجداول
        await client.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                username TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS posts (
                id SERIAL PRIMARY KEY,
                username TEXT NOT NULL,
                content TEXT,
                image_url TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        
        console.log("Tables validated/created successfully.");
        client.release();
    } catch (err) {
        console.error("Database initialization error:", err.message);
    }
};

// تشغيل التهيئة
initDB();

// الصفحة الرئيسية للسيرفر
app.get('/', (req, res) => {
    res.send('Server is running and Database is connected, Sief!');
});

// مسار جلب البوستات
app.get('/posts', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM posts ORDER BY created_at DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// مسار التسجيل
app.post('/register', async (req, res) => {
    const { username, password } = req.body;
    try {
        await pool.query('INSERT INTO users (username, password) VALUES ($1, $2)', [username, password]);
        res.json({ success: true });
    } catch (err) {
        res.status(400).json({ error: "اسم المستخدم موجود مسبقاً" });
    }
});

// مسار تسجيل الدخول
app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const result = await pool.query('SELECT * FROM users WHERE username = $1 AND password = $2', [username, password]);
        if (result.rows.length > 0) {
            res.json({ success: true });
        } else {
            res.status(401).json({ error: "بيانات الدخول غير صحيحة" });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// مسار إضافة بوست جديد
app.post('/posts', async (req, res) => {
    const { username, content, image_url } = req.body;
    try {
        await pool.query('INSERT INTO posts (username, content, image_url) VALUES ($1, $2, $3)', [username, content, image_url]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// تحديد البورت من ريلواي
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is live on port ${PORT}`);
});
