import React, { useState, useEffect } from 'react';
import { apiRequest } from '../utils/api';
import DataTable from '../components/DataTable';
import SearchBar from '../components/SearchBar';
import Modal from '../components/Modal';
import { Plus, PackageMinus, PackagePlus, Clock, Search, Edit, Trash2 } from 'lucide-react';

const Inventory = ({ user }) => {
  const [parts, setParts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('stock'); // 'stock' or 'history'

  // Modal States
  const [isPartModalOpen, setIsPartModalOpen] = useState(false);
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [txType, setTxType] = useState('OUT'); // 'IN' or 'OUT'
  const [selectedPart, setSelectedPart] = useState(null);

  const [isEditMode, setIsEditMode] = useState(false);
  const [editingPartId, setEditingPartId] = useState(null);
  
  const [partForm, setPartForm] = useState({ partCode: '', name: '', description: '', unit: 'pcs', minStock: 5, initialQuantity: 0 });
  const [txForm, setTxForm] = useState({ quantity: 1, remark: '' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const partsRes = await apiRequest('/parts');
    const txRes = await apiRequest('/parts/transactions');
    setLoading(false);

    if (partsRes.data) setParts(partsRes.data);
    if (txRes.data) setTransactions(txRes.data);
  };

  const handleSavePart = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    if (isEditMode) {
      const res = await apiRequest(`/parts/${editingPartId}`, { method: 'PUT', body: JSON.stringify(partForm) });
      if (res.error) {
        setError(res.error);
      } else {
        setSuccess('อัปเดตรายการอะไหล่สำเร็จ');
        closePartModal();
        fetchData();
      }
    } else {
      const res = await apiRequest('/parts', { method: 'POST', body: JSON.stringify(partForm) });
      if (res.error) {
        setError(res.error);
      } else {
        setSuccess('เพิ่มรายการอะไหล่สำเร็จ');
        closePartModal();
        fetchData();
      }
    }
  };

  const handleDeletePart = async (id) => {
    if (window.confirm('คุณต้องการลบรายการอะไหล่นี้ใช่หรือไม่?')) {
      const res = await apiRequest(`/parts/${id}`, { method: 'DELETE' });
      if (res.error) {
        setError(res.error);
      } else {
        setSuccess('ลบรายการอะไหล่สำเร็จ');
        fetchData();
      }
    }
  };

  const openAddPartModal = () => {
    setIsEditMode(false);
    setEditingPartId(null);
    setPartForm({ partCode: '', name: '', description: '', unit: 'pcs', minStock: 5, initialQuantity: 0 });
    setIsPartModalOpen(true);
  };

  const openEditPartModal = (part) => {
    setIsEditMode(true);
    setEditingPartId(part.id);
    setPartForm({
      partCode: part.partCode,
      name: part.name,
      description: part.description || '',
      unit: part.unit || 'pcs',
      minStock: part.minStock || 5,
      initialQuantity: 0 // Not applicable in edit mode
    });
    setIsPartModalOpen(true);
  };

  const closePartModal = () => {
    setIsPartModalOpen(false);
    setPartForm({ partCode: '', name: '', description: '', unit: 'pcs', minStock: 5, initialQuantity: 0 });
  };

  const handleTransaction = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    if (txForm.quantity <= 0) {
      setError('จำนวนต้องมากกว่า 0');
      return;
    }

    const payload = {
      partId: selectedPart.id,
      type: txType,
      quantity: txForm.quantity,
      remark: txForm.remark
    };

    const res = await apiRequest('/parts/transaction', { method: 'POST', body: JSON.stringify(payload) });
    
    if (res.error) {
      setError(res.error);
    } else {
      setSuccess(txType === 'IN' ? 'เติมสต๊อกสำเร็จ' : 'เบิกอะไหล่สำเร็จ');
      setIsTxModalOpen(false);
      setTxForm({ quantity: 1, remark: '' });
      fetchData();
    }
  };

  const openTxModal = (part, type) => {
    setSelectedPart(part);
    setTxType(type);
    setTxForm({ quantity: 1, remark: '' });
    setIsTxModalOpen(true);
  };

  const filteredParts = parts.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.partCode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const stockHeaders = [
    { label: 'รหัสอะไหล่' },
    { label: 'ชื่ออะไหล่' },
    { label: 'คงเหลือ' },
    { label: 'จัดการ', style: { width: '180px' } }
  ];

  const txHeaders = [
    { label: 'วันที่/เวลา' },
    { label: 'ผู้ดำเนินการ' },
    { label: 'ประเภท' },
    { label: 'อะไหล่' },
    { label: 'จำนวน' },
    { label: 'หมายเหตุ' }
  ];

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleString('th-TH');
  };

  return (
    <div>
      {error && <div className="alert-banner alert-banner-error"><span>⚠️</span><span>{error}</span></div>}
      {success && <div className="alert-banner alert-banner-success"><span>✅</span><span>{success}</span></div>}

      {viewMode === 'stock' && (
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', marginBottom: '20px' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหารหัส หรือชื่ออะไหล่..."
              style={{
                width: '100%',
                padding: '12px 24px',
                paddingRight: '48px',
                borderRadius: '999px',
                border: '2px solid #1E3A8A',
                outline: 'none',
                fontSize: '16px',
                color: '#1E3A8A'
              }}
            />
            <Search 
              size={24} 
              color="#1E3A8A" 
              style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', cursor: 'pointer' }}
              onClick={() => {
                if (searchQuery) setSearchQuery('');
              }}
            />
          </div>
          {user?.role === 'ADMIN' && (
            <button 
              onClick={openAddPartModal} 
              className="btn btn-primary"
              style={{ borderRadius: '999px', padding: '12px 24px', fontWeight: 'bold' }}
            >
              เพิ่มอะไหล่
            </button>
          )}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            onClick={() => setViewMode('stock')} 
            className={`btn ${viewMode === 'stock' ? 'btn-primary' : 'btn-secondary'}`}
          >
            รายการคงคลัง
          </button>
          <button 
            onClick={() => setViewMode('history')} 
            className={`btn ${viewMode === 'history' ? 'btn-primary' : 'btn-secondary'}`}
          >
            <Clock size={16} /> ประวัติเบิก-จ่าย
          </button>
        </div>
      </div>

      {viewMode === 'stock' && (
        <>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>กำลังโหลดข้อมูลสต๊อก...</div>
          ) : (
            <DataTable
              headers={stockHeaders}
              data={filteredParts}
              renderRow={(part) => (
                <tr key={part.id}>
                  <td style={{ fontWeight: '600', color: '#1e3a8a' }}>{part.partCode}</td>
                  <td>{part.name}</td>
                  <td>
                    <span className={`badge ${part.quantity <= part.minStock ? 'badge-repair' : 'badge-active'}`}>
                      {part.quantity}
                    </span>
                  </td>
                  <td>
                    <div className="actions-cell">
                      <button 
                        onClick={() => openTxModal(part, 'OUT')} 
                        className="btn-icon" 
                        style={{ color: '#ef4444' }} 
                        title="เบิกอะไหล่"
                      >
                        <PackageMinus size={20} />
                      </button>
                      
                      {user?.role === 'ADMIN' && (
                        <>
                          <button 
                            onClick={() => openTxModal(part, 'IN')} 
                            className="btn-icon" 
                            style={{ color: '#10b981' }} 
                            title="เติมสต๊อก"
                          >
                            <PackagePlus size={20} />
                          </button>
                          
                          <button 
                            onClick={() => openEditPartModal(part)} 
                            className="btn-icon" 
                            style={{ color: '#3b82f6' }} 
                            title="แก้ไข"
                          >
                            <Edit size={20} />
                          </button>
                          
                          <button 
                            onClick={() => handleDeletePart(part.id)} 
                            className="btn-icon" 
                            style={{ color: '#ef4444' }} 
                            title="ลบ"
                          >
                            <Trash2 size={20} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            />
          )}
        </>
      )}

      {viewMode === 'history' && (
        <DataTable
          headers={txHeaders}
          data={transactions}
          renderRow={(tx) => (
            <tr key={tx.id}>
              <td>{formatDate(tx.createdAt)}</td>
              <td>{tx.user?.name}</td>
              <td>
                <span className={`badge ${tx.type === 'IN' ? 'badge-active' : 'badge-repair'}`}>
                  {tx.type === 'IN' ? 'เติมสต๊อก (IN)' : 'เบิกออก (OUT)'}
                </span>
              </td>
              <td style={{ fontWeight: '500' }}>{tx.part?.partCode} - {tx.part?.name}</td>
              <td style={{ fontWeight: 'bold' }}>{tx.type === 'IN' ? '+' : '-'}{tx.quantity}</td>
              <td style={{ color: '#64748b' }}>{tx.remark || '-'}</td>
            </tr>
          )}
        />
      )}

      {/* Add/Edit Part Modal */}
      <Modal isOpen={isPartModalOpen} onClose={closePartModal} title={isEditMode ? "แก้ไขรายการอะไหล่" : "เพิ่มรายการอะไหล่ใหม่"}>
        <form onSubmit={handleSavePart}>
          <div className="form-group">
            <label>รหัสอะไหล่ *</label>
            <input 
              type="text" 
              required 
              value={partForm.partCode} 
              onChange={e => setPartForm({...partForm, partCode: e.target.value})}
              className="form-control"
            />
          </div>
          <div className="form-group">
            <label>ชื่ออะไหล่ *</label>
            <input 
              type="text" 
              required 
              value={partForm.name} 
              onChange={e => setPartForm({...partForm, name: e.target.value})}
              className="form-control"
            />
          </div>
          <div className="form-group">
            <label>รายละเอียด</label>
            <textarea 
              value={partForm.description} 
              onChange={e => setPartForm({...partForm, description: e.target.value})}
              className="form-control"
              rows="2"
            />
          </div>
          <div className="form-row">
            <div className="form-group" style={{ flex: 1 }}>
              <label>หน่วยนับ *</label>
              <input 
                type="text" 
                required 
                value={partForm.unit} 
                onChange={e => setPartForm({...partForm, unit: e.target.value})}
                className="form-control"
              />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label>จุดสั่งซื้อ (Min Stock) *</label>
              <input 
                type="number" 
                min="0"
                required 
                value={partForm.minStock} 
                onChange={e => setPartForm({...partForm, minStock: e.target.value})}
                className="form-control"
              />
            </div>
          </div>
          
          {!isEditMode && (
            <div className="form-group">
              <label>ยอดยกมาเริ่มต้น (Initial Quantity)</label>
              <input 
                type="number" 
                min="0"
                value={partForm.initialQuantity} 
                onChange={e => setPartForm({...partForm, initialQuantity: e.target.value})}
                className="form-control"
                placeholder="0"
              />
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
            <button type="button" onClick={closePartModal} className="btn btn-secondary">ยกเลิก</button>
            <button type="submit" className="btn btn-primary">{isEditMode ? "บันทึกการแก้ไข" : "บันทึก"}</button>
          </div>
        </form>
      </Modal>
      {/* Transaction Modal (IN/OUT) */}
      <Modal 
        isOpen={isTxModalOpen} 
        onClose={() => setIsTxModalOpen(false)} 
        title={txType === 'IN' ? 'เติมสต๊อก (Restock)' : 'เบิกอะไหล่ (Withdraw)'}
      >
        {selectedPart && (
          <form onSubmit={handleTransaction}>
            <div style={{ marginBottom: '16px', padding: '12px', backgroundColor: '#f8fafc', borderRadius: '6px' }}>
              <div style={{ fontWeight: 600 }}>{selectedPart.partCode} - {selectedPart.name}</div>
              <div style={{ fontSize: '14px', color: '#64748b' }}>คงเหลือปัจจุบัน: {selectedPart.quantity}</div>
            </div>
            
            <div className="form-group">
              <label>จำนวนที่ต้องการ{txType === 'IN' ? 'เติม' : 'เบิก'} *</label>
              <input 
                required 
                type="number" 
                min="1"
                max={txType === 'OUT' ? selectedPart.quantity : undefined}
                className="form-control" 
                value={txForm.quantity} 
                onChange={e => setTxForm({...txForm, quantity: parseInt(e.target.value)})} 
              />
            </div>
            <div className="form-group">
              <label>หมายเหตุ</label>
              <input type="text" className="form-control" placeholder={txType === 'OUT' ? 'ระบุสาเหตุหรือซ่อมแม่พิมพ์รหัสใด' : 'อ้างอิง PO / บิล'} value={txForm.remark} onChange={e => setTxForm({...txForm, remark: e.target.value})} />
            </div>
            <div className="modal-actions">
              <button type="button" onClick={() => setIsTxModalOpen(false)} className="btn btn-secondary">ยกเลิก</button>
              <button type="submit" className={`btn ${txType === 'IN' ? 'btn-primary' : 'btn-danger'}`} style={txType === 'OUT' ? {backgroundColor: '#ef4444', color: 'white', border: 'none'} : {}}>
                ยืนยันการ{txType === 'IN' ? 'เติม' : 'เบิก'}
              </button>
            </div>
          </form>
        )}
      </Modal>

    </div>
  );
};

export default Inventory;
