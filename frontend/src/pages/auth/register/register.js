import { useRef, useState } from "react";
import "../../../assets/styles/register.css";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import AuthService from "../../../services/auth.service";
import AuthSplitLayout from "../../../components/utils/AuthSplitLayout";

function Register() {
    const navigate = useNavigate();

    const { register, handleSubmit, watch, formState } = useForm();
    const password = useRef({});
    password.current = watch("password", "");

    const [response_error, setResponseError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const onSubmit = async (data) => {
        setIsLoading(true);
        await AuthService.register_req(
            data.username,
            data.email,
            data.password
        ).then(
            (response) => {
                if (response.data.status === "SUCCESS") {
                    localStorage.removeItem("user");
                    setResponseError("");
                    navigate(`/auth/userRegistrationVerfication/${data.email}`);
                } else {
                    setResponseError("Registration failed: Something went wrong!");
                }
            },
            (error) => {
                if (error.response) {
                    const resMessage = error.response.data.response;
                    setResponseError(resMessage);
                } else {
                    setResponseError("Registration failed: Something went wrong!");
                }
            }
        );
        setIsLoading(false);
    };

    return (
        <AuthSplitLayout
            badge="Get started"
            titleMain="Open your"
            titleItalic="free account"
            subtitle="Set up your personal expense workspace in seconds — budgets, categories, and recurring plans included."
        >
            <form className="auth-form" onSubmit={handleSubmit(onSubmit)}>
                {response_error !== "" && <p>{response_error}</p>}

                <div className="input-box">
                    <label>Username</label>
                    <input
                        type="text"
                        placeholder="Alex Morgan"
                        {...register("username", {
                            required: "Username is required!",
                        })}
                    />
                    {formState.errors.username && (
                        <small>{formState.errors.username.message}</small>
                    )}
                </div>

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
                        placeholder="At least 8 characters"
                        {...register("password", {
                            required: "Password is required!",
                            minLength: {
                                value: 8,
                                message: "Password must have at least 8 characters",
                            },
                        })}
                    />
                    {formState.errors.password && (
                        <small>{formState.errors.password.message}</small>
                    )}
                </div>

                <div className="input-box">
                    <label>Confirm password</label>
                    <input
                        type="password"
                        placeholder="Re-enter your password"
                        {...register("cpassword", {
                            required: "Confirm password is required!",
                            minLength: {
                                value: 8,
                                message: "Password must have at least 8 characters",
                            },
                            validate: (cpass) =>
                                cpass === password.current ||
                                "Passwords do not match!",
                        })}
                    />
                    {formState.errors.cpassword && (
                        <small>{formState.errors.cpassword.message}</small>
                    )}
                </div>

                <div className="input-box">
                    <input
                        type="submit"
                        value={isLoading ? "Creating account..." : "Open an account"}
                        className={
                            isLoading
                                ? "button button-fill loading"
                                : "button button-fill"
                        }
                    />
                </div>

                <div className="msg">
                    By registering, you agree to our user agreement, privacy policy,
                    and cookie policy.
                </div>

                <div className="msg">
                    Already a member?{" "}
                    <Link to="/auth/login" className="inline-link">
                        Sign in here
                    </Link>
                </div>
            </form>
        </AuthSplitLayout>
    );
}

export default Register;
