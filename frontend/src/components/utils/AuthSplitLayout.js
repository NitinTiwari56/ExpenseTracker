import { Link } from "react-router-dom";
import coastalPhoto from "../../assets/images/coastal-cliffs.jpg";
import Logo from "./Logo";

function AuthSplitLayout({ badge, titleMain, titleItalic, subtitle, children }) {
    return (
        <div className="auth-split-page">
            {/* Left Coastal Cliffs Editorial Panel */}
            <aside className="auth-visual-shell" aria-hidden="true">
                <div className="auth-visual-card">
                    <img
                        src={coastalPhoto}
                        alt=""
                        className="auth-visual-img"
                    />
                    <div className="auth-visual-overlay" />

                    <div className="auth-floating-preview">
                        <div className="auth-mini-coral">
                            <div className="auth-mini-top">
                                <span>MONTHLY SNAPSHOT</span>
                                <span className="auth-mini-dot" />
                            </div>
                            <div className="auth-mini-val">Rs. 84,318.40</div>
                            <div className="auth-mini-row">
                                <span className="auth-mini-pill">+18.4% saved</span>
                                <span className="auth-mini-tag">On budget</span>
                            </div>
                        </div>

                        <div className="auth-mini-dark">
                            <span>Smart categories &middot; Recurring bills</span>
                            <strong className="serif-italic">MyWallet</strong>
                        </div>
                    </div>

                    <div className="auth-visual-greeting">
                        <span>Hey,</span>
                        <em className="serif-italic">it&rsquo;s MyWallet!</em>
                    </div>
                </div>
            </aside>

            {/* Right Warm White Form Column */}
            <section className="auth-form-col">
                <div className="auth-col-topbar">
                    <Logo />
                    <Link to="/" className="auth-back-pill">
                        <span>&larr;</span>
                        <span>Back home</span>
                    </Link>
                </div>

                <div className="auth-col-body">
                    <div className="auth-heading-block">
                        {badge && <span className="auth-eyebrow">{badge}</span>}
                        <h1 className="auth-display-title">
                            {titleMain}{" "}
                            {titleItalic && (
                                <em className="serif-italic">{titleItalic}</em>
                            )}
                        </h1>
                        {subtitle && <p className="auth-subtitle">{subtitle}</p>}
                    </div>

                    {children}
                </div>

                <div className="auth-col-footer">
                    Smart budgets &middot; Recurring bills &middot; Private &amp; secure
                </div>
            </section>
        </div>
    );
}

export default AuthSplitLayout;
