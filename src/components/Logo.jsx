// SpendSense mark: wallet and upward signal on a teal tile.
let n = 0;
export default function Logo({ size = 36, tile = true, className = "" }) {
  const id = `lg${(n = (n + 1) % 1000)}`;
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" role="img" aria-label="SpendSense" className={className}>
      {tile && <><defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0D766E" /><stop offset=".5" stopColor="#08766E" /><stop offset="1" stopColor="#12B9A7" /></linearGradient></defs>
        <rect width="512" height="512" rx="112" fill={`url(#${id})`} /></>}
      <rect x="78" y="98" width="356" height="316" rx="70" fill="none" stroke="white" strokeOpacity=".35" strokeWidth="16"/>
      <rect x="118" y="290" width="72" height="110" rx="36" fill="#fff" opacity=".6" />
      <rect x="221" y="216" width="72" height="184" rx="36" fill="#fff" opacity=".82" />
      <rect x="324" y="142" width="72" height="258" rx="36" fill="#fff" />
      <path d="M400 54 L411 101 L458 112 L411 123 L400 170 L389 123 L342 112 L389 101 Z" fill="#C9FFF5" />
    </svg>
  );
}
