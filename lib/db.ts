import sqlite3 from "sqlite3";
import { open, Database } from "sqlite";

export async function openDB(): Promise<Database> {
  return open({
    filename: "./data.db",
    driver: sqlite3.Database,
  });
}
