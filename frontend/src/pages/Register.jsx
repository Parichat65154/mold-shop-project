import React, { useState } from 'react';
import { apiRequest } from '../utils/api';
import { Lock, User as UserIcon, UserPlus } from 'lucide-react';

const Register = ({ onSwitchToLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    if (!username || !password || !name) {
      setError('กรุณากรอกข้อมูลให้ครบทุกช่อง');
      setLoading(false);
      return;
    }

    const res = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password, name }),
    });

    setLoading(false);

    if (res.error) {
      setError(res.error);
    } else {
      setSuccess('สมัครสมาชิกสำเร็จ! กรุณารอผู้ดูแลระบบอนุมัติก่อนเข้าสู่ระบบ');
      setTimeout(() => {
        onSwitchToLogin();
      }, 2000);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <h1>สมัครสมาชิกใหม่</h1>
          <p>สร้างบัญชีเพื่อใช้งานระบบจัดการ Mold setup</p>
        </div>

        {error && (
          <div className="alert-banner alert-banner-error">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}
        
        {success && (
          <div className="alert-banner alert-banner-success">
            <span>✅</span>
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">ชื่อ-นามสกุล</label>
            <div style={{ position: 'relative' }}>
              <UserIcon 
                size={18} 
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} 
              />
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="กรอกชื่อ-นามสกุล"
                className="form-control"
                style={{ paddingLeft: '38px' }}
                disabled={loading}
              />
            </div>
          </div>
          
          <div className="form-group">
            <label htmlFor="username">ชื่อผู้ใช้งาน (Username)</label>
            <div style={{ position: 'relative' }}>
              <UserPlus 
                size={18} 
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} 
              />
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="กรอกชื่อผู้ใช้งาน"
                className="form-control"
                style={{ paddingLeft: '38px' }}
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="password">รหัสผ่าน</label>
            <div style={{ position: 'relative' }}>
              <Lock 
                size={18} 
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} 
              />
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="กรอกรหัสผ่าน"
                className="form-control"
                style={{ paddingLeft: '38px' }}
                disabled={loading}
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary login-submit-btn"
            disabled={loading || success}
          >
            {loading ? 'กำลังบันทึกข้อมูล...' : 'ลงทะเบียน'}
          </button>
          
          <div style={{ textAlign: 'center', marginTop: '16px' }}>
            <span style={{ color: '#64748b', fontSize: '14px' }}>มีบัญชีอยู่แล้ว? </span>
            <button 
              type="button" 
              onClick={onSwitchToLogin}
              style={{ background: 'none', border: 'none', color: '#2563eb', fontWeight: '600', cursor: 'pointer', fontSize: '14px' }}
            >
              เข้าสู่ระบบ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Register;
