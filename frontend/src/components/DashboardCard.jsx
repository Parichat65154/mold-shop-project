import React from 'react';

const DashboardCard = ({ title, value, icon: Icon, color }) => {
  return (
    <div className="dashboard-card">
      <div className="dashboard-card-info">
        <h3>{title}</h3>
        <p>{value}</p>
      </div>
      <div 
        className="dashboard-card-icon" 
        style={{ backgroundColor: `${color}15`, color: color }}
      >
        <Icon size={24} />
      </div>
    </div>
  );
};

export default DashboardCard;
