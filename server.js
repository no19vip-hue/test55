const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
// سيف: اتأكد إن الـ CORS مفتوح عشان الـ HTML يكلم السيرفر
app.use(cors());
app.use(express.json());

// الربط بقاعدة بيانات ريلواي (Postgres)
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

// صفحة تجربة عشان "Cannot GET /" تختفي
app.get('/', (req, res) => {
    res.send('Server is running perfectly, Sief!');
});

// مسارات الداتا
app.get('/posts', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM posts ORDER BY created_at DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/register', async (req, res) => {
    const { username, password } = req.body;
    try {
        await pool.query('INSERT INTO users (username, password) VALUES ($1, $2)', [username, password]);
        res.json({ success: true });
    } catch (err) {
        res.status(400).json({ error: "User already exists" });
    }
});

app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const result = await pool.query('SELECT * FROM users WHERE username = $1 AND password = $2', [username, password]);
        if (result.rows.length > 0) res.json({ success: true });
        else res.status(401).json({ error: "Invalid credentials" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/posts', async (req, res) => {
    const { username, content, image_url } = req.body;
    try {
        await pool.query('INSERT INTO posts (username, content, image_url) VALUES ($1, $2, $3)', [username, content, image_url]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server on port ${PORT}`);
});
