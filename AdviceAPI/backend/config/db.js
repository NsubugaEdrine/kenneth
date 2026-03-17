import mysql from "mysql2/promise";
import { env } from "./env.js";

// Use 127.0.0.1 if localhost - avoids socket auth issues on some systems
const dbHost = env.dbHost === "localhost" ? "127.0.0.1" : env.dbHost;

const pool = mysql.createPool({
  host: dbHost,
  user: env.dbUser,
  password: env.dbPassword,
  database: env.dbName,
  port: parseInt(env.dbPort, 10) || 3306,
});

export default pool;
