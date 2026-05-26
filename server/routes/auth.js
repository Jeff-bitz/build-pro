const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { getConnection } = require('../db');
const oracledb = require('oracledb');

const SECRET = process.env.JWT_SECRET || 'buildpro_secret_key';

// LOGIN
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(
            `SELECT User_id, Username, Full_name, Password_hash, Role, Permissions FROM App_Users WHERE Username = :username`,
            { username },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        if (!result.rows.length) {
            return res.status(401).json({ error: 'Invalid username or password' });
        }
        const user = result.rows[0];
        const hash = user.PASSWORD_HASH || user.password_hash;
        const valid = await bcrypt.compare(password, hash);
        if (!valid) {
            return res.status(401).json({ error: 'Invalid username or password' });
        }
        const payload = {
            user_id: user.USER_ID || user.user_id,
            username: user.USERNAME || user.username,
            role: user.ROLE || user.role,
            full_name: user.FULL_NAME || user.full_name,
            permissions: user.PERMISSIONS || user.permissions
        };
        const token = jwt.sign(payload, SECRET, { expiresIn: '8h' });
        res.json({ token, user: {
            username: payload.username,
            full_name: payload.full_name,
            role: payload.role,
            permissions: payload.permissions
        }});
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: err.message });
    } finally {
        if (conn) await conn.close();
    }
});

// REGISTER USER (admin only)
router.post('/register', async (req, res) => {
    const { username, full_name, password, role, permissions } = req.body;
    let conn;
    try {
        conn = await getConnection();
        const hash = await bcrypt.hash(password, 10);
        const user_id = uuidv4();
        await conn.execute(
            `INSERT INTO App_Users VALUES (:user_id, :username, :full_name, :hash, :role, :permissions)`,
            { user_id, username, full_name, hash, role, permissions: Array.isArray(permissions) ? permissions.join(',') : permissions },
            { autoCommit: true }
        );
        res.json({ message: 'User created successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    } finally {
        if (conn) await conn.close();
    }
});

// GET ALL USERS
router.get('/users', async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(
            `SELECT User_id, Username, Full_name, Role, Permissions FROM App_Users ORDER BY Role`,
            [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    } finally {
        if (conn) await conn.close();
    }
});

// DELETE USER
router.delete('/users/:username', async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        await conn.execute(
            `DELETE FROM App_Users WHERE Username = :username AND Username != 'admin'`,
            { username: req.params.username },
            { autoCommit: true }
        );
        res.json({ message: 'User deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    } finally {
        if (conn) await conn.close();
    }
});

module.exports = router;
