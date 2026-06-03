# TZW LTD — Fire Extinguisher Management System (FEMS)
## Application Setup & Testing Guide

This guide describes how to run and test the RESTful microservices-based Fire Extinguisher Management System.

---

## 1. System Requirements & Port Mapping

Ensure **Node.js 18+** and a local **MySQL 8** instance are running.

### Port Allocation:
* **API Gateway**: `http://localhost:3000`
* **Swagger Documentation**: `http://localhost:3000/api-docs`
* **Auth Service**: `http://localhost:3001`
* **User Service**: `http://localhost:3002`
* **Extinguisher Service**: `http://localhost:3003`
* **Inspection Service**: `http://localhost:3004`
* **Reporting Service**: `http://localhost:3005`
* **Notification Service**: `http://localhost:3006`
* **React Frontend**: `http://localhost:5173`

---

## 2. Local Database & Services Setup

### Step 1: Environment Variables
Create a `.env` file in the root directory (based on `.env.example`). Set the correct database credentials:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=fems_db
```

### Step 2: Install Dependencies
Run the following command from the root folder to install all root, shared package, and microservice dependencies:
```bash
npm run install:all
npm run install:frontend
```

### Step 3: Initialize & Seed Database
Initialize the MySQL schema and seed the initial roles/users:
```bash
npm run db:setup
npm run seed
```

Default credentials seeded:
* **Admin**: `admin@tzw.ltd` / `Admin@123`
* **Inspector**: `inspector@tzw.ltd` / `Inspector@123`
* **User**: `user@tzw.ltd` / `User@1234`

---

## 3. Running the Application

### Start the Microservices Backend
Run the dev task to start the API Gateway and all microservices concurrently:
```bash
npm run dev
```

### Start the Frontend Application
In another terminal, run:
```bash
cd frontend
npm run dev
```
Open **http://localhost:5173** in your browser to view the application UI.

---

## 4. Running Integration Tests

Run the integration test suite to verify all endpoints, authentication, pagination, and error responses:
```bash
npm test
```
All 10 integration tests should pass successfully.

---

## 5. Swagger API Documentation

When the backend services are running, you can view the fully documented Swagger API contracts by visiting:
* **http://localhost:3000/api-docs**
