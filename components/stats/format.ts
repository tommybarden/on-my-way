// Shared formatting and colors for the statistics components

// One series, so one color: the app's red accent, checked for contrast on both themes
export const BAR_COLOR = "#e5484d";
// Neutral grey for the "Övrigt" remainder, readable on both themes
export const OTHER_COLOR = "#8b8d98";

export const monthName = (month: number, style: "short" | "long") =>
    new Intl.DateTimeFormat("sv-SE", {month: style, timeZone: "UTC"})
        .format(new Date(Date.UTC(2000, month - 1, 1)))
        .replace(".", "");

export const formatDecimal = (value: number) =>
    new Intl.NumberFormat("sv-SE", {maximumFractionDigits: 1}).format(value);

// Rounds the axis maximum up to 1, 2 or 5 times a power of ten, with ~4 gridlines
export const niceAxis = (max: number) => {
    const rough = Math.max(max, 1) / 4;
    const power = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough) ?? rough;
    const stepSize = Math.max(1, step);
    const top = Math.ceil(Math.max(max, 1) / stepSize) * stepSize;

    return {top, ticks: Array.from({length: top / stepSize + 1}, (_, i) => i * stepSize)};
};

// weekday: 0 = Monday ... 6 = Sunday
export const weekdayName = (weekday: number, style: "short" | "long") =>
    new Intl.DateTimeFormat("sv-SE", {weekday: style, timeZone: "UTC"})
        .format(new Date(Date.UTC(2024, 0, 1 + weekday))) // 1 January 2024 was a Monday
        .replace(".", "");
