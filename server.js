// Application entry point for the Express API and static frontend.
require('dotenv').config();
const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const { testConnection } = require('./server/config/db');
const authRoutes = require('./server/routes/auth');

const app = express();
const port = Number(process.env.PORT || 3000);
app.use(cors({ origin: `http://localhost:${port}`, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use('/api/auth', authRoutes);
app.get('/', (req, res) => res.redirect('/login.html'));
app.use(express.static(path.join(__dirname, 'public')));
app.use((error, req, res, next) => {
    console.error(error);
    res.status(500).json({ error: 'Internal server error.' });
});

testConnection().finally(() => {
    app.listen(port, () => console.log(`Evently running at http://localhost:${port}`));
});
