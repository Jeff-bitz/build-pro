const express = require('express');
const router = express.Router();
const { getConnection } = require('../db');
const oracledb = require('oracledb');
const { authenticate } = require('../middleware/auth');

router.get('/', authenticate, async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(
            `SELECT e.*, s.Company_name as Supplier_name
             FROM Equipment_details e
             JOIN Supplier_details s ON e.Supplier_id = s.Supplier_id`,
            [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

router.post('/', authenticate, async (req, res) => {
    const { equipment_id, equipment_name, serial_number, purchase_date, last_service_date, supplier_id } = req.body;
    let conn;
    try {
        conn = await getConnection();
        await conn.execute(
            `INSERT INTO Equipment_details VALUES (:equipment_id, :equipment_name, :serial_number, TO_DATE(SUBSTR(:purchase_date,1,10),'YYYY-MM-DD'), TO_DATE(SUBSTR(:last_service_date,1,10),'YYYY-MM-DD'), :supplier_id)`,
            { equipment_id, equipment_name, serial_number, purchase_date, last_service_date, supplier_id },
            { autoCommit: true }
        );
        res.json({ message: 'Equipment added successfully' });
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

router.put('/:id', authenticate, async (req, res) => {
    const { equipment_name, serial_number, purchase_date, last_service_date, supplier_id } = req.body;
    let conn;
    try {
        conn = await getConnection();
        await conn.execute(
            `UPDATE Equipment_details SET Equipment_name=:equipment_name, M_Serial_number=:serial_number, Purchase_date=TO_DATE(SUBSTR(:purchase_date,1,10),'YYYY-MM-DD'), Last_Service_date=TO_DATE(SUBSTR(:last_service_date,1,10),'YYYY-MM-DD'), Supplier_id=:supplier_id WHERE Equipment_id=:id`,
            { equipment_name, serial_number, purchase_date, last_service_date, supplier_id, id: req.params.id },
            { autoCommit: true }
        );
        res.json({ message: 'Equipment updated' });
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

router.delete('/:id', authenticate, async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        await conn.execute(`DELETE FROM Equipment_details WHERE Equipment_id = :id`, { id: req.params.id }, { autoCommit: true });
        res.json({ message: 'Deleted' });
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

module.exports = router;
