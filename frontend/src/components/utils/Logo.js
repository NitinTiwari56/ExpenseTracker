import { useNavigate } from "react-router-dom";

export function BrandMarkSvg({ size = 34 }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 64 64"
            fill="none"
            className="logo-mark-svg"
            aria-hidden="true"
        >
            <defs>
                <linearGradient
                    id="mw-brand-bg"
                    x1="32"
                    y1="2"
                    x2="32"
                    y2="62"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset="0%" stopColor="#323C2B" />
                    <stop offset="100%" stopColor="#21281C" />
                </linearGradient>
                <filter
                    id="mw-fold-sh"
                    x="-20%"
                    y="-20%"
                    width="140%"
                    height="140%"
                >
                    <feDropShadow
                        dx="-0.6"
                        dy="0.8"
                        stdDeviation="1.2"
                        floodColor="#0F130D"
                        floodOpacity="0.42"
                    />
                </filter>
            </defs>
            <rect
                x="2"
                y="2"
                width="60"
                height="60"
                rx="16"
                fill="url(#mw-brand-bg)"
                stroke="#4A5841"
                strokeWidth="1.4"
            />
            <line
                x1="13.5"
                y1="20.5"
                x2="22.8"
                y2="43.8"
                stroke="#FE8A70"
                strokeWidth="7.4"
                strokeLinecap="round"
            />
            <line
                x1="32.0"
                y1="23.0"
                x2="41.2"
                y2="43.8"
                stroke="#E87054"
                strokeWidth="7.4"
                strokeLinecap="round"
            />
            <g filter="url(#mw-fold-sh)">
                <line
                    x1="22.8"
                    y1="43.8"
                    x2="32.0"
                    y2="23.0"
                    stroke="#FAF9F5"
                    strokeWidth="7.4"
                    strokeLinecap="round"
                />
                <line
                    x1="41.2"
                    y1="43.8"
                    x2="50.5"
                    y2="20.5"
                    stroke="#FAF9F5"
                    strokeWidth="7.4"
                    strokeLinecap="round"
                />
            </g>
        </svg>
    );
}

function Logo() {
    const navigate = useNavigate();

    return (
        <div
            className="logo-brand"
            onClick={() => navigate("/")}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") navigate("/");
            }}
        >
            <BrandMarkSvg size={34} />
            <span className="logo-word">
                My<em>Wallet</em>
            </span>
        </div>
    );
}

export default Logo;
