export default function Logo({ inverted = false, className = '' }) {
  return (
    <span
      className={`text-lg font-semibold tracking-tight ${inverted ? 'text-white' : 'text-navy'} ${className}`}
    >
      sweetshoot<span className="text-red">.</span>
    </span>
  )
}
