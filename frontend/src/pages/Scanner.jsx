import React, { useState, useRef } from 'react';
import { Scanner as QrScanner } from '@yudiel/react-qr-scanner';
import { QrCode, Image as ImageIcon } from 'lucide-react';
import jsQR from 'jsqr';

const Scanner = ({ setActiveTab, setScannedMoldId }) => {
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const handleDecode = (detectedCodes) => {
    try {
      if (detectedCodes && detectedCodes.length > 0) {
        const text = detectedCodes[0].rawValue;
        let moldId = null;
        try {
          const data = JSON.parse(text);
          if (data.type === 'mold' && data.id) {
            moldId = data.id;
          }
        } catch (e) {
          // Fallback if it's just a raw number or simple format
          if (text.startsWith('MOLD_ID:')) {
            moldId = parseInt(text.replace('MOLD_ID:', ''), 10);
          } else if (!isNaN(parseInt(text, 10))) {
            moldId = parseInt(text, 10);
          }
        }

        if (moldId) {
          setScannedMoldId(moldId);
          setActiveTab('mold-detail');
        } else {
          setError('รูปแบบ QR Code ไม่ถูกต้อง (' + text + ')');
        }
      }
    } catch (err) {
      setError('เกิดข้อผิดพลาดในการอ่านข้อมูล');
    }
  };

  const handleError = (error) => {
    console.error(error);
    if (error?.message?.includes('NotAllowedError')) {
      setError('กรุณาอนุญาตให้ใช้งานกล้องถ่ายรูป');
    } else {
      setError(error?.message || 'ไม่สามารถเปิดกล้องได้');
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, img.width, img.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        
        const code = jsQR(imageData.data, imageData.width, imageData.height);
        
        if (code) {
          handleDecode([{ rawValue: code.data }]);
        } else {
          setError('ไม่พบ QR Code ในรูปภาพนี้ กรุณาลองรูปอื่น');
        }
        
        // Reset file input so the same file can be selected again
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px', gap: '10px' }}>
        <h2 style={{ margin: 0, fontSize: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <QrCode size={24} color="#1e3a8a" /> สแกน QR Code
        </h2>
      </div>

      <div className="card" style={{ padding: '20px', textAlign: 'center', borderRadius: '12px', background: '#fff', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}>
        <p style={{ color: '#64748b', marginBottom: '20px' }}>
          นำกล้องสแกน QR Code ที่ติดอยู่บนตัวแม่พิมพ์ หรือเลือกรูปภาพจากคลังเพื่อดูรายละเอียด
        </p>



        {error && (
          <div className="alert-banner alert-banner-error" style={{ marginBottom: '20px' }}>
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        <div style={{ borderRadius: '12px', overflow: 'hidden', border: '2px solid #e2e8f0' }}>
          <QrScanner
            onScan={handleDecode}
            onError={handleError}
            options={{
              delayBetweenScanAttempts: 1000,
            }}
          />
        </div>
        
        <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'center' }}>
          <input 
            type="file" 
            accept="image/*" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            style={{ display: 'none' }} 
            id="qr-image-upload"
          />
          <label htmlFor="qr-image-upload" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', background: '#f1f5f9', color: '#334155', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', border: '1px solid #cbd5e1' }}>
            <ImageIcon size={20} />
            เลือกรูปภาพจากคลัง
          </label>
        </div>
        
        <div style={{ marginTop: '20px', fontSize: '14px', color: '#94a3b8' }}>
          หมายเหตุ: คุณต้องอนุญาตการเข้าถึงกล้อง (Camera Permission) จึงจะใช้งานได้
        </div>
      </div>
    </div>
  );
};

export default Scanner;
