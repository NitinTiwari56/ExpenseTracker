import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import AuthService from "../../../services/auth.service";
import AuthSplitLayout from "../../../components/utils/AuthSplitLayout";

const ForgotPasswordEmailVerfication = () => {
    const navigate = useNavigate();
    const { register, handleSubmit, formState } = useForm();

    const [response_error, setResponseError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const onSubmit = async (data) => {
        setIsLoading(true);
        await AuthService.forgotPasswordVerifyEmail(data.email).then(
            (response) => {
                if (response.data.status === "SUCCESS") {
                    setResponseError("");
                    navigate(`/auth/forgotPassword/verifyAccount/${data.email}`);
                } else {
                    setResponseError("Verification failed: Something went wrong!");
                }
            },
            (error) => {
                if (error.response) {
                    setResponseError(error.response.data.response);
                } else {
                    setResponseError("Verification failed: Something went wrong!");
                }
            }
        );
        setIsLoading(false);
    };

    return (
        <AuthSplitLayout
            badge="Account recovery"
            titleMain="Reset your"
            titleItalic="password"
            subtitle="Enter the email address connected to your MyWallet account and we’ll send a one-time code."
        >
            <form className="auth-form" onSubmit={handleSubmit(onSubmit)}>
                {response_error !== "" && <p>{response_error}</p>}

                <div className="input-box">
                    <label>Registered email</label>
                    <input
                        placeholder="you@example.com"
                        type="text"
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
                    <input
                        type="submit"
                        value={isLoading ? "Sending code..." : "Send verification code"}
                        className={
                            isLoading
                                ? "button button-fill loading"
                                : "button button-fill"
                        }
                    />
                </div>

                <div className="msg">
                    Remembered it?{" "}
                    <Link to="/auth/login" className="inline-link">
                        Back to Sign in
                    </Link>
                </div>
            </form>
        </AuthSplitLayout>
    );
};

export default ForgotPasswordEmailVerfication;
