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
            `SELECT m.*, s.Company_name as Supplier_name
             FROM Material_table m
             JOIN Supplier_details s ON m.Supplier_id = s.Supplier_id`,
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
    const { material_id, material_name, category, units, unit_price, supplier_id, t_material_price } = req.body;
    let conn;
    try {
        conn = await getConnection();
        await conn.execute(
            `INSERT INTO Material_table VALUES (:material_id, :material_name, :category, :units, :unit_price, :supplier_id, :t_material_price)`,
            { material_id, material_name, category, units, unit_price, supplier_id, t_material_price },
            { autoCommit: true }
        );
        res.json({ message: 'Material added successfully' });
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
        await conn.execute(`DELETE FROM Material_table WHERE Material_id = :id`, { id: req.params.id }, { autoCommit: true });
        res.json({ message: 'Deleted' });
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

router.put('/:id', authenticate, async (req, res) => {
    const { material_name, category, units, unit_price, supplier_id } = req.body;
    let conn;
    try {
        conn = await getConnection();
        await conn.execute(
            `UPDATE Material_table SET Material_name=:material_name, Category=:category, Units=:units, Unit_Price=:unit_price, Supplier_id=:supplier_id WHERE Material_id=:id`,
            { material_name, category, units, unit_price, supplier_id, id: req.params.id },
            { autoCommit: true }
        );
        res.json({ message: 'Material updated' });
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});
