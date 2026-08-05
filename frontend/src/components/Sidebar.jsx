import React from 'react';
import { LayoutDashboard, Wrench, Settings, Users, FileText, LogOut, Cpu, MapPin, QrCode, Database, BarChart3, Scan } from 'lucide-react';

const Sidebar = ({ activeTab, setActiveTab, userRole, mobileOpen, setMobileOpen, handleLogout }) => {
  const menuItems = [
    { id: 'dashboard', name: 'หน้าหลัก', icon: LayoutDashboard },
    { id: 'molds', name: 'จัดการแม่พิมพ์', icon: Settings },
    { id: 'inventory', name: 'สต๊อกอะไหล่', icon: Database },
    { id: 'scanner', name: 'สแกน QR Code', icon: QrCode },
    { id: 'maintenance', name: 'บันทึกซ่อมบำรุง', icon: Wrench },
    { id: 'locations', name: 'ล็อคจัดเก็บแม่พิมพ์', icon: MapPin },
    { id: 'reports', name: 'รายงานและส่งออก', icon: FileText },
  ];

  // Admins can see the User Management option
  if (userRole === 'ADMIN') {
    menuItems.push({ id: 'users', name: 'จัดการผู้ใช้งาน', icon: Users });
  }

  const handleMenuClick = (id) => {
    setActiveTab(id);
    setMobileOpen(false); // Close sidebar on mobile after clicking
  };

  return (
    <div className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
      <div className="sidebar-logo">
        <span>Mold setup</span>
      </div>

      <ul className="sidebar-menu">
        {menuItems.map((item) => {
          // Only Admin can see machines, locations, users
          if (['machines', 'locations', 'users'].includes(item.id) && userRole !== 'ADMIN') {
            return null;
          }
          
          // Only Admin and Technician can see inventory
          if (item.id === 'inventory' && userRole === 'USER') {
            return null;
          }

          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <li key={item.id}>
              <div
                onClick={() => handleMenuClick(item.id)}
                className={`sidebar-item ${isActive ? 'active' : ''}`}
              >
                <Icon size={18} />
                <span>{item.name}</span>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="sidebar-footer">
        <button onClick={handleLogout} className="logout-btn">
          <LogOut size={18} />
          <span>ออกจากระบบ</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
