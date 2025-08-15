import type { NextApiRequest, NextApiResponse } from "next";
import type { Server as HTTPServer } from "http";
import type { Socket as NetSocket } from "net";
import { Server as IOServer } from "socket.io";
import { openDB } from "../../lib/db";

interface SocketServer extends HTTPServer {
  io?: IOServer;
}
interface SocketWithServer extends NetSocket {
  server: SocketServer;
}
interface NextApiResponseWithSocket extends NextApiResponse {
  socket: SocketWithServer;
}

interface RealtimeData {
  chart1: number;
  chart2: number;
  chart3: number;
}

// Bộ đệm dữ liệu
let buffer: RealtimeData[] = [];
const BUFFER_SIZE = 15; // Đủ 20 mẫu thì lưu vào DB

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponseWithSocket
) {
  if (req.method === "POST") {
    const data = req.body;
    console.log("📩 Dữ liệu từ ESP32:", data);

    buffer.push(data);

    if (res.socket.server.io) {
      res.socket.server.io.emit("newData", data);
    }

    if (buffer.length >= BUFFER_SIZE) {
      const avgData: RealtimeData = {
        chart1:
          buffer.reduce((sum, item) => sum + item.chart1, 0) / buffer.length,
        chart2:
          buffer.reduce((sum, item) => sum + item.chart2, 0) / buffer.length,
        chart3:
          buffer.reduce((sum, item) => sum + item.chart3, 0) / buffer.length,
      };

      console.log(`💾 Lưu vào DB (trung bình ${BUFFER_SIZE} mẫu):`, avgData);

      const db = await openDB();
      await db.run(
        "INSERT INTO chart_data (chart1, chart2, chart3) VALUES (?, ?, ?)",
        avgData.chart1,
        avgData.chart2,
        avgData.chart3
      );

      // Reset buffer
      buffer = [];
    }

    return res.status(200).json({ status: "ok" });
  } else {
    res.status(405).json({ error: "Method not allowed" });
  }
}
