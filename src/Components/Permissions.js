import React, { useEffect, useRef, useState, useCallback } from "react";
import { Navbar, Method, API } from "../config/Init.js";
import "./Permissions.css";

function Permissions() {
        const [permissions, setPermissions] = useState([]);
        const [userRoles, setUserRoles] = useState([]);
        const [employees, setEmployees] = useState([]);
        const [loading, setLoading] = useState(false);
        const [popup, setPopup] = useState({ message: "", type: "", visible: false });
        const popupTimer = useRef(null);
        const [searchText, setSearchText] = useState("");
        const [selectedRoleId, setSelectedRoleId] = useState("");
        const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
        const [overrideUsers, setOverrideUsers] = useState([]);
        const [hasIndividualRights, setHasIndividualRights] = useState(false);
        const [overridesLoading, setOverridesLoading] = useState(false);
        const [clearingOverrides, setClearingOverrides] = useState(false);
        const [permTick, setPermTick] = useState(0);

        useEffect(() => {
                const handlePermsUpdated = () => setPermTick((t) => t + 1);
                window.addEventListener("permissionsUpdated", handlePermsUpdated);
                return () => window.removeEventListener("permissionsUpdated", handlePermsUpdated);
        }, []);

        const currentAdmin = Method.checkLoginStatus()?.data || {};
        const currentUserId = currentAdmin?._id ? String(currentAdmin._id) : "";
        const currentUserRoleId = currentAdmin?.roleid ? String(currentAdmin.roleid) : "";
        const currentUserRoleName = String(currentAdmin?.role || "").toLowerCase();
        // eslint-disable-next-line react-hooks/exhaustive-deps
        const canUpdateRights = React.useMemo(() => Method.canAccess("/permissions", "update"), [permTick]);

        const selectedRoleForGuard = userRoles.find((r) => r._id === selectedRoleId);
        const isEditingSelf = Boolean(
                selectedEmployeeId && currentUserId && String(selectedEmployeeId) === currentUserId
        );
        const isEditingSelfRole = Boolean(
                !selectedEmployeeId &&
                        selectedRoleId &&
                        ((currentUserRoleId && String(selectedRoleId) === currentUserRoleId) ||
                                (currentUserRoleName &&
                                        String(selectedRoleForGuard?.role || "").toLowerCase() === currentUserRoleName))
        );
        const canModifyCurrent = canUpdateRights && !isEditingSelf && !isEditingSelfRole;
        const desktopRoleDropdownRef = useRef(null);
        const desktopEmployeeDropdownRef = useRef(null);
        const mobileRoleDropdownRef = useRef(null);
        const mobileEmployeeDropdownRef = useRef(null);

        const [desktopRoleDropdownOpen, setDesktopRoleDropdownOpen] = useState(false);
        const [desktopEmployeeDropdownOpen, setDesktopEmployeeDropdownOpen] = useState(false);
        const [mobileRoleDropdownOpen, setMobileRoleDropdownOpen] = useState(false);
        const [mobileEmployeeDropdownOpen, setMobileEmployeeDropdownOpen] = useState(false);

        const showPopup = (message, type = "error") =>
                Method.showPopup(setPopup, popupTimer, message, type);

        useEffect(() => {
                const handleClickOutside = (e) => {
                        if (desktopRoleDropdownRef.current && !desktopRoleDropdownRef.current.contains(e.target)) {
                                setDesktopRoleDropdownOpen(false);
                        }
                        if (desktopEmployeeDropdownRef.current && !desktopEmployeeDropdownRef.current.contains(e.target)) {
                                setDesktopEmployeeDropdownOpen(false);
                        }
                        if (mobileRoleDropdownRef.current && !mobileRoleDropdownRef.current.contains(e.target)) {
                                setMobileRoleDropdownOpen(false);
                        }
                        if (mobileEmployeeDropdownRef.current && !mobileEmployeeDropdownRef.current.contains(e.target)) {
                                setMobileEmployeeDropdownOpen(false);
                        }
                };

                document.addEventListener("mousedown", handleClickOutside);
                return () => document.removeEventListener("mousedown", handleClickOutside);
        }, []);

        useEffect(() => {
                const fetchDropdowns = async () => {
                        try {
                                const [rolesRes, employeesRes] = await Promise.all([
                                        API.fetchUserRoles(1, 99999, { role: 1 }, { status: 1 }, {}, ""),
                                        API.fetchEmployees(1, 99999, { name: 1 }, {}, {}, ""),
                                ]);

                                if (rolesRes?.status === 200) {
                                        const data = Array.isArray(rolesRes.data)
                                                ? rolesRes.data
                                                : rolesRes.data?.data || [];
                                        setUserRoles(data);
                                        if (data.length > 0 && data[0]?._id) {
                                                setSelectedRoleId((prev) => prev || data[0]._id);
                                        }
                                }

                                if (employeesRes?.status === 200) {
                                        const data = Array.isArray(employeesRes.data)
                                                ? employeesRes.data
                                                : employeesRes.data?.data || [];
                                        setEmployees(data);
                                }
                        } catch (err) {
                                showPopup("Failed to load roles or employees");
                        }
                };

                fetchDropdowns();
        }, []);

        const loadPermissions = useCallback(async (roleId = selectedRoleId, employeeId = selectedEmployeeId) => {
                if (!roleId) {
                        setPermissions([]);
                        return;
                }

                setLoading(true);
                try {
                        const payload = employeeId
                                ? { roleid: roleId, employeeid: employeeId }
                                : { roleid: roleId };
                        const res = await API.ListPermissions(payload);

                        if (res?.status === 200) {
                                const data = Array.isArray(res.data) ? res.data : res.data?.data || [];
                                setPermissions(data);
                        } else {
                                showPopup(res?.message || "Failed to load permissions");
                        }
                } catch (err) {
                        showPopup("Failed to load permissions");
                } finally {
                        setLoading(false);
                }
        }, [selectedRoleId, selectedEmployeeId]);

        const loadOverrides = useCallback(async (roleId = selectedRoleId, employeeId = selectedEmployeeId) => {
                if (!roleId) {
                        setOverrideUsers([]);
                        setHasIndividualRights(false);
                        return;
                }

                setOverridesLoading(true);
                try {
                        const payload = employeeId
                                ? { roleid: roleId, employeeid: employeeId }
                                : { roleid: roleId };
                        const res = await API.GetPermissionOverrides(payload);
                        if (res?.status === 200 && res?.data) {
                                setOverrideUsers(Array.isArray(res.data.overrideUsers) ? res.data.overrideUsers : []);
                                setHasIndividualRights(Boolean(res.data.hasIndividualRights));
                        } else {
                                setOverrideUsers([]);
                                setHasIndividualRights(false);
                        }
                } catch (err) {
                        setOverrideUsers([]);
                        setHasIndividualRights(false);
                } finally {
                        setOverridesLoading(false);
                }
        }, [selectedRoleId, selectedEmployeeId]);

        useEffect(() => {
                loadPermissions(selectedRoleId, selectedEmployeeId);
                loadOverrides(selectedRoleId, selectedEmployeeId);
        }, [selectedRoleId, selectedEmployeeId, loadPermissions, loadOverrides]);

        const isFieldAllowed = (item, field) => {
                if (!item || field === "view") return true;
                if (field === "insert") return item.allow_insert !== 0;
                if (field === "update") return item.allow_update !== 0;
                if (field === "delete") return item.allow_delete !== 0;
                return true;
        };

        const applyViewDependency = (item, field, nextValue) => {
                const updated = { ...item };
                if (field === "view") {
                        updated.view = nextValue;
                        if (nextValue === 0) {
                                updated.insert = 0;
                                updated.update = 0;
                                updated.delete = 0;
                        }
                        return updated;
                }

                if (!isFieldAllowed(item, field)) {
                        updated[field] = 0;
                        return updated;
                }

                updated[field] = nextValue;
                if (nextValue === 1) {
                        updated.view = 1;
                }
                return updated;
        };

        const togglePermission = (id, field) => {
                if (!canModifyCurrent) return;
                setPermissions((prev) =>
                        prev.map((p) => {
                                const key = p._id || p.menu_id;
                                if (key !== id && p._id !== id && p.menu_id !== id) return p;
                                if (!isFieldAllowed(p, field)) return p;
                                const nextValue = p[field] === 1 ? 0 : 1;
                                return applyViewDependency(p, field, nextValue);
                        })
                );
        };

        const handleSavePermissions = async () => {
                if (!canUpdateRights) {
                        showPopup("You only have view rights and cannot update permissions.");
                        return;
                }
                if (isEditingSelf) {
                        showPopup("You cannot update your own rights.");
                        return;
                }
                if (isEditingSelfRole) {
                        showPopup("You cannot update your own role's rights.");
                        return;
                }
                if (!selectedRoleId) {
                        showPopup("Select a role first");
                        return;
                }

                setLoading(true);
                try {
                        const payload = {
                                roleid: selectedRoleId,
                                employeeid: selectedEmployeeId || undefined,
                                permissions: permissions.map((p) => ({
                                        roleid: selectedRoleId,
                                        employeeid: selectedEmployeeId || undefined,
                                        menu_name: p.menu_name,
                                        menu_alias: p.menu_alias,
                                        menu_id: p.menu_id,
                                        view: p.view ? 1 : 0,
                                        insert: isFieldAllowed(p, "insert") && p.insert ? 1 : 0,
                                        update: isFieldAllowed(p, "update") && p.update ? 1 : 0,
                                        delete: isFieldAllowed(p, "delete") && p.delete ? 1 : 0,
                                })),
                        };

                        const res = await API.AddUpdatePermissions(payload);
                        if (res?.status === 200) {
                                showPopup(res.message || "Permissions updated", "success");
                                await loadOverrides(selectedRoleId, selectedEmployeeId);
                                try {
                                        await API.LoginData();
                                } catch (e) {}
                        } else {
                                showPopup(res?.message || "Failed to update permissions");
                        }
                } catch (err) {
                        showPopup("Failed to update permissions");
                } finally {
                        setLoading(false);
                }
        };

        const handleClearIndividualRights = async () => {
                if (!selectedEmployeeId) return;
                if (!canUpdateRights) {
                        showPopup("You only have view rights and cannot clear permissions.");
                        return;
                }
                if (isEditingSelf) {
                        showPopup("You cannot clear your own individual rights.");
                        return;
                }
                setClearingOverrides(true);
                try {
                        const payload = selectedRoleId
                                ? { roleid: selectedRoleId, employeeid: selectedEmployeeId }
                                : { employeeid: selectedEmployeeId };
                        const res = await API.ClearIndividualPermissions(payload);
                        if (res?.status === 200) {
                                showPopup(res.message || "Individual rights cleared", "success");
                                await Promise.all([
                                        loadPermissions(selectedRoleId, selectedEmployeeId),
                                        loadOverrides(selectedRoleId, selectedEmployeeId)
                                ]);
                                try {
                                        await API.LoginData();
                                } catch (e) {}
                        } else {
                                showPopup(res?.message || "Failed to clear individual rights");
                        }
                } catch (err) {
                        showPopup("Failed to clear individual rights");
                } finally {
                        setClearingOverrides(false);
                }
        };

        const renderAccessRestrictionBanner = () => {
                if (!selectedRoleId) return null;
                if (!canUpdateRights) {
                        return (
                                <div className="permissions-override-banner restriction">
                                        <div className="permissions-override-msg">
                                                <span className="material-symbols-outlined permissions-override-icon">lock</span>
                                                <span className="permissions-override-text">
                                                        Read-only access — you have view rights only and cannot update permissions.
                                                </span>
                                        </div>
                                </div>
                        );
                }
                if (isEditingSelf) {
                        return (
                                <div className="permissions-override-banner restriction">
                                        <div className="permissions-override-msg">
                                                <span className="material-symbols-outlined permissions-override-icon">block</span>
                                                <span className="permissions-override-text">
                                                        You cannot update your own rights.
                                                </span>
                                        </div>
                                </div>
                        );
                }
                if (isEditingSelfRole) {
                        return (
                                <div className="permissions-override-banner restriction">
                                        <div className="permissions-override-msg">
                                                <span className="material-symbols-outlined permissions-override-icon">block</span>
                                                <span className="permissions-override-text">
                                                        You cannot update your own role&apos;s rights.
                                                </span>
                                        </div>
                                </div>
                        );
                }
                return null;
        };

        const renderOverrideBanner = () => {
                if (!selectedRoleId) return null;

                if (overridesLoading) {
                        return (
                                <div className="permissions-override-banner loading">
                                        <span className="material-symbols-outlined permissions-override-icon">info</span>
                                        <span className="permissions-override-text">Checking rights configuration...</span>
                                </div>
                        );
                }

                // Case 2: Employee selected & HAS individual rights overriding the role
                if (selectedEmployeeId && hasIndividualRights) {
                        return (
                                <div className="permissions-override-banner has-override row-layout">
                                        <div className="permissions-override-msg">
                                                <span className="material-symbols-outlined permissions-override-icon">info</span>
                                                <span className="permissions-override-text">
                                                        User has individual rights overriding the role.
                                                </span>
                                        </div>
                                        <button
                                                type="button"
                                                className="main-cancle-btn permissions-clear-btn"
                                                disabled={!canModifyCurrent || clearingOverrides || loading}
                                                onClick={handleClearIndividualRights}
                                        >
                                                {clearingOverrides ? "Clearing..." : "Clear Individual Rights"}
                                        </button>
                                </div>
                        );
                }

                // Case 3: Employee selected & NO individual rights (using role-based rights)
                if (selectedEmployeeId && !hasIndividualRights) {
                        return (
                                <div className="permissions-override-banner">
                                        <div className="permissions-override-msg">
                                                <span className="material-symbols-outlined permissions-override-icon">info</span>
                                                <span className="permissions-override-text">
                                                        Using role-based rights. Modify below and click &apos;Save&apos; to set individual rights.
                                                </span>
                                        </div>
                                </div>
                        );
                }

                // Case 1: Only Role selected & HAS users with individual overrides
                if (!selectedEmployeeId && overrideUsers.length > 0) {
                        return (
                                <div className="permissions-override-banner has-users">
                                        <div className="permissions-override-msg">
                                                <span className="material-symbols-outlined permissions-override-icon">info</span>
                                                <span className="permissions-override-text">
                                                        Role-based rights active. Following users have individual overrides:
                                                </span>
                                        </div>
                                        <div className="permissions-override-chips" role="tablist" aria-label="Users with individual overrides">
                                                {overrideUsers.map((usr) => (
                                                        <button
                                                                key={usr._id}
                                                                type="button"
                                                                className="permissions-override-chip"
                                                                onClick={() => setSelectedEmployeeId(usr._id)}
                                                                title={`View ${usr.name}'s individual rights`}
                                                        >
                                                                {usr.name}
                                                        </button>
                                                ))}
                                        </div>
                                </div>
                        );
                }

                // Case 4: Only Role selected & NO users with individual overrides
                return (
                        <div className="permissions-override-banner">
                                <div className="permissions-override-msg">
                                        <span className="material-symbols-outlined permissions-override-icon">info</span>
                                        <span className="permissions-override-text">
                                                Role-based rights active. No individual overrides set.
                                        </span>
                                </div>
                        </div>
                );
        };

        const handleReset = () => {
                setSearchText("");
                setDesktopRoleDropdownOpen(false);
                setDesktopEmployeeDropdownOpen(false);
                setMobileRoleDropdownOpen(false);
                setMobileEmployeeDropdownOpen(false);

                if (selectedRoleId) {
                        loadPermissions(selectedRoleId, selectedEmployeeId);
                } else {
                        setPermissions([]);
                }
        };

        const filteredPermissions = permissions.filter((p) => {
                const q = searchText.trim().toLowerCase();
                if (!q) return true;
                return (
                        (p.menu_name || "").toLowerCase().includes(q) ||
                        (p.menu_alias || "").toLowerCase().includes(q)
                );
        });

        const isColumnChecked = (field) => {
                const eligible = filteredPermissions.filter((p) => isFieldAllowed(p, field));
                return eligible.length > 0 && eligible.every((p) => p[field] === 1);
        };

        const toggleColumn = (field) => {
                if (!canModifyCurrent) return;
                const eligible = filteredPermissions.filter((p) => isFieldAllowed(p, field));
                if (eligible.length === 0) return;
                const next = isColumnChecked(field) ? 0 : 1;
                const visibleKeySet = new Set(eligible.map((p) => p._id || p.menu_id));
                setPermissions((prev) =>
                        prev.map((p) => {
                                const key = p._id || p.menu_id;
                                if (!visibleKeySet.has(key)) return p;
                                return applyViewDependency(p, field, next);
                        })
                );
        };

        const isRowAllChecked = (item) => {
                const supportedFields = ["view", "insert", "update", "delete"].filter((f) => isFieldAllowed(item, f));
                return supportedFields.length > 0 && supportedFields.every((f) => item[f] === 1);
        };

        const toggleRow = (id) => {
                if (!canModifyCurrent) return;
                setPermissions((prev) =>
                        prev.map((p) => {
                                const key = p._id || p.menu_id;
                                if (key !== id && p._id !== id && p.menu_id !== id) return p;
                                const next = isRowAllChecked(p) ? 0 : 1;
                                return {
                                        ...p,
                                        view: next,
                                        insert: isFieldAllowed(p, "insert") ? next : 0,
                                        update: isFieldAllowed(p, "update") ? next : 0,
                                        delete: isFieldAllowed(p, "delete") ? next : 0
                                };
                        })
                );
        };

        const selectedRole = userRoles.find((r) => r._id === selectedRoleId);
        const filteredEmployees = selectedRole
                ? employees.filter((emp) => emp.role === selectedRole.role || (emp.roleid && emp.roleid.toString() === selectedRoleId.toString()))
                : [];
        const roleDropdownOptions = [
                { value: "", label: "-- Select Role --" },
                ...userRoles.map((r) => ({ value: r._id, label: r.role }))
        ];
        const employeeDropdownOptions = [
                { value: "", label: "-- Select Employee --" },
                ...filteredEmployees.map((emp) => ({ value: emp._id, label: emp.name }))
        ];

        useEffect(() => {
                if (!selectedEmployeeId) return;
                const stillValid = filteredEmployees.some((emp) => emp._id === selectedEmployeeId);
                if (!stillValid) setSelectedEmployeeId("");
        }, [filteredEmployees, selectedEmployeeId]);

        const renderCheckbox = (checked, onChange, disabled = false, notApplicable = false) => {
                if (notApplicable) {
                        return (
                                <label
                                        className="premium-checkbox-wrapper disabled not-applicable"
                                        style={{ padding: 0, gap: 0, margin: 0 }}
                                        aria-disabled="true"
                                >
                                        <input
                                                type="checkbox"
                                                className="premium-checkbox-input"
                                                checked={false}
                                                disabled
                                                readOnly
                                        />
                                        <span className="premium-checkbox-tile na-dash-tile">
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" className="na-dash-svg">
                                                        <line x1="6" y1="12" x2="18" y2="12"></line>
                                                </svg>
                                        </span>
                                </label>
                        );
                }

                return (
                        <label className={`premium-checkbox-wrapper ${disabled ? "disabled" : ""}`} style={{ padding: 0, gap: 0, margin: 0 }}>
                                <input
                                        type="checkbox"
                                        className="premium-checkbox-input"
                                        checked={!!checked}
                                        onChange={onChange}
                                        disabled={disabled}
                                />
                                <span className="premium-checkbox-tile">
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="premium-check-svg">
                                                <polyline points="4 12 9 17 20 6"></polyline>
                                        </svg>
                                </span>
                        </label>
                );
        };

        return (
                <>
                        <Navbar />
                        <div className="common-tbl-comtainer">
                                <div className="common-tbl-box user-not-select">
					<div className="common-tbl-header">
						<h2 className="common-tbl-title">Permissions</h2>
						<div className="common-tbl-right-section">
							<div className="permissions-desktop-dropdowns">
								<div className="permissions-desktop-filter-item" ref={desktopRoleDropdownRef}>
									<div className="custom-dropdown">
										<div
											className="custom-dropdown-selected"
											onClick={(e) => {
												e.stopPropagation();
												setDesktopRoleDropdownOpen((p) => !p);
												setDesktopEmployeeDropdownOpen(false);
											}}
										>
											<span className="main-color">
												{selectedRoleId
													? userRoles.find((r) => r._id === selectedRoleId)?.role
													: "-- Select Role --"}
											</span>

											<span
												className="material-symbols-outlined fs-20 arrow"
												style={{
													transform: desktopRoleDropdownOpen ? "rotate(-90deg)" : "rotate(90deg)",
													transition: "transform 0.3s ease",
													color: "var(--theme-color)",
												}}
											>
												keyboard_arrow_right
											</span>
										</div>

										{desktopRoleDropdownOpen && (
											<div onClick={(e) => e.stopPropagation()}>
												{Method.renderDropdownOptions({
													options: roleDropdownOptions,
													activeValue: selectedRoleId,
													onSelect: (roleId) => {
														setSelectedRoleId(roleId);
														setSelectedEmployeeId("");
														setDesktopRoleDropdownOpen(false);
													}
												})}
											</div>
										)}
									</div>
								</div>

								<div className="permissions-desktop-filter-item" ref={desktopEmployeeDropdownRef}>
									<div className="custom-dropdown">
										<div
											className="custom-dropdown-selected"
											onClick={(e) => {
												e.stopPropagation();
												setDesktopEmployeeDropdownOpen((p) => !p);
												setDesktopRoleDropdownOpen(false);
											}}
										>
											<span className="main-color">
												{selectedEmployeeId
													? filteredEmployees.find((emp) => emp._id === selectedEmployeeId)?.name
													: "-- Select Employee --"}
											</span>

											<span
												className="material-symbols-outlined fs-20 arrow"
												style={{
													transform: desktopEmployeeDropdownOpen ? "rotate(-90deg)" : "rotate(90deg)",
													transition: "transform 0.3s ease",
													color: "var(--theme-color)",
												}}
											>
												keyboard_arrow_right
											</span>
										</div>

										{desktopEmployeeDropdownOpen && (
											<div onClick={(e) => e.stopPropagation()}>
												{Method.renderDropdownOptions({
													options: employeeDropdownOptions,
													activeValue: selectedEmployeeId,
													onSelect: (employeeId) => {
														setSelectedEmployeeId(employeeId);
														setDesktopEmployeeDropdownOpen(false);
													}
												})}
											</div>
										)}
									</div>
								</div>
							</div>

							<div className="global-search-container">
								<span className="material-symbols-outlined search-icon">search</span>
								<input
									type="text"
									placeholder="Search"
									className="search-input"
									maxLength={50}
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
							<button
								className="main-btn"
								onClick={handleReset}
								disabled={loading || !canModifyCurrent}
							>
								Reset
							</button>
							<button
								className="main-btn"
								onClick={handleSavePermissions}
								disabled={loading || !canModifyCurrent || (!selectedRoleId && !selectedEmployeeId)}
							>
								Save
							</button>
						</div>
					</div>

					<div className="permissions-filter-bar permissions-mobile-filter-bar">
						<div className="permissions-filter-item" ref={mobileRoleDropdownRef}>
							<div className="custom-dropdown">
								<div
									className="custom-dropdown-selected"
									onClick={(e) => {
										e.stopPropagation();
										setMobileRoleDropdownOpen((p) => !p);
										setMobileEmployeeDropdownOpen(false);
									}}
								>
									<span className="main-color">
										{selectedRoleId
											? userRoles.find((r) => r._id === selectedRoleId)?.role
											: "-- Select Role --"}
									</span>

									<span
										className="material-symbols-outlined fs-20 arrow"
										style={{
											transform: mobileRoleDropdownOpen ? "rotate(-90deg)" : "rotate(90deg)",
											transition: "transform 0.3s ease",
											color: "var(--theme-color)",
										}}
									>
										keyboard_arrow_right
									</span>
								</div>

								{mobileRoleDropdownOpen && (
									<div onClick={(e) => e.stopPropagation()}>
										{Method.renderDropdownOptions({
											options: roleDropdownOptions,
											activeValue: selectedRoleId,
											onSelect: (roleId) => {
												setSelectedRoleId(roleId);
												setSelectedEmployeeId("");
												setMobileRoleDropdownOpen(false);
											}
										})}
									</div>
								)}
							</div>
						</div>

						<div className="permissions-filter-item" ref={mobileEmployeeDropdownRef}>
							<div className="custom-dropdown">
								<div
									className="custom-dropdown-selected"
									onClick={(e) => {
										e.stopPropagation();
										setMobileEmployeeDropdownOpen((p) => !p);
										setMobileRoleDropdownOpen(false);
									}}
								>
									<span className="main-color">
										{selectedEmployeeId
											? filteredEmployees.find((emp) => emp._id === selectedEmployeeId)?.name
											: "-- Select Employee --"}
									</span>

									<span
										className="material-symbols-outlined fs-20 arrow"
										style={{
											transform: mobileEmployeeDropdownOpen ? "rotate(-90deg)" : "rotate(90deg)",
											transition: "transform 0.3s ease",
											color: "var(--theme-color)",
										}}
									>
										keyboard_arrow_right
									</span>
								</div>

								{mobileEmployeeDropdownOpen && (
									<div onClick={(e) => e.stopPropagation()}>
										{Method.renderDropdownOptions({
											options: employeeDropdownOptions,
											activeValue: selectedEmployeeId,
											onSelect: (employeeId) => {
												setSelectedEmployeeId(employeeId);
												setMobileEmployeeDropdownOpen(false);
											}
										})}
									</div>
								)}
							</div>
						</div>
					</div>

                                        {renderAccessRestrictionBanner()}
                                        {renderOverrideBanner()}

                                        <div className={`common-table-container ${!canModifyCurrent ? "permissions-table-readonly" : ""}`}>
                                                <div className="common-table-wrapper">
                                                        <table className="common-table">
                                                                <thead>
                                                                        <tr>
                                                                                <th className="common-table-th">Menu</th>
                                                                                <th className="common-table-th">
                                                                                        <div className="th-content">
                                                                                                <span className="mr-5">View</span>
                                                                                                {renderCheckbox(isColumnChecked("view"), () => toggleColumn("view"))}
                                                                                        </div>
                                                                                </th>
                                                                                <th className="common-table-th">
                                                                                        <div className="th-content">
                                                                                                <span className="mr-5">Add</span>
                                                                                                {renderCheckbox(isColumnChecked("insert"), () => toggleColumn("insert"))}
                                                                                        </div>
                                                                                </th>
                                                                                <th className="common-table-th">
                                                                                        <div className="th-content">
                                                                                                <span className="mr-5">Update</span>
                                                                                                {renderCheckbox(isColumnChecked("update"), () => toggleColumn("update"))}
                                                                                        </div>
                                                                                </th>
                                                                                <th className="common-table-th">
                                                                                        <div className="th-content">
                                                                                                <span className="mr-5">Delete</span>
                                                                                                {renderCheckbox(isColumnChecked("delete"), () => toggleColumn("delete"))}
                                                                                        </div>
                                                                                </th>
                                                                        </tr>
                                                                </thead>
                                                                <tbody>
                                                                        {filteredPermissions.length > 0 ? (
                                                                                filteredPermissions.map((item) => {
                                                                                        const itemKey = item._id || item.menu_id;
                                                                                        return (
                                                                                                <tr key={itemKey}>
                                                                                                        <td className="common-table-td">
                                                                                                                <div className="th-content">
                                                                                                                        <span className="mr-5">
                                                                                                                                {item.menu_name}
                                                                                                                                {item.istab === 1 && (
                                                                                                                                        <span
                                                                                                                                                style={{
                                                                                                                                                        marginLeft: "6px",
                                                                                                                                                        fontSize: "10px",
                                                                                                                                                        fontWeight: 700,
                                                                                                                                                        padding: "2px 6px",
                                                                                                                                                        borderRadius: "6px",
                                                                                                                                                        border: "1px solid rgba(var(--theme-color-rgb), 0.45)",
                                                                                                                                                        background: "rgba(var(--theme-color-rgb), 0.14)",
                                                                                                                                                        color: "var(--theme-color)",
                                                                                                                                                        verticalAlign: "middle",
                                                                                                                                                        letterSpacing: "0.5px"
                                                                                                                                                }}
                                                                                                                                        >
                                                                                                                                                TAB
                                                                                                                                        </span>
                                                                                                                                )}
                                                                                                                        </span>
                                                                                                                        {renderCheckbox(
                                                                                                                                isRowAllChecked(item),
                                                                                                                                () => toggleRow(itemKey),
                                                                                                                                !canModifyCurrent
                                                                                                                        )}
                                                                                                                </div>
                                                                                                        </td>
                                                                                                        <td className="common-table-td">
                                                                                                                {Method.tooltip(
                                                                                                                        item.view === 1 ? "Allowed" : "Denied",
                                                                                                                        renderCheckbox(item.view === 1, () => togglePermission(itemKey, "view"), !canModifyCurrent)
                                                                                                                )}
                                                                                                        </td>
                                                                                                        <td className="common-table-td">
                                                                                                                {Method.tooltip(
                                                                                                                        !isFieldAllowed(item, "insert")
                                                                                                                                ? "Not applicable for this menu"
                                                                                                                                : item.insert === 1 ? "Allowed" : "Denied",
                                                                                                                        renderCheckbox(
                                                                                                                                item.insert === 1,
                                                                                                                                () => togglePermission(itemKey, "insert"),
                                                                                                                                !canModifyCurrent,
                                                                                                                                !isFieldAllowed(item, "insert")
                                                                                                                        )
                                                                                                                )}
                                                                                                        </td>
                                                                                                        <td className="common-table-td">
                                                                                                                {Method.tooltip(
                                                                                                                        !isFieldAllowed(item, "update")
                                                                                                                                ? "Not applicable for this menu"
                                                                                                                                : item.update === 1 ? "Allowed" : "Denied",
                                                                                                                        renderCheckbox(
                                                                                                                                item.update === 1,
                                                                                                                                () => togglePermission(itemKey, "update"),
                                                                                                                                !canModifyCurrent,
                                                                                                                                !isFieldAllowed(item, "update")
                                                                                                                        )
                                                                                                                )}
                                                                                                        </td>
                                                                                                        <td className="common-table-td">
                                                                                                                {Method.tooltip(
                                                                                                                        !isFieldAllowed(item, "delete")
                                                                                                                                ? "Not applicable for this menu"
                                                                                                                                : item.delete === 1 ? "Allowed" : "Denied",
                                                                                                                        renderCheckbox(
                                                                                                                                item.delete === 1,
                                                                                                                                () => togglePermission(itemKey, "delete"),
                                                                                                                                !canModifyCurrent,
                                                                                                                                !isFieldAllowed(item, "delete")
                                                                                                                        )
                                                                                                                )}
                                                                                                        </td>
                                                                                                </tr>
                                                                                        );
                                                                                })
                                                                        ) : (
                                                                                <tr>
                                                                                        <td
                                                                                                className="common-table-td"
                                                                                                colSpan="5"
                                                                                                style={{ textAlign: "center", padding: "40px" }}
                                                                                        >
                                                                                                {Method.noDataFound()}
                                                                                        </td>
                                                                                </tr>
                                                                        )}
                                                                </tbody>
                                                        </table>
                                                </div>
                                        </div>
                                </div>
                                {Method.renderPopup(popup, () => Method.hidePopup(setPopup, popupTimer))}
                        </div>
                </>
        );
}

export default Permissions;
