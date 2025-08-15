// populate.js
const sqlite3 = require("sqlite3");
const { open } = require("sqlite");

const STEP_MINUTES = 10;
const TOTAL_RECORDS = 100;

async function populate() {
  const db = await open({
    filename: "data.db",
    driver: sqlite3.Database,
  });

  await db.run(`
    CREATE TABLE IF NOT EXISTS chart_data (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      chart1 REAL,
      chart2 REAL,
      chart3 REAL,
      timestamp TEXT
    )
  `);

  const now = new Date();

  for (let i = 0; i < TOTAL_RECORDS; i++) {
    const time = new Date(now.getTime() - i * STEP_MINUTES * 60 * 1000);
    const value1 = Math.random() * 100;
    const value2 = Math.random() * 100;
    const value3 = Math.random() * 100;

    await db.run(
      `INSERT INTO chart_data (chart1, chart2, chart3, timestamp) VALUES (?, ?, ?, ?)`,
      [value1, value2, value3, time.toISOString()]
    );
  }

  console.log(`✅ Đã insert ${TOTAL_RECORDS} bản ghi vào DB.`);
  await db.close();
}

populate().catch((err) => {
  console.error("Lỗi khi populate dữ liệu:", err);
});
