# Mold Shop Management System

A comprehensive full-stack web application designed for managing mold maintenance, parts inventory, machine locations, and key performance indicators (KPIs).

![Repair requests in Mold Setup](docs/repair-workflow.jpg)

<sub>The screenshot shows the current version, used in the factory, with test data. This repository holds the first version; the current source is private.</sub>

## 🚀 Features
- **Dashboard Overview:** Monitor equipment statuses, KPIs, and recent maintenance logs.
- **Mold Management:** Track mold details, locations, and maintenance schedules.
- **Inventory System:** Full tracking of spare parts, minimum stock alerts, and restocking/withdrawing history.
- **User Roles & Authentication:** Secure JWT-based authentication with distinct roles (Admin, Technician, User).
- **Maintenance Logging:** Keep detailed records of repairs, costs, and personnel involved.
- **Responsive Design:** Modern UI built with React and custom styling.

## 🛠️ Technology Stack
- **Frontend:** React, Vite, Lucide-React (Icons)
- **Backend:** Node.js, Express.js
- **Database:** PostgreSQL (Development) / MySQL (Production) via Prisma ORM
- **Authentication:** JSON Web Tokens (JWT)
- **Deployment:** Web.config / IIS Node integration ready

## 💻 Getting Started

### Prerequisites
- Node.js (v18 or newer)
- PostgreSQL or MySQL
- Git

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/Parichat65154/mold-shop-project.git
   ```
2. Setup Backend:
   ```bash
   cd backend
   npm install
   cp .env.example .env   # then set DATABASE_URL, a long random JWT_SECRET and CORS_ORIGINS
   npx prisma generate
   npx prisma db push
   npm run dev
   ```
3. Setup Frontend:
   ```bash
   cd frontend
   npm install
   # Create a .env file with VITE_API_URL=http://localhost:5000/api
   npm run dev
   ```

## 🔒 Security notes
- New sign-ups get the `PENDING` role and cannot log in until an admin changes their role in User Management.
- To create the first admin, register once, then set that user's `role` to `ADMIN` with `npx prisma studio`.
- The API refuses to start without a `JWT_SECRET` of at least 32 characters.
- CORS only allows the origins listed in `CORS_ORIGINS`.
- `/api/auth/login` and `/api/auth/register` allow 10 attempts per IP every 15 minutes.
- Secrets live in `.env` files, which are git-ignored. See `.env.example` and `backend/.env.example`.

## 📜 License
This project is for portfolio purposes.
