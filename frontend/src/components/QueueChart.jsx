import React, { useState, useEffect } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { db } from "../firebase";
import { ref, onValue, query, limitToLast } from "firebase/database";

const QueueChart = () => {
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    const historyRef = query(ref(db, "historical_data"), limitToLast(20));
    const unsubscribe = onValue(historyRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const formattedData = Object.values(data).map((item) => ({
          time: new Date(item.timestamp).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          count: item.queue_count,
        }));
        setChartData(formattedData);
      }
    });
    return () => unsubscribe();
  }, []);

  return (
    <div className="card shadow-sm" style={{ height: "25rem" }}>
      <div className="card-body d-flex flex-column">
        <h5 className="card-title mb-3">Queue Trend (Last 20 Updates)</h5>
        <div className="flex-grow-1">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 5, right: 30, left: 0, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="count"
                stroke="#8884d8"
                strokeWidth={2}
                name="People in Queue"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default QueueChart;
