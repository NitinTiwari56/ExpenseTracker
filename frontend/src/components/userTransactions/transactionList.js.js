import "../../assets/styles/transactionList.css";
import { Link } from "react-router-dom";

function TransactionList({ list }) {
    return (
        <>
            {Object.keys(list).map((date) => (
                <div className="t-box" key={date}>
                    <div className="date">{formatDate(date)}</div>
                    <div className="t-list">
                        {list[date].map((t) => {
                            const isExpense = t.transactionType === 1;
                            return (
                                <Link
                                    to={`/user/editTransaction/${t.transactionId}`}
                                    className="t-row"
                                    key={t.transactionId}
                                >
                                    <div className="t-row-left">
                                        <p>{t.categoryName}</p>
                                        <p>{t.description || "No note added"}</p>
                                    </div>
                                    <div className="t-row-right">
                                        <span
                                            className={`t-amount-pill ${
                                                isExpense
                                                    ? "is-expense"
                                                    : "is-income"
                                            }`}
                                        >
                                            {isExpense ? "− " : "+ "}Rs. {t.amount}
                                        </span>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            ))}
        </>
    );
}

function formatDate(dateString) {
    if (["Today", "Yesterday"].includes(dateString)) {
        return dateString;
    }
    const date = new Date(dateString);
    const y = date.getFullYear();
    const m = date.toLocaleDateString("en-US", { month: "long" });
    const d = date.getDate();
    return d + " " + m + " " + y;
}

export default TransactionList;
