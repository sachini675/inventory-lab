# School Computer Lab Inventory Management System

Simple full-stack inventory system for a school computer lab.

## Technologies

- HTML
- CSS
- JavaScript
- Node.js
- Express.js
- MySQL

## 1. Install Node.js

Install Node.js LTS.

Check:

```cmd
node -v
npm -v
```

## 2. Create the database

Open MySQL Workbench or MySQL command line.

Run:

```sql
source schema.sql;
```

Or copy and run all the SQL inside `schema.sql`.

## 3. Configure the backend

Copy `.env.example` to `.env`.

Example:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=school_lab_inventory
PORT=3000
```

If your MySQL root account has no password, leave `DB_PASSWORD=` empty.

## 4. Install packages

Open CMD in this project folder:

```cmd
npm install
```

## 5. Start the server

```cmd
npm start
```

Open:

http://localhost:3000

For development:

```cmd
npm run dev
```

## Main API endpoints

GET `/api/devices`

POST `/api/devices`

GET `/api/devices/:id`

PUT `/api/devices/:id`

DELETE `/api/devices/:id`

GET `/api/dashboard`

GET `/api/maintenance`

POST `/api/maintenance`

## Inventory label examples

- PC-001
- MON-001
- KEY-001
- MOU-001
- LAP-001
- PRN-001
- PRO-001
- UPS-001
- SW-001
- RTR-001

Each physical device should have its own inventory code.
"# LAB-inventory" 
"# inventory-lab" 
