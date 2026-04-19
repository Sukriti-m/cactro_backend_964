# Event Booking System — Backend API

A RESTful backend for an Event Booking platform that supports two user roles — **Event Organizers** and **Customers** — with role-based access control and asynchronous background job processing.

## Tech Stack
- **Node.js + Express** (Runtime & Web Framework)
- **MongoDB + Mongoose** (Database + ODM)
- **JWT + bcryptjs** (Authentication & Role-based Access Control)
- **BullMQ + Redis** (Job Queue & Asynchronous Workers)

## Features
1. **Role-based Auth:** JWT tokens mapped to `organizer` restricting to create/manage events, and `customer` restricting to browse/book.
2. **Event Management:** Full CRUD capabilities with ownership verification for organizers.
3. **Ticket Booking:** Atomic operations for booking and ticket pool management using `$inc`.
4. **Background Jobs:** Offline-resilient BullMQ queues for simulated booking confirmation emails and event update notifications.

## Quick Start
```bash
# 1. Clone and install
npm install

# 2. Configure environment (copy .env.example to .env)
# Create a .env file with your local MongoDB URI, Redis instance, and a JWT secret

# 3. Start the API server
npm run dev

# 4. Start the background worker (in a SEPARATE terminal, requires Redis)
npm run worker
```

## API Summary


