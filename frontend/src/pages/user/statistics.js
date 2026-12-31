import { useEffect, useMemo, useState } from "react";
import "../../assets/styles/dashboard.css";
import IncomeVsExpenseChart from "../../components/userDashboard/incomeVsExpenseChart";
import SpendingByThingChart from "../../components/userDashboard/spendingByThingChart";
import AiFinancialAdvisor from "../../components/userDashboard/aiFinancialAdvisor";
import Header from "../../components/utils/header";
import Loading from "../../components/utils/loading";
import useExpenseVsIncomeSummary from "../../hooks/useExpenseVsIncomeSummary";
import Info from "../../components/utils/Info";
import Container from "../../components/utils/Container";
import AuthService from "../../services/auth.service";
import UserService from "../../services/userService";
import toast, { Toaster } from "react-hot-toast";

function UserStatistics() {
    const months = useMemo(() => getMonths(), []);
    const [data, isLoading, isError] = useExpenseVsIncomeSummary(months);
    const [expenses, setExpenses] = useState([]);
    const [isExpensesLoading, setIsExpensesLoading] = useState(true);

    useEffect(() => {
        let mounted = true;
        const fetchAllUserExpenses = async () => {
            const currentUser = AuthService.getCurrentUser();
            if (!currentUser || !currentUser.email) {
                setIsExpensesLoading(false);
                return;
            }
            try {
                const res = await UserService.get_transactions(
                    currentUser.email,
                    0,
                    500,
                    "",
                    "date",
                    "DESC",
                    ""
                );
                if (mounted && res?.data?.status === "SUCCESS") {
                    const grouped = res.data.response?.data || {};
                    const flat = [];
                    if (Array.isArray(grouped)) {
                        grouped.forEach((t) => {
                            if (t.transactionType === 1) flat.push(t);
                        });
                    } else {
                        Object.keys(grouped).forEach((dateKey) => {
                            (grouped[dateKey] || []).forEach((t) => {
                                const parsedDate =
                                    dateKey === "Today"
                                        ? new Date().toISOString().split("T")[0]
                                        : dateKey === "Yesterday"
                                        ? new Date(Date.now() - 86400000)
                                              .toISOString()
                                              .split("T")[0]
                                        : t.date || dateKey;
                                if (t.transactionType === 1) {
                                    flat.push({ ...t, date: parsedDate });
                                }
                            });
                        });
                    }
                    setExpenses(flat);
                }
            } catch (_) {
                // Keep page functional even if transactions call fails
            } finally {
                if (mounted) setIsExpensesLoading(false);
            }
        };

        fetchAllUserExpenses();
        return () => {
            mounted = false;
        };
    }, []);

    useEffect(() => {
        if (isError) {
            toast.error("Failed to fetch information. Try again later!");
        }
    }, [isError]);

    const busy = isLoading || isExpensesLoading;

    return (
        <Container activeNavId={9}>
            <Header title="Statistics" />
            <Toaster />
            {busy && <Loading />}
            {!busy && isError && <Info text="No data found!" />}
            {!busy && !isError && (
                <>
                    <SpendingByThingChart expenses={expenses} months={months} />
                    <AiFinancialAdvisor
                        expenses={expenses}
                        monthlyTrend={data}
                    />
                    <IncomeVsExpenseChart data={data} />
                </>
            )}
        </Container>
    );
}

export default UserStatistics;

function getMonths() {
    const months = [];
    const current_date = new Date();

    for (let i = 11; i >= 0; i--) {
        const date = new Date(
            current_date.getFullYear(),
            current_date.getMonth() - i,
            1
        );
        months.push({
            id: date.getMonth() + 1,
            year: date.getFullYear(),
            monthName: date.toLocaleString("en-US", { month: "long" }),
        });
    }

    return months;
}
