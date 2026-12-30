# StockTrack

StockTrack helps a small shop keep count of its goods. I made it as a personal project, using AI tools to help build it. The products in it are sample data.

Keeping stock in a notebook makes it easy to miss that something is running low until a customer asks for it. StockTrack shows those items on the first screen.

## Features
- Dashboard with product count, units, stock value and low-stock items
- Add products and search by name or SKU
- One-click stock in and out, with a recent activity log
- Stock can never go below zero; changes and their log entry are saved in one transaction

## Technologies
React (Vite), Node.js, Express, PostgreSQL

## Screenshots
![Dashboard](docs/screenshots/dashboard.png)
![Products](docs/screenshots/products.png)

## Run it locally
You need Node.js 22.9 or later and PostgreSQL.

```bash
createdb stocktrack

cd server
npm install
cp .env.example .env      # edit with your database login
npm run db:setup          # creates tables and sample data (erases existing ones)
npm start

# in a second terminal
cd client
npm install
npm run dev               # open http://localhost:5173
```

Tests: `cd server && npm test` (this resets the database).

## Still to do
- Login and user roles (needed before putting it online)
- Editing and deleting products
- A full stock history page (only the last six entries show now)
