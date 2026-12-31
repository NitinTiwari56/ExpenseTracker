import axios from "axios";
import API_BASE_URL from "./auth.config";
import AuthService from "./auth.service";

function summarizeLedger(expenses, monthlyTrend) {
    const byCategory = new Map();
    const byItem = new Map();
    let totalExpense = 0;

    (expenses || []).forEach((t) => {
        const amt = Number(t.amount) || 0;
        if (amt <= 0) return;
        totalExpense += amt;

        const cat = t.categoryName || "General";
        byCategory.set(cat, (byCategory.get(cat) || 0) + amt);

        const desc = (t.description && t.description.trim()) || cat;
        const prev = byItem.get(desc) || { amount: 0, count: 0, category: cat };
        byItem.set(desc, {
            amount: prev.amount + amt,
            count: prev.count + 1,
            category: cat,
        });
    });

    const sortedCategories = Array.from(byCategory.entries())
        .map(([name, amount]) => ({
            name,
            amount: Number(amount.toFixed(2)),
            share:
                totalExpense > 0
                    ? Number(((amount / totalExpense) * 100).toFixed(1))
                    : 0,
        }))
        .sort((a, b) => b.amount - a.amount);

    const sortedItems = Array.from(byItem.entries())
        .map(([name, meta]) => ({
            name,
            category: meta.category,
            count: meta.count,
            amount: Number(meta.amount.toFixed(2)),
            share:
                totalExpense > 0
                    ? Number(((meta.amount / totalExpense) * 100).toFixed(1))
                    : 0,
        }))
        .sort((a, b) => b.amount - a.amount);

    const activeMonths = (monthlyTrend || []).filter(
        (m) => (m.totalIncome || 0) > 0 || (m.totalExpense || 0) > 0
    );
    const latestActive =
        activeMonths[activeMonths.length - 1] ||
        (monthlyTrend && monthlyTrend[monthlyTrend.length - 1]) || {
            totalIncome: 0,
            totalExpense: totalExpense,
        };

    return {
        totalExpense: Number(totalExpense.toFixed(2)),
        sortedCategories,
        sortedItems,
        latestIncome: Number(latestActive.totalIncome || 0),
        latestExpense: Number(latestActive.totalExpense || totalExpense || 0),
    };
}

function craftCategoryTip(name, amount, share) {
    const lower = name.toLowerCase();
    if (
        lower.includes("food") ||
        lower.includes("dining") ||
        lower.includes("restaurant") ||
        lower.includes("grocer")
    ) {
        const save = Math.round(amount * (share > 35 ? 0.24 : 0.18));
        return {
            potential_saving: Math.max(150, save),
            priority: share > 30 ? "High Impact" : "Quick Win",
            tip: `${name} accounts for ${share}% of your spending. Cap delivery/eating-out orders to weekends and batch weekly grocery lists to trim ~20–24% immediately.`,
        };
    }
    if (
        lower.includes("electric") ||
        lower.includes("utility") ||
        lower.includes("bill") ||
        lower.includes("water") ||
        lower.includes("gas")
    ) {
        const save = Math.round(amount * 0.16);
        return {
            potential_saving: Math.max(100, save),
            priority: "Optimize",
            tip: `Audit standby appliance loads, AC thermostat settings (24–25°C), and slab thresholds on ${name} to cut recurring utility charges by ~15–18%.`,
        };
    }
    if (
        lower.includes("recharge") ||
        lower.includes("internet") ||
        lower.includes("mobile") ||
        lower.includes("sub")
    ) {
        const save = Math.round(amount * 0.2);
        return {
            potential_saving: Math.max(80, save),
            priority: "Quick Win",
            tip: `Switch monthly ${name} renewals to annual/quarterly bundled plans and prune overlapping OTT or data add-ons to save ~20%.`,
        };
    }
    if (lower.includes("emi") || lower.includes("loan") || lower.includes("debt")) {
        const save = Math.round(amount * 0.1);
        return {
            potential_saving: Math.max(100, save),
            priority: "Optimize",
            tip: `Channel one extra part-prepayment per quarter toward high-interest ${name} principal or check balance-transfer rates to reduce total interest outgo.`,
        };
    }
    if (
        lower.includes("shop") ||
        lower.includes("cloth") ||
        lower.includes("entertain") ||
        lower.includes("travel")
    ) {
        const save = Math.round(amount * 0.28);
        return {
            potential_saving: Math.max(150, save),
            priority: "High Impact",
            tip: `Apply a 48-hour cooling-off rule on non-essential ${name} purchases and set a hard monthly category envelope in MyWallet.`,
        };
    }
    const save = Math.round(amount * (share > 25 ? 0.2 : 0.14));
    return {
        potential_saving: Math.max(100, save),
        priority: share > 25 ? "High Impact" : "Quick Win",
        tip: `${name} represents ${share}% of your outflow. Setting a monthly cap 15–20% below Rs. ${amount.toLocaleString(
            "en-IN"
        )} frees consistent cash for your investment SIPs.`,
    };
}

export function buildSmartLocalAnalysis({
    expenses,
    monthlyTrend,
    riskProfile = "Balanced",
}) {
    const summary = summarizeLedger(expenses, monthlyTrend);
    const sourceList =
        summary.sortedItems.length >= summary.sortedCategories.length
            ? summary.sortedItems
            : summary.sortedCategories;

    const expenseCuts = sourceList.slice(0, 4).map((item) => {
        const advice = craftCategoryTip(item.name, item.amount, item.share);
        return {
            target: item.name,
            current_spend: item.amount,
            potential_saving: advice.potential_saving,
            priority: advice.priority,
            tip: advice.tip,
        };
    });

    const unlockedSavings = expenseCuts.reduce(
        (acc, c) => acc + (c.potential_saving || 0),
        0
    );

    const existingSurplus = Math.max(
        0,
        summary.latestIncome - summary.latestExpense
    );
    const investableMonthly = Math.max(
        1500,
        Math.round(existingSurplus * 0.7 + unlockedSavings)
    );

    const stockPct =
        riskProfile === "Growth" ? 0.45 : riskProfile === "Conservative" ? 0.25 : 0.35;
    const ipoPct =
        riskProfile === "Growth" ? 0.3 : riskProfile === "Conservative" ? 0.15 : 0.25;

    const stockAmt = Math.round(investableMonthly * stockPct);
    const ipoAmt = Math.round(investableMonthly * ipoPct);
    const policyAmt = Math.max(500, investableMonthly - stockAmt - ipoAmt);

    const topName = sourceList[0]?.name || "discretionary categories";
    const topShare = sourceList[0]?.share || 0;

    return {
        mode: "smart-local",
        executive_summary:
            summary.totalExpense > 0
                ? `Your ledger shows Rs. ${summary.totalExpense.toLocaleString(
                      "en-IN"
                  )} in tracked expenses, led by ${topName} (${topShare}% of spend). Trimming top discretionary leaks can unlock ~Rs. ${unlockedSavings.toLocaleString(
                      "en-IN"
                  )}/month and fund a Rs. ${investableMonthly.toLocaleString(
                      "en-IN"
                  )}/month wealth plan across Stocks, an IPO reserve, and protective Policies.`
                : "Start logging your daily expenses so MyWallet AI can pinpoint spending leaks and size your exact monthly Stock, IPO, and Policy allocations.",
        estimated_monthly_savings: unlockedSavings || 1200,
        recommended_monthly_investment: investableMonthly,
        expense_cuts:
            expenseCuts.length > 0
                ? expenseCuts
                : [
                      {
                          target: "Track your first 5 expenses",
                          current_spend: 0,
                          potential_saving: 1500,
                          priority: "Quick Win",
                          tip: "Record food, utility bills, recharges, and subscriptions so AI can calculate exact category-level savings.",
                      },
                  ],
        investments: [
            {
                category: "Stock / ETF",
                title: "Nifty 50 Index ETF & Large-Cap Leaders SIP",
                ticker_or_provider: "NSE: NIFTYBEES / UTINIFTYETF",
                suggested_allocation: `Rs. ${Math.round(
                    stockAmt * 0.65
                ).toLocaleString("en-IN")} / mo`,
                risk_level: "Moderate",
                horizon: "3–7+ Years",
                rationale:
                    "Low-cost broad exposure to India's top 50 profitable companies—ideal core equity engine funded directly from your monthly expense savings.",
            },
            {
                category: "Stock / ETF",
                title:
                    riskProfile === "Conservative"
                        ? "Dividend Blue-Chip Basket (Banking & IT)"
                        : "Nifty Next 50 / Flexi-Cap Growth Equity",
                ticker_or_provider:
                    riskProfile === "Conservative"
                        ? "NSE: HDFCBANK · TCS · ITC"
                        : "NSE: JUNIORBEES / Flexi-Cap Direct",
                suggested_allocation: `Rs. ${Math.round(
                    stockAmt * 0.35
                ).toLocaleString("en-IN")} / mo`,
                risk_level: riskProfile === "Growth" ? "High" : "Moderate",
                horizon: "5+ Years",
                rationale:
                    riskProfile === "Conservative"
                        ? "Cash-generative market leaders with steady dividend yields and lower drawdown volatility."
                        : "Captures high-growth mid-to-large cap compounders expanding across domestic consumption and infrastructure.",
            },
            {
                category: "IPO",
                title: "SEBI Mainboard IPO Retail Lot Kitty (ASBA)",
                ticker_or_provider: "Mainboard IPOs · ~Rs. 14,000–15,000 / lot",
                suggested_allocation: `Park Rs. ${ipoAmt.toLocaleString(
                    "en-IN"
                )} / mo in Liquid ETF`,
                risk_level: riskProfile === "Conservative" ? "Moderate" : "High",
                horizon: "Listing to 18 Months",
                rationale:
                    "Build a dedicated Rs. 15,000 retail IPO lot reserve via UPI ASBA (money stays earning interest in your bank until allotment). Prioritize profitable mainboard issues with strong QIB (>10x) subscription and reasonable sector P/E.",
            },
            {
                category: "Policy & Scheme",
                title: "Public Provident Fund (PPF) / NPS Tier-1 Tax Shield",
                ticker_or_provider: "Govt. of India · 7.1% Tax-Free (EEE) / Sec 80C",
                suggested_allocation: `Rs. ${Math.round(
                    policyAmt * 0.55
                ).toLocaleString("en-IN")} / mo`,
                risk_level: "Low",
                horizon: "Long-Term Wealth & Tax",
                rationale:
                    "Sovereign-backed compounding with zero tax on maturity (PPF) or extra Rs. 50,000 deduction under Sec 80CCD(1B) (NPS) to anchor your safe wealth bucket.",
            },
            {
                category: "Policy & Scheme",
                title: "Pure Term Life + Rs. 10L Comprehensive Health Policy",
                ticker_or_provider: "IRDAI Pure Term & Sec 80D Health Cover",
                suggested_allocation: `Rs. ${Math.round(
                    policyAmt * 0.45
                ).toLocaleString("en-IN")} / mo`,
                risk_level: "Low",
                horizon: "Essential Protection",
                rationale:
                    "Protects your savings and SIPs from medical emergencies (avoid low-yield endowment plans; choose pure term cover + comprehensive hospital floater).",
            },
        ],
    };
}

export async function fetchBackendAiAnalysis({
    expenses,
    monthlyTrend,
    riskProfile = "Balanced",
}) {
    const currentUser = AuthService.getCurrentUser();
    const response = await axios.post(
        `${API_BASE_URL}/ai/analyze`,
        {
            email: currentUser?.email || "",
            riskProfile,
            expenses: expenses || [],
            monthlyTrend: monthlyTrend || [],
        },
        {
            headers: AuthService.authHeader(),
        }
    );

    if (response.data?.status === "SUCCESS" && response.data?.response) {
        return {
            mode: "groq-live",
            ...response.data.response,
        };
    }

    throw new Error(
        response.data?.response || "Backend AI analysis unavailable"
    );
}

export async function askBackendAiAdvisor({
    question,
    history,
    expenses,
    monthlyTrend,
    riskProfile = "Balanced",
}) {
    const currentUser = AuthService.getCurrentUser();
    const response = await axios.post(
        `${API_BASE_URL}/ai/ask`,
        {
            email: currentUser?.email || "",
            riskProfile,
            question,
            history: history || [],
            expenses: expenses || [],
            monthlyTrend: monthlyTrend || [],
        },
        {
            headers: AuthService.authHeader(),
        }
    );

    if (response.data?.status === "SUCCESS" && response.data?.response) {
        return response.data.response;
    }

    throw new Error(response.data?.response || "Backend AI Q&A unavailable");
}
