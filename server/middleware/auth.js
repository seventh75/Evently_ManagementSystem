// Authentication middleware verifies the JWT stored in the httpOnly cookie.
const jwt = require('jsonwebtoken');

function requireAuth(req, res, next) {
    const token = req.cookies.evently_token;
    if (!token) return res.status(401).json({ error: 'Authentication required.' });
    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        if (!payload.userId) return res.status(401).json({ error: 'Authentication required.' });
        req.userId = payload.userId;
        return next();
    } catch (error) {
        return res.status(401).json({ error: 'Authentication required.' });
    }
}

module.exports = { requireAuth };
