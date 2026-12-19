import NoOrderFound from "../assets/NoOrderFound.png"
import MoonlightCafeLogoSquare from "../assets/MoonlightCafeLogoSquare-47d9a8.png"
import MoonlightCafeLogo from "../assets/MoonlightCafeLogo-47d9a8.png"
import MoonlightCafeText from "../assets/MoonlightCafeText.png"
import ServerNotReachable from "../assets/ServerNotReachable.png"
import PageNotFound from "../assets/PageNotFound.png"
import NoDataFound from "../assets/NoDataFound.png"
import ThankYou from "../assets/ThankYou.png"
import GoogleLogo from "../assets/GoogleLogo.png"

class Config {
        constructor() {
                this.baseThemeColors = [
                        { name: "Mint Green", code: "#47d9a8" },
                        { name: "Lime Green", code: "#91cc75" },
                        { name: "Emerald", code: "#2ecc71" },
                        { name: "Jade Teal", code: "#3ba272" },
                        { name: "Electric Aqua", code: "#36d1dc" },
                        { name: "Cyan Wave", code: "#00d2d3" },
                        { name: "Sky Blue", code: "#73c0de" },
                        { name: "Ocean Azure", code: "#00a8ff" },
                        { name: "Royal Blue", code: "#3867d6" },
                        { name: "Indigo", code: "#5470c6" },
                        { name: "Neon Violet", code: "#8c7ae6" },
                        { name: "Amethyst", code: "#a55eea" },
                        { name: "Velvet Orchid", code: "#9a60b4" },
                        { name: "Rose Pink", code: "#ea7ccc" },
                        { name: "Flamingo Coral", code: "#ff6b81" },
                        { name: "Crimson Ruby", code: "#ff4757" },
                        { name: "Sunset Orange", code: "#fac858" },
                        { name: "Goldenrod", code: "#f7b731" },
                        { name: "Tangerine Fire", code: "#fa8231" },
                        { name: "Copper Gold", code: "#e58e26" }
                ];
                this.themeModes = [
                        { name: "Dark Theme", code: "dark", label: "Dark Mode", icon: "dark_mode", desc: "Dark charcoal midnight contrast" },
                        { name: "White Theme", code: "white", label: "White Mode", icon: "light_mode", desc: "Clean bright illuminated mode" }
                ];
                this.backdropStyles = [
                        { name: "Translucent Glass", code: 0, label: "Transparent", icon: "blur_on", desc: "Dynamic background slideshow with frosted glass" },
                        { name: "Solid Matte", code: 1, label: "Solid", icon: "contrast", desc: "Distraction-free solid background" }
                ];
                this.themeCompanions = {
                        "#47d9a8": "#91cc75",
                        "#91cc75": "#47d9a8",
                        "#2ecc71": "#47d9a8",
                        "#3ba272": "#2ecc71",
                        "#36d1dc": "#73c0de",
                        "#00d2d3": "#36d1dc",
                        "#73c0de": "#36d1dc",
                        "#00a8ff": "#73c0de",
                        "#3867d6": "#5470c6",
                        "#5470c6": "#73c0de",
                        "#8c7ae6": "#a55eea",
                        "#a55eea": "#9a60b4",
                        "#9a60b4": "#ea7ccc",
                        "#ea7ccc": "#9a60b4",
                        "#ff6b81": "#ea7ccc",
                        "#ff4757": "#ff6b81",
                        "#fac858": "#fc8452",
                        "#f7b731": "#fac858",
                        "#fa8231": "#fac858",
                        "#e58e26": "#f7b731",
                        "#fc8452": "#fac858",
                        "#ee6666": "#fc8452"
                };
                this._themeColors = [...this.baseThemeColors];
                // this.backendurl = "http://192.168.1.4:8080/moonlightcafe/v1/";
                this.backendurl = "https://api-moonlightcafe.onrender.com/moonlightcafe/v1/";
                this.accesskey = "Moonlight_Cafe_A4C9D2F1-5F21-A5E7-4C8B-C1D9B6F0A277"
                this.issuer = "web"
                this.upiId = "jainilam75-1@okhdfcbank"
                this.moonlightcafelogo = MoonlightCafeLogo
                this.moonlightcafetext = MoonlightCafeText
                this.moonlightcafelogosquare = MoonlightCafeLogoSquare
                this.pagenotfoundimg = PageNotFound
                this.ordernotfoundimg = NoOrderFound
                this.servernotreachableimg = ServerNotReachable
                this.nodatafoundimg = NoDataFound
                this.thankyouimg = ThankYou
                this.googleLogo = GoogleLogo
                this.icons = {
                        sort: "sync_alt",
                        sort_asc: "arrow_upward",
                        sort_desc: "arrow_downward"
                }
                this.Sevice_type = [
                        { label: "Dine in", value: 1 },
                        { label: "Take Away", value: 2 },
                        // { label: "Reservation", value: 3 },
                ];
                this.Payment_type = [
                        { label: "Cash", value: 1 },
                        { label: "UPI", value: 2 }
                ];
                this.Time_Ranges = [
                        { label: "Today", value: "today" },
                        { label: "Yesterday", value: "yesterday" },
                        { label: "This Week", value: "this_week" },
                        { label: "Last Week", value: "last_week" },
                        { label: "Last 7 Days", value: "last_7_days" },
                        { label: "This Month", value: "this_month" },
                        { label: "Last Month", value: "last_month" },
                        { label: "Last 28 Days", value: "last_28_days" },
                        { label: "This Year", value: "this_year" },
                        { label: "Custom", value: "custom" }
                ];

                // Preload all images so they don't load half-half when first used
                const imagesToPreload = [
                        this.moonlightcafelogo,
                        this.moonlightcafetext,
                        this.moonlightcafelogosquare,
                        this.pagenotfoundimg,
                        this.ordernotfoundimg,
                        this.servernotreachableimg,
                        this.nodatafoundimg,
                        this.thankyouimg,
                        this.googleLogo
                ];
                imagesToPreload.forEach(src => {
                        if (src) {
                                const img = new Image();
                                img.src = src;
                        }
                });
        }

        get themeColors() {
                let current = null;
                try {
                        if (typeof window !== "undefined") {
                                current = window.localStorage.getItem("themecolor");
                                if (!current) {
                                        const admindata = window.localStorage.getItem("admindata");
                                        if (admindata) {
                                                const parsed = JSON.parse(admindata);
                                                current = parsed.themecolor;
                                        }
                                }
                                if (!current && typeof document !== "undefined" && document.documentElement?.style) {
                                        current = document.documentElement.style.getPropertyValue("--theme-color")?.trim();
                                }
                        }
                } catch (e) { }

                const hexList = (this.baseThemeColors || []).map(c => typeof c === 'string' ? c : c.code);
                const primary = current || (this._themeColors && this._themeColors[0]) || hexList[0] || "#47d9a8";
                const primaryLower = primary.toLowerCase();
                const companionHex = this.themeCompanions && this.themeCompanions[primaryLower];
                const fallbackSecondary = hexList.find(c => c.toLowerCase() !== primaryLower) || "#91cc75";
                const secondary = companionHex || fallbackSecondary;
                const secondaryLower = secondary.toLowerCase();

                const rest = hexList.filter(
                        c => c.toLowerCase() !== primaryLower && c.toLowerCase() !== secondaryLower
                );

                return [primary, secondary, ...rest];
        }

        set themeColors(val) {
                if (Array.isArray(val) && val.length > 0) {
                        this.baseThemeColors = val;
                        this._themeColors = val;
                }
        }
}

export default Config