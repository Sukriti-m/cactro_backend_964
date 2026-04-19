require('dotenv').config();
const { Worker } = require('bullmq');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const User = require('../models/User'); 
const { getRedisConfig } = require('./queues');
const connection = getRedisConfig();
const bookingWorker = new Worker(
  'booking-confirmation',
  async (job) => {
    const { bookingId, customerName, customerEmail, eventTitle, ticketCount, totalAmount } = job.data;
    console.log('\n========================================');
    console.log('SENDING BOOKING CONFIRMATION EMAIL');
    console.log('========================================');
    console.log(`To: ${customerEmail} (${customerName})`);
    console.log(`Event: ${eventTitle}`);
    console.log(`Tickets: ${ticketCount}`);
    console.log(`Total Amount: ₹${totalAmount}`);
    console.log(`Booking ID: ${bookingId}`);
    console.log(`Status: CONFIRMED ✅`);
    console.log('========================================\n');
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return { success: true, email: customerEmail };
  },
  { connection }
);
bookingWorker.on('completed', (job) => {
  console.log(`[WORKER] Booking confirmation job ${job.id} completed successfully.`);
});
bookingWorker.on('failed', (job, err) => {
  console.error(`[WORKER] Booking confirmation job ${job.id} failed: ${err.message}`);
});
const eventNotificationWorker = new Worker(
  'event-notification',
  async (job) => {
    const { eventId, eventTitle, changes } = job.data;
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI);
    }
    const bookings = await Booking.find({
      event: eventId,
      status: 'confirmed',
    }).populate('customer', 'name email');
    console.log('\n========================================');
    console.log('SENDING EVENT UPDATE NOTIFICATIONS');
    console.log('========================================');
    console.log(`Event: ${eventTitle} (${eventId})`);
    console.log(`Changes: ${JSON.stringify(changes)}`);
    console.log(`Affected customers: ${bookings.length}`);
    console.log('----------------------------------------');
    if (bookings.length === 0) {
      console.log('No customers to notify.');
    }
    for (const booking of bookings) {
      console.log(`Notifying: ${booking.customer.email} (${booking.customer.name})`);
      console.log(`"The event '${eventTitle}' you booked has been updated."`);
    }
    console.log('========================================\n');
    await new Promise((resolve) => setTimeout(resolve, 500));
    return { success: true, notifiedCount: bookings.length };
  },
  { connection }
);
eventNotificationWorker.on('completed', (job) => {
  console.log(`[WORKER] Event notification job ${job.id} completed successfully.`);
});
eventNotificationWorker.on('failed', (job, err) => {
  console.error(`[WORKER] Event notification job ${job.id} failed: ${err.message}`);
});
console.log('Workers are running and waiting for jobs...');
console.log('   - booking-confirmation worker: ACTIVE');
console.log('   - event-notification worker: ACTIVE');
