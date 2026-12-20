import React from "react";
import ReactECharts from "echarts-for-react";
import { Config } from "./Init.js";


const EChartPie = ({ data }) => {
  const [, setCurrentTheme] = React.useState(() => Config.themeColors[0]);
  const [isWhite, setIsWhite] = React.useState(() => {
    try {
      const attr = document.documentElement?.getAttribute("data-theme") || "";
      return attr.toLowerCase() === "white" || document.body?.classList?.contains("white-theme");
    } catch {
      return false;
    }
  });

  React.useEffect(() => {
    const handleThemeChange = () => {
      setCurrentTheme(Config.themeColors[0]);
    };
    const handleModeChange = () => {
      const attr = document.documentElement?.getAttribute("data-theme") || "";
      setIsWhite(attr.toLowerCase() === "white" || document.body?.classList?.contains("white-theme"));
    };
    window.addEventListener("themeColorChanged", handleThemeChange);
    window.addEventListener("themeModeChanged", handleModeChange);
    window.addEventListener("adminDataUpdated", handleModeChange);
    return () => {
      window.removeEventListener("themeColorChanged", handleThemeChange);
      window.removeEventListener("themeModeChanged", handleModeChange);
      window.removeEventListener("adminDataUpdated", handleModeChange);
    };
  }, []);

  // Filter out items with 0 value and remove "Other"
  const filteredData = (data || []).filter(
    (item) => item.value > 0 && item.name?.toLowerCase() !== "other"
  );

  const colors = Config.themeColors;
  const labelColor = isWhite ? "#334155" : "#cbd5e1";

  const option = {
    backgroundColor: "transparent",
    color: colors,
    tooltip: {
      trigger: "item",
      backgroundColor: isWhite ? "rgba(255, 255, 255, 0.96)" : "rgba(18, 22, 28, 0.95)",
      borderColor: "rgba(var(--theme-color-rgb), 0.35)",
      borderWidth: 1,
      padding: [12, 16],
      borderRadius: 8,
      textStyle: {
        color: isWhite ? "#0f172a" : "#e5e7eb",
        fontSize: 13,
      },
      extraCssText: isWhite
        ? "box-shadow: 0 8px 24px rgba(15, 23, 42, 0.14); backdrop-filter: blur(8px);"
        : "box-shadow: 0 6px 16px rgba(0,0,0,0.35); backdrop-filter: blur(8px);",
      formatter: (p) => {
        const titleColor = isWhite ? "#0f172a" : "#f1f5f9";
        const subColor = isWhite ? "#475569" : "#94a3b8";
        return `
          <div style="margin-bottom: 6px; font-weight: 700; color: ${titleColor}; font-size: 14px;">${p.name}</div>
          <div style="color: ${subColor}; font-size: 13px;">Count : <span style="font-weight: 700; color: ${titleColor};">${p.value}</span> (${p.percent}%)</div>
        `;
      },
    },
    legend: {
      show: true,
      bottom: "0%",
      left: "center",
      icon: "circle",
      itemWidth: 12,
      itemHeight: 12,
      textStyle: {
        color: labelColor,
        fontSize: 12,
      },
    },
    series: [
      {
        type: "pie",
        radius: "65%",
        center: ["50%", "42%"],
        avoidLabelOverlap: true,
        itemStyle: {
          borderRadius: 4,
          borderWidth: 2,
        },
        label: {
          show: true,
          position: "outside",
          formatter: "{b}",
          color: labelColor,
          fontSize: 12,
        },
        labelLine: {
          show: true,
          smooth: 0.2,
          length: 15,
          length2: 20,
        },
        emphasis: {
          scale: true,
          scaleSize: 2,
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: "rgba(0, 0, 0, 0.4)",
          },
        },
        data: filteredData.map((item, index) => {
          const hex = colors[index % colors.length];
          const r = parseInt(hex.slice(1, 3), 16);
          const g = parseInt(hex.slice(3, 5), 16);
          const b = parseInt(hex.slice(5, 7), 16);
          return {
            ...item,
            itemStyle: {
              color: `rgba(${r}, ${g}, ${b}, 0.3)`,
              borderColor: hex,
              shadowBlur: 8,
              shadowColor: "rgba(0,0,0,0.15)",
              shadowOffsetY: 4,
              shadowOffsetX: 2,
            },
          };
        }),
      },
    ],
  };

  return <ReactECharts option={option} notMerge={true} lazyUpdate={true} style={{ height: 260, width: "100%" }} />;
};

export default EChartPie;
