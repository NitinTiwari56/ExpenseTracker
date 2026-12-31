import {
    PieChart,
    Pie,
    Cell,
    ResponsiveContainer,
    Tooltip,
    Legend,
} from "recharts";

function CategoryExpenseChart({ categorySummary }) {
    const COLORS = [
        "#FA7F62",
        "#2C3426",
        "#E5714D",
        "#4E7453",
        "#D89A56",
        "#8C9A84",
        "#FE8A70",
        "#5D6857",
        "#B7B9B2",
    ];

    return (
        <div className="chart">
            <div className="chart-top">
                <h2>Spending by Category</h2>
            </div>
            <ResponsiveContainer width="100%" height={290}>
                <PieChart>
                    <Pie
                        data={categorySummary}
                        cx="50%"
                        cy="48%"
                        innerRadius={70}
                        outerRadius={102}
                        paddingAngle={2}
                        dataKey="amount"
                        nameKey="name"
                        label
                    >
                        {categorySummary.map((entry, index) => (
                            <Cell
                                key={`cell-${index}`}
                                fill={COLORS[index % COLORS.length]}
                            />
                        ))}
                    </Pie>
                    <Legend />
                    <Tooltip
                        contentStyle={{
                            borderRadius: "12px",
                            border: "1px solid #E6E3DA",
                            backgroundColor: "#FAF9F5",
                            color: "#151615",
                        }}
                    />
                </PieChart>
            </ResponsiveContainer>
        </div>
    );
}

export default CategoryExpenseChart;
