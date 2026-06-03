# GoodWin Clone - Sportsbook Simulation Platform

A full-stack, realtime virtual sportsbook simulation platform featuring live odds fluctuations, score updates, wallet transactions, auto-settling bets, and administrative dashboards.

> [!IMPORTANT]
> **Strictly Demo Platform**: This application uses simulated virtual coins only. No real money deposits, withdrawals, or payment gateways are implemented or supported. Every user starts with **100,000 virtual coins**.

---

## Tech Stack
* **Frontend**: Next.js 15, TypeScript, Tailwind CSS, Zustand, Socket.IO Client.
* **Backend**: Node.js, Express, Socket.IO, TypeScript.
* **Database & ORM**: PostgreSQL with Prisma ORM.
* **DevOps**: Docker, Docker Compose.

---

## Credentials (Seeded)

* **Administrator Account**:
  * **Username**: `admin` (or email: `admin@goodwin.com`)
  * **Password**: `adminpassword`
* **Standard Test Account**:
  * **Username**: `goodwin_user` (or email: `user@goodwin.com`)
  * **Password**: `userpassword`

---

## Running with Docker (Recommended)

To run the complete suite (PostgreSQL database, Node backend API, and Next.js frontend website) automatically using Docker Compose:

### 1. Build and Start Containers
Run the following command in the project root directory:
```bash
docker-compose up --build -d
```
This spins up:
* **Express backend** on `localhost:5000`
* **Next.js frontend** on `localhost:3000`
* **Database**: Hosted on Supabase (Cloud)

### 2. Apply Database Migrations and Seed Data
Once the containers are running, run the following commands to initialize the PostgreSQL database and seed the mock sports/events:
```bash
# Apply database migrations
docker-compose exec backend npx prisma migrate dev --name init

# Seed matches, banners, announcements, and admin user
docker-compose exec backend npm run prisma:seed
```

---

## Running Locally (Manual Setup)

If you prefer to run the applications directly on your host machine:

### Prerequisites
* **Node.js** (v18 or v20+)
* **PostgreSQL** running locally

### 1. Database Setup
1. The project comes pre-configured to use the Supabase cloud PostgreSQL database.
2. The credentials are defined inside the `backend/.env` file:
   ```env
   DATABASE_URL="postgresql://postgres:XpAnSDqal1pd3qSo@db.wbynfkjyccycvcwfjchq.supabase.co:5432/postgres?schema=public"
   JWT_SECRET="goodwin_super_secret_jwt_token_key_123456!"
   PORT=5000
   ```

### 2. Startup Backend
Navigate to the `backend/` folder:
```bash
cd backend
npm install

# Apply migrations
npx prisma migrate dev --name init

# Run DB seeding script
npm run prisma:seed

# Start development server
npm run dev
```
The backend server runs on `http://localhost:5000` with WebSockets active.

### 3. Startup Frontend
Navigate to the `frontend/` folder:
```bash
cd ../frontend
npm install

# Start Next.js development server
npm run dev
```
Open `http://localhost:3000` in your web browser.

---

## Verification & Key Flows

1. **Authentication**: Click **Join Now** or **Sign In** in the header. Log in with the standard user or register a new one to receive 100,000 free coins.
2. **Live Board**: Watch the dashboard. Sportsbook cards update their scores (e.g. India vs Australia or Manchester United vs Manchester City) and outcome odds will periodically flash green (increasing) or red (decreasing) reflecting the live WS state.
3. **Bet Slip Selection**: Select an outcome button. It highlights in emerald green and adds to the floating slip drawer.
4. **Placing a Bet**: Open the Bet Slip, input a stake, verify estimated returns, and click **Place Virtual Bet**. The balance is instantly updated.
5. **Auto Settlement**: Wait for the simulated time loop to complete a match. The backend resolves the winner, credit earnings to winners, saves wallet logs, and fires socket refreshes.
6. **Admin Panel**: Login with the admin credentials, click **Admin Panel** in the top navigation, and update scores manually or adjust user balances.
