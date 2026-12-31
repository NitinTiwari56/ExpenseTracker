import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../assets/styles/welcome.css";
import coastalPhoto from "../assets/images/coastal-cliffs.jpg";
import AuthService from "../services/auth.service";
import { BrandMarkSvg } from "../components/utils/Logo";

const HERO_VIDEO_URL =
    "https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/8c7344a4-d74c-4611-a9f5-bfe0125be0ef.mp4";

function Welcome() {
    const navigate = useNavigate();
    const currentUser = AuthService.getCurrentUser();
    const isAdmin = currentUser?.roles?.includes("ROLE_ADMIN");
    const isUser = currentUser?.roles?.includes("ROLE_USER");
    const dashboardPath = isAdmin
        ? "/admin/transactions"
        : isUser
        ? "/user/dashboard"
        : "/auth/login";

    const [menuOpen, setMenuOpen] = useState(false);
    const [videoReady, setVideoReady] = useState(false);
    const [reducedMotion, setReducedMotion] = useState(() =>
        typeof window !== "undefined" && window.matchMedia
            ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
            : false
    );

    const rootRef = useRef(null);
    const headerRef = useRef(null);
    const line1Ref = useRef(null);
    const line2Ref = useRef(null);
    const line3Ref = useRef(null);
    const ledeRef = useRef(null);
    const ctaRef = useRef(null);
    const subLinkRef = useRef(null);
    const factsRef = useRef(null);
    const cardCoralRef = useRef(null);
    const cardGlassRef = useRef(null);
    const cardDarkRef = useRef(null);
    const cornerTextRef = useRef(null);

    const videoARef = useRef(null);
    const videoBRef = useRef(null);

    // Watch prefers-reduced-motion changes
    useEffect(() => {
        if (!window.matchMedia) return;
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
        const onChange = (e) => setReducedMotion(e.matches);
        if (mq.addEventListener) {
            mq.addEventListener("change", onChange);
            return () => mq.removeEventListener("change", onChange);
        }
        mq.addListener(onChange);
        return () => mq.removeListener(onChange);
    }, []);

    // Close menu on Escape or outside click
    useEffect(() => {
        if (!menuOpen) return;
        const onKey = (e) => {
            if (e.key === "Escape") setMenuOpen(false);
        };
        const onClick = (e) => {
            if (!e.target.closest(".cc-menu-wrap")) {
                setMenuOpen(false);
            }
        };
        window.addEventListener("keydown", onKey);
        window.addEventListener("mousedown", onClick);
        return () => {
            window.removeEventListener("keydown", onKey);
            window.removeEventListener("mousedown", onClick);
        };
    }, [menuOpen]);

    // Seamless forward-only 1.0s crossfade loop between two stacked video elements
    useEffect(() => {
        if (reducedMotion) return;
        const vA = videoARef.current;
        const vB = videoBRef.current;
        if (!vA || !vB) return;

        let active = vA;
        let standby = vB;
        let crossfading = false;
        let rafId = null;
        let cancelled = false;
        const CROSSFADE_SEC = 1.0;

        active.style.opacity = "1";
        standby.style.opacity = "0";
        active.currentTime = 0;

        const safePlay = (el) => {
            const p = el.play();
            if (p && typeof p.catch === "function") {
                p.catch(() => {});
            }
        };

        const tick = () => {
            if (cancelled) return;
            const dur = active.duration;
            if (dur && Number.isFinite(dur) && dur > CROSSFADE_SEC + 0.4) {
                const remaining = dur - active.currentTime;
                if (remaining <= CROSSFADE_SEC && !crossfading) {
                    crossfading = true;
                    standby.currentTime = 0;
                    safePlay(standby);
                }
                if (crossfading) {
                    const progress = Math.min(
                        1,
                        Math.max(0, (CROSSFADE_SEC - remaining) / CROSSFADE_SEC)
                    );
                    standby.style.opacity = progress.toFixed(3);
                    active.style.opacity = (1 - progress).toFixed(3);

                    if (progress >= 0.99 || active.ended || remaining <= 0.03) {
                        active.pause();
                        active.style.opacity = "0";
                        standby.style.opacity = "1";
                        const prev = active;
                        active = standby;
                        standby = prev;
                        crossfading = false;
                    }
                }
            }
            rafId = requestAnimationFrame(tick);
        };

        const startLoop = () => {
            if (cancelled) return;
            setVideoReady(true);
            safePlay(active);
            rafId = requestAnimationFrame(tick);
        };

        if (vA.readyState >= 2) {
            startLoop();
        } else {
            vA.addEventListener("loadeddata", startLoop, { once: true });
        }

        return () => {
            cancelled = true;
            if (rafId) cancelAnimationFrame(rafId);
            vA.removeEventListener("loadeddata", startLoop);
            vA.pause();
            vB.pause();
        };
    }, [reducedMotion]);

    // Single Web Animations API entrance timeline (~2.5s), cleaned up at the end
    useEffect(() => {
        if (reducedMotion) return;
        if (typeof Element === "undefined" || !Element.prototype.animate) return;

        const easeOut = "cubic-bezier(0.22, 1, 0.36, 1)";
        const animations = [];

        const runAnim = (el, keyframes, options) => {
            if (!el) return;
            const anim = el.animate(keyframes, {
                fill: "both",
                easing: easeOut,
                ...options,
            });
            animations.push(anim);
        };

        // 1. Header settles
        runAnim(
            headerRef.current,
            [
                { opacity: 0, transform: "translateY(-12px)" },
                { opacity: 1, transform: "translateY(0)" },
            ],
            { duration: 680, delay: 80 }
        );

        // 2. Headline lines wipe up one by one
        [line1Ref.current, line2Ref.current, line3Ref.current].forEach(
            (line, idx) => {
                runAnim(
                    line,
                    [
                        {
                            opacity: 0,
                            transform: "translateY(108%)",
                        },
                        {
                            opacity: 1,
                            transform: "translateY(0%)",
                        },
                    ],
                    { duration: 760, delay: 240 + idx * 140 }
                );
            }
        );

        // 3. Lede, centred CTA (preserving translateX(-50%)), secondary link & facts rise in turn
        runAnim(
            ledeRef.current,
            [
                { opacity: 0, transform: "translateY(16px)" },
                { opacity: 1, transform: "translateY(0)" },
            ],
            { duration: 700, delay: 760 }
        );

        runAnim(
            ctaRef.current,
            [
                {
                    opacity: 0,
                    transform: "translateX(-50%) translateY(16px)",
                },
                {
                    opacity: 1,
                    transform: "translateX(-50%) translateY(0px)",
                },
            ],
            { duration: 700, delay: 940 }
        );

        runAnim(
            subLinkRef.current,
            [
                { opacity: 0, transform: "translateY(10px)" },
                { opacity: 1, transform: "translateY(0)" },
            ],
            { duration: 620, delay: 1080 }
        );

        runAnim(
            factsRef.current,
            [{ opacity: 0 }, { opacity: 1 }],
            { duration: 680, delay: 1220 }
        );

        // 4. Floating banking/expense cards & corner greeting float in on the photo
        runAnim(
            cardCoralRef.current,
            [
                { opacity: 0, transform: "translateY(26px) scale(0.96)" },
                { opacity: 1, transform: "translateY(0) scale(1)" },
            ],
            { duration: 820, delay: 980 }
        );

        runAnim(
            cardGlassRef.current,
            [
                { opacity: 0, transform: "translateY(28px) scale(0.96)" },
                { opacity: 1, transform: "translateY(0) scale(1)" },
            ],
            { duration: 840, delay: 1180 }
        );

        runAnim(
            cardDarkRef.current,
            [
                { opacity: 0, transform: "translateY(28px) scale(0.96)" },
                { opacity: 1, transform: "translateY(0) scale(1)" },
            ],
            { duration: 860, delay: 1380 }
        );

        runAnim(
            cornerTextRef.current,
            [
                { opacity: 0, transform: "translateY(16px)" },
                { opacity: 1, transform: "translateY(0)" },
            ],
            { duration: 780, delay: 1580 }
        );

        // Remove all entrance animations once the ~2.5s timeline finishes so CSS hover works unhindered
        const cleanupTimer = setTimeout(() => {
            animations.forEach((anim) => {
                try {
                    anim.cancel();
                } catch (_) {}
            });
        }, 2550);

        return () => {
            clearTimeout(cleanupTimer);
            animations.forEach((anim) => {
                try {
                    anim.cancel();
                } catch (_) {}
            });
        };
    }, [reducedMotion]);

    return (
        <div className="cc-hero-page" ref={rootRef}>
            {/* LEFT PANEL — Golden-Hour Clifftop Lighthouse & Floating Expense Cards */}
            <aside className="cc-left-shell" aria-label="MyWallet live expense preview">
                <div className="cc-photo-panel">
                    <img
                        src={coastalPhoto}
                        alt="Golden-hour clifftop wildflower meadow overlooking the sea with a white lighthouse"
                        className="cc-photo-still"
                    />

                    {!reducedMotion && (
                        <div
                            className={`cc-video-layer ${videoReady ? "is-ready" : ""}`}
                            aria-hidden="true"
                        >
                            <video
                                ref={videoARef}
                                className="cc-photo-video"
                                src={HERO_VIDEO_URL}
                                muted
                                playsInline
                                preload="auto"
                            />
                            <video
                                ref={videoBRef}
                                className="cc-photo-video"
                                src={HERO_VIDEO_URL}
                                muted
                                playsInline
                                preload="auto"
                            />
                        </div>
                    )}

                    {/* Subtle warm vignette for legibility */}
                    <div className="cc-photo-vignette" aria-hidden="true" />

                    {/* Tiny white dust specks near the top (static SVG circles) */}
                    <svg
                        className="cc-dust-svg"
                        viewBox="0 0 600 260"
                        fill="none"
                        aria-hidden="true"
                    >
                        <circle cx="94" cy="48" r="1.6" fill="#FFFFFF" fillOpacity="0.65" />
                        <circle cx="168" cy="86" r="1.1" fill="#FFFFFF" fillOpacity="0.45" />
                        <circle cx="248" cy="38" r="1.8" fill="#FFFFFF" fillOpacity="0.55" />
                        <circle cx="332" cy="74" r="1.2" fill="#FFFFFF" fillOpacity="0.5" />
                        <circle cx="418" cy="52" r="1.5" fill="#FFFFFF" fillOpacity="0.6" />
                        <circle cx="496" cy="96" r="1.1" fill="#FFFFFF" fillOpacity="0.42" />
                        <circle cx="136" cy="142" r="1.3" fill="#FFFFFF" fillOpacity="0.38" />
                        <circle cx="288" cy="122" r="1.0" fill="#FFFFFF" fillOpacity="0.4" />
                    </svg>

                    {/* Overlapping Floating Expense-Tracker UI Cards */}
                    <div className="cc-cards-stage">
                        {/* 1. Coral Balance / Cash-in-Hand Card */}
                        <div className="cc-card cc-card-coral" ref={cardCoralRef}>
                            <div className="cc-coral-top">
                                <span className="cc-coral-label">CASH IN HAND</span>
                                <span className="cc-coral-dot" aria-hidden="true" />
                            </div>
                            <div className="cc-coral-amount">Rs. 84,318.40</div>
                            <div className="cc-coral-bottom">
                                <span className="cc-coral-chip">+Rs. 12,500 today</span>
                                <Link to={dashboardPath} className="cc-coral-link">
                                    VIEW DETAIL
                                </Link>
                            </div>
                        </div>

                        {/* 2. Frosted Glass Transactions & Recurring Reminder Card */}
                        <div className="cc-card cc-card-glass" ref={cardGlassRef}>
                            <div className="cc-glass-list">
                                <div className="cc-glass-row cc-glass-row-primary">
                                    <div className="cc-glass-meta">
                                        <span className="cc-glass-title">Design Retainer</span>
                                        <span className="cc-glass-sub">Income · Today</span>
                                    </div>
                                    <span className="cc-glass-pos">+Rs. 12,500</span>
                                </div>

                                <div className="cc-glass-row cc-glass-row-tucked">
                                    <span className="cc-glass-title-muted">Market &amp; Groceries</span>
                                    <span className="cc-neg-chip">&minus;Rs. 1,640</span>
                                </div>

                                <div className="cc-glass-row cc-glass-row-tucked">
                                    <span className="cc-glass-title-muted">Cloud Workspace</span>
                                    <span className="cc-neg-chip">&minus;Rs. 450</span>
                                </div>
                            </div>

                            <div className="cc-glass-reminder">
                                <span className="cc-reminder-text">
                                    Saved bill #0413 is due tomorrow
                                </span>
                                <Link
                                    to={isUser ? "/user/savedTransactions" : "/auth/login"}
                                    className="cc-reminder-action"
                                >
                                    CONFIRM BILL &#8599;
                                </Link>
                            </div>
                        </div>

                        {/* 3. Dark Botanical Budget / Wallet Card */}
                        <div className="cc-card cc-card-dark" ref={cardDarkRef}>
                            <div className="cc-dark-top">
                                <span>Monthly budget</span>
                                <span>74% left</span>
                            </div>
                            <div className="cc-dark-logo serif-italic">MyWallet</div>
                        </div>
                    </div>

                    {/* Bottom-Left Big White Greeting */}
                    <div className="cc-corner-greeting" ref={cornerTextRef}>
                        <span className="cc-hey">Hey,</span>
                        <span className="cc-its serif-italic">it&rsquo;s MyWallet!</span>
                    </div>
                </div>
            </aside>

            {/* RIGHT COLUMN — Editorial Header, 3-Line Headline, Lede, Coral CTA & Facts */}
            <section className="cc-right-col">
                <header className="cc-header" ref={headerRef}>
                    <div className="cc-menu-wrap">
                        <button
                            type="button"
                            className="cc-icon-btn cc-icon-btn-light"
                            aria-label="Open quick navigation"
                            aria-expanded={menuOpen}
                            onClick={() => setMenuOpen((prev) => !prev)}
                        >
                            <span className="cc-burger" aria-hidden="true">
                                <i />
                                <i />
                                <i />
                            </span>
                        </button>

                        {menuOpen && (
                            <nav className="cc-quick-menu" aria-label="Primary navigation">
                                <div className="cc-quick-menu-label">MyWallet Navigation</div>
                                {currentUser ? (
                                    <>
                                        <Link to={dashboardPath} onClick={() => setMenuOpen(false)}>
                                            <span>Dashboard Overview</span>
                                            <span aria-hidden="true">&#8594;</span>
                                        </Link>
                                        {isUser && (
                                            <>
                                                <Link
                                                    to="/user/transactions"
                                                    onClick={() => setMenuOpen(false)}
                                                >
                                                    <span>Transactions History</span>
                                                    <span aria-hidden="true">&#8594;</span>
                                                </Link>
                                                <Link
                                                    to="/user/savedTransactions"
                                                    onClick={() => setMenuOpen(false)}
                                                >
                                                    <span>Saved Recurring Bills</span>
                                                    <span aria-hidden="true">&#8594;</span>
                                                </Link>
                                                <Link
                                                    to="/user/statistics"
                                                    onClick={() => setMenuOpen(false)}
                                                >
                                                    <span>Income vs Expense Stats</span>
                                                    <span aria-hidden="true">&#8594;</span>
                                                </Link>
                                            </>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        <Link to="/auth/register" onClick={() => setMenuOpen(false)}>
                                            <span>Open an account</span>
                                            <span aria-hidden="true">&#8594;</span>
                                        </Link>
                                        <Link to="/auth/login" onClick={() => setMenuOpen(false)}>
                                            <span>Sign in to MyWallet</span>
                                            <span aria-hidden="true">&#8594;</span>
                                        </Link>
                                        <Link
                                            to="/auth/forgetpassword/verifyEmail"
                                            onClick={() => setMenuOpen(false)}
                                        >
                                            <span>Recover password</span>
                                            <span aria-hidden="true">&#8594;</span>
                                        </Link>
                                    </>
                                )}
                            </nav>
                        )}
                    </div>

                    <Link to="/" className="cc-wordmark" aria-label="MyWallet home">
                        <BrandMarkSvg size={30} />
                        <span>
                            My<span className="serif-italic">Wallet</span>
                        </span>
                    </Link>

                    <button
                        type="button"
                        className="cc-icon-btn cc-icon-btn-dark"
                        aria-label={currentUser ? "Go to your dashboard" : "Sign in to your account"}
                        title={currentUser ? "Open Dashboard" : "Sign in"}
                        onClick={() => navigate(dashboardPath)}
                    >
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M20 21a8 8 0 0 0-16 0" />
                            <circle cx="12" cy="8" r="4" />
                        </svg>
                    </button>
                </header>

                <div className="cc-hero-center">
                    <h1 className="cc-headline">
                        <span className="cc-line-mask">
                            <span className="cc-line" ref={line1Ref}>
                                Tracking that
                            </span>
                        </span>
                        <span className="cc-line-mask">
                            <span className="cc-line" ref={line2Ref}>
                                keeps up with
                            </span>
                        </span>
                        <span className="cc-line-mask">
                            <span className="cc-line cc-line-serif serif-italic" ref={line3Ref}>
                                everyday life
                            </span>
                        </span>
                    </h1>

                    <p className="cc-lede" ref={ledeRef}>
                        One place for expenses, budgets and
                        <br />
                        recurring bills from anywhere. Smart
                        <br />
                        insights, zero spreadsheet clutter.
                    </p>

                    <div className="cc-cta-track">
                        <Link
                            to={currentUser ? dashboardPath : "/auth/register"}
                            className="cc-cta-pill"
                            ref={ctaRef}
                        >
                            <span className="cc-cta-label">
                                {currentUser ? "Open dashboard" : "Open an account"}
                            </span>
                            <span className="cc-cta-arrow" aria-hidden="true">
                                <svg
                                    width="13"
                                    height="13"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.3"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M5 12h14" />
                                    <path d="m13 6 6 6-6 6" />
                                </svg>
                            </span>
                        </Link>
                    </div>

                    <div className="cc-sub-action" ref={subLinkRef}>
                        {currentUser ? (
                            <span>
                                Signed in as <strong>{currentUser.username}</strong> &middot;{" "}
                                <Link to={dashboardPath}>Go to workspace</Link>
                            </span>
                        ) : (
                            <span>
                                Already tracking with us?{" "}
                                <Link to="/auth/login">Log in</Link>
                            </span>
                        )}
                    </div>
                </div>

                <footer className="cc-footer-facts" ref={factsRef}>
                    <span>Smart monthly budgets</span>
                    <span className="cc-dot" aria-hidden="true">
                        &middot;
                    </span>
                    <span>Recurring bill plans</span>
                    <span className="cc-dot" aria-hidden="true">
                        &middot;
                    </span>
                    <span>Live category analytics</span>
                </footer>
            </section>
        </div>
    );
}

export default Welcome;
