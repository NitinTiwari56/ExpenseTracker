import { useEffect, useState } from "react";
import "../../../assets/styles/register.css";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import AuthService from "../../../services/auth.service";
import AuthSplitLayout from "../../../components/utils/AuthSplitLayout";

function Login() {
    const navigate = useNavigate();

    useEffect(() => {
        if (
            AuthService.getCurrentUser() &&
            AuthService.getCurrentUser().roles.includes("ROLE_USER")
        ) {
            navigate("/user/dashboard");
        } else if (
            AuthService.getCurrentUser() &&
            AuthService.getCurrentUser().roles.includes("ROLE_ADMIN")
        ) {
            navigate("/admin/transactions");
        }
    }, [navigate]);

    const { register, handleSubmit, formState } = useForm();

    const [response_error, setResponseError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const onSubmit = async (data) => {
        setIsLoading(true);
        await AuthService.login_req(data.email, data.password).then(
            () => {
                setResponseError("");
                localStorage.setItem(
                    "message",
                    JSON.stringify({ status: "SUCCESS", text: "Login successful!" })
                );

                setTimeout(() => {
                    if (AuthService.getCurrentUser().roles.includes("ROLE_USER")) {
                        navigate("/user/dashboard");
                    } else if (
                        AuthService.getCurrentUser().roles.includes("ROLE_ADMIN")
                    ) {
                        navigate("/admin/transactions");
                    }
                }, 400);
            },
            (error) => {
                const resMessage =
                    (error.response &&
                        error.response.data &&
                        error.response.data.message) ||
                    error.message ||
                    error.toString();
                if (resMessage === "Bad credentials") {
                    setResponseError("Invalid email or password!");
                } else {
                    setResponseError("Something went wrong: Try again later!");
                }
            }
        );
        setIsLoading(false);
    };

    return (
        <AuthSplitLayout
            badge="Welcome back"
            titleMain="Sign in to"
            titleItalic="your wallet"
            subtitle="Track today’s expenses, review your monthly budget, and stay ahead of recurring bills."
        >
            <form className="auth-form" onSubmit={handleSubmit(onSubmit)}>
                {response_error !== "" && <p>{response_error}</p>}

                <div className="input-box">
                    <label>Email address</label>
                    <input
                        type="text"
                        placeholder="you@example.com"
                        {...register("email", {
                            required: "Email is required!",
                            pattern: {
                                value: /^[\w-.]+@([\w-]+\.)+[\w-]{2,4}$/g,
                                message: "Invalid email address!",
                            },
                        })}
                    />
                    {formState.errors.email && (
                        <small>{formState.errors.email.message}</small>
                    )}
                </div>

                <div className="input-box">
                    <label>Password</label>
                    <input
                        type="password"
                        placeholder="Enter your password"
                        {...register("password", {
                            required: "Password is required!",
                        })}
                    />
                    {formState.errors.password && (
                        <small>{formState.errors.password.message}</small>
                    )}
                </div>

                <div className="auth-row-between">
                    <div className="msg">
                        <Link
                            to="/auth/forgetpassword/verifyEmail"
                            className="inline-link"
                        >
                            Forgot password?
                        </Link>
                    </div>
                </div>

                <div className="input-box">
                    <input
                        type="submit"
                        value={isLoading ? "Signing in..." : "Sign in"}
                        className={
                            isLoading
                                ? "button button-fill loading"
                                : "button button-fill"
                        }
                    />
                </div>

                <div className="msg">
                    New to MyWallet?{" "}
                    <Link to="/auth/register" className="inline-link">
                        Open an account
                    </Link>
                </div>
            </form>
        </AuthSplitLayout>
    );
}

export default Login;
