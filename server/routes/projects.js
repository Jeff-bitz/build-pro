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
            `SELECT p.*, c.Client_name, c.Phone_No, c.Email
             FROM Project_table p
             JOIN Client_table c ON p.Client_id = c.Client_Id`,
            [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

router.post('/', authenticate, async (req, res) => {
    const { project_id, project_name, site_location, client_id, start_date, end_date, total_budget, amount_paid, amount_remaining } = req.body;
    console.log('Dates received:', start_date, end_date);
    let conn;
    try {
        conn = await getConnection();
        await conn.execute(
            `INSERT INTO Project_table (Project_id, Project_name, Site_Location, Client_id, Start_Date, End_date, Total_budget, Amount_paid, Amount_remaining) VALUES (:project_id, :project_name, :site_location, :client_id, TO_DATE(SUBSTR(:start_date,1,10),'YYYY-MM-DD'), TO_DATE(SUBSTR(:end_date,1,10),'YYYY-MM-DD'), :total_budget, :amount_paid, :amount_remaining)`,
            { project_id, project_name, site_location, client_id, start_date, end_date, total_budget, amount_paid, amount_remaining },
            { autoCommit: true }
        );
        res.json({ message: 'Project added successfully' });
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

router.put('/:id', authenticate, async (req, res) => {
    const { project_name, site_location, client_id, start_date, end_date, total_budget, amount_paid } = req.body;
    let conn;
    try {
        conn = await getConnection();
        await conn.execute(
            `UPDATE Project_table SET Project_name=:project_name, Site_Location=:site_location, Client_id=:client_id, Start_Date=TO_DATE(SUBSTR(:start_date,1,10),'YYYY-MM-DD'), End_date=TO_DATE(SUBSTR(:end_date,1,10),'YYYY-MM-DD'), Total_budget=:total_budget, Amount_paid=:amount_paid WHERE Project_id=:id`,
            { project_name, site_location, client_id, start_date, end_date, total_budget, amount_paid, id: req.params.id },
            { autoCommit: true }
        );
        res.json({ message: 'Project updated' });
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

router.delete('/:id', authenticate, async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        await conn.execute(`DELETE FROM Project_table WHERE Project_id = :id`, { id: req.params.id }, { autoCommit: true });
        res.json({ message: 'Deleted' });
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

module.exports = router;
