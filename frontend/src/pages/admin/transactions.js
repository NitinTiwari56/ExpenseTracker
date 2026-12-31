import { useEffect, useMemo, useState } from "react";
import AdminService from "../../services/adminService";
import "../../assets/styles/user.css";
import "../../assets/styles/dashboard.css";
import "../../assets/styles/transactionList.css";
import Header from "../../components/utils/header";
import Loading from "../../components/utils/loading";
import Search from "../../components/utils/search";
import PageInfo from "../../components/utils/pageInfo";
import usePagination from "../../hooks/usePagination";
import Info from "../../components/utils/Info";
import Container from "../../components/utils/Container";
import toast, { Toaster } from "react-hot-toast";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
} from "recharts";

const CHART_PALETTE = [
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

function formatInr(val) {
    return Number(val || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    });
}

function MonthlyTooltip({ active, payload, label }) {
    if (!active || !payload || !payload.length) return null;
    const row = payload[0]?.payload || {};
    const net = (row.income || 0) - (row.expense || 0);
    return (
        <div className="cc-chart-tooltip">
            <div className="cc-tooltip-title">{label}</div>
            <div
                style={{
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "#355E3B",
                    marginTop: "3px",
                }}
            >
                Income: +Rs. {formatInr(row.income)}
            </div>
            <div
                style={{
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "#E5714D",
                    marginTop: "2px",
                }}
            >
                Expense: &minus;Rs. {formatInr(row.expense)}
            </div>
            <div className="cc-tooltip-meta">
                Net: {net >= 0 ? "+" : "−"}Rs. {formatInr(Math.abs(net))} &middot;{" "}
                {row.count || 0} {row.count === 1 ? "record" : "records"}
            </div>
        </div>
    );
}

function BreakdownTooltip({ active, payload }) {
    if (!active || !payload || !payload.length) return null;
    const item = payload[0].payload;
    return (
        <div className="cc-chart-tooltip">
            <div className="cc-tooltip-title">{item.label}</div>
            <div className="cc-tooltip-amount">
                Rs. {formatInr(item.amount)}
            </div>
            <div className="cc-tooltip-meta">
                {item.share}% share &middot; {item.count}{" "}
                {item.count === 1 ? "record" : "records"}
            </div>
        </div>
    );
}

function AdminTransactionsManagement() {
    const [data, setData] = useState([]);
    const [allRecords, setAllRecords] = useState([]);
    const [isFetching, setIsFetching] = useState(true);
    const [breakdownMode, setBreakdownMode] = useState("expense"); // "expense" | "income" | "user"

    const {
        pageSize,
        pageNumber,
        noOfPages,
        searchKey,
        onNextClick,
        onPrevClick,
        setNoOfPages,
        setNoOfRecords,
        setSearchKey,
        getPageInfo,
    } = usePagination();

    useEffect(() => {
        let mounted = true;
        const fetchPaginated = async () => {
            try {
                const response = await AdminService.getAllTransactions(
                    pageNumber,
                    pageSize,
                    searchKey
                );
                if (mounted && response.data.status === "SUCCESS") {
                    setData(response.data.response.data || []);
                    setNoOfPages(response.data.response.totalNoOfPages);
                    setNoOfRecords(response.data.response.totalNoOfRecords);
                }
            } catch (_) {
                if (mounted) {
                    toast.error(
                        "Failed to fetch all transactions: Try again later!"
                    );
                }
            } finally {
                if (mounted) setIsFetching(false);
            }
        };

        fetchPaginated();
        return () => {
            mounted = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchKey, pageNumber, pageSize]);

    // Fetch full matching dataset so graphs represent all matching records (not just current page)
    useEffect(() => {
        let mounted = true;
        const fetchAllForAnalytics = async () => {
            try {
                const response = await AdminService.getAllTransactions(
                    0,
                    1000,
                    searchKey
                );
                if (mounted && response.data.status === "SUCCESS") {
                    setAllRecords(response.data.response.data || []);
                }
            } catch (_) {
                // Fallback to paginated data if needed
            }
        };

        fetchAllForAnalytics();
        return () => {
            mounted = false;
        };
    }, [searchKey]);

    const sourceRecords = allRecords.length > 0 ? allRecords : data;

    const analytics = useMemo(() => {
        let totalIncome = 0;
        let totalExpense = 0;
        let incomeCount = 0;
        let expenseCount = 0;
        const usersSet = new Set();
        const monthlyMap = new Map();

        sourceRecords.forEach((item) => {
            const amt = Number(item.amount) || 0;
            const isExpense = item.transactionType === 1;
            if (item.userEmail) usersSet.add(item.userEmail.toLowerCase());

            if (isExpense) {
                totalExpense += amt;
                expenseCount += 1;
            } else {
                totalIncome += amt;
                incomeCount += 1;
            }

            if (item.date) {
                const d = new Date(item.date);
                if (!Number.isNaN(d.getTime())) {
                    const sortKey = `${d.getFullYear()}-${String(
                        d.getMonth() + 1
                    ).padStart(2, "0")}`;
                    const label = d.toLocaleDateString("en-US", {
                        month: "short",
                        year: "2-digit",
                    });
                    const existing = monthlyMap.get(sortKey) || {
                        sortKey,
                        month: label,
                        income: 0,
                        expense: 0,
                        count: 0,
                    };
                    if (isExpense) {
                        existing.expense += amt;
                    } else {
                        existing.income += amt;
                    }
                    existing.count += 1;
                    monthlyMap.set(sortKey, existing);
                }
            }
        });

        const monthlySeries = Array.from(monthlyMap.values())
            .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
            .map((m) => ({
                ...m,
                income: Number(m.income.toFixed(2)),
                expense: Number(m.expense.toFixed(2)),
            }));

        return {
            totalIncome: Number(totalIncome.toFixed(2)),
            totalExpense: Number(totalExpense.toFixed(2)),
            netFlow: Number((totalIncome - totalExpense).toFixed(2)),
            incomeCount,
            expenseCount,
            uniqueUsers: usersSet.size,
            totalRecords: sourceRecords.length,
            monthlySeries,
        };
    }, [sourceRecords]);

    const breakdownData = useMemo(() => {
        const groupMap = new Map();
        let sum = 0;

        sourceRecords.forEach((item) => {
            const amt = Number(item.amount) || 0;
            if (amt <= 0) return;
            const isExpense = item.transactionType === 1;

            if (breakdownMode === "expense" && !isExpense) return;
            if (breakdownMode === "income" && isExpense) return;

            const label =
                breakdownMode === "user"
                    ? item.userEmail || "Unknown user"
                    : item.categoryName || "Uncategorized";

            sum += amt;
            const prev = groupMap.get(label) || { label, amount: 0, count: 0 };
            prev.amount += amt;
            prev.count += 1;
            groupMap.set(label, prev);
        });

        const items = Array.from(groupMap.values())
            .sort((a, b) => b.amount - a.amount)
            .map((entry, idx) => ({
                ...entry,
                amount: Number(entry.amount.toFixed(2)),
                share:
                    sum > 0
                        ? Number(((entry.amount / sum) * 100).toFixed(1))
                        : 0,
                color: CHART_PALETTE[idx % CHART_PALETTE.length],
            }));

        return {
            items,
            total: Number(sum.toFixed(2)),
        };
    }, [sourceRecords, breakdownMode]);

    return (
        <Container activeNavId={4}>
            <Header title="Transactions" />
            <Toaster />
            {isFetching && <Loading />}
            {!isFetching && (
                <>
                    {/* Top Platform Summary KPI Strip */}
                    {sourceRecords.length > 0 && (
                        <>
                            <div className="details" style={{ marginTop: "6px" }}>
                                <div className="cc-stat-card cc-stat-coral">
                                    <div className="cc-stat-head">
                                        <span className="cc-stat-label">
                                            Net cashflow
                                        </span>
                                    </div>
                                    <div className="cc-stat-value">
                                        {analytics.netFlow >= 0 ? "+" : "−"}Rs.{" "}
                                        {formatInr(
                                            Math.abs(analytics.netFlow)
                                        )}
                                    </div>
                                    <div className="cc-stat-foot">
                                        Platform income minus expenses
                                    </div>
                                </div>

                                <div className="cc-stat-card cc-stat-sage">
                                    <div className="cc-stat-head">
                                        <span className="cc-stat-label">
                                            Total income
                                        </span>
                                    </div>
                                    <div className="cc-stat-value">
                                        Rs. {formatInr(analytics.totalIncome)}
                                    </div>
                                    <div className="cc-stat-foot">
                                        {analytics.incomeCount}{" "}
                                        {analytics.incomeCount === 1
                                            ? "inflow record"
                                            : "inflow records"}
                                    </div>
                                </div>

                                <div className="cc-stat-card cc-stat-peach">
                                    <div className="cc-stat-head">
                                        <span className="cc-stat-label">
                                            Total expenses
                                        </span>
                                    </div>
                                    <div className="cc-stat-value">
                                        Rs. {formatInr(analytics.totalExpense)}
                                    </div>
                                    <div className="cc-stat-foot">
                                        {analytics.expenseCount}{" "}
                                        {analytics.expenseCount === 1
                                            ? "outflow record"
                                            : "outflow records"}
                                    </div>
                                </div>

                                <div className="cc-stat-card cc-stat-dark">
                                    <div className="cc-stat-head">
                                        <span className="cc-stat-label">
                                            Activity volume
                                        </span>
                                    </div>
                                    <div className="cc-stat-value">
                                        {analytics.totalRecords}
                                    </div>
                                    <div className="cc-stat-foot">
                                        Across {analytics.uniqueUsers}{" "}
                                        {analytics.uniqueUsers === 1
                                            ? "active user"
                                            : "active users"}
                                    </div>
                                </div>
                            </div>

                            {/* Visual Analytics Charts Grid */}
                            <div
                                className="cc-spend-grid"
                                style={{ marginBottom: "28px" }}
                            >
                                {/* Left Card: Monthly Income vs Expense Bar Graph */}
                                <div className="cc-spend-card">
                                    <div className="cc-card-head">
                                        <div>
                                            <span className="cc-spend-eyebrow">
                                                Cashflow Timeline
                                            </span>
                                            <h3>
                                                Monthly income vs. expenses
                                            </h3>
                                        </div>
                                        <span className="cc-card-sub">
                                            {analytics.monthlySeries.length}{" "}
                                            {analytics.monthlySeries.length === 1
                                                ? "month"
                                                : "months"}
                                        </span>
                                    </div>

                                    <div
                                        style={{
                                            width: "100%",
                                            height: 310,
                                            marginTop: "6px",
                                        }}
                                    >
                                        <ResponsiveContainer
                                            width="100%"
                                            height="100%"
                                        >
                                            <BarChart
                                                data={analytics.monthlySeries}
                                                margin={{
                                                    top: 10,
                                                    right: 16,
                                                    left: 4,
                                                    bottom: 6,
                                                }}
                                                barGap={6}
                                            >
                                                <CartesianGrid
                                                    strokeDasharray="3 3"
                                                    vertical={false}
                                                    stroke="rgba(154, 157, 150, 0.24)"
                                                />
                                                <XAxis
                                                    dataKey="month"
                                                    fontSize={12}
                                                    stroke="#696C64"
                                                    tickLine={false}
                                                />
                                                <YAxis
                                                    fontSize={11.5}
                                                    stroke="#696C64"
                                                    tickLine={false}
                                                    axisLine={false}
                                                    tickFormatter={(v) =>
                                                        `Rs.${formatInr(v)}`
                                                    }
                                                />
                                                <Tooltip
                                                    content={<MonthlyTooltip />}
                                                    cursor={{
                                                        fill: "rgba(239, 242, 233, 0.45)",
                                                    }}
                                                />
                                                <Legend />
                                                <Bar
                                                    dataKey="income"
                                                    name="Income"
                                                    fill="#355E3B"
                                                    radius={[8, 8, 0, 0]}
                                                    maxBarSize={28}
                                                />
                                                <Bar
                                                    dataKey="expense"
                                                    name="Expense"
                                                    fill="#FA7F62"
                                                    radius={[8, 8, 0, 0]}
                                                    maxBarSize={28}
                                                />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                                {/* Right Card: Category / User Breakdown Donut + Ranked Bars */}
                                <div className="cc-spend-card">
                                    <div
                                        className="cc-card-head"
                                        style={{
                                            alignItems: "center",
                                            flexWrap: "wrap",
                                        }}
                                    >
                                        <div>
                                            <span className="cc-spend-eyebrow">
                                                Distribution
                                            </span>
                                            <h3>Volume breakdown</h3>
                                        </div>

                                        <div className="cc-seg-control">
                                            <button
                                                type="button"
                                                className={`cc-seg-btn ${
                                                    breakdownMode === "expense"
                                                        ? "is-active"
                                                        : ""
                                                }`}
                                                onClick={() =>
                                                    setBreakdownMode("expense")
                                                }
                                            >
                                                Expenses
                                            </button>
                                            <button
                                                type="button"
                                                className={`cc-seg-btn ${
                                                    breakdownMode === "income"
                                                        ? "is-active"
                                                        : ""
                                                }`}
                                                onClick={() =>
                                                    setBreakdownMode("income")
                                                }
                                            >
                                                Income
                                            </button>
                                            <button
                                                type="button"
                                                className={`cc-seg-btn ${
                                                    breakdownMode === "user"
                                                        ? "is-active"
                                                        : ""
                                                }`}
                                                onClick={() =>
                                                    setBreakdownMode("user")
                                                }
                                            >
                                                By User
                                            </button>
                                        </div>
                                    </div>

                                    {breakdownData.items.length === 0 ? (
                                        <div
                                            className="cc-spend-empty"
                                            style={{ margin: "auto 0" }}
                                        >
                                            No matching entries for this view.
                                        </div>
                                    ) : (
                                        <>
                                            <div className="cc-donut-mini">
                                                <div className="cc-donut-center-label">
                                                    <span>Total</span>
                                                    <strong>
                                                        Rs.{" "}
                                                        {formatInr(
                                                            breakdownData.total
                                                        )}
                                                    </strong>
                                                </div>
                                                <ResponsiveContainer
                                                    width="100%"
                                                    height={185}
                                                >
                                                    <PieChart>
                                                        <Pie
                                                            data={breakdownData.items.slice(
                                                                0,
                                                                8
                                                            )}
                                                            cx="50%"
                                                            cy="50%"
                                                            innerRadius={54}
                                                            outerRadius={78}
                                                            paddingAngle={2.5}
                                                            dataKey="amount"
                                                            nameKey="label"
                                                            stroke="none"
                                                        >
                                                            {breakdownData.items
                                                                .slice(0, 8)
                                                                .map(
                                                                    (
                                                                        entry,
                                                                        idx
                                                                    ) => (
                                                                        <Cell
                                                                            key={`cell-${idx}`}
                                                                            fill={
                                                                                entry.color
                                                                            }
                                                                        />
                                                                    )
                                                                )}
                                                        </Pie>
                                                        <Tooltip
                                                            content={
                                                                <BreakdownTooltip />
                                                            }
                                                        />
                                                    </PieChart>
                                                </ResponsiveContainer>
                                            </div>

                                            <div
                                                className="cc-rank-list"
                                                style={{ maxHeight: "150px" }}
                                            >
                                                {breakdownData.items.map(
                                                    (item) => (
                                                        <div
                                                            className="cc-rank-row"
                                                            key={item.label}
                                                        >
                                                            <div className="cc-rank-top">
                                                                <div className="cc-rank-name-wrap">
                                                                    <span
                                                                        className="cc-rank-dot"
                                                                        style={{
                                                                            backgroundColor:
                                                                                item.color,
                                                                        }}
                                                                    />
                                                                    <span className="cc-rank-name">
                                                                        {
                                                                            item.label
                                                                        }
                                                                    </span>
                                                                    <span className="cc-rank-count">
                                                                        {
                                                                            item.count
                                                                        }
                                                                        &times;
                                                                    </span>
                                                                </div>
                                                                <div className="cc-rank-nums">
                                                                    <span className="cc-rank-share">
                                                                        {
                                                                            item.share
                                                                        }
                                                                        %
                                                                    </span>
                                                                    <span className="cc-rank-amt">
                                                                        Rs.{" "}
                                                                        {formatInr(
                                                                            item.amount
                                                                        )}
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
                                                                        backgroundColor:
                                                                            item.color,
                                                                    }}
                                                                />
                                                            </div>
                                                        </div>
                                                    )
                                                )}
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        </>
                    )}

                    {/* Full Searchable, Paginated Transaction Ledger Records */}
                    <div className="cc-ledger-header-row">
                        <div>
                            <span className="cc-spend-eyebrow">
                                Complete Ledger
                            </span>
                            <h2 className="cc-ledger-title">
                                Transaction <em className="serif-italic">records</em>
                            </h2>
                        </div>
                    </div>

                    <div className="utils page">
                        <Search
                            onChange={(val) => setSearchKey(val)}
                            placeholder="Search transactions by user, category, or description"
                        />
                        <PageInfo
                            info={getPageInfo()}
                            onPrevClick={onPrevClick}
                            onNextClick={onNextClick}
                            pageNumber={pageNumber}
                            noOfPages={noOfPages}
                        />
                    </div>

                    {data.length === 0 && (
                        <Info text="No transactions found!" />
                    )}
                    {data.length !== 0 && (
                        <table>
                            <thead>
                                <TransactionsTableHeader />
                            </thead>
                            <tbody>
                                <TransactionsTableBody data={data} />
                            </tbody>
                        </table>
                    )}
                </>
            )}
        </Container>
    );
}

export default AdminTransactionsManagement;

function TransactionsTableHeader() {
    return (
        <tr>
            <th>Transaction Id</th>
            <th>Email</th>
            <th>Description</th>
            <th>Category</th>
            <th>Amount</th>
            <th>Date</th>
        </tr>
    );
}

function TransactionsTableBody({ data }) {
    return data.map((item) => {
        const isExpense = item.transactionType === 1;
        return (
            <tr key={item.transactionId}>
                <td>
                    <span className="cc-tx-id-badge">
                        {"T" + String(item.transactionId).padStart(5, "0")}
                    </span>
                </td>
                <td style={{ fontWeight: 500 }}>{item.userEmail}</td>
                <td style={{ color: "var(--text-soft)" }}>
                    {item.description || "—"}
                </td>
                <td>
                    <span className="cc-role-badge is-user">
                        {item.categoryName}
                    </span>
                </td>
                <td>
                    <span
                        className={`t-amount-pill ${
                            isExpense ? "is-expense" : "is-income"
                        }`}
                    >
                        {isExpense ? "− " : "+ "}Rs. {formatInr(item.amount)}
                    </span>
                </td>
                <td style={{ color: "var(--text-soft)", whiteSpace: "nowrap" }}>
                    {new Date(item.date).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "2-digit",
                    })}
                </td>
            </tr>
        );
    });
}
