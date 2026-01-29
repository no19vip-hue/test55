const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const port = process.env.PORT || 3000;

// إعدادات الاتصال بـ Railway
// ملاحظة: ريلواي بيعطي الـ DATABASE_URL تلقائياً في البيئة
const pool = new Pool({
    connectionString: process.env.DATABASE_URL || "postgresql://postgres:mtCVMdqrzhSTQvfiLYpdjSHRtLbVJpqD@postgres.railway.internal:5432/railway",
    ssl: { rejectUnauthorized: false }
});

app.use(cors());
app.use(bodyParser.json());

// وظيفة لإنشاء الجداول تلقائياً عند بدء التشغيل
const initDB = async () => {
    const queryText = `
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS posts (
            id SERIAL PRIMARY KEY,
            username TEXT NOT NULL,
            content TEXT,
            image_url TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS messages (
            id SERIAL PRIMARY KEY,
            sender TEXT NOT NULL,
            content TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `;
    try {
        await pool.query(queryText);
        console.log("تم التأكد من وجود الجداول بنجاح ✅");
    } catch (err) {
        console.error("خطأ في إنشاء الجداول ❌", err);
    }
};

initDB();

// --- Routes ---

app.post('/register', async (req, res) => {
    const { username, password } = req.body;
    try {
        const result = await pool.query(
            'INSERT INTO users (username, password) VALUES ($1, $2) RETURNING *',
            [username, password]
        );
        res.status(201).json({ success: true, user: result.rows[0] });
    } catch (err) {
        res.status(500).json({ success: false, error: "المستخدم موجود بالفعل" });
    }
});

app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const result = await pool.query(
            'SELECT * FROM users WHERE username = $1 AND password = $2',
            [username, password]
        );
        if (result.rows.length > 0) {
            res.json({ success: true, user: result.rows[0] });
        } else {
            res.status(401).json({ success: false, error: "بيانات خاطئة" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
});

app.get('/posts', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM posts ORDER BY created_at DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json(err);
    }
});

app.post('/posts', async (req, res) => {
    const { username, content, image_url } = req.body;
    try {
        const result = await pool.query(
            'INSERT INTO posts (username, content, image_url) VALUES ($1, $2, $3) RETURNING *',
            [username, content, image_url]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json(err);
    }
});

app.listen(port, () => {
    console.log(`السيرفر شغال على بورت ${port}`);
});