/** Colours are CSS variables, so day and night swap in one place (src/index.css). */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { page: v('page'), sheet: v('sheet'), tint: v('tint'), line: v('line'), ink: v('ink'), soft: v('soft'), key: v('key'), onkey: v('onkey'), alarm: v('alarm'), good: v('good'), goodtint: v('goodtint'), alarmtint: v('alarmtint'), lost: v('lost'), won: v('won'), mouth: '#5A0F2B', gum: '#FF7A6B', lip: '#E63B2E', enamel: '#FFFFFF' },
      fontFamily: { sans: ['"Onest Variable"', 'system-ui', 'sans-serif'], fat: ['"Bagel Fat One"', '"Onest Variable"', 'sans-serif'] },
      keyframes: {
        fall: { '0%': { transform: 'none' }, '20%': { transform: 'translateY(6px) rotate(-7deg)' }, '100%': { transform: 'translateY(420px) rotate(70deg)', opacity: '0' } },
        pop: { '0%': { transform: 'scale(0)' }, '65%': { transform: 'scale(1.18)' }, '100%': { transform: 'none' } },
        pulsegap: { '0%,100%': { opacity: '1' }, '50%': { opacity: '.35' } },
        blink: { '0%,94%,100%': { transform: 'scaleY(1)' }, '97%': { transform: 'scaleY(.06)' } },
        foam: { '0%': { transform: 'translateY(0) scale(.5)', opacity: '0' }, '30%': { opacity: '1' }, '100%': { transform: 'translateY(-26px) scale(1.1)', opacity: '0' } },
        shine: { '0%,86%,100%': { transform: 'scale(0) rotate(0)' }, '92%': { transform: 'scale(1) rotate(45deg)' } },
        slidein: { from: { transform: 'translateY(24px)', opacity: '0' }, to: { transform: 'none', opacity: '1' } },
      },
      animation: { fall: 'fall 1s cubic-bezier(.5,0,.9,.6) forwards', pop: 'pop .5s cubic-bezier(.3,1.4,.5,1) both', gap: 'pulsegap 1.3s ease-in-out infinite', blink: 'blink 4.2s infinite', foam: 'foam 1.8s ease-out infinite', shine: 'shine 6s ease-in-out infinite', slidein: 'slidein .3s ease-out both' },
    },
  },
  plugins: [],
};
