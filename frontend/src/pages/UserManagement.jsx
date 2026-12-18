import React, { useState, useEffect } from 'react';
import { apiRequest } from '../utils/api';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { Edit2, Trash2, Plus, UserPlus } from 'lucide-react';

const UserManagement = ({ currentUser }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // UI state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formMode, setFormMode] = useState('add'); // 'add' or 'edit'
  
  // Form State
  const [formData, setFormData] = useState({
    id: '',
    username: '',
    password: '',
    name: '',
    role: 'USER',
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    const res = await apiRequest('/users');
    setLoading(false);
    if (res.error) {
      setError(res.error);
    } else if (res.data) {
      setUsers(res.data);
    }
  };

  const openAddModal = () => {
    setFormMode('add');
    setFormData({
      id: '',
      username: '',
      password: '',
      name: '',
      role: 'USER',
    });
    setError('');
    setSuccess('');
    setIsModalOpen(true);
  };

  const openEditModal = (user) => {
    setFormMode('edit');
    setFormData({
      id: user.id,
      username: user.username,
      password: '', // Leave blank on edit unless changing
      name: user.name,
      role: user.role,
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
    if (!formData.username || !formData.name || !formData.role) {
      setError('กรุณากรอกข้อมูลในช่องที่จำเป็นให้ครบถ้วน');
      return;
    }
    if (formMode === 'add' && !formData.password) {
      setError('กรุณากำหนดรหัสผ่านสำหรับบัญชีใหม่');
      return;
    }

    const payload = {
      username: formData.username,
      name: formData.name,
      role: formData.role,
    };
    if (formData.password) {
      payload.password = formData.password;
    }

    let res;
    if (formMode === 'add') {
      res = await apiRequest('/users', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } else {
      res = await apiRequest(`/users/${formData.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    }

    if (res.error) {
      setError(res.error);
    } else {
      setSuccess(`บันทึกข้อมูลผู้ใช้งานสำเร็จ`);
      setIsModalOpen(false);
      fetchUsers();
    }
  };

  const handleDeleteUser = async (id, username) => {
    if (id === currentUser.id) {
      setError('คุณไม่สามารถลบบัญชีของคุณเองได้');
      return;
    }

    if (window.confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบผู้ใช้งาน: ${username}?`)) {
      setError('');
      setSuccess('');
      const res = await apiRequest(`/users/${id}`, {
        method: 'DELETE',
      });

      if (res.error) {
        setError(res.error);
      } else {
        setSuccess('ลบผู้ใช้งานสำเร็จ');
        fetchUsers();
      }
    }
  };

  const headers = [
    { label: 'ชื่อผู้ใช้' },
    { label: 'ชื่อ-นามสกุล' },
    { label: 'สิทธิ์การเข้าถึง' },
    { label: 'วันที่สร้างบัญชี' },
    { label: 'จัดการ', style: { width: '100px' } }
  ];

  return (
    <div>
      {error && <div className="alert-banner alert-banner-error"><span>⚠️</span><span>{error}</span></div>}
      {success && <div className="alert-banner alert-banner-success"><span>✅</span><span>{success}</span></div>}

      <div style={{ display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 600 }}>บัญชีผู้ใช้งานทั้งหมด ({users.length})</h2>
        <button onClick={openAddModal} className="btn btn-primary">
          <Plus size={16} />
          <span>เพิ่มบัญชีผู้ใช้งาน</span>
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>กำลังโหลดข้อมูลผู้ใช้งาน...</div>
      ) : (
        <DataTable
          headers={headers}
          data={users}
          renderRow={(user) => (
            <tr key={user.id}>
              <td style={{ fontWeight: '600' }}>{user.username}</td>
              <td>{user.name}</td>
              <td>
                <span className={`badge badge-${user.role.toLowerCase()}`}>
                  {user.role}
                </span>
              </td>
              <td>{new Date(user.createdAt).toLocaleDateString('en-GB')}</td>
              <td>
                <div className="actions-cell">
                  <button onClick={() => openEditModal(user)} className="btn-icon" title="แก้ไข">
                    <Edit2 size={16} />
                  </button>
                  <button 
                    onClick={() => handleDeleteUser(user.id, user.username)} 
                    className="btn-icon" 
                    style={{ color: user.id === currentUser.id ? '#94a3b8' : '#ef4444', cursor: user.id === currentUser.id ? 'not-allowed' : 'pointer' }}
                    disabled={user.id === currentUser.id}
                    title={user.id === currentUser.id ? 'ลบบัญชีตัวเองไม่ได้' : 'ลบ'}
                  >
                    <Trash2 size={16} />
                  </button>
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
        title={formMode === 'add' ? 'สร้างบัญชีผู้ใช้งานใหม่' : 'แก้ไขข้อมูลผู้ใช้งาน'}
        footer={
          <>
            <button onClick={() => setIsModalOpen(false)} className="btn btn-secondary">ยกเลิก</button>
            <button onClick={handleFormSubmit} className="btn btn-primary">บันทึกข้อมูล</button>
          </>
        }
      >
        <form onSubmit={handleFormSubmit}>
          <div className="form-group">
            <label>ชื่อผู้ใช้ (Username) *</label>
            <input
              type="text"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              className="form-control"
              placeholder="เช่น wichai.s"
              disabled={formMode === 'edit'}
            />
          </div>

          <div className="form-group">
            <label>รหัสผ่าน {formMode === 'edit' && '(ปล่อยว่างไว้หากไม่ต้องการเปลี่ยน)'}</label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="form-control"
              placeholder="ระบุรหัสผ่าน"
            />
          </div>

          <div className="form-group">
            <label>ชื่อ-นามสกุล *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="form-control"
              placeholder="เช่น วิชัย สวัสดี"
            />
          </div>

          <div className="form-group">
            <label>สิทธิ์การเข้าถึง *</label>
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              className="form-control"
            >
              <option value="PENDING">Pending (รออนุมัติ เข้าระบบไม่ได้)</option>
              <option value="USER">User (สิทธิ์การเข้าถึงทั่วไป)</option>
              <option value="TECHNICIAN">Technician (ช่างซ่อมบำรุง)</option>
              <option value="ADMIN">Admin (สิทธิ์การเข้าถึงทั้งหมด)</option>
            </select>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default UserManagement;
