import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "../../assets/styles/dashboard.css";
import toast from "react-hot-toast";
import {
    askBackendAiAdvisor,
    buildSmartLocalAnalysis,
    fetchBackendAiAnalysis,
} from "../../services/aiAdvisorService";

const RISK_PROFILES = ["Conservative", "Balanced", "Growth"];
const INVEST_TABS = ["All", "IPO", "Stock / ETF", "Policy & Scheme"];

const QUICK_PROMPTS = [
    {
        id: "01",
        label: "Best Indian IPOs & sectors for my budget",
        prompt: "Which real Indian Mainboard IPOs and high-growth NSE sectors fit my monthly savings budget right now, and how should I screen them?",
    },
    {
        id: "02",
        label: "30-day plan to cut 20% off top bills",
        prompt: "Give me a concrete week-by-week 30-day plan to cut 20% off my highest expenses based on my exact transactions.",
    },
    {
        id: "03",
        label: "Split my surplus: Nifty SIP vs IPOs vs PPF",
        prompt: "Give me an exact monthly rupee split across Nifty 50 ETF SIP, an IPO ASBA reserve, and PPF / Term & Health insurance policies.",
    },
];

function formatInr(val) {
    return Number(val || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    });
}

function getRiskDots(risk = "Moderate") {
    const level = risk === "Low" ? 1 : risk === "High" ? 3 : 2;
    return (
        <span className="cc-risk-meter" title={`${risk} Risk`}>
            {[1, 2, 3].map((n) => (
                <i
                    key={n}
                    className={n <= level ? "is-lit" : ""}
                    data-level={risk.toLowerCase()}
                />
            ))}
            <span>{risk} Risk</span>
        </span>
    );
}

function renderInlineMarkdown(text) {
    if (!text) return null;
    const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g);
    return tokens.map((tok, i) => {
        if (!tok) return null;
        if (tok.startsWith("**") && tok.endsWith("**") && tok.length > 4) {
            return (
                <strong key={i} className="cc-md-strong">
                    {tok.slice(2, -2)}
                </strong>
            );
        }
        if (tok.startsWith("`") && tok.endsWith("`") && tok.length > 2) {
            return (
                <code key={i} className="cc-md-code">
                    {tok.slice(1, -1)}
                </code>
            );
        }
        if (tok.startsWith("*") && tok.endsWith("*") && tok.length > 2) {
            return <em key={i}>{tok.slice(1, -1)}</em>;
        }
        return <span key={i}>{tok}</span>;
    });
}

function AiMarkdownMessage({ text }) {
    const blocks = useMemo(() => {
        if (!text) return [];

        const normalized = text
            .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
            .replace(/\r\n/g, "\n")
            .replace(/:\*\*\s+-\s+/g, ":**\n  - ")
            .replace(/:\s+-\s+\*\*/g, ":\n  - **");

        const rawLines = normalized.split("\n");
        const result = [];
        let listItems = [];
        let tableRows = [];

        const flushList = () => {
            if (listItems.length > 0) {
                result.push({ type: "list", items: listItems });
                listItems = [];
            }
        };

        const flushTable = () => {
            if (tableRows.length > 0) {
                const cleaned = tableRows.filter(
                    (row) => !row.every((cell) => /^[-:\s]+$/.test(cell))
                );
                if (cleaned.length > 0) {
                    result.push({
                        type: "table",
                        header: cleaned[0],
                        rows: cleaned.slice(1),
                    });
                }
                tableRows = [];
            }
        };

        rawLines.forEach((rawLine) => {
            const trimmed = rawLine.trim();

            if (!trimmed) {
                flushList();
                flushTable();
                return;
            }

            if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
                flushList();
                const cells = trimmed
                    .slice(1, -1)
                    .split("|")
                    .map((c) => c.trim());
                tableRows.push(cells);
                return;
            } else {
                flushTable();
            }

            if (/^---+$/.test(trimmed)) {
                flushList();
                result.push({ type: "divider" });
                return;
            }

            const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
            if (headingMatch) {
                flushList();
                result.push({
                    type: "heading",
                    level: headingMatch[1].length,
                    content: headingMatch[2].replace(/^\*\*|\*\*$/g, ""),
                });
                return;
            }

            const boldTitleMatch = trimmed.match(/^\*\*([^*]+)\*\*:?$/);
            if (boldTitleMatch && trimmed.length < 90) {
                flushList();
                result.push({
                    type: "heading",
                    level: 3,
                    content: boldTitleMatch[1],
                });
                return;
            }

            const leadingSpaces = (rawLine.match(/^\s*/) || [""])[0].length;
            const bulletMatch = trimmed.match(/^(?:[-*•]|\d+\.)\s+(.+)$/);
            if (bulletMatch) {
                listItems.push({
                    isSub: leadingSpaces >= 2,
                    content: bulletMatch[1],
                });
                return;
            }

            flushList();
            result.push({ type: "paragraph", content: trimmed });
        });

        flushList();
        flushTable();
        return result;
    }, [text]);

    return (
        <div className="cc-md-root">
            {blocks.map((block, idx) => {
                if (block.type === "heading") {
                    return (
                        <h4 key={idx} className="cc-md-heading">
                            {renderInlineMarkdown(block.content)}
                        </h4>
                    );
                }
                if (block.type === "divider") {
                    return <hr key={idx} className="cc-md-hr" />;
                }
                if (block.type === "list") {
                    return (
                        <ul key={idx} className="cc-md-list">
                            {block.items.map((item, j) => (
                                <li
                                    key={j}
                                    className={
                                        item.isSub
                                            ? "cc-md-li cc-md-li-sub"
                                            : "cc-md-li"
                                    }
                                >
                                    <span
                                        className="cc-md-bullet"
                                        aria-hidden="true"
                                    />
                                    <div className="cc-md-li-content">
                                        {renderInlineMarkdown(item.content)}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    );
                }
                if (block.type === "table") {
                    return (
                        <div key={idx} className="cc-md-table-wrap">
                            <table className="cc-md-table">
                                <thead>
                                    <tr>
                                        {block.header.map((h, cIdx) => (
                                            <th key={cIdx}>
                                                {renderInlineMarkdown(h)}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {block.rows.map((r, rIdx) => (
                                        <tr key={rIdx}>
                                            {r.map((cell, cIdx) => (
                                                <td key={cIdx}>
                                                    {renderInlineMarkdown(cell)}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    );
                }
                return (
                    <p key={idx} className="cc-md-p">
                        {renderInlineMarkdown(block.content)}
                    </p>
                );
            })}
        </div>
    );
}

function AiFinancialAdvisor({ expenses, monthlyTrend }) {
    const [riskProfile, setRiskProfile] = useState("Balanced");
    const [activeTab, setActiveTab] = useState("All");

    const localBaseline = useMemo(
        () =>
            buildSmartLocalAnalysis({
                expenses,
                monthlyTrend,
                riskProfile,
            }),
        [expenses, monthlyTrend, riskProfile]
    );

    const [liveAdvice, setLiveAdvice] = useState(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    const [question, setQuestion] = useState("");
    const [chatTurns, setChatTurns] = useState([]);
    const [isAsking, setIsAsking] = useState(false);
    const chatCardRef = useRef(null);

    const activeAdvice = liveAdvice || localBaseline;

    const runBackendAnalysis = useCallback(
        async (targetRisk, showToast = false) => {
            setIsAnalyzing(true);
            try {
                const result = await fetchBackendAiAnalysis({
                    expenses,
                    monthlyTrend,
                    riskProfile: targetRisk,
                });
                setLiveAdvice(result);
                if (showToast) {
                    toast.success("AI financial insights refreshed!");
                }
            } catch (_) {
                if (showToast) {
                    toast.error("Something went wrong. Please try again later.");
                }
            } finally {
                setIsAnalyzing(false);
            }
        },
        [expenses, monthlyTrend]
    );

    useEffect(() => {
        runBackendAnalysis(riskProfile, false);
    }, [riskProfile, runBackendAnalysis]);

    const handleRiskChange = (profile) => {
        if (profile === riskProfile) return;
        setLiveAdvice(null);
        setRiskProfile(profile);
    };

    const handleAskQuestion = async (promptText, shouldScroll = false) => {
        const q = (
            typeof promptText === "string" ? promptText : question
        ).trim();
        if (!q || isAsking) return;

        if (shouldScroll && chatCardRef.current) {
            chatCardRef.current.scrollIntoView({
                behavior: "smooth",
                block: "nearest",
            });
        }

        const priorHistory = chatTurns.map((t) => ({
            role: t.role === "user" ? "user" : "assistant",
            text: t.text,
        }));

        setQuestion("");
        setChatTurns((prev) => [...prev, { role: "user", text: q }]);
        setIsAsking(true);

        try {
            const res = await askBackendAiAdvisor({
                question: q,
                history: priorHistory,
                expenses,
                monthlyTrend,
                riskProfile,
            });
            setChatTurns((prev) => [
                ...prev,
                {
                    role: "ai",
                    text: res.answer || "No response received.",
                },
            ]);
        } catch (_) {
            setChatTurns((prev) => [
                ...prev,
                {
                    role: "ai",
                    text: "Something went wrong. Please try again later.",
                },
            ]);
        } finally {
            setIsAsking(false);
        }
    };

    const visibleInvestments = useMemo(() => {
        const list = activeAdvice.investments || [];
        if (activeTab === "All") return list;
        return list.filter((item) => item.category === activeTab);
    }, [activeAdvice.investments, activeTab]);

    return (
        <section className="cc-ai-studio">
            {/* Dark Botanical Editorial Header Banner */}
            <div className="cc-ai-hero">
                <div className="cc-ai-hero-top">
                    <div className="cc-ai-title-group">
                        <div className="cc-ai-badges">
                            <span className="cc-ai-pill-coral">
                                Wealth &amp; Spend Advisory
                            </span>
                            <span className="cc-ai-pill-mode">
                                {isAnalyzing
                                    ? "Refreshing ledger analysis..."
                                    : activeAdvice.mode === "groq-live"
                                    ? "Live Portfolio Brief"
                                    : "Ledger Snapshot"}
                            </span>
                        </div>
                        <h2 className="cc-ai-heading">
                            Cut wasteful spend &amp;{" "}
                            <em className="serif-italic">invest smarter</em>
                        </h2>
                        <p className="cc-ai-summary">
                            {activeAdvice.executive_summary}
                        </p>
                    </div>

                    <div className="cc-ai-actions-col">
                        <div className="cc-ai-risk-row">
                            <span className="cc-ai-risk-label">
                                Risk profile:
                            </span>
                            <div className="cc-ai-risk-pills">
                                {RISK_PROFILES.map((rp) => (
                                    <button
                                        key={rp}
                                        type="button"
                                        className={`cc-ai-risk-btn ${
                                            riskProfile === rp
                                                ? "is-active"
                                                : ""
                                        }`}
                                        onClick={() => handleRiskChange(rp)}
                                    >
                                        {rp}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="cc-ai-btn-row">
                            <button
                                type="button"
                                className="cc-ai-run-btn"
                                onClick={() =>
                                    runBackendAnalysis(riskProfile, true)
                                }
                                disabled={isAnalyzing}
                            >
                                {isAnalyzing
                                    ? "Updating Plan..."
                                    : "Refresh Plan"}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Key Savings & Investment Potential Metrics */}
                <div className="cc-ai-metrics">
                    <div className="cc-ai-metric-box">
                        <span>Potential Monthly Expense Cut</span>
                        <strong>
                            Rs.{" "}
                            {formatInr(activeAdvice.estimated_monthly_savings)}{" "}
                            <small>/ mo</small>
                        </strong>
                    </div>
                    <div className="cc-ai-metric-box">
                        <span>Projected Annual Savings Unlocked</span>
                        <strong>
                            Rs.{" "}
                            {formatInr(
                                (activeAdvice.estimated_monthly_savings || 0) *
                                    12
                            )}{" "}
                            <small>/ yr</small>
                        </strong>
                    </div>
                    <div className="cc-ai-metric-box cc-ai-metric-highlight">
                        <span>Recommended Monthly Wealth Allocation</span>
                        <strong>
                            Rs.{" "}
                            {formatInr(
                                activeAdvice.recommended_monthly_investment
                            )}{" "}
                            <small>/ mo</small>
                        </strong>
                    </div>
                </div>
            </div>

            {/* Two-Part Studio Body: 1. Expense Reduction Plan  2. Stocks / IPOs / Policies */}
            <div className="cc-ai-columns">
                {/* Panel 1: Personalized Expense Reduction */}
                <div className="cc-spend-card cc-ai-panel">
                    <div className="cc-panel-header">
                        <div className="cc-panel-title-block">
                            <span className="cc-step-pill">Step 01 &middot; Trim Leaks</span>
                            <h3>
                                How to reduce{" "}
                                <em className="serif-italic">your expenses</em>
                            </h3>
                        </div>
                        <span className="cc-panel-meta-tag">
                            Based on your ledger
                        </span>
                    </div>

                    <div className="cc-ai-cuts-list">
                        {(activeAdvice.expense_cuts || []).map((cut, idx) => {
                            const current = Number(cut.current_spend) || 0;
                            const save = Math.max(0, Number(cut.potential_saving) || 0);
                            const afterSpend = Math.max(0, current - save);
                            const savePct =
                                current > 0 && save > 0
                                    ? Math.min(
                                          65,
                                          Math.max(
                                              6,
                                              Math.round((save / current) * 100)
                                          )
                                      )
                                    : 0;
                            const priorityClass =
                                cut.priority === "High Impact"
                                    ? "is-high"
                                    : cut.priority === "Quick Win"
                                    ? "is-quick"
                                    : "is-opt";

                            return (
                                <div
                                    className={`cc-ai-cut-card ${priorityClass}`}
                                    key={`${cut.target}-${idx}`}
                                >
                                    <div className="cc-cut-header">
                                        <div className="cc-cut-identity">
                                            <div>
                                                <div className="cc-cut-name-line">
                                                    <h4>{cut.target}</h4>
                                                    <span
                                                        className={`cc-ai-priority-tag ${priorityClass}`}
                                                    >
                                                        {cut.priority}
                                                    </span>
                                                </div>
                                                {current > 0 && (
                                                    <div className="cc-cut-flow">
                                                        <span>
                                                            Current{" "}
                                                            <strong>
                                                                Rs.{" "}
                                                                {formatInr(
                                                                    current
                                                                )}
                                                            </strong>
                                                        </span>
                                                        {save > 0 && (
                                                            <>
                                                                <span className="cc-cut-arrow">
                                                                    &rarr;
                                                                </span>
                                                                <span className="cc-cut-target-amt">
                                                                    Target{" "}
                                                                    <strong>
                                                                        Rs.{" "}
                                                                        {formatInr(
                                                                            afterSpend
                                                                        )}
                                                                    </strong>
                                                                </span>
                                                            </>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {save > 0 ? (
                                            <div className="cc-ai-save-badge">
                                                <small>SAVE</small>
                                                <strong>
                                                    Rs. {formatInr(save)}
                                                    <span>/mo</span>
                                                </strong>
                                            </div>
                                        ) : (
                                            <span className="cc-fixed-tag">
                                                Fixed outflow
                                            </span>
                                        )}
                                    </div>

                                    {current > 0 && savePct > 0 && (
                                        <div
                                            className="cc-cut-meter"
                                            title={`Trim ~${savePct}% from ${cut.target}`}
                                        >
                                            <div
                                                className="cc-cut-meter-keep"
                                                style={{
                                                    width: `${100 - savePct}%`,
                                                }}
                                            />
                                            <div
                                                className="cc-cut-meter-trim"
                                                style={{
                                                    width: `${savePct}%`,
                                                }}
                                            />
                                        </div>
                                    )}

                                    <p className="cc-ai-cut-tip">{cut.tip}</p>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Panel 2: Investment Suggestions (IPOs, Stocks/ETFs, Policies) */}
                <div className="cc-spend-card cc-ai-panel">
                    <div className="cc-panel-header cc-panel-header-wrap">
                        <div className="cc-panel-title-block">
                            <span className="cc-step-pill">
                                Step 02 &middot; Deploy Surplus
                            </span>
                            <h3>
                                Where to invest:{" "}
                                <em className="serif-italic">
                                    IPOs, Stocks &amp; Policies
                                </em>
                            </h3>
                        </div>

                        <div className="cc-seg-control">
                            {INVEST_TABS.map((tab) => (
                                <button
                                    key={tab}
                                    type="button"
                                    className={`cc-seg-btn ${
                                        activeTab === tab ? "is-active" : ""
                                    }`}
                                    onClick={() => setActiveTab(tab)}
                                >
                                    {tab === "Policy & Scheme"
                                        ? "Policies"
                                        : tab === "Stock / ETF"
                                        ? "Stocks"
                                        : tab}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="cc-ai-invest-grid">
                        {visibleInvestments.map((inv, idx) => {
                            const variant =
                                inv.category === "IPO"
                                    ? "is-ipo"
                                    : inv.category === "Stock / ETF"
                                    ? "is-stock"
                                    : "is-policy";
                            return (
                                <div
                                    className={`cc-ai-invest-card ${variant}`}
                                    key={`${inv.title}-${idx}`}
                                >
                                    <div className="cc-inv-card-top">
                                        <span
                                            className={`cc-ai-cat-badge ${variant}`}
                                        >
                                            {inv.category}
                                        </span>
                                        <span className="cc-inv-horizon">
                                            {inv.horizon}
                                        </span>
                                    </div>

                                    <h4 className="cc-ai-inv-title">
                                        {inv.title}
                                    </h4>

                                    <div className="cc-inv-alloc-band">
                                        <div className="cc-inv-ticker">
                                            <span>INSTRUMENT</span>
                                            <strong>
                                                {inv.ticker_or_provider}
                                            </strong>
                                        </div>
                                        <div className="cc-inv-amount">
                                            <span>ALLOCATION</span>
                                            <strong>
                                                {inv.suggested_allocation}
                                            </strong>
                                        </div>
                                    </div>

                                    <p className="cc-ai-inv-desc">
                                        {inv.rationale}
                                    </p>

                                    <div className="cc-inv-footer">
                                        {getRiskDots(inv.risk_level)}
                                        <button
                                            type="button"
                                            className="cc-inv-ask-link"
                                            onClick={() =>
                                                handleAskQuestion(
                                                    `Explain how to invest in ${inv.title} (${inv.ticker_or_provider}) with ${inv.suggested_allocation}, key risks to check, and whether it fits my current expenses.`,
                                                    true
                                                )
                                            }
                                        >
                                            Deep dive &#8599;
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Redesigned Editorial Ask MyWallet AI Console */}
            <div className="cc-ai-console" ref={chatCardRef}>
                <div className="cc-console-top">
                    <div className="cc-console-brand">
                        <div>
                            <div className="cc-console-title-row">
                                <h3>
                                    Financial{" "}
                                    <em className="serif-italic">Desk</em>
                                </h3>
                                <span className="cc-console-live-tag">
                                    <i /> Synced with your transactions
                                </span>
                            </div>
                            <p>
                                Ask specific questions on Mainboard IPOs, NSE
                                equities, mutual fund SIPs, tax policies, or
                                lowering monthly bills.
                            </p>
                        </div>
                    </div>

                    {chatTurns.length > 0 && (
                        <button
                            type="button"
                            className="cc-console-clear"
                            onClick={() => setChatTurns([])}
                        >
                            Clear chat
                        </button>
                    )}
                </div>

                <div className="cc-console-prompts">
                    {QUICK_PROMPTS.map((qp) => (
                        <button
                            key={qp.id}
                            type="button"
                            className="cc-prompt-card"
                            onClick={() => handleAskQuestion(qp.prompt)}
                            disabled={isAsking}
                        >
                            <span className="cc-prompt-icon">{qp.id}</span>
                            <span className="cc-prompt-label">{qp.label}</span>
                        </button>
                    ))}
                </div>

                {chatTurns.length > 0 && (
                    <div className="cc-ai-chat-thread">
                        {chatTurns.map((turn, idx) => (
                            <div
                                key={idx}
                                className={`cc-ai-msg ${
                                    turn.role === "user" ? "is-user" : "is-ai"
                                }`}
                            >
                                <div className="cc-ai-msg-header">
                                    <span className="cc-ai-msg-label">
                                        {turn.role === "user"
                                            ? "You"
                                            : "Advisory Desk"}
                                    </span>
                                </div>
                                {turn.role === "user" ? (
                                    <div className="cc-ai-msg-body">
                                        {turn.text}
                                    </div>
                                ) : (
                                    <AiMarkdownMessage text={turn.text} />
                                )}
                            </div>
                        ))}
                        {isAsking && (
                            <div className="cc-ai-msg is-ai">
                                <div className="cc-ai-msg-header">
                                    <span className="cc-ai-msg-label">
                                        Advisory Desk
                                    </span>
                                </div>
                                <div className="cc-ai-thinking">
                                    <span className="cc-thinking-dot" />
                                    <span className="cc-thinking-dot" />
                                    <span className="cc-thinking-dot" />
                                    <span>
                                        Reviewing your ledger...
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                <form
                    className="cc-console-bar"
                    onSubmit={(e) => {
                        e.preventDefault();
                        handleAskQuestion(question);
                    }}
                >
                    <input
                        type="text"
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        placeholder="Ask about an IPO, NSE stock SIP, PPF/NPS tax policy, or how to lower any expense..."
                    />
                    <button
                        type="submit"
                        className={`cc-console-submit ${
                            question.trim() ? "is-ready" : ""
                        }`}
                        disabled={isAsking || !question.trim()}
                    >
                        <span>{isAsking ? "Working..." : "Send"}</span>
                        <span className="cc-console-submit-arrow" aria-hidden="true">
                            &rarr;
                        </span>
                    </button>
                </form>

                <div className="cc-ai-disclaimer">
                    Educational financial insights generated from your MyWallet
                    history. Always verify SEBI RHP filings, policy terms, and
                    your risk tolerance before investing.
                </div>
            </div>
        </section>
    );
}

export default AiFinancialAdvisor;
