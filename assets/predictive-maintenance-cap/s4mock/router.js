/**
 * S/4HANA Mock Routes — Express Router
 * Mounted in main server for REST access. Uses shared service for in-memory state.
 */
const express  = require('express');
const s4Service = require('./service');

const router = express.Router();

router.get('/s4/health', (req, res) => {
  res.json({ status: 'ok', service: 'Mock S/4HANA Plant Maintenance (embedded)' });
});

router.get('/s4/notifications', (req, res) => {
  res.json(s4Service.getNotifications());
});

router.get('/s4/work-orders', (req, res) => {
  res.json(s4Service.getWorkOrders());
});

router.post('/maintenance-notification', async (req, res) => {
  try {
    const notification = await s4Service.createNotification(req.body);
    res.status(201).json(notification);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/work-order', async (req, res) => {
  try {
    const workOrder = await s4Service.createWorkOrder(req.body);
    res.status(201).json(workOrder);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/s4/reset', (req, res) => {
  s4Service.reset();
  console.log('[S4Mock] All data reset');
  res.json({ status: 'reset' });
});

module.exports = router;
