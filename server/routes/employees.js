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
            `SELECT * FROM Employee_details`,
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
    const { employee_id, first_name, last_name, staff_category, job_title, reg_number, hire_date, payment_cycle } = req.body;
    let conn;
    try {
        conn = await getConnection();
        await conn.execute(
            `INSERT INTO Employee_details (Employee_id, First_name, Last_name, Staff_category, Job_title, Registration_number, Hire_date, Payment_cycle) VALUES (:employee_id, :first_name, :last_name, :staff_category, :job_title, :reg_number, TO_DATE(SUBSTR(:hire_date,1,10),'YYYY-MM-DD'), :payment_cycle)`,
            { employee_id, first_name, last_name, staff_category, job_title, reg_number, hire_date, payment_cycle },
            { autoCommit: true }
        );
        res.json({ message: 'Employee added successfully' });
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
        await conn.execute(`DELETE FROM Employee_details WHERE Employee_id = :id`, { id: req.params.id }, { autoCommit: true });
        res.json({ message: 'Deleted' });
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

router.put('/:id', authenticate, async (req, res) => {
    const { first_name, last_name, staff_category, job_title, reg_number, hire_date, payment_cycle } = req.body;
    let conn;
    try {
        conn = await getConnection();
        await conn.execute(
            `UPDATE Employee_details SET First_name=:first_name, Last_name=:last_name, Staff_category=:staff_category, Job_title=:job_title, Registration_number=:reg_number, Hire_date=TO_DATE(SUBSTR(:hire_date,1,10),'YYYY-MM-DD'), Payment_cycle=:payment_cycle WHERE Employee_id=:id`,
            { first_name, last_name, staff_category, job_title, reg_number, hire_date, payment_cycle, id: req.params.id },
            { autoCommit: true }
        );
        res.json({ message: 'Employee updated' });
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});
