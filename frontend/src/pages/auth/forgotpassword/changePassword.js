import { useRef, useState } from "react";
import "../../../assets/styles/register.css";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import AuthService from "../../../services/auth.service";
import AuthSplitLayout from "../../../components/utils/AuthSplitLayout";

function ForgotPasswordChangePassword() {
    const navigate = useNavigate();
    const { email } = useParams();

    const { register, handleSubmit, watch, formState } = useForm();
    const password = useRef({});
    password.current = watch("password", "");

    const [response_error, setResponseError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const onSubmit = async (data) => {
        setIsLoading(true);
        await AuthService.resetPassword(email, data.password).then(
            (response) => {
                if (response.data.status === "SUCCESS") {
                    setResponseError("");
                    navigate("/auth/login");
                } else {
                    setResponseError("Reset password failed: Something went wrong!");
                }
            },
            (error) => {
                if (error.response) {
                    setResponseError(error.response.data.response);
                } else {
                    setResponseError("Reset password failed: Something went wrong!");
                }
            }
        );
        setIsLoading(false);
    };

    return (
        <AuthSplitLayout
            badge="New credentials"
            titleMain="Choose a new"
            titleItalic="password"
            subtitle="Create a strong password of at least 8 characters to secure your MyWallet workspace."
        >
            <form className="auth-form" onSubmit={handleSubmit(onSubmit)}>
                {response_error !== "" && <p>{response_error}</p>}

                <div className="input-box">
                    <label>New password</label>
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
                    <label>Confirm new password</label>
                    <input
                        type="password"
                        placeholder="Repeat new password"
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
                        value={isLoading ? "Updating..." : "Save new password"}
                        className={
                            isLoading
                                ? "button button-fill loading"
                                : "button button-fill"
                        }
                    />
                </div>
            </form>
        </AuthSplitLayout>
    );
}

export default ForgotPasswordChangePassword;
