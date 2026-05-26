const { authenticate } = require('../middleware/auth');
const express = require('express');
const router = express.Router();
const { getConnection } = require('../db');
const oracledb = require('oracledb');

router.get('/', authenticate, async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(
            `SELECT * FROM Employee_Payments ORDER BY Transaction_date DESC`,
            [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

router.post('/', authenticate, async (req, res) => {
    const { reference_id, amount, transaction_date, payment_method, status } = req.body;
    let conn;
    try {
        conn = await getConnection();
        await conn.execute(
            `INSERT INTO Employee_Payments (Transaction_date, Amount, Reference_id, Payment_Method, Status)
             VALUES (TO_DATE(SUBSTR(:transaction_date,1,10),'YYYY-MM-DD'), :amount, :reference_id, :payment_method, :status)`,
            { reference_id, amount, transaction_date, payment_method, status },
            { autoCommit: true }
        );
        res.json({ message: 'Payment added' });
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

module.exports = router;
