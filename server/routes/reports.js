const express = require('express');
const router = express.Router();
const { getConnection } = require('../db');
const oracledb = require('oracledb');
const { authenticate, adminOnly } = require('../middleware/auth');

// Report 1: Budget per client
router.get('/client-budget', authenticate, adminOnly, async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(`
            SELECT c.Client_name, COUNT(p.Project_id) AS TOTAL_PROJECTS,
                   SUM(p.Total_budget) AS TOTAL_BUDGET,
                   SUM(p.Amount_paid) AS TOTAL_PAID,
                   SUM(p.Amount_remaining) AS TOTAL_REMAINING
            FROM Client_table c
            JOIN Project_table p ON c.Client_Id = p.Client_id
            GROUP BY c.Client_name
            ORDER BY TOTAL_BUDGET DESC`,
            [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

// Report 2: Employee count per category
router.get('/employee-category', authenticate, adminOnly, async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(`
            SELECT Staff_category,
                   COUNT(*) AS TOTAL_EMPLOYEES,
                   COUNT(CASE WHEN Payment_cycle='Monthly' THEN 1 END) AS MONTHLY_PAID,
                   COUNT(CASE WHEN Payment_cycle='Weekly' THEN 1 END) AS WEEKLY_PAID,
                   COUNT(CASE WHEN Payment_cycle='Daily' THEN 1 END) AS DAILY_PAID
            FROM Employee_details
            GROUP BY Staff_category
            ORDER BY TOTAL_EMPLOYEES DESC`,
            [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

// Report 3: Materials cost per supplier
router.get('/supplier-materials', authenticate, adminOnly, async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(`
            SELECT s.Company_name, COUNT(m.Material_id) AS TOTAL_MATERIALS,
                   SUM(m.T_material_price) AS TOTAL_COST
            FROM Supplier_details s
            JOIN Material_table m ON s.Supplier_id = m.Supplier_id
            GROUP BY s.Company_name
            ORDER BY TOTAL_COST DESC`,
            [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

// Report 4: Net profit per project
router.get('/project-profit', authenticate, adminOnly, async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(`
            SELECT p.Project_name, p.Client_id, p.Total_budget,
                   p.Amount_paid,
                   NVL((SELECT SUM(sp.Amount) FROM Suppliers_Payment sp 
                        WHERE sp.Reference_id = p.Project_id), 0) AS SUPPLIER_COST,
                   p.Amount_paid - NVL((SELECT SUM(sp.Amount) FROM Suppliers_Payment sp 
                        WHERE sp.Reference_id = p.Project_id), 0) AS NET_PROFIT
            FROM Project_table p
            ORDER BY NET_PROFIT DESC`,
            [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

// Report 5: Equipment per supplier
router.get('/supplier-equipment', authenticate, adminOnly, async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(`
            SELECT s.Company_name, COUNT(e.Equipment_id) AS TOTAL_EQUIPMENT
            FROM Supplier_details s
            JOIN Equipment_details e ON s.Supplier_id = e.Supplier_id
            GROUP BY s.Company_name
            ORDER BY TOTAL_EQUIPMENT DESC`,
            [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

// Report 6: Window functions - project budget ranking
router.get('/budget-ranking', authenticate, adminOnly, async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(`
            SELECT Project_name, Client_id, Total_budget,
                   RANK() OVER (PARTITION BY Client_id ORDER BY Total_budget DESC) AS BUDGET_RANK,
                   SUM(Total_budget) OVER (PARTITION BY Client_id) AS CLIENT_TOTAL,
                   ROUND(Total_budget / SUM(Total_budget) OVER (PARTITION BY Client_id) * 100, 2) AS BUDGET_PCT
            FROM Project_table
            ORDER BY Client_id, BUDGET_RANK`,
            [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

// Report 7: Running total of employee payments
router.get('/payment-running-total', authenticate, adminOnly, async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(`
            SELECT Transaction_id, Transaction_date, Amount, Reference_id,
                   SUM(Amount) OVER (ORDER BY Transaction_date) AS RUNNING_TOTAL,
                   ROUND(AVG(Amount) OVER (ORDER BY Transaction_date 
                       ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS MOVING_AVG
            FROM Employee_Payments
            ORDER BY Transaction_date`,
            [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

module.exports = router;

// Stored Procedure - Project Summary
router.get('/project-summary/:id', authenticate, adminOnly, async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(
            `BEGIN get_project_summary(:p_id, :v_name, :v_budget, :v_paid, :v_remaining, :v_client); END;`,
            {
                p_id:       { val: req.params.id, dir: oracledb.BIND_IN,  type: oracledb.STRING  },
                v_name:     { dir: oracledb.BIND_OUT, type: oracledb.STRING  },
                v_budget:   { dir: oracledb.BIND_OUT, type: oracledb.NUMBER  },
                v_paid:     { dir: oracledb.BIND_OUT, type: oracledb.NUMBER  },
                v_remaining:{ dir: oracledb.BIND_OUT, type: oracledb.NUMBER  },
                v_client:   { dir: oracledb.BIND_OUT, type: oracledb.STRING  }
            }
        );
        if (!result.outBinds.v_name) {
            return res.status(404).json({ error: 'Project not found' });
        }
        res.json({
            project_name:     result.outBinds.v_name,
            client_name:      result.outBinds.v_client,
            total_budget:     result.outBinds.v_budget,
            amount_paid:      result.outBinds.v_paid,
            amount_remaining: result.outBinds.v_remaining
        });
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

// Performance Monitoring - Active Sessions
router.get('/active-sessions', authenticate, adminOnly, async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(
            `SELECT username, status, machine, program, 
                    last_call_et AS seconds_active
             FROM v$session
             WHERE username IS NOT NULL
             ORDER BY last_call_et DESC`,
            [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

// Performance Monitoring - Table Sizes
router.get('/table-sizes', authenticate, adminOnly, async (req, res) => {
    let conn;
    try {
        conn = await getConnection();
        const result = await conn.execute(
            `SELECT segment_name AS TABLE_NAME,
                    ROUND(bytes/1024, 2) AS SIZE_KB
             FROM user_segments
             WHERE segment_type = 'TABLE'
             ORDER BY bytes DESC`,
            [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});

// Query Optimizer - Explain Plan
router.get('/explain-plan', authenticate, adminOnly, async (req, res) => {
    let conn;
    try {
        conn = await getConnection();

        // Step 1: Run explain plan
        await conn.execute(
            `EXPLAIN PLAN FOR
             SELECT p.Project_name, c.Client_name, p.Total_budget
             FROM Project_table p
             JOIN Client_table c ON p.Client_id = c.Client_Id
             WHERE p.Total_budget > 1000000`,
            [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        // Step 2: Fetch the plan
        const result = await conn.execute(
            `SELECT operation, options, object_name, cost, cardinality
             FROM plan_table
             ORDER BY id`,
            [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        // Step 3: Check if indexes exist
        const idxResult = await conn.execute(
            `SELECT index_name, column_name
             FROM user_ind_columns
             WHERE table_name = 'PROJECT_TABLE'
             AND index_name IN ('IDX_PROJECT_BUDGET','IDX_PROJECT_CLIENT')`,
            [], { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json({
            plan: result.rows,
            indexes: idxResult.rows,
            indexes_active: idxResult.rows.length > 0
        });
    } catch (err) { res.status(500).json({ error: err.message }); }
    finally { if (conn) await conn.close(); }
});
