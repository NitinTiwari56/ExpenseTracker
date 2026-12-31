import { memo, useContext, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthService from "../../services/auth.service";
import useProfileImage from "../../hooks/useProfileImage";
import { ThemeContext } from "../../contexts/ThemeContext";

export function getInitials(name, email) {
    const source = (name || email || "W").trim();
    const parts = source.split(/[\s._-]+/).filter(Boolean);
    if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return source.slice(0, 1).toUpperCase();
}

const Header = memo(({ title }) => {
    const [email, setEmail] = useState("");
    const [username, setUsername] = useState("");
    const [isAdmin, setIsAdmin] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [profileImg] = useProfileImage();
    const { isDarkMode, toggleTheme } = useContext(ThemeContext);
    const dropdownRef = useRef(null);
    const navigate = useNavigate();

    useEffect(() => {
        const current = AuthService.getCurrentUser();
        if (current) {
            setEmail(current.email || "");
            setUsername(current.username || "Member");
            setIsAdmin(Boolean(current.roles?.includes("ROLE_ADMIN")));
        }
    }, []);

    useEffect(() => {
        if (!menuOpen) return;
        const onPointerDown = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setMenuOpen(false);
            }
        };
        const onKeyDown = (e) => {
            if (e.key === "Escape") setMenuOpen(false);
        };
        window.addEventListener("mousedown", onPointerDown);
        window.addEventListener("keydown", onKeyDown);
        return () => {
            window.removeEventListener("mousedown", onPointerDown);
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [menuOpen]);

    const initials = getInitials(username, email);
    const settingsPath = isAdmin ? "/admin/settings" : "/user/settings";

    const handleLogout = () => {
        setMenuOpen(false);
        AuthService.logout_req();
        navigate("/");
        window.location.reload();
    };

    return (
        <div className="top">
            <div className="title">
                <h1>{title}</h1>
            </div>

            <div className="profile" ref={dropdownRef}>
                <button
                    type="button"
                    className="cc-theme-btn"
                    onClick={toggleTheme}
                    aria-label={
                        isDarkMode
                            ? "Switch to warm light theme"
                            : "Switch to botanical dark theme"
                    }
                    title={isDarkMode ? "Light theme" : "Dark theme"}
                >
                    {isDarkMode ? (
                        <svg
                            width="17"
                            height="17"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <circle cx="12" cy="12" r="4" />
                            <path d="M12 2v2" />
                            <path d="M12 20v2" />
                            <path d="m4.93 4.93 1.41 1.41" />
                            <path d="m17.66 17.66 1.41 1.41" />
                            <path d="M2 12h2" />
                            <path d="M20 12h2" />
                            <path d="m6.34 17.66-1.41 1.41" />
                            <path d="m19.07 4.93-1.41 1.41" />
                        </svg>
                    ) : (
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                        </svg>
                    )}
                </button>

                <button
                    type="button"
                    className={`cc-account-trigger ${menuOpen ? "is-open" : ""}`}
                    onClick={() => setMenuOpen((prev) => !prev)}
                    aria-expanded={menuOpen}
                    aria-haspopup="menu"
                >
                    <span className="cc-avatar-box">
                        {profileImg ? (
                            <img
                                src={profileImg}
                                alt={username || "Profile"}
                                className="cc-avatar-photo"
                            />
                        ) : (
                            <span className="cc-avatar-monogram" aria-hidden="true">
                                <em className="serif-italic">{initials}</em>
                            </span>
                        )}
                        <span className="cc-avatar-status" aria-hidden="true" />
                    </span>

                    <span className="cc-account-text">
                        <span className="cc-account-name-row">
                            <span className="cc-account-name">{username}</span>
                            <span className="cc-account-role">
                                {isAdmin ? "Admin" : "Wallet"}
                            </span>
                        </span>
                        <span className="cc-account-email">{email}</span>
                    </span>

                    <span className="cc-account-chevron" aria-hidden="true">
                        <svg
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="m6 9 6 6 6-6" />
                        </svg>
                    </span>
                </button>

                {menuOpen && (
                    <div className="cc-account-dropdown" role="menu">
                        <div className="cc-dropdown-hero">
                            <div className="cc-avatar-box cc-avatar-lg">
                                {profileImg ? (
                                    <img
                                        src={profileImg}
                                        alt={username || "Profile"}
                                        className="cc-avatar-photo"
                                    />
                                ) : (
                                    <span className="cc-avatar-monogram">
                                        <em className="serif-italic">{initials}</em>
                                    </span>
                                )}
                            </div>
                            <div className="cc-dropdown-id">
                                <div className="cc-dropdown-name">{username}</div>
                                <div className="cc-dropdown-email">{email}</div>
                                <span className="cc-dropdown-badge">
                                    {isAdmin ? "Administrator" : "Personal Workspace"}
                                </span>
                            </div>
                        </div>

                        <div className="cc-dropdown-links">
                            <Link
                                to={settingsPath}
                                className="cc-dropdown-item"
                                onClick={() => setMenuOpen(false)}
                            >
                                <span className="cc-dropdown-item-left">
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <circle cx="12" cy="8" r="4" />
                                        <path d="M20 21a8 8 0 0 0-16 0" />
                                    </svg>
                                    <span>Profile &amp; Settings</span>
                                </span>
                                <span className="cc-dropdown-arrow">&#8594;</span>
                            </Link>

                            <button
                                type="button"
                                className="cc-dropdown-item"
                                onClick={toggleTheme}
                            >
                                <span className="cc-dropdown-item-left">
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <circle cx="12" cy="12" r="4" />
                                        <path d="M12 2v2M12 20v2M2 12h2m16 0h2" />
                                    </svg>
                                    <span>Appearance</span>
                                </span>
                                <span className="cc-dropdown-pill">
                                    {isDarkMode ? "Dark" : "Light"}
                                </span>
                            </button>

                            <Link
                                to="/"
                                className="cc-dropdown-item"
                                onClick={() => setMenuOpen(false)}
                            >
                                <span className="cc-dropdown-item-left">
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                                        <polyline points="9 22 9 12 15 12 15 22" />
                                    </svg>
                                    <span>Landing Hero</span>
                                </span>
                                <span className="cc-dropdown-arrow">&#8599;</span>
                            </Link>
                        </div>

                        <div className="cc-dropdown-footer">
                            <button
                                type="button"
                                className="cc-dropdown-logout"
                                onClick={handleLogout}
                            >
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                                    <polyline points="16 17 21 12 16 7" />
                                    <line x1="21" y1="12" x2="9" y2="12" />
                                </svg>
                                <span>Sign out</span>
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
});

export default Header;
