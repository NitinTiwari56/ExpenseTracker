import FadeLoader from "react-spinners/FadeLoader";

const Loading = () => {
    return (
        <div
            style={{
                width: "100%",
                height: "100%",
                minHeight: "240px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexDirection: "column",
                color: "var(--text-soft)",
                gap: "12px",
            }}
        >
            <FadeLoader
                color="#FA7F62"
                loading={true}
                height={12}
                width={4}
                radius={4}
                aria-label="Loading Spinner"
                data-testid="loader"
            />
            <small style={{ fontSize: "13px", letterSpacing: "0.02em" }}>
                Loading your workspace...
            </small>
        </div>
    );
};

export default Loading;
