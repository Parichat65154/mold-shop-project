import React, { useState, useEffect } from 'react';
import { apiRequest } from '../utils/api';
import { ArrowLeft, AlertCircle, Calendar, Wrench } from 'lucide-react';

const translateStatus = (status) => {
  switch (status) {
    case 'ACTIVE': return 'ใช้งาน (Active)';
    case 'REPAIR': return 'ซ่อมแซม (Repair)';
    case 'PENDING_PM': return 'รอซ่อมบำรุง (Pending PM)';
    case 'INACTIVE': return 'ไม่ใช้งาน (Inactive)';
    default: return status;
  }
};

const MoldDetail = ({ moldId, setActiveTab }) => {
  const [mold, setMold] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusUpdate, setStatusUpdate] = useState('');
  const [maintenanceDetails, setMaintenanceDetails] = useState('');

  useEffect(() => {
    if (moldId) {
      fetchMoldDetails();
    }
  }, [moldId]);

  const fetchMoldDetails = async () => {
    setLoading(true);
    setError('');
    
    // Fetch mold
    const moldRes = await apiRequest(`/molds/${moldId}`);
    if (moldRes.error) {
      setError(moldRes.error);
      setLoading(false);
      return;
    }
    
    setMold(moldRes.data);
    setStatusUpdate(moldRes.data.status);

    // Fetch logs
    const logsRes = await apiRequest(`/maintenance?moldId=${moldId}`);
    if (logsRes.data) {
      setLogs(logsRes.data);
    }
    
    setLoading(false);
  };

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    if (!maintenanceDetails.trim()) {
      alert('กรุณากรอกรายละเอียดการอัปเดตหรือซ่อมบำรุง');
      return;
    }

    if (!window.confirm(`คุณต้องการอัปเดตสถานะเป็น ${translateStatus(statusUpdate)} ใช่หรือไม่?`)) {
      return;
    }

    let handlerName = 'Unknown';
    try {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        const userObj = JSON.parse(userStr);
        handlerName = userObj.name || userObj.username || 'System';
      }
    } catch (e) {
      console.error('Error parsing user from localStorage:', e);
    }

    const payload = {
      moldId: mold.id,
      date: new Date().toISOString(),
      handler: handlerName,
      details: maintenanceDetails,
      updateMoldStatus: statusUpdate
    };

    const res = await apiRequest('/maintenance', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    if (!res.error) {
      alert('บันทึกข้อมูลและการอัปเดตสถานะสำเร็จ');
      setMaintenanceDetails('');
      fetchMoldDetails(); // Refresh to get the new logs and dates
    } else {
      alert('เกิดข้อผิดพลาด: ' + res.error);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('th-TH');
  };

  if (loading) {
    return <div style={{ padding: '20px', textAlign: 'center' }}>กำลังโหลดข้อมูลแม่พิมพ์...</div>;
  }

  if (error || !mold) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <div style={{ color: '#ef4444', marginBottom: '10px' }}>{error || 'ไม่พบข้อมูลแม่พิมพ์'}</div>
        <button className="btn btn-secondary" onClick={() => setActiveTab('scanner')}>
          <ArrowLeft size={16} /> กลับไปสแกนใหม่
        </button>
      </div>
    );
  }

  const isPendingPM = new Date(mold.nextMaintenance) < new Date() && mold.status !== 'INACTIVE';

  return (
    <div className="mold-detail-container" style={{ background: '#e5e7eb', minHeight: '100vh', padding: '20px 0', fontFamily: '"Sarabun", "Roboto", sans-serif' }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto', background: '#fff', padding: '40px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
        
        {/* Action Buttons (Not for print ideally, but visible for UI) */}
        <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between' }}>
          <button onClick={() => setActiveTab('scanner')} style={{ background: '#f3f4f6', border: '1px solid #d1d5db', padding: '8px 16px', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 'bold' }}>
            <ArrowLeft size={16} /> ย้อนกลับ
          </button>
          <button onClick={() => window.print()} style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
            พิมพ์เอกสาร (Print)
          </button>
        </div>

        {/* Formal Document Header Table */}
        <table style={{ width: '100%', borderCollapse: 'collapse', border: '2px solid #000', textAlign: 'center', marginBottom: '10px' }}>
          <tbody>
            <tr>
              <td rowSpan="2" style={{ width: '15%', border: '1px solid #000', padding: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                  <img src="/logo.png" alt="Polyfoam Logo" style={{ maxWidth: '80px', maxHeight: '80px', objectFit: 'contain' }} />
                </div>
              </td>
              <td style={{ width: '55%', border: '1px solid #000', padding: '10px', fontWeight: 'bold', fontSize: '18px', textTransform: 'uppercase' }}>
                POLYFOAM SUVARNABHUMI CO., LTD.
              </td>
              <td style={{ width: '15%', border: '1px solid #000', padding: '5px', textAlign: 'left', fontSize: '14px' }}>Doc.No.</td>
              <td style={{ width: '15%', border: '1px solid #000', padding: '5px', fontSize: '14px' }}>PFS-MS-001</td>
            </tr>
            <tr>
              <td style={{ border: '1px solid #000', padding: '10px', fontWeight: 'bold', fontSize: '20px', letterSpacing: '1px' }}>
                MOLD SETUP DETAIL
              </td>
              <td style={{ border: '1px solid #000', padding: '5px', textAlign: 'left', fontSize: '14px' }}>Rev.</td>
              <td style={{ border: '1px solid #000', padding: '5px', fontSize: '14px' }}>01</td>
            </tr>
            <tr>
              <td colSpan="2" style={{ border: '1px solid #000', padding: '8px 15px', textAlign: 'left', fontSize: '14px' }}>
                Print Date : {new Date().toLocaleDateString('en-GB')}
              </td>
              <td style={{ border: '1px solid #000', padding: '5px', textAlign: 'left', fontSize: '14px' }}>Page</td>
              <td style={{ border: '1px solid #000', padding: '5px', fontSize: '14px' }}>1 / 1</td>
            </tr>
          </tbody>
        </table>

        {/* Mold Information Table */}
        <table style={{ width: '100%', borderCollapse: 'collapse', border: '2px solid #000', textAlign: 'center', marginBottom: '30px', fontSize: '14px' }}>
          <thead>
            <tr style={{ background: '#f8fafc' }}>
              <th style={{ border: '1px solid #000', padding: '12px 8px', width: '35%' }}>รหัสแม่พิมพ์<br/><span style={{ fontSize: '12px', fontWeight: 'normal' }}>( Mold Code )</span></th>
              <th style={{ border: '1px solid #000', padding: '12px 8px', width: '30%' }}>สถานะ<br/><span style={{ fontSize: '12px', fontWeight: 'normal' }}>( Status )</span></th>
              <th style={{ border: '1px solid #000', padding: '12px 8px', width: '35%' }}>กำหนดซ่อมบำรุง<br/>ครั้งถัดไป<br/><span style={{ fontSize: '12px', fontWeight: 'normal' }}>( Next Maintenance )</span></th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ border: '1px solid #000', padding: '12px 8px', fontWeight: 'bold' }}>{mold.moldCode}</td>
              <td style={{ border: '1px solid #000', padding: '12px 8px', fontWeight: 'bold', color: mold.status === 'REPAIR' || mold.status === 'PENDING_PM' ? '#b91c1c' : '#15803d' }}>
                {translateStatus(mold.status)}
              </td>
              <td style={{ border: '1px solid #000', padding: '12px 8px', color: isPendingPM ? '#b91c1c' : 'inherit', fontWeight: isPendingPM ? 'bold' : 'normal' }}>
                {formatDate(mold.nextMaintenance)}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Update Section */}
        <div style={{ border: '1px solid #000', padding: '20px', marginBottom: '30px', background: '#f8fafc' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <strong style={{ fontSize: '16px', minWidth: '150px' }}>สถานะ (Status) :</strong>
              <select 
                value={statusUpdate} 
                onChange={(e) => setStatusUpdate(e.target.value)}
                style={{ padding: '8px 12px', border: '1px solid #000', width: '250px', fontSize: '15px', fontWeight: 'bold' }}
              >
                <option value="ACTIVE">ใช้งาน (Active)</option>
                <option value="REPAIR">ซ่อมแซม (Repair)</option>
                <option value="PENDING_PM">รอซ่อมบำรุง (Pending PM)</option>
                <option value="INACTIVE">ไม่ใช้งาน (Inactive)</option>
              </select>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '15px' }}>
              <strong style={{ fontSize: '16px', minWidth: '150px', paddingTop: '8px' }}>รายละเอียด (Details) :</strong>
              <textarea 
                value={maintenanceDetails}
                onChange={(e) => setMaintenanceDetails(e.target.value)}
                placeholder="กรุณากรอกรายละเอียดการเปลี่ยนสถานะหรือการซ่อมบำรุง (บังคับ)"
                style={{ padding: '8px 12px', border: '1px solid #000', width: '100%', maxWidth: '600px', minHeight: '80px', fontSize: '15px', resize: 'vertical' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-start', paddingLeft: '165px' }}>
              <button 
                onClick={handleUpdateSubmit} 
                style={{ background: '#047857', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '15px' }}
              >
                บันทึกอัปเดต (Save Update)
              </button>
            </div>
          </div>
        </div>

        {/* Logs Table */}
        <table style={{ width: '100%', borderCollapse: 'collapse', border: '2px solid #000', textAlign: 'left', fontSize: '14px' }}>
          <thead>
            <tr>
              <th colSpan="3" style={{ border: '1px solid #000', padding: '12px', background: '#f8fafc', textAlign: 'center', fontSize: '16px' }}>
                ประวัติการซ่อมบำรุง (Maintenance Logs)
              </th>
            </tr>
            <tr style={{ background: '#f1f5f9' }}>
              <th style={{ border: '1px solid #000', padding: '10px', width: '20%', textAlign: 'center' }}>วันที่ (Date)</th>
              <th style={{ border: '1px solid #000', padding: '10px', width: '60%' }}>รายละเอียด (Details)</th>
              <th style={{ border: '1px solid #000', padding: '10px', width: '20%', textAlign: 'center' }}>ผู้บันทึก (By)</th>
            </tr>
          </thead>
          <tbody>
            {logs.length > 0 ? logs.map(log => (
              <tr key={log.id}>
                <td style={{ border: '1px solid #000', padding: '10px', textAlign: 'center' }}>{formatDate(log.date)}</td>
                <td style={{ border: '1px solid #000', padding: '10px' }}>{log.details}</td>
                <td style={{ border: '1px solid #000', padding: '10px', textAlign: 'center' }}>{log.handler}</td>
              </tr>
            )) : (
              <tr>
                <td colSpan="3" style={{ border: '1px solid #000', padding: '20px', textAlign: 'center', color: '#666' }}>
                  ไม่มีประวัติการซ่อมบำรุง (No maintenance records found)
                </td>
              </tr>
            )}
          </tbody>
        </table>

      </div>
      
      {/* CSS for printing */}
      <style>{`
        @media print {
          .mold-detail-container {
            background: #fff !important;
            padding: 0 !important;
          }
          .mold-detail-container > div {
            box-shadow: none !important;
            padding: 0 !important;
          }
          button {
            display: none !important;
          }
          select {
            appearance: none;
            border: none !important;
            background: transparent !important;
          }
          textarea {
            border: none !important;
            resize: none !important;
          }
          /* Hide the update section border in print */
          .mold-detail-container > div > div:nth-child(4) {
             border: none !important;
             background: #fff !important;
          }
        }
      `}</style>
    </div>
  );
};

export default MoldDetail;
