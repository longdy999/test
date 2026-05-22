# Grand Royal Casino & Hotel CMS

A comprehensive management system for a luxury hotel and casino property. Built with Node.js, Express, EJS, and SQLite.

## Features

### Hotel Management
- Room inventory with real-time status (available, occupied, maintenance, cleaning)
- Guest registration with VIP level tracking
- Booking management with check-in/check-out workflow
- Room type management (Standard to Presidential Suite)

### Casino Floor
- Table games management (Blackjack, Roulette, Baccarat, Craps, Poker)
- Slot machine tracking (20+ machines with payout percentages)
- Player session recording with buy-in/cash-out tracking
- Top player analytics and revenue reporting

### Loyalty & Rewards Program
- 5-tier system: Standard, Silver, Gold, Platinum, Diamond
- Point multipliers per tier level
- Automatic point awards for hotel stays, casino play, and dining
- Promotions engine with codes and usage limits

### Events & Entertainment
- Event scheduling with venue management
- Ticket types (Standard, VIP, Backstage)
- Ticket sales tracking and capacity management
- Featured events for homepage promotion

### Restaurant & Dining
- 5 restaurants with different cuisines and price ranges
- Full menu management (add/remove/toggle items)
- Reservation system with status workflow
- Loyalty points for dining visits

### Admin Dashboard
- Real-time property overview (occupancy, revenue, sessions)
- Role-based access (admin, manager, front_desk, casino_floor, restaurant)
- Recent bookings and casino session feeds

### Public Website
- Luxury landing page with property highlights
- Room browsing with pricing and amenities
- Casino game listings
- Event calendar
- Restaurant menus and details
- Loyalty program information
- Services & amenities catalog

## Getting Started

```bash
# Install dependencies
npm install

# Start the server
npm start

# Development with auto-reload (Node 18+)
npm run dev
```

## Access

| URL | Description |
|-----|-------------|
| http://localhost:3000 | Public website |
| http://localhost:3000/admin | Admin panel |

## Default Staff Accounts

| Username | Password | Role |
|----------|----------|------|
| admin | admin123 | Administrator |
| manager | manager123 | Manager |
| frontdesk | front123 | Front Desk |
| casino_mgr | casino123 | Casino Floor |
| chef | chef123 | Restaurant |

## Tech Stack

- **Runtime:** Node.js 18+
- **Framework:** Express.js
- **Database:** SQLite (better-sqlite3)
- **Templates:** EJS
- **Auth:** bcryptjs + express-session
- **File Upload:** Multer
- **URL Slugs:** slugify
- **Icons:** Font Awesome 6

## Project Structure

```
├── app.js                    # Main server entry
├── models/database.js        # Schema + seed data
├── middleware/auth.js        # Auth & role middleware
├── routes/
│   ├── auth.js              # Login/logout
│   ├── admin.js             # Dashboard
│   ├── hotel.js             # Rooms, guests, bookings
│   ├── casino.js            # Tables, slots, players
│   ├── loyalty.js           # Points, promotions
│   ├── events.js            # Events, tickets
│   ├── restaurant.js        # Menus, reservations
│   └── public.js            # Public pages
├── views/
│   ├── admin/               # Admin panel views
│   ├── public/              # Public website views
│   └── partials/            # Shared components
└── public/
    ├── css/style.css        # Full luxury theme
    ├── js/main.js           # Client scripts
    └── uploads/             # Image uploads
```
