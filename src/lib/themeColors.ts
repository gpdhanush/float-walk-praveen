const materialColor = (
  light: string,
  dark: string,
  lightForeground = '0 0% 100%',
  lightRing = light,
) => ({
  light: { primary: light, primaryForeground: lightForeground, ring: lightRing },
  dark: { primary: dark, primaryForeground: '0 0% 100%', ring: dark },
});

const softIndigo = materialColor('242 41% 58%', '242 41% 58%');

export const themeColors = {
  // Existing profiles persist this key; keep it as an alias for the new default.
  blue500: softIndigo,
  softIndigo,
  red500: materialColor('0 74% 50%', '0 84% 62%'),
  pink500: materialColor('340 82% 52%', '340 82% 65%'),
  purple500: materialColor('270 70% 50%', '270 80% 65%'),
  deepPurple500: materialColor('255 65% 50%', '255 80% 66%'),
  indigo500: materialColor('231 65% 55%', '231 75% 55%'),
  cyan500: materialColor('192 75% 42%', '192 85% 58%'),
  teal500: materialColor('174 80% 36%', '174 75% 55%'),
  green500: materialColor('145 63% 42%', '145 70% 58%'),
  amber500: materialColor('38 92% 50%', '38 100% 62%'),
  orange500: materialColor('24 90% 50%', '24 95% 62%'),
  deepOrange500: materialColor('14 85% 50%', '14 95% 64%'),
};

export function applyThemeColor(color: string, theme: 'light' | 'dark') {
  const colors = themeColors[color as keyof typeof themeColors];
  if (!colors) return;

  const selectedColors = theme === 'dark' ? colors.dark : colors.light;
  const root = document.documentElement;

  // Update primary colors
  root.style.setProperty('--primary', selectedColors.primary);
  root.style.setProperty('--primary-foreground', selectedColors.primaryForeground);
  root.style.setProperty('--accent', selectedColors.primary);
  root.style.setProperty('--accent-foreground', selectedColors.primaryForeground);
  
  // Update sidebar primary colors to match
  root.style.setProperty('--sidebar-primary', selectedColors.primary);
  root.style.setProperty('--sidebar-primary-foreground', selectedColors.primaryForeground);
  
  // Update ring colors to match
  root.style.setProperty('--ring', selectedColors.ring);
  root.style.setProperty('--sidebar-ring', selectedColors.ring);
}

export const themeColorOptions = [
  { name: 'Soft Indigo', value: 'softIndigo', color: 'bg-[hsl(242_41%_58%)]' },
  { name: 'Red 500', value: 'red500', color: 'bg-red-500' },
  { name: 'Pink 500', value: 'pink500', color: 'bg-pink-500' },
  { name: 'Purple 500', value: 'purple500', color: 'bg-purple-500' },
  { name: 'Deep Purple 500', value: 'deepPurple500', color: 'bg-violet-500' },
  { name: 'Indigo 500', value: 'indigo500', color: 'bg-indigo-600' },
  { name: 'Cyan 500', value: 'cyan500', color: 'bg-cyan-500' },
  { name: 'Teal 500', value: 'teal500', color: 'bg-teal-500' },
  { name: 'Green 500', value: 'green500', color: 'bg-green-500' },
  { name: 'Amber 500', value: 'amber500', color: 'bg-amber-500' },
  { name: 'Orange 500', value: 'orange500', color: 'bg-orange-500' },
  { name: 'Deep Orange 500', value: 'deepOrange500', color: 'bg-orange-600' },
];
