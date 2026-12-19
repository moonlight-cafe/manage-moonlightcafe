import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Profile.css';
import { Navbar, API, Method, Config } from '../config/Init';

export default function Profile() {
        const navigate = useNavigate();
        const logindata = Method.checkLoginStatus();

        const [user, setUser] = useState(null);
        const [loading, setLoading] = useState(false);
        const [modalVisible, setModalVisible] = useState(false);

        // Change Password Multi-Step Modal State (0: Closed, 1: Send OTP, 2: Enter OTP, 3: Set New Password)
        const [pwdModalStep, setPwdModalStep] = useState(0);
        const [isAnimatingResetAlertOut, setIsAnimatingResetAlertOut] = useState(false);
        const [resetPasswordLoading, setResetPasswordLoading] = useState(false);
        const [pwdVerifyLoading, setPwdVerifyLoading] = useState(false);
        const [pwdResetLoading, setPwdResetLoading] = useState(false);
        const [pwdOtp, setPwdOtp] = useState(["", "", "", "", "", ""]);
        const [pwdResendTimer, setPwdResendTimer] = useState(30);
        const [pwdResendLoading, setPwdResendLoading] = useState(false);
        const [resetPasswordToken, setResetPasswordToken] = useState("");
        const [newPassword, setNewPassword] = useState("");
        const [confirmPassword, setConfirmPassword] = useState("");
        const [showNewPassword, setShowNewPassword] = useState(false);
        const [showConfirmPassword, setShowConfirmPassword] = useState(false);
        const pwdOtpInputRefs = useRef([]);

        const [twoFAModalVisible, setTwoFAModalVisible] = useState(false);
        const [isAnimatingAlertOut, setIsAnimatingAlertOut] = useState(false);
        const [isAnimatingTwoFAAlertOut, setIsAnimatingTwoFAAlertOut] = useState(false);
        const [twoFALoading, setTwoFALoading] = useState(false);
        const [twoFACode, setTwoFACode] = useState("");
        const [twoFASecret, setTwoFASecret] = useState("");
        const [twoFAOtpAuthUrl, setTwoFAOtpAuthUrl] = useState("");
        const [darkMode, setDarkMode] = useState(false);
        const [themeMode, setThemeMode] = useState(() => {
                try {
                        return localStorage.getItem("themeMode") || Method.getCookie("themeMode") || "dark";
                } catch (e) {
                        return "dark";
                }
        });
        const [themeColor, setThemeColor] = useState(() => Method.getThemeColor());
        const [themeUpdating, setThemeUpdating] = useState(false);

        const [popup, setPopup] = useState({ message: "", type: "", visible: false });
        const [formData, setFormData] = useState({
                fname: "",
                lname: "",
                email: "",
                number: ""
        });

        const popupTimer = useRef(null);

        const showPopup = (message, type = "error") =>
                Method.showPopup(setPopup, popupTimer, message, type);

        const copyToClipboard = (text, label) => {
                if (!text) return;
                if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(text)
                                .then(() => showPopup(`${label} copied to clipboard!`, "success"))
                                .catch(() => showPopup("Failed to copy", "error"));
                } else {
                        showPopup(`${label}: ${text}`, "info");
                }
        };

        /* =========================
           FETCH LOGGED-IN USER
        ========================== */
        const fetchProfile = async () => {
                if (loading) return;

                try {
                        setLoading(true);

                        const filter = { _id: logindata?.data?._id };
                        const response = await API.fetchEmployees(1, 1, {}, filter, {}, "");

                        if (response.status === 200) {
                                const data = response.data?.data || response.data || [];
                                const emp = data[0] || null;
                                setUser(emp);
                                if (emp) {
                                        setDarkMode(emp.darkmodeaccess || 0);
                                        Method.setCookie("theme", emp.darkmodeaccess ? "dark" : "light");

                                        const empMode = (emp.thememode || Method.getThemeMode() || "dark").toLowerCase();
                                        const normalizedMode = empMode === "light" ? "white" : empMode;
                                        setThemeMode(normalizedMode);
                                        Method.applyThemeMode(normalizedMode);
                                        Method.setCookie("themeMode", normalizedMode);
                                        localStorage.setItem("themeMode", normalizedMode);

                                        if (emp.themecolor) {
                                                setThemeColor(emp.themecolor);
                                                Method.applyThemeColor(emp.themecolor);
                                                Method.setCookie("themecolor", emp.themecolor);
                                                localStorage.setItem("themecolor", emp.themecolor);
                                        }
                                }
                                window.dispatchEvent(new Event("themeChanged"));
                        } else {
                                showPopup(response.message || "Failed to load profile");
                        }
                } catch (err) {
                        console.error("Profile fetch error:", err);
                        showPopup("Server error while loading profile");
                } finally {
                        setLoading(false);
                }
        };

        const toggleBackdrop = async () => {
                if (!user?._id) return;
                const current = Number(darkMode);
                const next = current === 0 ? 1 : 0;

                try {
                        const res = await API.ChangeTheme(user._id, next);

                        if (res?.status === 200) {
                                setDarkMode(next);
                                setUser(prev => prev ? ({ ...prev, darkmodeaccess: next }) : prev);

                                const currentAdmin = Method.checkLoginStatus()?.data || {};
                                const updated = { ...currentAdmin, darkmodeaccess: next };
                                Method.setCookie("admindata", updated);
                                Method.setCookie("theme", next ? "dark" : "light");

                                window.dispatchEvent(new CustomEvent("themeChanged", { detail: { darkMode: next, darkmodeaccess: next } }));
                                window.dispatchEvent(new CustomEvent("adminDataUpdated", { detail: updated }));

                                showPopup(`Backdrop style set to ${next === 1 ? "Solid Matte (Hard)" : "Translucent Glass (Transparent)"}`, "success");
                        } else {
                                showPopup(res?.message || "Failed to update backdrop style", "error");
                        }
                } catch (err) {
                        console.error("Backdrop toggle error:", err);
                        showPopup("Server error while updating backdrop style", "error");
                }
        };

        const toggleDark = toggleBackdrop;

        const toggleThemeMode = async () => {
                if (!user?._id) return;
                const currentMode = (themeMode || "dark").toLowerCase();
                const nextMode = currentMode === "white" ? "dark" : "white";

                try {
                        const res = await API.ChangeThemeMode(user._id, nextMode);

                        if (res?.status === 200) {
                                setThemeMode(nextMode);
                                setUser(prev => prev ? ({ ...prev, thememode: nextMode }) : prev);

                                const currentAdmin = Method.checkLoginStatus()?.data || {};
                                const updated = { ...currentAdmin, thememode: nextMode };
                                Method.setCookie("admindata", updated);
                                Method.setCookie("themeMode", nextMode);
                                try {
                                        localStorage.setItem("themeMode", nextMode);
                                        localStorage.setItem("admindata", JSON.stringify(updated));
                                } catch (e) {}

                                Method.applyThemeMode(nextMode);

                                window.dispatchEvent(new CustomEvent("themeModeChanged", { detail: { themeMode: nextMode } }));
                                window.dispatchEvent(new CustomEvent("adminDataUpdated", { detail: updated }));

                                showPopup(`Theme switched to ${nextMode === "white" ? "White Theme" : "Dark Theme"}`, "success");
                        } else {
                                showPopup(res?.message || "Failed to update theme mode", "error");
                        }
                } catch (err) {
                        console.error("Theme mode toggle error:", err);
                        showPopup("Server error while updating theme mode", "error");
                }
        };

        const handleThemeModeSelect = async (mode) => {
                const currentMode = (themeMode || "dark").toLowerCase();
                const targetMode = mode.toLowerCase();
                if ((targetMode === "white" && currentMode === "white") || (targetMode !== "white" && currentMode !== "white")) return;
                await toggleThemeMode();
        };

        const handleBackdropSelect = async (val) => {
                if (Number(darkMode) === Number(val)) return;
                await toggleBackdrop();
        };

        const handleThemeColorChange = async (newColor) => {
                if (!newColor || newColor.toLowerCase() === (themeColor || "").toLowerCase()) return;
                if (!user?._id) return;
                if (themeUpdating) return;

                const prevColor = themeColor;
                setThemeUpdating(true);
                setThemeColor(newColor);
                Method.applyThemeColor(newColor);

                try {
                        const payload = {
                                _id: user._id,
                                themecolor: newColor
                        };

                        const response = await API.UpdateEmployeeThemeColor(payload);

                        if (response.status === 200) {
                                setUser(prev => prev ? ({ ...prev, themecolor: newColor }) : prev);

                                const currentAdmin = Method.checkLoginStatus()?.data || {};
                                const updatedAdmin = { ...currentAdmin, themecolor: newColor };

                                Method.setCookie("admindata", updatedAdmin);
                                Method.setCookie("userdata", updatedAdmin);
                                Method.setCookie("themecolor", newColor);

                                try {
                                        localStorage.setItem("admindata", JSON.stringify(updatedAdmin));
                                        localStorage.setItem("userdata", JSON.stringify(updatedAdmin));
                                        localStorage.setItem("themecolor", newColor);
                                        sessionStorage.setItem("admindata", JSON.stringify(updatedAdmin));
                                        sessionStorage.setItem("userdata", JSON.stringify(updatedAdmin));
                                        sessionStorage.setItem("themecolor", newColor);
                                } catch (e) { }

                                window.dispatchEvent(new CustomEvent("themeColorChanged", { detail: { themecolor: newColor } }));
                                window.dispatchEvent(new CustomEvent("adminDataUpdated", { detail: updatedAdmin }));

                                showPopup("Theme color updated successfully!", "success");
                        } else {
                                setThemeColor(prevColor);
                                Method.applyThemeColor(prevColor);
                                showPopup(response.message || "Failed to update theme color", "error");
                        }
                } catch (err) {
                        console.error("Theme color update error:", err);
                        setThemeColor(prevColor);
                        Method.applyThemeColor(prevColor);
                        showPopup("Server error while updating theme color", "error");
                } finally {
                        setThemeUpdating(false);
                }
        };

        useEffect(() => {
                const handleThemeUpdate = (e) => {
                        let nextVal = undefined;
                        if (e?.detail !== undefined) {
                                if (typeof e.detail === "object" && e.detail !== null) {
                                        nextVal = e.detail.darkMode !== undefined ? e.detail.darkMode : e.detail.darkmodeaccess;
                                } else {
                                        nextVal = e.detail;
                                }
                        }
                        if (nextVal === undefined) {
                                const status = Method.checkLoginStatus()?.data;
                                nextVal = status?.darkmodeaccess;
                        }
                        if (nextVal !== undefined) {
                                const val = Number(nextVal);
                                setDarkMode(val);
                                setUser(prev => prev ? ({ ...prev, darkmodeaccess: val }) : prev);
                        }
                };

                window.addEventListener("themeChanged", handleThemeUpdate);
                window.addEventListener("adminDataUpdated", handleThemeUpdate);
                return () => {
                        window.removeEventListener("themeChanged", handleThemeUpdate);
                        window.removeEventListener("adminDataUpdated", handleThemeUpdate);
                };
        }, []);

        useEffect(() => {
                const handleThemeColorUpdate = (e) => {
                        const col = e?.detail?.themecolor || Method.getThemeColor();
                        if (col) {
                                setThemeColor(col);
                        }
                };

                window.addEventListener("themeColorChanged", handleThemeColorUpdate);
                return () => {
                        window.removeEventListener("themeColorChanged", handleThemeColorUpdate);
                };
        }, []);

        useEffect(() => {
                const initialMode = localStorage.getItem("themeMode") || Method.getCookie("themeMode") || "dark";
                setThemeMode(initialMode);
                document.documentElement.setAttribute("data-theme", initialMode);
                if (initialMode === "light") {
                        document.body.classList.add("light-theme");
                } else {
                        document.body.classList.remove("light-theme");
                }

                const handleThemeModeUpdate = (e) => {
                        if (e?.detail?.themeMode) {
                                setThemeMode(e.detail.themeMode);
                        }
                };

                window.addEventListener("themeModeChanged", handleThemeModeUpdate);
                return () => {
                        window.removeEventListener("themeModeChanged", handleThemeModeUpdate);
                };
        }, []);

        useEffect(() => {
                fetchProfile();
        }, []);

        // OTP Countdown timer for Step 2
        useEffect(() => {
                if (pwdModalStep !== 2 || pwdResendTimer <= 0) return;
                const interval = setInterval(() => {
                        setPwdResendTimer(prev => prev - 1);
                }, 1000);
                return () => clearInterval(interval);
        }, [pwdModalStep, pwdResendTimer]);

        if (!user) {
                return (
                        <div className="profile-page">
                                <Navbar />
                                {Method.showLoader()}
                        </div>
                );
        }

        const handleChange = (e) => {
                const { name, value } = e.target;
                setFormData(prev => ({ ...prev, [name]: value }));
        };

        const openEditModal = () => {
                setFormData({
                        fname: user.fname || "",
                        lname: user.lname || "",
                        email: user.email || "",
                        number: user.number || ""
                });
                setModalVisible(true);
        };

        const handleUpdateProfile = async () => {
                try {
                        const payload = {
                                _id: user._id,
                                fname: formData.fname,
                                lname: formData.lname
                        };

                        const response = await API.UpdateProfile(payload);

                        if (response.status === 200) {
                                showPopup("Profile updated successfully", "success");

                                // Update local state
                                setUser(prev => ({
                                        ...prev,
                                        fname: formData.fname,
                                        lname: formData.lname,
                                        name: `${formData.fname} ${formData.lname}`
                                }));

                                // ✅ Update cookie correctly
                                const admin = Method.getCookie("admindata");
                                if (admin) {
                                        const parsedAdmin = JSON.parse(admin);

                                        const updatedAdmin = {
                                                ...parsedAdmin,
                                                name: `${formData.fname} ${formData.lname}`
                                        };

                                        Method.setCookie("admindata", updatedAdmin);
                                }

                                closeAlertModal();
                        } else {
                                showPopup(response.message || "Update failed");
                        }
                } catch (err) {
                        console.error(err);
                        showPopup("Server error while updating profile");
                }
        };

        const closeAlertModal = () => {
                setIsAnimatingAlertOut(true);
                setTimeout(() => {
                        setModalVisible(false);
                        setIsAnimatingAlertOut(false);
                }, 300);
        };

        const openResetPasswordModal = () => {
                setPwdModalStep(1);
                setIsAnimatingResetAlertOut(false);
        };

        const closeResetPasswordModal = () => {
                if (resetPasswordLoading || pwdVerifyLoading || pwdResetLoading) return;
                setIsAnimatingResetAlertOut(true);
                setTimeout(() => {
                        setPwdModalStep(0);
                        setIsAnimatingResetAlertOut(false);
                        setPwdOtp(["", "", "", "", "", ""]);
                        setNewPassword("");
                        setConfirmPassword("");
                        setResetPasswordToken("");
                        setShowNewPassword(false);
                        setShowConfirmPassword(false);
                        setPwdResendTimer(30);
                }, 250);
        };

        // Step 1: Send OTP to registered email
        const handleSendResetOtp = async () => {
                if (!user?.email) {
                        showPopup("Email not found for this account");
                        return;
                }

                try {
                        setResetPasswordLoading(true);
                        const response = await API.SendOTP(user.email);

                        if (response.status === 200) {
                                showPopup("OTP sent successfully to your email!", "success");
                                setIsAnimatingResetAlertOut(true);
                                setTimeout(() => {
                                        setPwdModalStep(2);
                                        setIsAnimatingResetAlertOut(false);
                                        setPwdOtp(["", "", "", "", "", ""]);
                                        setPwdResendTimer(30);
                                        setTimeout(() => pwdOtpInputRefs.current[0]?.focus(), 100);
                                }, 250);
                        } else {
                                showPopup(response.message || "Failed to send OTP");
                        }
                } catch (err) {
                        console.error("Reset password OTP error:", err);
                        showPopup("Server error while sending OTP");
                } finally {
                        setResetPasswordLoading(false);
                }
        };

        // Step 2: Resend OTP
        const handleResendOtp = async () => {
                if (pwdResendTimer > 0 || pwdResendLoading) return;

                try {
                        setPwdResendLoading(true);
                        const response = await API.SendOTP(user.email);

                        if (response.status === 200) {
                                setPwdOtp(["", "", "", "", "", ""]);
                                setPwdResendTimer(30);
                                showPopup("OTP resent successfully!", "success");
                                setTimeout(() => pwdOtpInputRefs.current[0]?.focus(), 100);
                        } else {
                                showPopup(response.message || "Failed to resend OTP");
                        }
                } catch (err) {
                        console.error("Resend OTP error:", err);
                        showPopup("Server error while resending OTP");
                } finally {
                        setPwdResendLoading(false);
                }
        };

        // Step 2: Handle OTP input typing, navigation, and auto-focus
        const handlePwdOtpChange = (value, index) => {
                const char = value.slice(-1);
                if (char && !/^\d$/.test(char)) return;

                const newOtp = [...pwdOtp];
                newOtp[index] = char;
                setPwdOtp(newOtp);

                if (char && index < 5) {
                        pwdOtpInputRefs.current[index + 1]?.focus();
                }

                if (newOtp.every(d => d !== "")) {
                        handleVerifyOtp(newOtp.join(""));
                }
        };

        const handlePwdOtpKeyDown = (e, index) => {
                if (e.key === "Backspace") {
                        if (pwdOtp[index] === "" && index > 0) {
                                pwdOtpInputRefs.current[index - 1]?.focus();
                        } else {
                                const newOtp = [...pwdOtp];
                                newOtp[index] = "";
                                setPwdOtp(newOtp);
                        }
                } else if (e.key === "ArrowLeft" && index > 0) {
                        pwdOtpInputRefs.current[index - 1]?.focus();
                } else if (e.key === "ArrowRight" && index < 5) {
                        pwdOtpInputRefs.current[index + 1]?.focus();
                }
        };

        const handlePwdOtpPaste = (e) => {
                e.preventDefault();
                const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
                if (!pasted) return;

                const digits = pasted.split("");
                const newOtp = [...pwdOtp];
                digits.forEach((d, i) => {
                        if (i < 6) {
                                newOtp[i] = d;
                        }
                });
                setPwdOtp(newOtp);

                const nextFocus = Math.min(digits.length, 5);
                pwdOtpInputRefs.current[nextFocus]?.focus();

                if (digits.length === 6) {
                        handleVerifyOtp(newOtp.join(""));
                }
        };

        // Step 2: Verify 6-digit OTP
        const handleVerifyOtp = async (otpCode) => {
                const finalOtp = typeof otpCode === "string" ? otpCode : pwdOtp.join("");
                if (finalOtp.length !== 6) {
                        showPopup("Please enter the complete 6-digit OTP");
                        return;
                }

                try {
                        setPwdVerifyLoading(true);
                        const response = await API.VerifyOTP(user.email, finalOtp);

                        if (response.status === 200 && response.token) {
                                try {
                                        await API.VerifyResetToken(response.token, user.email);
                                } catch (tokenErr) {
                                        console.error("Verify reset token warning:", tokenErr);
                                }

                                setResetPasswordToken(response.token);
                                showPopup("OTP verified successfully!", "success");
                                setIsAnimatingResetAlertOut(true);
                                setTimeout(() => {
                                        setPwdModalStep(3);
                                        setIsAnimatingResetAlertOut(false);
                                        setNewPassword("");
                                        setConfirmPassword("");
                                        setShowNewPassword(false);
                                        setShowConfirmPassword(false);
                                }, 250);
                        } else {
                                showPopup(response.message || "Invalid OTP code. Please try again.");
                        }
                } catch (err) {
                        console.error("Verify OTP error:", err);
                        showPopup("Server error while verifying OTP");
                } finally {
                        setPwdVerifyLoading(false);
                }
        };

        // Step 3: Update Password with New Password & Confirm Password
        const handleUpdatePassword = async () => {
                if (!newPassword || !confirmPassword) {
                        showPopup("Please enter both password fields");
                        return;
                }

                if (newPassword.length < 6) {
                        showPopup("Password must be at least 6 characters");
                        return;
                }

                if (!/(?=.*\d)(?=.*[a-zA-Z]).{6,}/.test(newPassword)) {
                        showPopup("Password must contain letters and numbers");
                        return;
                }

                if (newPassword !== confirmPassword) {
                        showPopup("Passwords do not match");
                        return;
                }

                try {
                        setPwdResetLoading(true);
                        const response = await API.ChangeForgotPassword(
                                user.email,
                                newPassword,
                                confirmPassword,
                                resetPasswordToken
                        );

                        if (response.status === 200) {
                                showPopup(response.message || "Password updated successfully!", "success");
                                setIsAnimatingResetAlertOut(true);
                                setTimeout(() => {
                                        setPwdModalStep(0);
                                        setIsAnimatingResetAlertOut(false);
                                        setNewPassword("");
                                        setConfirmPassword("");
                                        setResetPasswordToken("");
                                        setPwdOtp(["", "", "", "", "", ""]);
                                }, 250);
                        } else {
                                showPopup(response.message || "Failed to update password");
                        }
                } catch (err) {
                        console.error("Reset password error:", err);
                        showPopup("Server error while updating password");
                } finally {
                        setPwdResetLoading(false);
                }
        };

        const openTwoFAModal = async () => {
                setTwoFAModalVisible(true);
                setTwoFACode("");

                if (user?.twoFactorEnabled === 1) return;

                try {
                        setTwoFALoading(true);
                        const response = await API.Setup2FA();
                        if (response.status === 200) {
                                setTwoFASecret(response?.data?.secret || "");
                                setTwoFAOtpAuthUrl(response?.data?.otpauthUrl || "");
                        } else {
                                showPopup(response.message || "Failed to initialize 2FA");
                        }
                } catch (err) {
                        console.error("2FA setup error:", err);
                        showPopup("Server error while setting up 2FA");
                } finally {
                        setTwoFALoading(false);
                }
        };

        const closeTwoFAModal = () => {
                setIsAnimatingTwoFAAlertOut(true);
                setTimeout(() => {
                        setTwoFAModalVisible(false);
                        setIsAnimatingTwoFAAlertOut(false);
                }, 300);
        };

        const handleEnable2FA = async () => {
                if (!/^\d{6}$/.test(twoFACode)) {
                        showPopup("Enter a valid 6-digit code");
                        return;
                }
                try {
                        setTwoFALoading(true);
                        const response = await API.Enable2FA(twoFACode);
                        if (response.status === 200) {
                                showPopup("2FA enabled successfully", "success");
                                setUser(prev => ({ ...prev, twoFactorEnabled: 1 }));
                                const admin = Method.getCookie("admindata");
                                if (admin) {
                                        const parsed = JSON.parse(admin);
                                        Method.setCookie("admindata", { ...parsed, twoFactorEnabled: 1 });
                                }
                                closeTwoFAModal();
                        } else {
                                showPopup(response.message || "Failed to enable 2FA");
                        }
                } catch (err) {
                        console.error("Enable 2FA error:", err);
                        showPopup("Server error while enabling 2FA");
                } finally {
                        setTwoFALoading(false);
                }
        };

        const handleDisable2FA = async () => {
                if (!/^\d{6}$/.test(twoFACode)) {
                        showPopup("Enter a valid 6-digit code");
                        return;
                }
                try {
                        setTwoFALoading(true);
                        const response = await API.Disable2FA(twoFACode);
                        if (response.status === 200) {
                                showPopup("2FA disabled successfully", "success");
                                setUser(prev => ({ ...prev, twoFactorEnabled: 0 }));
                                const admin = Method.getCookie("admindata");
                                if (admin) {
                                        const parsed = JSON.parse(admin);
                                        Method.setCookie("admindata", { ...parsed, twoFactorEnabled: 0 });
                                }
                                closeTwoFAModal();
                        } else {
                                showPopup(response.message || "Failed to disable 2FA");
                        }
                } catch (err) {
                        console.error("Disable 2FA error:", err);
                        showPopup("Server error while disabling 2FA");
                } finally {
                        setTwoFALoading(false);
                }
        };

        return (
                <>
                        <div className="profile-page user-not-select">
                                <Navbar />

                                <main className="profile-main">
                                        {/* ================= HERO PROFILE BANNER ================= */}
                                        <section className="profile-hero-card">
                                                <div className="profile-hero-left">
                                                        <div className="profile-avatar-wrap">
                                                                <div className="profile-avatar">
                                                                        {Method.getInitials(user.name)}
                                                                </div>
                                                        </div>

                                                        <div className="profile-hero-info">
                                                                <div className="profile-hero-title-row">
                                                                        <h1 className="profile-hero-name">{user.name || "Administrator"}</h1>
                                                                        <span className="profile-role-badge">
                                                                                <span className="role-pulse-dot"></span>
                                                                                {user.role || "Admin"}
                                                                        </span>
                                                                </div>

                                                                <div className="profile-hero-chips">
                                                                        <span className="profile-meta-chip">
                                                                                #{user.employeeid || "N/A"}
                                                                        </span>
                                                                        <span className="profile-meta-chip">
                                                                                Joined {Method.formatDate(user.createdAt)}
                                                                        </span>
                                                                        {user?.twoFactorEnabled === 1 ? (
                                                                                <span className="profile-meta-chip verified">
                                                                                        <span className="material-symbols-outlined">verified_user</span>
                                                                                        2FA Shield Active
                                                                                </span>
                                                                        ) : (
                                                                                <span className="profile-meta-chip warning">
                                                                                        <span className="material-symbols-outlined">gpp_maybe</span>
                                                                                        2FA Recommended
                                                                                </span>
                                                                        )}
                                                                </div>
                                                        </div>
                                                </div>

                                                <div className="profile-hero-actions">
                                                        <button className="main-btn" onClick={openEditModal}>
                                                                <span className="material-symbols-outlined mr-5">edit</span>
                                                                Edit Profile
                                                        </button>
                                                </div>
                                        </section>

                                        {/* ================= 2-COLUMN DASHBOARD GRID ================= */}
                                        <div className="profile-content-grid">
                                                {/* LEFT: PERSONAL INFORMATION */}
                                                <section className="profile-card">
                                                        <div className="profile-card-header">
                                                                <div className="card-title-group">
                                                                        <div className="card-icon-badge">
                                                                                <span className="material-symbols-outlined">person_pin</span>
                                                                        </div>
                                                                        <div>
                                                                                <h2>Personal Details</h2>
                                                                                <p>Your official credentials and account contact information</p>
                                                                        </div>
                                                                </div>
                                                        </div>

                                                        <div className="detail-tiles-grid">
                                                                <div className="detail-tile">
                                                                        <div className="tile-icon-box">
                                                                                <span className="material-symbols-outlined">person</span>
                                                                        </div>
                                                                        <div className="tile-content">
                                                                                <span className="tile-label">Full Name</span>
                                                                                <span className="tile-value">{user.name || "-"}</span>
                                                                        </div>
                                                                        {user.name && (
                                                                                <button
                                                                                        className="tile-copy-btn"
                                                                                        onClick={() => copyToClipboard(user.name, "Full Name")}
                                                                                        title="Copy Full Name"
                                                                                >
                                                                                        <span className="material-symbols-outlined">content_copy</span>
                                                                                </button>
                                                                        )}
                                                                </div>

                                                                <div className="detail-tile">
                                                                        <div className="tile-icon-box">
                                                                                <span className="material-symbols-outlined">alternate_email</span>
                                                                        </div>
                                                                        <div className="tile-content">
                                                                                <span className="tile-label">Email</span>
                                                                                <span className="tile-value">{user.email || "-"}</span>
                                                                        </div>
                                                                        {user.email && (
                                                                                <button
                                                                                        className="tile-copy-btn"
                                                                                        onClick={() => copyToClipboard(user.email, "Email")}
                                                                                        title="Copy Email"
                                                                                >
                                                                                        <span className="material-symbols-outlined">content_copy</span>
                                                                                </button>
                                                                        )}
                                                                </div>

                                                                <div className="detail-tile">
                                                                        <div className="tile-icon-box">
                                                                                <span className="material-symbols-outlined">call</span>
                                                                        </div>
                                                                        <div className="tile-content">
                                                                                <span className="tile-label">Phone Number</span>
                                                                                <span className="tile-value">{user.number || "-"}</span>
                                                                        </div>
                                                                        {user.number && (
                                                                                <button
                                                                                        className="tile-copy-btn"
                                                                                        onClick={() => copyToClipboard(user.number, "Phone Number")}
                                                                                        title="Copy Phone Number"
                                                                                >
                                                                                        <span className="material-symbols-outlined">content_copy</span>
                                                                                </button>
                                                                        )}
                                                                </div>

                                                                <div className="detail-tile">
                                                                        <div className="tile-icon-box">
                                                                                <span className="material-symbols-outlined">shield_person</span>
                                                                        </div>
                                                                        <div className="tile-content">
                                                                                <span className="tile-label">System Role</span>
                                                                                <span className="tile-value">{user.role || "-"}</span>
                                                                        </div>
                                                                </div>

                                                                <div className="detail-tile">
                                                                        <div className="tile-icon-box">
                                                                                <span className="material-symbols-outlined">id_card</span>
                                                                        </div>
                                                                        <div className="tile-content">
                                                                                <span className="tile-label">Employee ID</span>
                                                                                <span className="tile-value">#{user.employeeid || "-"}</span>
                                                                        </div>
                                                                        {user.employeeid && (
                                                                                <button
                                                                                        className="tile-copy-btn"
                                                                                        onClick={() => copyToClipboard(user.employeeid, "Employee ID")}
                                                                                        title="Copy Employee ID"
                                                                                >
                                                                                        <span className="material-symbols-outlined">content_copy</span>
                                                                                </button>
                                                                        )}
                                                                </div>

                                                                <div className="detail-tile">
                                                                        <div className="tile-icon-box">
                                                                                <span className="material-symbols-outlined">event</span>
                                                                        </div>
                                                                        <div className="tile-content">
                                                                                <span className="tile-label">Account Created</span>
                                                                                <span className="tile-value">{Method.formatDate(user.createdAt)}</span>
                                                                        </div>
                                                                </div>
                                                        </div>

                                                </section>

										{/* RIGHT: SECURITY & ACCESS */}
										<section className="profile-card">
											<div className="profile-card-header">
												<div className="card-title-group">
													<div className="card-icon-badge">
														<span className="material-symbols-outlined">lock_reset</span>
													</div>
													<div>
														<h2>Security & Access</h2>
														<p>Authentication controls and account security credentials</p>
													</div>
												</div>
											</div>

											<div className="security-tiles-stack">
												{/* CHANGE PASSWORD */}
												<div
													className="security-card-item interactive"
													onClick={openResetPasswordModal}
												>
													<div className="sec-icon-wrap">
														<span className="material-symbols-outlined">password</span>
													</div>
													<div className="sec-text-wrap">
														<div className="sec-title-row">
															<h3 className="sec-title">Change Password</h3>
														</div>
														<p className="sec-desc">Update your credentials securely via email OTP</p>
													</div>
													<div className="sec-action-wrap">
														<button type="button" className="main-btn" onClick={(e) => { e.stopPropagation(); openResetPasswordModal(); }}>
															Update
														</button>
													</div>
												</div>

												{/* 2FA AUTHENTICATION */}
												<div
													className="security-card-item interactive"
													onClick={openTwoFAModal}
												>
													<div className="sec-icon-wrap">
														<span className="material-symbols-outlined">fingerprint</span>
													</div>
													<div className="sec-text-wrap">
														<div className="sec-title-row">
															<h3 className="sec-title">Two-Factor Auth</h3>
															{user?.twoFactorEnabled === 1 ? (
																<span className="sec-status-pill active">Active</span>
															) : (
																<span className="sec-status-pill inactive">Disabled</span>
															)}
														</div>
														<p className="sec-desc">
															{user?.twoFactorEnabled === 1
																? "Account protected with TOTP Authenticator"
																: "Add an extra layer of protection to your account"}
														</p>
													</div>
													<div className="sec-action-wrap">
														<button type="button" className="main-btn" onClick={(e) => { e.stopPropagation(); openTwoFAModal(); }}>
															{user?.twoFactorEnabled === 1 ? "Manage" : "Setup"}
														</button>
													</div>
												</div>
											</div>
										</section>
									</div>

									{/* ================= THEME & APPEARANCE (EXACT COPY OF IMAGE 2) ================= */}
									<section className="profile-card profile-theme-card">
										<div className="profile-card-header">
											<div className="card-title-group">
												<div className="theme-card-icon-badge">
													<span className="material-symbols-outlined">palette</span>
												</div>
												<div>
													<h2 className="theme-main-title">Theme & Appearance</h2>
													<p className="theme-main-desc">Personalize your workspace backdrop, interface theme, and accent color</p>
												</div>
											</div>
										</div>

										<div className="theme-settings-stack">
											{/* ROW 1: THEME SETTING & BACKGROUND THEME (SIDE-BY-SIDE IN SINGLE ROW) */}
											<div className="theme-row-dual">
												{/* PART 1: THEME SETTING (DARK OR WHITE) */}
												<div className="theme-setting-card">
													<div className="theme-setting-left">
														<div className="theme-setting-icon-badge">
															<span className="material-symbols-outlined">
																{(themeMode || "dark").toLowerCase() === "white" ? "light_mode" : "dark_mode"}
															</span>
														</div>
														<div className="theme-setting-text">
															<div className="theme-setting-title-row">
																<h3 className="theme-setting-title">Theme Setting</h3>
																<span className="theme-setting-status-badge">
																	{(themeMode || "dark").toLowerCase() === "white" ? "WHITE THEME" : "DARK THEME"}
																</span>
															</div>
															<p className="theme-setting-desc">Switch between dark and light themes</p>
														</div>
													</div>
													<div
														className={`theme-toggle-switch ${(themeMode || "dark").toLowerCase() !== "white" ? "on" : ""}`}
														onClick={toggleThemeMode}
														role="button"
														tabIndex={0}
														title={`Switch to ${(themeMode || "dark").toLowerCase() === "white" ? "Dark Theme" : "White Theme"}`}
													>
														<span className="theme-toggle-thumb"></span>
													</div>
												</div>

												{/* PART 2: BACKGROUND THEME (SOLID OR TRANSPARENT GLASS) */}
												<div className="theme-setting-card">
													<div className="theme-setting-left">
														<div className="theme-setting-icon-badge">
															<span className="material-symbols-outlined">
																{Number(darkMode) === 0 ? "blur_on" : "contrast"}
															</span>
														</div>
														<div className="theme-setting-text">
															<div className="theme-setting-title-row">
																<h3 className="theme-setting-title">Background Theme</h3>
																<span className="theme-setting-status-badge">
																	{Number(darkMode) === 0 ? "TRANSPARENT GLASS" : "SOLID MATTE"}
																</span>
															</div>
															<p className="theme-setting-desc">Solid backdrop or translucent glass effect</p>
														</div>
													</div>
													<div
														className={`theme-toggle-switch ${Number(darkMode) === 0 ? "on" : ""}`}
														onClick={toggleBackdrop}
														role="button"
														tabIndex={0}
														title={`Switch to ${Number(darkMode) === 0 ? "Solid Matte" : "Translucent Glass"}`}
													>
														<span className="theme-toggle-thumb"></span>
													</div>
												</div>
											</div>

											{/* ROW 2: ACCENT PALETTE STUDIO */}
											<div className="theme-setting-card palette-card">
												<div className="theme-studio-topbar">
													<div className="theme-setting-left">
														<div className="theme-setting-icon-badge">
															<span className="material-symbols-outlined">palette</span>
														</div>
														<div className="theme-setting-text">
															<h3 className="theme-setting-title">Accent Palette Studio</h3>
															<p className="theme-setting-desc">Select your signature brand accent from the multicolor palette</p>
														</div>
													</div>
													<div className="theme-active-capsule">
														<span className="theme-active-orb" style={{ backgroundColor: themeColor }} />
														<span className="theme-active-name">
															{(() => {
																const matched = (Config?.baseThemeColors || []).find(c => (typeof c === 'object' ? c.code : c)?.toLowerCase() === (themeColor || '').toLowerCase());
																return matched?.name || "Active";
															})()}
														</span>
														<span className="theme-hex-chip">{themeColor}</span>
													</div>
												</div>

												<div className="theme-palette-row">
													{(Config?.baseThemeColors || []).map((item) => {
														const colorCode = typeof item === "string" ? item : item.code;
														const colorName = typeof item === "object" ? item.name : colorCode;
														const isSelected = (themeColor || "").toLowerCase() === (colorCode || "").toLowerCase();
														return (
															<button
																key={colorCode}
																type="button"
																className={`theme-dot-swatch ${isSelected ? "active" : ""}`}
																style={{
																	backgroundColor: colorCode,
																	"--dot-color": colorCode
																}}
																onClick={(e) => {
																	e.stopPropagation();
																	handleThemeColorChange(colorCode);
																}}
																title={`${colorName} (${colorCode})`}
																aria-label={`Change theme to ${colorName}`}
																disabled={themeUpdating}
															>
																{isSelected && (
																	<span className="material-symbols-outlined dot-check-icon">
																		check
																	</span>
																)}
															</button>
														);
													})}
												</div>
											</div>
										</div>
									</section>
								</main>
							</div>

                        {/* ================= MODAL 1: EDIT PROFILE ================= */}
                        {modalVisible && (
                                <div className="modal-overlay user-not-select" onClick={(e) => { if (e.target === e.currentTarget) closeAlertModal(); }}>
                                        <div className={`modal-content-select alert-modal profile-modal ${isAnimatingAlertOut ? "fade-out" : ""}`}>
                                                <button className="sidebar-close-btn user-not-select" onClick={closeAlertModal} aria-label="Close">
                                                        <span className="material-symbols-outlined fs-20">close</span>
                                                </button>

                                                <div className="modal-header-band">
                                                        <div className="modal-header-icon">
                                                                <span className="material-symbols-outlined">badge</span>
                                                        </div>
                                                        <h3 className="modal-title">Edit Profile</h3>
                                                        <p className="profile-modal-desc">Update your personal details below.</p>
                                                </div>

                                                <div className="form-group">
                                                        <label className="form-group-label">
                                                                First Name <span className="required">*</span>
                                                        </label>
                                                        <input
                                                                type="text"
                                                                name="fname"
                                                                className="common-input-text"
                                                                value={formData.fname}
                                                                onChange={handleChange}
                                                                placeholder="Enter first name"
                                                                required
                                                        />
                                                </div>

                                                <div className="form-group">
                                                        <label className="form-group-label">
                                                                Last Name <span className="required">*</span>
                                                        </label>
                                                        <input
                                                                type="text"
                                                                name="lname"
                                                                className="common-input-text"
                                                                value={formData.lname}
                                                                onChange={handleChange}
                                                                placeholder="Enter last name"
                                                                required
                                                        />
                                                </div>

                                                <div className="form-group">
                                                        <label className="form-group-label">
                                                                Email
                                                        </label>
                                                        <input
                                                                type="text"
                                                                name="email"
                                                                className="common-input-text"
                                                                value={formData.email}
                                                                disabled
                                                        />
                                                </div>

                                                <div className="form-group">
                                                        <label className="form-group-label">
                                                                Phone Number
                                                        </label>
                                                        <input
                                                                type="text"
                                                                name="number"
                                                                className="common-input-text"
                                                                value={formData.number}
                                                                disabled
                                                        />
                                                </div>

                                                <div className="profile-modal-actions">
                                                        <button className="main-cancle-btn" onClick={closeAlertModal}>
                                                                Cancel
                                                        </button>
                                                        <button className="main-btn" onClick={handleUpdateProfile}>
                                                                Save
                                                        </button>
                                                </div>
                                        </div>
                                </div>
                        )}

                        {/* ================= MODAL 2: CHANGE PASSWORD (3-STEP POPUP) ================= */}
                        {pwdModalStep > 0 && (
                                <div className="modal-overlay user-not-select" onClick={(e) => { if (e.target === e.currentTarget) closeResetPasswordModal(); }}>
                                        <div className={`modal-content-select alert-modal profile-modal ${isAnimatingResetAlertOut ? "fade-out" : ""}`}>
                                                <button
                                                        className="sidebar-close-btn user-not-select"
                                                        onClick={closeResetPasswordModal}
                                                        disabled={resetPasswordLoading || pwdVerifyLoading || pwdResetLoading}
                                                        aria-label="Close"
                                                >
                                                        <span className="material-symbols-outlined fs-20">close</span>
                                                </button>

                                                {/* STEP 1: SEND OTP POPUP */}
                                                {pwdModalStep === 1 && (
                                                        <>
                                                                <div className="modal-header-band">
                                                                        <div className="modal-header-icon">
                                                                                <span className="material-symbols-outlined">lock_reset</span>
                                                                        </div>
                                                                        <h3 className="modal-title">Change Password</h3>
                                                                        <p className="profile-modal-desc">
                                                                                A secure one-time verification OTP will be sent to your email.
                                                                        </p>
                                                                </div>

                                                                <div className="form-group">
                                                                        <label className="form-group-label">
                                                                                Registered Email
                                                                        </label>
                                                                        <input
                                                                                type="text"
                                                                                name="email"
                                                                                className="common-input-text"
                                                                                value={user?.email || ""}
                                                                                disabled
                                                                        />
                                                                </div>

                                                                <div className="profile-modal-actions">
                                                                        <button className="main-cancle-btn" onClick={closeResetPasswordModal} disabled={resetPasswordLoading}>
                                                                                Cancel
                                                                        </button>
                                                                        <button className="main-btn" onClick={handleSendResetOtp} disabled={resetPasswordLoading}>
                                                                                {resetPasswordLoading ? "Sending OTP..." : "Send OTP"}
                                                                        </button>
                                                                </div>
                                                        </>
                                                )}

                                                {/* STEP 2: ENTER OTP POPUP */}
                                                {pwdModalStep === 2 && (
                                                        <>
                                                                <div className="modal-header-band">
                                                                        <div className="modal-header-icon">
                                                                                <span className="material-symbols-outlined">mark_email_read</span>
                                                                        </div>
                                                                        <h3 className="modal-title">Enter Verification Code</h3>
                                                                        <p className="profile-modal-desc">
                                                                                OTP sent to <span className="highlight-email">{user?.email}</span>
                                                                        </p>
                                                                </div>

                                                                <div className="modal-otp-wrapper">
                                                                        <label className="modal-otp-label">6-Digit Verification Code</label>
                                                                        <div className="modal-otp-container">
                                                                                {pwdOtp.map((digit, idx) => (
                                                                                        <input
                                                                                                key={idx}
                                                                                                ref={el => (pwdOtpInputRefs.current[idx] = el)}
                                                                                                type="text"
                                                                                                inputMode="numeric"
                                                                                                pattern="[0-9]*"
                                                                                                maxLength={1}
                                                                                                className={`modal-otp-box ${digit ? "filled" : ""}`}
                                                                                                value={digit}
                                                                                                onChange={e => handlePwdOtpChange(e.target.value, idx)}
                                                                                                onKeyDown={e => handlePwdOtpKeyDown(e, idx)}
                                                                                                onPaste={handlePwdOtpPaste}
                                                                                                autoComplete="one-time-code"
                                                                                        />
                                                                                ))}
                                                                        </div>
                                                                </div>

                                                                <div className="modal-otp-resend-row">
                                                                        {pwdResendTimer > 0 ? (
                                                                                <span className="modal-otp-timer">
                                                                                        <span className="material-symbols-outlined fs-15">schedule</span>
                                                                                        Resend code in {pwdResendTimer < 10 ? `0${pwdResendTimer}` : pwdResendTimer}s
                                                                                </span>
                                                                        ) : (
                                                                                <button
                                                                                        type="button"
                                                                                        className="modal-otp-resend-btn"
                                                                                        onClick={handleResendOtp}
                                                                                        disabled={pwdResendLoading}
                                                                                >
                                                                                        {pwdResendLoading ? "Resending..." : "Resend OTP"}
                                                                                </button>
                                                                        )}
                                                                </div>

                                                                <div className="profile-modal-actions">
                                                                        <button className="main-cancle-btn" onClick={closeResetPasswordModal} disabled={pwdVerifyLoading}>
                                                                                Cancel
                                                                        </button>
                                                                        <button
                                                                                className="main-btn"
                                                                                onClick={() => handleVerifyOtp()}
                                                                                disabled={pwdVerifyLoading || pwdOtp.join("").length !== 6}
                                                                        >
                                                                                {pwdVerifyLoading ? "Verifying..." : "Verify OTP"}
                                                                        </button>
                                                                </div>
                                                        </>
                                                )}

                                                {/* STEP 3: SET NEW PASSWORD POPUP */}
                                                {pwdModalStep === 3 && (
                                                        <>
                                                                <div className="modal-header-band">
                                                                        <div className="modal-header-icon">
                                                                                <span className="material-symbols-outlined">password</span>
                                                                        </div>
                                                                        <h3 className="modal-title">Set New Password</h3>
                                                                        <p className="profile-modal-desc">
                                                                                Create a strong password to keep your account secure.
                                                                        </p>
                                                                </div>

                                                                <div className="form-group">
                                                                        <label className="form-group-label">New Password</label>
                                                                        <div className="pwd-input-wrapper">
                                                                                <input
                                                                                        type={showNewPassword ? "text" : "password"}
                                                                                        name="newPassword"
                                                                                        className="common-input-text pwd-input-field"
                                                                                        placeholder="Enter new password"
                                                                                        value={newPassword}
                                                                                        onChange={e => setNewPassword(e.target.value)}
                                                                                        autoComplete="new-password"
                                                                                />
                                                                                <button
                                                                                        type="button"
                                                                                        className="pwd-visibility-icon"
                                                                                        onClick={() => setShowNewPassword(prev => !prev)}
                                                                                        aria-label={showNewPassword ? "Hide password" : "Show password"}
                                                                                >
                                                                                        <span className="material-symbols-outlined">
                                                                                                {showNewPassword ? "visibility_off" : "visibility"}
                                                                                        </span>
                                                                                </button>
                                                                        </div>
                                                                </div>

                                                                <div className="form-group">
                                                                        <label className="form-group-label">Confirm Password</label>
                                                                        <div className="pwd-input-wrapper">
                                                                                <input
                                                                                        type={showConfirmPassword ? "text" : "password"}
                                                                                        name="confirmPassword"
                                                                                        className="common-input-text pwd-input-field"
                                                                                        placeholder="Re-enter new password"
                                                                                        value={confirmPassword}
                                                                                        onChange={e => setConfirmPassword(e.target.value)}
                                                                                        autoComplete="new-password"
                                                                                />
                                                                                <button
                                                                                        type="button"
                                                                                        className="pwd-visibility-icon"
                                                                                        onClick={() => setShowConfirmPassword(prev => !prev)}
                                                                                        aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                                                                                >
                                                                                        <span className="material-symbols-outlined">
                                                                                                {showConfirmPassword ? "visibility_off" : "visibility"}
                                                                                        </span>
                                                                                </button>
                                                                        </div>
                                                                </div>

                                                                <div className="pwd-hint-row">
                                                                        <span className="material-symbols-outlined fs-15">info</span>
                                                                        <span>Minimum 6 characters with both letters & numbers</span>
                                                                </div>

                                                                <div className="profile-modal-actions">
                                                                        <button className="main-cancle-btn" onClick={closeResetPasswordModal} disabled={pwdResetLoading}>
                                                                                Cancel
                                                                        </button>
                                                                        <button className="main-btn" onClick={handleUpdatePassword} disabled={pwdResetLoading}>
                                                                                {pwdResetLoading ? "Updating..." : "Update Password"}
                                                                        </button>
                                                                </div>
                                                        </>
                                                )}
                                        </div>
                                </div>
                        )}

                        {/* ================= MODAL 3: TWO-FACTOR AUTH ================= */}
                        {twoFAModalVisible && (
                                <div className="modal-overlay user-not-select" onClick={(e) => { if (e.target === e.currentTarget && !twoFALoading) closeTwoFAModal(); }}>
                                        <div className={`modal-content-select alert-modal profile-modal ${isAnimatingTwoFAAlertOut ? "fade-out" : ""}`}>
                                                <button className="sidebar-close-btn user-not-select" onClick={closeTwoFAModal} disabled={twoFALoading} aria-label="Close">
                                                        <span className="material-symbols-outlined fs-20">close</span>
                                                </button>

                                                <div className="modal-header-band">
                                                        <div className="modal-header-icon">
                                                                <span className="material-symbols-outlined">security</span>
                                                        </div>
                                                        <h3 className="modal-title">Two-Factor Authentication</h3>
                                                        {user?.twoFactorEnabled === 1 ? (
                                                                <p className="profile-modal-desc">
                                                                        Enter your 6-digit authenticator code to disable 2FA protection.
                                                                </p>
                                                        ) : (
                                                                <p className="profile-modal-desc">
                                                                        Scan this setup QR with Google Authenticator or Authy, then enter the 6-digit code.
                                                                </p>
                                                        )}
                                                </div>

                                                {!user?.twoFactorEnabled && twoFAOtpAuthUrl && (
                                                        <div className="twofa-qr-container">
                                                                <img
                                                                        src={`https://quickchart.io/qr?text=${encodeURIComponent(twoFAOtpAuthUrl)}&size=200`}
                                                                        alt="2FA QR Code"
                                                                        className="twofa-qr-img"
                                                                />
                                                        </div>
                                                )}

                                                {!user?.twoFactorEnabled && !!twoFASecret && (
                                                        <div className="form-group">
                                                                <label className="form-group-label">Manual Setup Key</label>
                                                                <div className="input-copy-wrapper">
                                                                        <input
                                                                                type="text"
                                                                                className="common-input-text input-copy-field twofa-key-input"
                                                                                value={twoFASecret}
                                                                                readOnly
                                                                        />
                                                                        <button
                                                                                type="button"
                                                                                className="input-copy-btn"
                                                                                onClick={() => copyToClipboard(twoFASecret, "Setup Key")}
                                                                                title="Copy Setup Key"
                                                                                aria-label="Copy Setup Key"
                                                                        >
                                                                                <span className="material-symbols-outlined">content_copy</span>
                                                                        </button>
                                                                </div>
                                                        </div>
                                                )}

                                                <div className="form-group">
                                                        <label className="form-group-label">Authenticator Code</label>
                                                        <input
                                                                type="text"
                                                                className="common-input-text twofa-code-input"
                                                                value={twoFACode}
                                                                maxLength={6}
                                                                onChange={(e) => setTwoFACode(e.target.value.replace(/\D/g, ""))}
                                                                placeholder="••••••"
                                                                inputMode="numeric"
                                                                pattern="[0-9]*"
                                                                autoComplete="one-time-code"
                                                        />
                                                </div>

                                                <div className="profile-modal-actions">
                                                        <button className="main-cancle-btn" onClick={closeTwoFAModal} disabled={twoFALoading}>
                                                                Cancel
                                                        </button>
                                                        {user?.twoFactorEnabled === 1 ? (
                                                                <button className="main-cancle-btn" onClick={handleDisable2FA} disabled={twoFALoading}>
                                                                        {twoFALoading ? "Disabling..." : "Disable 2FA"}
                                                                </button>
                                                        ) : (
                                                                <button className="main-btn" onClick={handleEnable2FA} disabled={twoFALoading}>
                                                                        {twoFALoading ? "Enabling..." : "Enable 2FA"}
                                                                </button>
                                                        )}
                                                </div>
                                        </div>
                                </div>
                        )}

                        {Method.renderPopup(popup, () =>
                                Method.hidePopup(setPopup, popupTimer)
                        )}
                </>
        );
}
