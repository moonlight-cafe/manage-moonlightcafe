import axios from "axios";
import { Method, Config } from './Init.js'
import { getFCMToken } from "./firebase.js";

const canRequestNotificationPermission = () =>
        typeof window !== "undefined" &&
        "Notification" in window &&
        typeof Notification.requestPermission === "function";

axios.interceptors.request.use(
        (config) => {
                let authData = Method.getCookie("authdata");

                if (typeof authData === "string") {
                        try { authData = JSON.parse(authData); }
                        catch { authData = {}; }
                }

                if (authData?.token) config.headers.token = `Bearer ${authData.token}`;
                if (authData?.uid) config.headers.uid = authData.uid;
                if (authData?.uniqueid) config.headers.unqkey = authData.uniqueid;
                if (authData?.name) config.headers.username = authData.name;
                if (typeof window !== "undefined") {
                        const path = window.location.pathname || "";
                        config.headers.pagename = path.replace(/^\//, "");
                }
                config.headers.platform = "web"
                return config;
        },
        (error) => Promise.reject(error)
);

// 🔄 Auto Update Cookie + Logout on 401
axios.interceptors.response.use(
        (response) => {
                const refreshedToken = response.headers?.token || response.headers?.key;
                if (refreshedToken) {
                        let authData = Method.getCookie("authdata");
                        if (typeof authData === "string") {
                                try { authData = JSON.parse(authData); } catch { authData = {}; }
                        }
                        if (authData && typeof authData === "object") {
                                authData.token = refreshedToken;
                                if (response.headers?.uid) authData.uid = response.headers.uid;
                                if (response.headers?.unqkey) authData.uniqueid = response.headers.unqkey;
                                Method.setCookie("authdata", authData);
                        }
                }

                if (localStorage.getItem("admin_remember_me") === "true") {
                        const admindata = Method.getCookie("admindata");
                        if (admindata) {
                                try { Method.setCookie("admindata", JSON.parse(admindata)); } catch (e) { }
                        }
                        const authdata = Method.getCookie("authdata");
                        if (authdata) {
                                try { Method.setCookie("authdata", JSON.parse(authdata)); } catch (e) { }
                        }
                }
                return response;
        },
        (error) => {
                if (error.response && error.response.status === 401) {
                        localStorage.clear();
                        sessionStorage.clear();

                        document.cookie.split(";").forEach(cookie => {
                                const name = cookie.split("=")[0].trim();
                                document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
                        });

                        if (window.location.pathname !== '/login') {
                                window.location.href = `/login?page=${window.location.pathname}${window.location.search}`;
                        } else {
                                window.location.href = "/login";
                        }
                } else if (!error.response || error.code === "ERR_NETWORK") {
                        if (typeof window !== "undefined") {
                                window.dispatchEvent(new Event('server-unreachable'));
                        }
                }
                return Promise.reject(error);
        }
);

export default class APIs {

        // 🔒 SAFE POST
        async safePost(url, body = {}, headers = {}) {
                try {
                        const response = await axios.post(`${Config.backendurl}${url}`, body, { headers });
                        const newToken = response.headers?.token || response.headers?.key;
                        if (response.data.status === 200 && newToken) {
                                let authCookie = Method.getCookie("authdata");
                                if (typeof authCookie === "string") {
                                        try { authCookie = JSON.parse(authCookie); } catch { authCookie = {}; }
                                }
                                if (!authCookie || typeof authCookie !== "object") authCookie = {};
                                authCookie.token = newToken;
                                if (response.headers?.uid) authCookie.uid = response.headers.uid;
                                if (response.headers?.unqkey) authCookie.uniqueid = response.headers.unqkey;
                                Method.setCookie("authdata", authCookie);
                        }
                        return { ...response.data, __headers: response.headers };
                } catch (error) {
                        if (error.response) return error.response.data;
                        return { status: 500, message: "Server Not Reachable" };
                }
        }

        // 🗑️ SAFE DELETE
        async safeDelete(url, data = {}) {
                try {
                        const response = await axios.delete(`${Config.backendurl}${url}`, { data });
                        return response.data;
                } catch (error) {
                        if (error.response) return error.response.data;
                        return { status: 500, message: "Server Not Reachable" };
                }
        }

        // 🔑 AUTH
        async GetAccessToken(email, rememberMe = false) {

                document.cookie.split(";").forEach(cookie => {
                        const name = cookie.split("=")[0].trim();
                        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
                });

                const unqkey = Method.generateRandomString(25);
                const unqid = Method.generateuuid();
                const mainKey = Config.accesskey;
                const id = Method.generateRandomNumber(4);
                const key = Method.secureHash(mainKey, unqkey, unqid, id);

                const headers = { key, unqkey, unqid, issuer: Config.issuer, code: email, id, rememberme: rememberMe };

                const result = await this.safePost("getaccesstoken", {}, headers);
                return result;
        }

        requestNotificationTokenSafely() {
                if (!canRequestNotificationPermission()) return;
                try {
                        Promise.resolve(Notification.requestPermission())
                                .then(async (permission) => {
                                        if (permission === "granted") {
                                                const token = await getFCMToken();
                                                if (token) {
                                                        await this.GetDeviceToken(token);
                                                }
                                        }
                                })
                                .catch(() => null);
                } catch {
                        // Notification API may be restricted on non-HTTPS origins
                }
        }

        async Login(email, password) {
                const result = await this.safePost("admin/login", { email, password });
                if (result.status === 200 && !result.requires2FA) {
                        Method.setCookie("admindata", result.data);
                        if (result.permission) {
                                Method.setPermissions(result.permission);
                        }
                        this.requestNotificationTokenSafely();
                        await this.LoginData(result.data)
                }
                return result;
        }

        async VerifyAdmin2FA(email, tempToken, code) {
                const result = await this.safePost("auth/2fa/verify", { email, tempToken, code });
                if (result.status === 200) {
                        Method.setCookie("admindata", result.data);
                        if (result.permission) {
                                Method.setPermissions(result.permission);
                        }
                        this.requestNotificationTokenSafely();
                        await this.LoginData(result.data);
                }
                return result;
        }

        async LoginData(userdata) {
                const result = await this.safePost("logindata", {});
                if (result.status === 200) {
                        if (result.data && Object.keys(result.data).length > 0) {
                                Method.setCookie("admindata", result.data);
                                Method.setCookie("userdata", result.data);
                                localStorage.setItem("admindata", JSON.stringify(result.data));
                                localStorage.setItem("userdata", JSON.stringify(result.data));
                                sessionStorage.setItem("admindata", JSON.stringify(result.data));
                                sessionStorage.setItem("userdata", JSON.stringify(result.data));

                                if (result.data.themecolor) {
                                        Method.applyThemeColor(result.data.themecolor);
                                        Method.setCookie("themecolor", result.data.themecolor);
                                        localStorage.setItem("themecolor", result.data.themecolor);
                                        sessionStorage.setItem("themecolor", result.data.themecolor);
                                        window.dispatchEvent(new CustomEvent("themeColorChanged", { detail: { themecolor: result.data.themecolor } }));
                                }
                                if (result.data.darkmodeaccess !== undefined) {
                                        Method.setCookie("theme", result.data.darkmodeaccess ? "dark" : "light");
                                        localStorage.setItem("theme", result.data.darkmodeaccess ? "dark" : "light");
                                        sessionStorage.setItem("theme", result.data.darkmodeaccess ? "dark" : "light");
                                        window.dispatchEvent(new Event("themeChanged"));
                                }
                                if (result.data.hasUnreadNotifications !== undefined) {
                                        window.dispatchEvent(new CustomEvent("unreadNotifUpdated", { detail: { hasUnread: result.data.hasUnreadNotifications } }));
                                }
                                window.dispatchEvent(new CustomEvent("adminDataUpdated", { detail: result.data }));
                        }
                        if (result.permission) {
                                Method.setPermissions(result.permission);
                                window.dispatchEvent(new CustomEvent("permissionsUpdated", { detail: result.permission }));
                        }
                        if (result.menus || result.menudata || result.menudetails) {
                                const menus = result.menus || result.menudata || result.menudetails || [];
                                Method.setCookie("menus", menus);
                                Method.setCookie("menudetails", menus);
                                localStorage.setItem("menus", JSON.stringify(menus));
                                localStorage.setItem("menudetails", JSON.stringify(menus));
                                sessionStorage.setItem("menus", JSON.stringify(menus));
                                sessionStorage.setItem("menudetails", JSON.stringify(menus));
                                window.dispatchEvent(new CustomEvent("menusUpdated", { detail: menus }));
                        }
                        if (result.bgimgs) {
                                Method.setCookie("backgroundimgs", result.bgimgs);
                                localStorage.setItem("backgroundimgs", JSON.stringify(result.bgimgs));
                                sessionStorage.setItem("backgroundimgs", JSON.stringify(result.bgimgs));
                        }
                }
                return result;
        }

        async DashboardCount(from, to) {
                return await this.safePost("dashboard/count", { from, to });
        }

        async DashboardPaymentMethod(from, to) {
                return await this.safePost("dashboard/payment-method", { from, to });
        }

        async DashboardServiceType(from, to) {
                return await this.safePost("dashboard/service-type", { from, to });
        }

        async DashboardRevenueTrend(from, to) {
                return await this.safePost("dashboard/revenue-trend", { from, to });
        }

        async DashboardTopItems(from, to) {
                return await this.safePost("dashboard/top-items", { from, to });
        }

        async DashboardRecentOrders(from, to) {
                return await this.safePost("dashboard/recent-orders", { from, to });
        }

        async GoogleLogin(name, email, number) {
                const result = await this.safePost("employee/google/login", { name, email, number });
                if (result.status === 200) {
                        const employeeData = result.data || {
                                _id: result._id,
                                name: result.name,
                                email: result.email,
                                number: result.number,
                                role: result.role,
                                empid: result.empid
                        };
                        Method.setCookie("admindata", employeeData);
                        if (result.permission) {
                                Method.setPermissions(result.permission);
                        }
                        this.requestNotificationTokenSafely();
                        await this.LoginData(employeeData)
                }
                return result;
        }

        async GetDeviceToken(token) {
                const result = await this.safePost("getdevicetoken", { token });

                return result
        }

        async ChangeForgotPassword(email, password, cnfpassword, token) {
                const result = await this.safePost("emp/change/forgot/password", { email, password, cnfpassword, token });
                if (result.status === 200 && result.token) {
                        localStorage.setItem("token", result.token);
                        Method.setCookie("customerdata", result);
                }
                return result;
        }

        async ChangeTheme(id, darkmodeaccess) {
                const result = await this.safePost("emp/change/theme", { _id: id, darkmodeaccess: darkmodeaccess });
                if (result.status === 200) {
                        const admin = Method.getCookie("admindata");

                        if (!admin) return;

                        const updated = {
                                ...JSON.parse(admin),
                                darkmodeaccess: darkmodeaccess
                        };

                        Method.setCookie("admindata", updated);
                }
                return result;
        }

        async ChangeThemeMode(id, thememode) {
                const normalized = thememode.toLowerCase() === "light" ? "white" : thememode.toLowerCase();
                const result = await this.safePost("emp/theme-mode/update", { _id: id, thememode: normalized });
                if (result.status === 200) {
                        const admin = Method.getCookie("admindata");
                        if (admin) {
                                const updated = {
                                        ...JSON.parse(admin),
                                        thememode: normalized
                                };
                                Method.setCookie("admindata", updated);
                        }
                }
                return result;
        }

        async Logout() {
                const result = await this.safePost("logout", {});

                if (result.status === 200) {
                        localStorage.clear();
                        sessionStorage.clear();

                        document.cookie.split(";").forEach(cookie => {
                                const name = cookie.split("=")[0].trim();
                                document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
                        });
                }

                return { status: 200, message: "Logged out successfully" };
        }

        fetchCustomerSupport(pageno = 1, pagelimit = 20, sort = { _id: -1 }, filter = {}, projection = {}, searchtext = "") {
                return this.safePost(`contactus`, {
                        paginationinfo: { pageno, pagelimit, sort, projection, filter },
                        searchtext
                });
        }

        ResolveCustomerSupport(id, remark) {
                return this.safePost(`resolve/contactus`, { _id: id, remark: remark, iscompleted: 1 });
        }

        // 🔔 NOTIFICATIONS
        ListNotification(pageno = 1, pagelimit = 10, sort = { _id: -1 }, filter = {}, projection = {}, searchtext = "") {
                return this.safePost(`notification/list`, {
                        paginationinfo: { pageno, pagelimit, sort, projection, filter },
                        searchtext
                });
        }

        ReadNotification(payload) {
                return this.safePost(`notification/read`, payload);
        }

        // 🍽️ Background
        fetchBackground() {
                return this.safePost(`background/list`, {});
        }

        CreateUpdateBackground(route = "add", payload) {
                return this.safePost(`background/${route}`, payload);
        }

        RemoveBackground(id) {
                return this.safeDelete(`background/delete`, { _id: id });
        }

        // 🍽️ MENUS
        fetchMenus(pageno = 1, pagelimit = 20, sort = { _id: -1 }, filter = {}, projection = {}, searchtext = "") {
                return this.safePost(`menu/list`, {
                        paginationinfo: { pageno, pagelimit, sort, projection, filter },
                        searchtext
                });
        }

        CreateUpdateMenus(route = "add", payload) {
                return this.safePost(`menu/${route}`, payload);
        }

        RemoveMenus(id) {
                return this.safeDelete(`menu/remove`, { _id: id });
        }

        // 🍛 FOOD ITEMS
        fetchFoodItems(pageno = 1, pagelimit = 20, sort = { number: 1 }, filter = {}, projection = {}, searchtext = "") {
                return this.safePost(`fooditems/list`, {
                        paginationinfo: { pageno, pagelimit, sort, projection, filter },
                        searchtext
                });
        }

        CreateUpdateFoodItems(route = "add", payload) {
                return this.safePost(`fooditems/${route}`, payload);
        }

        RemoveFoodItems(id) {
                return this.safeDelete(`fooditems/remove`, { _id: id });
        }

        // 🗂️ CATEGORY
        fetchCategory(pageno = 1, pagelimit = 20, sort = { number: 1 }, filter = {}, projection = {}, searchtext = "") {
                return this.safePost(`category/list`, {
                        paginationinfo: { pageno, pagelimit, sort, projection, filter },
                        searchtext
                });
        }

        CreateUpdateCategory(route = "add", payload) {
                return this.safePost(`category/${route}`, payload);
        }

        RemoveCategory(id) {
                return this.safeDelete(`category/remove`, { _id: id });
        }

        // 🪑 TABLES
        fetchTables(pageno = 1, pagelimit = 20, sort = { number: 1 }, filter = {}, projection = {}, searchtext = "") {
                return this.safePost(`tables/list`, {
                        paginationinfo: { pageno, pagelimit, sort, projection, filter },
                        searchtext
                });
        }

        CreateUpdateTables(route = "add", payload) {
                return this.safePost(`table/${route}`, payload);
        }

        RemoveTables(id) {
                return this.safeDelete(`table/remove`, { _id: id });
        }

        AdminFreeTable(id) {
                return this.safePost(`table/admin/free`, { _id: id });
        }

        // 👤 CUSTOMER
        fetchCustomerDetails(pageno = 1, pagelimit = 20, sort = { number: 1 }, filter = {}, projection = {}, searchtext = "") {
                return this.safePost(`customer/list`, {
                        paginationinfo: { pageno, pagelimit, sort, projection, filter },
                        searchtext
                });
        }

        fetchCustomerSummary(customerid) {
                return this.safePost(`customer/summary`, { customerid });
        }

        // 👤 EMPLOYEE USER ROLES

        fetchUserRoles(pageno = 1, pagelimit = 20, sort = { number: 1 }, filter = {}, projection = {}, searchtext = "") {
                return this.safePost(`userroles/list`, {
                        paginationinfo: { pageno, pagelimit, sort, projection, filter },
                        searchtext
                });
        }

        AddUserRole(data) {
                return this.safePost("userroles/add", data);
        }

        UpdateUserRole(data) {
                return this.safePost("userroles/update", data);
        }

        RemoveUserRole(id) {
                return this.safeDelete(`userroles/delete`, { _id: id });
        }

        // 👤 EMPLOYEES
        fetchEmployees(pageno = 1, pagelimit = 20, sort = { number: 1 }, filter = {}, projection = {}, searchtext = "") {
                return this.safePost(`employee/list`, {
                        paginationinfo: { pageno, pagelimit, sort, projection, filter },
                        searchtext
                });
        }

        // 🔐 PERMISSIONS
        ListPermissions(payload) {
                return this.safePost(`permissions/list`, payload);
        }

        AddUpdatePermissions(payload) {
                return this.safePost(`permissions/addupdate`, payload);
        }

        GetPermissionOverrides(payload) {
                return this.safePost(`permissions/overrides`, payload);
        }

        ClearIndividualPermissions(payload) {
                return this.safePost(`permissions/overrides/clear`, payload);
        }

        AddEmployees(payload) {
                return this.safePost(`employee/add`, payload);
        }

        UpdateEmployees(payload) {
                return this.safePost(`employee/update`, payload);
        }

        UpdateEmployeeThemeColor(payload) {
                return this.safePost(`emp/theme/update`, payload);
        }

        UpdateProfile(payload) {
                return this.safePost(`emp/update/profile`, payload);
        }

        UpdateEmpStatus(payload) {
                return this.safePost(`employee/toggle/status`, payload);
        }

        Setup2FA() {
                return this.safePost("emp/2fa/setup", {});
        }

        Enable2FA(code) {
                return this.safePost("emp/2fa/enable", { code });
        }

        Disable2FA(code) {
                return this.safePost("emp/2fa/disable", { code });
        }

        // 💰 PAYMENTS
        ListPendingPayments(pageno = 1, pagelimit = 20, sort = { number: 1 }, filter = {}, projection = {}, searchtext = "") {
                return this.safePost(`list/orders`, {
                        paginationinfo: { pageno, pagelimit, sort, projection, filter },
                        searchtext
                });
        }

        AdminPaymentVerify(orderId, customerid, url) {
                return this.safePost(`admin/payments/received`, { _id: orderId, customerid, url, status: 2 });
        }

        // 🔐 OTP
        SendOTP(email) {
                return this.safePost(`admin/send/otp`, { email });
        }

        VerifyOTP(email, otp) {
                return this.safePost(`verify/otp`, { email, otp });
        }

        async VerifyResetToken(token, email) {
                return this.safePost("verify/otp/token", { token, email });
        }

        async ListRating(pageno = 1, pagelimit = 20, sort = { number: 1 }, filter = {}, projection = {}, searchtext = "") {
                return this.safePost("rating", {
                        paginationinfo: { pageno, pagelimit, sort, projection, filter },
                        searchtext
                });
        }

        fetchShiftTimes(pageno = 1, pagelimit = 50, sort = { _id: -1 }, filter = {}, projection = {}, searchtext = "") {
                return this.safePost(`shift/time/list`, {
                        paginationinfo: { pageno, pagelimit, sort, projection, filter },
                        searchtext
                });
        }

        CreateShiftTime(payload) {
                return this.safePost(`shift/time/add`, payload);
        }

        fetchShiftAssigns(pageno = 1, pagelimit = 50, sort = { _id: -1 }, filter = {}, projection = {}, searchtext = "") {
                return this.safePost(`shift/assign/list`, {
                        paginationinfo: { pageno, pagelimit, sort, projection, filter },
                        searchtext
                });
        }

        CreateShiftAssign(payload) {
                return this.safePost(`shift/assign/add`, payload);
        }

        UpdateShiftAssign(payload) {
                return this.safePost(`shift/assign/update`, payload);
        }

        RemoveShiftAssign(id) {
                return this.safePost(`shift/assign/delete`, { _id: id });
        }

        // ⚙️ SETTINGS
        GetSettings() {
                return this.safePost(`settings/get`, {});
        }

        UpdateSettings(payload) {
                return this.safePost(`settings/update`, payload);
        }

        ToggleShopStatus(isOpen) {
                return this.safePost(`settings/toggle-status`, { isOpen });
        }

        // 🔥 RUNNING ORDERS
        ListRunningOrders(payload = {}) {
                return this.safePost(`orders/running`, payload);
        }
}
