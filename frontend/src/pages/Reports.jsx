import React, { useState, useEffect } from 'react';
import { apiRequest } from '../utils/api';
import DataTable from '../components/DataTable';
import { Download, Printer, Database, Wrench } from 'lucide-react';

const translateStatus = (status) => {
  switch (status) {
    case 'ACTIVE': return 'ใช้งาน';
    case 'REPAIR': return 'ซ่อมแซม';
    case 'PENDING_PM': return 'รอซ่อมบำรุง';
    case 'INACTIVE': return 'ไม่ใช้งาน';
    default: return status;
  }
};

const Reports = () => {
  const [reportType, setReportType] = useState('molds'); // 'molds' or 'maintenance'
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [moldsData, setMoldsData] = useState([]);
  const [maintenanceData, setMaintenanceData] = useState([]);

  useEffect(() => {
    fetchReportData();
  }, [reportType, statusFilter]);

  const fetchReportData = async () => {
    setLoading(true);
    if (reportType === 'molds') {
      let url = '/molds?';
      if (statusFilter) url += `status=${statusFilter}`;
      const res = await apiRequest(url);
      if (res.data) setMoldsData(res.data);
    } else {
      const res = await apiRequest('/maintenance');
      if (res.data) setMaintenanceData(res.data);
    }
    setLoading(false);
  };

  // Convert array data to CSV string and trigger download
  const exportToCSV = () => {
    let headers = [];
    let rows = [];
    let fileName = '';

    if (reportType === 'molds') {
      headers = ['รหัสแม่พิมพ์', 'ชื่อแม่พิมพ์', 'ลูกค้า', 'รหัสเครื่องจักร', 'สถานที่จัดเก็บ', 'สถานะ', 'ซ่อมบำรุงล่าสุด', 'ซ่อมบำรุงครั้งถัดไป', 'หมายเหตุ'];
      rows = moldsData.map(m => [
        `"${m.moldCode}"`,
        `"${m.moldName}"`,
        `"${m.customer}"`,
        `"${m.machine?.code || ''}"`,
        `"${m.location?.name || ''}"`,
        `"${translateStatus(m.status)}"`,
        `"${m.lastMaintenance ? new Date(m.lastMaintenance).toLocaleDateString('en-GB') : ''}"`,
        `"${m.nextMaintenance ? new Date(m.nextMaintenance).toLocaleDateString('en-GB') : ''}"`,
        `"${m.remark || ''}"`
      ]);
      fileName = 'molds_report.csv';
    } else {
      headers = ['วันที่ซ่อมบำรุง', 'รหัสแม่พิมพ์', 'ชื่อแม่พิมพ์', 'ช่างผู้รับผิดชอบ', 'รายละเอียด'];
      rows = maintenanceData.map(log => [
        `"${log.date ? new Date(log.date).toLocaleDateString('en-GB') : ''}"`,
        `"${log.mold?.moldCode || 'DELETED'}"`,
        `"${log.mold?.moldName || ''}"`,
        `"${log.handler}"`,
        `"${log.details.replace(/"/g, '""')}"` // escape quotes
      ]);
      fileName = 'maintenance_report.csv';
    }

    const csvContent = "\uFEFF" + [
      headers.join(','),
      ...rows.map(e => e.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const triggerPDFPrint = () => {
    window.print();
  };

  const moldHeaders = [
    { label: 'NO.' },
    { label: 'CUSTOMER' },
    { label: 'PART NO.' },
    { label: 'สถานะ' }
  ];

  const maintenanceHeaders = [
    { label: 'วันที่' },
    { label: 'CUSTOMER' },
    { label: 'PART NO.' },
    { label: 'ช่างผู้รับผิดชอบ' },
    { label: 'รายละเอียดงานซ่อมบำรุง' }
  ];

  return (
    <div>
      {/* Interactive options section (hidden during print) */}
      <div className="reports-action-container">
        <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px' }}>เครื่องมือสร้างรายงาน (Report)</h3>
        
        <div className="reports-action-grid">
          <div className="form-group">
            <label>เลือกข้อมูลรายงาน</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="form-control"
            >
              <option value="molds">รายงานทะเบียนแม่พิมพ์</option>
              <option value="maintenance">รายงานประวัติการซ่อมบำรุง</option>
            </select>
          </div>

          {reportType === 'molds' && (
            <div className="form-group">
              <label>กรองตามสถานะ</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="form-control"
              >
                <option value="">ทุกสถานะ</option>
                <option value="ACTIVE">Active (ใช้งาน)</option>
                <option value="REPAIR">Repair (ซ่อมแซม)</option>
                <option value="PENDING_PM">Pending PM (รอซ่อมบำรุง)</option>
                <option value="INACTIVE">Inactive (ไม่ใช้งาน)</option>
              </select>
            </div>
          )}
        </div>

        <div className="reports-buttons">
          <button onClick={exportToCSV} className="btn btn-primary">
            <Download size={16} />
            <span>ดาวน์โหลด CSV / Excel</span>
          </button>
          <button onClick={triggerPDFPrint} className="btn btn-secondary">
            <Printer size={16} />
            <span>พิมพ์ / บันทึกเป็น PDF</span>
          </button>
        </div>
      </div>

      {/* Main Print Preview area */}
      <div className="print-preview-area screen-only-layout">
        <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>
          {reportType === 'molds' ? 'รายงานทะเบียนแม่พิมพ์' : 'รายงานประวัติการซ่อมบำรุง'}
        </h2>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>กำลังสร้างตัวอย่างข้อมูล...</div>
        ) : reportType === 'molds' ? (
          <DataTable
            headers={moldHeaders}
            data={moldsData}
            renderRow={(m, index) => (
              <tr key={m.id}>
                <td style={{ textAlign: 'center' }}>{index + 1}</td>
                <td>{m.customer || '-'}</td>
                <td style={{ fontWeight: '600', color: '#1e3a8a' }}>{m.moldCode}</td>
                <td>
                  <span className={`badge badge-${m.status.toLowerCase()}`}>
                    {translateStatus(m.status)}
                  </span>
                </td>
              </tr>
            )}
          />
        ) : (
          <DataTable
            headers={maintenanceHeaders}
            data={maintenanceData}
            renderRow={(log) => (
              <tr key={log.id}>
                <td>{log.date ? new Date(log.date).toLocaleDateString('en-GB') : ''}</td>
                <td>{log.mold?.customer || '-'}</td>
                <td style={{ fontWeight: '600' }}>{log.mold?.moldCode || 'DELETED'}</td>
                <td>{log.handler}</td>
                <td>{log.details}</td>
              </tr>
            )}
          />
        )}
      </div>

      {/* Exact Print Layout (Hidden on Screen) */}
      <div className="print-only-layout" style={{ width: '100%', padding: '0 4px', boxSizing: 'border-box', fontFamily: 'sans-serif' }}>
        {reportType === 'molds' ? (
          <div>
            {/* Header Section */}
            <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid black', marginBottom: '8px', fontSize: '12px' }}>
              <tbody>
                <tr>
                  <td rowSpan="3" style={{ width: '15%', border: '1px solid black', textAlign: 'center', padding: '10px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <img src="/logo.png" alt="Polyfoam Logo" style={{ width: '48px', height: '48px', objectFit: 'contain' }} />
                    </div>
                  </td>
                  <td rowSpan="1" style={{ width: '55%', border: '1px solid black', textAlign: 'center', fontWeight: 'bold', fontSize: '16px' }}>
                    POLYFOAM SUVARNABHUMI CO., LTD.
                  </td>
                  <td style={{ width: '15%', border: '1px solid black', padding: '4px 8px' }}>Doc.No.</td>
                  <td style={{ width: '15%', border: '1px solid black', textAlign: 'center' }}>PFS-MS-001</td>
                </tr>
                <tr>
                  <td rowSpan="2" style={{ border: '1px solid black', textAlign: 'center', fontWeight: 'bold', fontSize: '20px' }}>
                    MOLD SETUP REPORT
                  </td>
                  <td style={{ border: '1px solid black', padding: '4px 8px' }}>Rev.</td>
                  <td style={{ border: '1px solid black', textAlign: 'center' }}>01</td>
                </tr>
                <tr>
                  <td style={{ border: '1px solid black', padding: '4px 8px' }}>Page</td>
                  <td style={{ border: '1px solid black', textAlign: 'center' }}>1 / 1</td>
                </tr>
                <tr>
                  <td colSpan="4" style={{ border: '1px solid black', padding: '6px 8px' }}>
                    Print Date : &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; {new Date().toLocaleDateString('en-GB')}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Main Table */}
            <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid black', fontSize: '11px', marginTop: '16px' }}>
              <thead>
                <tr style={{ backgroundColor: '#f3f4f6' }}>
                  <th style={{ border: '1px solid black', padding: '8px', textAlign: 'center', width: '10%' }}>NO.</th>
                  <th style={{ border: '1px solid black', padding: '8px', textAlign: 'center', width: '35%' }}>CUSTOMER</th>
                  <th style={{ border: '1px solid black', padding: '8px', textAlign: 'center', width: '35%' }}>PART NO.</th>
                  <th style={{ border: '1px solid black', padding: '8px', textAlign: 'center', width: '20%' }}>สถานะ<br/><span style={{fontSize:'9px', fontWeight:'normal'}}>( Status )</span></th>
                </tr>
              </thead>
              <tbody>
                {moldsData.map((m, index) => (
                  <tr key={m.id}>
                    <td style={{ border: '1px solid black', padding: '6px', textAlign: 'center' }}>{index + 1}</td>
                    <td style={{ border: '1px solid black', padding: '6px' }}>{m.customer || '-'}</td>
                    <td style={{ border: '1px solid black', padding: '6px', textAlign: 'center' }}>{m.moldCode}</td>
                    <td style={{ border: '1px solid black', padding: '6px', textAlign: 'center' }}>{translateStatus(m.status)}</td>
                  </tr>
                ))}
                
                {/* Add empty rows to fill the page layout */}
                {Array.from({ length: Math.max(0, 15 - moldsData.length) }).map((_, idx) => (
                  <tr key={`empty-${idx}`}>
                    <td style={{ border: '1px solid black', padding: '12px' }}></td>
                    <td style={{ border: '1px solid black', padding: '12px' }}></td>
                    <td style={{ border: '1px solid black', padding: '12px' }}></td>
                    <td style={{ border: '1px solid black', padding: '12px' }}></td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {/* Footer Row */}
            <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid black', fontSize: '11px', marginTop: '12px' }}>
              <tbody>
                <tr style={{ backgroundColor: '#f3f4f6', fontWeight: 'bold' }}>
                  <td style={{ border: '1px solid black', padding: '8px', textAlign: 'center', width: '75%' }}>
                    รวมจำนวนแม่พิมพ์ทั้งหมด ( Total Records )
                  </td>
                  <td style={{ border: '1px solid black', padding: '8px', textAlign: 'center', width: '25%' }}>
                    ....................... {moldsData.length} ....................... ชุด ( Sets )
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Signature Section */}
            <div style={{ display: 'flex', border: '1px solid black', marginTop: '12px', fontSize: '11px' }}>
              <div style={{ flex: 1, borderRight: '1px solid black', padding: '24px 16px', textAlign: 'center' }}>
                <p style={{ marginBottom: '40px', fontWeight: 'bold' }}>Prepared By</p>
                <p>......................................................</p>
                <p style={{ margin: '8px 0' }}>( ...................................................... )</p>
                <p>Date : ........./........./.........</p>
              </div>
              <div style={{ flex: 1, borderRight: '1px solid black', padding: '24px 16px', textAlign: 'center' }}>
                <p style={{ marginBottom: '40px', fontWeight: 'bold' }}>Checked By</p>
                <p>......................................................</p>
                <p style={{ margin: '8px 0' }}>( ...................................................... )</p>
                <p>Date : ........./........./.........</p>
              </div>
              <div style={{ flex: 1, padding: '24px 16px', textAlign: 'center' }}>
                <p style={{ marginBottom: '40px', fontWeight: 'bold' }}>Approved By</p>
                <p>......................................................</p>
                <p style={{ margin: '8px 0' }}>( ...................................................... )</p>
                <p>Date : ........./........./.........</p>
              </div>
            </div>

            <div style={{ marginTop: '8px', fontSize: '10px' }}>
              หมายเหตุ : เอกสารนี้เป็นเอกสารจากระบบ ห้ามทำการแก้ไขด้วยลายมือ
            </div>
          </div>
        ) : (
          <div>
            {/* Header Section */}
            <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid black', marginBottom: '8px', fontSize: '12px' }}>
              <tbody>
                <tr>
                  <td rowSpan="3" style={{ width: '15%', border: '1px solid black', textAlign: 'center', padding: '10px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <img src="/logo.png" alt="Polyfoam Logo" style={{ width: '48px', height: '48px', objectFit: 'contain' }} />
                    </div>
                  </td>
                  <td rowSpan="1" style={{ width: '55%', border: '1px solid black', textAlign: 'center', fontWeight: 'bold', fontSize: '16px' }}>
                    POLYFOAM SUVARNABHUMI CO., LTD.
                  </td>
                  <td style={{ width: '15%', border: '1px solid black', padding: '4px 8px' }}>Doc.No.</td>
                  <td style={{ width: '15%', border: '1px solid black', textAlign: 'center' }}>PFS-MS-002</td>
                </tr>
                <tr>
                  <td rowSpan="2" style={{ border: '1px solid black', textAlign: 'center', fontWeight: 'bold', fontSize: '20px' }}>
                    MAINTENANCE HISTORY REPORT
                  </td>
                  <td style={{ border: '1px solid black', padding: '4px 8px' }}>Rev.</td>
                  <td style={{ border: '1px solid black', textAlign: 'center' }}>01</td>
                </tr>
                <tr>
                  <td style={{ border: '1px solid black', padding: '4px 8px' }}>Page</td>
                  <td style={{ border: '1px solid black', textAlign: 'center' }}>1 / 1</td>
                </tr>
                <tr>
                  <td colSpan="4" style={{ border: '1px solid black', padding: '6px 8px' }}>
                    Print Date : &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; {new Date().toLocaleDateString('en-GB')}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Main Table */}
            <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid black', fontSize: '11px', marginTop: '16px' }}>
              <thead>
                <tr style={{ backgroundColor: '#f3f4f6' }}>
                  <th style={{ border: '1px solid black', padding: '8px', textAlign: 'center', width: '15%' }}>วันที่<br/><span style={{fontSize:'9px', fontWeight:'normal'}}>( Date )</span></th>
                  <th style={{ border: '1px solid black', padding: '8px', textAlign: 'center', width: '25%' }}>CUSTOMER</th>
                  <th style={{ border: '1px solid black', padding: '8px', textAlign: 'center', width: '20%' }}>PART NO.</th>
                  <th style={{ border: '1px solid black', padding: '8px', textAlign: 'center', width: '25%' }}>รายละเอียดงานซ่อมบำรุง<br/><span style={{fontSize:'9px', fontWeight:'normal'}}>( Maintenance Details )</span></th>
                  <th style={{ border: '1px solid black', padding: '8px', textAlign: 'center', width: '15%' }}>ช่างผู้รับผิดชอบ<br/><span style={{fontSize:'9px', fontWeight:'normal'}}>( Technician )</span></th>
                </tr>
              </thead>
              <tbody>
                {maintenanceData.map((log) => (
                  <tr key={log.id}>
                    <td style={{ border: '1px solid black', padding: '6px', textAlign: 'center' }}>{log.date ? new Date(log.date).toLocaleDateString('en-GB') : '-'}</td>
                    <td style={{ border: '1px solid black', padding: '6px' }}>{log.mold?.customer || '-'}</td>
                    <td style={{ border: '1px solid black', padding: '6px', textAlign: 'center' }}>{log.mold?.moldCode || 'DELETED'}</td>
                    <td style={{ border: '1px solid black', padding: '6px' }}>{log.details}</td>
                    <td style={{ border: '1px solid black', padding: '6px', textAlign: 'center' }}>{log.handler}</td>
                  </tr>
                ))}
                
                {/* Add empty rows to fill the page layout */}
                {Array.from({ length: Math.max(0, 15 - maintenanceData.length) }).map((_, idx) => (
                  <tr key={`empty-maint-${idx}`}>
                    <td style={{ border: '1px solid black', padding: '12px' }}></td>
                    <td style={{ border: '1px solid black', padding: '12px' }}></td>
                    <td style={{ border: '1px solid black', padding: '12px' }}></td>
                    <td style={{ border: '1px solid black', padding: '12px' }}></td>
                    <td style={{ border: '1px solid black', padding: '12px' }}></td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {/* Footer Row */}
            <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid black', fontSize: '11px', marginTop: '12px' }}>
              <tbody>
                <tr style={{ backgroundColor: '#f3f4f6', fontWeight: 'bold' }}>
                  <td style={{ border: '1px solid black', padding: '8px', textAlign: 'center', width: '75%' }}>
                    รวมจำนวนรายการซ่อมบำรุงทั้งหมด ( Total Records )
                  </td>
                  <td style={{ border: '1px solid black', padding: '8px', textAlign: 'center', width: '25%' }}>
                    ....................... {maintenanceData.length} ....................... รายการ
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Signature Section */}
            <div style={{ display: 'flex', border: '1px solid black', marginTop: '12px', fontSize: '11px' }}>
              <div style={{ flex: 1, borderRight: '1px solid black', padding: '24px 16px', textAlign: 'center' }}>
                <p style={{ marginBottom: '40px', fontWeight: 'bold' }}>Prepared By</p>
                <p>......................................................</p>
                <p style={{ margin: '8px 0' }}>( ...................................................... )</p>
                <p>Date : ........./........./.........</p>
              </div>
              <div style={{ flex: 1, borderRight: '1px solid black', padding: '24px 16px', textAlign: 'center' }}>
                <p style={{ marginBottom: '40px', fontWeight: 'bold' }}>Checked By</p>
                <p>......................................................</p>
                <p style={{ margin: '8px 0' }}>( ...................................................... )</p>
                <p>Date : ........./........./.........</p>
              </div>
              <div style={{ flex: 1, padding: '24px 16px', textAlign: 'center' }}>
                <p style={{ marginBottom: '40px', fontWeight: 'bold' }}>Approved By</p>
                <p>......................................................</p>
                <p style={{ margin: '8px 0' }}>( ...................................................... )</p>
                <p>Date : ........./........./.........</p>
              </div>
            </div>

            <div style={{ marginTop: '8px', fontSize: '10px' }}>
              หมายเหตุ : เอกสารนี้เป็นเอกสารจากระบบ ห้ามทำการแก้ไขด้วยลายมือ
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reports;
