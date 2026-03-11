const db = require('./db/db');

(async function(){
  try{
    const [rows] = await db.query('SELECT NOW() as now');
    console.log('DB OK:', rows[0]);
    process.exit(0);
  }catch(err){
    console.error('DB ERROR ->', err);
    process.exit(2);
  }
})();
