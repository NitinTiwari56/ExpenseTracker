import toast from "react-hot-toast";
import AuthService from "../../services/auth.service";
import useProfileImage from "../../hooks/useProfileImage";
import Loading from "../utils/loading";
import { getInitials } from "../utils/header";
import coastalPhoto from "../../assets/images/coastal-cliffs.jpg";

function ProfileCard({ username, email }) {
    const [profileImg, isLoading, uploadProfileImage, removeProfileImage] =
        useProfileImage();

    const currentUser = AuthService.getCurrentUser();
    const isAdmin = Boolean(currentUser?.roles?.includes("ROLE_ADMIN"));
    const memberCode = currentUser?.id
        ? `MW-${String(currentUser.id).padStart(4, "0")}`
        : "MW-ACTIVE";

    const handleFileChange = async (e) => {
        const selectedFile = e.target.files?.[0];
        e.target.value = "";
        if (!selectedFile) return;

        const maxSize = 10 * 1024 * 1024;
        if (selectedFile.size > maxSize) {
            toast.error("Image must be smaller than 10 MB.");
            return;
        }
        await uploadProfileImage(selectedFile);
    };

    const initials = getInitials(username, email);

    return (
        <div className="cc-profile-card">
            {isLoading ? (
                <div className="cc-profile-loading">
                    <Loading />
                </div>
            ) : (
                <>
                    {/* Top Coastal Cliffs Editorial Banner */}
                    <div className="cc-profile-banner">
                        <img
                            src={coastalPhoto}
                            alt=""
                            className="cc-profile-banner-img"
                            aria-hidden="true"
                        />
                        <div
                            className="cc-profile-banner-scrim"
                            aria-hidden="true"
                        />
                        <div className="cc-profile-banner-top">
                            <span className="cc-profile-tier-pill">
                                {isAdmin
                                    ? "Administrator Console"
                                    : "Personal Wallet"}
                            </span>
                            <span className="cc-profile-verified-pill">
                                <i aria-hidden="true" /> Active Member
                            </span>
                        </div>
                    </div>

                    {/* Main Identity & Photo Controls Body */}
                    <div className="cc-profile-body">
                        <div className="cc-profile-main-row">
                            <div className="cc-profile-identity">
                                <div className="cc-settings-avatar">
                                    {profileImg ? (
                                        <img
                                            src={profileImg}
                                            alt={username || "User"}
                                            className="cc-avatar-photo"
                                        />
                                    ) : (
                                        <div className="cc-avatar-monogram">
                                            <em className="serif-italic">
                                                {initials}
                                            </em>
                                        </div>
                                    )}
                                    <span
                                        className="cc-settings-status-dot"
                                        aria-hidden="true"
                                    />
                                </div>

                                <div className="cc-settings-info">
                                    <h3>{username || "MyWallet Member"}</h3>
                                    <p>{email}</p>
                                </div>
                            </div>

                            <div className="cc-settings-actions">
                                <label className="cc-upload-pill">
                                    <span>
                                        {profileImg
                                            ? "Change photo"
                                            : "Upload photo"}
                                    </span>
                                    <input
                                        type="file"
                                        onChange={handleFileChange}
                                        accept=".jpg, .jpeg, .png, .webp, .gif"
                                    />
                                </label>

                                {profileImg && (
                                    <button
                                        type="button"
                                        className="cc-remove-pill"
                                        onClick={removeProfileImage}
                                    >
                                        Remove
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Structured 3-Column Account Metadata Strip */}
                        <div className="cc-profile-meta-grid">
                            <div className="cc-profile-meta-item">
                                <span>Member ID</span>
                                <strong>{memberCode}</strong>
                            </div>
                            <div className="cc-profile-meta-item">
                                <span>Primary Currency</span>
                                <strong>INR (Rs.)</strong>
                            </div>
                            <div className="cc-profile-meta-item">
                                <span>Workspace Access</span>
                                <strong>
                                    {isAdmin
                                        ? "Full Admin Privileges"
                                        : "Budgets, Bills & Analytics"}
                                </strong>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

export default ProfileCard;
