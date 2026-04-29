# 📚 BookVault — Full-Stack Personal Book Library

A professional, full-stack web application for managing your personal book collection. Features a robust Node.js backend, MongoDB persistence, and a sleek, responsive frontend built with modern CSS and JavaScript.

---

## 🌟 Key Features

### 🔐 Advanced Authentication
- **Secure Auth:** JWT-based authentication for persistent sessions.
- **User Registration:** Real-time validation and password strength assessment.
- **Smart Login:** "Remember me" functionality and secure credential handling.
- **Password Recovery:** Integrated "Forgot Password" flow with automated email reset codes via Nodemailer.
- **Route Protection:** Secure dashboard access restricted to authenticated users.

### 📖 Library Management
- **Full CRUD:** Add, view, update, and delete books in your collection.
- **Dynamic Tracking:** Set reading status (To Read, Reading, Finished) and star ratings.
- **Real-time Search:** Instantly find books by title, author, or genre.
- **Smart Filtering:** Organize your view by reading status with an interactive sidebar.
- **Live Statistics:** Visual dashboard showing total books and progress breakdowns.
- **Cloud Persistence:** Your data is safely stored in a MongoDB database.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | HTML5, Vanilla CSS3 (Variables, Grid, Flexbox), Modern JS (ES6+) |
| **Backend** | Node.js, Express.js |
| **Database** | MongoDB (Atlas) with Mongoose ODM |
| **Auth** | JSON Web Tokens (JWT), Bcrypt.js for password hashing |
| **Email** | Nodemailer (Gmail integration for reset codes) |

---

## 🗂️ Project Structure

```
BookVault/
├── index.html                ← App entry & smart redirect
├── pages/
│   ├── login.html            ← Secure sign-in
│   ├── register.html         ← New account creation
│   ├── dashboard.html        ← Main library interface (Protected)
│   └── logout.html           ← Session termination
├── js/
│   ├── auth.js               ← Authentication & Password Reset logic
│   ├── app.js                ← Dashboard & Library CRUD logic
│   └── guard.js              ← Frontend route protection
├── css/
│   ├── variables.css         ← Global design tokens
│   ├── auth.css              ← Auth page styling
│   └── dashboard.css         ← Dashboard layout & UI
├── server.js                 ← Node.js Express API server
└── package.json              ← Dependencies & scripts
```

---

## 🚀 Getting Started

To run this project locally, you need to start both the backend server and the frontend client.

### 1. Prerequisites
- [Node.js](https://nodejs.org/) installed
- [VS Code](https://code.visualstudio.com/) (recommended)

### 2. Backend Setup
1. Open your terminal in the project root.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the server:
   ```bash
   npm start
   ```
   *The server will run on `http://localhost:5000`*

### 3. Frontend Setup (Live Server)
We use the **Live Server** extension for the best development experience.
1. Install the **Live Server** extension in VS Code.
2. Right-click `index.html` in the file explorer.
3. Select **"Open with Live Server"**.
4. The app will open in your browser (usually at `http://127.0.0.1:5500`).

---

## 📝 Configuration Notes

- **Database:** The application connects to a MongoDB Atlas cluster.
- **Emails:** Password reset emails are sent using a dedicated Gmail service.
- **Security:** In a production environment, sensitive credentials should be moved to a `.env` file (currently hardcoded for educational purposes).

---

*Developed as a comprehensive Web Development project.*

