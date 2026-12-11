import { Search } from 'lucide-react';

function SearchBar({ value, onChange, placeholder, className, ariaLabel }) {
  return (
    <label className={className}>
      <Search size={16} aria-hidden="true" />
      <input
        type="search"
        aria-label={ariaLabel || placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

export default SearchBar;