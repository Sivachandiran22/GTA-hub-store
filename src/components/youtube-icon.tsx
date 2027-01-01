/** YouTube's own play mark, in its own red. */
export default function YoutubeIcon({ className = 'h-5 w-5', plain = false }: { className?: string; plain?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill={plain ? 'currentColor' : '#ff0033'} d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8z" />
      <path fill={plain ? '#ff0033' : '#fff'} d="M9.6 15.6V8.4l6.3 3.6z" />
    </svg>
  );
}
