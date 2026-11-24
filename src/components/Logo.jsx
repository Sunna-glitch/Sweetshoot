export default function Logo({ className = '' }) {
  return (
    <img
      src="/logo.png"
      alt="Sweetshot"
      className={`object-contain ${className}`}
    />
  )
}
