import { Link } from "react-router-dom";
import AuthSplitLayout from "../../../components/utils/AuthSplitLayout";

function RegistrationSuccess() {
    return (
        <AuthSplitLayout
            badge="All set"
            titleMain="Welcome to"
            titleItalic="MyWallet"
            subtitle="Your account has been verified and is ready for your first budget and expense log."
        >
            <div className="auth-form" style={{ alignItems: "center", textAlign: "center" }}>
                <div
                    style={{
                        width: "56px",
                        height: "56px",
                        borderRadius: "18px",
                        backgroundColor: "#E7EFE3",
                        color: "#355E3B",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                    }}
                >
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 6 9 17l-5-5" />
                    </svg>
                </div>
                <h3 style={{ fontSize: "20px" }}>Account created successfully</h3>
                <div className="msg">
                    Sign in now to set your monthly budget and start tracking expenses.
                </div>
                <Link to="/auth/login" style={{ width: "100%", textDecoration: "none" }}>
                    <button className="button button-fill">Continue to Sign in</button>
                </Link>
            </div>
        </AuthSplitLayout>
    );
}

export default RegistrationSuccess;
