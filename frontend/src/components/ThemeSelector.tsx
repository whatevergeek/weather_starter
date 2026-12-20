import { useEffect, useState } from 'react';

const THEME_STORAGE_KEY = 'weather-starter-theme';
const THEMES = [
  { id: 'apple', label: 'Apple' },
  { id: 'skyglass', label: 'Skyglass' },
  { id: 'monsoon-signal', label: 'Monsoon Signal' },
  { id: 'sunroom', label: 'Sunroom' },
  { id: 'field-journal', label: 'Field Journal' },
  { id: 'radar-room', label: 'Radar Room' },
] as const;

type ThemeId = (typeof THEMES)[number]['id'];

function readTheme(): ThemeId {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return THEMES.find((theme) => theme.id === stored)?.id ?? 'apple';
  } catch {
    return 'apple';
  }
}

export function ThemeSelector() {
  const [theme, setTheme] = useState<ThemeId>(readTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // The selected theme still works for this session when storage is unavailable.
    }
  }, [theme]);

  return (
    <label className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-slate-950/20 py-1 pl-3 pr-1.5 text-xs text-white/75 backdrop-blur-xl">
      <span>Theme</span>
      <select
        aria-label="Theme"
        value={theme}
        onChange={(event) => setTheme(event.target.value as ThemeId)}
        className="cursor-pointer rounded-full border border-white/10 bg-white/10 px-2.5 py-1.5 font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-white/50 [&>option]:bg-slate-800 [&>option]:text-white"
      >
        {THEMES.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </select>
    </label>
  );
}
