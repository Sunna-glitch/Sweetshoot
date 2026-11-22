export default function Logo({ inverted = false, className = '' }) {
  return (
    <span
      className={`typewriter text-lg font-semibold tracking-tight ${inverted ? 'text-white' : 'text-navy'} ${className}`}
    >
      sweetshoot<span className="text-red">.</span>
    </span>
  )
}
