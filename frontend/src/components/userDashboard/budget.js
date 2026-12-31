import { useState } from "react";
import { useForm } from "react-hook-form";
import {
    PieChart,
    Pie,
    Cell,
    ResponsiveContainer,
    Tooltip,
    Legend,
} from "recharts";
import "../../assets/styles/transactionList.css";

function Budget({ totalExpense, budgetAmount, saveBudget, currentMonth }) {
    const { register, handleSubmit, reset, formState } = useForm();
    const [formToggle, setFormToggle] = useState(false);
    const balance =
        budgetAmount - totalExpense < 0 ? 0 : budgetAmount - totalExpense;

    const toggleForm = (e) => {
        e.preventDefault();
        setFormToggle(!formToggle);
        reset({ amount: budgetAmount });
    };

    const onSubmit = (formData) => {
        saveBudget(formData);
        setFormToggle(!formToggle);
        reset({ amount: budgetAmount });
    };

    const data2 = [
        { name: "Spent", value: totalExpense },
        { name: "Remaining", value: balance },
    ];

    const COLORS2 = ["#E5714D", "#4E7453"];

    return (
        <>
            <div className="chart">
                <div className="chart-top">
                    <h2>Monthly Budget: Rs. {budgetAmount}</h2>
                    {currentMonth.id === new Date().getMonth() + 1 && (
                        <button className="outline" onClick={toggleForm}>
                            Edit budget
                        </button>
                    )}
                </div>
                <ResponsiveContainer width="100%" height={235}>
                    <PieChart>
                        <Pie
                            data={data2}
                            cx="50%"
                            cy="68%"
                            startAngle={180}
                            endAngle={0}
                            innerRadius={72}
                            outerRadius={104}
                            paddingAngle={2}
                            dataKey="value"
                            label
                        >
                            {data2.map((entry, index) => (
                                <Cell
                                    key={`cell-${index}`}
                                    fill={COLORS2[index]}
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
                <h4>Remaining balance: Rs. {budgetAmount - totalExpense}</h4>
            </div>

            <div className={formToggle ? "budget-form active" : "budget-form"}>
                <form
                    className="auth-form t-form"
                    onSubmit={handleSubmit(onSubmit)}
                >
                    <h1>Monthly budget</h1>
                    <hr />
                    <div className="input-box">
                        <label>Target amount (Rs.)</label>
                        <input
                            type="text"
                            placeholder="e.g. 50000"
                            {...register("amount", {
                                required: "Amount is required!",
                                pattern: {
                                    value: /^[0-9.]{1,}$/g,
                                    message: "Invalid amount!",
                                },
                            })}
                        />
                        {formState.errors.amount && (
                            <small>{formState.errors.amount.message}</small>
                        )}
                    </div>
                    <div className="t-btn input-box">
                        <input
                            type="submit"
                            value="Save budget"
                            className="button button-fill"
                        />
                        <button
                            type="button"
                            className="button outline"
                            onClick={toggleForm}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </>
    );
}

export default Budget;
