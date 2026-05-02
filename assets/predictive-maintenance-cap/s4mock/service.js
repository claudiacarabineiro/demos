/**
 * S/4HANA Mock Service — Direct function calls (no HTTP)
 * Avoids port conflicts and platform proxy issues in cloud containers.
 */

let notifications = [];
let workOrders    = [];
let notifCounter  = 1001;
let woCounter     = 2001;

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

async function createNotification({ machineId, issueType, explanation, recommendedAction, status, confidence, timestamp }) {
  await delay(150);
  const notification = {
    id:                `MN-${notifCounter++}`,
    machineId:         machineId || 'unknown',
    issueType:         issueType || 'UNKNOWN',
    description:       explanation || '',
    recommendedAction: recommendedAction || '',
    priority:          status === 'critical' ? 'HIGH' : 'MEDIUM',
    status:            'OPEN',
    confidence:        confidence || 0,
    sourceTimestamp:   timestamp || new Date().toISOString(),
    createdAt:         new Date().toISOString(),
    sapSystem:         'S/4HANA-MOCK',
  };
  notifications.push(notification);
  console.log(`[S4Mock] Created notification: ${notification.id} for ${machineId} (${issueType})`);
  return notification;
}

async function createWorkOrder({ machineId, notificationId, issueType, description, recommendedAction, priority, timestamp }) {
  await delay(150);
  const workOrder = {
    id:              `WO-${woCounter++}`,
    machineId:       machineId || 'unknown',
    notificationId:  notificationId || null,
    issueType:       issueType || 'UNKNOWN',
    description:     description || '',
    workDescription: recommendedAction || '',
    priority:        priority || 'MEDIUM',
    status:          'CREATED',
    assignedTo:      null,
    plannedStart:    null,
    sourceTimestamp: timestamp || new Date().toISOString(),
    createdAt:       new Date().toISOString(),
    sapSystem:       'S/4HANA-MOCK',
  };
  workOrders.push(workOrder);
  console.log(`[S4Mock] Created work order: ${workOrder.id} linked to ${notificationId}`);
  return workOrder;
}

function getNotifications() { return notifications; }
function getWorkOrders()    { return workOrders; }
function reset() {
  notifications = []; workOrders = [];
  notifCounter = 1001; woCounter = 2001;
}

module.exports = { createNotification, createWorkOrder, getNotifications, getWorkOrders, reset };
