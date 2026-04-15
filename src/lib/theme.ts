import type { AppSettingsData } from '@/store/app-store';

/** Color presets with oklch values */
const COLOR_PRESETS: Record<string, {
  primary: string;
  primaryFg: string;
  primaryLight: string;
  ring: string;
  chart: string;
  sidebarPrimary: string;
}> = {
  emerald: {
    primary: 'oklch(0.596 0.145 163.225)',
    primaryFg: 'oklch(0.985 0 0)',
    primaryLight: 'oklch(0.96 0.025 163)',
    ring: 'oklch(0.596 0.145 163.225)',
    chart: 'oklch(0.596 0.145 163.225)',
    sidebarPrimary: 'oklch(0.65 0.17 163)',
  },
  blue: {
    primary: 'oklch(0.623 0.214 259.815)',
    primaryFg: 'oklch(0.985 0 0)',
    primaryLight: 'oklch(0.96 0.03 259)',
    ring: 'oklch(0.623 0.214 259.815)',
    chart: 'oklch(0.623 0.214 259.815)',
    sidebarPrimary: 'oklch(0.65 0.2 259)',
  },
  violet: {
    primary: 'oklch(0.606 0.25 292.717)',
    primaryFg: 'oklch(0.985 0 0)',
    primaryLight: 'oklch(0.96 0.035 292)',
    ring: 'oklch(0.606 0.25 292.717)',
    chart: 'oklch(0.606 0.25 292.717)',
    sidebarPrimary: 'oklch(0.65 0.23 292)',
  },
  rose: {
    primary: 'oklch(0.645 0.246 16.439)',
    primaryFg: 'oklch(0.985 0 0)',
    primaryLight: 'oklch(0.96 0.035 16)',
    ring: 'oklch(0.645 0.246 16.439)',
    chart: 'oklch(0.645 0.246 16.439)',
    sidebarPrimary: 'oklch(0.65 0.22 16)',
  },
  amber: {
    primary: 'oklch(0.769 0.188 70.08)',
    primaryFg: 'oklch(0.985 0 0)',
    primaryLight: 'oklch(0.96 0.035 70)',
    ring: 'oklch(0.769 0.188 70.08)',
    chart: 'oklch(0.769 0.188 70.08)',
    sidebarPrimary: 'oklch(0.7 0.17 70)',
  },
  teal: {
    primary: 'oklch(0.704 0.191 180.699)',
    primaryFg: 'oklch(0.985 0 0)',
    primaryLight: 'oklch(0.96 0.03 180)',
    ring: 'oklch(0.704 0.191 180.699)',
    chart: 'oklch(0.704 0.191 180.699)',
    sidebarPrimary: 'oklch(0.65 0.17 180)',
  },
  orange: {
    primary: 'oklch(0.705 0.213 47.604)',
    primaryFg: 'oklch(0.985 0 0)',
    primaryLight: 'oklch(0.96 0.035 47)',
    ring: 'oklch(0.705 0.213 47.604)',
    chart: 'oklch(0.705 0.213 47.604)',
    sidebarPrimary: 'oklch(0.65 0.19 47)',
  },
  cyan: {
    primary: 'oklch(0.715 0.165 194.769)',
    primaryFg: 'oklch(0.985 0 0)',
    primaryLight: 'oklch(0.96 0.03 194)',
    ring: 'oklch(0.715 0.165 194.769)',
    chart: 'oklch(0.715 0.165 194.769)',
    sidebarPrimary: 'oklch(0.65 0.15 194)',
  },
};

/** Apply primary color to CSS custom properties */
export function applyPrimaryColor(colorName: string) {
  const opt = COLOR_PRESETS[colorName];
  if (!opt) return;
  const root = document.documentElement;
  root.style.setProperty('--primary', opt.primary);
  root.style.setProperty('--primary-foreground', opt.primaryFg);
  root.style.setProperty('--ring', opt.ring);
  root.style.setProperty('--chart-1', opt.chart);
  root.style.setProperty('--sidebar-primary', opt.sidebarPrimary);
  root.style.setProperty('--sidebar-primary-foreground', opt.primaryFg);
  root.style.setProperty('--sidebar-ring', opt.ring);
}

/** Apply sidebar style to CSS custom properties */
export function applySidebarStyle(style: 'dark' | 'light') {
  const root = document.documentElement;
  if (style === 'light') {
    root.style.setProperty('--sidebar', 'oklch(0.96 0.005 155)');
    root.style.setProperty('--sidebar-foreground', 'oklch(0.15 0.01 155)');
    root.style.setProperty('--sidebar-accent', 'oklch(0.92 0.01 155)');
    root.style.setProperty('--sidebar-accent-foreground', 'oklch(0.2 0.01 155)');
    root.style.setProperty('--sidebar-border', 'oklch(0.88 0.01 155)');
  } else {
    // Restore dark sidebar defaults
    root.style.setProperty('--sidebar', 'oklch(0.18 0.04 155)');
    root.style.setProperty('--sidebar-foreground', 'oklch(0.95 0.01 155)');
    root.style.setProperty('--sidebar-accent', 'oklch(0.25 0.06 155)');
    root.style.setProperty('--sidebar-accent-foreground', 'oklch(0.95 0.01 155)');
    root.style.setProperty('--sidebar-border', 'oklch(0.3 0.05 155)');
  }
}

/** Apply full theme from settings data */
export function applyTheme(settings: AppSettingsData) {
  if (settings.primaryColor && settings.primaryColor !== 'emerald') {
    applyPrimaryColor(settings.primaryColor);
  }
  if (settings.sidebarStyle && settings.sidebarStyle !== 'dark') {
    applySidebarStyle(settings.sidebarStyle);
  }
}
