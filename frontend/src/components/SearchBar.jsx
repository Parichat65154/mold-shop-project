import React from 'react';
import { Search, X } from 'lucide-react';

const SearchBar = ({ 
  searchQuery, 
  setSearchQuery, 
  placeholder = 'Search...', 
  filters = [], // Array of { value, onChange, placeholder, options: [{value, label}] }
  onReset
}) => {
  return (
    <div className="search-bar-container">
      <div className="search-input-wrapper" style={{ position: 'relative', display: 'flex', alignItems: 'center', borderRadius: '24px' }}>
        <Search className="search-icon" size={18} />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={placeholder}
          className="search-input"
          style={{ paddingRight: onReset ? '36px' : undefined }}
        />
        {onReset && (searchQuery || filters.some(f => f.value)) && (
          <button 
            onClick={onReset} 
            style={{ 
              position: 'absolute', right: '8px', background: 'transparent', border: 'none', 
              cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', color: '#64748b'
            }}
            title="Reset"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {filters.map((filter, index) => (
        <select
          key={index}
          value={filter.value}
          onChange={(e) => filter.onChange(e.target.value)}
          className="filter-select"
        >
          <option value="">{filter.placeholder}</option>
          {filter.options.map((opt, oIdx) => (
            <option key={oIdx} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ))}


    </div>
  );
};

export default SearchBar;
