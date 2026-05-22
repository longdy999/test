# Basic CMS System

A simple Content Management System built with **Node.js**, **Express**, **EJS**, and **SQLite**.

## Features

- User authentication (login/register/logout)
- Admin dashboard with statistics
- Create, edit, and delete posts
- Rich content with featured images
- Categories management
- Public-facing blog with responsive design
- Draft/Published post status
- Image upload support

## Getting Started

### Prerequisites

- Node.js 18+ installed

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd basic-cms

# Install dependencies
npm install

# Start the server
npm start
```

### Development

```bash
npm run dev  # Starts with auto-reload (Node 18+)
```

## Usage

1. Visit `http://localhost:3000` - Public website
2. Visit `http://localhost:3000/admin` - Admin panel

### Default Admin Credentials

- **Username:** admin
- **Password:** admin123

> Change the default password after first login!

## Project Structure

```
├── app.js              # Main server entry point
├── models/
│   └── database.js     # SQLite database setup & schema
├── middleware/
│   └── auth.js         # Authentication middleware
├── routes/
│   ├── auth.js         # Login/Register/Logout routes
│   ├── admin.js        # Admin panel routes (CRUD)
│   └── public.js       # Public-facing routes
├── views/
│   ├── admin/          # Admin panel templates
│   ├── public/         # Public page templates
│   └── partials/       # Shared template partials
├── public/
│   ├── css/style.css   # Styles
│   ├── js/             # Client-side scripts
│   └── uploads/        # Uploaded images
└── package.json
```

## Tech Stack

- **Backend:** Node.js + Express
- **Database:** SQLite (via better-sqlite3)
- **Templates:** EJS
- **Auth:** bcryptjs + express-session
- **File Upload:** Multer

## License

ISC
