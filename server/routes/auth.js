// Authentication routes use bcrypt and parameterized MySQL queries.
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const validators = [
    body('email').isEmail().withMessage('Please provide a valid email.').normalizeEmail(),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.')
];
const validateRequest = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ error: errors.array()[0].msg });
    return next();
};
const publicUser = (user) => ({
    id: user.id,
    email: user.email,
    firstName: user.first_name,
    lastName: user.last_name,
    role: user.role
});
const setAuthCookie = (res, userId) => res.cookie('evently_token', jwt.sign(
    { userId }, process.env.JWT_SECRET, { expiresIn: '7d' }
), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 604800000 });

router.post('/register', [
    ...validators,
    body('confirmPassword').custom((value, { req }) => value === req.body.password).withMessage('Passwords do not match.'),
    body('firstName').trim().notEmpty().withMessage('First name is required.'),
    body('lastName').trim().notEmpty().withMessage('Last name is required.'),
    body('role').isIn(['attendee', 'organizer']).withMessage('Invalid role.')
], validateRequest, async (req, res, next) => {
    try {
        const { email, firstName, lastName, password, role } = req.body;
        const passwordHash = await bcrypt.hash(password, 12);
        const [result] = await pool.execute(
            'INSERT INTO users (email, first_name, last_name, password_hash, role) VALUES (?, ?, ?, ?, ?)',
            [email, firstName, lastName, passwordHash, role]
        );
        const [rows] = await pool.execute(
            'SELECT id, email, first_name, last_name, role FROM users WHERE id = ?',
            [result.insertId]
        );
        return setAuthCookie(res, result.insertId).status(201).json({ user: publicUser(rows[0]) });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Email already registered' });
        return next(error);
    }
});

router.post('/login', validators, validateRequest, async (req, res, next) => {
    try {
        const [rows] = await pool.execute(
            'SELECT id, email, first_name, last_name, password_hash, role FROM users WHERE email = ?',
            [req.body.email]
        );
        const user = rows[0];
        if (!user || !(await bcrypt.compare(req.body.password, user.password_hash))) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }
        return setAuthCookie(res, user.id).json({ user: publicUser(user) });
    } catch (error) {
        return next(error);
    }
});

router.post('/logout', (req, res) => res.clearCookie('evently_token', {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production'
}).json({ success: true }));

router.get('/me', requireAuth, async (req, res, next) => {
    try {
        const [rows] = await pool.execute(
            'SELECT id, email, first_name, last_name, role FROM users WHERE id = ?',
            [req.userId]
        );
        if (!rows[0]) return res.status(401).json({ error: 'Authentication required.' });
        return res.json({ user: publicUser(rows[0]) });
    } catch (error) {
        return next(error);
    }
});

module.exports = router;
