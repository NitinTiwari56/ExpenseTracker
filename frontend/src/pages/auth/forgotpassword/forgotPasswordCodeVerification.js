import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import AuthService from "../../../services/auth.service";
import AuthSplitLayout from "../../../components/utils/AuthSplitLayout";

function ForgotPasswordCodeVerification() {
    const navigate = useNavigate();
    const { email } = useParams();
    const { register, handleSubmit, formState } = useForm();

    const [response_error, setResponseError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [isSending, setIsSending] = useState(false);

    const onSubmit = async (data) => {
        setIsLoading(true);
        await AuthService.forgotPasswordverifyCode(data.code).then(
            (response) => {
                if (response.data.status === "SUCCESS") {
                    setResponseError("");
                    navigate(`/auth/forgotPassword/resetPassword/${email}`);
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

    const resendCode = async () => {
        setResponseError("");
        setIsSending(true);
        await AuthService.resendResetPasswordVerificationCode(email).then(
            (response) => {
                if (response.data.status === "SUCCESS") {
                    setResponseError("");
                } else {
                    setResponseError("Verification failed: Cannot resend email!");
                }
            },
            (error) => {
                if (error.response) {
                    setResponseError(error.response.data.response);
                } else {
                    setResponseError("Verification failed: Cannot resend email!");
                }
            }
        );
        setIsSending(false);
    };

    return (
        <AuthSplitLayout
            badge="Verify code"
            titleMain="Check your"
            titleItalic="inbox"
            subtitle="Enter the security code we sent to confirm your password reset request."
        >
            <form className="auth-form" onSubmit={handleSubmit(onSubmit)}>
                {isSending ? (
                    <div className="msg">Sending code to {email}...</div>
                ) : response_error === "" ? (
                    <div className="msg">
                        Verification code sent to{" "}
                        <strong style={{ color: "#355E3B" }}>{email}</strong>
                    </div>
                ) : null}

                {response_error !== "" && <p>{response_error}</p>}

                <div className="input-box">
                    <label>Verification code</label>
                    <input
                        placeholder="Enter verification code"
                        type="text"
                        {...register("code", {
                            required: "Code is required!",
                        })}
                    />
                    {formState.errors.code && (
                        <small>{formState.errors.code.message}</small>
                    )}
                </div>

                <div className="msg">
                    Code expires within 15 minutes for your security.
                </div>

                <div className="input-box">
                    <input
                        type="submit"
                        value={isLoading ? "Verifying..." : "Verify code"}
                        className={
                            isLoading
                                ? "button button-fill loading"
                                : "button button-fill"
                        }
                    />
                </div>

                <div className="msg">
                    Having trouble?{" "}
                    <span
                        style={{ cursor: "pointer" }}
                        onClick={resendCode}
                        className="inline-link"
                    >
                        {isSending ? "Sending code..." : "Resend code"}
                    </span>
                </div>
            </form>
        </AuthSplitLayout>
    );
}

export default ForgotPasswordCodeVerification;
