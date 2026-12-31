import { useMemo, useState } from "react";
import "../../assets/styles/dashboard.css";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Cell,
    PieChart,
    Pie,
    LabelList,
} from "recharts";

const PALETTE = [
    "#FA7F62",
    "#2C3426",
    "#E5714D",
    "#4E7453",
    "#D89A56",
    "#7A8B74",
    "#FE8A70",
    "#54634D",
    "#C27D63",
];

function formatAmount(val) {
    return Number(val || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    });
}

function CustomSpendTooltip({ active, payload }) {
    if (!active || !payload || !payload.length) return null;
    const item = payload[0].payload;
    return (
        <div className="cc-chart-tooltip">
            <div className="cc-tooltip-title">{item.label}</div>
            <div className="cc-tooltip-amount">
                Rs. {formatAmount(item.amount)}
            </div>
            <div className="cc-tooltip-meta">
                {item.share}% of spending &middot; {item.count}{" "}
                {item.count === 1 ? "entry" : "entries"}
            </div>
        </div>
    );
}

function SpendingByThingChart({ expenses, months }) {
    const currentMonthKey = `${months[months.length - 1].year}-${String(
        months[months.length - 1].id
    ).padStart(2, "0")}`;

    const hasCurrentMonthData = useMemo(() => {
        return expenses.some((t) => {
            if (!t.date) return false;
            const d = new Date(t.date);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
                2,
                "0"
            )}`;
            return key === currentMonthKey;
        });
    }, [expenses, currentMonthKey]);

    const [selectedPeriod, setSelectedPeriod] = useState(() =>
        hasCurrentMonthData ? currentMonthKey : "ALL"
    );
    const [groupBy, setGroupBy] = useState("category");

    const effectivePeriod =
        selectedPeriod === currentMonthKey &&
        !hasCurrentMonthData &&
        expenses.length > 0
            ? "ALL"
            : selectedPeriod;

    const filteredExpenses = useMemo(() => {
        if (effectivePeriod === "ALL") return expenses;
        return expenses.filter((t) => {
            if (!t.date) return false;
            const d = new Date(t.date);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
                2,
                "0"
            )}`;
            return key === effectivePeriod;
        });
    }, [expenses, effectivePeriod]);

    const breakdown = useMemo(() => {
        const map = new Map();
        let grandTotal = 0;

        filteredExpenses.forEach((t) => {
            const amt = Number(t.amount) || 0;
            if (amt <= 0) return;
            grandTotal += amt;

            const rawLabel =
                groupBy === "item"
                    ? (t.description && t.description.trim()) ||
                      t.categoryName ||
                      "Uncategorized"
                    : t.categoryName || "Uncategorized";

            const key = rawLabel.toLowerCase();
            const existing = map.get(key);
            if (existing) {
                existing.amount += amt;
                existing.count += 1;
            } else {
                map.set(key, {
                    label: rawLabel,
                    category: t.categoryName || "General",
                    amount: amt,
                    count: 1,
                });
            }
        });

        const sorted = Array.from(map.values())
            .sort((a, b) => b.amount - a.amount)
            .map((entry, idx) => ({
                ...entry,
                amount: Number(entry.amount.toFixed(2)),
                formattedAmount: `Rs. ${formatAmount(entry.amount)}`,
                share:
                    grandTotal > 0
                        ? Number(((entry.amount / grandTotal) * 100).toFixed(1))
                        : 0,
                color: PALETTE[idx % PALETTE.length],
            }));

        return {
            items: sorted,
            topChartItems: sorted.slice(0, 10),
            grandTotal: Number(grandTotal.toFixed(2)),
            totalCount: filteredExpenses.length,
        };
    }, [filteredExpenses, groupBy]);

    const topItem = breakdown.items[0] || null;

    return (
        <section className="cc-spend-section">
            {/* Section Header + Controls */}
            <div className="cc-spend-header">
                <div>
                    <span className="cc-spend-eyebrow">Spending Breakdown</span>
                    <h2 className="cc-spend-title">
                        Where your money <em className="serif-italic">goes</em>
                    </h2>
                </div>

                <div className="cc-spend-controls">
                    <div
                        className="cc-seg-control"
                        role="tablist"
                        aria-label="Group spending by"
                    >
                        <button
                            type="button"
                            className={`cc-seg-btn ${
                                groupBy === "category" ? "is-active" : ""
                            }`}
                            onClick={() => setGroupBy("category")}
                        >
                            By Category
                        </button>
                        <button
                            type="button"
                            className={`cc-seg-btn ${
                                groupBy === "item" ? "is-active" : ""
                            }`}
                            onClick={() => setGroupBy("item")}
                        >
                            By Each Thing
                        </button>
                    </div>

                    <select
                        className="cc-period-select"
                        value={effectivePeriod}
                        onChange={(e) => setSelectedPeriod(e.target.value)}
                        aria-label="Filter spending period"
                    >
                        <option value="ALL">All recorded time</option>
                        {[...months].reverse().map((m) => {
                            const val = `${m.year}-${String(m.id).padStart(
                                2,
                                "0"
                            )}`;
                            return (
                                <option key={val} value={val}>
                                    {m.monthName} {m.year}
                                </option>
                            );
                        })}
                    </select>
                </div>
            </div>

            {/* Summary KPI Strip */}
            <div className="cc-spend-kpis">
                <div className="cc-kpi-pill cc-kpi-coral">
                    <span className="cc-kpi-label">Total spent</span>
                    <strong className="cc-kpi-val">
                        Rs. {formatAmount(breakdown.grandTotal)}
                    </strong>
                </div>

                <div className="cc-kpi-pill">
                    <span className="cc-kpi-label">
                        Highest{" "}
                        {groupBy === "item" ? "expense item" : "category"}
                    </span>
                    <strong className="cc-kpi-val">
                        {topItem
                            ? `${topItem.label} (${topItem.share}%)`
                            : "No expenses"}
                    </strong>
                </div>

                <div className="cc-kpi-pill">
                    <span className="cc-kpi-label">
                        {groupBy === "item"
                            ? "Distinct items"
                            : "Active categories"}
                    </span>
                    <strong className="cc-kpi-val">
                        {breakdown.items.length} &middot; {breakdown.totalCount}{" "}
                        {breakdown.totalCount === 1 ? "entry" : "entries"}
                    </strong>
                </div>
            </div>

            {breakdown.items.length === 0 ? (
                <div className="cc-spend-empty">
                    <p>
                        No expenses recorded for this period yet. Try switching
                        the period filter to <strong>All recorded time</strong>{" "}
                        or log a new expense.
                    </p>
                </div>
            ) : (
                <div className="cc-spend-grid">
                    {/* Left Card: Horizontal Bar Graph */}
                    <div className="cc-spend-card">
                        <div className="cc-card-head">
                            <h3>
                                Amount spent per{" "}
                                {groupBy === "item" ? "item" : "category"}
                            </h3>
                            <span className="cc-card-sub">
                                {breakdown.topChartItems.length <
                                breakdown.items.length
                                    ? `Top ${breakdown.topChartItems.length} shown`
                                    : `${breakdown.items.length} ${
                                          breakdown.items.length === 1
                                              ? "category"
                                              : "categories"
                                      }`}
                            </span>
                        </div>

                        <div
                            className="cc-bar-wrap"
                            style={{
                                height: Math.max(
                                    300,
                                    breakdown.topChartItems.length * 52 + 44
                                ),
                            }}
                        >
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={breakdown.topChartItems}
                                    layout="vertical"
                                    margin={{
                                        top: 10,
                                        right: 78,
                                        left: 8,
                                        bottom: 10,
                                    }}
                                    barCategoryGap="26%"
                                >
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        horizontal={false}
                                        stroke="rgba(154, 157, 150, 0.24)"
                                    />
                                    <XAxis
                                        type="number"
                                        fontSize={11.5}
                                        stroke="#696C64"
                                        tickFormatter={(v) =>
                                            `Rs. ${formatAmount(v)}`
                                        }
                                    />
                                    <YAxis
                                        type="category"
                                        dataKey="label"
                                        width={132}
                                        fontSize={13}
                                        stroke="#696C64"
                                        tickLine={false}
                                        axisLine={false}
                                        tickFormatter={(val) =>
                                            val.length > 18
                                                ? val.slice(0, 17) + "…"
                                                : val
                                        }
                                    />
                                    <Tooltip
                                        content={<CustomSpendTooltip />}
                                        cursor={{
                                            fill: "rgba(239, 242, 233, 0.5)",
                                        }}
                                    />
                                    <Bar
                                        dataKey="amount"
                                        radius={[0, 10, 10, 0]}
                                        maxBarSize={28}
                                    >
                                        {breakdown.topChartItems.map(
                                            (entry, idx) => (
                                                <Cell
                                                    key={`bar-${idx}`}
                                                    fill={entry.color}
                                                />
                                            )
                                        )}
                                        <LabelList
                                            dataKey="formattedAmount"
                                            position="right"
                                            style={{
                                                fill: "#696C64",
                                                fontSize: "12px",
                                                fontWeight: 600,
                                            }}
                                        />
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Right Card: Donut Share + Ranked Breakdown List */}
                    <div className="cc-spend-card">
                        <div className="cc-card-head">
                            <h3>Share &amp; exact breakdown</h3>
                            <span className="cc-card-sub">Ranked by spend</span>
                        </div>

                        <div className="cc-donut-mini">
                            <div className="cc-donut-center-label">
                                <span>Total</span>
                                <strong>
                                    Rs. {formatAmount(breakdown.grandTotal)}
                                </strong>
                            </div>
                            <ResponsiveContainer width="100%" height={200}>
                                <PieChart>
                                    <Pie
                                        data={breakdown.topChartItems}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={58}
                                        outerRadius={84}
                                        paddingAngle={2.5}
                                        dataKey="amount"
                                        nameKey="label"
                                        stroke="none"
                                    >
                                        {breakdown.topChartItems.map(
                                            (entry, idx) => (
                                                <Cell
                                                    key={`pie-${idx}`}
                                                    fill={entry.color}
                                                />
                                            )
                                        )}
                                    </Pie>
                                    <Tooltip content={<CustomSpendTooltip />} />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>

                        <div className="cc-rank-list">
                            {breakdown.items.map((item) => (
                                <div className="cc-rank-row" key={item.label}>
                                    <div className="cc-rank-top">
                                        <div className="cc-rank-name-wrap">
                                            <span
                                                className="cc-rank-dot"
                                                style={{
                                                    backgroundColor: item.color,
                                                }}
                                            />
                                            <span className="cc-rank-name">
                                                {item.label}
                                            </span>
                                            <span className="cc-rank-count">
                                                {item.count}&times;
                                            </span>
                                        </div>
                                        <div className="cc-rank-nums">
                                            <span className="cc-rank-share">
                                                {item.share}%
                                            </span>
                                            <span className="cc-rank-amt">
                                                Rs. {formatAmount(item.amount)}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="cc-rank-track">
                                        <div
                                            className="cc-rank-fill"
                                            style={{
                                                width: `${Math.max(
                                                    4,
                                                    item.share
                                                )}%`,
                                                backgroundColor: item.color,
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}

export default SpendingByThingChart;
