function Info({ text }) {
    return (
        <div
            style={{
                width: "100%",
                minHeight: "260px",
                marginTop: "18px",
                padding: "36px 24px",
                borderRadius: "22px",
                backgroundColor: "var(--bg-elevated)",
                border: "1px dashed var(--border-subtle)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                color: "var(--text-soft)",
                textAlign: "center",
                fontSize: "15px",
            }}
        >
            <span>{text}</span>
        </div>
    );
}

export default Info;
