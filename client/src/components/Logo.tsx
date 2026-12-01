import { Link } from 'react-router-dom';

export function Logo() {
  return (
    <Link to="/" className="logo">
      <span className="logo-mark">
        <svg width="18" height="18" viewBox="0 0 32 32" aria-hidden>
          <path d="M12 4h8v8h8v8h-8v8h-8v-8H4v-8h8z" fill="#1250dc" />
        </svg>
      </span>
      MedPOS
    </Link>
  );
}
