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
            `SELECT * FROM Supplier_details`,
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
    const { supplier_id, company_name, reg_no, contact, phone, email, address } = req.body;
    let conn;
    try {
        conn = await getConnection();
        await conn.execute(
            `INSERT INTO Supplier_details VALUES (:supplier_id, :company_name, :reg_no, :contact, :email, :address, :phone)`,
            { supplier_id, company_name, reg_no, contact, phone, email, address },
            { autoCommit: true }
        );
        res.json({ message: 'Supplier added successfully' });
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
        await conn.execute(`DELETE FROM Supplier_details WHERE Supplier_id = :id`, { id: req.params.id }, { autoCommit: true });
        res.json({ message: 'Deleted' });
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

router.put('/:id', authenticate, async (req, res) => {
    const { company_name, reg_no, contact, email, phone, address } = req.body;
    let conn;
    try {
        conn = await getConnection();
        await conn.execute(
            `UPDATE Supplier_details SET Company_name=:company_name, Registration_no=:reg_no, Contact_person=:contact, Email_address=:email, Phone_no=:phone, Physical_address=:address WHERE Supplier_id=:id`,
            { company_name, reg_no, contact, email, phone, address, id: req.params.id },
            { autoCommit: true }
        );
        res.json({ message: 'Supplier updated' });
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});
