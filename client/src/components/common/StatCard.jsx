function StatCard({
  icon,
  label,
  value,
  className,
  iconClassName,
  contentClassName,
  labelClassName,
  valueClassName,
}) {
  return (
    <article className={className}>
      {icon &&
        (iconClassName ? (
          <span className={iconClassName} aria-hidden="true">{icon}</span>
        ) : (
          icon
        ))}
      <div className={contentClassName}>
        <span className={labelClassName}>{label}</span>
        <strong className={valueClassName}>{value}</strong>
      </div>
    </article>
  );
}

export default StatCard;