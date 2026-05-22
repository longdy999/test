const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, '..', 'casino_hotel.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ============ USERS & STAFF ============
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    phone TEXT,
    role TEXT DEFAULT 'staff' CHECK(role IN ('admin','manager','front_desk','casino_floor','restaurant','staff')),
    avatar TEXT,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);


// ============ HOTEL - ROOMS ============
db.exec(`
  CREATE TABLE IF NOT EXISTS room_types (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    base_price REAL NOT NULL,
    max_occupancy INTEGER DEFAULT 2,
    size_sqft INTEGER,
    amenities TEXT,
    image TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS rooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    room_number TEXT UNIQUE NOT NULL,
    floor INTEGER NOT NULL,
    room_type_id INTEGER NOT NULL,
    status TEXT DEFAULT 'available' CHECK(status IN ('available','occupied','maintenance','reserved','cleaning')),
    is_smoking INTEGER DEFAULT 0,
    has_view TEXT DEFAULT 'standard' CHECK(has_view IN ('standard','city','pool','ocean','garden')),
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (room_type_id) REFERENCES room_types(id)
  );
`);


// ============ HOTEL - GUESTS & BOOKINGS ============
db.exec(`
  CREATE TABLE IF NOT EXISTS guests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT UNIQUE,
    phone TEXT,
    id_type TEXT CHECK(id_type IN ('passport','driver_license','national_id')),
    id_number TEXT,
    date_of_birth DATE,
    address TEXT,
    city TEXT,
    country TEXT DEFAULT 'US',
    vip_level TEXT DEFAULT 'standard' CHECK(vip_level IN ('standard','silver','gold','platinum','diamond')),
    loyalty_points INTEGER DEFAULT 0,
    total_spent REAL DEFAULT 0,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_ref TEXT UNIQUE NOT NULL,
    guest_id INTEGER NOT NULL,
    room_id INTEGER NOT NULL,
    check_in DATE NOT NULL,
    check_out DATE NOT NULL,
    adults INTEGER DEFAULT 1,
    children INTEGER DEFAULT 0,
    status TEXT DEFAULT 'confirmed' CHECK(status IN ('pending','confirmed','checked_in','checked_out','cancelled','no_show')),
    total_amount REAL NOT NULL,
    paid_amount REAL DEFAULT 0,
    payment_method TEXT CHECK(payment_method IN ('credit_card','debit_card','cash','comp','loyalty_points')),
    special_requests TEXT,
    booked_by INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (guest_id) REFERENCES guests(id),
    FOREIGN KEY (room_id) REFERENCES rooms(id),
    FOREIGN KEY (booked_by) REFERENCES users(id)
  );
`);


// ============ CASINO ============
db.exec(`
  CREATE TABLE IF NOT EXISTS casino_games (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('table','slot','poker','sports_betting','other')),
    description TEXT,
    min_bet REAL,
    max_bet REAL,
    status TEXT DEFAULT 'active' CHECK(status IN ('active','inactive','maintenance')),
    location TEXT,
    image TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS casino_tables (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    table_number TEXT UNIQUE NOT NULL,
    game_id INTEGER NOT NULL,
    dealer_name TEXT,
    min_bet REAL NOT NULL,
    max_bet REAL NOT NULL,
    seats INTEGER DEFAULT 7,
    status TEXT DEFAULT 'open' CHECK(status IN ('open','closed','reserved','full')),
    floor_section TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (game_id) REFERENCES casino_games(id)
  );

  CREATE TABLE IF NOT EXISTS slot_machines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    machine_number TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    type TEXT DEFAULT 'video' CHECK(type IN ('classic','video','progressive','multi_line')),
    denomination REAL NOT NULL,
    max_bet REAL,
    jackpot_amount REAL DEFAULT 0,
    payout_percentage REAL DEFAULT 92.5,
    status TEXT DEFAULT 'active' CHECK(status IN ('active','inactive','maintenance','reserved')),
    floor_section TEXT,
    last_jackpot_date DATE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS player_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guest_id INTEGER NOT NULL,
    game_type TEXT NOT NULL,
    game_id INTEGER,
    table_id INTEGER,
    slot_id INTEGER,
    buy_in REAL NOT NULL DEFAULT 0,
    cash_out REAL DEFAULT 0,
    duration_minutes INTEGER DEFAULT 0,
    session_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    FOREIGN KEY (guest_id) REFERENCES guests(id),
    FOREIGN KEY (game_id) REFERENCES casino_games(id),
    FOREIGN KEY (table_id) REFERENCES casino_tables(id),
    FOREIGN KEY (slot_id) REFERENCES slot_machines(id)
  );
`);


// ============ LOYALTY PROGRAM ============
db.exec(`
  CREATE TABLE IF NOT EXISTS loyalty_tiers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    min_points INTEGER NOT NULL,
    multiplier REAL DEFAULT 1.0,
    benefits TEXT,
    color TEXT DEFAULT '#888'
  );

  CREATE TABLE IF NOT EXISTS loyalty_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guest_id INTEGER NOT NULL,
    points INTEGER NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('earn','redeem','bonus','expire','adjust')),
    source TEXT CHECK(source IN ('hotel','casino','restaurant','event','promotion','manual')),
    description TEXT,
    reference_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (guest_id) REFERENCES guests(id)
  );

  CREATE TABLE IF NOT EXISTS promotions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    type TEXT CHECK(type IN ('discount','comp','bonus_points','free_play','package')),
    value REAL,
    code TEXT UNIQUE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    min_tier TEXT DEFAULT 'standard',
    max_uses INTEGER,
    used_count INTEGER DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);


// ============ EVENTS & ENTERTAINMENT ============
db.exec(`
  CREATE TABLE IF NOT EXISTS venues (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT CHECK(type IN ('theater','ballroom','conference','lounge','pool','outdoor')),
    capacity INTEGER NOT NULL,
    location TEXT,
    amenities TEXT,
    hourly_rate REAL,
    image TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    type TEXT CHECK(type IN ('show','concert','conference','tournament','party','comedy','sports','other')),
    venue_id INTEGER,
    event_date DATE NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT,
    ticket_price REAL DEFAULT 0,
    vip_price REAL,
    capacity INTEGER,
    tickets_sold INTEGER DEFAULT 0,
    performer TEXT,
    image TEXT,
    status TEXT DEFAULT 'upcoming' CHECK(status IN ('upcoming','ongoing','completed','cancelled')),
    is_featured INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (venue_id) REFERENCES venues(id)
  );

  CREATE TABLE IF NOT EXISTS event_bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL,
    guest_id INTEGER NOT NULL,
    ticket_type TEXT DEFAULT 'standard' CHECK(ticket_type IN ('standard','vip','backstage')),
    quantity INTEGER DEFAULT 1,
    total_price REAL NOT NULL,
    status TEXT DEFAULT 'confirmed' CHECK(status IN ('confirmed','cancelled','attended')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (event_id) REFERENCES events(id),
    FOREIGN KEY (guest_id) REFERENCES guests(id)
  );
`);


// ============ RESTAURANTS & DINING ============
db.exec(`
  CREATE TABLE IF NOT EXISTS restaurants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    cuisine TEXT,
    description TEXT,
    location TEXT,
    capacity INTEGER,
    opening_time TEXT,
    closing_time TEXT,
    price_range TEXT CHECK(price_range IN ('$','$$','$$$','$$$$')),
    dress_code TEXT DEFAULT 'casual' CHECK(dress_code IN ('casual','smart_casual','formal','black_tie')),
    phone TEXT,
    image TEXT,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS menu_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    restaurant_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT CHECK(category IN ('appetizer','main','dessert','beverage','special')),
    price REAL NOT NULL,
    is_available INTEGER DEFAULT 1,
    is_featured INTEGER DEFAULT 0,
    dietary_info TEXT,
    image TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(id)
  );

  CREATE TABLE IF NOT EXISTS restaurant_reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    restaurant_id INTEGER NOT NULL,
    guest_id INTEGER,
    guest_name TEXT NOT NULL,
    guest_phone TEXT,
    party_size INTEGER NOT NULL,
    reservation_date DATE NOT NULL,
    reservation_time TEXT NOT NULL,
    status TEXT DEFAULT 'confirmed' CHECK(status IN ('pending','confirmed','seated','completed','cancelled','no_show')),
    special_requests TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(id),
    FOREIGN KEY (guest_id) REFERENCES guests(id)
  );
`);


// ============ SERVICES & AMENITIES ============
db.exec(`
  CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT CHECK(category IN ('spa','pool','gym','valet','concierge','laundry','transport','other')),
    description TEXT,
    price REAL DEFAULT 0,
    duration_minutes INTEGER,
    is_active INTEGER DEFAULT 1,
    image TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS service_bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    service_id INTEGER NOT NULL,
    guest_id INTEGER NOT NULL,
    booking_date DATE NOT NULL,
    booking_time TEXT NOT NULL,
    status TEXT DEFAULT 'confirmed' CHECK(status IN ('pending','confirmed','in_progress','completed','cancelled')),
    amount REAL NOT NULL,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (service_id) REFERENCES services(id),
    FOREIGN KEY (guest_id) REFERENCES guests(id)
  );

  CREATE TABLE IF NOT EXISTS revenue_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source TEXT NOT NULL CHECK(source IN ('hotel','casino','restaurant','event','service','other')),
    amount REAL NOT NULL,
    description TEXT,
    reference_type TEXT,
    reference_id INTEGER,
    logged_date DATE DEFAULT (date('now')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);


// ============ SEED DATA ============
const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
if (userCount.count === 0) {
  const hash = (pw) => bcrypt.hashSync(pw, 10);
  const insertUser = db.prepare('INSERT INTO users (username,email,password,first_name,last_name,phone,role) VALUES (?,?,?,?,?,?,?)');
  insertUser.run('admin','admin@grandroyal.com',hash('admin123'),'System','Administrator','555-0100','admin');
  insertUser.run('manager','manager@grandroyal.com',hash('manager123'),'James','Sullivan','555-0101','manager');
  insertUser.run('frontdesk','frontdesk@grandroyal.com',hash('front123'),'Sarah','Chen','555-0102','front_desk');
  insertUser.run('casino_mgr','casino@grandroyal.com',hash('casino123'),'Marco','DiNapoli','555-0103','casino_floor');
  insertUser.run('chef','restaurant@grandroyal.com',hash('chef123'),'Pierre','Laurent','555-0104','restaurant');
  console.log('Staff accounts created');
}

const tierCount = db.prepare('SELECT COUNT(*) as count FROM loyalty_tiers').get();
if (tierCount.count === 0) {
  const insertTier = db.prepare('INSERT INTO loyalty_tiers (name,min_points,multiplier,benefits,color) VALUES (?,?,?,?,?)');
  insertTier.run('Standard',0,1.0,'Basic rewards, birthday bonus','#888888');
  insertTier.run('Silver',5000,1.25,'10% dining discount, priority check-in','#C0C0C0');
  insertTier.run('Gold',25000,1.5,'20% dining, room upgrades, spa access','#FFD700');
  insertTier.run('Platinum',100000,2.0,'Suite upgrades, VIP lounge, personal host','#E5E4E2');
  insertTier.run('Diamond',500000,3.0,'All perks, private gaming, limo service','#B9F2FF');
  console.log('Loyalty tiers created');
}


const roomTypeCount = db.prepare('SELECT COUNT(*) as count FROM room_types').get();
if (roomTypeCount.count === 0) {
  const insertRT = db.prepare('INSERT INTO room_types (name,slug,description,base_price,max_occupancy,size_sqft,amenities) VALUES (?,?,?,?,?,?,?)');
  insertRT.run('Standard Room','standard','Comfortable room with modern amenities',149.99,2,350,'WiFi,TV,Mini Bar,Safe');
  insertRT.run('Deluxe Room','deluxe','Spacious room with city views',249.99,2,500,'WiFi,TV,Mini Bar,Safe,Balcony,Jacuzzi Tub');
  insertRT.run('Executive Suite','executive-suite','Luxury suite with separate living area',449.99,3,850,'WiFi,TV,Mini Bar,Safe,Balcony,Living Room,Kitchen,Butler Service');
  insertRT.run('Penthouse Suite','penthouse','Ultimate luxury penthouse experience',1299.99,4,1500,'WiFi,TV,Full Bar,Safe,Terrace,Living Room,Kitchen,Butler,Private Pool,Panoramic Views');
  insertRT.run('Presidential Suite','presidential','The finest accommodation available',2999.99,6,3000,'All Amenities,Private Elevator,Personal Chef,24/7 Butler,Helicopter Pad Access');

  // Create sample rooms
  const insertRoom = db.prepare('INSERT INTO rooms (room_number,floor,room_type_id,status,is_smoking,has_view) VALUES (?,?,?,?,?,?)');
  const types = db.prepare('SELECT id FROM room_types').all();
  let roomNum = 100;
  for (let floor = 1; floor <= 10; floor++) {
    for (let r = 1; r <= 5; r++) {
      roomNum++;
      const typeIdx = floor <= 3 ? 0 : floor <= 6 ? 1 : floor <= 8 ? 2 : floor === 9 ? 3 : 4;
      const views = ['standard','city','pool','ocean','garden'];
      insertRoom.run(String(roomNum), floor, types[typeIdx].id, 'available', 0, views[r-1]);
    }
  }
  console.log('Room types and 50 rooms created');
}


const gameCount = db.prepare('SELECT COUNT(*) as count FROM casino_games').get();
if (gameCount.count === 0) {
  const insertGame = db.prepare('INSERT INTO casino_games (name,type,description,min_bet,max_bet,status,location) VALUES (?,?,?,?,?,?,?)');
  insertGame.run('Blackjack','table','Classic 21 card game',25,10000,'active','Main Floor');
  insertGame.run('Roulette','table','European single-zero roulette',10,5000,'active','Main Floor');
  insertGame.run('Baccarat','table','High-stakes punto banco',100,50000,'active','VIP Room');
  insertGame.run('Craps','table','Dice game with multiple betting options',15,5000,'active','Main Floor');
  insertGame.run('Texas Hold\'em','poker','No-limit poker tournament style',50,0,'active','Poker Room');
  insertGame.run('Pai Gow Poker','poker','Chinese-style poker',25,5000,'active','Poker Room');
  insertGame.run('Sports Betting','sports_betting','Live sports wagering',10,100000,'active','Sportsbook Lounge');

  const games = db.prepare('SELECT id FROM casino_games WHERE type = ?').all('table');
  const insertTable = db.prepare('INSERT INTO casino_tables (table_number,game_id,dealer_name,min_bet,max_bet,seats,status,floor_section) VALUES (?,?,?,?,?,?,?,?)');
  insertTable.run('BJ-01',games[0].id,'Tony M.',25,5000,7,'open','Main Floor A');
  insertTable.run('BJ-02',games[0].id,'Lisa K.',50,10000,7,'open','Main Floor A');
  insertTable.run('BJ-03',games[0].id,'',100,25000,7,'open','VIP Section');
  insertTable.run('RL-01',games[1].id,'David R.',10,2000,8,'open','Main Floor B');
  insertTable.run('RL-02',games[1].id,'Maria S.',25,5000,8,'open','Main Floor B');
  insertTable.run('BA-01',games[2].id,'Chen W.',100,50000,7,'open','VIP Room');
  insertTable.run('CR-01',games[3].id,'Jake P.',15,5000,12,'open','Main Floor C');

  const insertSlot = db.prepare('INSERT INTO slot_machines (machine_number,name,type,denomination,max_bet,jackpot_amount,payout_percentage,status,floor_section) VALUES (?,?,?,?,?,?,?,?,?)');
  for (let i = 1; i <= 20; i++) {
    const names = ['Lucky 7s','Gold Rush','Diamond Dynasty','Dragon Fortune','Mega Millions'];
    const types = ['classic','video','progressive','multi_line','video'];
    const denoms = [0.25, 1, 5, 0.01, 0.50];
    const idx = (i-1) % 5;
    insertSlot.run(`SL-${String(i).padStart(3,'0')}`,names[idx],types[idx],denoms[idx],denoms[idx]*100,denoms[idx]*10000,90+Math.random()*5,'active',`Slot Floor ${i<=10?'A':'B'}`);
  }
  console.log('Casino games, tables, and slots created');
}


const venueCount = db.prepare('SELECT COUNT(*) as count FROM venues').get();
if (venueCount.count === 0) {
  const insertVenue = db.prepare('INSERT INTO venues (name,type,capacity,location,amenities,hourly_rate) VALUES (?,?,?,?,?,?)');
  insertVenue.run('Grand Theater','theater',1200,'Level 2 East','Stage,Sound System,Lighting,VIP Boxes',5000);
  insertVenue.run('Crystal Ballroom','ballroom',500,'Level 1 North','Dance Floor,Bar,Stage,AV Equipment',3000);
  insertVenue.run('Sapphire Lounge','lounge',150,'Casino Floor','Bar,Stage,VIP Booths,Sound System',1500);
  insertVenue.run('Summit Conference Center','conference',300,'Level 3','Projectors,Whiteboards,Breakout Rooms,Catering',2000);
  insertVenue.run('Infinity Pool Deck','pool',200,'Rooftop','Pool,Bar,Cabanas,DJ Booth',2500);

  const insertEvent = db.prepare('INSERT INTO events (title,slug,description,type,venue_id,event_date,start_time,end_time,ticket_price,vip_price,capacity,performer,status,is_featured) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
  insertEvent.run('Jazz Under the Stars','jazz-under-stars','An evening of smooth jazz','concert',3,'2026-06-15','20:00','23:00',75,150,150,'The Midnight Quartet','upcoming',1);
  insertEvent.run('Summer Poker Championship','summer-poker','$500K guaranteed prize pool','tournament',1,'2026-07-01','10:00','22:00',500,2000,200,'Various','upcoming',1);
  insertEvent.run('Comedy Night Live','comedy-night','Stand-up comedy showcase','comedy',3,'2026-06-20','21:00','23:30',45,95,150,'Dave Sterling','upcoming',0);
  insertEvent.run('Annual Gala Dinner','annual-gala','Black tie charity fundraiser','party',2,'2026-08-15','19:00','01:00',250,500,500,'Orchestra','upcoming',1);
  console.log('Venues and events created');
}

const restCount = db.prepare('SELECT COUNT(*) as count FROM restaurants').get();
if (restCount.count === 0) {
  const insertRest = db.prepare('INSERT INTO restaurants (name,slug,cuisine,description,location,capacity,opening_time,closing_time,price_range,dress_code,phone) VALUES (?,?,?,?,?,?,?,?,?,?,?)');
  insertRest.run('Le Château','le-chateau','French','Fine French dining with panoramic views','Level 12',80,'18:00','23:00','$$$$','formal','555-0200');
  insertRest.run('Sakura','sakura','Japanese','Authentic Japanese cuisine and sushi bar','Level 1 West',60,'11:30','22:00','$$$','smart_casual','555-0201');
  insertRest.run('The Steakhouse','the-steakhouse','American','Premium aged steaks and seafood','Level 1 East',120,'17:00','23:00','$$$','smart_casual','555-0202');
  insertRest.run('Bella Italia','bella-italia','Italian','Rustic Italian fare with wood-fired pizza','Level 1 South',100,'11:00','22:30','$$','casual','555-0203');
  insertRest.run('The Buffet','the-buffet','International','All-you-can-eat world cuisine','Casino Level',250,'07:00','22:00','$$','casual','555-0204');
  console.log('Restaurants created');
}


const serviceCount = db.prepare('SELECT COUNT(*) as count FROM services').get();
if (serviceCount.count === 0) {
  const insertSvc = db.prepare('INSERT INTO services (name,category,description,price,duration_minutes,is_active) VALUES (?,?,?,?,?,?)');
  insertSvc.run('Deep Tissue Massage','spa','Full body deep tissue massage',180,60,1);
  insertSvc.run('Hot Stone Therapy','spa','Relaxing hot stone treatment',220,90,1);
  insertSvc.run('Facial Treatment','spa','Premium anti-aging facial',150,45,1);
  insertSvc.run('Pool Cabana','pool','Private poolside cabana with service',350,240,1);
  insertSvc.run('Personal Training','gym','One-on-one fitness session',100,60,1);
  insertSvc.run('Valet Parking','valet','Premium valet parking service',35,0,1);
  insertSvc.run('Airport Transfer','transport','Luxury car airport transfer',120,0,1);
  insertSvc.run('Limo Service','transport','Stretch limousine for the evening',500,240,1);
  insertSvc.run('Express Laundry','laundry','Same-day dry cleaning and laundry',50,0,1);
  insertSvc.run('Personal Shopper','concierge','Dedicated shopping assistant',200,180,1);
  console.log('Services created');
}

// Sample guests
const guestCount = db.prepare('SELECT COUNT(*) as count FROM guests').get();
if (guestCount.count === 0) {
  const insertGuest = db.prepare('INSERT INTO guests (first_name,last_name,email,phone,id_type,id_number,country,vip_level,loyalty_points,total_spent) VALUES (?,?,?,?,?,?,?,?,?,?)');
  insertGuest.run('Robert','Johnson','robert.j@email.com','555-1001','passport','US12345678','US','gold',32000,45000);
  insertGuest.run('Michelle','Lee','michelle.lee@email.com','555-1002','driver_license','DL98765432','US','platinum',125000,180000);
  insertGuest.run('Carlos','Rodriguez','carlos.r@email.com','555-1003','passport','MX87654321','MX','silver',8500,12000);
  insertGuest.run('Yuki','Tanaka','yuki.t@email.com','555-1004','passport','JP11223344','JP','diamond',650000,920000);
  insertGuest.run('Emma','Williams','emma.w@email.com','555-1005','national_id','UK55667788','GB','standard',2100,3500);
  console.log('Sample guests created');
}

module.exports = db;
