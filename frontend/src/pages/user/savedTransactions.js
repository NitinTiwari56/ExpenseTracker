import { useEffect, useState } from "react";
import UserService from "../../services/userService";
import Header from "../../components/utils/header";
import Loading from "../../components/utils/loading";
import { Link, useLocation } from "react-router-dom";
import Info from "../../components/utils/Info.js";
import Container from "../../components/utils/Container.js";
import toast, { Toaster } from "react-hot-toast";

function SavedTransactions() {
    const [userTransactions, setUserTransactions] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const location = useLocation();

    const getTransactions = async () => {
        setIsLoading(true);
        await UserService.getSavedTransactions().then(
            (response) => {
                if (response.data.status === "SUCCESS") {
                    setUserTransactions(response.data.response);
                    return;
                }
            },
            () => {
                toast.error("Failed to fetch all transactions: Try again later!");
            }
        );
        setIsLoading(false);
    };

    const saveTransaction = async (id) => {
        setIsLoading(true);
        await UserService.addSavedTransaction(id).then(
            (response) => {
                toast.success(response.data.response);
                getTransactions();
            },
            () => {
                toast.error("Failed to save transaction: Try again later!");
            }
        );
        setIsLoading(false);
    };

    const skipTransaction = async (id) => {
        setIsLoading(true);
        await UserService.skipSavedTransaction(id).then(
            (response) => {
                toast.success(response.data.response);
                getTransactions();
            },
            () => {
                toast.error("Failed to skip transaction: Try again later!");
            }
        );
        setIsLoading(false);
    };

    useEffect(() => {
        getTransactions();
    }, []);

    useEffect(() => {
        location.state && toast.success(location.state.text);
        location.state = null;
    }, [location]);

    return (
        <Container activeNavId={11}>
            <Header title="Saved Transactions" />
            <Toaster />

            {isLoading && <Loading />}
            {!isLoading && (
                <>
                    <div className="st-top">
                        <h2>
                            Keep recurring bills and scheduled payouts ready for
                            one-click confirmation.
                        </h2>
                        <Link to="/user/savedTransactions/new">
                            <button>+ Add recurring plan</button>
                        </Link>
                    </div>

                    {userTransactions.length === 0 && (
                        <Info text="No saved recurring transactions yet." />
                    )}
                    {userTransactions.length !== 0 && (
                        <SavedTransactionList
                            list={userTransactions}
                            saveTransaction={saveTransaction}
                            skipTransaction={skipTransaction}
                        />
                    )}
                </>
            )}
        </Container>
    );
}

export default SavedTransactions;

function SavedTransactionList({ list, saveTransaction, skipTransaction }) {
    return (
        <div className="st-list">
            {list.map((t) => {
                const isExpense = t.transactionType === 1;
                return (
                    t.dueInformation && (
                        <div className="st-card" key={t.planId}>
                            <div className="topic">
                                <h4>{t.categoryName}</h4>
                                <span
                                    className={`t-amount-pill ${
                                        isExpense ? "is-expense" : "is-income"
                                    }`}
                                >
                                    {isExpense ? "− " : "+ "}Rs. {t.amount}
                                </span>
                            </div>
                            <p>{t.description || "Scheduled recurring entry"}</p>
                            <p
                                className={
                                    t.dueInformation.includes("overdue")
                                        ? "due overdue"
                                        : t.dueInformation.includes("Today")
                                        ? "due today"
                                        : "due"
                                }
                            >
                                {t.dueInformation} ({t.frequency})
                                {t.dueInformation.includes("overdue") ? (
                                    <i
                                        className="fa fa-exclamation-circle"
                                        aria-hidden="true"
                                    ></i>
                                ) : t.dueInformation.includes("Today") ? (
                                    <i
                                        className="fa fa-history"
                                        aria-hidden="true"
                                    ></i>
                                ) : null}
                            </p>
                            <div className="st-actions">
                                <button
                                    onClick={() => saveTransaction(t.planId)}
                                >
                                    Confirm
                                </button>
                                <button
                                    className="button outline"
                                    onClick={() => skipTransaction(t.planId)}
                                >
                                    Skip
                                </button>
                                <Link to={`/user/editSavedTransaction/${t.planId}`}>
                                    <button className="button outline">
                                        Edit
                                    </button>
                                </Link>
                            </div>
                        </div>
                    )
                );
            })}
        </div>
    );
}
