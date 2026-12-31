import { useNavigate } from "react-router-dom";
import Logo from "../../components/utils/Logo";

function NotFoundPage() {
    const navigate = useNavigate();
    return (
        <main className="status-screen">
            <div className="status-card">
                <Logo />
                <span className="status-badge">Error 404</span>
                <h1>
                    Lost along the <em>coastline</em>
                </h1>
                <p>
                    The page you&rsquo;re looking for doesn&rsquo;t exist or may have
                    moved. Head back home to continue managing your wallet.
                </p>
                <button onClick={() => navigate("/")}>Return to home</button>
            </div>
        </main>
    );
}
export default NotFoundPage;
