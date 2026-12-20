import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Navbar, Method, API } from "../config/Init.js";
import { CustomTimeRangePicker } from "../config/Methods.js";
import "./Setting.css";

const DAYS_OF_WEEK = [
        { code: "Mon", label: "Mon" },
        { code: "Tue", label: "Tue" },
        { code: "Wed", label: "Wed" },
        { code: "Thu", label: "Thu" },
        { code: "Fri", label: "Fri" },
        { code: "Sat", label: "Sat" },
        { code: "Sun", label: "Sun" }
];

const BREAK_PRESETS = [
        { label: "Tea Break", startTime: "16:00", endTime: "16:30" },
        { label: "Lunch Break", startTime: "13:30", endTime: "14:30" }
];

const DEFAULT_SETTINGS = {
        isShopOpen: true,
        closedMessage: "We are currently closed. Please check back during operating hours.",
        openingTime: "10:00",
        closingTime: "23:00",
        openDays: DAYS_OF_WEEK.map((d) => d.code),
        breaks: [],
        cafeName: "Moonlight Cafe",
        tagline: "Crafted flavors under the moonlight",
        phone: "",
        email: "",
        address: "",
        gstin: "",
        enableDineIn: true,
        enableTakeAway: true,
        enableReservations: true,

        allowTax: true,
        dineInTax: 5,
        takeAwayTax: 10,
        enableServiceCharge: false,
        serviceChargePercent: 0,
        enableTip: true,
        maxTipAmount: 999,
        invoicePrefix: "MC-",
        receiptFooter: "Thank you for visiting Moonlight Cafe!",

        upiId: "jainilam75-1@okhdfcbank",
        upiPayeeName: "Moonlight Cafe",
        enableCashDineIn: true,
        enableUpiDineIn: true,
        enableOnlineDineIn: true,
        enableCashTakeAway: true,
        enableUpiTakeAway: true,
        enableOnlineTakeAway: true,
        requireCashierApproval: true
};

const TABS = [
        { id: "operations", label: "Operations", icon: "storefront" },
        { id: "tax", label: "Tax & Tip", icon: "receipt_long" },
        { id: "payments", label: "Payments", icon: "payments" }
];

const stripRuntimeFields = (obj = {}) => {
        const { isShopOpen, manualOverride, cafeStatus, recordinfo, ...rest } = obj || {};
        return rest;
};

function ToggleRow({ title, desc, checked, onToggle, disabled = false, badge = "" }) {
        return (
                <div className={`settings-toggle-row ${disabled ? "readonly" : ""}`}>
                        <div className="settings-toggle-info">
                                <span className="settings-toggle-title">
                                        {title}
                                        {badge ? <span className="settings-auto-badge">{badge}</span> : null}
                                </span>
                                <span className="settings-toggle-desc">{desc}</span>
                        </div>
                        <button
                                type="button"
                                role="switch"
                                aria-checked={Boolean(checked)}
                                aria-readonly={disabled || undefined}
                                disabled={disabled}
                                className={`settings-switch ${checked ? "on" : ""} ${disabled ? "readonly" : ""}`}
                                onClick={disabled ? undefined : onToggle}
                        >
                                <span className="settings-switch-thumb" />
                        </button>
                </div>
        );
}

export default function Setting() {
        const location = useLocation();
        const navigate = useNavigate();
        const [permTick, setPermTick] = useState(0);

        useEffect(() => {
                const handlePermsUpdated = () => setPermTick((t) => t + 1);
                window.addEventListener("permissionsUpdated", handlePermsUpdated);
                return () => window.removeEventListener("permissionsUpdated", handlePermsUpdated);
        }, []);

        const allowedTabs = useMemo(() => {
                return TABS.filter((tab) => Method.canAccessTab("/settings", tab.id, "view"));
                // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [permTick]);

        const [activeTab, setActiveTab] = useState(() => {
                const queryTab = new URLSearchParams(window.location.search).get("tab");
                const visible = TABS.filter((tab) => Method.canAccessTab("/settings", tab.id, "view"));
                if (queryTab && visible.some((t) => t.id === queryTab)) return queryTab;
                return visible[0]?.id || "";
        });

        useEffect(() => {
                const queryTab = new URLSearchParams(location.search).get("tab");
                if (queryTab && allowedTabs.some((t) => t.id === queryTab)) {
                        setActiveTab(queryTab);
                } else if (!allowedTabs.some((t) => t.id === activeTab)) {
                        setActiveTab(allowedTabs[0]?.id || "");
                }
        }, [allowedTabs, location.search, activeTab]);

        const canUpdateActiveTab = activeTab ? Method.canAccessTab("/settings", activeTab, "update") : false;

        const [settings, setSettings] = useState(DEFAULT_SETTINGS);
        const [savedSettings, setSavedSettings] = useState(DEFAULT_SETTINGS);
        const [nowTick, setNowTick] = useState(() => new Date());
        const [togglingShop, setTogglingShop] = useState(false);
        const [loading, setLoading] = useState(true);
        const [saving, setSaving] = useState(false);
        const [popup, setPopup] = useState({ message: "", type: "", visible: false, key: 0 });
        const popupTimer = useRef(null);

        useEffect(() => {
                const tickId = setInterval(() => setNowTick(new Date()), 1000);
                return () => clearInterval(tickId);
        }, []);

        const showPopup = (message, type = "error") => {
                Method.showPopup(setPopup, popupTimer, message, type);
        };

        useEffect(() => {
                let mounted = true;
                const loadSettings = async () => {
                        setLoading(true);
                        try {
                                const res = await API.GetSettings();
                                if (!mounted) return;
                                if (res?.status === 200 && res?.data) {
                                        const merged = {
                                                ...DEFAULT_SETTINGS,
                                                ...res.data,
                                                openDays: Array.isArray(res.data.openDays)
                                                        ? res.data.openDays
                                                        : DEFAULT_SETTINGS.openDays,
                                                breaks: Array.isArray(res.data.breaks)
                                                        ? res.data.breaks
                                                        : []
                                        };
                                        setSettings(merged);
                                        setSavedSettings(merged);
                                        window.dispatchEvent(new CustomEvent("cafeSettingsUpdated", { detail: merged }));
                                } else {
                                        showPopup(res?.message || "Failed to load settings");
                                }
                        } catch (err) {
                                console.error("Load settings error:", err);
                                if (mounted) showPopup("Server error while loading settings");
                        } finally {
                                if (mounted) setLoading(false);
                        }
                };
                loadSettings();

                const handleExternalSettingsUpdate = (e) => {
                        if (!mounted || !e?.detail) return;
                        const merged = {
                                ...DEFAULT_SETTINGS,
                                ...e.detail,
                                openDays: Array.isArray(e.detail.openDays)
                                        ? e.detail.openDays
                                        : DEFAULT_SETTINGS.openDays,
                                breaks: Array.isArray(e.detail.breaks)
                                        ? e.detail.breaks
                                        : []
                        };
                        setSavedSettings((prev) => ({
                                ...prev,
                                isShopOpen: merged.isShopOpen,
                                manualOverride: merged.manualOverride,
                                cafeStatus: merged.cafeStatus
                        }));
                        setSettings((prev) => ({
                                ...prev,
                                isShopOpen: merged.isShopOpen,
                                manualOverride: merged.manualOverride,
                                cafeStatus: merged.cafeStatus
                        }));
                };

                window.addEventListener("cafeSettingsUpdated", handleExternalSettingsUpdate);
                return () => {
                        mounted = false;
                        window.removeEventListener("cafeSettingsUpdated", handleExternalSettingsUpdate);
                };
        }, []);

        const liveCafeStatus = loading
                ? { isOpen: false, scheduleOpen: false, label: "Syncing...", description: "Loading live schedule status..." }
                : Method.evaluateCafeStatusLocal(savedSettings, nowTick);

        const isOwnerUser = Method.isOwner();
        const canToggleShop = !loading && (Boolean(liveCafeStatus.scheduleOpen) || isOwnerUser) && !togglingShop;

        const shopToggleBadge = liveCafeStatus.isOverridden
                ? "OVERRIDE"
                : liveCafeStatus.scheduleOpen
                ? "AUTO"
                : isOwnerUser
                ? "OWNER"
                : "OWNER ONLY";

        const shopToggleDesc = (() => {
                if (loading) return "Loading live schedule status...";
                if (liveCafeStatus.scheduleOpen) {
                        return liveCafeStatus.isOpen
                                ? `${liveCafeStatus.description}`
                                : `${liveCafeStatus.description} Click to reopen.`;
                }
                if (isOwnerUser) {
                        return liveCafeStatus.isOpen
                                ? `${liveCafeStatus.description}`
                                : `${liveCafeStatus.description} Only Owner can override after hours.`;
                }
                return `${liveCafeStatus.description} Only Owner can change after working hours.`;
        })();

        const handleShopStatusToggle = async () => {
                if (!canToggleShop) return;
                const nextOpen = !liveCafeStatus.isOpen;
                setTogglingShop(true);
                try {
                        const res = await API.ToggleShopStatus(nextOpen);
                        if (res?.status === 200 && res?.data) {
                                const updated = {
                                        ...savedSettings,
                                        isShopOpen: res.data.isShopOpen,
                                        manualOverride: res.data.manualOverride,
                                        cafeStatus: res.data.cafeStatus
                                };
                                setSavedSettings(updated);
                                setSettings((prev) => ({
                                        ...prev,
                                        isShopOpen: res.data.isShopOpen,
                                        manualOverride: res.data.manualOverride,
                                        cafeStatus: res.data.cafeStatus
                                }));
                                window.dispatchEvent(new CustomEvent("cafeSettingsUpdated", { detail: { ...savedSettings, ...res.data } }));
                                showPopup(
                                        res?.message || (nextOpen ? "Cafe is now Open." : "Cafe is now Closed."),
                                        "success"
                                );
                        } else {
                                showPopup(res?.message || "Unable to change shop status.");
                        }
                } catch (err) {
                        console.error("ToggleShopStatus error:", err);
                        showPopup("Server error while updating shop status.");
                } finally {
                        setTogglingShop(false);
                }
        };

        const isDirty =
                JSON.stringify(stripRuntimeFields(settings)) !==
                JSON.stringify(stripRuntimeFields(savedSettings));

        const updateField = (field, value) => {
                if (!canUpdateActiveTab) return;
                setSettings((prev) => ({ ...prev, [field]: value }));
        };

        const toggleField = (field) => {
                if (!canUpdateActiveTab) return;
                setSettings((prev) => ({ ...prev, [field]: !prev[field] }));
        };

        const toggleOpenDay = (dayCode) => {
                if (!canUpdateActiveTab) return;
                setSettings((prev) => {
                        const current = Array.isArray(prev.openDays) ? prev.openDays : [];
                        const exists = current.includes(dayCode);
                        const nextSet = new Set(current);
                        if (exists) nextSet.delete(dayCode);
                        else nextSet.add(dayCode);
                        const ordered = DAYS_OF_WEEK.map((d) => d.code).filter((c) => nextSet.has(c));
                        return { ...prev, openDays: ordered };
                });
        };

        const setOpenDaysPreset = (days) => {
                if (!canUpdateActiveTab) return;
                setSettings((prev) => ({ ...prev, openDays: days }));
        };

        const addBreak = (preset = null) => {
                if (!canUpdateActiveTab) return;
                setSettings((prev) => ({
                        ...prev,
                        breaks: [
                                ...(Array.isArray(prev.breaks) ? prev.breaks : []),
                                {
                                        label: preset?.label || "",
                                        startTime: preset?.startTime || "16:00",
                                        endTime: preset?.endTime || "16:30",
                                        isActive: true
                                }
                        ]
                }));
        };

        const updateBreakField = (index, patch) => {
                if (!canUpdateActiveTab) return;
                setSettings((prev) => {
                        const next = [...(Array.isArray(prev.breaks) ? prev.breaks : [])];
                        next[index] = { ...next[index], ...patch };
                        return { ...prev, breaks: next };
                });
        };

        const removeBreak = (index) => {
                if (!canUpdateActiveTab) return;
                setSettings((prev) => ({
                        ...prev,
                        breaks: (Array.isArray(prev.breaks) ? prev.breaks : []).filter((_, i) => i !== index)
                }));
        };

        const handleReset = () => {
                setSettings(savedSettings);
                showPopup("Unsaved changes discarded", "info");
        };

        const handleSave = async () => {
                if (!canUpdateActiveTab) {
                        showPopup("You don't have update permission for this tab.");
                        return;
                }
                if (settings.upiId && !settings.upiId.includes("@")) {
                        setActiveTab("payments");
                        showPopup("Please enter a valid UPI ID (e.g. name@bank)");
                        return;
                }
                if (settings.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.email)) {
                        setActiveTab("operations");
                        showPopup("Please enter a valid email address");
                        return;
                }

                const breaksList = Array.isArray(settings.breaks) ? settings.breaks : [];
                for (let i = 0; i < breaksList.length; i++) {
                        const brk = breaksList[i];
                        const label = String(brk?.label || "").trim();
                        if (!label) {
                                setActiveTab("operations");
                                showPopup(`Please enter a name for Break #${i + 1} (e.g. Tea Break, Lunch Break).`);
                                return;
                        }
                        if (!brk?.startTime || !brk?.endTime || brk.startTime === brk.endTime) {
                                setActiveTab("operations");
                                showPopup(`"${label}" start time and end time cannot be the same.`);
                                return;
                        }
                }

                setSaving(true);
                try {
                        const payload = stripRuntimeFields(settings);
                        const res = await API.UpdateSettings({
                                ...payload,
                                openDays: Array.isArray(settings.openDays) ? settings.openDays : [],
                                breaks: breaksList.map((b) => ({
                                        label: String(b.label || "").trim(),
                                        startTime: b.startTime,
                                        endTime: b.endTime,
                                        isActive: b.isActive !== false
                                })),
                                dineInTax: Number(settings.dineInTax || 0),
                                takeAwayTax: Number(settings.takeAwayTax || 0),
                                serviceChargePercent: Number(settings.serviceChargePercent || 0),
                                maxTipAmount: Number(settings.maxTipAmount || 0)
                        });

                        if (res?.status === 200 && res?.data) {
                                const merged = {
                                        ...DEFAULT_SETTINGS,
                                        ...res.data,
                                        openDays: Array.isArray(res.data.openDays)
                                                ? res.data.openDays
                                                : DEFAULT_SETTINGS.openDays,
                                        breaks: Array.isArray(res.data.breaks)
                                                ? res.data.breaks
                                                : []
                                };
                                setSettings(merged);
                                setSavedSettings(merged);
                                window.dispatchEvent(new CustomEvent("cafeSettingsUpdated", { detail: merged }));
                                showPopup("Settings saved successfully!", "success");
                        } else {
                                showPopup(res?.message || "Failed to save settings");
                        }
                } catch (err) {
                        console.error("Save settings error:", err);
                        showPopup("Server error while saving settings");
                } finally {
                        setSaving(false);
                }
        };

        return (
                <div className="settings-page user-not-select">
                        <Navbar />
                        {Method.renderPopup(popup, () => Method.hidePopup(setPopup, popupTimer))}

                        <main className="settings-shell">
                                <header className="settings-hero">
                                        <div className="settings-hero-left">
                                                <div className="settings-hero-icon">
                                                        <span className="material-symbols-outlined">settings</span>
                                                </div>
                                                <div style={{ textAlign: "left" }}>
                                                        <h1 className="settings-title">Cafe Settings</h1>
                                                        <p className="settings-subtitle">
                                                                Manage operations, tax &amp; tip rules, and payment configurations.
                                                        </p>
                                                </div>
                                        </div>
                                        <div className={`settings-status-pill ${liveCafeStatus.isOpen ? "open" : "closed"}`}>
                                                <span className="settings-status-dot" />
                                                <span>{liveCafeStatus.label}</span>
                                        </div>
                                </header>

                                {allowedTabs.length === 0 ? (
                                        <section className="settings-card" style={{ textAlign: "center", alignItems: "center", padding: "48px 24px" }}>
                                                <div className="settings-hero-icon">
                                                        <span className="material-symbols-outlined">lock</span>
                                                </div>
                                                <h3 style={{ margin: "6px 0 0", color: "var(--theme-color)" }}>Access Restricted</h3>
                                                <p className="settings-subtitle" style={{ margin: 0 }}>
                                                        You don&apos;t have permission to view any Settings tabs. Contact an administrator to request access.
                                                </p>
                                                <button type="button" className="main-btn" onClick={() => navigate("/dashboard")}>
                                                        Back to Dashboard
                                                </button>
                                        </section>
                                ) : (
                                        <>
                                                {allowedTabs.length > 1 && (
                                                        <nav className="settings-tabs" aria-label="Settings sections">
                                                                {allowedTabs.map((tab) => (
                                                                        <button
                                                                                key={tab.id}
                                                                                type="button"
                                                                                className={`settings-tab-btn ${activeTab === tab.id ? "active" : ""}`}
                                                                                onClick={() => setActiveTab(tab.id)}
                                                                        >
                                                                                <span className="material-symbols-outlined">{tab.icon}</span>
                                                                                <span>{tab.label}</span>
                                                                        </button>
                                                                ))}
                                                        </nav>
                                                )}

                                                {loading ? (
                                                        <div className="settings-loader-wrap">
                                                                {Method.showLoader()}
                                                        </div>
                                                ) : (
                                                        <>
                                                                {activeTab === "operations" && (
                                                                        <div className="settings-grid">
                                                                                <section className="settings-card">
                                                                                        <div className="settings-card-head">
                                                                                                <div className="settings-card-icon">
                                                                                                        <span className="material-symbols-outlined">schedule</span>
                                                                                                </div>
                                                                                                <div>
                                                                                                        <h3>Operating Status</h3>
                                                                                                        <p>Control cafe availability and hours</p>
                                                                                                </div>
                                                                                        </div>

                                                                                        <ToggleRow
                                                                                                title="Shop Open"
                                                                                                badge={shopToggleBadge}
                                                                                                desc={shopToggleDesc}
                                                                                                checked={liveCafeStatus.isOpen}
                                                                                                disabled={!canToggleShop}
                                                                                                onToggle={handleShopStatusToggle}
                                                                                        />

                                                                                        <div className={`settings-form-grid ${!canUpdateActiveTab ? "settings-readonly-section" : ""}`}>
                                                                                                <div className="settings-field full">
                                                                                                        <CustomTimeRangePicker
                                                                                                                startTime={settings.openingTime}
                                                                                                                endTime={settings.closingTime}
                                                                                                                startLabel="Opening Time"
                                                                                                                endLabel="Closing Time"
                                                                                                                onChange={({ startTime, endTime }) => {
                                                                                                                        if (!canUpdateActiveTab) return;
                                                                                                                        setSettings((prev) => ({
                                                                                                                                ...prev,
                                                                                                                                openingTime: startTime,
                                                                                                                                closingTime: endTime
                                                                                                                        }));
                                                                                                                }}
                                                                                                        />
                                                                                                </div>
                                                                                                <div className="settings-field full">
                                                                                                        <div className="settings-days-head">
                                                                                                                <label>Open Days ({(settings.openDays || []).length}/7)</label>
                                                                                                                <div className="settings-days-presets">
                                                                                                                        <button
                                                                                                                                type="button"
                                                                                                                                className="settings-link-btn"
                                                                                                                                onClick={() => setOpenDaysPreset(DAYS_OF_WEEK.map((d) => d.code))}
                                                                                                                        >
                                                                                                                                All Days
                                                                                                                        </button>
                                                                                                                        <button
                                                                                                                                type="button"
                                                                                                                                className="settings-link-btn"
                                                                                                                                onClick={() => setOpenDaysPreset(["Mon", "Tue", "Wed", "Thu", "Fri"])}
                                                                                                                        >
                                                                                                                                Weekdays
                                                                                                                        </button>
                                                                                                                        <button
                                                                                                                                type="button"
                                                                                                                                className="settings-link-btn"
                                                                                                                                onClick={() => setOpenDaysPreset([])}
                                                                                                                        >
                                                                                                                                Clear
                                                                                                                        </button>
                                                                                                                </div>
                                                                                                        </div>
                                                                                                        <div className="settings-days-grid" role="group" aria-label="Cafe open days">
                                                                                                                {DAYS_OF_WEEK.map((day) => {
                                                                                                                        const isSelected = (settings.openDays || []).includes(day.code);
                                                                                                                        return (
                                                                                                                                <button
                                                                                                                                        key={day.code}
                                                                                                                                        type="button"
                                                                                                                                        aria-pressed={isSelected}
                                                                                                                                        className={`settings-day-chip ${isSelected ? "active" : ""}`}
                                                                                                                                        onClick={() => toggleOpenDay(day.code)}
                                                                                                                                >
                                                                                                                                        {day.label}
                                                                                                                                </button>
                                                                                                                        );
                                                                                                                })}
                                                                                                        </div>
                                                                                                        {(settings.openDays || []).length === 0 && (
                                                                                                                <span className="settings-days-warn">
                                                                                                                        No days selected — cafe will stay closed every day.
                                                                                                                </span>
                                                                                                        )}
                                                                                                </div>
                                                                                                <div className="settings-field full">
                                                                                                        <label htmlFor="closedMessage">Closed Banner Message</label>
                                                                                                        <textarea
                                                                                                                id="closedMessage"
                                                                                                                className="settings-textarea"
                                                                                                                placeholder="Message shown when cafe is closed..."
                                                                                                                value={settings.closedMessage || ""}
                                                                                                                onChange={(e) => updateField("closedMessage", e.target.value)}
                                                                                                        />
                                                                                                </div>
                                                                                        </div>
                                                                                </section>

                                                                                <section className={`settings-card ${!canUpdateActiveTab ? "settings-readonly-section" : ""}`}>
                                                                                        <div className="settings-card-head">
                                                                                                <div className="settings-card-icon">
                                                                                                        <span className="material-symbols-outlined">room_service</span>
                                                                                                </div>
                                                                                                <div>
                                                                                                        <h3>Service Availability</h3>
                                                                                                        <p>Enable or pause customer ordering modes</p>
                                                                                                </div>
                                                                                        </div>

                                                                                        <div className="settings-toggle-list">
                                                                                                <ToggleRow
                                                                                                        title="Dine-In Ordering"
                                                                                                        desc="Allow customers to select tables and order inside."
                                                                                                        checked={settings.enableDineIn}
                                                                                                        onToggle={() => toggleField("enableDineIn")}
                                                                                                />
                                                                                                <ToggleRow
                                                                                                        title="Take-Away Ordering"
                                                                                                        desc="Allow pickup orders through the customer portal."
                                                                                                        checked={settings.enableTakeAway}
                                                                                                        onToggle={() => toggleField("enableTakeAway")}
                                                                                                />
                                                                                                <ToggleRow
                                                                                                        title="Table Reservations"
                                                                                                        desc="Allow advance table reservation requests."
                                                                                                        checked={settings.enableReservations}
                                                                                                        onToggle={() => toggleField("enableReservations")}
                                                                                                />
                                                                                        </div>
                                                                                </section>

                                                                                <section className={`settings-card full-span settings-breaks-card ${!canUpdateActiveTab ? "settings-readonly-section" : ""}`}>
                                                                                        <div className="settings-card-head settings-card-head-between">
                                                                                                <div className="settings-card-head-left">
                                                                                                        <div className="settings-card-icon">
                                                                                                                <span className="material-symbols-outlined">coffee</span>
                                                                                                        </div>
                                                                                                        <div>
                                                                                                                <h3>Daily Breaks</h3>
                                                                                                                <p>Add multiple breaks (e.g. Tea Break, Lunch Break) when ordering pauses automatically</p>
                                                                                                        </div>
                                                                                                </div>
                                                                                                <button
                                                                                                        type="button"
                                                                                                        className="main-btn settings-add-break-btn"
                                                                                                        onClick={() => addBreak()}
                                                                                                >
                                                                                                        <span className="material-symbols-outlined">add</span>
                                                                                                        <span>Add Break</span>
                                                                                                </button>
                                                                                        </div>

                                                                                        {(settings.breaks || []).length === 0 ? (
                                                                                                <div className="settings-breaks-empty">
                                                                                                        <span className="material-symbols-outlined">schedule</span>
                                                                                                        <span>No breaks configured. Ordering stays open throughout your working hours.</span>
                                                                                                        {/*                                                                                         <div className="settings-break-presets">
                                                                                                {BREAK_PRESETS.map((preset) => (
                                                                                                        <button
                                                                                                                key={preset.label}
                                                                                                                type="button"
                                                                                                                className="main-btn settings-preset-btn"
                                                                                                                onClick={() => addBreak(preset)}
                                                                                                        >
                                                                                                                + {preset.label}
                                                                                                        </button>
                                                                                                ))}
                                                                                        </div> */}
                                                                                                </div>
                                                                                        ) : (
                                                                                                <div className="settings-breaks-list">
                                                                                                        {(settings.breaks || []).map((brk, idx) => (
                                                                                                                <div
                                                                                                                        key={idx}
                                                                                                                        className={`settings-break-item ${brk.isActive === false ? "inactive" : ""}`}
                                                                                                                >
                                                                                                                        <div className="settings-break-top">
                                                                                                                                <div className="settings-field settings-break-name">
                                                                                                                                        <label htmlFor={`break-label-${idx}`}>Break Name</label>
                                                                                                                                        <input
                                                                                                                                                id={`break-label-${idx}`}
                                                                                                                                                type="text"
                                                                                                                                                className="settings-input"
                                                                                                                                                placeholder="e.g. Tea Break, Lunch Break"
                                                                                                                                                value={brk.label || ""}
                                                                                                                                                onChange={(e) => updateBreakField(idx, { label: e.target.value })}
                                                                                                                                        />
                                                                                                                                </div>
                                                                                                                                <div className="settings-break-actions">
                                                                                                                                        <div className="settings-break-status">
                                                                                                                                                <span className="settings-break-status-label">
                                                                                                                                                        {brk.isActive === false ? "Paused" : "Active"}
                                                                                                                                                </span>
                                                                                                                                                <button
                                                                                                                                                        type="button"
                                                                                                                                                        role="switch"
                                                                                                                                                        aria-checked={brk.isActive !== false}
                                                                                                                                                        aria-label={`Toggle ${brk.label || `Break ${idx + 1}`}`}
                                                                                                                                                        className={`settings-switch ${brk.isActive !== false ? "on" : ""}`}
                                                                                                                                                        onClick={() => updateBreakField(idx, { isActive: brk.isActive === false })}
                                                                                                                                                >
                                                                                                                                                        <span className="settings-switch-thumb" />
                                                                                                                                                </button>
                                                                                                                                        </div>
                                                                                                                                        <button
                                                                                                                                                type="button"
                                                                                                                                                className="main-cancle-btn settings-remove-break-btn"
                                                                                                                                                onClick={() => removeBreak(idx)}
                                                                                                                                                aria-label={`Remove ${brk.label || `Break ${idx + 1}`}`}
                                                                                                                                        >
                                                                                                                                                <span className="material-symbols-outlined">delete</span>
                                                                                                                                                <span>Remove</span>
                                                                                                                                        </button>
                                                                                                                                </div>
                                                                                                                        </div>
                                                                                                                        <CustomTimeRangePicker
                                                                                                                                startTime={brk.startTime}
                                                                                                                                endTime={brk.endTime}
                                                                                                                                startLabel="Start Time"
                                                                                                                                endLabel="End Time"
                                                                                                                                showIcons={false}
                                                                                                                                onChange={({ startTime, endTime }) =>
                                                                                                                                        updateBreakField(idx, { startTime, endTime })
                                                                                                                                }
                                                                                                                        />
                                                                                                                </div>
                                                                                                        ))}
                                                                                                </div>
                                                                                        )}
                                                                                </section>

                                                                                <section className={`settings-card full-span ${!canUpdateActiveTab ? "settings-readonly-section" : ""}`}>
                                                                                        <div className="settings-card-head">
                                                                                                <div className="settings-card-icon">
                                                                                                        <span className="material-symbols-outlined">badge</span>
                                                                                                </div>
                                                                                                <div>
                                                                                                        <h3>Cafe Profile &amp; Contact</h3>
                                                                                                        <p>Displayed on bills, receipts, and customer details</p>
                                                                                                </div>
                                                                                        </div>

                                                                                        <div className="settings-form-grid">
                                                                                                <div className="settings-field">
                                                                                                        <label htmlFor="cafeName">Cafe Name</label>
                                                                                                        <input
                                                                                                                id="cafeName"
                                                                                                                type="text"
                                                                                                                className="settings-input"
                                                                                                                value={settings.cafeName || ""}
                                                                                                                onChange={(e) => updateField("cafeName", e.target.value)}
                                                                                                        />
                                                                                                </div>
                                                                                                <div className="settings-field">
                                                                                                        <label htmlFor="tagline">Tagline</label>
                                                                                                        <input
                                                                                                                id="tagline"
                                                                                                                type="text"
                                                                                                                className="settings-input"
                                                                                                                value={settings.tagline || ""}
                                                                                                                onChange={(e) => updateField("tagline", e.target.value)}
                                                                                                        />
                                                                                                </div>
                                                                                                <div className="settings-field">
                                                                                                        <label htmlFor="phone">Phone Number</label>
                                                                                                        <input
                                                                                                                id="phone"
                                                                                                                type="text"
                                                                                                                className="settings-input"
                                                                                                                placeholder="+91 98765 43210"
                                                                                                                value={settings.phone || ""}
                                                                                                                onChange={(e) => updateField("phone", e.target.value)}
                                                                                                        />
                                                                                                </div>
                                                                                                <div className="settings-field">
                                                                                                        <label htmlFor="email">Contact Email</label>
                                                                                                        <input
                                                                                                                id="email"
                                                                                                                type="email"
                                                                                                                className="settings-input"
                                                                                                                placeholder="hello@moonlightcafe.com"
                                                                                                                value={settings.email || ""}
                                                                                                                onChange={(e) => updateField("email", e.target.value)}
                                                                                                        />
                                                                                                </div>
                                                                                                <div className="settings-field">
                                                                                                        <label htmlFor="gstin">GSTIN Number</label>
                                                                                                        <input
                                                                                                                id="gstin"
                                                                                                                type="text"
                                                                                                                className="settings-input"
                                                                                                                placeholder="24ABCDE1234F1Z5"
                                                                                                                value={settings.gstin || ""}
                                                                                                                onChange={(e) => updateField("gstin", e.target.value.toUpperCase())}
                                                                                                        />
                                                                                                </div>
                                                                                                <div className="settings-field">
                                                                                                        <label htmlFor="address">Address</label>
                                                                                                        <input
                                                                                                                id="address"
                                                                                                                type="text"
                                                                                                                className="settings-input"
                                                                                                                placeholder="Street, City, State"
                                                                                                                value={settings.address || ""}
                                                                                                                onChange={(e) => updateField("address", e.target.value)}
                                                                                                        />
                                                                                                </div>
                                                                                        </div>
                                                                                </section>
                                                                        </div>
                                                                )}

                                                                {activeTab === "tax" && (
                                                                        <div className={`settings-grid ${!canUpdateActiveTab ? "settings-readonly-section" : ""}`}>
                                                                                <section className="settings-card">
                                                                                        <div className="settings-card-head">
                                                                                                <div className="settings-card-icon">
                                                                                                        <span className="material-symbols-outlined">percent</span>
                                                                                                </div>
                                                                                                <div>
                                                                                                        <h3>Tax &amp; GST Configuration</h3>
                                                                                                        <p>Rates applied to Dine-In and Take-Away bills</p>
                                                                                                </div>
                                                                                        </div>

                                                                                        <ToggleRow
                                                                                                title="Enable Tax / GST"
                                                                                                desc="Include GST breakdown on customer billing summaries."
                                                                                                checked={settings.allowTax}
                                                                                                onToggle={() => toggleField("allowTax")}
                                                                                        />

                                                                                        <div className="settings-form-grid">
                                                                                                <div className="settings-field">
                                                                                                        <label htmlFor="dineInTax">Dine-In GST (%)</label>
                                                                                                        <div className="settings-input-affix suffix">
                                                                                                                <input
                                                                                                                        id="dineInTax"
                                                                                                                        type="number"
                                                                                                                        min="0"
                                                                                                                        max="100"
                                                                                                                        step="0.5"
                                                                                                                        className="settings-input"
                                                                                                                        disabled={!settings.allowTax}
                                                                                                                        value={settings.dineInTax}
                                                                                                                        onChange={(e) => updateField("dineInTax", e.target.value)}
                                                                                                                />
                                                                                                                <span className="affix">%</span>
                                                                                                        </div>
                                                                                                </div>
                                                                                                <div className="settings-field">
                                                                                                        <label htmlFor="takeAwayTax">Take-Away GST (%)</label>
                                                                                                        <div className="settings-input-affix suffix">
                                                                                                                <input
                                                                                                                        id="takeAwayTax"
                                                                                                                        type="number"
                                                                                                                        min="0"
                                                                                                                        max="100"
                                                                                                                        step="0.5"
                                                                                                                        className="settings-input"
                                                                                                                        disabled={!settings.allowTax}
                                                                                                                        value={settings.takeAwayTax}
                                                                                                                        onChange={(e) => updateField("takeAwayTax", e.target.value)}
                                                                                                                />
                                                                                                                <span className="affix">%</span>
                                                                                                        </div>
                                                                                                </div>
                                                                                        </div>

                                                                                        <ToggleRow
                                                                                                title="Enable Service Charge"
                                                                                                desc="Add an optional percentage service charge to bills."
                                                                                                checked={settings.enableServiceCharge}
                                                                                                onToggle={() => toggleField("enableServiceCharge")}
                                                                                        />

                                                                                        <div className="settings-field">
                                                                                                <label htmlFor="serviceChargePercent">Service Charge (%)</label>
                                                                                                <div className="settings-input-affix suffix">
                                                                                                        <input
                                                                                                                id="serviceChargePercent"
                                                                                                                type="number"
                                                                                                                min="0"
                                                                                                                max="100"
                                                                                                                step="0.5"
                                                                                                                className="settings-input"
                                                                                                                disabled={!settings.enableServiceCharge}
                                                                                                                value={settings.serviceChargePercent}
                                                                                                                onChange={(e) => updateField("serviceChargePercent", e.target.value)}
                                                                                                        />
                                                                                                        <span className="affix">%</span>
                                                                                                </div>
                                                                                        </div>
                                                                                </section>

                                                                                <section className="settings-card">
                                                                                        <div className="settings-card-head">
                                                                                                <div className="settings-card-icon">
                                                                                                        <span className="material-symbols-outlined">volunteer_activism</span>
                                                                                                </div>
                                                                                                <div>
                                                                                                        <h3>Tips &amp; Receipt Formatting</h3>
                                                                                                        <p>Customer tip limits and printed bill details</p>
                                                                                                </div>
                                                                                        </div>

                                                                                        <ToggleRow
                                                                                                title="Allow Customer Tips"
                                                                                                desc='Show the "Add a Tip?" toggle on the billing screen.'
                                                                                                checked={settings.enableTip}
                                                                                                onToggle={() => toggleField("enableTip")}
                                                                                        />

                                                                                        <div className="settings-field">
                                                                                                <label htmlFor="maxTipAmount">Max Tip Amount (₹)</label>
                                                                                                <div className="settings-input-affix prefix">
                                                                                                        <span className="affix">₹</span>
                                                                                                        <input
                                                                                                                id="maxTipAmount"
                                                                                                                type="number"
                                                                                                                min="0"
                                                                                                                max="100000"
                                                                                                                className="settings-input"
                                                                                                                disabled={!settings.enableTip}
                                                                                                                value={settings.maxTipAmount}
                                                                                                                onChange={(e) => updateField("maxTipAmount", e.target.value)}
                                                                                                        />
                                                                                                </div>
                                                                                        </div>

                                                                                        <div className="settings-field">
                                                                                                <label htmlFor="invoicePrefix">Invoice Prefix</label>
                                                                                                <input
                                                                                                        id="invoicePrefix"
                                                                                                        type="text"
                                                                                                        className="settings-input"
                                                                                                        placeholder="MC-"
                                                                                                        value={settings.invoicePrefix || ""}
                                                                                                        onChange={(e) => updateField("invoicePrefix", e.target.value)}
                                                                                                />
                                                                                        </div>

                                                                                        <div className="settings-field">
                                                                                                <label htmlFor="receiptFooter">Receipt Footer Note</label>
                                                                                                <textarea
                                                                                                        id="receiptFooter"
                                                                                                        className="settings-textarea"
                                                                                                        placeholder="Thank you for visiting!"
                                                                                                        value={settings.receiptFooter || ""}
                                                                                                        onChange={(e) => updateField("receiptFooter", e.target.value)}
                                                                                                />
                                                                                        </div>
                                                                                </section>
                                                                        </div>
                                                                )}

                                                                {activeTab === "payments" && (
                                                                        <div className={`settings-grid ${!canUpdateActiveTab ? "settings-readonly-section" : ""}`}>
                                                                                <section className="settings-card">
                                                                                        <div className="settings-card-head">
                                                                                                <div className="settings-card-icon">
                                                                                                        <span className="material-symbols-outlined">qr_code_2</span>
                                                                                                </div>
                                                                                                <div>
                                                                                                        <h3>UPI Configuration</h3>
                                                                                                        <p>Used when generating QR payment links</p>
                                                                                                </div>
                                                                                        </div>

                                                                                        <div className="settings-field">
                                                                                                <label htmlFor="upiId">UPI ID</label>
                                                                                                <input
                                                                                                        id="upiId"
                                                                                                        type="text"
                                                                                                        className="settings-input"
                                                                                                        placeholder="name@bank"
                                                                                                        value={settings.upiId || ""}
                                                                                                        onChange={(e) => updateField("upiId", e.target.value)}
                                                                                                />
                                                                                        </div>

                                                                                        <div className="settings-field">
                                                                                                <label htmlFor="upiPayeeName">Payee Display Name</label>
                                                                                                <input
                                                                                                        id="upiPayeeName"
                                                                                                        type="text"
                                                                                                        className="settings-input"
                                                                                                        placeholder="Moonlight Cafe"
                                                                                                        value={settings.upiPayeeName || ""}
                                                                                                        onChange={(e) => updateField("upiPayeeName", e.target.value)}
                                                                                                />
                                                                                        </div>

                                                                                        <ToggleRow
                                                                                                title="Require Cashier Approval"
                                                                                                desc="Keep Cash/UPI bills in pending verification until approved."
                                                                                                checked={settings.requireCashierApproval}
                                                                                                onToggle={() => toggleField("requireCashierApproval")}
                                                                                        />

                                                                                        <div className="settings-note-box">
                                                                                                <span className="material-symbols-outlined">shield</span>
                                                                                                <span>
                                                                                                        Razorpay secret keys stay stored securely on the backend <code>.env</code> and are never exposed or edited from the admin UI.
                                                                                                </span>
                                                                                        </div>
                                                                                </section>

                                                                                <section className="settings-card">
                                                                                        <div className="settings-card-head">
                                                                                                <div className="settings-card-icon">
                                                                                                        <span className="material-symbols-outlined">credit_card</span>
                                                                                                </div>
                                                                                                <div>
                                                                                                        <h3>Accepted Payment Methods</h3>
                                                                                                        <p>Control methods separately by order type</p>
                                                                                                </div>
                                                                                        </div>

                                                                                        <div className="settings-toggle-list">
                                                                                                <ToggleRow
                                                                                                        title="Dine-In · Cash"
                                                                                                        desc="Allow paying Dine-In bills with cash."
                                                                                                        checked={settings.enableCashDineIn}
                                                                                                        onToggle={() => toggleField("enableCashDineIn")}
                                                                                                />
                                                                                                <ToggleRow
                                                                                                        title="Dine-In · UPI QR"
                                                                                                        desc="Allow paying Dine-In bills via UPI."
                                                                                                        checked={settings.enableUpiDineIn}
                                                                                                        onToggle={() => toggleField("enableUpiDineIn")}
                                                                                                />
                                                                                                <ToggleRow
                                                                                                        title="Dine-In · Online (Razorpay)"
                                                                                                        desc="Allow online card/wallet payments for Dine-In."
                                                                                                        checked={settings.enableOnlineDineIn}
                                                                                                        onToggle={() => toggleField("enableOnlineDineIn")}
                                                                                                />
                                                                                                <ToggleRow
                                                                                                        title="Take-Away · Cash"
                                                                                                        desc="Allow paying Take-Away orders at pickup."
                                                                                                        checked={settings.enableCashTakeAway}
                                                                                                        onToggle={() => toggleField("enableCashTakeAway")}
                                                                                                />
                                                                                                <ToggleRow
                                                                                                        title="Take-Away · UPI QR"
                                                                                                        desc="Allow paying Take-Away orders via UPI."
                                                                                                        checked={settings.enableUpiTakeAway}
                                                                                                        onToggle={() => toggleField("enableUpiTakeAway")}
                                                                                                />
                                                                                                <ToggleRow
                                                                                                        title="Take-Away · Online (Razorpay)"
                                                                                                        desc="Allow online payments for Take-Away."
                                                                                                        checked={settings.enableOnlineTakeAway}
                                                                                                        onToggle={() => toggleField("enableOnlineTakeAway")}
                                                                                                />
                                                                                        </div>
                                                                                </section>
                                                                        </div>
                                                                )}

                                                                <div className="settings-save-bar">
                                                                        <span className={`settings-dirty-label ${isDirty ? "dirty" : ""}`}>
                                                                                <span className="material-symbols-outlined">
                                                                                        {!canUpdateActiveTab ? "visibility" : isDirty ? "edit_note" : "check_circle"}
                                                                                </span>
                                                                                {!canUpdateActiveTab
                                                                                        ? "Read-only access for this tab"
                                                                                        : isDirty
                                                                                                ? "You have unsaved changes"
                                                                                                : "All settings are up to date"}
                                                                        </span>

                                                                        <div className="settings-save-actions">
                                                                                <button
                                                                                        type="button"
                                                                                        className="main-cancle-btn"
                                                                                        disabled={!isDirty || saving || !canUpdateActiveTab}
                                                                                        onClick={handleReset}
                                                                                >
                                                                                        Reset
                                                                                </button>
                                                                                <button
                                                                                        type="button"
                                                                                        className="main-btn"
                                                                                        disabled={!isDirty || saving || !canUpdateActiveTab}
                                                                                        onClick={handleSave}
                                                                                >
                                                                                        {saving ? "Saving..." : "Save Changes"}
                                                                                </button>
                                                                        </div>
                                                                </div>
                                                        </>
                                                )}
                                        </>
                                )}
                        </main>
                </div>
        );
}
