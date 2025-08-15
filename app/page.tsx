'use client'

import { useEffect, useState } from "react";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { io, Socket } from "socket.io-client";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

interface RealtimeData {
  chart1: number;
  chart2: number;
  chart3: number;
  timestamp?: string;
}

export default function Home() {
  const [data1, setData1] = useState<number[]>([]);
  const [data2, setData2] = useState<number[]>([]);
  const [data3, setData3] = useState<number[]>([]);
  const [labels, setLabels] = useState<string[]>([]);

  useEffect(() => {
    // fetch("/api/socketio"); // Khởi tạo server

    const socket: Socket = io({ path: "/api/socketio" });

    // Nhận dữ liệu lịch sử
    socket.emit("getHistory");
    socket.on("historyData", (rows: RealtimeData[]) => {
      setLabels(rows.map((r) => {
        const date = new Date(r.timestamp ? r.timestamp : "")
        
        return date.toLocaleString('vi-VN');
      }));
      setData1(rows.map((r) => r.chart1));
      setData2(rows.map((r) => r.chart2));
      setData3(rows.map((r) => r.chart3));
    });

    // Nhận dữ liệu mới
    socket.on("newData", (msg: RealtimeData) => {
      setLabels((prev) => [...prev.slice(-9), new Date().toLocaleTimeString()]);
      setData1((prev) => [...prev.slice(-9), msg.chart1]);
      setData2((prev) => [...prev.slice(-9), msg.chart2]);
      setData3((prev) => [...prev.slice(-9), msg.chart3]);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const chartOptions = { responsive: true, maintainAspectRatio: false };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-100 via-purple-200 to-blue-300 ">
      <div className="border-b-1 border-white shadow-lg/20 py-4 mb-6 rounded-b-2xl mx-auto max-w-5xl">
        <h1 className="text-center text-3xl font-bold  drop-shadow-lg">📊 Hệ thống quan trắc nước thải HCM</h1>
      </div>
      <div
        className=" flex flex-col gap-5 mx-auto max-w-5xl p-4 border border-white/20 rounded-2xl shadow-lg/10"
      >
        <div
          className="max-h-80 min-h-64 border border-white/20 rounded-2xl p-6 bg-white/50 backdrop-blur-lg shadow-lg text-white relative "
        >
          <Line
            className=""
            options={chartOptions}
            data={{
              labels,
              datasets: [{ label: "pH", data: data1, borderColor: "red" }],
            }}
          />
        </div>
        <div
          className="max-h-80 min-h-64 border border-white/20 rounded-2xl p-6 bg-white/50 backdrop-blur-lg shadow-lg text-white relative "
        >
          <Line
            options={chartOptions}
            data={{
              labels,
              datasets: [{ label: "TDS (ppm)", data: data2, borderColor: "blue" }],
            }}
          />
        </div>
        <div
          className="max-h-80 min-h-64 border border-white/20 rounded-2xl p-6 bg-white/50 backdrop-blur-lg shadow-lg text-white relative "
        >
          <Line
            options={chartOptions}
            data={{
              labels,
              datasets: [{ label: "Nhiệt độ nước (độ C)", data: data3, borderColor: "green" }],
            }}
          />
        </div>
      </div>
    </div>
  );
}
