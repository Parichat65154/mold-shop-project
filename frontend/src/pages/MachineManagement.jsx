import React, { useState, useEffect } from 'react';
import { apiRequest } from '../utils/api';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { Edit2, Trash2, Plus } from 'lucide-react';

const MachineManagement = ({ userRole }) => {
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // UI state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formMode, setFormMode] = useState('add'); // 'add' or 'edit'
  
  // Form State
  const [formData, setFormData] = useState({
    id: '',
    code: '',
    name: '',
    description: '',
  });

  useEffect(() => {
    fetchMachines();
  }, []);

  const fetchMachines = async () => {
    setLoading(true);
    setError('');
    const res = await apiRequest('/machines');
    setLoading(false);
    if (res.error) {
      setError(res.error);
    } else if (res.data) {
      const sortedMachines = res.data.sort((a, b) => 
        a.code.localeCompare(b.code, undefined, { numeric: true, sensitivity: 'base' })
      );
      setMachines(sortedMachines);
    }
  };

  const openAddModal = () => {
    setFormMode('add');
    setFormData({
      id: '',
      code: '',
      name: '',
      description: '',
    });
    setError('');
    setSuccess('');
    setIsModalOpen(true);
  };

  const openEditModal = (machine) => {
    setFormMode('edit');
    setFormData({
      id: machine.id,
      code: machine.code,
      name: machine.name,
      description: machine.description || '',
    });
    setError('');
    setSuccess('');
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Field validation
    if (!formData.code || !formData.name) {
      setError('กรุณากรอกข้อมูลในช่องที่จำเป็นให้ครบถ้วน');
      return;
    }

    const payload = {
      code: formData.code,
      name: formData.name,
      description: formData.description,
    };

    let res;
    if (formMode === 'add') {
      res = await apiRequest('/machines', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } else {
      res = await apiRequest(`/machines/${formData.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    }

    if (res.error) {
      setError(res.error);
    } else {
      setSuccess(`บันทึกข้อมูลเครื่องจักรสำเร็จ`);
      setIsModalOpen(false);
      fetchMachines();
    }
  };

  const handleDeleteMachine = async (id, code) => {
    if (window.confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบเครื่องจักร: ${code}?`)) {
      setError('');
      setSuccess('');
      const res = await apiRequest(`/machines/${id}`, {
        method: 'DELETE',
      });

      if (res.error) {
        setError(res.error);
      } else {
        setSuccess('ลบข้อมูลเครื่องจักรสำเร็จ');
        fetchMachines();
      }
    }
  };

  const headers = [
    { label: 'รหัสเครื่องจักร' },
    { label: 'ชื่อ / รุ่น' },
    { label: 'รายละเอียด' },
    { label: 'จัดการ', style: { width: '100px' } }
  ];

  return (
    <div>
      {error && <div className="alert-banner alert-banner-error"><span>⚠️</span><span>{error}</span></div>}
      {success && <div className="alert-banner alert-banner-success"><span>✅</span><span>{success}</span></div>}

      <div style={{ display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 600 }}>เครื่องจักรในระบบ ({machines.length})</h2>
        {userRole === 'ADMIN' && (
          <button onClick={openAddModal} className="btn btn-primary">
            <Plus size={16} />
            <span>เพิ่มเครื่องจักร</span>
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>กำลังโหลดข้อมูลเครื่องจักร...</div>
      ) : (
        <DataTable
          headers={headers}
          data={machines}
          renderRow={(machine) => (
            <tr key={machine.id}>
              <td style={{ fontWeight: '600', color: '#1e3a8a' }}>{machine.code}</td>
              <td>{machine.name}</td>
              <td>{machine.description || '-'}</td>
              <td>
                <div className="actions-cell">
                  {userRole === 'ADMIN' ? (
                    <>
                      <button onClick={() => openEditModal(machine)} className="btn-icon" title="แก้ไข">
                        <Edit2 size={16} />
                      </button>
                      <button 
                        onClick={() => handleDeleteMachine(machine.id, machine.code)} 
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
        title={formMode === 'add' ? 'เพิ่มเครื่องจักรใหม่' : 'แก้ไขข้อมูลเครื่องจักร'}
        footer={
          <>
            <button onClick={() => setIsModalOpen(false)} className="btn btn-secondary">ยกเลิก</button>
            <button onClick={handleFormSubmit} className="btn btn-primary">บันทึกข้อมูล</button>
          </>
        }
      >
        <form onSubmit={handleFormSubmit}>
          <div className="form-group">
            <label>รหัสเครื่องจักร *</label>
            <input
              type="text"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              className="form-control"
              placeholder="เช่น MC-01"
            />
          </div>

          <div className="form-group">
            <label>ชื่อ / รุ่น *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="form-control"
              placeholder="เช่น เครื่องฉีด 120T"
            />
          </div>

          <div className="form-group">
            <label>รายละเอียด</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="form-control"
              rows="3"
              placeholder="ข้อมูลจำเพาะหรือหมายเหตุ..."
            ></textarea>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default MachineManagement;
