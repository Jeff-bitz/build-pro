const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname + '/../'));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/suppliers', require('./routes/suppliers'));
app.use('/api/employees', require('./routes/employees'));
app.use('/api/projects',  require('./routes/projects'));
app.use('/api/clients',   require('./routes/clients'));
app.use('/api/materials', require('./routes/materials'));
app.use('/api/equipment', require('./routes/equipment'));
app.use('/api/suppliers-payment', require('./routes/suppliers-payment'));
app.use('/api/employee-payments', require('./routes/employee-payments'));
app.use('/api/equipment-assignments', require('./routes/equipment-assignments'));
app.use('/api/reports', require('./routes/reports'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
