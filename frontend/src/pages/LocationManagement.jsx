import React, { useState, useEffect } from 'react';
import { apiRequest } from '../utils/api';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { Edit2, Trash2, Plus } from 'lucide-react';

const LocationManagement = ({ userRole }) => {
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // UI state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [formMode, setFormMode] = useState('add'); // 'add' or 'edit'
  
  // Form State
  const [formData, setFormData] = useState({
    id: '',
    name: '',
  });

  useEffect(() => {
    fetchLocations();
  }, []);

  const fetchLocations = async () => {
    setLoading(true);
    setError('');
    const res = await apiRequest('/locations');
    setLoading(false);
    if (res.error) {
      setError(res.error);
    } else if (res.data) {
      setLocations(res.data);
      setSelectedIds([]);
    }
  };

  const openAddModal = () => {
    setFormMode('add');
    setFormData({
      id: '',
      name: '',
    });
    setError('');
    setSuccess('');
    setIsModalOpen(true);
  };

  const openEditModal = (location) => {
    setFormMode('edit');
    setFormData({
      id: location.id,
      name: location.name,
    });
    setError('');
    setSuccess('');
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Single create or edit
    if (!formData.name) {
      setError('กรุณากรอกข้อมูลในช่องที่จำเป็นให้ครบถ้วน');
      return;
    }
    const payload = {
      name: formData.name,
    };

    let res;
    if (formMode === 'add') {
      res = await apiRequest('/locations', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } else {
      res = await apiRequest(`/locations/${formData.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    }

    if (res?.error) {
      setError(res.error);
    } else {
      setSuccess('บันทึกข้อมูลล็อคสำเร็จ');
      setIsModalOpen(false);
      fetchLocations();
    }
  };

  const handleDeleteLocation = async (id, name) => {
    if (window.confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบล็อค: ${name}?`)) {
      setError('');
      setSuccess('');
      const res = await apiRequest(`/locations/${id}`, {
        method: 'DELETE',
      });

      if (res.error) {
        setError(res.error);
      } else {
        setSuccess('ลบข้อมูลล็อคสำเร็จ');
        fetchLocations();
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (window.confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบล็อคที่เลือกทั้งหมด ${selectedIds.length} รายการ?`)) {
      setError('');
      setSuccess('');
      const res = await apiRequest('/locations/bulk-delete', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedIds }),
      });

      if (res.error) {
        setError(res.error);
      } else {
        setSuccess(`ลบข้อมูลล็อคทั้งหมด ${selectedIds.length} รายการสำเร็จ`);
        setSelectedIds([]);
        fetchLocations();
      }
    }
  };

  const headers = [
    ...(userRole === 'ADMIN' ? [{
      label: (
        <input 
          type="checkbox" 
          checked={selectedIds.length === Math.min(locations.length, 30) && locations.length > 0}
          onChange={(e) => {
            if (e.target.checked) {
              const maxAllowed = locations.slice(0, 30).map(loc => loc.id);
              setSelectedIds(maxAllowed);
              if (locations.length > 30) {
                alert('เลือกลบได้สูงสุด 30 รายการต่อครั้ง ระบบได้เลือก 30 รายการแรกให้คุณแล้ว');
              }
            } else {
              setSelectedIds([]);
            }
          }}
        />
      ),
      style: { width: '40px', textAlign: 'center' }
    }] : []),
    { label: 'รหัสล็อค (Rack)' },
    { label: 'จัดการ', style: { width: '100px' } }
  ];

  return (
    <div>
      {error && <div className="alert-banner alert-banner-error"><span>⚠️</span><span>{error}</span></div>}
      {success && <div className="alert-banner alert-banner-success"><span>✅</span><span>{success}</span></div>}

      <div style={{ display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 600 }}>ล็อคจัดเก็บแม่พิมพ์ ({locations.length})</h2>
        {userRole === 'ADMIN' && (
          <div style={{ display: 'flex', gap: '10px' }}>
            {selectedIds.length > 0 && (
              <button onClick={handleBulkDelete} className="btn" style={{ background: '#ef4444', color: 'white', border: 'none' }}>
                <Trash2 size={16} />
                <span>ลบที่เลือก ({selectedIds.length})</span>
              </button>
            )}
            <button onClick={openAddModal} className="btn btn-primary">
              <Plus size={16} />
              <span>เพิ่มล็อค</span>
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>กำลังโหลดข้อมูลล็อค...</div>
      ) : (
        <DataTable
          headers={headers}
          data={locations}
          renderRow={(location) => (
            <tr key={location.id}>
              {userRole === 'ADMIN' && (
                <td style={{ textAlign: 'center' }}>
                  <input 
                    type="checkbox" 
                    checked={selectedIds.includes(location.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        if (selectedIds.length >= 30) {
                          alert('คุณสามารถเลือกลบได้สูงสุด 30 รายการต่อครั้ง');
                          return;
                        }
                        setSelectedIds([...selectedIds, location.id]);
                      } else {
                        setSelectedIds(selectedIds.filter(id => id !== location.id));
                      }
                    }}
                  />
                </td>
              )}
              <td style={{ fontWeight: '600', color: '#1e3a8a' }}>{location.name}</td>
              <td>
                <div className="actions-cell">
                  {userRole === 'ADMIN' ? (
                    <>
                      <button onClick={() => openEditModal(location)} className="btn-icon" title="แก้ไข">
                        <Edit2 size={16} />
                      </button>
                      <button 
                        onClick={() => handleDeleteLocation(location.id, location.name)} 
                        className="btn-icon" 
                        style={{ color: '#ef4444' }}
                        title="ลบ"
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  ) : (
                    <span style={{ color: '#94a3b8', fontSize: '12px' }}>ไม่มีสิทธิ์</span>
                  )}
                </div>
              </td>
            </tr>
          )}
        />
      )}

      {/* Modal Form */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={formMode === 'add' ? 'เพิ่มล็อคใหม่' : 'แก้ไขข้อมูลล็อค'}
        footer={
          <>
            <button onClick={() => setIsModalOpen(false)} className="btn btn-secondary">ยกเลิก</button>
            <button onClick={handleFormSubmit} className="btn btn-primary">บันทึกข้อมูล</button>
          </>
        }
      >
        <form onSubmit={handleFormSubmit}>
          <div className="form-group">
            <label>รหัสล็อค (Rack) *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="form-control"
              placeholder="เช่น ชั้นวาง A1"
              disabled={formMode === 'edit'}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default LocationManagement;
