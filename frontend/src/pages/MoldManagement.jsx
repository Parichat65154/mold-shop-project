import React, { useState, useEffect } from 'react';
import { apiRequest, API_BASE_URL } from '../utils/api';
import DataTable from '../components/DataTable';
import SearchBar from '../components/SearchBar';
import Modal from '../components/Modal';
import { Edit2, Trash2, Eye, Plus, Wrench, QrCode } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';

const translateStatus = (status) => {
  switch (status) {
    case 'ACTIVE': return 'ใช้งาน';
    case 'REPAIR': return 'ซ่อมแซม';
    case 'PENDING_PM': return 'รอซ่อมบำรุง';
    case 'INACTIVE': return 'ไม่ใช้งาน';
    default: return status;
  }
};

const CUSTOMERS_LIST = [
  "B. Grimm",
  "CANADIANSOLAR",
  "CARRIER",
  "DAIKIN",
  "DAIMA",
  "GENERAL",
  "FISHER",
  "HISENSE",
  "KYE",
  "L&S แหลมฉบัง",
  "MACO",
  "MIC",
  "BOSS",
  "MIDEA",
  "SAMRUAY",
  "THAIMAKE",
  "TONGRUN",
  "TRANE (ท่าข้าม)"
];

const MoldManagement = ({ user }) => {
  const [molds, setMolds] = useState([]);
  const [machines, setMachines] = useState([]);
  const [locations, setLocations] = useState([]);
  
  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [machineFilter, setMachineFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');

  // UI state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isLogsOpen, setIsLogsOpen] = useState(false);
  const [selectedMold, setSelectedMold] = useState(null);
  const [moldLogs, setMoldLogs] = useState([]);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [qrMold, setQrMold] = useState(null);
  const [selectedPrintMolds, setSelectedPrintMolds] = useState([]);
  const [printQueue, setPrintQueue] = useState([]);
  const [isSelectMode, setIsSelectMode] = useState(false);

  // Form State
  const [formMode, setFormMode] = useState('add'); // 'add' or 'edit'
  const [formData, setFormData] = useState({
    id: '',
    moldCode: '',
    moldName: '',
    customer: '',
    machineId: '',
    locationId: '',
    status: 'ACTIVE',
    lastMaintenance: '',
    nextMaintenance: '',
    remark: '',
  });

  useEffect(() => {
    fetchMolds();
    fetchDropdowns();
  }, [searchQuery, statusFilter, machineFilter, locationFilter]);

  const fetchMolds = async () => {
    setLoading(true);
    let endpoint = '/molds?';
    if (searchQuery) endpoint += `search=${encodeURIComponent(searchQuery)}&`;
    if (statusFilter) endpoint += `status=${statusFilter}&`;
    if (machineFilter) endpoint += `machineId=${machineFilter}&`;
    if (locationFilter) endpoint += `locationId=${locationFilter}&`;

    const res = await apiRequest(endpoint);
    setLoading(false);
    if (res.error) {
      setError(res.error);
    } else if (res.data) {
      setMolds(res.data);
    }
  };

  const fetchDropdowns = async () => {
    const machinesRes = await apiRequest('/machines');
    const locationsRes = await apiRequest('/locations');
    if (machinesRes.data) {
      const sortedMachines = machinesRes.data.sort((a, b) => 
        a.code.localeCompare(b.code, undefined, { numeric: true, sensitivity: 'base' })
      );
      setMachines(sortedMachines);
    }
    if (locationsRes.data) {
      const sortedLocations = locationsRes.data.sort((a, b) => 
        a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
      );
      setLocations(sortedLocations);
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('');
    setMachineFilter('');
    setLocationFilter('');
  };

  // Open Form modal
  const openAddForm = () => {
    setFormMode('add');
    setFormData({
      id: '',
      moldCode: '',
      moldName: '-',
      customer: '',
      machineId: machines[0]?.id || '',
      locationId: locations[0]?.id || '',
      status: '',
      lastMaintenance: '',
      repairCompletedAt: '',
      nextMaintenance: '',
      remark: '',
      originalStatus: '',
    });
    setError('');
    setSuccess('');
    setIsFormOpen(true);
  };

  const openEditForm = (mold) => {
    setFormMode('edit');
    setFormData({
      id: mold.id,
      moldCode: mold.moldCode,
      moldName: mold.moldName,
      customer: mold.customer,
      machineId: mold.machineId.toString(),
      locationId: mold.locationId.toString(),
      status: mold.status,
      lastMaintenance: mold.lastMaintenance ? mold.lastMaintenance.split('T')[0] : '',
      nextMaintenance: mold.nextMaintenance ? mold.nextMaintenance.split('T')[0] : '',
      repairCompletedAt: mold.repairCompletedAt ? mold.repairCompletedAt.split('T')[0] : '',
      remark: mold.remark || '',
      originalStatus: mold.status,
    });
    setError('');
    setSuccess('');
    setIsFormOpen(true);
  };

  const handleDateChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const calculateRepairDuration = (start, end) => {
    if (!start || !end) return null;
    const startDate = new Date(start);
    const endDate = new Date(end);
    const diffTime = endDate - startDate;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return 'ข้อมูลวันที่ไม่ถูกต้อง';
    if (diffDays === 0) return 'ซ่อมเสร็จภายในวันเดียว';
    return `ใช้เวลาซ่อม ${diffDays} วัน`;
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Client validation
    if (!formData.moldCode || !formData.customer || !formData.locationId || !formData.status) {
      setError('กรุณากรอกข้อมูลในช่องที่มีเครื่องหมาย * ให้ครบถ้วน');
      return;
    }

    const isStatusChanged = formMode === 'edit' && formData.status !== formData.originalStatus;

    if (isStatusChanged) {
      if (!formData.lastMaintenance || !formData.repairCompletedAt) {
        setError('กรุณากรอกข้อมูลวันที่ซ่อมบำรุงให้ครบถ้วน เมื่อมีการเปลี่ยนสถานะ');
        return;
      }
    }

    const payload = {
      ...formData,
      machineId: parseInt(formData.machineId),
      locationId: parseInt(formData.locationId),
    };

    let res;
    if (formMode === 'add') {
      res = await apiRequest('/molds', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } else {
      res = await apiRequest(`/molds/${formData.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    }

    if (res.error) {
      setError(res.error);
    } else {
      setSuccess(`บันทึกข้อมูลแม่พิมพ์สำเร็จ`);
      setIsFormOpen(false);
      fetchMolds();
    }
  };

  // Delete Mold
  const handleDeleteMold = async (id, code) => {
    if (window.confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบแม่พิมพ์: ${code}? ประวัติซ่อมบำรุงที่เกี่ยวข้องจะถูกลบทั้งหมด`)) {
      setError('');
      setSuccess('');
      const res = await apiRequest(`/molds/${id}`, {
        method: 'DELETE',
      });
      if (res.error) {
        setError(res.error);
      } else {
        setSuccess('ลบข้อมูลแม่พิมพ์สำเร็จ');
        fetchMolds();
      }
    }
  };

  // View Maintenance Logs
  const handleViewLogs = async (mold) => {
    setSelectedMold(mold);
    setIsLogsOpen(true);
    setMoldLogs([]);
    const res = await apiRequest(`/maintenance?moldId=${mold.id}`);
    if (res.data) {
      setMoldLogs(res.data);
    }
  };

  const handleViewQr = (mold) => {
    setQrMold(mold);
    setIsQrModalOpen(true);
  };

  const handlePrintQr = () => {
    const canvas = document.getElementById('qr-canvas');
    if (canvas) {
      const pngUrl = canvas.toDataURL('image/png').replace('image/png', 'image/octet-stream');
      const downloadLink = document.createElement('a');
      downloadLink.href = pngUrl;
      downloadLink.download = `QR_${qrMold.moldCode}.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
    }
  };

  const triggerBulkPrint = () => {
    const moldsToPrint = molds.filter(m => selectedPrintMolds.includes(m.id));
    if (moldsToPrint.length === 0) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('เบราว์เซอร์ของคุณบล็อก Pop-ups เอาไว้ กรุณาอนุญาต Pop-ups เพื่อสั่งพิมพ์ QR Code ครับ');
      return;
    }

    printWindow.document.write('<html><body><h2 style="text-align:center;font-family:sans-serif;margin-top:50px;">กำลังเตรียมข้อมูลสำหรับพิมพ์... (กรุณารอสักครู่)</h2></body></html>');

    setPrintQueue(moldsToPrint);
    
    setTimeout(() => {
      try {
        printWindow.document.open();
        printWindow.document.write(`
          <html>
            <head>
              <title>Print QR Codes</title>
              <style>
                body { font-family: sans-serif; text-align: center; margin: 0; padding: 20px; }
                .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 30px; }
                .qr-item { border: 1px dashed #ccc; padding: 20px; border-radius: 8px; page-break-inside: avoid; display: flex; flex-direction: column; align-items: center; justify-content: center; }
                .qr-item img { width: 100%; max-width: 250px; height: auto; margin-bottom: 15px; }
                .title { font-weight: bold; font-size: 18px; margin-bottom: 5px; }
                .subtitle { color: #666; font-size: 14px; }
                @media print {
                  .no-print { display: none; }
                  .qr-item { border: none; padding: 10px; }
                  body { padding: 0; }
                  .grid { grid-template-columns: repeat(3, 1fr); gap: 20px; }
                }
              </style>
            </head>
            <body>
              <div class="no-print" style="margin-bottom: 20px;">
                <button onclick="window.print()" style="padding: 10px 20px; font-size: 16px; cursor: pointer; background: #10b981; color: white; border: none; border-radius: 4px;">Print Now</button>
              </div>
              <div class="grid">
        `);
        
        moldsToPrint.forEach(mold => {
          const canvas = document.getElementById(`qr-bulk-${mold.id}`);
          if (canvas) {
            const imgData = canvas.toDataURL('image/png');
            printWindow.document.write(`
              <div class="qr-item">
                <img src="${imgData}" />
                <div class="title">${mold.moldCode}</div>
                <div class="subtitle">${mold.customer}</div>
              </div>
            `);
          }
        });
        
        printWindow.document.write(`
              </div>
            </body>
          </html>
        `);
        printWindow.document.close();
      } catch (err) {
        console.error('Print window error:', err);
        alert('เกิดข้อผิดพลาดในการสร้างหน้าพิมพ์');
      } finally {
        setPrintQueue([]);
        setSelectedPrintMolds([]);
        setIsSelectMode(false);
      }
    }, 1000);
  };

  const toggleSelectMode = () => {
    setIsSelectMode(!isSelectMode);
    if (isSelectMode) {
      setSelectedPrintMolds([]);
    }
  };

  const baseHeaders = [
    { label: 'NO.', style: { textAlign: 'center', width: '60px' } },
    { label: 'CUSTOMER' },
    { label: 'PART NO.' },
    { label: 'สถานะ' },
    { label: 'จัดการ', style: { width: '140px' } }
  ];

  const headers = isSelectMode 
    ? [
        { 
          label: (
            <input 
              type="checkbox" 
              checked={selectedPrintMolds.length > 0 && selectedPrintMolds.length === molds.length}
              onChange={() => {
                if (selectedPrintMolds.length === molds.length) {
                  setSelectedPrintMolds([]);
                } else {
                  setSelectedPrintMolds(molds.map(m => m.id));
                }
              }}
              style={{ cursor: 'pointer' }}
            />
          ), 
          style: { textAlign: 'center', width: '40px' } 
        },
        ...baseHeaders
      ]
    : baseHeaders;

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-GB'); // DD/MM/YYYY
  };

  return (
    <div>
      {error && <div className="alert-banner alert-banner-error"><span>⚠️</span><span>{error}</span></div>}
      {success && <div className="alert-banner alert-banner-success"><span>✅</span><span>{success}</span></div>}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 600 }}>แม่พิมพ์ทั้งหมด ({molds.length})</h2>
        <div style={{ display: 'flex', gap: '12px' }}>
          {isSelectMode && selectedPrintMolds.length > 0 && (
            <button onClick={triggerBulkPrint} className="btn btn-secondary" style={{ borderColor: '#10b981', color: '#10b981' }}>
              <QrCode size={16} style={{ marginRight: '6px' }} />
              พิมพ์ QR ({selectedPrintMolds.length})
            </button>
          )}
          <button onClick={toggleSelectMode} className="btn btn-secondary">
            {isSelectMode ? 'ยกเลิกการเลือก' : 'เลือกหลายรายการ'}
          </button>
          {!isSelectMode && (
            <button onClick={openAddForm} className="btn btn-primary">
              <Plus size={16} />
              <span>เพิ่มแม่พิมพ์</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <SearchBar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        placeholder="ค้นหารหัสแม่พิมพ์, ชื่อ หรือลูกค้า..."
        filters={[
          {
            value: statusFilter,
            onChange: setStatusFilter,
            placeholder: 'ทุกสถานะ',
            options: [
              { value: 'ACTIVE', label: 'Active (ใช้งาน)' },
              { value: 'REPAIR', label: 'Repair (ซ่อมแซม)' },
              { value: 'PENDING_PM', label: 'Pending PM (รอซ่อมบำรุง)' },
              { value: 'INACTIVE', label: 'Inactive (ไม่ใช้งาน)' }
            ]
          }
        ]}
        onReset={handleResetFilters}
      />

      {/* Table grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>กำลังโหลดข้อมูลแม่พิมพ์...</div>
      ) : (
        <DataTable
          headers={headers}
          data={molds}
          renderRow={(mold, index) => (
            <tr key={mold.id}>
              {isSelectMode && (
                <td style={{ textAlign: 'center' }}>
                  <input 
                    type="checkbox"
                    checked={selectedPrintMolds.includes(mold.id)}
                    onChange={() => {
                      setSelectedPrintMolds(prev => 
                        prev.includes(mold.id) ? prev.filter(id => id !== mold.id) : [...prev, mold.id]
                      );
                    }}
                    style={{ cursor: 'pointer' }}
                  />
                </td>
              )}
              <td style={{ textAlign: 'center' }}>{index + 1}</td>
              <td>{mold.customer || '-'}</td>
              <td style={{ fontWeight: '600', color: '#1e3a8a' }}>{mold.moldCode}</td>
              <td>
                <span className={`badge badge-${mold.status.toLowerCase()}`}>
                  {translateStatus(mold.status)}
                </span>
              </td>
              <td>
                <div className="actions-cell">
                  <button onClick={() => handleViewQr(mold)} className="btn-icon" title="พิมพ์ QR Code">
                    <QrCode size={16} />
                  </button>
                  <button onClick={() => handleViewLogs(mold)} className="btn-icon" title="ดูประวัติซ่อมบำรุง">
                    <Eye size={16} />
                  </button>
                  <button onClick={() => openEditForm(mold)} className="btn-icon" title="แก้ไข">
                    <Edit2 size={16} />
                  </button>
                  {user?.role === 'ADMIN' && (
                    <button onClick={() => handleDeleteMold(mold.id, mold.moldCode)} className="btn-icon" style={{ color: '#ef4444' }} title="ลบแม่พิมพ์">
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          )}
        />
      )}

      {/* Add / Edit Mold Form Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={formMode === 'add' ? 'เพิ่มแม่พิมพ์ใหม่' : 'แก้ไขข้อมูลแม่พิมพ์'}
        footer={
          <>
            <button onClick={() => setIsFormOpen(false)} className="btn btn-secondary">ยกเลิก</button>
            <button onClick={handleFormSubmit} className="btn btn-primary">บันทึกข้อมูล</button>
          </>
        }
      >
        <form onSubmit={handleFormSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>รหัสแม่พิมพ์ (PART NO.) *</label>
              <input
                type="text"
                value={formData.moldCode}
                onChange={(e) => setFormData({ ...formData, moldCode: e.target.value })}
                className="form-control"
                placeholder="เช่น MOLD-101"
                disabled={formMode === 'edit'}
              />
            </div>
            <div className="form-group">
              <label>ลูกค้า (CUSTOMER) *</label>
              <select
                value={formData.customer}
                onChange={(e) => setFormData({ ...formData, customer: e.target.value })}
                className="form-control"
              >
                <option value="">--- เลือกลูกค้า ---</option>
                {CUSTOMERS_LIST.map((c, index) => (
                  <option key={index} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>ล็อคจัดเก็บ *</label>
              <select
                value={formData.locationId}
                onChange={(e) => setFormData({ ...formData, locationId: e.target.value })}
                className="form-control"
              >
                {locations.map(l => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>สถานะ *</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="form-control"
              >
                <option value="">--- เลือกสถานะ ---</option>
                <option value="ACTIVE">Active (ใช้งาน)</option>
                <option value="REPAIR">Repair (ซ่อมแซม)</option>
                <option value="PENDING_PM">Pending PM (รอซ่อมบำรุง)</option>
                <option value="INACTIVE">Inactive (ไม่ใช้งาน)</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>วันแจ้งซ่อมบำรุง {formMode === 'edit' && formData.status !== formData.originalStatus && '*'}</label>
              <input
                type="date"
                value={formData.lastMaintenance}
                onChange={(e) => handleDateChange('lastMaintenance', e.target.value)}
                className="form-control"
              />
            </div>
            <div className="form-group">
              <label>วันที่ซ่อมเสร็จ {formMode === 'edit' && formData.status !== formData.originalStatus && '*'}</label>
              <input
                type="date"
                value={formData.repairCompletedAt || ''}
                onChange={(e) => handleDateChange('repairCompletedAt', e.target.value)}
                className="form-control"
              />
              {formData.lastMaintenance && formData.repairCompletedAt && (
                <div style={{ fontSize: '12px', color: '#10b981', marginTop: '4px', fontWeight: 'bold' }}>
                  {calculateRepairDuration(formData.lastMaintenance, formData.repairCompletedAt)}
                </div>
              )}
            </div>
          </div>

          <div className="form-group">
            <label>หมายเหตุ / รายละเอียดเพิ่มเติม</label>
            <textarea
              value={formData.remark}
              onChange={(e) => setFormData({ ...formData, remark: e.target.value })}
              className="form-control"
              rows="3"
              placeholder="ระบุรายละเอียดการซ่อม"
            ></textarea>
          </div>
        </form>
      </Modal>

      {/* History Maintenance Logs Sub-Modal */}
      <Modal
        isOpen={isLogsOpen}
        onClose={() => setIsLogsOpen(false)}
        title={`ประวัติการซ่อมบำรุง: ${selectedMold?.moldCode}`}
        footer={<button onClick={() => setIsLogsOpen(false)} className="btn btn-secondary">ปิด</button>}
      >
        <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
          {moldLogs.length > 0 ? (
            moldLogs.map((log) => (
              <div 
                key={log.id} 
                style={{ 
                  padding: '16px', 
                  borderBottom: '1px solid #e2e8f0', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '8px' 
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: '600', color: '#1e293b' }}>{formatDate(log.date)}</span>
                </div>
                <div style={{ fontSize: '14px', color: '#475569' }}>
                  <strong>ผู้ดำเนินการ:</strong> {log.handler}
                </div>
                <div style={{ fontSize: '14px', color: '#475569' }}>
                  <strong>รายละเอียด:</strong> {log.details}
                </div>
                {log.imageUrl && (
                  <div style={{ marginTop: '8px' }}>
                    <a href={`${API_BASE_URL}${log.imageUrl}`} target="_blank" rel="noopener noreferrer">
                      <img 
                        src={`${API_BASE_URL}${log.imageUrl}`} 
                        alt="Maintenance upload" 
                        style={{ maxWidth: '120px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                      />
                    </a>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div style={{ textAlign: 'center', padding: '32px 0', color: '#64748b' }}>
              ยังไม่มีประวัติการซ่อมบำรุงสำหรับแม่พิมพ์นี้
            </div>
          )}
        </div>
      </Modal>

      {/* QR Code Modal */}
      <Modal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        title={`QR Code: ${qrMold?.moldCode}`}
        footer={
          <>
            <button onClick={() => setIsQrModalOpen(false)} className="btn btn-secondary">ปิด</button>
            <button onClick={handlePrintQr} className="btn btn-primary">ดาวน์โหลด / พิมพ์</button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px' }}>
          <p style={{ marginBottom: '20px', color: '#64748b' }}>
            นำ QR Code นี้ไปติดที่แม่พิมพ์เพื่อให้ช่างสแกนดูรายละเอียดได้ทันที
          </p>
          <div style={{ padding: '20px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px' }}>
            {qrMold && (
              <QRCodeCanvas 
                id="qr-canvas"
                value={JSON.stringify({ type: 'mold', id: qrMold.id })}
                size={200}
                level="H"
                includeMargin={true}
              />
            )}
          </div>
          <div style={{ marginTop: '16px', fontWeight: 'bold', fontSize: '18px', color: '#1e293b' }}>
            {qrMold?.moldCode}
          </div>
          <div style={{ color: '#64748b', fontSize: '14px' }}>
            {qrMold?.customer}
          </div>
        </div>
      </Modal>

      {/* Hidden QR Codes for bulk printing */}
      <div style={{ display: 'none' }}>
        {printQueue.map(mold => (
          <QRCodeCanvas 
            key={mold.id}
            id={`qr-bulk-${mold.id}`}
            value={JSON.stringify({ type: 'mold', id: mold.id })}
            size={200}
            level="H"
            includeMargin={true}
          />
        ))}
      </div>
    </div>
  );
};

export default MoldManagement;
