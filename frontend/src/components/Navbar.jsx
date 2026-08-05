import React from 'react';
import { Menu } from 'lucide-react';

const Navbar = ({ activeTab, user, setMobileOpen }) => {
  const getPageTitle = (tab) => {
    switch (tab) {
      case 'dashboard':
        return 'ภาพรวมหน้าหลัก';
      case 'molds':
        return 'การจัดการแม่พิมพ์';
      case 'maintenance':
        return 'บันทึกการซ่อมบำรุง';
      case 'reports':
        return 'รายงานและการส่งออก';
      case 'locations':
        return 'สถานที่จัดเก็บ';
      case 'users':
        return 'การจัดการผู้ใช้งาน';
      case 'inventory':
        return 'สต๊อกอะไหล่ (Inventory)';
      default:
        return 'ระบบจัดการแม่พิมพ์';
    }
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.charAt(0).toUpperCase();
  };

  return (
    <div className="navbar">
      <button onClick={() => setMobileOpen(prev => !prev)} className="menu-toggle">
        <Menu size={24} />
      </button>

      <h1 className="navbar-title">{getPageTitle(activeTab)}</h1>

      <div className="navbar-profile">
        <div className="navbar-avatar">
          {getInitials(user?.name)}
        </div>
      </div>
    </div>
  );
};

export default Navbar;
