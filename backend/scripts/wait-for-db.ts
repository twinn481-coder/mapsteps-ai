import "dotenv/config";
import pg from "pg";

const url=process.env.DATABASE_URL;
if(!url)throw new Error("DATABASE_URL is missing in backend/.env");
const client=new pg.Client({connectionString:url,connectionTimeoutMillis:1500,ssl:process.env.DATABASE_SSL==="true"?{rejectUnauthorized:false}:undefined});
let connected=false;
for(let attempt=1;attempt<=60;attempt++){
  try{await client.connect();connected=true;break;}
  catch{await new Promise(resolve=>setTimeout(resolve,1000));}
}
if(!connected)throw new Error("Database did not become ready within 60 seconds. Check the database service and DATABASE_URL.");
await client.end();
console.log("Database connection ready.");
