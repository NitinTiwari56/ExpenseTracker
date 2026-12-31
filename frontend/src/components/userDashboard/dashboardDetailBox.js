function DashboardDetailBox({
    total_income,
    total_expense,
    cash_in_hand,
    no_of_transactions,
}) {
    return (
        <div className="details">
            <div className="cc-stat-card cc-stat-coral">
                <div className="cc-stat-head">
                    <span className="cc-stat-label">Cash in hand</span>
                    <span className="cc-stat-icon" aria-hidden="true">
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M4 6.5 8.5 18 12 9l3.5 9L20 6.5" />
                        </svg>
                    </span>
                </div>
                <div className="cc-stat-value">Rs. {cash_in_hand}</div>
                <div className="cc-stat-foot">Net available balance</div>
            </div>

            <div className="cc-stat-card cc-stat-sage">
                <div className="cc-stat-head">
                    <span className="cc-stat-label">Total income</span>
                    <span className="cc-stat-icon" aria-hidden="true">
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M7 17 17 7" />
                            <path d="M7 7h10v10" />
                        </svg>
                    </span>
                </div>
                <div className="cc-stat-value">Rs. {total_income}</div>
                <div className="cc-stat-foot">Inflows this period</div>
            </div>

            <div className="cc-stat-card cc-stat-peach">
                <div className="cc-stat-head">
                    <span className="cc-stat-label">Total expense</span>
                    <span className="cc-stat-icon" aria-hidden="true">
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                            <path d="m7 7 10 10" />
                            <path d="M17 7v10H7" />
                        </svg>
                    </span>
                </div>
                <div className="cc-stat-value">Rs. {total_expense}</div>
                <div className="cc-stat-foot">Outflows this period</div>
            </div>

            <div className="cc-stat-card cc-stat-dark">
                <div className="cc-stat-head">
                    <span className="cc-stat-label">Transactions</span>
                    <span className="cc-stat-icon" aria-hidden="true">
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M16 3h5v5" />
                            <path d="M4 20 21 3" />
                            <path d="M21 16v5h-5" />
                            <path d="M15 15l6 6" />
                            <path d="M4 4l5 5" />
                        </svg>
                    </span>
                </div>
                <div className="cc-stat-value">{no_of_transactions}</div>
                <div className="cc-stat-foot">Recorded entries</div>
            </div>
        </div>
    );
}

export default DashboardDetailBox;
