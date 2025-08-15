import type { NextApiRequest, NextApiResponse } from "next";
import type { Server as HTTPServer } from "http";
import type { Socket as NetSocket } from "net";
import { Server as IOServer, Socket } from "socket.io";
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

export default function handler(
  req: NextApiRequest,
  res: NextApiResponseWithSocket
) {
  if (!res.socket.server.io) {
    console.log("🚀 Khởi tạo Socket.IO server...");

    const io = new IOServer(res.socket.server, {
      path: "/api/socketio",
      addTrailingSlash: false,
    });

    io.on("connection", (socket: Socket) => {
      console.log("🔌 Client kết nối:", socket.id);

      // Nhận dữ liệu từ ESP32
      socket.on("esp32Data", async (data: RealtimeData) => {
        console.log("📥 Nhận từ ESP32:", data);

        // 1. Gửi ngay cho FE
        io.emit("newData", data);

        // 2. Thêm vào buffer
        buffer.push(data);

        // 3. Nếu đủ số lượng mẫu → tính trung bình và lưu DB
        if (buffer.length >= BUFFER_SIZE) {
          const avgData: RealtimeData = {
            chart1:
              buffer.reduce((sum, item) => sum + item.chart1, 0) /
              buffer.length,
            chart2:
              buffer.reduce((sum, item) => sum + item.chart2, 0) /
              buffer.length,
            chart3:
              buffer.reduce((sum, item) => sum + item.chart3, 0) /
              buffer.length,
          };

          console.log(
            `💾 Lưu vào DB (trung bình ${BUFFER_SIZE} mẫu):`,
            avgData
          );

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
      });

      // FE có thể yêu cầu dữ liệu cũ
      socket.on("getHistory", async () => {
        const db = await openDB();
        const rows = await db.all(
          "SELECT chart1, chart2, chart3, timestamp FROM chart_data ORDER BY timestamp DESC LIMIT 10"
        );
        socket.emit("historyData", rows.reverse());
      });
    });

    res.socket.server.io = io;
  }
  res.end();
}
