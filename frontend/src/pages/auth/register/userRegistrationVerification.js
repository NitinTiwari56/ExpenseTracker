import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import AuthService from "../../../services/auth.service";
import AuthSplitLayout from "../../../components/utils/AuthSplitLayout";

const UserRegistrationVerfication = () => {
    const navigate = useNavigate();
    const { email } = useParams();
    const { register, handleSubmit, formState } = useForm();

    const [response_error, setResponseError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [isSending, setIsSending] = useState(false);

    const onSubmit = async (data) => {
        setIsLoading(true);
        await AuthService.verifyRegistrationVerificationCode(data.code).then(
            (response) => {
                if (response.data.status === "SUCCESS") {
                    navigate("/auth/success-registration");
                    setResponseError("");
                } else {
                    setResponseError("Verification failed: Invalid code!");
                }
            },
            (error) => {
                if (error.response) {
                    setResponseError(error.response.data.response);
                } else {
                    setResponseError("Verification failed: Try again later!");
                }
            }
        );
        setIsLoading(false);
    };

    const resendCode = async () => {
        setIsSending(true);
        await AuthService.resendRegistrationVerificationCode(email).then(
            () => {
                setResponseError("");
            },
            () => {
                setResponseError("Cannot send verification email right now!");
            }
        );
        setIsSending(false);
    };

    return (
        <AuthSplitLayout
            badge="Email verification"
            titleMain="Confirm your"
            titleItalic="email address"
            subtitle="Enter the verification code sent to your inbox to activate your MyWallet account."
        >
            <form className="auth-form" onSubmit={handleSubmit(onSubmit)}>
                {isSending ? (
                    <div className="msg">Sending verification code to {email}...</div>
                ) : response_error === "" ? (
                    <div className="msg">
                        Code sent to{" "}
                        <strong style={{ color: "#355E3B" }}>{email}</strong>
                    </div>
                ) : null}

                {response_error !== "" && <p>{response_error}</p>}

                <div className="input-box">
                    <label>Verification code</label>
                    <input
                        placeholder="Enter 6-digit code"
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
                    Note: Your verification code expires within 15 minutes.
                </div>

                <div className="input-box">
                    <input
                        type="submit"
                        value={isLoading ? "Verifying..." : "Verify email"}
                        className={
                            isLoading
                                ? "button button-fill loading"
                                : "button button-fill"
                        }
                    />
                </div>

                <div className="msg">
                    Didn&rsquo;t receive it?{" "}
                    <span
                        style={{ cursor: "pointer" }}
                        onClick={resendCode}
                        className="inline-link"
                    >
                        {isSending ? "Sending..." : "Resend code"}
                    </span>
                </div>
            </form>
        </AuthSplitLayout>
    );
};

export default UserRegistrationVerfication;
