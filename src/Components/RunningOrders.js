import React, { useCallback, useEffect, useRef, useState } from "react";
import { Navbar, Method, API } from "../config/Init.js";
import "./RunningOrders.css";

const SERVICE_FILTERS = [
        { value: "", label: "All", icon: "apps" },
        { value: 1, label: "Dine-In", icon: "table_restaurant" },
        { value: 2, label: "Take-Away", icon: "takeout_dining" }
];

const formatElapsed = (dateInput, nowMs) => {
        if (!dateInput) return "";
        const ts = new Date(dateInput).getTime();
        if (Number.isNaN(ts)) return "";
        const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
        if (diffSec < 60) return "Just now";
        const diffMin = Math.floor(diffSec / 60);
        if (diffMin < 60) return `${diffMin}m ago`;
        const hrs = Math.floor(diffMin / 60);
        const mins = diffMin % 60;
        return mins > 0 ? `${hrs}h ${mins}m ago` : `${hrs}h ago`;
};

const getInitials = (name = "") => {
        const parts = String(name).trim().split(/\s+/).filter(Boolean);
        if (parts.length === 0) return "G";
        if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
        return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
};

export default function RunningOrders() {
        const [orders, setOrders] = useState([]);
        const [summary, setSummary] = useState({
                totalRunning: 0,
                dineInCount: 0,
                takeAwayCount: 0,
                totalAmount: 0,
                assignedCount: 0,
                unassignedCount: 0
        });
        const [serviceFilter, setServiceFilter] = useState("");
        const [searchText, setSearchText] = useState("");
        const [loading, setLoading] = useState(true);
        const [refreshing, setRefreshing] = useState(false);
        const [lastUpdated, setLastUpdated] = useState(null);
        const [nowMs, setNowMs] = useState(() => Date.now());
        const [popup, setPopup] = useState({ message: "", type: "", visible: false, key: 0 });
        const popupTimer = useRef(null);
        const isFirstLoad = useRef(true);

        const showPopup = useCallback((message, type = "error") => {
                Method.showPopup(setPopup, popupTimer, message, type);
        }, []);

        const fetchRunningOrders = useCallback(
                async ({ silent = false, svc = serviceFilter, q = searchText } = {}) => {
                        if (silent) setRefreshing(true);
                        else if (isFirstLoad.current) setLoading(true);
                        else setRefreshing(true);

                        try {
                                const payload = {};
                                if (svc === 1 || svc === 2) payload.servicetype = svc;
                                if (q && q.trim()) payload.searchtext = q.trim();

                                const res = await API.ListRunningOrders(payload);
                                if (res?.status === 200) {
                                        setOrders(Array.isArray(res.data) ? res.data : []);
                                        if (res.summary) setSummary(res.summary);
                                        setLastUpdated(new Date());
                                } else if (!silent) {
                                        showPopup(res?.message || "Failed to load running orders");
                                }
                        } catch (err) {
                                console.error("RunningOrders fetch error:", err);
                                if (!silent) showPopup("Server error while loading running orders");
                        } finally {
                                setLoading(false);
                                setRefreshing(false);
                                isFirstLoad.current = false;
                        }
                },
                [serviceFilter, searchText, showPopup]
        );

        useEffect(() => {
                const timer = setTimeout(() => {
                        fetchRunningOrders({ svc: serviceFilter, q: searchText });
                }, searchText ? 350 : 0);
                return () => clearTimeout(timer);
        }, [serviceFilter, searchText, fetchRunningOrders]);

        useEffect(() => {
                const pollId = setInterval(() => {
                        fetchRunningOrders({ silent: true, svc: serviceFilter, q: searchText });
                }, 15000);
                const tickId = setInterval(() => setNowMs(Date.now()), 30000);
                return () => {
                        clearInterval(pollId);
                        clearInterval(tickId);
                };
        }, [serviceFilter, searchText, fetchRunningOrders]);

        return (
                <div className="running-orders-page user-not-select">
                        <Navbar />
                        {Method.renderPopup(popup, () => Method.hidePopup(setPopup, popupTimer))}

                        <main className="running-orders-shell">
                                <header className="ro-hero">
                                        <div className="ro-hero-left">
                                                <div className="ro-hero-icon">
                                                        <span className="material-symbols-outlined">pending_actions</span>
                                                </div>
                                                <div className="ro-hero-copy">
                                                        <div className="ro-title-row">
                                                                <h1>Running Orders</h1>
                                                                <span className="ro-live-pill">
                                                                        <span className="ro-live-dot" />
                                                                        LIVE
                                                                </span>
                                                        </div>
                                                        <p>
                                                                Active kitchen orders placed by customers and their assigned Chef &amp; Waiter.
                                                                {lastUpdated ? ` · Updated ${lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : ""}
                                                        </p>
                                                </div>
                                        </div>

                                        <button
                                                type="button"
                                                className="main-btn ro-refresh-btn"
                                                disabled={refreshing}
                                                onClick={() => fetchRunningOrders({ silent: false })}
                                        >
                                                <span className={`material-symbols-outlined ${refreshing ? "ro-spin" : ""}`}>refresh</span>
                                                <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
                                        </button>
                                </header>

                                <section className="ro-stats-grid">
                                        <div className="ro-stat-card">
                                                <div className="ro-stat-icon">
                                                        <span className="material-symbols-outlined">skillet</span>
                                                </div>
                                                <div className="ro-stat-info">
                                                        <span className="ro-stat-label">Running Orders</span>
                                                        <strong className="ro-stat-val">{summary.totalRunning}</strong>
                                                </div>
                                        </div>
                                        <div className="ro-stat-card">
                                                <div className="ro-stat-icon">
                                                        <span className="material-symbols-outlined">table_restaurant</span>
                                                </div>
                                                <div className="ro-stat-info">
                                                        <span className="ro-stat-label">Dine-In</span>
                                                        <strong className="ro-stat-val">{summary.dineInCount}</strong>
                                                </div>
                                        </div>
                                        <div className="ro-stat-card">
                                                <div className="ro-stat-icon">
                                                        <span className="material-symbols-outlined">takeout_dining</span>
                                                </div>
                                                <div className="ro-stat-info">
                                                        <span className="ro-stat-label">Take-Away</span>
                                                        <strong className="ro-stat-val">{summary.takeAwayCount}</strong>
                                                </div>
                                        </div>
                                        <div className="ro-stat-card">
                                                <div className="ro-stat-icon">
                                                        <span className="material-symbols-outlined">currency_rupee</span>
                                                </div>
                                                <div className="ro-stat-info">
                                                        <span className="ro-stat-label">Active Value</span>
                                                        <strong className="ro-stat-val">₹{Number(summary.totalAmount || 0).toFixed(2)}</strong>
                                                </div>
                                        </div>
                                </section>

                                <section className="ro-toolbar">
                                        <div className="ro-filter-pills" role="tablist" aria-label="Filter by order type">
                                                {SERVICE_FILTERS.map((f) => (
                                                        <button
                                                                key={String(f.value)}
                                                                type="button"
                                                                className={`ro-pill-btn ${serviceFilter === f.value ? "active" : ""}`}
                                                                onClick={() => setServiceFilter(f.value)}
                                                        >
                                                                <span className="material-symbols-outlined">{f.icon}</span>
                                                                <span>{f.label}</span>
                                                        </button>
                                                ))}
                                        </div>

                                        <div className="global-search-container ro-search-wrap">
                                                <span className="material-symbols-outlined search-icon">search</span>
                                                <input
                                                        type="text"
                                                        className="search-input"
                                                        placeholder="Search customer, table, dish, chef, waiter..."
                                                        maxLength={60}
                                                        value={searchText}
                                                        onChange={(e) => setSearchText(e.target.value)}
                                                />
			{searchText && (
				<button
					type="button"
					className="search-clear-btn"
					onClick={() => setSearchText("")}
					aria-label="Clear search"
					title="Clear search"
				>
					<span className="material-symbols-outlined">close</span>
				</button>
			)}
                                        </div>
                                </section>

                                {loading ? (
                                        <div className="ro-loader-wrap">{Method.showLoader()}</div>
                                ) : orders.length === 0 ? (
                                        <div className="ro-empty-card">
                                                {Method.noDataFound()}
                                                <p className="ro-empty-note">
                                                        {searchText || serviceFilter !== ""
                                                                ? ""
                                                                : "No orders are running right now. New orders placed by customers will appear here automatically."}
                                                </p>
                                        </div>
                                ) : (
                                        <section className="ro-orders-grid">
                                                {orders.map((order) => {
                                                        const isDineIn = Number(order.servicetype) === 1;
                                                        const hasChef = Boolean(order.chef?.name);
                                                        const hasWaiter = Boolean(order.waiter?.name);
                                                        return (
                                                                <article key={order._id} className="ro-order-card">
                                                                        <div className="ro-card-top">
                                                                                <div className="ro-badges">
                                                                                        <span className={`ro-service-badge ${isDineIn ? "dinein" : "takeaway"}`}>
                                                                                                <span className="material-symbols-outlined">
                                                                                                        {isDineIn ? "table_restaurant" : "takeout_dining"}
                                                                                                </span>
                                                                                                <span>
                                                                                                        {isDineIn
                                                                                                                ? `Dine-In${order.tableno !== "" ? ` · Table ${order.tableno}` : ""}`
                                                                                                                : "Take-Away"}
                                                                                                </span>
                                                                                        </span>
                                                                                        <span className="ro-time-badge">
                                                                                                <span className="material-symbols-outlined">schedule</span>
                                                                                                <span>{formatElapsed(order.createdAt, nowMs)}</span>
                                                                                        </span>
                                                                                </div>
                                                                                <div className="ro-order-total">
                                                                                        ₹{Number(order.totalamount || 0).toFixed(2)}
                                                                                </div>
                                                                        </div>

                                                                        <div className="ro-customer-row">
                                                                                <div className="ro-avatar">{getInitials(order.customername)}</div>
                                                                                <div className="ro-cust-info">
                                                                                        <strong className="ro-cust-name">{order.customername}</strong>
                                                                                        <span className="ro-cust-sub">
                                                                                                {order.customercontact || order.customeremail || "Customer"}
                                                                                                {` · ${order.totalitems} ${order.totalitems === 1 ? "item" : "items"}`}
                                                                                        </span>
                                                                                </div>
                                                                        </div>

                                                                        <div className="ro-staff-grid">
                                                                                <div className={`ro-staff-chip ${hasChef ? "assigned" : "unassigned"}`}>
                                                                                        <span className="material-symbols-outlined ro-staff-icon">restaurant</span>
                                                                                        <div className="ro-staff-copy">
                                                                                                <span className="ro-staff-role">{order.chef?.role || "Chef"}</span>
                                                                                                <strong className="ro-staff-name">
                                                                                                        {hasChef ? order.chef.name : "Unassigned"}
                                                                                                </strong>
                                                                                        </div>
                                                                                </div>

                                                                                <div className={`ro-staff-chip ${hasWaiter ? "assigned" : "unassigned"}`}>
                                                                                        <span className="material-symbols-outlined ro-staff-icon">room_service</span>
                                                                                        <div className="ro-staff-copy">
                                                                                                <span className="ro-staff-role">Waiter</span>
                                                                                                <strong className="ro-staff-name">
                                                                                                        {hasWaiter ? order.waiter.name : "Unassigned"}
                                                                                                </strong>
                                                                                        </div>
                                                                                </div>
                                                                        </div>

                                                                        <div className="ro-items-box">
                                                                                <div className="ro-items-head">Ordered Items</div>
                                                                                <div className="ro-items-list">
                                                                                        {(order.items || []).map((it, idx) => (
                                                                                                <div key={`${order._id}-${it.foodid || idx}`} className="ro-item-row">
                                                                                                        {it.imageurl ? (
                                                                                                                <img
                                                                                                                        src={it.imageurl}
                                                                                                                        alt={it.foodname}
                                                                                                                        className="ro-item-thumb"
                                                                                                                />
                                                                                                        ) : (
                                                                                                                <div className="ro-item-thumb ro-item-thumb-placeholder">
                                                                                                                        <span className="material-symbols-outlined">fastfood</span>
                                                                                                                </div>
                                                                                                        )}
                                                                                                        <span className="ro-item-name" title={it.foodname}>
                                                                                                                {it.foodname}
                                                                                                        </span>
                                                                                                        <span className="ro-item-qty">×{it.quantity}</span>
                                                                                                        <span className="ro-item-price">
                                                                                                                ₹{(Number(it.price || 0) * Number(it.quantity || 1)).toFixed(2)}
                                                                                                        </span>
                                                                                                </div>
                                                                                        ))}
                                                                                </div>
                                                                        </div>
                                                                </article>
                                                        );
                                                })}
                                        </section>
                                )}
                        </main>
                </div>
        );
}
