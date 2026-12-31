import { Link, useNavigate } from "react-router-dom";
import AuthService from "../../services/auth.service";
import "../../assets/styles/sidebar.css";
import SideBarLinks from "./sideBarLinks";
import { useState } from "react";
import AuthVerify from "../../services/auth.verify";
import Logo from "../utils/Logo";

function Sidebar({ activeNavId }) {
    const [isSideBarOpen, setIsSideBarOpen] = useState(false);
    const navigate = useNavigate();

    const logout = () => {
        AuthService.logout_req();
        navigate("/");
        window.location.reload();
    };

    return (
        <div className={isSideBarOpen ? "side-bar open" : "side-bar"}>
            <div className="sidebar-brand-row">
                <Logo />
                <span
                    onClick={() => setIsSideBarOpen(false)}
                    className="mobile"
                    role="button"
                    aria-label="Close navigation"
                >
                    <i className="fa fa-times" aria-hidden="true"></i>
                </span>
                <span
                    onClick={() => setIsSideBarOpen(true)}
                    className="mobile menu"
                    role="button"
                    aria-label="Open navigation"
                >
                    <i className="fa fa-bars" aria-hidden="true"></i>
                </span>
            </div>

            <ul>
                {SideBarLinks.filter(
                    (link) =>
                        AuthService.getCurrentUser() &&
                        AuthService.getCurrentUser().roles.includes(link.role)
                ).map((link) => {
                    return (
                        <Link
                            key={link.id}
                            className="nav-link"
                            to={link.to}
                            onClick={() => setIsSideBarOpen(false)}
                        >
                            <li
                                className={
                                    activeNavId === link.id ? "active" : ""
                                }
                            >
                                <i className={link.icon} aria-hidden="true"></i>
                                <span>{link.name}</span>
                            </li>
                        </Link>
                    );
                })}

                <div className="sidebar-logout-wrap">
                    <span onClick={logout}>
                        <li role="button">
                            <i className="fa fa-sign-out" aria-hidden="true"></i>
                            <span>Log out</span>
                        </li>
                    </span>
                </div>
            </ul>

            <AuthVerify logOut={logout} />
        </div>
    );
}

export default Sidebar;
