import React, { useState, useEffect } from 'react';
import { apiRequest, API_BASE_URL } from '../utils/api';
import DataTable from '../components/DataTable';
import SearchBar from '../components/SearchBar';
import Modal from '../components/Modal';
import { Edit2, Trash2, Plus, Paperclip, Wrench } from 'lucide-react';

const MaintenanceLog = ({ user }) => {
  const [logs, setLogs] = useState([]);
  const [molds, setMolds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Filtering & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMoldFilter, setSelectedMoldFilter] = useState('');

  // UI state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formMode, setFormMode] = useState('add'); // 'add' or 'edit'
  const [imagePreview, setImagePreview] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    id: '',
    moldId: '',
    date: '',
    handler: '',
    details: '',
    updateMoldStatus: 'ACTIVE',
    nextMaintenanceDate: '',
  });

  useEffect(() => {
    fetchLogs();
    fetchMolds();
  }, [searchQuery, selectedMoldFilter]);

  const fetchLogs = async () => {
    setLoading(true);
    let endpoint = '/maintenance?';
    if (selectedMoldFilter) endpoint += `moldId=${selectedMoldFilter}&`;

    const res = await apiRequest(endpoint);
    setLoading(false);
    if (res.error) {
      setError(res.error);
    } else if (res.data) {
      // client search filter for code/handler
      let filteredLogs = res.data;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        filteredLogs = res.data.filter(log => 
          log.mold?.moldCode.toLowerCase().includes(q) ||
          log.handler.toLowerCase().includes(q) ||
          log.details.toLowerCase().includes(q)
        );
      }
      setLogs(filteredLogs);
    }
  };

  const fetchMolds = async () => {
    const res = await apiRequest('/molds');
    if (res.data) {
      setMolds(res.data);
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedMoldFilter('');
  };

  // Open Log Modal
  const openAddModal = () => {
    setFormMode('add');
    setFormData({
      id: '',
      moldId: molds[0]?.id || '',
      date: new Date().toISOString().split('T')[0],
      handler: user?.name || '',
      details: '',
      updateMoldStatus: 'ACTIVE',
      nextMaintenanceDate: '',
    });
    setImagePreview(null);
    setSelectedFile(null);
    setError('');
    setSuccess('');
    setIsModalOpen(true);
  };

  const openEditModal = (log) => {
    setFormMode('edit');
    setFormData({
      id: log.id,
      moldId: log.moldId,
      date: log.date ? log.date.split('T')[0] : '',
      handler: log.handler,
      details: log.details,
      updateMoldStatus: log.mold?.status || 'ACTIVE',
      nextMaintenanceDate: log.mold?.nextMaintenance ? log.mold?.nextMaintenance.split('T')[0] : '',
    });
    setImagePreview(log.imageUrl ? `${API_BASE_URL}${log.imageUrl}` : null);
    setSelectedFile(null);
    setError('');
    setSuccess('');
    setIsModalOpen(true);
  };

  // Handle Image attachment selection
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      // Show local thumbnail preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.moldId || !formData.handler || !formData.details) {
      setError('กรุณากรอกข้อมูลในช่องที่จำเป็นให้ครบถ้วน');
      return;
    }

    // Since we are uploading an image, we MUST use FormData!
    const bodyFormData = new FormData();
    bodyFormData.append('moldId', formData.moldId);
    bodyFormData.append('date', formData.date);
    bodyFormData.append('handler', formData.handler);
    bodyFormData.append('details', formData.details);
    bodyFormData.append('updateMoldStatus', formData.updateMoldStatus);
    bodyFormData.append('nextMaintenanceDate', formData.nextMaintenanceDate);

    if (selectedFile) {
      bodyFormData.append('image', selectedFile);
    }

    let res;
    if (formMode === 'add') {
      res = await apiRequest('/maintenance', {
        method: 'POST',
        body: bodyFormData,
      });
    } else {
      res = await apiRequest(`/maintenance/${formData.id}`, {
        method: 'PUT',
        body: bodyFormData,
      });
    }

    if (res.error) {
      setError(res.error);
    } else {
      setSuccess(`บันทึกประวัติซ่อมบำรุงสำเร็จ`);
      setIsModalOpen(false);
      fetchLogs();
      fetchMolds();
    }
  };

  // Delete Log
  const handleDeleteLog = async (id) => {
    if (window.confirm('คุณแน่ใจหรือไม่ว่าต้องการลบประวัติการซ่อมบำรุงรายการนี้?')) {
      setError('');
      setSuccess('');
      const res = await apiRequest(`/maintenance/${id}`, {
        method: 'DELETE',
      });
      if (res.error) {
        setError(res.error);
      } else {
        setSuccess('ลบประวัติการซ่อมบำรุงสำเร็จ');
        fetchLogs();
      }
    }
  };

  const headers = [
    { label: 'วันที่' },
    { label: 'CUSTOMER' },
    { label: 'PART NO.' },
    { label: 'ช่างซ่อม/ผู้ดำเนินการ' },
    { label: 'รายละเอียด' },
    { label: 'รูปภาพ/ใบเสร็จ' },
    { label: 'จัดการ', style: { width: '100px' } }
  ];

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-GB'); // DD/MM/YYYY
  };

  return (
    <div>
      {error && <div className="alert-banner alert-banner-error"><span>⚠️</span><span>{error}</span></div>}
      {success && <div className="alert-banner alert-banner-success"><span>✅</span><span>{success}</span></div>}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 600 }}>ประวัติซ่อมบำรุงทั้งหมด ({logs.length})</h2>
        <button onClick={openAddModal} className="btn btn-primary">
          <Plus size={16} />
          <span>เพิ่มประวัติซ่อมบำรุง</span>
        </button>
      </div>

      {/* Filter and Search */}
      <SearchBar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        placeholder="ค้นหาผู้ดำเนินการ, รหัสแม่พิมพ์, หรือรายละเอียด..."
        filters={[
          {
            value: selectedMoldFilter,
            onChange: setSelectedMoldFilter,
            placeholder: 'กรองตามแม่พิมพ์',
            options: molds.map(m => ({ value: m.id.toString(), label: m.moldCode }))
          }
        ]}
        onReset={handleResetFilters}
      />

      {/* Table grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>กำลังโหลดข้อมูลประวัติซ่อมบำรุง...</div>
      ) : (
        <DataTable
          headers={headers}
          data={logs}
          renderRow={(log) => (
            <tr key={log.id}>
              <td>{formatDate(log.date)}</td>
              <td>{log.mold?.customer || '-'}</td>
              <td style={{ fontWeight: '600', color: '#1e3a8a' }}>{log.mold?.moldCode || 'DELETED'}</td>
              <td>{log.handler}</td>
              <td style={{ maxWidth: '280px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }} title={log.details}>
                {log.details}
              </td>
              <td>
                {log.imageUrl ? (
                  <a 
                    href={`${API_BASE_URL}${log.imageUrl}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="badge badge-active"
                    style={{ textDecoration: 'none', display: 'inline-flex', gap: '4px', alignItems: 'center' }}
                  >
                    <Paperclip size={12} />
                    <span>ดูรูปภาพ</span>
                  </a>
                ) : (
                  <span style={{ color: '#94a3b8' }}>-</span>
                )}
              </td>
              <td>
                <div className="actions-cell">
                  <button onClick={() => openEditModal(log)} className="btn-icon" title="แก้ไข">
                    <Edit2 size={16} />
                  </button>
                  {user?.role === 'ADMIN' && (
                    <button onClick={() => handleDeleteLog(log.id)} className="btn-icon" style={{ color: '#ef4444' }} title="ลบรายการ">
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          )}
        />
      )}

      {/* Form modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={formMode === 'add' ? 'เพิ่มประวัติการซ่อมบำรุง' : 'แก้ไขประวัติการซ่อมบำรุง'}
        footer={
          <>
            <button onClick={() => setIsModalOpen(false)} className="btn btn-secondary">ยกเลิก</button>
            <button onClick={handleFormSubmit} className="btn btn-primary">บันทึกข้อมูล</button>
          </>
        }
      >
        <form onSubmit={handleFormSubmit} encType="multipart/form-data">
          <div className="form-row">
            <div className="form-group">
              <label>เลือกแม่พิมพ์ที่ซ่อมบำรุง *</label>
              <select
                value={formData.moldId}
                onChange={(e) => setFormData({ ...formData, moldId: e.target.value })}
                className="form-control"
                disabled={formMode === 'edit'}
              >
                {molds.map(m => (
                  <option key={m.id} value={m.id}>{m.moldCode} - {m.customer || m.moldName}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>วันที่ซ่อมบำรุง *</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="form-control"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>ช่างผู้รับผิดชอบ *</label>
              <input
                type="text"
                value={formData.handler}
                onChange={(e) => setFormData({ ...formData, handler: e.target.value })}
                className="form-control"
                placeholder="ชื่อช่างซ่อม"
              />
            </div>
          </div>

          {/* Conditional post-maintenance status updates */}
          {formMode === 'add' && (
            <div className="form-row">
              <div className="form-group">
                <label>ปรับสถานะแม่พิมพ์หลังซ่อมบำรุง</label>
                <select
                  value={formData.updateMoldStatus}
                  onChange={(e) => setFormData({ ...formData, updateMoldStatus: e.target.value })}
                  className="form-control"
                >
                  <option value="ACTIVE">Active (พร้อมใช้งาน)</option>
                  <option value="PENDING_PM">Pending PM (รอซ่อมบำรุงตามรอบ)</option>
                  <option value="REPAIR">Repair (กำลังซ่อมแซม)</option>
                  <option value="INACTIVE">Inactive (เลิกใช้งาน)</option>
                </select>
              </div>
              <div className="form-group">
                <label>ตั้งกำหนดซ่อมบำรุงครั้งถัดไป</label>
                <input
                  type="date"
                  value={formData.nextMaintenanceDate}
                  onChange={(e) => setFormData({ ...formData, nextMaintenanceDate: e.target.value })}
                  className="form-control"
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label>รายละเอียดการซ่อมบำรุง *</label>
            <textarea
              value={formData.details}
              onChange={(e) => setFormData({ ...formData, details: e.target.value })}
              className="form-control"
              rows="4"
              placeholder="อธิบายรายละเอียดงานที่ทำ (เช่น ทำความสะอาด, เปลี่ยนแกน, หล่อลื่น...)"
            ></textarea>
          </div>

          {/* Multer image upload selector */}
          <div className="form-group">
            <label>แนบรูปภาพ (ใบเสร็จ / จุดที่เสียหาย)</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="form-control"
            />
            {imagePreview && (
              <div className="image-preview-container">
                <img 
                  src={imagePreview} 
                  alt="Receipt upload preview" 
                  className="image-preview-img" 
                />
              </div>
            )}
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default MaintenanceLog;
