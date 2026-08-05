# Mold Shop Management System

A comprehensive full-stack web application designed for managing mold maintenance, parts inventory, machine locations, and key performance indicators (KPIs).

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
   git clone https://github.com/your-username/mold-shop-project.git
   ```
2. Setup Backend:
   ```bash
   cd backend
   npm install
   # Create a .env file based on the environment variables needed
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

## 📜 License
This project is for portfolio purposes.
