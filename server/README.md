Setup
1. Ensure XAMPP MySQL is running (or any MySQL server).
2. Import `db/schema.sql` into phpMyAdmin or run it with the mysql client to create the `job_board` database and tables.
3. Copy `.env.example` to `.env` and set DB credentials.
4. In `server/` run `npm install` then `npm start` (or `npm run dev`).

Test
- GET http://localhost:3000/api/jobs
