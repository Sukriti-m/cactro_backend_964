const { Queue } = require('bullmq');
const getRedisConfig = () => ({
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: parseInt(process.env.REDIS_PORT, 10) || 6379,
  maxRetriesPerRequest: null,
  retryStrategy(times) {
    if (times > 10) return null;
    return Math.min(times * 500, 5000);
  },
  enableOfflineQueue: false,
});
let bookingConfirmationQueue = null;
let eventNotificationQueue = null;
let redisAvailable = false;
const initQueues = () => {
  if (bookingConfirmationQueue) return; 
  try {
    const connection = getRedisConfig();
    bookingConfirmationQueue = new Queue('booking-confirmation', { connection });
    eventNotificationQueue = new Queue('event-notification', { connection });
    bookingConfirmationQueue.on('error', (err) => {
      if (!redisAvailable) return; 
      console.warn(`[QUEUE] booking-confirmation error: ${err.message}`);
    });
    eventNotificationQueue.on('error', (err) => {
      if (!redisAvailable) return;
      console.warn(`[QUEUE] event-notification error: ${err.message}`);
    });
    redisAvailable = true;
    console.log('[QUEUE] BullMQ queues initialised.');
  } catch (err) {
    console.warn(`[QUEUE] Could not initialise queues: ${err.message}`);
    console.warn('[QUEUE] Background jobs will not work until Redis is available.');
  }
};
module.exports = {
  initQueues,
  getRedisConfig,
  getBookingConfirmationQueue: () => bookingConfirmationQueue,
  getEventNotificationQueue: () => eventNotificationQueue,
};
