const crypto = require('crypto');
const mongoose = require('mongoose');
const User = require('../models/User');

const hashPassword = (password) => {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
    return `${salt}:${derived}`;
};

const verifyPassword = (password, storedHash = '') => {
    const [salt, keyHex] = String(storedHash).split(':');
    if (!salt || !keyHex) return false;
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derivedBuf = crypto.scryptSync(String(password), salt, 64);
    if (keyBuf.length !== derivedBuf.length) return false;
    return crypto.timingSafeEqual(keyBuf, derivedBuf);
};

const toPublicUser = (doc) => ({
    id: doc._id,
    name: doc.name,
    email: doc.email,
    createdAt: doc.createdAt,
    lastLoginAt: doc.lastLoginAt
});

// POST /api/auth/register
exports.registerUser = async (req, res) => {
    if (mongoose.connection.readyState !== 1) {
        return res.status(503).json({ message: 'Database unavailable' });
    }
    try {
        const name = String(req.body?.name || '').trim();
        const email = String(req.body?.email || '').trim().toLowerCase();
        const password = String(req.body?.password || '');

        if (!name || !email || password.length < 4) {
            return res.status(400).json({ message: 'Name, valid email, and password (4+ chars) are required.' });
        }

        const existing = await User.findOne({ email });
        if (existing) {
            return res.status(409).json({ message: 'An account with this email already exists. Please sign in instead.' });
        }

        const user = await User.create({
            name,
            email,
            passwordHash: hashPassword(password),
            lastLoginAt: new Date()
        });

        res.status(201).json({ user: toPublicUser(user) });
    } catch (err) {
        res.status(500).json({ message: 'Error creating user account', error: err.message });
    }
};

// POST /api/auth/login
exports.loginUser = async (req, res) => {
    if (mongoose.connection.readyState !== 1) {
        return res.status(503).json({ message: 'Database unavailable' });
    }
    try {
        const email = String(req.body?.email || '').trim().toLowerCase();
        const password = String(req.body?.password || '');

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required.' });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'No account found for this email. Click "Create an account" below to register.' });
        }

        if (!verifyPassword(password, user.passwordHash)) {
            return res.status(401).json({ message: 'Incorrect password. Please try again.' });
        }

        user.lastLoginAt = new Date();
        await user.save();

        res.status(200).json({ user: toPublicUser(user) });
    } catch (err) {
        res.status(500).json({ message: 'Error signing in', error: err.message });
    }
};

// GET /api/auth/users
exports.listUsers = async (req, res) => {
    if (mongoose.connection.readyState !== 1) {
        return res.status(503).json({ message: 'Database unavailable' });
    }
    try {
        const users = await User.find({}, 'name email createdAt lastLoginAt').sort({ lastLoginAt: -1 });
        res.status(200).json(users);
    } catch (err) {
        res.status(500).json({ message: 'Error loading users', error: err.message });
    }
};
