import "../../assets/styles/dashboard.css";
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

function IncomeVsExpenseChart({ data }) {
    return (
        <div className="stats-chart-card">
            <div className="cc-card-head">
                <h2 className="chart-card-title">
                    12-Month Income vs. Expense
                </h2>
                <span className="cc-card-sub">Monthly trend</span>
            </div>
            <div style={{ width: "100%", height: 340 }}>
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                        data={data}
                        margin={{
                            top: 12,
                            right: 24,
                            left: 10,
                            bottom: 8,
                        }}
                    >
                        <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="rgba(154, 157, 150, 0.26)"
                        />
                        <XAxis
                            dataKey="monthName"
                            fontSize={12}
                            stroke="#696C64"
                        />
                        <YAxis fontSize={12} stroke="#696C64" />
                        <Tooltip
                            contentStyle={{
                                borderRadius: "12px",
                                border: "1px solid #E6E3DA",
                                backgroundColor: "#FAF9F5",
                                color: "#151615",
                            }}
                        />
                        <Legend />
                        <Line
                            type="monotone"
                            dataKey="totalExpense"
                            name="Expense"
                            stroke="#E5714D"
                            strokeWidth={2.5}
                            activeDot={{ r: 6 }}
                        />
                        <Line
                            type="monotone"
                            dataKey="totalIncome"
                            name="Income"
                            stroke="#355E3B"
                            strokeWidth={2.5}
                            activeDot={{ r: 6 }}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}

export default IncomeVsExpenseChart;
