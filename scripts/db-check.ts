import { config } from "dotenv";
import { Client } from "pg";

config({ path: [".env.local", ".env"], quiet: true });

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL não definida no .env.local ou .env");
  }
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  const { rows } = await client.query(
    "select current_database() as db, current_user as usuario, version() as versao",
  );
  console.log("Conexão OK:", rows[0]);
  await client.end();
}

main().catch((err) => {
  console.error("Falha na conexão:", err.message);
  process.exit(1);
});
