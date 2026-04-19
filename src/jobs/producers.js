const { getBookingConfirmationQueue, getEventNotificationQueue, initQueues } = require('./queues');
const enqueueBookingConfirmation = async (data) => {
  try {
    initQueues(); 
    const queue = getBookingConfirmationQueue();
    if (!queue) {
      console.warn('[QUEUE] Booking confirmation skipped — Redis not available.');
      return;
    }
    await queue.add('send-confirmation', data, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
    });
    console.log(`[QUEUE] Booking confirmation job added for booking ${data.bookingId}`);
  } catch (err) {
    console.error(`[QUEUE] Failed to enqueue booking confirmation: ${err.message}`);
  }
};
const enqueueEventNotification = async (data) => {
  try {
    initQueues();
    const queue = getEventNotificationQueue();
    if (!queue) {
      console.warn('[QUEUE] Event notification skipped — Redis not available.');
      return;
    }
    await queue.add('send-notification', data, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
    });
    console.log(`[QUEUE] Event notification job added for event ${data.eventId}`);
  } catch (err) {
    console.error(`[QUEUE] Failed to enqueue event notification: ${err.message}`);
  }
};
module.exports = {
  enqueueBookingConfirmation,
  enqueueEventNotification,
};
