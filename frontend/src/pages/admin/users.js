import { useEffect, useMemo, useState } from "react";
import AdminService from "../../services/adminService";
import AuthService from "../../services/auth.service";
import "../../assets/styles/user.css";
import "../../assets/styles/dashboard.css";
import Header from "../../components/utils/header";
import Loading from "../../components/utils/loading";
import usePagination from "../../hooks/usePagination";
import Search from "../../components/utils/search";
import PageInfo from "../../components/utils/pageInfo";
import Info from "../../components/utils/Info";
import Container from "../../components/utils/Container";
import toast, { Toaster } from "react-hot-toast";
import {
    ComposedChart,
    BarChart,
    Bar,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    LabelList,
} from "recharts";

function formatInr(val) {
    return Number(val || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    });
}

function getLastSixMonths() {
    const list = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
            2,
            "0"
        )}`;
        const label = d.toLocaleDateString("en-US", {
            month: "short",
            year: "2-digit",
        });
        list.push({ key, label, year: d.getFullYear(), month: d.getMonth() + 1 });
    }
    return list;
}

function GrowthTooltip({ active, payload, label }) {
    if (!active || !payload || !payload.length) return null;
    const row = payload[0]?.payload || {};
    return (
        <div className="cc-chart-tooltip">
            <div className="cc-tooltip-title">{label}</div>
            <div
                style={{
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "#2C3426",
                    marginTop: "3px",
                }}
            >
                Total platform users: {row.totalUsers || 0}
            </div>
            <div
                style={{
                    fontSize: "12.5px",
                    fontWeight: 600,
                    color: "#355E3B",
                    marginTop: "2px",
                }}
            >
                Joined / activated: +{row.joined || 0}
            </div>
            <div
                style={{
                    fontSize: "12.5px",
                    fontWeight: 600,
                    color: "#E5714D",
                    marginTop: "2px",
                }}
            >
                Left / deactivated: {row.left || 0}
            </div>
        </div>
    );
}

function ActivityBarTooltip({ active, payload }) {
    if (!active || !payload || !payload.length) return null;
    const u = payload[0]?.payload || {};
    return (
        <div className="cc-chart-tooltip">
            <div className="cc-tooltip-title">
                {u.username} ({u.tierLabel})
            </div>
            <div className="cc-tooltip-amount">
                {u.lifetimeTxns}{" "}
                {u.lifetimeTxns === 1 ? "transaction" : "transactions"}
            </div>
            <div className="cc-tooltip-meta">
                Volume: Rs. {formatInr(u.totalVolume)} &middot; {u.email}
            </div>
        </div>
    );
}

function AdminUsersManagement() {
    const [data, setData] = useState([]);
    const [allUsers, setAllUsers] = useState([]);
    const [allTransactions, setAllTransactions] = useState([]);
    const [isFetching, setIsFetching] = useState(true);
    const [busyUserId, setBusyUserId] = useState(null);
    const currentUser = AuthService.getCurrentUser();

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

    const getUsers = async () => {
        await AdminService.getAllUsers(pageNumber, pageSize, searchKey).then(
            (response) => {
                if (response.data.status === "SUCCESS") {
                    setData(response.data.response.data || []);
                    setNoOfPages(response.data.response.totalNoOfPages);
                    setNoOfRecords(response.data.response.totalNoOfRecords);
                    return;
                }
                toast.error("Failed to fetch all users: Try again later!");
            },
            () => {
                toast.error("Failed to fetch all users: Try again later!");
            }
        );
        setIsFetching(false);
    };

    const fetchAnalyticsSource = async () => {
        try {
            const [usersRes, txRes] = await Promise.all([
                AdminService.getAllUsers(0, 500, ""),
                AdminService.getAllTransactions(0, 1000, ""),
            ]);
            if (usersRes?.data?.status === "SUCCESS") {
                setAllUsers(usersRes.data.response.data || []);
            }
            if (txRes?.data?.status === "SUCCESS") {
                setAllTransactions(txRes.data.response.data || []);
            }
        } catch (_) {
            // Fallback to paginated data if needed
        }
    };

    const disableOrEnable = async (userId) => {
        setBusyUserId(userId);
        await AdminService.disableOrEnableUser(userId).then(
            (response) => {
                if (response.data.status === "SUCCESS") {
                    toast.success("User status updated.");
                    getUsers();
                    fetchAnalyticsSource();
                    return;
                }
                toast.error("Failed to update user: Try again later!");
            },
            () => {
                toast.error("Failed to update user: Try again later!");
            }
        );
        setBusyUserId(null);
    };

    const promoteToAdmin = async (user) => {
        setBusyUserId(user.id);
        await AdminService.promoteUserToAdmin(user.id).then(
            (response) => {
                if (response.data.status === "SUCCESS") {
                    toast.success(
                        `${user.username} has been promoted to Admin!`
                    );
                    getUsers();
                    fetchAnalyticsSource();
                    return;
                }
                toast.error("Failed to promote user: Try again later!");
            },
            () => {
                toast.error("Failed to promote user: Try again later!");
            }
        );
        setBusyUserId(null);
    };

    useEffect(() => {
        getUsers();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchKey, pageNumber]);

    useEffect(() => {
        fetchAnalyticsSource();
    }, []);

    const sourceUsers = allUsers.length > 0 ? allUsers : data;
    const monthsWindow = useMemo(() => getLastSixMonths(), []);

    const userAnalytics = useMemo(() => {
        const txByEmail = new Map();

        allTransactions.forEach((tx) => {
            const emailKey = (tx.userEmail || "").toLowerCase();
            if (!emailKey) return;
            const prev = txByEmail.get(emailKey) || {
                count: 0,
                volume: 0,
                firstDate: null,
                lastDate: null,
            };
            prev.count += 1;
            prev.volume += Number(tx.amount) || 0;
            if (tx.date) {
                const d = new Date(tx.date);
                if (!Number.isNaN(d.getTime())) {
                    if (!prev.firstDate || d < prev.firstDate) {
                        prev.firstDate = d;
                    }
                    if (!prev.lastDate || d > prev.lastDate) {
                        prev.lastDate = d;
                    }
                }
            }
            txByEmail.set(emailKey, prev);
        });

        const enriched = sourceUsers.map((u) => {
            const emailKey = (u.email || "").toLowerCase();
            const txStats = txByEmail.get(emailKey);
            const lifetimeTxns = Math.max(
                txStats ? txStats.count : 0,
                Number(u.noOfTransactions) || 0
            );
            const totalVolume = txStats
                ? txStats.volume
                : (Number(u.income) || 0) + (Number(u.expense) || 0);

            let tier = "dormant"; // "active" | "less" | "dormant" | "left"
            let tierLabel = "Less Active (0 txns)";
            let barColor = "#C9CBC5";

            if (!u.enabled) {
                tier = "left";
                tierLabel = "Left / Deactivated";
                barColor = "#E5714D";
            } else if (lifetimeTxns >= 3) {
                tier = "active";
                tierLabel = "Highly Active";
                barColor = "#355E3B";
            } else if (lifetimeTxns >= 1) {
                tier = "less";
                tierLabel = "Less Active";
                barColor = "#D89A56";
            }

            // Determine join month from createdAt, first transaction date, or recent cohort slot
            let joinDate = u.createdAt ? new Date(u.createdAt) : null;
            if ((!joinDate || Number.isNaN(joinDate.getTime())) && txStats?.firstDate) {
                joinDate = txStats.firstDate;
            }

            let leftDate = u.deactivatedAt ? new Date(u.deactivatedAt) : null;
            if (!u.enabled && (!leftDate || Number.isNaN(leftDate.getTime()))) {
                leftDate = txStats?.lastDate || new Date();
            }

            return {
                ...u,
                lifetimeTxns,
                totalVolume: Number(totalVolume.toFixed(2)),
                tier,
                tierLabel,
                barColor,
                joinDate,
                leftDate,
                displayMetric: `${lifetimeTxns} txns`,
            };
        });

        const moreActive = enriched
            .filter((u) => u.tier === "active")
            .sort((a, b) => b.lifetimeTxns - a.lifetimeTxns || b.totalVolume - a.totalVolume);
        const lessActive = enriched
            .filter((u) => u.tier === "less" || u.tier === "dormant")
            .sort((a, b) => a.lifetimeTxns - b.lifetimeTxns);
        const leftPlatform = enriched.filter((u) => u.tier === "left");

        // Leaderboard chart: top 8 users sorted from most active down to least active
        const activityRanking = [...enriched]
            .sort(
                (a, b) =>
                    b.lifetimeTxns - a.lifetimeTxns ||
                    b.totalVolume - a.totalVolume
            )
            .slice(0, 8);

        // Monthly User Growth vs. Left Platform series across 6-month window
        const firstWindowDate = new Date(
            monthsWindow[0].year,
            monthsWindow[0].month - 1,
            1
        );
        let baselineBeforeWindow = 0;
        const joinedPerMonth = new Map();
        const leftPerMonth = new Map();

        // Users without explicit date: spread deterministically by user id order across recent months or current month
        const undatedUsers = enriched
            .filter((u) => !u.joinDate)
            .sort((a, b) => (a.id || 0) - (b.id || 0));

        undatedUsers.forEach((u, idx) => {
            // Map earlier user IDs to earlier months in the 6-month window for realistic cohort progression
            const slotIdx = Math.min(
                monthsWindow.length - 1,
                Math.max(
                    0,
                    monthsWindow.length -
                        1 -
                        Math.floor((undatedUsers.length - 1 - idx) / 2)
                )
            );
            const slotKey = monthsWindow[slotIdx].key;
            joinedPerMonth.set(slotKey, (joinedPerMonth.get(slotKey) || 0) + 1);
        });

        enriched.forEach((u) => {
            if (u.joinDate) {
                if (u.joinDate < firstWindowDate) {
                    baselineBeforeWindow += 1;
                } else {
                    const key = `${u.joinDate.getFullYear()}-${String(
                        u.joinDate.getMonth() + 1
                    ).padStart(2, "0")}`;
                    if (monthsWindow.some((m) => m.key === key)) {
                        joinedPerMonth.set(
                            key,
                            (joinedPerMonth.get(key) || 0) + 1
                        );
                    } else {
                        baselineBeforeWindow += 1;
                    }
                }
            }

            if (u.tier === "left" && u.leftDate) {
                const lKey = `${u.leftDate.getFullYear()}-${String(
                    u.leftDate.getMonth() + 1
                ).padStart(2, "0")}`;
                const targetKey = monthsWindow.some((m) => m.key === lKey)
                    ? lKey
                    : monthsWindow[monthsWindow.length - 1].key;
                leftPerMonth.set(
                    targetKey,
                    (leftPerMonth.get(targetKey) || 0) + 1
                );
            }
        });

        let runningTotal = baselineBeforeWindow;
        const monthlyGrowthSeries = monthsWindow.map((m) => {
            const joined = joinedPerMonth.get(m.key) || 0;
            const left = leftPerMonth.get(m.key) || 0;
            runningTotal = Math.max(0, runningTotal + joined - left);
            return {
                month: m.label,
                joined,
                left,
                totalUsers: runningTotal,
            };
        });

        const currentMonthGrowth =
            monthlyGrowthSeries[monthlyGrowthSeries.length - 1]?.joined || 0;

        const totalCount = enriched.length;
        const retentionRate =
            totalCount > 0
                ? Math.round(
                      ((totalCount - leftPlatform.length) / totalCount) * 100
                  )
                : 100;

        const segments = [
            {
                name: "Highly Active",
                value: moreActive.length,
                color: "#355E3B",
                desc: "3+ recorded transactions",
            },
            {
                name: "Less Active / Dormant",
                value: lessActive.length,
                color: "#D89A56",
                desc: "0–2 recorded transactions",
            },
            {
                name: "Left / Deactivated",
                value: leftPlatform.length,
                color: "#E5714D",
                desc: "Disabled accounts",
            },
        ];

        return {
            totalCount,
            moreActive,
            lessActive,
            leftPlatform,
            activityRanking,
            monthlyGrowthSeries,
            currentMonthGrowth,
            retentionRate,
            segments,
            pieSegments: segments.filter((s) => s.value > 0),
        };
    }, [sourceUsers, allTransactions, monthsWindow]);

    return (
        <Container activeNavId={5}>
            <Header title="Users" />
            <Toaster />

            {isFetching && <Loading />}
            {!isFetching && (
                <>
                    {sourceUsers.length > 0 && (
                        <>
                            {/* 4-Card User Health, Growth & Churn KPI Strip */}
                            <div className="details" style={{ marginTop: "6px" }}>
                                <div className="cc-stat-card cc-stat-coral">
                                    <div className="cc-stat-head">
                                        <span className="cc-stat-label">
                                            Platform users
                                        </span>
                                    </div>
                                    <div className="cc-stat-value">
                                        {userAnalytics.totalCount}
                                    </div>
                                    <div className="cc-stat-foot">
                                        +{userAnalytics.currentMonthGrowth} joined
                                        this month
                                    </div>
                                </div>

                                <div className="cc-stat-card cc-stat-sage">
                                    <div className="cc-stat-head">
                                        <span className="cc-stat-label">
                                            More active users
                                        </span>
                                    </div>
                                    <div className="cc-stat-value">
                                        {userAnalytics.moreActive.length}
                                    </div>
                                    <div className="cc-stat-foot">
                                        {userAnalytics.moreActive[0]
                                            ? `Top: ${userAnalytics.moreActive[0].username} (${userAnalytics.moreActive[0].lifetimeTxns} txns)`
                                            : "3+ transactions logged"}
                                    </div>
                                </div>

                                <div className="cc-stat-card cc-stat-peach">
                                    <div className="cc-stat-head">
                                        <span className="cc-stat-label">
                                            Less active / dormant
                                        </span>
                                    </div>
                                    <div className="cc-stat-value">
                                        {userAnalytics.lessActive.length}
                                    </div>
                                    <div className="cc-stat-foot">
                                        0–2 transactions recorded
                                    </div>
                                </div>

                                <div className="cc-stat-card cc-stat-dark">
                                    <div className="cc-stat-head">
                                        <span className="cc-stat-label">
                                            Left / deactivated
                                        </span>
                                    </div>
                                    <div className="cc-stat-value">
                                        {userAnalytics.leftPlatform.length}
                                    </div>
                                    <div className="cc-stat-foot">
                                        {userAnalytics.retentionRate}% platform
                                        retention
                                    </div>
                                </div>
                            </div>

                            {/* Visual Graphs Grid: 1. Monthly Growth vs Left  2. Engagement & Retention Breakdown */}
                            <div
                                className="cc-spend-grid"
                                style={{ marginBottom: "20px" }}
                            >
                                {/* Chart 1: Users Increase Per Month vs Left Platform */}
                                <div className="cc-spend-card">
                                    <div className="cc-card-head">
                                        <div>
                                            <span className="cc-spend-eyebrow">
                                                Acquisition &amp; Churn
                                            </span>
                                            <h3>
                                                Monthly user growth vs.
                                                departures
                                            </h3>
                                        </div>
                                        <span className="cc-card-sub">
                                            Last 6 months
                                        </span>
                                    </div>

                                    <div
                                        style={{
                                            width: "100%",
                                            height: 285,
                                            marginTop: "6px",
                                        }}
                                    >
                                        <ResponsiveContainer
                                            width="100%"
                                            height="100%"
                                        >
                                            <ComposedChart
                                                data={
                                                    userAnalytics.monthlyGrowthSeries
                                                }
                                                margin={{
                                                    top: 12,
                                                    right: 16,
                                                    left: -12,
                                                    bottom: 4,
                                                }}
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
                                                    allowDecimals={false}
                                                    fontSize={12}
                                                    stroke="#696C64"
                                                    tickLine={false}
                                                    axisLine={false}
                                                />
                                                <Tooltip
                                                    content={<GrowthTooltip />}
                                                    cursor={{
                                                        fill: "rgba(239, 242, 233, 0.45)",
                                                    }}
                                                />
                                                <Legend />
                                                <Bar
                                                    dataKey="joined"
                                                    name="New Users"
                                                    fill="#355E3B"
                                                    radius={[7, 7, 0, 0]}
                                                    maxBarSize={24}
                                                />
                                                <Bar
                                                    dataKey="left"
                                                    name="Left / Disabled"
                                                    fill="#E5714D"
                                                    radius={[7, 7, 0, 0]}
                                                    maxBarSize={24}
                                                />
                                                <Line
                                                    type="monotone"
                                                    dataKey="totalUsers"
                                                    name="Active Total"
                                                    stroke="#2C3426"
                                                    strokeWidth={2.5}
                                                    dot={{
                                                        r: 4,
                                                        fill: "#FA7F62",
                                                        stroke: "#2C3426",
                                                        strokeWidth: 1.5,
                                                    }}
                                                />
                                            </ComposedChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                                {/* Chart 2: Retention & Engagement Segmentation Donut + Breakdown */}
                                <div className="cc-spend-card">
                                    <div className="cc-card-head">
                                        <div>
                                            <span className="cc-spend-eyebrow">
                                                Cohort Health
                                            </span>
                                            <h3>
                                                Engagement &amp; retention mix
                                            </h3>
                                        </div>
                                        <span className="cc-card-sub">
                                            {userAnalytics.retentionRate}%
                                            retained
                                        </span>
                                    </div>

                                    <div className="cc-donut-mini">
                                        <div className="cc-donut-center-label">
                                            <span>Retention</span>
                                            <strong>
                                                {userAnalytics.retentionRate}%
                                            </strong>
                                        </div>
                                        <ResponsiveContainer
                                            width="100%"
                                            height={175}
                                        >
                                            <PieChart>
                                                <Pie
                                                    data={
                                                        userAnalytics.pieSegments
                                                    }
                                                    cx="50%"
                                                    cy="50%"
                                                    innerRadius={52}
                                                    outerRadius={76}
                                                    paddingAngle={3}
                                                    dataKey="value"
                                                    nameKey="name"
                                                    stroke="none"
                                                >
                                                    {userAnalytics.pieSegments.map(
                                                        (seg, idx) => (
                                                            <Cell
                                                                key={`seg-${idx}`}
                                                                fill={seg.color}
                                                            />
                                                        )
                                                    )}
                                                </Pie>
                                                <Tooltip />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>

                                    <div className="cc-rank-list">
                                        {userAnalytics.segments.map((seg) => {
                                            const pct =
                                                userAnalytics.totalCount > 0
                                                    ? Math.round(
                                                          (seg.value /
                                                              userAnalytics.totalCount) *
                                                              100
                                                      )
                                                    : 0;
                                            return (
                                                <div
                                                    className="cc-rank-row"
                                                    key={seg.name}
                                                >
                                                    <div className="cc-rank-top">
                                                        <div className="cc-rank-name-wrap">
                                                            <span
                                                                className="cc-rank-dot"
                                                                style={{
                                                                    backgroundColor:
                                                                        seg.color,
                                                                }}
                                                            />
                                                            <span className="cc-rank-name">
                                                                {seg.name}
                                                            </span>
                                                        </div>
                                                        <div className="cc-rank-nums">
                                                            <span className="cc-rank-share">
                                                                {pct}%
                                                            </span>
                                                            <span className="cc-rank-amt">
                                                                {seg.value}{" "}
                                                                {seg.value === 1
                                                                    ? "user"
                                                                    : "users"}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="cc-rank-track">
                                                        <div
                                                            className="cc-rank-fill"
                                                            style={{
                                                                width: `${Math.max(
                                                                    3,
                                                                    pct
                                                                )}%`,
                                                                backgroundColor:
                                                                    seg.color,
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            {/* Second Row: Most Active vs Less Active Leaderboard Chart + Spotlight Rosters */}
                            <div
                                className="cc-spend-grid"
                                style={{ marginBottom: "28px" }}
                            >
                                {/* Chart 3: User Activity Comparison Bar Graph */}
                                <div className="cc-spend-card">
                                    <div className="cc-card-head">
                                        <div>
                                            <span className="cc-spend-eyebrow">
                                                Activity Ranking
                                            </span>
                                            <h3>
                                                Most active vs. less active
                                                members
                                            </h3>
                                        </div>
                                        <span className="cc-card-sub">
                                            By recorded transactions
                                        </span>
                                    </div>

                                    <div
                                        style={{
                                            width: "100%",
                                            height: Math.max(
                                                230,
                                                userAnalytics.activityRanking
                                                    .length *
                                                    42 +
                                                    36
                                            ),
                                        }}
                                    >
                                        <ResponsiveContainer
                                            width="100%"
                                            height="100%"
                                        >
                                            <BarChart
                                                data={
                                                    userAnalytics.activityRanking
                                                }
                                                layout="vertical"
                                                margin={{
                                                    top: 8,
                                                    right: 64,
                                                    left: 8,
                                                    bottom: 8,
                                                }}
                                                barCategoryGap="26%"
                                            >
                                                <CartesianGrid
                                                    strokeDasharray="3 3"
                                                    horizontal={false}
                                                    stroke="rgba(154, 157, 150, 0.22)"
                                                />
                                                <XAxis
                                                    type="number"
                                                    allowDecimals={false}
                                                    fontSize={12}
                                                    stroke="#696C64"
                                                />
                                                <YAxis
                                                    type="category"
                                                    dataKey="username"
                                                    width={114}
                                                    fontSize={12.5}
                                                    stroke="#696C64"
                                                    tickLine={false}
                                                    axisLine={false}
                                                />
                                                <Tooltip
                                                    content={
                                                        <ActivityBarTooltip />
                                                    }
                                                    cursor={{
                                                        fill: "rgba(239, 242, 233, 0.5)",
                                                    }}
                                                />
                                                <Bar
                                                    dataKey="lifetimeTxns"
                                                    radius={[0, 9, 9, 0]}
                                                    maxBarSize={24}
                                                    minPointSize={6}
                                                >
                                                    {userAnalytics.activityRanking.map(
                                                        (entry, idx) => (
                                                            <Cell
                                                                key={`u-bar-${idx}`}
                                                                fill={
                                                                    entry.barColor
                                                                }
                                                            />
                                                        )
                                                    )}
                                                    <LabelList
                                                        dataKey="displayMetric"
                                                        position="right"
                                                        style={{
                                                            fill: "#696C64",
                                                            fontSize: "11.5px",
                                                            fontWeight: 600,
                                                        }}
                                                    />
                                                </Bar>
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                                {/* Pictorial Cohort Cards: More Active / Less Active / Left Platform */}
                                <div className="cc-spend-card">
                                    <div className="cc-card-head">
                                        <div>
                                            <span className="cc-spend-eyebrow">
                                                Member Segments
                                            </span>
                                            <h3>User activity snapshot</h3>
                                        </div>
                                        <span className="cc-card-sub">
                                            Live roster
                                        </span>
                                    </div>

                                    <div className="cc-cohort-stack">
                                        <div className="cc-cohort-block is-active-tier">
                                            <div className="cc-cohort-head">
                                                <strong>More Active</strong>
                                                <span>
                                                    {
                                                        userAnalytics.moreActive
                                                            .length
                                                    }{" "}
                                                    members
                                                </span>
                                            </div>
                                            <div className="cc-cohort-chips">
                                                {userAnalytics.moreActive
                                                    .length === 0 ? (
                                                    <span className="cc-cohort-empty">
                                                        No high-frequency users
                                                        yet
                                                    </span>
                                                ) : (
                                                    userAnalytics.moreActive
                                                        .slice(0, 5)
                                                        .map((u) => (
                                                            <span
                                                                key={u.id}
                                                                className="cc-member-pill is-green"
                                                            >
                                                                {u.username}{" "}
                                                                <small>
                                                                    {
                                                                        u.lifetimeTxns
                                                                    }
                                                                    &times;
                                                                </small>
                                                            </span>
                                                        ))
                                                )}
                                            </div>
                                        </div>

                                        <div className="cc-cohort-block is-less-tier">
                                            <div className="cc-cohort-head">
                                                <strong>
                                                    Less Active &amp; Dormant
                                                </strong>
                                                <span>
                                                    {
                                                        userAnalytics.lessActive
                                                            .length
                                                    }{" "}
                                                    members
                                                </span>
                                            </div>
                                            <div className="cc-cohort-chips">
                                                {userAnalytics.lessActive
                                                    .length === 0 ? (
                                                    <span className="cc-cohort-empty">
                                                        All enabled users are
                                                        highly active
                                                    </span>
                                                ) : (
                                                    userAnalytics.lessActive
                                                        .slice(0, 6)
                                                        .map((u) => (
                                                            <span
                                                                key={u.id}
                                                                className="cc-member-pill is-amber"
                                                            >
                                                                {u.username}{" "}
                                                                <small>
                                                                    {
                                                                        u.lifetimeTxns
                                                                    }
                                                                    &times;
                                                                </small>
                                                            </span>
                                                        ))
                                                )}
                                            </div>
                                        </div>

                                        <div className="cc-cohort-block is-left-tier">
                                            <div className="cc-cohort-head">
                                                <strong>
                                                    Left / Deactivated
                                                </strong>
                                                <span>
                                                    {
                                                        userAnalytics
                                                            .leftPlatform.length
                                                    }{" "}
                                                    accounts
                                                </span>
                                            </div>
                                            <div className="cc-cohort-chips">
                                                {userAnalytics.leftPlatform
                                                    .length === 0 ? (
                                                    <span className="cc-cohort-empty">
                                                        Zero churned or disabled
                                                        accounts
                                                    </span>
                                                ) : (
                                                    userAnalytics.leftPlatform
                                                        .slice(0, 5)
                                                        .map((u) => (
                                                            <span
                                                                key={u.id}
                                                                className="cc-member-pill is-red"
                                                            >
                                                                {u.username}
                                                            </span>
                                                        ))
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}

                    {/* Searchable, Paginated Users Directory Table */}
                    <div className="cc-ledger-header-row">
                        <div>
                            <span className="cc-spend-eyebrow">
                                Member Directory
                            </span>
                            <h2 className="cc-ledger-title">
                                All registered{" "}
                                <em className="serif-italic">users</em>
                            </h2>
                        </div>
                    </div>

                    <div className="utils page">
                        <Search
                            onChange={(val) => setSearchKey(val)}
                            placeholder="Search users by name or email"
                        />
                        <PageInfo
                            info={getPageInfo()}
                            onPrevClick={onPrevClick}
                            onNextClick={onNextClick}
                            pageNumber={pageNumber}
                            noOfPages={noOfPages}
                        />
                    </div>
                    {data.length === 0 && <Info text="No users found!" />}
                    {data.length !== 0 && (
                        <div className="cc-table-wrap">
                            <table>
                                <thead>
                                    <UsersTableHeader />
                                </thead>
                                <tbody>
                                    <UsersTableBody
                                        data={data}
                                        disableOrEnable={disableOrEnable}
                                        promoteToAdmin={promoteToAdmin}
                                        busyUserId={busyUserId}
                                        currentAdminEmail={currentUser?.email}
                                    />
                                </tbody>
                            </table>
                        </div>
                    )}
                </>
            )}
        </Container>
    );
}

export default AdminUsersManagement;

function UsersTableHeader() {
    return (
        <tr>
            <th>Member</th>
            <th>Role</th>
            <th>Expense (Mo.)</th>
            <th>Income (Mo.)</th>
            <th>Txns</th>
            <th>Status</th>
            <th>Actions</th>
        </tr>
    );
}

function UsersTableBody({
    data,
    disableOrEnable,
    promoteToAdmin,
    busyUserId,
    currentAdminEmail,
}) {
    return data.map((item) => {
        const isAdminRole = item.role === "ADMIN";
        const isSelf =
            currentAdminEmail &&
            item.email &&
            currentAdminEmail.toLowerCase() === item.email.toLowerCase();
        const isBusy = busyUserId === item.id;

        return (
            <tr key={item.id}>
                <td>
                    <div className="cc-user-cell">
                        <div className="cc-user-cell-top">
                            <strong>{item.username}</strong>
                            <span className="cc-tx-id-badge">
                                {"U" + String(item.id).padStart(5, "0")}
                            </span>
                        </div>
                        <span className="cc-user-cell-email">{item.email}</span>
                    </div>
                </td>
                <td>
                    {isAdminRole ? (
                        <span className="cc-role-badge is-admin">Admin</span>
                    ) : (
                        <span className="cc-role-badge is-user">User</span>
                    )}
                </td>
                <td>Rs. {formatInr(item.expense || 0)}</td>
                <td>Rs. {formatInr(item.income || 0)}</td>
                <td>{item.noOfTransactions || 0}</td>
                <td>
                    {item.enabled ? (
                        <span className="cc-badge-status is-enabled">
                            Enabled
                        </span>
                    ) : (
                        <span className="cc-badge-status is-disabled">
                            Disabled
                        </span>
                    )}
                </td>
                <td>
                    <div className="cc-admin-actions">
                        {!isAdminRole && (
                            <button
                                type="button"
                                className="btn-promote"
                                disabled={isBusy}
                                onClick={() => promoteToAdmin(item)}
                            >
                                {isBusy ? "Promoting..." : "Make Admin"}
                            </button>
                        )}
                        {!isSelf &&
                            (item.enabled ? (
                                <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => disableOrEnable(item.id)}
                                    className="btn-terracotta"
                                >
                                    Disable
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => disableOrEnable(item.id)}
                                    className="btn-sage"
                                >
                                    Enable
                                </button>
                            ))}
                        {isSelf && (
                            <span className="cc-self-tag">Current session</span>
                        )}
                    </div>
                </td>
            </tr>
        );
    });
}
