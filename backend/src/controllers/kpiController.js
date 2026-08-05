const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const DEFAULT_KPIS = [
  { name: 'อัตราความพร้อมใช้งานของแม่พิมพ์ (Availability)', target: '> 95%', currentValue: '92.5%', status: 'PENDING_PM' },
  { name: 'ความตรงต่อเวลาในการซ่อมบำรุง (PM Compliance)', target: '100%', currentValue: '98.0%', status: 'ACTIVE' },
  { name: 'ระยะเวลาเฉลี่ยในการซ่อม (MTTR)', target: '< 48 ชม.', currentValue: '36 ชม.', status: 'ACTIVE' },
  { name: 'อัตราการส่งซ่อม (Repair Rate)', target: '< 5%', currentValue: '0%', status: 'ACTIVE' },
  { name: 'ประสิทธิภาพการผลิตโดยรวม (OEE)', target: '> 80%', currentValue: '82.4%', status: 'ACTIVE' }
];

const getKpis = async (req, res) => {
  try {
    let kpis = await prisma.kpiSetting.findMany({
      orderBy: { id: 'asc' }
    });

    if (kpis.length === 0) {
      // Create defaults
      await prisma.kpiSetting.createMany({
        data: DEFAULT_KPIS
      });
      kpis = await prisma.kpiSetting.findMany({
        orderBy: { id: 'asc' }
      });
    }

    const molds = await prisma.mold.findMany();
    const totalMolds = molds.length;
    
    const activeMolds = molds.filter(m => m.status === 'ACTIVE').length;
    const pendingPMMolds = molds.filter(m => m.status === 'PENDING_PM').length;
    const repairMolds = molds.filter(m => m.status === 'REPAIR').length;

    const availability = totalMolds > 0 ? (activeMolds / totalMolds) * 100 : 0;
    const pmCompliance = totalMolds > 0 ? ((totalMolds - pendingPMMolds) / totalMolds) * 100 : 0;
    const repairRate = totalMolds > 0 ? (repairMolds / totalMolds) * 100 : 0;
    const oee = (availability * pmCompliance) / 100;

    let mttrHours = 0;
    let validMttrCount = 0;
    molds.forEach(m => {
      if (m.lastMaintenance && m.repairCompletedAt) {
        const start = new Date(m.lastMaintenance);
        const end = new Date(m.repairCompletedAt);
        if (end >= start) {
          const diffHours = (end - start) / (1000 * 60 * 60);
          mttrHours += diffHours;
          validMttrCount++;
        }
      }
    });
    const avgMttr = validMttrCount > 0 ? mttrHours / validMttrCount : 0;

    const evaluateTarget = (value, targetStr) => {
      const numMatch = targetStr.match(/(\d+(\.\d+)?)/);
      if (!numMatch) return 'ACTIVE';
      const targetNum = parseFloat(numMatch[1]);
      if (targetStr.includes('>')) {
        if (value >= targetNum) return 'ACTIVE';
        if (value >= targetNum * 0.9) return 'PENDING_PM';
        return 'BAD';
      } else if (targetStr.includes('<')) {
        if (value <= targetNum) return 'ACTIVE';
        if (value <= targetNum * 1.5) return 'PENDING_PM';
        return 'BAD';
      } else {
        if (value >= targetNum) return 'ACTIVE';
        if (value >= targetNum * 0.9) return 'PENDING_PM';
        return 'BAD';
      }
    };

    const kpisToReturn = kpis.map(kpi => {
      let calcValue = 0;
      let displayValue = '';

      if (kpi.name.includes('Availability')) {
        calcValue = availability;
        displayValue = calcValue.toFixed(1) + '%';
      } else if (kpi.name.includes('PM Compliance')) {
        calcValue = pmCompliance;
        displayValue = calcValue.toFixed(1) + '%';
      } else if (kpi.name.includes('MTTR')) {
        calcValue = avgMttr;
        displayValue = calcValue.toFixed(0) + ' ชม.';
      } else if (kpi.name.includes('Rework Rate')) {
        kpi.name = 'อัตราการส่งซ่อม (Repair Rate)';
        calcValue = repairRate;
        displayValue = calcValue.toFixed(1) + '%';
      } else if (kpi.name.includes('OEE')) {
        calcValue = oee;
        displayValue = calcValue.toFixed(1) + '%';
      } else {
        calcValue = parseFloat(kpi.currentValue) || 0;
        displayValue = kpi.currentValue;
      }

      return {
        ...kpi,
        name: kpi.name,
        currentValue: displayValue,
        status: evaluateTarget(calcValue, kpi.target)
      };
    });

    res.json(kpisToReturn);
  } catch (error) {
    console.error('Error fetching KPIs:', error);
    res.status(500).json({ error: 'Failed to fetch KPIs' });
  }
};

const updateKpis = async (req, res) => {
  try {
    const { kpis } = req.body;
    
    // We expect an array of kpi objects to update in bulk
    const updatePromises = kpis.map(kpi => 
      prisma.kpiSetting.update({
        where: { id: kpi.id },
        data: {
          target: kpi.target,
        }
      })
    );

    await Promise.all(updatePromises);
    
    const updatedKpis = await prisma.kpiSetting.findMany({
      orderBy: { id: 'asc' }
    });
    
    res.json(updatedKpis);
  } catch (error) {
    console.error('Error updating KPIs:', error);
    res.status(500).json({ error: 'Failed to update KPIs' });
  }
};

module.exports = {
  getKpis,
  updateKpis
};
