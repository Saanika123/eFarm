# eFarm – VS Code starter application

This is a React + Vite frontend prototype for eFarm. It includes:
- Language selection before onboarding
- Five user account types (plus admin concept in the project plan)
- Farmer overview dashboard
- Crop marketplace and add-listing modal
- Crop perishability and estimated shelf-life fields
- Demonstration buyer bids and bid comparison
- Transparent sell-now / consider-storage decision-support rules
- Sample market price chart
- Responsive layout and accessibility-conscious styling

## Run in VS Code

1. Install Node.js (LTS) from https://nodejs.org/.
2. Extract this folder and open it in VS Code.
3. Open Terminal → New Terminal.
4. Run:

```bash
npm install
npm run dev
```

5. Open the local URL printed by Vite (usually http://localhost:5173).

## Important demo limitations

- All crop listings, bids, prices and charts are local demonstration data held in browser memory. Refreshing the page resets changes.
- No real buyer is contacted and no transaction is performed.
- The sell/store suggestion is a simple illustrative rule, not a validated agricultural forecast. It must not be used as real trading advice.
- Shelf-life values are demo estimates. Real shelf life depends on crop variety, maturity, handling, temperature, humidity and storage conditions.
- Authentication, persistent storage, real-time market feeds, role permissions and Supabase Row Level Security are not connected yet.

## Next development stage

Connect Supabase Auth, PostgreSQL and Storage; add secure role-based access and persist listings/bids. Integrate verified market data only through authorised sources, and validate crop-specific storage guidance with reliable agricultural references.
