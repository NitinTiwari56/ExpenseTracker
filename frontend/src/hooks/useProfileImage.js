import { useCallback, useEffect, useState } from "react";
import AuthService from "../services/auth.service";
import UserService from "../services/userService";
import toast from "react-hot-toast";

const PROFILE_IMG_SYNC_EVENT = "mywallet:profile-img-updated";

function decodeBase64Image(rawBase64) {
    const cleanBase64 = rawBase64.includes(",")
        ? rawBase64.split(",")[1]
        : rawBase64;
    const binaryString = window.atob(cleanBase64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);

    for (let i = 0; i < len; ++i) {
        bytes[i] = binaryString.charCodeAt(i);
    }

    let type = "image/jpeg";
    if (cleanBase64.startsWith("iVBOR")) {
        type = "image/png";
    } else if (cleanBase64.startsWith("/9j/")) {
        type = "image/jpeg";
    } else if (cleanBase64.startsWith("R0lGOD")) {
        type = "image/gif";
    } else if (cleanBase64.startsWith("UklGR")) {
        type = "image/webp";
    }

    return new Blob([bytes], { type });
}

function useProfileImage() {
    const [profileImg, setProfileImage] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    const getProfileImage = useCallback(async () => {
        const currentUser = AuthService.getCurrentUser();
        if (!currentUser || !currentUser.email) return;

        setIsLoading(true);
        try {
            const response = await UserService.getProfileImg();
            const encoded = response?.data?.response;
            if (encoded) {
                const imageBlob = decodeBase64Image(encoded);
                const imageUrl = URL.createObjectURL(imageBlob);
                setProfileImage((prev) => {
                    if (prev && prev.startsWith("blob:")) {
                        URL.revokeObjectURL(prev);
                    }
                    return imageUrl;
                });
            } else {
                setProfileImage(null);
            }
        } catch (_) {
            toast.error("Failed to fetch profile image. Try again later");
        } finally {
            setIsLoading(false);
        }
    }, []);

    const uploadProfileImage = async (selectedFile) => {
        const currentUser = AuthService.getCurrentUser();
        if (!currentUser || !currentUser.email || !selectedFile) return;

        setIsLoading(true);
        const formData = new FormData();
        formData.append("email", currentUser.email);
        formData.append("file", selectedFile);

        try {
            await UserService.uploadProfileImg(formData);
            toast.success("Profile photo updated!");
            await getProfileImage();
            window.dispatchEvent(new Event(PROFILE_IMG_SYNC_EVENT));
        } catch (_) {
            toast.error("Failed to change profile image. Try again later");
        } finally {
            setIsLoading(false);
        }
    };

    const removeProfileImage = async () => {
        setIsLoading(true);
        try {
            await UserService.removeProfileImg();
            setProfileImage(null);
            toast.success("Profile photo removed.");
            window.dispatchEvent(new Event(PROFILE_IMG_SYNC_EVENT));
        } catch (_) {
            toast.error("Failed to remove profile image. Try again later");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        getProfileImage();

        const handleSync = () => {
            getProfileImage();
        };
        window.addEventListener(PROFILE_IMG_SYNC_EVENT, handleSync);
        return () => {
            window.removeEventListener(PROFILE_IMG_SYNC_EVENT, handleSync);
        };
    }, [getProfileImage]);

    return [profileImg, isLoading, uploadProfileImage, removeProfileImage];
}

export default useProfileImage;
