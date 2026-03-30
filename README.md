# 📊 Mini CRM — Lead Management System

A full-stack Client Lead Management System built with **HTML/CSS/JS**, **Node.js + Express**, and **MySQL**.

---

## 📁 Project Structure

```
mini-crm/
├── backend/
│   ├── middleware/
│   │   └── auth.js          # Auth middleware (session check)
│   ├── routes/
│   │   ├── auth.js          # Login / logout / session
│   │   ├── leads.js         # Leads CRUD + stats
│   │   └── notes.js         # Follow-up notes
│   ├── .env                 # Environment variables (edit this!)
│   ├── database.sql         # MySQL setup script
│   ├── db.js                # MySQL connection pool
│   ├── package.json
│   └── server.js            # Main Express server
│
└── frontend/
    ├── css/
    │   └── style.css        # Full UI styles
    ├── js/
    │   └── app.js           # All frontend logic
    ├── index.html           # CRM Admin Dashboard
    └── contact.html         # Public Contact Form (feeds leads into CRM)
```

---

## ⚙️ Prerequisites

Make sure you have these installed:

- **Node.js** (v16+) → https://nodejs.org
- **MySQL** (v8+) → https://dev.mysql.com/downloads/
- **VS Code** → https://code.visualstudio.com

---

## 🚀 Setup Instructions

### Step 1 — Set up MySQL Database

Open MySQL Workbench or your terminal and run:

```bash
mysql -u root -p < backend/database.sql
```

OR open `backend/database.sql` in MySQL Workbench and execute it.

This will:
- Create the `mini_crm` database
- Create tables: `admins`, `leads`, `notes`
- Insert a default admin account
- Insert 5 sample leads for demo

---

### Step 2 — Configure Environment Variables

Open `backend/.env` and update your MySQL credentials:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=YOUR_MYSQL_PASSWORD_HERE
DB_NAME=mini_crm

SESSION_SECRET=change_this_to_a_long_random_string
PORT=3000
```

---

### Step 3 — Install Dependencies & Start Server

```bash
# Navigate to backend folder
cd backend

# Install npm packages
npm install

# Start the server
npm start

# OR for auto-reload during development:
npm run dev
```

---

### Step 4 — Open the App

| URL | Description |
|-----|-------------|
| http://localhost:3000 | 🏠 CRM Admin Dashboard |
| http://localhost:3000/contact.html | 📝 Public Contact Form |

---

## 🔐 Default Admin Login

| Field | Value |
|-------|-------|
| Email | admin@crm.com |
| Password | Admin@123 |

> ⚠️ **Change this password** in production by updating the `password_hash` in the `admins` table.

To generate a new bcrypt hash:
```js
const bcrypt = require('bcryptjs');
bcrypt.hash('YourNewPassword', 10).then(console.log);
```

---

## ✨ Features

### Admin Dashboard
- 📊 **Stats overview** — Total, New, Contacted, Qualified, Converted, Lost leads
- 📈 **Conversion rate** calculated automatically
- 📡 **Leads by Source** bar chart
- 🔽 **Pipeline Funnel** visualization

### Leads Management
- 📋 **View all leads** in a sortable table
- 🔍 **Search** by name, email, or company
- 🔽 **Filter** by status and source
- 👁 **Lead detail panel** slides in from the right
- ✏️ **Update status** (New → Contacted → Qualified → Converted → Lost)
- 🗑 **Delete leads** with confirmation dialog

### Follow-up Notes
- 📝 **Add notes** to any lead
- 📅 **Set follow-up dates** for reminders
- View full notes history per lead

### Contact Form
- Public-facing form at `/contact.html`
- Submits directly to the CRM as a new lead
- No auth required (open API endpoint)

---

## 🔌 API Endpoints

### Auth
| Method | URL | Description |
|--------|-----|-------------|
| POST | `/api/auth/login` | Admin login |
| POST | `/api/auth/logout` | Admin logout |
| GET | `/api/auth/me` | Check session |

### Leads
| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET | `/api/leads` | ✅ | List all leads (filter: status, source, search) |
| GET | `/api/leads/stats` | ✅ | Dashboard analytics |
| GET | `/api/leads/:id` | ✅ | Single lead + notes |
| POST | `/api/leads` | ❌ | Create lead (contact form) |
| PATCH | `/api/leads/:id/status` | ✅ | Update status only |
| PUT | `/api/leads/:id` | ✅ | Update full lead |
| DELETE | `/api/leads/:id` | ✅ | Delete lead |

### Notes
| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| POST | `/api/notes` | ✅ | Add note to lead |
| DELETE | `/api/notes/:id` | ✅ | Delete a note |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js, Express.js |
| Database | MySQL (via mysql2 driver) |
| Auth | express-session + bcryptjs |
| Dev Tool | nodemon |

---

## 🔒 Security Notes

- All admin routes are protected by session middleware
- Passwords are hashed with bcrypt (cost factor 10)
- SQL injection prevented via parameterized queries
- HTML output is escaped to prevent XSS

---

## 📦 npm Packages Used

```json
{
  "express": "Web framework",
  "mysql2": "MySQL driver with Promise support",
  "express-session": "Session management",
  "bcryptjs": "Password hashing",
  "cors": "Cross-Origin Resource Sharing",
  "dotenv": "Environment variables",
  "nodemon": "Auto-restart on file changes (dev)"
}
```

---

## 🐛 Troubleshooting

**"Database connection failed"**
- Check your `.env` credentials
- Ensure MySQL service is running: `sudo service mysql start`

**"Cannot GET /"**
- Make sure you're running the server from the `backend/` folder
- Run `npm install` first

**Login not working**
- Run `database.sql` again to reset the admin account
- Default password is `Admin@123`

---

Built with ❤️ for learning full-stack development.
