/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['Fraunces', 'Vazirmatn', 'Georgia', 'Times New Roman', 'serif'],
        sans: ['Plus Jakarta Sans', 'Vazirmatn', 'Segoe UI Variable', 'Segoe UI', 'system-ui', 'sans-serif'],
        mono: ['IBM Plex Mono', 'Cascadia Code', 'Consolas', 'monospace'],
      },
      colors: {
        vox: {
          yellow: '#FFF200',
          yellowDark: '#F5E626',
          paper: '#F7F5EE',
          paperCard: '#FFFFFF',
          paperAlt: '#EFECE2',
          ink: '#111111',
          muted: '#5C584F',
          obsidian: '#0E0E0D',
          studio: '#161614',
          studioAlt: '#1F1E1B',
          bone: '#F4F1E8',
          teal: '#2A7B76',
          tealBright: '#4ECDC4',
          vermilion: '#E54826',
        },
      },
      boxShadow: {
        editorial: '3px 3px 0px #111111',
        editorialSm: '2px 2px 0px #111111',
        editorialDark: '3px 3px 0px #F5E626',
        editorialDarkSm: '2px 2px 0px #2F2E2A',
      },
    },
  },
  plugins: [],
};
