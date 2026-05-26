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
            `SELECT * FROM Client_table`,
            [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    } finally {
        if (conn) await conn.close();
    }
});

router.post('/', authenticate, async (req, res) => {
    const { client_id, client_name, address, email, phone_no } = req.body;
    let conn;
    try {
        conn = await getConnection();
        await conn.execute(
            `INSERT INTO Client_table (Client_Id, Client_name, Address, Email, Phone_No) VALUES (:client_id, :client_name, :address, :email, :phone_no)`,
            { client_id, client_name, address, email, phone_no },
            { autoCommit: true }
        );
        res.json({ message: 'Client added successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    } finally {
        if (conn) await conn.close();
    }
});

module.exports = router;

router.delete('/:id', authenticate, async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        await conn.execute(`DELETE FROM Client_table WHERE Client_Id = :id`, { id: req.params.id }, { autoCommit: true });
        res.json({ message: 'Deleted' });
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

router.put('/:id', authenticate, async (req, res) => {
    const { client_name, address, email, phone_no } = req.body;
    let conn;
    try {
        conn = await getConnection();
        await conn.execute(
            `UPDATE Client_table SET Client_name=:client_name, Address=:address, Email=:email, Phone_No=:phone_no WHERE Client_Id=:id`,
            { client_name, address, email, phone_no, id: req.params.id },
            { autoCommit: true }
        );
        res.json({ message: 'Client updated' });
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});
