import { useNavigate } from "react-router-dom";
import Logo from "../../components/utils/Logo";

function UnAuthorizedAccessPage() {
    const navigate = useNavigate();
    return (
        <main className="status-screen">
            <div className="status-card">
                <Logo />
                <span className="status-badge">401 &middot; Restricted</span>
                <h1>
                    Sign in to <em>continue</em>
                </h1>
                <p>
                    You don&rsquo;t currently have permission to view this workspace.
                    Sign in with an authorized MyWallet account or return home.
                </p>
                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", justifyContent: "center" }}>
                    <button onClick={() => navigate("/auth/login")}>Sign in</button>
                    <button className="outline" onClick={() => navigate("/")}>
                        Back home
                    </button>
                </div>
            </div>
        </main>
    );
}
export default UnAuthorizedAccessPage;
