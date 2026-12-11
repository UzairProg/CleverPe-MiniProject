function FilterDropdown({
  value,
  onChange,
  options,
  placeholder,
  className,
  ariaLabel,
  name,
}) {
  return (
    <select
      name={name}
      className={className}
      aria-label={ariaLabel || placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="">{placeholder}</option>
      {options.map((option) => {
        const optionValue = typeof option === 'object' ? option.value : option;
        const optionLabel = typeof option === 'object' ? option.label : option;

        return (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        );
      })}
    </select>
  );
}

export default FilterDropdown;