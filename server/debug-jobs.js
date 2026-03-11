const db = require('./db/db');

(async function(){
  try{
    const [rows] = await db.query('SELECT id, title FROM jobs ORDER BY created_at DESC');
    console.log('ROWS:', rows);
    process.exit(0);
  }catch(err){
    console.error('JOBS QUERY ERROR ->', err);
    process.exit(2);
  }
})();
