import React from 'react';

const DataTable = ({ headers, data, renderRow, emptyMessage = 'No data available.' }) => {
  return (
    <div className="data-table-container">
      <table className="data-table">
        <thead>
          <tr>
            {headers.map((header, idx) => (
              <th key={idx} style={header.style || {}}>
                {header.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data && data.length > 0 ? (
            data.map((item, index) => renderRow(item, index))
          ) : (
            <tr>
              <td colSpan={headers.length} style={{ textAlign: 'center', color: '#64748b', padding: '32px' }}>
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default DataTable;
// Sample headers schema:
// const headers = [
//   { label: 'Code' },
//   { label: 'Name' },
//   { label: 'Status', style: { width: '100px' } }
// ];
