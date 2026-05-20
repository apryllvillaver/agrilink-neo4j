import { Search } from 'lucide-react';

export default function SearchBar({ value, onChange, placeholder = 'Search records...' }) {
  return (
    <div className="search-box">
      <Search size={18} />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}
