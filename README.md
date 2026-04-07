# Tanisha Chordia — Developer Portfolio

A full-stack personal portfolio website built from scratch with a Node.js/Express backend, MongoDB database, and a vanilla HTML/CSS/JavaScript frontend. It includes an admin panel, user authentication, project management, and a contact form.

---

## Live Features

- Animated hero section with typing effect
- Projects showcase with category filters
- Contact / Hire Me form (saves to MongoDB + email notification)
- User registration & login (JWT-based)
- Admin login with protected dashboard controls
- Add / delete projects (admin only)
- Update CV download link (admin only)
- Fully responsive design (mobile + desktop)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js, Express 5 |
| Database | MongoDB Atlas (Mongoose 9) |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Email | Nodemailer (Gmail) |
| Font | Inter, Fira Code, Dancing Script (Google Fonts) |
| Icons | Font Awesome 6 |
| Dev Tool | Nodemon |

---

## Project Structure

```
my-portfolio/
│
├── backend/                        ← all server-side code
│   ├── middleware/
│   │   └── auth.js                 ← JWT auth middleware
│   ├── models/                     ← Mongoose schemas
│   │   ├── User.js                 ← registered users
│   │   ├── Project.js              ← portfolio projects
│   │   ├── Contact.js              ← hire me / contact messages
│   │   └── Settings.js             ← site settings (CV URL etc.)
│   ├── routes/                     ← Express API routes
│   │   ├── adminAuth.js            ← POST /api/admin/login
│   │   ├── userAuth.js             ← POST /api/user/register & login
│   │   ├── projects.js             ← GET / POST / DELETE /api/projects
│   │   ├── contact.js              ← POST /api/contact
│   │   └── settings.js             ← GET / PUT /api/settings/cv
│   ├── db.js                       ← MongoDB connection (connectDB)
│   ├── server.js                   ← Express app entry point
│   └── .env                        ← environment variables (never commit)
│
├── css/
│   └── style.css                   ← all styles
├── js/
│   └── main.js                     ← all frontend JavaScript
├── index.html                      ← single-page frontend
├── .gitignore
├── package.json
└── package-lock.json
```

---

## Getting Started

### Prerequisites

Make sure you have these installed on your machine:

- [Node.js](https://nodejs.org/) (v18 or higher)
- A [MongoDB Atlas](https://www.mongodb.com/atlas) account (free tier works)

---

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/my-portfolio.git
cd my-portfolio
```

---

### 2. Install Dependencies

```bash
npm install
```

---

### 3. Set Up MongoDB Atlas

1. Go to [mongodb.com/atlas](https://www.mongodb.com/atlas) and sign up (free)
2. Create a free **M0 cluster**
3. Go to **Database Access** → create a database user with a username and password
4. Go to **Network Access** → click **Add IP Address** → **Allow Access from Anywhere**
5. Click **Connect** on your cluster → **Drivers** → copy the connection string

---

### 4. Configure Environment Variables

Create a file at `backend/.env` with the following content:

```env
PORT=3000

# MongoDB
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/myportfolio?retryWrites=true&w=majority&appName=Cluster0

# JWT secret (change this to any long random string)
JWT_SECRET=your_super_secret_jwt_key_here

# Admin credentials (your login to manage the portfolio)
ADMIN_NAME="Your Name"
ADMIN_EMAIL="your@email.com"
ADMIN_PASSWORD="your_admin_password"

# Gmail (for contact form email notifications)
EMAIL_USER=your@gmail.com
EMAIL_PASS=your_gmail_app_password
EMAIL_TO=your@gmail.com
```

> **Note:** Replace all placeholder values with your actual credentials. Never share or commit this file.

---

### 5. Run the Development Server

```bash
npm run dev
```

You should see:

```
MongoDB connected
Server running at http://localhost:3000
```

Open your browser and go to **http://localhost:3000**

---

### 6. Run in Production

```bash
npm start
```

---

## API Endpoints

### Admin Auth
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/admin/login` | Public | Login as admin |
| POST | `/api/admin/logout` | Admin | Logout |
| GET | `/api/admin/me` | Admin | Get admin profile |

### User Auth
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/user/register` | Public | Register new user |
| POST | `/api/user/login` | Public | Login as user |
| POST | `/api/user/logout` | User | Logout |
| GET | `/api/user/me` | User | Get own profile |

### Projects
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/projects` | Public | Get all projects |
| POST | `/api/projects` | Admin | Add a new project |
| DELETE | `/api/projects/:id` | Admin | Delete a project |

### Contact
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/contact` | Public | Submit a message |
| GET | `/api/contact` | Admin | View all messages |
| PATCH | `/api/contact/:id/read` | Admin | Mark message as read |

### Settings
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/settings/cv` | Public | Get CV download URL |
| PUT | `/api/settings/cv` | Admin | Update CV download URL |

---

## Authentication

### Admin Login
- Credentials are stored in `backend/.env` (`ADMIN_EMAIL` and `ADMIN_PASSWORD`)
- On login a JWT token is returned and stored in `localStorage`
- Admin gets full access: add/delete projects, update CV, view contact messages

### User Login
- Users register with name, email (Gmail only), and password (min 8 characters)
- Passwords are hashed with **bcryptjs** before saving to MongoDB
- JWT token is issued on login/register, valid for **7 days**

---

## MongoDB Collections

| Collection | Description |
|-----------|-------------|
| `users` | Registered user accounts |
| `projects` | Portfolio projects added by admin |
| `contacts` | Messages submitted via the contact form |
| `settings` | Key-value site settings (e.g. CV URL) |

---

## Email Notifications

When someone submits the contact form:
1. The message is **always saved to MongoDB first**
2. An email notification is sent to your Gmail (if configured)
3. Even if email fails, the message is safely stored in the database

To enable email, you need a **Gmail App Password**:
1. Go to your Google Account → Security → 2-Step Verification → App Passwords
2. Generate a password for "Mail"
3. Paste it as `EMAIL_PASS` in your `.env`

---

## Environment Variables Reference

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default: 3000) |
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Secret key for signing JWT tokens |
| `ADMIN_NAME` | Admin display name |
| `ADMIN_EMAIL` | Admin login email |
| `ADMIN_PASSWORD` | Admin login password |
| `EMAIL_USER` | Gmail address for sending emails |
| `EMAIL_PASS` | Gmail App Password |
| `EMAIL_TO` | Email address to receive contact messages |

---

## Security Notes

- The `backend/.env` file is listed in `.gitignore` and will **never** be committed to Git
- All passwords are hashed using **bcryptjs** with salt rounds of 12
- JWT tokens expire after **7 days**
- Admin credentials are stored only in `.env`, not in the database
- All contact form inputs are sanitized (HTML tags stripped, length capped)

---

## Author

**Tanisha Chordia**
- GitHub: [github.com/05tanu05](https://github.com/05tanu05)
- LinkedIn: [linkedin.com/in/tanisha-chordia-218697256](https://www.linkedin.com/in/tanisha-chordia-218697256/)
- Email: chordiatanisha2@gmail.com
