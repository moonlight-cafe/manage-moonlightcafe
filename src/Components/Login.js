import React, { useState, useEffect, useRef } from "react";
import "./Login.css";
import { Method, Config, API } from "../config/Init.js";
import { useNavigate, useLocation } from "react-router-dom";
import { signInWithPopup } from "firebase/auth";
import { auth, provider } from "../config/firebase";

const cafelogo = Config.moonlightcafetext;
const cafelogosquare = Config.moonlightcafelogosquare;

const GoogleIcon = ({ src, alt = "Google", className = "google-logo-icon" }) => {
	const [isLoaded, setIsLoaded] = useState(false);
	const [hasError, setHasError] = useState(false);

	const defaultSvg = (
		<svg width="20" height="20" viewBox="0 0 24 24" style={{ flexShrink: 0, display: "inline-block", verticalAlign: "middle" }}>
			<path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
			<path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
			<path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
			<path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
		</svg>
	);

	if (hasError || !src) {
		return defaultSvg;
	}

	return (
		<span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 20, height: 20 }}>
			{!isLoaded && defaultSvg}
			<img
				src={src}
				alt={alt}
				className={className}
				style={{ display: isLoaded ? "inline-block" : "none", width: 20, height: 20, objectFit: "contain" }}
				onLoad={() => setIsLoaded(true)}
				onError={() => setHasError(true)}
			/>
		</span>
	);
};

export default function AdminLogin() {
	const navigate = useNavigate();
	const location = useLocation();
	const emailRef = useRef(null);
	const queryParams = new URLSearchParams(location.search);
	const redirectPage = queryParams.get("page") || "/dashboard";

	// authStep: 'login' | '2fa' | 'forgot-otp' | 'reset-password'
	// All in-memory state: if the user refreshes, everything resets to 'login'
	const [authStep, setAuthStep] = useState("login");
	const [loading, setLoading] = useState(false);

	// Step 1: Login Form State
	const [form, setForm] = useState({
		email: "",
		password: "",
		showPassword: false,
		rememberMe: false
	});

	// Step 2: 2FA State (In-Memory Only)
	const [twoFaState, setTwoFaState] = useState({
		email: "",
		tempToken: "",
		code: ["", "", "", "", "", ""]
	});
	const twoFaRefs = useRef([]);
	const hasVerified2FA = useRef(false);

	// Step 3: Forgot Password OTP State (In-Memory Only)
	const [forgotState, setForgotState] = useState({
		email: "",
		otp: ["", "", "", "", "", ""],
		resendTimer: 30,
		resetToken: ""
	});
	const otpRefs = useRef([]);
	const hasVerifiedOtp = useRef(false);

	// Step 4: Reset Password State
	const [resetPasswords, setResetPasswords] = useState({
		newPassword: "",
		confirmPassword: "",
		showNew: false,
		showConfirm: false
	});

	// Popup alert state
	const [popup, setPopup] = useState({
		message: "",
		type: "",
		visible: false,
	});
	const popupTimer = useRef(null);

	const showPopup = (message, type = "error") =>
		Method.showPopup(setPopup, popupTimer, message, type);

	// On mount: clean up any legacy storage keys and restore remembered credentials
	useEffect(() => {
		// Clean up any old external state so direct bypass is impossible
		localStorage.removeItem("twofa_email");
		localStorage.removeItem("twofa_temp_token");
		localStorage.removeItem("otpRequestedFor");
		localStorage.removeItem("reset_token");
		localStorage.removeItem("verified_otp");

		const logindata = Method.checkLoginStatus();
		if (logindata && logindata.status === 200) {
			navigate(redirectPage);
			return;
		}

		const rememberedEmail = localStorage.getItem("admin_remember_email");
		const rememberedPassword = localStorage.getItem("admin_remember_password");
		if (rememberedEmail && rememberedPassword) {
			setForm((prev) => ({
				...prev,
				email: rememberedEmail,
				password: rememberedPassword,
				rememberMe: true
			}));
		}

		document.body.classList.add("no-navbar-layout");
		emailRef.current?.focus();

		return () => {
			document.body.classList.remove("no-navbar-layout");
			if (popupTimer.current) {
				clearTimeout(popupTimer.current);
				popupTimer.current = null;
			}
		};
	}, [navigate, redirectPage]);

	// Countdown timer for OTP resend
	useEffect(() => {
		if (authStep !== "forgot-otp" || forgotState.resendTimer <= 0) return;
		const timer = setInterval(() => {
			setForgotState((prev) => ({
				...prev,
				resendTimer: Math.max(0, prev.resendTimer - 1)
			}));
		}, 1000);
		return () => clearInterval(timer);
	}, [authStep, forgotState.resendTimer]);

	const updateField = (field, value) => {
		setForm((prev) => ({ ...prev, [field]: value }));
	};

	const resetToLogin = () => {
		setAuthStep("login");
		setTwoFaState({ email: "", tempToken: "", code: ["", "", "", "", "", ""] });
		setForgotState({ email: "", otp: ["", "", "", "", "", ""], resendTimer: 30, resetToken: "" });
		setResetPasswords({ newPassword: "", confirmPassword: "", showNew: false, showConfirm: false });
		hasVerified2FA.current = false;
		hasVerifiedOtp.current = false;
	};

	/* ==========================================================
	   1. LOGIN FLOW
	========================================================== */
	const handleLogin = async (e) => {
		e.preventDefault();

		const { email, password } = form;
		if (!email || !password) {
			showPopup("Please enter both email and password");
			return;
		}

		setLoading(true);

		try {
			const accessResp = await API.GetAccessToken(email, form.rememberMe);
			if (accessResp.status !== 200) {
				showPopup(accessResp.message || "Access token failed");
				return;
			}

			if (form.rememberMe) {
				localStorage.setItem("admin_remember_me", "true");
				localStorage.setItem("admin_remember_email", email);
				localStorage.setItem("admin_remember_password", password);
			} else {
				localStorage.removeItem("admin_remember_me");
				localStorage.removeItem("admin_remember_email");
				localStorage.removeItem("admin_remember_password");
			}

			const loginResp = await API.Login(email, password);

			if (loginResp.status === 200) {
				if (loginResp.requires2FA) {
					// Store 2FA session token only in component memory
					setTwoFaState({
						email: loginResp.email || email,
						tempToken: loginResp.tempToken || "",
						code: ["", "", "", "", "", ""]
					});
					hasVerified2FA.current = false;
					setAuthStep("2fa");
					showPopup("Enter your authenticator code to continue", "info");
					setTimeout(() => twoFaRefs.current[0]?.focus(), 150);
				} else {
					showPopup("Login successful", "success");
					setTimeout(() => navigate(redirectPage), 400);
				}
			} else {
				showPopup(loginResp.message || "Invalid credentials");
			}
		} catch (error) {
			console.error("Login Error:", error);
			showPopup(error?.response?.data?.message || "Server connection failed. Please check your internet or try again.");
		} finally {
			setLoading(false);
		}
	};

	/* ==========================================================
	   2. 2FA VERIFICATION FLOW
	========================================================== */
	const verify2FACode = async (value = null) => {
		const finalCode = value || twoFaState.code.join("");
		if (!/^\d{6}$/.test(finalCode)) {
			hasVerified2FA.current = false;
			showPopup("Enter a valid 6-digit authenticator code");
			return;
		}

		if (!twoFaState.tempToken) {
			hasVerified2FA.current = false;
			showPopup("2FA session expired. Please enter ID and password again.");
			resetToLogin();
			return;
		}

		setLoading(true);
		try {
			const response = await API.VerifyAdmin2FA(twoFaState.email, twoFaState.tempToken, finalCode);
			if (response.status === 200) {
				showPopup("2FA verified successfully", "success");
				resetToLogin();
				setTimeout(() => navigate(redirectPage), 400);
			} else {
				hasVerified2FA.current = false;
				showPopup(response.message || "Invalid 2FA code");
			}
		} catch (err) {
			hasVerified2FA.current = false;
			showPopup("Server error while verifying 2FA");
		} finally {
			setLoading(false);
		}
	};

	const handleTwoFaChange = (value, index) => {
		const char = value.slice(-1);
		if (char && !/^\d$/.test(char)) return;

		const next = [...twoFaState.code];
		next[index] = char;
		setTwoFaState((prev) => ({ ...prev, code: next }));

		if (char && index < 5) {
			twoFaRefs.current[index + 1]?.focus();
		}

		if (next.every((d) => d !== "") && !hasVerified2FA.current) {
			hasVerified2FA.current = true;
			verify2FACode(next.join(""));
		}
	};

	const handleTwoFaKeyDown = (e, index) => {
		if (e.key === "Backspace") {
			if (twoFaState.code[index] === "" && index > 0) {
				twoFaRefs.current[index - 1]?.focus();
			} else {
				const next = [...twoFaState.code];
				next[index] = "";
				setTwoFaState((prev) => ({ ...prev, code: next }));
			}
		}
	};

	const handleTwoFaPaste = (e) => {
		e.preventDefault();
		const pasted = e.clipboardData.getData("text").trim();
		if (!/^[0-9]{6}$/.test(pasted)) return;

		const digits = pasted.split("");
		setTwoFaState((prev) => ({ ...prev, code: digits }));
		digits.forEach((digit, i) => {
			if (twoFaRefs.current[i]) twoFaRefs.current[i].value = digit;
		});

		if (!hasVerified2FA.current) {
			hasVerified2FA.current = true;
			verify2FACode(pasted);
		}
	};

	/* ==========================================================
	   3. FORGOT PASSWORD (SEND & VERIFY OTP)
	========================================================== */
	const handleForgotPasswordClick = async () => {
		if (!form.email) {
			showPopup("Please enter your email before proceeding");
			emailRef.current?.focus();
			return;
		}

		setLoading(true);
		try {
			const response = await API.SendOTP(form.email);
			if (response.status === 200) {
				setForgotState({
					email: form.email,
					otp: ["", "", "", "", "", ""],
					resendTimer: 30,
					resetToken: ""
				});
				hasVerifiedOtp.current = false;
				setAuthStep("forgot-otp");
				showPopup("OTP sent successfully to your email", "success");
				setTimeout(() => otpRefs.current[0]?.focus(), 150);
			} else {
				showPopup(response.message || "Failed to send OTP");
			}
		} catch (err) {
			showPopup("Server error while sending OTP");
		} finally {
			setLoading(false);
		}
	};

	const handleResendOtp = async () => {
		if (forgotState.resendTimer > 0 || loading) return;

		setLoading(true);
		hasVerifiedOtp.current = false;
		try {
			const response = await API.SendOTP(forgotState.email);
			if (response.status === 200) {
				setForgotState((prev) => ({
					...prev,
					otp: ["", "", "", "", "", ""],
					resendTimer: 30
				}));
				otpRefs.current[0]?.focus();
				showPopup("OTP sent again", "success");
			} else {
				showPopup(response.message || "Failed to resend OTP");
			}
		} catch {
			showPopup("Network error while resending OTP");
		} finally {
			setLoading(false);
		}
	};

	const handleVerifyForgotOtp = async (code = null) => {
		const finalOtp = code || forgotState.otp.join("");
		if (finalOtp.length !== 6) {
			hasVerifiedOtp.current = false;
			showPopup("Enter the 6-digit OTP correctly");
			return;
		}

		setLoading(true);
		try {
			const response = await API.VerifyOTP(forgotState.email, finalOtp);
			if (response.status === 200 && response.token) {
				showPopup("OTP Verified Successfully!", "success");
				setForgotState((prev) => ({
					...prev,
					resetToken: response.token
				}));
				setResetPasswords({
					newPassword: "",
					confirmPassword: "",
					showNew: false,
					showConfirm: false
				});
				setAuthStep("reset-password");
			} else {
				hasVerifiedOtp.current = false;
				showPopup(response.message || "Invalid OTP");
			}
		} catch (error) {
			hasVerifiedOtp.current = false;
			showPopup("Server error during verification");
		} finally {
			setLoading(false);
		}
	};

	const handleOtpChange = (value, index) => {
		const char = value.slice(-1);
		if (char && !/^\d$/.test(char)) return;

		const next = [...forgotState.otp];
		next[index] = char;
		setForgotState((prev) => ({ ...prev, otp: next }));

		if (char && index < 5) {
			otpRefs.current[index + 1]?.focus();
		}

		if (next.every((d) => d !== "") && !hasVerifiedOtp.current) {
			hasVerifiedOtp.current = true;
			handleVerifyForgotOtp(next.join(""));
		}
	};

	const handleOtpKeyDown = (e, index) => {
		if (e.key === "Backspace") {
			if (forgotState.otp[index] === "" && index > 0) {
				otpRefs.current[index - 1]?.focus();
			} else {
				const next = [...forgotState.otp];
				next[index] = "";
				setForgotState((prev) => ({ ...prev, otp: next }));
			}
		}
	};

	const handleOtpPaste = (e) => {
		e.preventDefault();
		const pasted = e.clipboardData.getData("text").trim();
		if (!/^[0-9]{6}$/.test(pasted)) return;

		const digits = pasted.split("");
		setForgotState((prev) => ({ ...prev, otp: digits }));
		digits.forEach((digit, i) => {
			if (otpRefs.current[i]) otpRefs.current[i].value = digit;
		});

		if (!hasVerifiedOtp.current) {
			hasVerifiedOtp.current = true;
			handleVerifyForgotOtp(pasted);
		}
	};

	/* ==========================================================
	   4. RESET PASSWORD FLOW
	========================================================== */
	const handleResetPasswordSubmit = async (e) => {
		e.preventDefault();
		const { newPassword, confirmPassword } = resetPasswords;

		if (!newPassword || newPassword.length < 6) {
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

		if (!forgotState.resetToken) {
			showPopup("Reset token missing or expired. Please verify OTP again.");
			resetToLogin();
			return;
		}

		setLoading(true);
		try {
			const response = await API.ChangeForgotPassword(
				forgotState.email,
				newPassword,
				confirmPassword,
				forgotState.resetToken
			);

			if (response.status === 200) {
				showPopup("Password reset successfully! Please log in with your new password.", "success");
				const userEmail = forgotState.email;
				resetToLogin();
				setForm((prev) => ({
					...prev,
					email: userEmail,
					password: "",
					showPassword: false
				}));
			} else {
				showPopup(response.message || "Failed to reset password");
			}
		} catch {
			showPopup("Server error while resetting password. Try again later.");
		} finally {
			setLoading(false);
		}
	};

	/* ==========================================================
	   GOOGLE SIGN-IN
	========================================================== */
	const handleGoogleLogin = async () => {
		setLoading(true);

		try {
			const result = await signInWithPopup(auth, provider);
			const user = result.user;

			if (!user?.email) {
				showPopup("Google account email not found");
				return;
			}

			const accessResp = await API.GetAccessToken(user.email);
			if (accessResp.status !== 200) {
				showPopup(accessResp.message || "Access token failed");
				return;
			}

			const response = await API.GoogleLogin(
				user.displayName || "Employee",
				user.email,
				user.phoneNumber || ""
			);

			if (response.status === 200) {
				showPopup("Login successful", "success");
				setTimeout(() => navigate(redirectPage), 400);
			} else {
				showPopup(response.message || "Google login failed");
			}
		} catch (error) {
			console.error("Google login error:", error);
			const code = error?.code || "";
			if (code === "auth/popup-closed-by-user") {
				showPopup("Google login cancelled");
			} else if (code === "auth/cancelled-popup-request") {
				showPopup("Google login popup was cancelled. Please try again.");
			} else if (code === "auth/popup-blocked") {
				showPopup("Popup was blocked by your browser. Please allow popups and try again.");
			} else if (code === "auth/unauthorized-domain") {
				showPopup(`Domain "${window.location.hostname}" is not authorized in Firebase Console.`);
			} else if (code === "auth/operation-not-allowed") {
				showPopup("Google sign-in is not enabled in Firebase Authentication.");
			} else if (code === "auth/network-request-failed") {
				showPopup("Network error during Google sign-in. Please check your connection.");
			} else if (code === "auth/account-exists-with-different-credential") {
				showPopup("An account already exists with a different sign-in method.");
			} else {
				showPopup(code ? `Google sign-in failed (${code})` : (error?.message || "Google sign-in failed"));
			}
		} finally {
			setLoading(false);
		}
	};

	// Determine Left Panel Subtitle & Tagline based on active step
	const getLeftPanelContent = () => {
		switch (authStep) {
			case "2fa":
				return {
					title: "Two-Factor Authentication",
					tagline: "Multi-factor security protocol to safeguard your café management portal."
				};
			case "forgot-otp":
			case "reset-password":
				return {
					title: "Account Recovery",
					tagline: "Secure verification protocol to safely verify your identity and update your password."
				};
			default:
				return {
					title: "Welcome To",
					tagline: "Manage your café operations, users, and reports with ease."
				};
		}
	};

	const leftContent = getLeftPanelContent();
	const isTwoFaComplete = twoFaState.code.every((d) => d !== "");
	const isOtpComplete = forgotState.otp.every((d) => d !== "");

	return (
		<div className="auth-outer-wrapper user-not-select">
			{/* LEFT BRANDING PANEL */}
			<div className="auth-left-panel">
				<div className="auth-left-content">
					<h1 className="auth-welcome-title">{leftContent.title}</h1>
					<div className="auth-logo-stack">
						{Method.renderThemedMaskImg({ src: cafelogosquare, alt: "Logo", className: "auth-logo-sq" })}
						{Method.renderThemedMaskImg({ src: cafelogo, alt: "Moonlight Cafe", className: "auth-logo-tx" })}
					</div>
					<p className="auth-left-tagline">{leftContent.tagline}</p>
				</div>
			</div>

			{/* RIGHT INTERACTIVE FORM PANEL */}
			<div className="auth-right-panel">
				<div className="auth-form-card">
					{/* ================= STEP 1: LOGIN ================= */}
					{authStep === "login" && (
						<>
							<div className="auth-header">
								<h2>Admin Login</h2>
								<p>Welcome back! Please enter your details.</p>
							</div>

							<form onSubmit={handleLogin} className="auth-form">
								<div className="auth-input-group">
									<div className="input-wrapper">
										<span className="material-symbols-outlined input-icon">mail</span>
										<input
											ref={emailRef}
											type="email"
											placeholder="Email"
											value={form.email}
											onChange={(e) => updateField("email", e.target.value)}
											required
											autoComplete="username"
										/>
									</div>
								</div>

								<div className="auth-input-group mt-20">
									<div className="input-wrapper">
										<span className="material-symbols-outlined input-icon">lock</span>
										<input
											type={form.showPassword ? "text" : "password"}
											placeholder="Password"
											value={form.password}
											onChange={(e) => updateField("password", e.target.value)}
											required
											autoComplete="current-password"
										/>
										<span
											className="material-symbols-outlined visibility-trigger"
											onClick={() => updateField("showPassword", !form.showPassword)}
										>
											{form.showPassword ? "visibility_off" : "visibility"}
										</span>
									</div>
									<div className="auth-extra-actions" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
										<label className="premium-checkbox-wrapper">
											<input
												type="checkbox"
												className="premium-checkbox-input"
												checked={form.rememberMe}
												onChange={(e) => updateField("rememberMe", e.target.checked)}
											/>
											<span className="premium-checkbox-tile">
												<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="premium-check-svg">
													<polyline points="4 12 9 17 20 6"></polyline>
												</svg>
											</span>
											<span className="premium-checkbox-text">Remember Me</span>
										</label>
										<span className="forgot-trigger fs-16" onClick={handleForgotPasswordClick}>
											Forgot Password?
										</span>
									</div>
								</div>

								<button className="main-btn fs-18" type="submit" disabled={loading}>
									{loading ? "Logging in..." : "Login"}
								</button>

								<div className="auth-divider">
									<span>OR</span>
								</div>

								<button
									type="button"
									className="auth-google-btn fs-16"
									onClick={handleGoogleLogin}
									disabled={loading}
								>
									<GoogleIcon src={Config.googleLogo} alt="Google" />
									<span>Sign in with Google</span>
								</button>
							</form>
						</>
					)}

					{/* ================= STEP 2: 2FA VERIFICATION ================= */}
					{authStep === "2fa" && (
						<div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
							<div className="auth-card-badge">
								<span className="material-symbols-outlined">phonelink_lock</span>
							</div>

							<div className="auth-header" style={{ marginBottom: "10px" }}>
								<h2>Two-Factor Verification</h2>
								<p>Enter the 6-digit code from your authenticator app</p>
							</div>

							<div className="auth-email-pill">
								<span className="material-symbols-outlined">mail</span>
								<span className="auth-email-text" title={twoFaState.email}>{twoFaState.email}</span>
								<button
									type="button"
									className="auth-email-change-btn"
									onClick={resetToLogin}
									title="Back to Login"
								>
									<span className="material-symbols-outlined">edit_square</span>
								</button>
							</div>

							<div className="auth-otp-container">
								{twoFaState.code.map((digit, i) => (
									<input
										key={i}
										ref={(el) => (twoFaRefs.current[i] = el)}
										type="text"
										maxLength="1"
										inputMode="numeric"
										pattern="[0-9]*"
										autoComplete="one-time-code"
										className={`auth-otp-box ${digit ? "filled" : ""}`}
										value={digit}
										onChange={(e) => handleTwoFaChange(e.target.value, i)}
										onKeyDown={(e) => handleTwoFaKeyDown(e, i)}
										onPaste={handleTwoFaPaste}
										onFocus={(e) => e.target.select()}
									/>
								))}
							</div>

							<div className="auth-actions-stack">
								<button
									type="button"
									className="main-btn"
									onClick={() => verify2FACode()}
									disabled={loading || !isTwoFaComplete}
								>
									{loading ? "Verifying..." : "Verify 2FA"}
								</button>

								<button
									type="button"
									className="main-cancle-btn"
									onClick={resetToLogin}
									disabled={loading}
								>
									Back to Login
								</button>
							</div>

							<div className="auth-security-note">
								<span className="material-symbols-outlined">lock</span>
								<span>Secure Session • Protected with Multi-Factor Authentication</span>
							</div>
						</div>
					)}

					{/* ================= STEP 3: FORGOT PASSWORD OTP ================= */}
					{authStep === "forgot-otp" && (
						<div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
							<div className="auth-card-badge">
								<span className="material-symbols-outlined">verified_user</span>
							</div>

							<div className="auth-header" style={{ marginBottom: "10px" }}>
								<h2>Verify OTP</h2>
								<p>Enter the 6-digit verification code sent to your email</p>
							</div>

							<div className="auth-email-pill">
								<span className="material-symbols-outlined">mail</span>
								<span className="auth-email-text" title={forgotState.email}>{forgotState.email}</span>
								<button
									type="button"
									className="auth-email-change-btn"
									onClick={resetToLogin}
									title="Back to Login"
								>
									<span className="material-symbols-outlined">edit_square</span>
								</button>
							</div>

							<div className="auth-otp-container">
								{forgotState.otp.map((digit, i) => (
									<input
										key={i}
										ref={(el) => (otpRefs.current[i] = el)}
										type="text"
										maxLength="1"
										inputMode="numeric"
										pattern="[0-9]*"
										autoComplete="one-time-code"
										className={`auth-otp-box ${digit ? "filled" : ""}`}
										value={digit}
										onChange={(e) => handleOtpChange(e.target.value, i)}
										onKeyDown={(e) => handleOtpKeyDown(e, i)}
										onPaste={handleOtpPaste}
										onFocus={(e) => e.target.select()}
									/>
								))}
							</div>

							<div className="auth-resend-row">
								{forgotState.resendTimer > 0 ? (
									<span className="auth-timer-badge">
										<span className="material-symbols-outlined">schedule</span>
										Resend code in {forgotState.resendTimer}s
									</span>
								) : (
									<span>
										Didn't get the code?{" "}
										<button
											type="button"
											className="auth-resend-active-btn"
											onClick={handleResendOtp}
											disabled={loading}
										>
											Resend OTP
										</button>
									</span>
								)}
							</div>

							<div className="auth-actions-stack">
								<button
									type="button"
									className="main-btn"
									onClick={() => handleVerifyForgotOtp()}
									disabled={loading || !isOtpComplete}
								>
									{loading ? "Verifying..." : "Verify OTP"}
								</button>

								<button
									type="button"
									className="main-cancle-btn"
									onClick={resetToLogin}
									disabled={loading}
								>
									Back to Login
								</button>
							</div>

							<div className="auth-security-note">
								<span className="material-symbols-outlined">lock</span>
								<span>Secure Session • Never share your OTP</span>
							</div>
						</div>
					)}

					{/* ================= STEP 4: RESET PASSWORD ================= */}
					{authStep === "reset-password" && (
						<div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
							<div className="auth-card-badge">
								<span className="material-symbols-outlined">lock_reset</span>
							</div>

							<div className="auth-header" style={{ marginBottom: "15px" }}>
								<h2>Reset Your Password</h2>
								<p>Create a new strong password for your account</p>
							</div>

							<div className="auth-email-pill" style={{ marginBottom: "16px" }}>
								<span className="material-symbols-outlined">mail</span>
								<span className="auth-email-text" title={forgotState.email}>{forgotState.email}</span>
							</div>

							<form onSubmit={handleResetPasswordSubmit} className="auth-form" style={{ width: "100%" }}>
								<div className="auth-input-group">
									<div className="input-wrapper">
										<span className="material-symbols-outlined input-icon">lock</span>
										<input
											type={resetPasswords.showNew ? "text" : "password"}
											placeholder="New Password"
											value={resetPasswords.newPassword}
											onChange={(e) =>
												setResetPasswords((prev) => ({ ...prev, newPassword: e.target.value }))
											}
											required
											autoComplete="new-password"
										/>
										<span
											className="material-symbols-outlined visibility-trigger"
											onClick={() =>
												setResetPasswords((prev) => ({ ...prev, showNew: !prev.showNew }))
											}
										>
											{resetPasswords.showNew ? "visibility_off" : "visibility"}
										</span>
									</div>
								</div>

								<div className="auth-input-group mt-15">
									<div className="input-wrapper">
										<span className="material-symbols-outlined input-icon">lock_clock</span>
										<input
											type={resetPasswords.showConfirm ? "text" : "password"}
											placeholder="Confirm New Password"
											value={resetPasswords.confirmPassword}
											onChange={(e) =>
												setResetPasswords((prev) => ({ ...prev, confirmPassword: e.target.value }))
											}
											required
											autoComplete="new-password"
										/>
										<span
											className="material-symbols-outlined visibility-trigger"
											onClick={() =>
												setResetPasswords((prev) => ({ ...prev, showConfirm: !prev.showConfirm }))
											}
										>
											{resetPasswords.showConfirm ? "visibility_off" : "visibility"}
										</span>
									</div>
								</div>

								<p className="auth-note">
									Minimum 6 characters with both letters & numbers
								</p>

								<div className="auth-actions-stack">
									<button className="main-btn" type="submit" disabled={loading}>
										{loading ? "Updating..." : "Update Password"}
									</button>

									<button
										type="button"
										className="main-cancle-btn"
										onClick={resetToLogin}
										disabled={loading}
									>
										Cancel
									</button>
								</div>
							</form>
						</div>
					)}
				</div>
			</div>

			{Method.renderPopup(popup, () => Method.hidePopup(setPopup, popupTimer))}
		</div>
	);
}
