require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Serve static frontend files from project root (one level up from server/)
const staticRoot = path.join(__dirname, '..');
app.use(express.static(staticRoot));

const jobsRouter = require('./routes/jobs');
const authRouter = require('./routes/auth');

app.use('/api/jobs', jobsRouter);
app.use('/api/auth', authRouter);

// Root should serve index.html from the frontend
app.get('/', (req, res) => res.sendFile(path.join(staticRoot, 'index.html')));

app.listen(port, () => console.log(`Server listening on http://localhost:${port}`));
