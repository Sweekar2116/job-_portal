const express = require('express');
const router = express.Router();
const db = require('../db/db');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadsDir = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeBase = path.basename(file.originalname || 'resume', ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    cb(null, `${Date.now()}_${safeBase}${ext}`);
  }
});

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const allowed = ['.pdf', '.doc', '.docx'];
  if (!allowed.includes(ext)) {
    return cb(new Error('Only PDF, DOC, DOCX files are allowed'));
  }
  cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }
});

// POST /api/jobs - create a job
router.post('/', async (req, res) => {
  const { title, company, location, description } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });
  try {
    const [result] = await db.query(
      'INSERT INTO jobs (title, company, location, description, created_at) VALUES (?, ?, ?, ?, NOW())',
      [title, company || null, location || null, description || null]
    );
    const [rows] = await db.query(
      'SELECT id, title, company, location, description, created_at FROM jobs WHERE id = ?',
      [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// GET /api/jobs - list jobs
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, title, company, location, description, created_at FROM jobs ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// GET /api/jobs/applications?userId=1 OR ?email=user@example.com
router.get('/applications', async (req, res) => {
  const userId = req.query.userId ? Number(req.query.userId) : null;
  const email = req.query.email ? String(req.query.email) : null;
  if (!userId && !email) return res.status(400).json({ error: 'userId or email is required' });

  try {
    let effectiveUserId = userId;
    if (!effectiveUserId && email) {
      const [uRows] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
      if (!uRows.length) return res.json([]);
      effectiveUserId = uRows[0].id;
    }

    const [rows] = await db.query(
      `SELECT
         a.id,
         a.user_id,
         a.job_id,
         a.cover_text,
         a.resume_url,
         a.created_at,
         j.title AS job_title,
         j.company AS company,
         j.location AS location
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       WHERE a.user_id = ?
       ORDER BY a.created_at DESC`,
      [effectiveUserId]
    );

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// POST /api/jobs/:id/apply
router.post('/:id/apply', upload.single('resume'), async (req, res) => {
  const jobId = Number(req.params.id);
  const { userId, userEmail, coverText, resumeUrl } = req.body;

  if (!jobId) return res.status(400).json({ error: 'Invalid job id' });

  const uploadedResumePath = req.file ? `/uploads/${req.file.filename}` : null;
  const effectiveResumeUrl = uploadedResumePath || resumeUrl;
  if (!effectiveResumeUrl) return res.status(400).json({ error: 'Resume file is required' });

  try {
    let effectiveUserId = null;

    // Prefer resolving by email so stale client-side ids don't break FK checks.
    if (userEmail) {
      const [uRows] = await db.query('SELECT id FROM users WHERE email = ?', [userEmail]);
      if (!uRows.length) return res.status(400).json({ error: 'User not found for provided email' });
      effectiveUserId = uRows[0].id;
    }

    if (!effectiveUserId && userId) {
      const [uRows] = await db.query('SELECT id FROM users WHERE id = ?', [Number(userId)]);
      if (!uRows.length) return res.status(400).json({ error: 'User not found for provided userId' });
      effectiveUserId = uRows[0].id;
    }

    if (!effectiveUserId) return res.status(400).json({ error: 'userId or userEmail is required' });

    const [jobRows] = await db.query('SELECT id FROM jobs WHERE id = ?', [jobId]);
    if (!jobRows.length) return res.status(404).json({ error: 'Job not found' });

    const [existingApps] = await db.query(
      'SELECT id FROM applications WHERE user_id = ? AND job_id = ? LIMIT 1',
      [effectiveUserId, jobId]
    );
    if (existingApps.length) {
      return res.status(409).json({ error: 'You already applied for this job' });
    }

    const [result] = await db.query(
      'INSERT INTO applications (user_id, job_id, cover_text, resume_url, created_at) VALUES (?, ?, ?, ?, NOW())',
      [effectiveUserId, jobId, coverText || null, effectiveResumeUrl]
    );

    res.status(201).json({ id: result.insertId, userId: effectiveUserId, jobId, resumeUrl: effectiveResumeUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

router.use((err, _req, res, next) => {
  if (!err) return next();
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'Resume file must be <= 5MB' });
    return res.status(400).json({ error: err.message });
  }
  if (err.message && err.message.includes('Only PDF, DOC, DOCX')) {
    return res.status(400).json({ error: err.message });
  }
  return next(err);
});

// GET /api/jobs/:id - job detail
router.get('/:id', async (req, res) => {
  const id = req.params.id;
  try {
    const [rows] = await db.query('SELECT * FROM jobs WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router;
