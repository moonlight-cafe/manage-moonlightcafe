import "./Methods.css";
import ReactDOM from "react-dom";
import _Config from "./Config.js";
import { DayPicker } from "react-day-picker";
import React, { useState, useEffect, useRef, useCallback } from "react";

const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const CustomDateRangePicker = ({ customRange, setCustomRange, calendarMonth, setCalendarMonth, onRangeComplete }) => {
        const [view, setView] = useState("date"); // 'date', 'month', 'year'
        const [yearStart, setYearStart] = useState(() => Math.floor(calendarMonth.getFullYear() / 12) * 12);

        const handleMonthClick = (monthIndex) => {
                const newMonth = new Date(calendarMonth);
                newMonth.setMonth(monthIndex);
                setCalendarMonth(newMonth);
                setView("date");
        };

        const handleYearClick = (year) => {
                const newMonth = new Date(calendarMonth);
                newMonth.setFullYear(year);
                setCalendarMonth(newMonth);
                setView("month");
        };

        const CustomCaptionLabel = (props) => {
                const monthToShow = props?.displayMonth || calendarMonth || new Date();
                return (
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '5px', alignItems: 'center' }}>
                                <span
                                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setView("month"); }}
                                        onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); setView("month"); }}
                                        style={{ cursor: "pointer", fontWeight: "bold", padding: "2px 5px" }}
                                >
                                        {months[monthToShow.getMonth()]}
                                </span>
                                <span
                                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setView("year"); }}
                                        onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); setView("year"); }}
                                        style={{ cursor: "pointer", fontWeight: "bold", padding: "2px 5px" }}
                                >
                                        {monthToShow.getFullYear()}
                                </span>
                        </div>
                );
        };

        return (
                <div className="calendar-popover dark-calendar" style={{ position: "absolute", top: "100%", right: 0, zIndex: 9999, marginTop: "5px" }}>
                        {view === "date" && (
                                <DayPicker
                                        mode="range"
                                        selected={customRange}
                                        onSelect={(range, selectedDay) => {
                                                if (!selectedDay) return;
                                                if (!customRange?.from || (customRange?.from && customRange?.to)) {
                                                        setCustomRange({ from: selectedDay, to: undefined });
                                                } else {
                                                        const date1 = customRange.from;
                                                        const date2 = selectedDay;
                                                        const from = date1 < date2 ? date1 : date2;
                                                        const to = date1 < date2 ? date2 : date1;
                                                        const newRange = { from, to };
                                                        setCustomRange(newRange);
                                                        if (onRangeComplete) onRangeComplete(newRange);
                                                }
                                        }}
                                        month={calendarMonth}
                                        onMonthChange={setCalendarMonth}
                                        numberOfMonths={1}
                                        disabled={{ after: new Date() }}
                                        components={{ CaptionLabel: CustomCaptionLabel }}
                                />
                        )}

                        {view === "month" && (
                                <div className="custom-calendar-view" style={{ minWidth: "294px" }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px', alignItems: 'center' }}>
                                                <span style={{ fontWeight: 'bold', color: "var(--theme-color)", fontSize: '18px' }}>Select Month</span>
                                                <span
                                                        className="material-symbols-outlined"
                                                        style={{ cursor: 'pointer', color: "var(--theme-color)" }}
                                                        onClick={(e) => { e.stopPropagation(); setView("date"); }}
                                                >close</span>
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '15px', marginTop: '20px' }}>
                                                {months.map((m, idx) => (
                                                        <button
                                                                type="button"
                                                                key={m}
                                                                className="main-btn"
                                                                style={{
                                                                        padding: '12px 5px',
                                                                        fontSize: '14px',
                                                                        background: calendarMonth.getMonth() === idx ? "var(--theme-color)" : "rgba(var(--theme-color-rgb), 0.1)",
                                                                        color: calendarMonth.getMonth() === idx ? "#000" : "#fff",
                                                                        border: "1px solid var(--theme-color)",
                                                                        borderRadius: "8px"
                                                                }}
                                                                onClick={(e) => { e.stopPropagation(); handleMonthClick(idx); }}
                                                        >
                                                                {m.slice(0, 3)}
                                                        </button>
                                                ))}
                                        </div>
                                </div>
                        )}

                        {view === "year" && (
                                <div className="custom-calendar-view" style={{ minWidth: "294px" }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                                                <span
                                                        className="material-symbols-outlined"
                                                        style={{ cursor: 'pointer', color: yearStart > 2010 ? "var(--theme-color)" : "gray" }}
                                                        onClick={(e) => {
                                                                e.stopPropagation();
                                                                if (yearStart > 2010) setYearStart(prev => prev - 12);
                                                        }}
                                                >chevron_left</span>
                                                <span style={{ fontWeight: 'bold', color: "var(--theme-color)", fontSize: '18px' }}>{yearStart} - {yearStart + 11}</span>
                                                <span
                                                        className="material-symbols-outlined"
                                                        style={{ cursor: 'pointer', color: "var(--theme-color)" }}
                                                        onClick={(e) => { e.stopPropagation(); setYearStart(prev => prev + 12); }}
                                                >chevron_right</span>
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '15px', marginTop: '20px' }}>
                                                {Array.from({ length: 12 }).map((_, idx) => {
                                                        const y = yearStart + idx;
                                                        return (
                                                                <button
                                                                        type="button"
                                                                        key={y}
                                                                        className="main-btn"
                                                                        style={{
                                                                                padding: '12px 5px',
                                                                                fontSize: '14px',
                                                                                background: calendarMonth.getFullYear() === y ? "var(--theme-color)" : "rgba(var(--theme-color-rgb), 0.1)",
                                                                                color: calendarMonth.getFullYear() === y ? "#000" : "#fff",
                                                                                border: "1px solid var(--theme-color)",
                                                                                borderRadius: "8px",
                                                                                opacity: y < 2010 || y > new Date().getFullYear() ? 0.3 : 1
                                                                        }}
                                                                        onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                if (y >= 2010 && y <= new Date().getFullYear()) handleYearClick(y);
                                                                        }}
                                                                        disabled={y < 2010 || y > new Date().getFullYear()}
                                                                >
                                                                        {y}
                                                                </button>
                                                        );
                                                })}
                                        </div>
                                </div>
                        )}
                </div>
        );
};
const BillViewerModal = ({ billUrl, onClose }) => {
        const [htmlContent, setHtmlContent] = useState('');
        const [loading, setLoading] = useState(true);
        const [isAnimatingOut, setIsAnimatingOut] = useState(false);

        useEffect(() => {
                if (billUrl) {
                        setIsAnimatingOut(false);
                        setLoading(true);
                        fetch(billUrl)
                                .then(response => response.text())
                                .then(html => {
                                        // Replace 'body {' with '.bill-container {' to prevent global style override
                                        const safeHtml = html.replace(/body\s*\{/gi, '.bill-container {');
                                        setHtmlContent(safeHtml);
                                        setLoading(false);
                                })
                                .catch(err => {
                                        console.error("Failed to load bill HTML", err);
                                        setHtmlContent(`<div style="padding: 40px; color: red; text-align: center;">Error loading bill: ${err.message}. Please use the Download button.</div>`);
                                        setLoading(false);
                                });
                }
        }, [billUrl]);

        const handlePrint = () => {
                const printWindow = window.open('', '_blank');
                printWindow.document.write(htmlContent);
                printWindow.document.close();
                printWindow.focus();
                setTimeout(() => {
                        printWindow.print();
                        printWindow.close();
                }, 500);
        };

        const handleClose = () => {
                setIsAnimatingOut(true);
                setTimeout(() => onClose(), 300);
        };

        if (!billUrl) return null;

        return (
                <div className="modal-overlay user-not-select" style={{ zIndex: 99999999999999 }}>
                        <div className={`modal-content-select order-modal width-60 ${isAnimatingOut ? "fade-out" : ""}`} style={{ height: '90vh', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
                                <button className="sidebar-close-btn" onClick={handleClose}>
                                        <span className="material-symbols-outlined fs-20">close</span>
                                </button>

                                <h3 className="modal-title mt-30 m-0" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                                        <span>Bill Viewer</span>
                                        <button className="main-btn" onClick={handlePrint} disabled={loading || !htmlContent} style={{ marginRight: 50 }}>
                                                <i className="fa-solid fa-print"></i> Print / Download PDF
                                        </button>
                                </h3>

                                <style>{`
                                        .no-scrollbar::-webkit-scrollbar { display: none; }
                                        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
                                `}</style>
                                <div className="card-ui no-scrollbar" style={{ flex: 1, backgroundColor: '#000', borderRadius: 8, padding: 0, overflow: 'auto', color: '#fff' }}>
                                        {loading ? (
                                                <div style={{ padding: 40, display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                                                        <nav className="loader-container">
                                                                <span className="loading-image loading-image-shine" role="img" aria-label="Loading Animation">
                                                                        <span
                                                                                className="themed-mask-img loading-image-logo"
                                                                                style={{
                                                                                        WebkitMaskImage: `url(${Config.moonlightcafelogo})`,
                                                                                        maskImage: `url(${Config.moonlightcafelogo})`
                                                                                }}
                                                                        />
                                                                </span>
                                                        </nav>
                                                </div>
                                        ) : htmlContent ? (
                                                <div className="bill-container" dangerouslySetInnerHTML={{ __html: htmlContent }} />
                                        ) : (
                                                <div style={{ padding: 40, textAlign: 'center', color: '#ff4d4d' }}>Invalid Bill URL or Bill Not Found</div>
                                        )}
                                </div>
                        </div>
                </div>
        );
};

const Config = new _Config();
const cafeurl = Config.moonlightcafelogo;
const _faviconCache = new Map();

const parseHexRgb = (hex) => {
        if (!hex) return { r: 71, g: 217, b: 168 };
        let clean = String(hex).replace("#", "").trim();
        if (clean.length === 3) {
                clean = clean.split("").map((ch) => ch + ch).join("");
        }
        const num = parseInt(clean.slice(0, 6), 16);
        if (Number.isNaN(num)) return { r: 71, g: 217, b: 168 };
        return {
                r: (num >> 16) & 255,
                g: (num >> 8) & 255,
                b: num & 255
        };
};

const mixChannel = (c, target, ratio) => Math.max(0, Math.min(255, c + (target - c) * ratio)) / 255;

const buildThemeRamp = (hex) => {
        const { r, g, b } = parseHexRgb(hex);
        const stops = [
                { target: 0, ratio: 0.88 },   // deep ink shadow
                { target: 0, ratio: 0.60 },   // dark apron / outlines
                { target: 0, ratio: 0.24 },   // mid-dark shapes
                { target: r, ratio: 0 },      // exact theme color (handled per channel below)
                { target: 255, ratio: 0.86 }  // bright shirt / clouds / text
        ];
        const buildChannel = (c) =>
                stops
                        .map((s, i) => (i === 3 ? c / 255 : mixChannel(c, s.target, s.ratio)))
                        .map((v) => v.toFixed(4))
                        .join(" ");
        return {
                rTable: buildChannel(r),
                gTable: buildChannel(g),
                bTable: buildChannel(b)
        };
};

const ensureThemeSvgFilter = (hex) => {
        if (typeof document === "undefined" || !document.documentElement) return;
        const { rTable, gTable, bTable } = buildThemeRamp(hex);
        const SVG_NS = "http://www.w3.org/2000/svg";
        let svg = document.getElementById("mc-theme-svg-defs");
        if (!svg) {
                svg = document.createElementNS(SVG_NS, "svg");
                svg.setAttribute("id", "mc-theme-svg-defs");
                svg.setAttribute("aria-hidden", "true");
                svg.setAttribute("focusable", "false");
                svg.style.position = "absolute";
                svg.style.width = "0";
                svg.style.height = "0";
                svg.style.overflow = "hidden";
                svg.style.pointerEvents = "none";

                const defs = document.createElementNS(SVG_NS, "defs");
                const filter = document.createElementNS(SVG_NS, "filter");
                filter.setAttribute("id", "mc-theme-duotone");
                filter.setAttribute("color-interpolation-filters", "sRGB");

                const matrix = document.createElementNS(SVG_NS, "feColorMatrix");
                matrix.setAttribute("type", "saturate");
                matrix.setAttribute("values", "0");

                const transfer = document.createElementNS(SVG_NS, "feComponentTransfer");
                const funcR = document.createElementNS(SVG_NS, "feFuncR");
                const funcG = document.createElementNS(SVG_NS, "feFuncG");
                const funcB = document.createElementNS(SVG_NS, "feFuncB");
                funcR.setAttribute("id", "mc-theme-func-r");
                funcG.setAttribute("id", "mc-theme-func-g");
                funcB.setAttribute("id", "mc-theme-func-b");
                funcR.setAttribute("type", "table");
                funcG.setAttribute("type", "table");
                funcB.setAttribute("type", "table");

                transfer.appendChild(funcR);
                transfer.appendChild(funcG);
                transfer.appendChild(funcB);
                filter.appendChild(matrix);
                filter.appendChild(transfer);
                defs.appendChild(filter);
                svg.appendChild(defs);

                const host = document.body || document.documentElement;
                host.appendChild(svg);
        }

        const funcR = document.getElementById("mc-theme-func-r");
        const funcG = document.getElementById("mc-theme-func-g");
        const funcB = document.getElementById("mc-theme-func-b");
        if (funcR) funcR.setAttribute("tableValues", rTable);
        if (funcG) funcG.setAttribute("tableValues", gTable);
        if (funcB) funcB.setAttribute("tableValues", bTable);
};

const updateFaviconLinks = (href) => {
        if (!href || typeof document === "undefined" || !document.head) return;
        ["icon", "apple-touch-icon"].forEach((rel) => {
                let link = document.querySelector(`link[rel="${rel}"]`);
                if (!link) {
                        link = document.createElement("link");
                        link.rel = rel;
                        document.head.appendChild(link);
                }
                if (rel === "icon") link.type = "image/png";
                link.href = href;
        });
};

const applyThemedFavicon = (logoSrc, hex) => {
        if (!logoSrc || typeof window === "undefined" || typeof document === "undefined") return;
        const key = String(hex || "#47d9a8").toLowerCase();
        if (_faviconCache.has(key)) {
                updateFaviconLinks(_faviconCache.get(key));
                return;
        }
        try {
                const img = new Image();
                img.crossOrigin = "anonymous";
                img.onload = () => {
                        const size = 128;
                        const canvas = document.createElement("canvas");
                        canvas.width = size;
                        canvas.height = size;
                        const ctx = canvas.getContext("2d");
                        if (!ctx) return;
                        ctx.drawImage(img, 0, 0, size, size);
                        ctx.globalCompositeOperation = "source-in";
                        ctx.fillStyle = hex || "#47d9a8";
                        ctx.fillRect(0, 0, size, size);
                        const dataUrl = canvas.toDataURL("image/png");
                        _faviconCache.set(key, dataUrl);
                        updateFaviconLinks(dataUrl);
                };
                img.src = logoSrc;
        } catch (e) {}
};

const HOUR_OPTIONS = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, "0"));
const MINUTE_OPTIONS = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, "0"));

const parse24hTime = (value, fallback = "10:00") => {
        const raw = typeof value === "string" && /^\d{2}:\d{2}$/.test(value) ? value : fallback;
        const [hStr, mStr] = raw.split(":");
        const h24 = parseInt(hStr, 10);
        const minute = mStr.padStart(2, "0");
        const period = h24 >= 12 ? "PM" : "AM";
        const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
        return {
                hour: String(h12).padStart(2, "0"),
                minute,
                period
        };
};

const to24hTime = ({ hour, minute, period }) => {
        let h = parseInt(hour, 10) % 12;
        if (period === "PM") h += 12;
        return `${String(h).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
};

export const formatTime12h = (value) => {
        if (!value || !/^\d{2}:\d{2}$/.test(value)) return "--:--";
        const { hour, minute, period } = parse24hTime(value);
        return `${hour}:${minute} ${period}`;
};

const CompactTimePanel = ({
        valueObj,
        onChange,
        title = "",
        onCancel,
        onConfirm,
        embedded = false
}) => {
        const hourListRef = useRef(null);
        const minListRef = useRef(null);

        useEffect(() => {
                const centerActive = (container) => {
                        if (!container) return;
                        const active = container.querySelector(".ctp-cell.active");
                        if (active) {
                                container.scrollTop = active.offsetTop - container.clientHeight / 2 + active.clientHeight / 2;
                        }
                };
                centerActive(hourListRef.current);
                centerActive(minListRef.current);
        }, []);

        const togglePeriod = () => {
                onChange({
                        ...valueObj,
                        period: valueObj.period === "AM" ? "PM" : "AM"
                });
        };

        return (
                <div className={embedded ? "ctp-pane" : "ctp-card"}>
                        {title && <div className="ctp-pane-title">{title}</div>}

                        <div className="ctp-top-bar">
                                <span className="ctp-time-readout">{`${valueObj.hour}:${valueObj.minute}`}</span>
                                <button
                                        type="button"
                                        className="ctp-period-toggle"
                                        onClick={togglePeriod}
                                        title="Click to toggle AM / PM"
                                >
                                        {valueObj.period}
                                </button>
                        </div>

                        <div className="ctp-table">
                                <div className="ctp-table-head">
                                        <span>Hours</span>
                                        <span>Minutes</span>
                                </div>

                                <div className="ctp-table-body">
                                        <div className="ctp-col-scroll" ref={hourListRef}>
                                                {HOUR_OPTIONS.map((h) => {
                                                        const displayHour = String(parseInt(h, 10));
                                                        return (
                                                                <button
                                                                        key={`h-${h}`}
                                                                        type="button"
                                                                        className={`ctp-cell ${valueObj.hour === h ? "active" : ""}`}
                                                                        onClick={() => onChange({ ...valueObj, hour: h })}
                                                                >
                                                                        {displayHour}
                                                                </button>
                                                        );
                                                })}
                                        </div>

                                        <div className="ctp-col-scroll" ref={minListRef}>
                                                {MINUTE_OPTIONS.map((m) => (
                                                        <button
                                                                key={`m-${m}`}
                                                                type="button"
                                                                className={`ctp-cell ${valueObj.minute === m ? "active" : ""}`}
                                                                onClick={() => onChange({ ...valueObj, minute: m })}
                                                        >
                                                                {m}
                                                        </button>
                                                ))}
                                        </div>
                                </div>
                        </div>

                        {!embedded && (
                                <div className="ctp-footer">
                                        {onCancel ? (
                                                <button type="button" className="main-cancle-btn" onClick={onCancel}>
                                                        Cancel
                                                </button>
                                        ) : <span />}
                                        <button type="button" className="main-btn" onClick={onConfirm}>
                                                OK
                                        </button>
                                </div>
                        )}
                </div>
        );
};

export const CustomTimeRangePicker = ({
        startTime = "10:00",
        endTime = "23:00",
        onChange,
        startLabel = "Opening Time",
        endLabel = "Closing Time",
        placeholder = "Select Time",
        showIcons = true
}) => {
        const [open, setOpen] = useState(false);
        const [openAbove, setOpenAbove] = useState(false);
        const [draftStart, setDraftStart] = useState(() => parse24hTime(startTime, "10:00"));
        const [draftEnd, setDraftEnd] = useState(() => parse24hTime(endTime, "23:00"));
        const wrapperRef = useRef(null);

        useEffect(() => {
                if (open) {
                        setDraftStart(parse24hTime(startTime, "10:00"));
                        setDraftEnd(parse24hTime(endTime, "23:00"));
                        if (wrapperRef.current) {
                                const rect = wrapperRef.current.getBoundingClientRect();
                                const spaceBelow = window.innerHeight - rect.bottom;
                                const spaceAbove = rect.top;
                                setOpenAbove(spaceBelow < 430 && spaceAbove > spaceBelow);
                        }
                }
        }, [open, startTime, endTime]);

        useEffect(() => {
                if (!open) return;
                const handleOutside = (e) => {
                        if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
                                setOpen(false);
                        }
                };
                const handleEsc = (e) => {
                        if (e.key === "Escape") setOpen(false);
                };
                document.addEventListener("mousedown", handleOutside);
                document.addEventListener("keydown", handleEsc);
                return () => {
                        document.removeEventListener("mousedown", handleOutside);
                        document.removeEventListener("keydown", handleEsc);
                };
        }, [open]);

        const handleConfirm = () => {
                if (typeof onChange === "function") {
                        onChange({
                                startTime: to24hTime(draftStart),
                                endTime: to24hTime(draftEnd)
                        });
                }
                setOpen(false);
        };

        return (
                <div className="trp-wrapper" ref={wrapperRef}>
                        <div className="trp-fields-row">
                                <div className="trp-field-group">
                                        <span className="trp-field-label">{startLabel}</span>
                                        <div className="trp-readonly-box">
                                                {showIcons && (
                                                        <span className="material-symbols-outlined trp-field-icon">wb_sunny</span>
                                                )}
                                                <input
                                                        type="text"
                                                        className="trp-readonly-input"
                                                        value={startTime ? formatTime12h(startTime) : placeholder}
                                                        disabled
                                                        readOnly
                                                        aria-label={startLabel}
                                                />
                                        </div>
                                </div>

                                <div className="trp-field-group">
                                        <span className="trp-field-label">{endLabel}</span>
                                        <div className="trp-readonly-box">
                                                {showIcons && (
                                                        <span className="material-symbols-outlined trp-field-icon">bedtime</span>
                                                )}
                                                <input
                                                        type="text"
                                                        className="trp-readonly-input"
                                                        value={endTime ? formatTime12h(endTime) : placeholder}
                                                        disabled
                                                        readOnly
                                                        aria-label={endLabel}
                                                />
                                        </div>
                                </div>

                                <button
                                        type="button"
                                        className="main-btn trp-change-btn"
                                        onClick={() => setOpen((prev) => !prev)}
                                        aria-expanded={open}
                                >
                                        <span className="material-symbols-outlined">schedule</span>
                                        <span>{open ? "Close" : "Change"}</span>
                                </button>
                        </div>

                        {open && (
                                <div className={`ctp-popover ctp-popover-dual ${openAbove ? "ctp-popover-top" : ""}`}>
                                        <div className="ctp-card ctp-dual-card">
                                                <div className="ctp-dual-grid">
                                                        <CompactTimePanel
                                                                title={startLabel}
                                                                valueObj={draftStart}
                                                                onChange={setDraftStart}
                                                                embedded={true}
                                                        />
                                                        <div className="ctp-dual-divider" />
                                                        <CompactTimePanel
                                                                title={endLabel}
                                                                valueObj={draftEnd}
                                                                onChange={setDraftEnd}
                                                                embedded={true}
                                                        />
                                                </div>

                                                <div className="ctp-footer ctp-dual-footer">
                                                        <button
                                                                type="button"
                                                                className="main-cancle-btn"
                                                                onClick={() => setOpen(false)}
                                                        >
                                                                Cancel
                                                        </button>
                                                        <button
                                                                type="button"
                                                                className="main-btn"
                                                                onClick={handleConfirm}
                                                        >
                                                                OK
                                                        </button>
                                                </div>
                                        </div>
                                </div>
                        )}
                </div>
        );
};
/* ==========================================================
   MACOS-STYLE SWIPEABLE TOAST NOTIFICATION COMPONENT
========================================================== */
function ToastNotification({ popup, onClose }) {
	const [dragX, setDragX] = useState(0);
	const [isDragging, setIsDragging] = useState(false);
	const [isPaused, setIsPaused] = useState(false);
	const [isDismissing, setIsDismissing] = useState(false);

	const duration = popup.duration || 5000;
	const remainingTimeRef = useRef(duration);
	const timerRef = useRef(null);
	const startTimeRef = useRef(Date.now());
	const isHoveredRef = useRef(false);
	const isDraggingRef = useRef(false);
	const isDismissingRef = useRef(false);
	const dragStartXRef = useRef(0);
	const dragStartTimeRef = useRef(0);

	const startTimer = useCallback((ms) => {
		if (timerRef.current) clearTimeout(timerRef.current);
		startTimeRef.current = Date.now();
		timerRef.current = setTimeout(() => {
			dismissToast();
		}, ms);
	}, []);

	const dismissToast = useCallback(() => {
		if (isDismissingRef.current) return;
		isDismissingRef.current = true;
		setIsDismissing(true);
		if (timerRef.current) clearTimeout(timerRef.current);
		setTimeout(() => {
			onClose?.();
		}, 240);
	}, [onClose]);

	// Initialize countdown timer
	useEffect(() => {
		remainingTimeRef.current = duration;
		startTimeRef.current = Date.now();
		isDismissingRef.current = false;
		setIsDismissing(false);
		setIsPaused(false);
		setDragX(0);
		startTimer(duration);

		return () => {
			if (timerRef.current) clearTimeout(timerRef.current);
		};
	}, [popup.key, duration, startTimer]);

	// Hover handlers (Pause timer on hover, resume on leave)
	const handleMouseEnter = () => {
		isHoveredRef.current = true;
		if (timerRef.current) {
			clearTimeout(timerRef.current);
			timerRef.current = null;
		}
		const elapsed = Date.now() - startTimeRef.current;
		remainingTimeRef.current = Math.max(100, remainingTimeRef.current - elapsed);
		setIsPaused(true);
	};

	const handleMouseLeave = () => {
		isHoveredRef.current = false;
		if (!isDraggingRef.current && !isDismissingRef.current) {
			setIsPaused(false);
			startTimeRef.current = Date.now();
			startTimer(remainingTimeRef.current);
		}
	};

	// Catch and slide right to remove handler
	const handlePointerDown = (e) => {
		if (e.target.closest?.(".popup-close-btn")) return;
		if (e.button !== 0 && e.pointerType === "mouse") return;
		// Prevent text selection or browser default dragging
		e.preventDefault();

		isDraggingRef.current = true;
		setIsDragging(true);
		dragStartXRef.current = e.clientX;
		dragStartTimeRef.current = Date.now();

		// Pause timer immediately when caught
		if (timerRef.current) {
			clearTimeout(timerRef.current);
			timerRef.current = null;
		}
		const elapsed = Date.now() - startTimeRef.current;
		remainingTimeRef.current = Math.max(100, remainingTimeRef.current - elapsed);
		setIsPaused(true);

		const onPointerMove = (moveEv) => {
			if (!isDraggingRef.current || isDismissingRef.current) return;
			const deltaX = moveEv.clientX - dragStartXRef.current;
			if (deltaX < 0) {
				// Rubberband resistance when pulling left
				setDragX(Math.max(-20, deltaX * 0.15));
			} else {
				// 1:1 direct tracking when sliding right
				setDragX(deltaX);
			}
		};

		const onPointerUp = (upEv) => {
			window.removeEventListener("pointermove", onPointerMove);
			window.removeEventListener("pointerup", onPointerUp);
			window.removeEventListener("pointercancel", onPointerUp);

			if (!isDraggingRef.current) return;
			isDraggingRef.current = false;
			setIsDragging(false);

			const totalDeltaX = upEv.clientX - dragStartXRef.current;
			const elapsedMs = Math.max(1, Date.now() - dragStartTimeRef.current);
			const velocity = totalDeltaX / elapsedMs;

			// If swiped right past 50px OR flicked with velocity > 0.3 px/ms
			if (totalDeltaX > 50 || (totalDeltaX > 20 && velocity > 0.3)) {
				dismissToast();
			} else {
				// Snap back to 0
				setDragX(0);
				if (!isHoveredRef.current && !isDismissingRef.current) {
					setIsPaused(false);
					startTimeRef.current = Date.now();
					startTimer(remainingTimeRef.current);
				}
			}
		};

		window.addEventListener("pointermove", onPointerMove, { passive: true });
		window.addEventListener("pointerup", onPointerUp, { passive: true });
		window.addEventListener("pointercancel", onPointerUp, { passive: true });
	};

	const opacity = isDismissing
		? 0
		: isDragging
		? Math.max(0.1, 1 - Math.max(0, dragX) / 320)
		: 1;

	const transform = isDismissing
		? "translate3d(140%, 0, 0)"
		: isDragging
		? `translate3d(${dragX}px, 0, 0)`
		: dragX !== 0
		? "translate3d(0, 0, 0)"
		: undefined;

	const transition = isDragging
		? "none"
		: isDismissing
		? "transform 0.24s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.2s ease"
		: "transform 0.32s cubic-bezier(0.175, 0.885, 0.32, 1.25), opacity 0.2s ease, box-shadow 0.25s ease";

	const popupType = popup?.type || "info";
	const getMeta = () => {
		switch (popupType) {
			case "success":
				return { icon: "check_circle", title: "Success" };
			case "error":
				return { icon: "error", title: "Error" };
			case "warning":
				return { icon: "warning", title: "Warning" };
			case "info":
				return { icon: "info", title: "Info" };
			default:
				return { icon: "notifications", title: "Notice" };
		}
	};
	const { icon, title } = getMeta();

	return (
		<div
			className={`user-not-select popup mac-toast ${popupType} ${
				isPaused ? "popup-paused" : ""
			} ${isDragging ? "popup-dragging" : ""} ${isDismissing ? "popup-dismissing" : ""}`}
			style={{
				transform,
				opacity,
				transition,
				cursor: isDragging ? "grabbing" : "grab"
			}}
			onMouseEnter={handleMouseEnter}
			onMouseLeave={handleMouseLeave}
			onPointerDown={handlePointerDown}
			role="status"
			aria-live="polite"
		>
			<div className="popup-icon-badge">
				<span className="material-symbols-outlined popup-icon">
					{icon}
				</span>
			</div>
			<div className="popup-message-wrap">
				<span className="popup-title">{title}</span>
				<p className="popup-message">{popup.message}</p>
			</div>
			<button
				type="button"
				className="popup-close-btn"
				onClick={dismissToast}
				aria-label="Close notification"
			>
				<span className="material-symbols-outlined">close</span>
			</button>
			<div
				className="popup-progress"
				style={{
					animationDuration: `${duration}ms`,
					animationPlayState: isPaused ? "paused" : "running"
				}}
			/>
		</div>
	);
}

class Methods {
        hexToRgb(hex) {
                if (!hex) return "71, 217, 168";
                hex = hex.replace("#", "").trim();
                if (hex.length === 3) {
                        hex = hex.split("").map(ch => ch + ch).join("");
                }
                const num = parseInt(hex.slice(0, 6), 16);
                if (isNaN(num)) return "71, 217, 168";
                const r = (num >> 16) & 255;
                const g = (num >> 8) & 255;
                const b = num & 255;
                return `${r}, ${g}, ${b}`;
        }

        getThemeColor() {
                try {
                        const local = localStorage.getItem("themecolor");
                        if (local) return local;
                        const cookieTheme = this.getCookie("themecolor");
                        if (cookieTheme) return cookieTheme;
                        const admindata = this.getCookie("admindata");
                        if (admindata) {
                                const parsed = JSON.parse(admindata);
                                if (parsed?.themecolor) return parsed.themecolor;
                        }
                        const localAdmin = localStorage.getItem("admindata");
                        if (localAdmin) {
                                const parsed = JSON.parse(localAdmin);
                                if (parsed?.themecolor) return parsed.themecolor;
                        }
                } catch (e) {}
                return Config.themeColors && Config.themeColors.length > 0 ? Config.themeColors[0] : "#47d9a8";
        }

        applyThemeColor(color) {
                const themeColor = color || this.getThemeColor();
                const rgb = this.hexToRgb(themeColor);
                if (typeof document !== "undefined" && document.documentElement) {
                        document.documentElement.style.setProperty("--theme-color", themeColor);
                        document.documentElement.style.setProperty("--theme-color-rgb", rgb);
                }
                ensureThemeSvgFilter(themeColor);
                applyThemedFavicon(Config.moonlightcafelogosquare, themeColor);
                return themeColor;
        }

        renderThemedMaskImg({ src, alt = "", className = "", style = {} }) {
                return (
                        <span
                                role="img"
                                aria-label={alt}
                                className={`themed-mask-img ${className}`.trim()}
                                style={{
                                        WebkitMaskImage: `url(${src})`,
                                        maskImage: `url(${src})`,
                                        ...style
                                }}
                        />
                );
        }

        getThemeMode() {
                try {
                        const local = localStorage.getItem("themeMode") || localStorage.getItem("thememode");
                        if (local) return local.toLowerCase() === "light" ? "white" : local.toLowerCase();
                        const cookieTheme = this.getCookie("themeMode") || this.getCookie("thememode");
                        if (cookieTheme) return cookieTheme.toLowerCase() === "light" ? "white" : cookieTheme.toLowerCase();
                        const admindata = this.getCookie("admindata");
                        if (admindata) {
                                const parsed = JSON.parse(admindata);
                                if (parsed?.thememode) return parsed.thememode.toLowerCase() === "light" ? "white" : parsed.thememode.toLowerCase();
                        }
                        const localAdmin = localStorage.getItem("admindata");
                        if (localAdmin) {
                                const parsed = JSON.parse(localAdmin);
                                if (parsed?.thememode) return parsed.thememode.toLowerCase() === "light" ? "white" : parsed.thememode.toLowerCase();
                        }
                } catch (e) {}
                return "dark";
        }

        applyThemeMode(mode) {
                let themeMode = mode || this.getThemeMode();
                if (themeMode === "light") themeMode = "white";
                if (typeof document !== "undefined") {
                        if (document.documentElement) {
                                document.documentElement.setAttribute("data-theme", themeMode);
                        }
                        if (document.body) {
                                document.body.setAttribute("data-theme", themeMode);
                                if (themeMode === "white") {
                                        document.body.classList.add("white-theme");
                                        document.body.classList.remove("dark-theme");
                                } else {
                                        document.body.classList.add("dark-theme");
                                        document.body.classList.remove("white-theme");
                                }
                        }
                }
                return themeMode;
        }

        isPermissionBypassPath(pathname = "") {
                const bypassPaths = new Set([
                        "/",
                        "/dashboard",
                        "/home",
                        "/profile",
                        "/notifications",
                        "/verify/otp",
                        "/verify/2fa",
                        "/reset/password",
                        "/bill-view"
                ]);

                return bypassPaths.has(pathname);
        }

        getInitials(name) {
                if (!name) return "";
                const parts = name.trim().split(" ");
                if (parts.length === 1) {
                        return parts[0][0].toUpperCase();
                } else {
                        return (parts[0][0] + parts[1][0]).toUpperCase();
                }
        }

        generateRandomString(length) {
                const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()-_=+[]{}|;:,.<>?/~`';
                let result = '';
                const charactersLength = characters.length;
                for (let i = 0; i < length; i++) {
                        result += characters.charAt(Math.floor(Math.random() * charactersLength));
                }
                return result;
        }

        generateRandomNumber(length) {
                const characters = '0123456789`';
                let result = '';
                const charactersLength = characters.length;
                for (let i = 0; i < length; i++) {
                        result += characters.charAt(Math.floor(Math.random() * charactersLength));
                }
                return result;
        }

        getServiceType(type = 1) {
                if (type === 1) {
                        return "Dine in"
                } else if (type === 2) {
                        return "Take Away"
                } else if (type === 3) {
                        return "Reservation"
                } else {
                        return "Invalid Service"
                }
        }

        getAdminStatus(type = 1) {
                if (type === 0) {
                        return "Customer Pending for approval"
                } else if (type === 1) {
                        return "Pending"
                } else if (type === 2) {
                        return "Paid"
                } else {
                        return "Invalid Service"
                }
        }

        generateuuid() {
                return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
                        const r = Math.random() * 16 | 0;
                        const v = c === 'x' ? r : ((r & 0x3) | 0x8);
                        return v.toString(16);
                });
        }

        secureHash(mainKey, unqkey, unqid, id) {
                const combined = mainKey + unqkey + unqid;
                let hash = id;
                for (let i = 0; i < combined.length; i++) {
                        hash = ((hash << 5) + hash) + combined.charCodeAt(i);
                }
                return (hash >>> 0).toString(16) + unqkey.slice(0, 10);
        }

        // Cookie Get/Set
        getCookie(name) {
                const value = `; ${document.cookie}`;
                const parts = value.split(`; ${name}=`);
                if (parts.length === 2) {
                        try {
                                return decodeURIComponent(parts.pop().split(';').shift());
                        } catch (e) {
                                console.error("Cookie parsing failed", e);
                                return null;
                        }
                }
                return null;
        }

        setCookie(name, value, durationInMinutes = 120) {
                if (localStorage.getItem("admin_remember_me") === "true") {
                        durationInMinutes = 7 * 24 * 60; // 7 days
                }
                const expires = new Date();
                expires.setTime(expires.getTime() + durationInMinutes * 60 * 1000);
                document.cookie = `${name}=${encodeURIComponent(JSON.stringify(value))};expires=${expires.toUTCString()};path=/`;
        }

        setPermissions(perms) {
		const data = perms || [];
		localStorage.setItem("permissions", JSON.stringify(data));
		localStorage.setItem("userrights", JSON.stringify(data));
		sessionStorage.setItem("permissions", JSON.stringify(data));
		sessionStorage.setItem("userrights", JSON.stringify(data));
		this.setCookie("permissions", data);
		this.setCookie("userrights", data);
	}

        getPermissions() {
                try {
                        const local = localStorage.getItem("permissions");
                        if (local) {
                                const parsedLocal = JSON.parse(local);
                                if (Array.isArray(parsedLocal)) return parsedLocal;
                        }
                        const raw = this.getCookie("permissions");
                        if (!raw) return [];
                        const parsed = JSON.parse(raw);
                        return Array.isArray(parsed) ? parsed : [];
                } catch (e) {
                        return [];
                }
        }

        getPermissionForPath(pathname) {
                if (!pathname) return null;
                const perms = this.getPermissions();

                if (!perms.length) return null;

                const path = pathname.startsWith("/") ? pathname : `/${pathname}`;

                const direct = perms.find((p) => p.menu_alias === path);
                if (direct) return direct;

                return perms.find((p) => path.startsWith(p.menu_alias + "/")) || null;
        }

        canAccessTab(parentPath, tabKey, action = "view") {
                if (!parentPath || !tabKey) return false;
                const perms = this.getPermissions();
                if (!perms.length) return false;

                const normalizedParent = parentPath.startsWith("/") ? parentPath : `/${parentPath}`;
                const targetAlias = `${normalizedParent}?tab=${tabKey}`.toLowerCase();
                const targetKey = String(tabKey).toLowerCase();

                const tabPerm = perms.find((p) => {
                        const alias = String(p.menu_alias || "").toLowerCase();
                        const key = String(p.tabkey || "").toLowerCase();
                        if (key && key === targetKey) {
                                if (!alias || alias.startsWith(normalizedParent.toLowerCase())) return true;
                        }
                        return alias === targetAlias;
                });

                if (!tabPerm) return false;

                const map = {
                        view: "view",
                        add: "insert",
                        insert: "insert",
                        update: "update",
                        delete: "delete",
                };
                const permKey = map[action] || "view";
                return tabPerm[permKey] === 1;
        }

        canAccess(pathname, action = "view") {
                if (this.isPermissionBypassPath(pathname)) {
                        return true;
                }
                const path = pathname?.startsWith("/") ? pathname : `/${pathname || ""}`;
                const perms = this.getPermissions();
                const map = {
                        view: "view",
                        add: "insert",
                        insert: "insert",
                        update: "update",
                        delete: "delete",
                };
                const key = map[action] || "view";

                const perm = this.getPermissionForPath(path);
                if (perm && perm[key] === 1) {
                        return true;
                }

                // For parent pages that host tab submenus (e.g. /settings), allow access if ANY tab child has the right
                if (key === "view" && perms.length) {
                        const prefix = `${path.toLowerCase()}?tab=`;
                        const hasAnyTabRight = perms.some((p) => {
                                const alias = String(p.menu_alias || "").toLowerCase();
                                if (alias.startsWith(prefix) && p.view === 1) return true;
                                if (p.istab === 1 && perm?.menu_id && p.parentmenuid && p.parentmenuid.toString() === perm.menu_id.toString() && p.view === 1) {
                                        return true;
                                }
                                return false;
                        });
                        if (hasAnyTabRight) return true;
                }

                return false;
        }

        // Login & Table Check
        checkLoginStatus() {
                const userData = this.getCookie("admindata");
                if (!userData || !JSON.parse(userData).email) {
                        return { status: 400, data: {} };
                }
                return { status: 200, data: JSON.parse(userData) };
        }

        tooltip(text, element, position = "top") {     //   Can be "top", "bottom", "left", "right"
                return (
                        <div className={`tooltip-wrapper ${position}`}>
                                {element}
                                <span className="tooltip-box">{text}</span>
                        </div>
                );
        }

        renderDate(date) {
                // Convert the date to a JavaScript Date object
                const parsedDate = new Date(date);

                // Extract the formatted date components
                const formattedMonth = parsedDate.toLocaleDateString("en-US", { month: 'short' });
                const formattedDay = parsedDate.getDate();
                const formattedYear = parsedDate.getFullYear();

                return (
                        <div className="date-card">
                                <div className="date-month">{formattedMonth}</div>
                                <div className="date-day">{formattedDay}</div>
                                <div className="date-year">{formattedYear}</div>
                        </div>
                );
        };

        getActionMenuPosition(target, options = {}) {
                const rect = target?.getBoundingClientRect ? target.getBoundingClientRect() : target;
                if (!rect) return { position: "bottom-right", style: {} };

                const {
                        menuWidth = 180,
                        menuHeight = 100,
                } = options;

                const viewportWidth = window.innerWidth || 0;
                const viewportHeight = window.innerHeight || 0;

                const spaceBelow = viewportHeight - rect.bottom;
                const spaceAbove = rect.top;
                const spaceRight = viewportWidth - rect.right;
                const spaceLeft = rect.left;

                const vertical = spaceBelow >= menuHeight || spaceBelow >= spaceAbove ? "bottom" : "top";
                const horizontal = spaceRight >= menuWidth || spaceRight >= spaceLeft ? "right" : "left";

                const style = {};
                if (vertical === "bottom") {
                        style.top = `${rect.bottom}px`;
                } else {
                        style.bottom = `${viewportHeight - rect.top}px`;
                }
                if (horizontal === "right") {
                        style.left = `${rect.left}px`;
                } else {
                        style.right = `${viewportWidth - rect.right}px`;
                }

                return { position: `${vertical}-${horizontal}`, style };
        }


        // Loader
        showLoader() {
                return (
                        <nav className="loader-container">
                                <span className="loading-image loading-image-shine" role="img" aria-label="Loading Animation">
                                        {this.renderThemedMaskImg({
                                                src: cafeurl,
                                                alt: "Loading Animation",
                                                className: "loading-image-logo"
                                        })}
                                </span>
                        </nav>
                );
        }

        noDataFound(image = Config.nodatafoundimg) {
                return (
                        <nav className="loader-container">
                                <img
                                        src={image}
                                        alt="No data Found"
                                        className="notfound-image themed-illustration m-0"
                                />
                        </nav>
                );
        }

        // Popup
        showPopup(setPopup, popupTimerRef, message, type = "error", duration = 5000) {
                const uniqueKey = Date.now();
                if (popupTimerRef?.current) {
                        clearTimeout(popupTimerRef.current);
                        popupTimerRef.current = null;
                }
                setPopup({ message, type, visible: true, key: uniqueKey, duration });
        }

        hidePopup(setPopup, popupTimerRef) {
                if (popupTimerRef?.current) {
                        clearTimeout(popupTimerRef.current);
                        popupTimerRef.current = null;
                }
                setPopup((prev) => ({ ...prev, visible: false }));
        }

        renderPopup(popup, onClose) {
                if (!popup || !popup.visible) return null;
                return <ToastNotification key={popup.key} popup={popup} onClose={onClose} />;
        }

        renderBillViewer(billUrl, onClose) {
                if (!billUrl) return null;
                return <BillViewerModal billUrl={billUrl} onClose={onClose} />;
        }

        formatDatetoYYYYMMDD(date) {                            // DD-MM-YYYY
                const y = date.getFullYear();
                const monthNames = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
                const m = monthNames[date.getMonth()];
                // const m = String(date.getMonth() + 1).padStart(2, "0");
                const d = String(date.getDate()).padStart(2, "0");
                return `${d}-${m}-${y}`;
        };


        renderDateCard(dateString) {
                const date = new Date(dateString);

                const day = date.getDate();
                const monthNames = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
                const month = monthNames[date.getMonth()];
                const year = date.getFullYear();

                return (
                        <div className="common-date-card">
                                <div className="day">{day}</div>
                                <div className="month">{month}</div>
                                <div className="divider"></div>
                                <div className="year">{year}</div>
                        </div>
                );
        }

        formatDate(dateString) {                       // 01-Jan-2025
                const date = new Date(dateString);
                const day = String(date.getDate()).padStart(2, '0');
                const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
                const month = monthNames[date.getMonth()];
                const year = date.getFullYear();
                return `${day}-${month}-${year}`;
        }

        formatDateToCustom(dateInput) {
                const date = new Date(dateInput);

                if (isNaN(date)) return ""; // invalid date

                // Get parts
                let year = date.getFullYear().toString().slice(-2); // last 2 digits
                let month = String(date.getMonth() + 1).padStart(2, '0'); // 0-based
                let day = String(date.getDate()).padStart(2, '0');

                let hours = date.getHours();
                const minutes = String(date.getMinutes()).padStart(2, '0');
                const seconds = String(date.getSeconds()).padStart(2, '0');

                const ampm = hours >= 12 ? 'PM' : 'AM';
                hours = hours % 12 || 12; // convert 0 to 12 for 12 AM
                hours = String(hours).padStart(2, '0');

                return `${year}-${month}-${day} ${hours}:${minutes}:${seconds} ${ampm}`;
        }

        LogoutModal({ visible, onConfirm, onCancel, isClosing }) {
                if (!visible) return null;

                return ReactDOM.createPortal(
                        <div className="modal-overlay">
                                <div className={`modal-box ${isClosing ? "fade-out" : ""}`}>
                                        <span className="material-symbols-outlined modal-icon required">
                                                logout
                                        </span>

                                        <h3 className="modal-title">Confirm Logout</h3>

                                        <p className="modal-description">
                                                Are you sure you want to log out?
                                        </p>

                                        <div className="modal-actions">
                                                <button className="danger-btn" onClick={onConfirm}>
                                                        Yes, Logout
                                                </button>

                                                <button className="primary-btn" onClick={onCancel}>
                                                        Cancel
                                                </button>
                                        </div>
                                </div>
                        </div>,
                        document.getElementById("modal-root")
                );
        }

        formatDateTime = (date) => {
                const day = String(date.getDate()).padStart(2, "0");
                const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
                const month = monthNames[date.getMonth()];
                const year = date.getFullYear();
                let hours = date.getHours();
                const minutes = String(date.getMinutes()).padStart(2, "0");
                const seconds = String(date.getSeconds()).padStart(2, "0");
                const ampm = hours >= 12 ? "PM" : "AM";
                hours = hours % 12 || 12;
                return `${day}-${month}-${year} ${String(hours).padStart(2, "0")}:${minutes}:${seconds} ${ampm}`;
        }

        renderStars = (rating = 0) => {
                const totalStars = 5;

                return (
                        <div className="star-rating">
                                {Array.from({ length: totalStars }).map((_, index) => {
                                        const starValue = index + 1;

                                        let starClass = "empty";
                                        if (rating >= starValue) {
                                                starClass = "full";
                                        } else if (rating >= starValue - 0.5) {
                                                starClass = "half";
                                        }

                                        return (
                                                <span key={index} className={`material-symbols-outlined ms-icon-fill star ${starClass}`}>
                                                        kid_star
                                                </span>
                                        );
                                })}
                        </div>
                );
        };

        renderDropdownOptions = ({ options, activeValue, onSelect }) => {
                const DropdownWithSearch = () => {
                        const [searchText, setSearchText] = React.useState("");

                        const filteredOptions = (options || []).filter((opt) =>
                                String(opt?.label || "")
                                        .toLowerCase()
                                        .includes(searchText.trim().toLowerCase())
                        );

                        return (
                                <div className="custom-dropdown-list fade-in">
                                        <div className="dropdown-search-wrap">
                                                {/* <span className="material-symbols-outlined dropdown-search-icon">search</span> */}
                                                <input
                                                        type="text"
                                                        className="dropdown-search-input"
                                                        placeholder="Search..."
                                                        value={searchText}
                                                        onChange={(e) => setSearchText(e.target.value)}
                                                        onClick={(e) => e.stopPropagation()}
                                                />
                                        </div>

                                        {filteredOptions.length > 0 ? (
                                                filteredOptions.map(opt => (
                                                        (() => {
                                                                const isActive = Array.isArray(activeValue)
                                                                        ? activeValue.includes(opt.value)
                                                                        : activeValue === opt.value;

                                                                return (
                                                                        <div
                                                                                key={opt.value}
                                                                                className={`custom-dropdown-option ${isActive ? "active-category" : ""
                                                                                        }`}
                                                                                onClick={() => onSelect(opt.value)}
                                                                        >
                                                                                {opt.label}
                                                                        </div>
                                                                );
                                                        })()
                                                ))
                                        ) : (
                                                <div className="custom-dropdown-option dropdown-empty-option">
                                                        No matches found
                                                </div>
                                        )}
                                </div>
                        );
                };

                return (
                        <DropdownWithSearch />
                );
        };

        renderDateRangePicker = ({
                calendarRef,
                showCalendar,
                setShowCalendar,
                dateRange,
                setDateRange,
                currentMonth,
                setCurrentMonth,
                renderDateCard,
                handleGoToToday,
                handleResetRange,
                showTimeRange = false,
                disableFuture = false,
                disablePast = false,
                setPopup = null,
                popupTimerRef = null
        }) => {
                const [timeRange, setTimeRange] = React.useState("");
                const [timeRangeDropdownOpen, setTimeRangeDropdownOpen] = React.useState(false);
                const [isPresetSelected, setIsPresetSelected] = React.useState(false); // 👈 Track preset selection

                const today = new Date();

                const disabled = {
                        ...(disableFuture && { after: today }),
                        ...(disablePast && { before: today })
                };

                // 📅 Manual date selection
                const handleDateSelect = (range) => {
                        if (!range?.from) {
                                setDateRange({ from: undefined, to: undefined });
                                setTimeRange("");
                                setIsPresetSelected(false);
                                return;
                        }

                        // Only start date selected → keep calendar open
                        if (range.from && !range.to) {
                                setDateRange({ from: range.from, to: undefined });
                                setTimeRange("");
                                setIsPresetSelected(false);
                                return;
                        }

                        // Complete range selected → update and close only if manual
                        if (range.from && range.to) {
                                // If from === to, it might be the first click, so keep open
                                if (range.from.getTime() === range.to.getTime() && !isPresetSelected) {
                                        setDateRange({ from: range.from, to: undefined });
                                        setTimeRange("");
                                        return;
                                }

                                setDateRange(range);
                                setTimeRange("");
                                setIsPresetSelected(false);

                                // auto-close calendar only if manual range is complete
                                setShowCalendar(false);
                        }
                };

                const applyTimeRange = (value) => {
                        let from, to;
                        const now = new Date();

                        switch (value) {
                                case "today": from = to = new Date(); break;
                                case "yesterday": from = to = new Date(now.setDate(now.getDate() - 1)); break;
                                case "this_week": from = new Date(); from.setDate(from.getDate() - from.getDay()); to = new Date(); break;
                                case "last_week": to = new Date(); to.setDate(to.getDate() - to.getDay() - 1); from = new Date(to); from.setDate(to.getDate() - 6); break;
                                case "last_7_days": to = new Date(); from = new Date(); from.setDate(from.getDate() - 6); break;
                                case "this_month": from = new Date(now.getFullYear(), now.getMonth(), 1); to = new Date(); break;
                                case "last_month": from = new Date(now.getFullYear(), now.getMonth() - 1, 1); to = new Date(now.getFullYear(), now.getMonth(), 0); break;
                                case "last_28_days": to = new Date(); from = new Date(); from.setDate(from.getDate() - 27); break;
                                case "this_year": from = new Date(now.getFullYear(), 0, 1); to = new Date(); break;
                                default: return;
                        }

                        setDateRange({ from, to });
                        setCurrentMonth(from);
                        setTimeRange(value);
                        setTimeRangeDropdownOpen(false);
                        setIsPresetSelected(true);
                };

                return (
                        <div className="date-range-wrapper" ref={calendarRef}>
                                {/* DATE INPUT */}
                                <div
                                        className="custom-date-container"
                                        onClick={(e) => {
                                                e.stopPropagation();
                                                setShowCalendar(p => !p);
                                        }}
                                >
                                        <span className="date-text">
                                                {dateRange.from && dateRange.to
                                                        ? `${renderDateCard(dateRange.from)} to ${renderDateCard(dateRange.to)}`
                                                        : "Select Date Range"}
                                        </span>
                                        <span className="material-symbols-outlined calendar-icon">
                                                calendar_month
                                        </span>
                                </div>

                                {showCalendar && (
                                        <div className="calendar-popover dark-calendar">

                                                {/* TIME RANGE DROPDOWN */}
                                                {showTimeRange && (
                                                        <div className="form-group mb-10">
                                                                <label className="form-group-label">Time Range</label>
                                                                <div className="custom-dropdown">
                                                                        <div
                                                                                className="custom-dropdown-selected"
                                                                                onClick={(e) => {
                                                                                        e.stopPropagation();
                                                                                        setTimeRangeDropdownOpen(p => !p);
                                                                                }}
                                                                        >
                                                                                {timeRange
                                                                                        ? Config.Time_Ranges.find(o => o.value === timeRange)?.label
                                                                                        : "-- Select Time Range --"}
                                                                                <span
                                                                                        className="material-symbols-outlined fs-20 arrow"
                                                                                        style={{
                                                                                                transform: timeRangeDropdownOpen ? "rotate(-90deg)" : "rotate(90deg)",
                                                                                                transition: "transform 0.3s ease",
                                                                                                color: "var(--theme-color)",
                                                                                        }}
                                                                                >
                                                                                        keyboard_arrow_right
                                                                                </span>
                                                                        </div>

                                                                        {timeRangeDropdownOpen &&
                                                                                this.renderDropdownOptions({
                                                                                        options: Config.Time_Ranges,
                                                                                        activeValue: timeRange,
                                                                                        onSelect: applyTimeRange
                                                                                })}
                                                                </div>
                                                        </div>
                                                )}

                                                {/* CALENDAR */}
                                                <DayPicker
                                                        mode="range"
                                                        selected={dateRange}
                                                        onSelect={(range) => {
                                                                handleDateSelect(range);
                                                                // If last action was preset, keep calendar open
                                                                if (isPresetSelected) setShowCalendar(true);
                                                        }}
                                                        month={currentMonth}
                                                        onMonthChange={setCurrentMonth}
                                                        numberOfMonths={1}
                                                        disabled={disabled}
                                                        captionLayout="dropdown"
                                                />

                                                {/* BUTTONS */}
                                                {/* {showTimeRange ? ( */}
                                                <div className="common-btn-div mt-10">
                                                        <button type="button" className="main-btn" onClick={() => setShowCalendar(false)}>
                                                                Cancel
                                                        </button>
                                                        <button type="button" className="main-btn" onClick={handleResetRange}>
                                                                Reset
                                                        </button>
                                                        <button type="button" className="main-btn" onClick={() => {
                                                                if (dateRange.from && dateRange.to) setShowCalendar(false);
                                                                else if (setPopup) this.showPopup(setPopup, popupTimerRef, "Please select a complete date range", "error");
                                                        }}>
                                                                Ok
                                                        </button>
                                                </div>
                                                {/* ) : (
                                                                <div className="common-btn-div mt-10">
                                                                        <button type="button" className="main-btn" onClick={handleGoToToday}>
                                                                                Today
                                                                        </button>
                                                                        <button type="button" className="main-btn" onClick={handleResetRange}>
                                                                                Reset
                                                                        </button>
                                                                </div>
                                                        )} */}
                                        </div>
                                )}
                        </div>
                );
        };

        getTimeParts(value = "") {
                const normalizedValue = String(value || "").trim();

                if (!normalizedValue) {
                        return { hour: "09", minute: "00", period: "AM", hasValue: false };
                }

                const twelveHourMatch = normalizedValue.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
                if (twelveHourMatch) {
                        const hourNumber = Number(twelveHourMatch[1]) % 12 || 12;
                        return {
                                hour: String(hourNumber).padStart(2, "0"),
                                minute: twelveHourMatch[2],
                                period: twelveHourMatch[3].toUpperCase(),
                                hasValue: true,
                        };
                }

                const twentyFourHourMatch = normalizedValue.match(/^(\d{1,2}):(\d{2})$/);
                if (twentyFourHourMatch) {
                        const rawHour = Number(twentyFourHourMatch[1]);
                        const minute = twentyFourHourMatch[2];
                        const period = rawHour >= 12 ? "PM" : "AM";
                        const hourNumber = rawHour % 12 || 12;
                        return {
                                hour: String(hourNumber).padStart(2, "0"),
                                minute,
                                period,
                                hasValue: true,
                        };
                }

                return { hour: "09", minute: "00", period: "AM", hasValue: false };
        }

        formatTimeLabel(value = "", placeholder = "Select Time") {
                const { hour, minute, period, hasValue } = this.getTimeParts(value);
                return hasValue ? `${hour}:${minute} ${period}` : placeholder;
        }

        toTwentyFourHourValue({ hour, minute, period }) {
                let hourNumber = Number(hour) % 12;
                if (period === "PM") {
                        hourNumber += 12;
                }
                return `${String(hourNumber).padStart(2, "0")}:${minute}`;
        }

        renderTimePickerField = ({
                fieldName,
                label,
                pickerRef,
                placeholder,
                formData,
                activeTimePicker,
                setActiveTimePicker,
                updateTimePart,
                resetTimeField,
        }) => {
                const isOpen = activeTimePicker === fieldName;
                const selectedParts = this.getTimeParts(formData?.[fieldName]);

                return (
                        <div className="form-group">
                                <label className="form-group-label">{label} <span className="required">*</span></label>
                                <div className="time-picker-field" ref={pickerRef}>
                                        <div
                                                className="custom-date-container time-picker-trigger"
                                                role="button"
                                                tabIndex={0}
                                                onClick={() => setActiveTimePicker((prev) => (prev === fieldName ? null : fieldName))}
                                                onKeyDown={(e) => {
                                                        if (e.key === "Enter" || e.key === " ") {
                                                                e.preventDefault();
                                                                setActiveTimePicker((prev) => (prev === fieldName ? null : fieldName));
                                                        }
                                                }}
                                        >
                                                <span className={`date-text time-picker-text ${formData?.[fieldName] ? "" : "time-picker-placeholder"}`}>
                                                        {this.formatTimeLabel(formData?.[fieldName], placeholder)}
                                                </span>
                                                <span className="material-symbols-outlined calendar-icon">
                                                        schedule
                                                </span>
                                        </div>

                                        {isOpen && (
                                                <div className="ctp-popover ctp-popover-inline">
                                                        <CompactTimePanel
                                                                valueObj={{
                                                                        hour: selectedParts.hour,
                                                                        minute: selectedParts.minute,
                                                                        period: selectedParts.period
                                                                }}
                                                                onChange={(nextVal) => {
                                                                        if (nextVal.hour !== selectedParts.hour) {
                                                                                updateTimePart(fieldName, "hour", nextVal.hour);
                                                                        } else if (nextVal.minute !== selectedParts.minute) {
                                                                                updateTimePart(fieldName, "minute", nextVal.minute);
                                                                        } else if (nextVal.period !== selectedParts.period) {
                                                                                updateTimePart(fieldName, "period", nextVal.period);
                                                                        }
                                                                }}
                                                                onCancel={() => resetTimeField(fieldName)}
                                                                onConfirm={() => setActiveTimePicker(null)}
                                                        />
                                                </div>
                                        )}
                                </div>
                        </div>
                );
        };

        getSortIcon(field, currentSortBy, currentSortOrder) {
                const isAsc = currentSortBy === field && currentSortOrder === 1;   // A -> Z
                const isDesc = currentSortBy === field && currentSortOrder === -1; // Z -> A
                const downColor = isAsc ? "var(--theme-color)" : "#1e1e1e"; // bottom face arrow for A -> Z
                const upColor = isDesc ? "var(--theme-color)" : "#1e1e1e";   // top face arrow for Z -> A

                return (
                        <span className="sort-icon-arrows" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", verticalAlign: "middle", cursor: "pointer", marginLeft: "4px" }}>
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" style={{ display: "block" }}>
                                        <path
                                                d="M7 19V5M7 5L3 9M7 5L11 9"
                                                stroke={upColor}
                                                strokeWidth="2.5"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                style={{ transition: "stroke 0.2s ease" }}
                                        />
                                        <path
                                                d="M17 5V19M17 19L13 15M17 19L21 15"
                                                stroke={downColor}
                                                strokeWidth="2.5"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                style={{ transition: "stroke 0.2s ease" }}
                                        />
                                </svg>
                        </span>
                );
        }

        getSortIconClass(field, currentSortBy, currentSortOrder, baseClass = "") {
                return "pointer inline-flex items-center";
        }

        isOwner(adminData) {
                const data = adminData || this.checkLoginStatus()?.data || {};
                const roleId = data?.roleid ? String(data.roleid) : "";
                if (roleId === "695d43a98bb9b230a1363f14") return true;
                const roleName = String(data?.role || "");
                return /\b(owner|super\s*admin)\b/i.test(roleName);
        }

        evaluateCafeStatusLocal(settings, nowDate = new Date()) {
                const VALID_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
                const DAY_FULL = {
                        Mon: "Monday",
                        Tue: "Tuesday",
                        Wed: "Wednesday",
                        Thu: "Thursday",
                        Fri: "Friday",
                        Sat: "Saturday",
                        Sun: "Sunday"
                };
                const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

                const toMins = (hhmm, fallback = 0) => {
                        if (!hhmm || !TIME_RE.test(hhmm)) return fallback;
                        const [h, m] = hhmm.split(":").map((n) => parseInt(n, 10));
                        return h * 60 + m;
                };

                const fmt12 = (hhmm) => {
                        if (!hhmm || !TIME_RE.test(hhmm)) return "";
                        const [hStr, mStr] = hhmm.split(":");
                        const h24 = parseInt(hStr, 10);
                        const period = h24 >= 12 ? "PM" : "AM";
                        const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
                        return `${String(h12).padStart(2, "0")}:${mStr} ${period}`;
                };

                const inWindow = (nowMins, startMins, endMins) => {
                        if (startMins < endMins) return nowMins >= startMins && nowMins < endMins;
                        if (startMins > endMins) return nowMins >= startMins || nowMins < endMins;
                        return false;
                };

                const s = settings || {};
                const openStr = TIME_RE.test(s.openingTime) ? s.openingTime : "10:00";
                const closeStr = TIME_RE.test(s.closingTime) ? s.closingTime : "23:00";
                const openDays = Array.isArray(s.openDays) ? s.openDays : VALID_DAYS;
                const breaks = Array.isArray(s.breaks) ? s.breaks : [];
                const hoursText = `${fmt12(openStr)} – ${fmt12(closeStr)}`;

                let nowMins;
                let dayCode;
                let dateIST;
                try {
                        const parts = new Intl.DateTimeFormat("en-GB", {
                                timeZone: "Asia/Kolkata",
                                year: "numeric",
                                month: "2-digit",
                                day: "2-digit",
                                hour: "2-digit",
                                minute: "2-digit",
                                weekday: "short",
                                hour12: false
                        }).formatToParts(nowDate);
                        const get = (t) => parts.find((p) => p.type === t)?.value || "";
                        const h = parseInt(get("hour") || "0", 10);
                        const m = parseInt(get("minute") || "0", 10);
                        const rawDay = get("weekday");
                        dayCode =
                                VALID_DAYS.find((d) => rawDay.toLowerCase().startsWith(d.toLowerCase())) ||
                                VALID_DAYS[(nowDate.getDay() + 6) % 7];
                        nowMins = (h % 24) * 60 + m;
                        dateIST = `${get("year")}-${get("month")}-${get("day")}`;
                } catch {
                        const pad = (n) => String(n).padStart(2, "0");
                        nowMins = nowDate.getHours() * 60 + nowDate.getMinutes();
                        dayCode = VALID_DAYS[(nowDate.getDay() + 6) % 7];
                        dateIST = `${nowDate.getFullYear()}-${pad(nowDate.getMonth() + 1)}-${pad(nowDate.getDate())}`;
                }

                // 1. Evaluate raw schedule state + slotKey
                let scheduleOpen = true;
                let scheduleReason = "open";
                let label = "Cafe Open";
                let description = `Open from schedule (${hoursText}). Click to pause ordering.`;
                let activeBreak = null;
                let slotKey = `open:${dateIST}`;
                let outHoursText = hoursText;

                if (!openDays.includes(dayCode)) {
                        const ordered = VALID_DAYS.filter((d) => openDays.includes(d));
                        const todayFull = DAY_FULL[dayCode] || dayCode;
                        scheduleOpen = false;
                        scheduleReason = "day";
                        slotKey = `day:${dateIST}`;
                        label = "Closed Today";
                        description =
                                ordered.length === 0
                                        ? "Closed · No open days configured."
                                        : `Closed on ${todayFull}. Open: ${ordered.join(", ")}.`;
                } else {
                        const openMins = toMins(openStr, 10 * 60);
                        const closeMins = toMins(closeStr, 23 * 60);
                        const withinHours = openMins === closeMins ? true : inWindow(nowMins, openMins, closeMins);

                        if (!withinHours) {
                                const phase = openMins < closeMins ? (nowMins < openMins ? "pre" : "post") : "off";
                                scheduleOpen = false;
                                scheduleReason = "hours";
                                slotKey = `hours:${dateIST}:${phase}`;
                                label = "After Hours";
                                description = `Auto-closed · Outside operating hours (${hoursText}).`;
                        } else {
                                for (const brk of breaks) {
                                        if (!brk || brk.isActive === false) continue;
                                        if (!TIME_RE.test(brk.startTime) || !TIME_RE.test(brk.endTime)) continue;
                                        const bStart = toMins(brk.startTime);
                                        const bEnd = toMins(brk.endTime);
                                        if (bStart === bEnd) continue;
                                        if (inWindow(nowMins, bStart, bEnd)) {
                                                const brkLabel = String(brk.label || "Break").trim() || "Break";
                                                const brkRange = `${fmt12(brk.startTime)} – ${fmt12(brk.endTime)}`;
                                                scheduleOpen = false;
                                                scheduleReason = "break";
                                                activeBreak = { label: brkLabel, startTime: brk.startTime, endTime: brk.endTime, timeRangeText: brkRange };
                                                outHoursText = brkRange;
                                                slotKey = `break:${dateIST}:${brk.startTime}-${brk.endTime}`;
                                                label = brkLabel;
                                                description = `Auto-closed · Currently on ${brkLabel} (${brkRange}).`;
                                                break;
                                        }
                                }
                        }
                }

                // 2. Apply manual override ONLY when it matches current slotKey
                const override = s.manualOverride && typeof s.manualOverride === "object" ? s.manualOverride : {};
                const hasValidOverride =
                        override.slotKey &&
                        override.slotKey === slotKey &&
                        (override.mode === "open" || override.mode === "closed");

                if (hasValidOverride) {
                        if (override.mode === "closed" && scheduleOpen) {
                                return {
                                        isOpen: false,
                                        reason: "manual",
                                        isOverridden: true,
                                        scheduleOpen: true,
                                        scheduleReason: "open",
                                        slotKey,
                                        label: "Manually Closed",
                                        hoursText,
                                        description: `Paused manually during working hours (${hoursText}).`
                                };
                        }
                        if (override.mode === "open" && !scheduleOpen) {
                                return {
                                        isOpen: true,
                                        reason: "override_open",
                                        isOverridden: true,
                                        scheduleOpen: false,
                                        scheduleReason,
                                        slotKey,
                                        activeBreak,
                                        label: "Open (Owner)",
                                        hoursText,
                                        description: `Opened manually by Owner outside schedule (${hoursText}).`
                                };
                        }
                }

                return {
                        isOpen: scheduleOpen,
                        reason: scheduleReason,
                        isOverridden: false,
                        scheduleOpen,
                        scheduleReason,
                        slotKey,
                        ...(activeBreak ? { activeBreak } : {}),
                        label,
                        hoursText: outHoursText,
                        description
                };
        }

}

export default Methods;


// Auto-apply initial theme color immediately on script evaluation
if (typeof window !== "undefined") {
        try {
                const saved = localStorage.getItem("themecolor") || (() => {
                        try {
                                const adm = localStorage.getItem("admindata");
                                return adm ? JSON.parse(adm).themecolor : null;
                        } catch (e) { return null; }
                })() || "#47d9a8";
                const num = parseInt(saved.replace("#", "").slice(0, 6), 16);
                if (!isNaN(num)) {
                        const r = (num >> 16) & 255, g = (num >> 8) & 255, b = num & 255;
                        document.documentElement.style.setProperty("--theme-color", saved);
                        document.documentElement.style.setProperty("--theme-color-rgb", `${r}, ${g}, ${b}`);
                        ensureThemeSvgFilter(saved);
                        applyThemedFavicon(Config.moonlightcafelogosquare, saved);
                }
        } catch (e) {}
}
