import React, { useState, useEffect } from 'react';
import { apiRequest } from '../utils/api';
import { Database, Play, Wrench, Clock, AlertTriangle, Calendar, ArrowRight, Menu, Edit2 } from 'lucide-react';
import { PieChart, Pie, Cell, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LabelList } from 'recharts';
import Modal from '../components/Modal';

const Dashboard = ({ setActiveTab, setMobileOpen, user }) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [overdueMolds, setOverdueMolds] = useState([]);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [trendRange, setTrendRange] = useState('6');
  const [hoveredLine, setHoveredLine] = useState(null);
  
  // KPI State
  const [kpis, setKpis] = useState([]);
  const [isKpiModalOpen, setIsKpiModalOpen] = useState(false);
  const [editKpis, setEditKpis] = useState([]);

  useEffect(() => {
    fetchDashboardData();
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Refetch when trendRange changes
  useEffect(() => {
    fetchDashboardData();
  }, [trendRange]);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError('');

    const statsRes = await apiRequest(`/molds/dashboard?trendRange=${trendRange}`);
    const moldsRes = await apiRequest('/molds');
    const kpiRes = await apiRequest('/kpis');

    setLoading(false);

    if (statsRes.error) {
      setError(statsRes.error);
    } else if (statsRes.data) {
      setStats(statsRes.data);
    }

    if (kpiRes.data) {
      setKpis(kpiRes.data);
      setEditKpis(kpiRes.data);
    }

    if (moldsRes.data) {
      const today = new Date();
      const overdue = moldsRes.data.filter(mold => {
        if (mold.status === 'REPAIR' || mold.status === 'PENDING_PM') return true;
        if (mold.nextMaintenance) {
          const nextDate = new Date(mold.nextMaintenance);
          return nextDate < today && mold.status !== 'INACTIVE';
        }
        return false;
      });
      setOverdueMolds(overdue.slice(0, 5));
    }
  };

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', padding: '64px', color: '#64748b' }}>กำลังโหลดข้อมูล...</div>;
  }

  const summary = stats?.summary || { total: 0, active: 0, repair: 0, pendingPM: 0, ready: 0 };
  const trendData = stats?.trendData || [];
  const customerStats = stats?.customerStats || [];

  // Define colors
  const COLORS = {
    ACTIVE: '#0ea5e9', // Light Blue
    REPAIR: '#1d4ed8', // Dark Blue
    PENDING_PM: '#60a5fa', // Soft Blue
    READY: '#bfdbfe' // Very Light Blue
  };

  const pieData = [
    { name: 'กำลังใช้งาน (ACTIVE)', value: summary.active, color: COLORS.ACTIVE },
    { name: 'กำลังซ่อมแซม (REPAIR)', value: summary.repair, color: COLORS.REPAIR },
    { name: 'รอซ่อมบำรุง (PENDING PM)', value: summary.pendingPM, color: COLORS.PENDING_PM },
    { name: 'พร้อมใช้งาน (READY)', value: summary.ready, color: COLORS.READY },
  ];

  const formatDate = (date) => {
    const months = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
    return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear() + 543}`;
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const getPercent = (value) => {
    if (summary.total === 0) return 0;
    return ((value / summary.total) * 100).toFixed(1);
  };

  const getDaysSince = (dateString) => {
    if (!dateString) return { days: 0, text: 'ไม่ทราบวันที่' };
    const date = new Date(dateString);
    const diffTime = Math.abs(new Date() - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    const formatted = `${date.getDate()} ${months[date.getMonth()]} ${(date.getFullYear() + 543).toString().slice(-2)}`;
    
    return { days: diffDays, text: formatted };
  };

  const getUrgentStatus = (mold) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const formatThDate = (d) => {
      const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
      return `${d.getDate()} ${months[d.getMonth()]} ${(d.getFullYear() + 543).toString().slice(-2)}`;
    };

    if (mold.status === 'REPAIR' && mold.repairCompletedAt) {
      const targetDate = new Date(mold.repairCompletedAt);
      targetDate.setHours(0, 0, 0, 0);
      const diffDays = Math.ceil((targetDate - today) / (1000 * 60 * 60 * 24));
      
      if (diffDays < 0) {
        return { title: 'เกินกำหนดซ่อม', days: Math.abs(diffDays), dateText: `กำหนดเดิม ${formatThDate(targetDate)}`, color: '#ef4444' };
      } else {
        return { title: 'เหลือเวลาซ่อม', days: diffDays, dateText: `กำหนดเสร็จ ${formatThDate(targetDate)}`, color: '#f59e0b' };
      }
    } 
    
    if (mold.status === 'PENDING_PM') {
      const { days, text } = getDaysSince(mold.lastMaintenance || mold.updatedAt || mold.createdAt);
      
      let statusColor = '#10b981'; // Green for 0-2 days
      if (days >= 3 && days <= 5) {
        statusColor = '#f59e0b'; // Orange for 3-5 days
      } else if (days > 5) {
        statusColor = '#ef4444'; // Red for > 5 days
      }

      return { 
        title: 'รอซ่อม', 
        days: days, 
        dateText: `(ตั้งแต่ ${text})`, 
        color: statusColor 
      };
    }

    const { days, text } = getDaysSince(mold.lastMaintenance || mold.updatedAt || mold.createdAt);
    return {
      title: 'ค้างซ่อมมาแล้ว',
      days: days,
      dateText: `อัปเดต ${text}`,
      color: days > 7 ? '#ef4444' : '#64748b'
    };
  };

  const openKpiModal = () => {
    setEditKpis(JSON.parse(JSON.stringify(kpis)));
    setIsKpiModalOpen(true);
  };

  const handleKpiChange = (index, field, value) => {
    const updated = [...editKpis];
    updated[index][field] = value;
    setEditKpis(updated);
  };

  const saveKpis = async () => {
    const res = await apiRequest('/kpis', {
      method: 'PUT',
      body: JSON.stringify({ kpis: editKpis })
    });
    
    if (res.error) {
      setError(res.error);
    } else {
      setKpis(res.data);
      setIsKpiModalOpen(false);
    }
  };

  return (
    <div>
      {error && (
        <div className="alert-banner alert-banner-error">
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {/* Dashboard Header */}
      <div className="dashboard-header-modern">
        <div className="dashboard-title-section">
          <div className="dashboard-title-row">
            <Menu className="mobile-menu-icon" size={24} onClick={() => setMobileOpen(true)} />
            <h1 className="dashboard-title">Dashboard</h1>
          </div>
          <p className="dashboard-subtitle">Mold Setup Management</p>
        </div>
        <div style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '14px' }}>
            <Calendar size={16} />
            <span style={{ fontWeight: 500, color: '#1e293b' }}>{formatDate(currentTime)}</span>
          </div>
          <div 
            style={{ 
              width: '36px', height: '36px', borderRadius: '50%', 
              backgroundColor: '#1e3a8a', color: 'white', 
              display: 'flex', alignItems: 'center', justifyContent: 'center', 
              fontWeight: '600', fontSize: '16px' 
            }}
          >
            {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="dashboard-grid">
        <div className="kpi-card-modern">
          <div className="kpi-card-top">
            <div className="kpi-icon-circle" style={{ backgroundColor: '#3b82f6' }}>
              <Database size={24} />
            </div>
            <div className="kpi-info-modern">
              <span className="kpi-title">แม่พิมพ์ทั้งหมด</span>
              <div className="kpi-value-row">
                <span className="kpi-value">{summary.total}</span>
                <span className="kpi-unit">รายการ</span>
              </div>
            </div>
          </div>
        </div>
        <div className="kpi-card-modern">
          <div className="kpi-card-top">
            <div className="kpi-icon-circle" style={{ backgroundColor: '#10b981' }}>
              <Play size={24} />
            </div>
            <div className="kpi-info-modern">
              <span className="kpi-title">กำลังใช้งาน</span>
              <div className="kpi-value-row">
                <span className="kpi-value">{summary.active}</span>
                <span className="kpi-unit">รายการ</span>
              </div>
            </div>
          </div>
        </div>
        <div className="kpi-card-modern">
          <div className="kpi-card-top">
            <div className="kpi-icon-circle" style={{ backgroundColor: '#3b82f6' }}>
              <Wrench size={24} />
            </div>
            <div className="kpi-info-modern">
              <span className="kpi-title">กำลังซ่อมแซม</span>
              <div className="kpi-value-row">
                <span className="kpi-value">{summary.repair}</span>
                <span className="kpi-unit">รายการ</span>
              </div>
            </div>
          </div>
        </div>
        <div className="kpi-card-modern">
          <div className="kpi-card-top">
            <div className="kpi-icon-circle" style={{ backgroundColor: '#38bdf8' }}>
              <Clock size={24} />
            </div>
            <div className="kpi-info-modern">
              <span className="kpi-title">รอซ่อมบำรุง (PM)</span>
              <div className="kpi-value-row">
                <span className="kpi-value">{summary.pendingPM}</span>
                <span className="kpi-unit">รายการ</span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Middle Row Charts */}
      <div className="dashboard-middle-grid">
        <div className="chart-card">
          <h2>สรุปสถานะโดยรวม</h2>
          <div style={{ display: 'flex', alignItems: 'center', flexGrow: 1 }}>
            <div style={{ width: '200px', height: '200px', position: 'relative' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={2}
                    dataKey="value"
                    stroke="none"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: '24px', fontWeight: '700', color: '#1e3a8a' }}>{summary.total}</span>
                <span style={{ fontSize: '12px', color: '#64748b' }}>รายการ</span>
              </div>
            </div>
            
            <div className="custom-legend">
              {pieData.map((item, index) => (
                <div key={index} className="legend-item">
                  <div className="legend-item-left">
                    <div className="legend-color-dot" style={{ backgroundColor: item.color }}></div>
                    <span>{item.name}</span>
                  </div>
                  <span className="legend-value">{item.value}</span>
                  <span className="legend-percentage">{getPercent(item.value)}%</span>
                </div>
              ))}
            </div>
          </div>
          <div className="legend-total-row">
            <span>รวมแม่พิมพ์ทั้งหมด</span>
            <span>{summary.total} รายการ</span>
            <span>100%</span>
          </div>
        </div>

        <div className="chart-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ marginBottom: 0 }}>แนวโน้มสถานะย้อนหลัง</h2>
            <select 
              value={trendRange}
              onChange={(e) => setTrendRange(e.target.value)}
              style={{ padding: '4px 12px', borderRadius: '4px', border: '1px solid #e2e8f0', fontSize: '12px', outline: 'none', cursor: 'pointer' }}
            >
              <option value="3">3 เดือนล่าสุด</option>
              <option value="6">6 เดือนล่าสุด</option>
              <option value="9">9 เดือนล่าสุด</option>
              <option value="12">12 เดือนล่าสุด</option>
            </select>
          </div>
          <div style={{ flexGrow: 1, width: '100%', height: '250px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
                <defs>
                  <linearGradient id="colorActive" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={COLORS.ACTIVE} stopOpacity={0.1}/>
                    <stop offset="95%" stopColor={COLORS.ACTIVE} stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorRepair" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={COLORS.REPAIR} stopOpacity={0.1}/>
                    <stop offset="95%" stopColor={COLORS.REPAIR} stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorPending" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={COLORS.PENDING_PM} stopOpacity={0.1}/>
                    <stop offset="95%" stopColor={COLORS.PENDING_PM} stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorReady" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={COLORS.READY} stopOpacity={0.1}/>
                    <stop offset="95%" stopColor={COLORS.READY} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dx={-10} />
                <Tooltip />
                <Legend 
                  iconType="circle" 
                  wrapperStyle={{ fontSize: '12px', paddingTop: '20px' }} 
                  onMouseEnter={(o) => setHoveredLine(o.dataKey)}
                  onMouseLeave={() => setHoveredLine(null)}
                />
                <Area 
                  type="monotone" 
                  name="กำลังใช้งาน (ACTIVE)" 
                  dataKey="ACTIVE" 
                  stroke={COLORS.ACTIVE} 
                  strokeWidth={2} 
                  fillOpacity={hoveredLine ? (hoveredLine === 'ACTIVE' ? 1 : 0) : 1}
                  strokeOpacity={hoveredLine ? (hoveredLine === 'ACTIVE' ? 1 : 0.1) : 1}
                  fill="url(#colorActive)" 
                  dot={{ r: 4, strokeOpacity: hoveredLine ? (hoveredLine === 'ACTIVE' ? 1 : 0) : 1, fillOpacity: hoveredLine ? (hoveredLine === 'ACTIVE' ? 1 : 0) : 1 }} 
                  activeDot={{ r: 6 }} 
                />
                <Area 
                  type="monotone" 
                  name="กำลังซ่อมแซม (REPAIR)" 
                  dataKey="REPAIR" 
                  stroke={COLORS.REPAIR} 
                  strokeWidth={2} 
                  fillOpacity={hoveredLine ? (hoveredLine === 'REPAIR' ? 1 : 0) : 1}
                  strokeOpacity={hoveredLine ? (hoveredLine === 'REPAIR' ? 1 : 0.1) : 1}
                  fill="url(#colorRepair)" 
                  dot={{ r: 4, strokeOpacity: hoveredLine ? (hoveredLine === 'REPAIR' ? 1 : 0) : 1, fillOpacity: hoveredLine ? (hoveredLine === 'REPAIR' ? 1 : 0) : 1 }} 
                />
                <Area 
                  type="monotone" 
                  name="รอซ่อมบำรุง (PENDING PM)" 
                  dataKey="PENDING_PM" 
                  stroke={COLORS.PENDING_PM} 
                  strokeWidth={2} 
                  fillOpacity={hoveredLine ? (hoveredLine === 'PENDING_PM' ? 1 : 0) : 1}
                  strokeOpacity={hoveredLine ? (hoveredLine === 'PENDING_PM' ? 1 : 0.1) : 1}
                  fill="url(#colorPending)" 
                  dot={{ r: 4, strokeOpacity: hoveredLine ? (hoveredLine === 'PENDING_PM' ? 1 : 0) : 1, fillOpacity: hoveredLine ? (hoveredLine === 'PENDING_PM' ? 1 : 0) : 1 }} 
                />
                <Area 
                  type="monotone" 
                  name="พร้อมใช้งาน (READY)" 
                  dataKey="READY" 
                  stroke={COLORS.READY} 
                  strokeWidth={2} 
                  fillOpacity={hoveredLine ? (hoveredLine === 'READY' ? 1 : 0) : 1}
                  strokeOpacity={hoveredLine ? (hoveredLine === 'READY' ? 1 : 0.1) : 1}
                  fill="url(#colorReady)" 
                  dot={{ r: 4, strokeOpacity: hoveredLine ? (hoveredLine === 'READY' ? 1 : 0) : 1, fillOpacity: hoveredLine ? (hoveredLine === 'READY' ? 1 : 0) : 1 }} 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row Details */}
      <div className="dashboard-bottom-grid">
        <div className="list-card">
          <h2>รายการที่ต้องจัดการด่วน</h2>
          <div className="urgent-list">
            {overdueMolds.length > 0 ? (
              overdueMolds.map((mold) => {
                const isRepair = mold.status === 'REPAIR';
                return (
                  <div key={mold.id} className={`urgent-item ${isRepair ? 'repair' : 'pending'}`}>
                    <div className="urgent-item-content">
                      <div className="urgent-icon-wrapper">
                        <AlertTriangle className="urgent-icon" size={16} color={isRepair ? '#ef4444' : '#f59e0b'} />
                      </div>
                      <div className="urgent-details">
                        <h4>{mold.moldCode}</h4>
                        <p>{mold.customer}</p>
                      </div>
                    </div>
                    <div className="urgent-item-right">
                      <span className={`urgent-badge ${isRepair ? 'repair' : 'pending'}`}>
                        {mold.status === 'REPAIR' ? 'ซ่อมแซม' : 'รอซ่อมบำรุง'}
                      </span>
                      <div className="urgent-time">
                        {(() => {
                          const statusInfo = getUrgentStatus(mold);
                          return (
                            <>
                              <span className="days-ago" style={{ fontSize: '13px', color: statusInfo.color }}>
                                {statusInfo.title} <strong style={{ fontSize: '14px' }}>{statusInfo.days} วัน</strong>
                              </span>
                              <span className="date-since">{statusInfo.dateText}</span>
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div style={{ textAlign: 'center', padding: '32px 0', color: '#64748b' }}>
                ✅ แม่พิมพ์ทั้งหมดอยู่ในสถานะปกติ!
              </div>
            )}
            
            <button className="view-all-btn" onClick={() => { if(setActiveTab) setActiveTab('molds') }}>
              ดูทั้งหมด <ArrowRight size={14} style={{ display: 'inline', verticalAlign: 'middle', marginLeft: '4px' }} />
            </button>
          </div>
        </div>

        <div className="list-card" style={{ gridColumn: 'span 2' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ marginBottom: 0 }}>ตารางแสดง KPI (Key Performance Indicators)</h2>
            {user?.role === 'ADMIN' && (
              <button onClick={openKpiModal} className="btn btn-secondary" style={{ padding: '4px 8px', fontSize: '12px' }}>
                <Edit2 size={14} style={{ marginRight: '4px' }} /> แก้ไข KPI
              </button>
            )}
          </div>
          <div className="data-table-container" style={{ flexGrow: 1 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>ตัวชี้วัด (KPI)</th>
                  <th>เป้าหมาย</th>
                  <th>ผลลัพธ์ปัจจุบัน</th>
                  <th>สถานะ</th>
                </tr>
              </thead>
              <tbody>
                {kpis.length > 0 ? kpis.map((kpi, idx) => (
                  <tr key={idx}>
                    <td>{kpi.name}</td>
                    <td style={{ fontWeight: 600, color: '#64748b' }}>{kpi.target}</td>
                    <td style={{ fontWeight: 700, color: '#10b981' }}>{kpi.currentValue}</td>
                    <td><span className={`badge badge-${kpi.status.toLowerCase()}`}>{
                      kpi.status === 'GOOD' || kpi.status === 'ACTIVE' ? 'ดีเยี่ยม' : 
                      kpi.status === 'PENDING_PM' ? 'เฝ้าระวัง' : 
                      kpi.status === 'REPAIR' || kpi.status === 'BAD' ? 'ต้องปรับปรุง' : kpi.status
                    }</span></td>
                  </tr>
                )) : (
                  <tr><td colSpan="4" style={{textAlign:'center', padding:'20px'}}>ไม่มีข้อมูล KPI หรือกำลังโหลด...</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* KPI Edit Modal */}
      <Modal
        isOpen={isKpiModalOpen}
        onClose={() => setIsKpiModalOpen(false)}
        title="แก้ไขข้อมูล KPI"
        footer={
          <>
            <button onClick={() => setIsKpiModalOpen(false)} className="btn btn-secondary">ยกเลิก</button>
            <button onClick={saveKpis} className="btn btn-primary">บันทึกข้อมูล</button>
          </>
        }
      >
        <div style={{ maxHeight: '60vh', overflowY: 'auto', paddingRight: '4px' }}>
          {editKpis.map((kpi, index) => (
            <div key={index} style={{ marginBottom: '16px', padding: '12px', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
              <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#1e293b' }}>{kpi.name}</h4>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label style={{ fontSize: '12px' }}>เป้าหมาย</label>
                <input
                  type="text"
                  value={kpi.target}
                  onChange={(e) => handleKpiChange(index, 'target', e.target.value)}
                  className="form-control"
                />
              </div>
            </div>
          ))}
        </div>
      </Modal>

    </div>
  );
};

export default Dashboard;
