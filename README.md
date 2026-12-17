# Time Travel

Local review build for a travel agency. Includes a responsive public website and a private office application. It uses Node.js, Express, Three.js and a local PostgreSQL database through PGlite. No cloud account is required to try it. All photos, fonts and icons used by the local pages are served from this project.

## Run locally

Install Node.js 24 and extract the ZIP. On Windows double-click start-windows.cmd. On Linux, macOS or Chromebook Linux, open a terminal in the extracted time-travel directory and run

    npm ci
    npm start

The first install needs internet. Open http://127.0.0.1:3000/ for the public site and http://127.0.0.1:3000/office for the office. Leave the terminal open. Stop with Ctrl+C. Start only one process against a local database at a time.

The first launch creates .data/initial-logins.json with three random passwords. On Windows use the file manager in the project folder. On Linux use cat .data/initial-logins.json in a private terminal. Change each password using the account button, then remove that file. Keep the entire .data folder private. Sessions last eight hours. If a password is lost, stop the app and run npm run reset -- admin (or booking or accounts). The command prints a new temporary password and revokes active sessions.

| User | Access |
| --- | --- |
| admin | Full accounting, staff roles, website editor, audit, approvals, reports |
| booking | Enquiries, customers, quotes, bookings, PNR and limited invoice data |
| accounts | Invoice posting, receipts, supplier payments, day book, statements, reconciliation, adjustment requests |

## Try a complete booking

1. Send a flight enquiry on the homepage. The response is an enquiry reference. No fare search, airline PNR or ticket is issued automatically.
2. Sign in as admin. In Enquiries, select Quote. For a new phone number, save the customer and select Quote again. Check the itinerary, enter a price, discount if applicable, and expiry. Use Bookings to print the quote through its reference.
3. After approval, click Book and confirm. Click Post invoice, set the due date and record the supplier and cost. Add extra costs in Invoices. Blank costs mean pending. Enter zero explicitly for no cost.
4. Click Collect for a partial or full payment. Choose Cash or Bank. Open the receipt reference for a printout. For an advance leave the invoice blank. Later choose Allocate to apply credit without taking cash twice.
5. Open Customers → Statement, or Ledger. Print using the browser's Save as PDF option or export Excel. Use Reports for time filters, balances, outstanding invoices and margins. Use Accounts for expenses, other income, transfers, cash counts and closing. Record invoice payments as receipts only.
6. Use Adjustments to request a credit note against an invoice. An admin must approve it. Refund available credit through a separate approved refund request. Link supplier credits to the relevant invoice and supplier. Check the Audit tab before reversing any posted transaction.

## Customise before public use

In Website → General enter your phone, WhatsApp with country code, social links, address, email, business terms and website URL. Empty contact links stay hidden. Content collections support upload, reordering, draft, preview and publish. The destination itineraries, hotel arrangements, blog copy and visuals are examples for review. Replace or verify them and check image rights before commercial publication. No invented client ratings or confirmed prices are included. Consent-based reviews appear in Enquiries for moderation. Offer expiry uses YYYY-MM-DD.

PKR and Asia/Karachi are the current defaults. A responsive photo carousel runs on mobile. The additional orbiting aircraft and globe use desktop WebGL with a photo fallback. Reduced motion pauses animation. PHOTOS.txt lists photo URLs. Font and icon notices are in licenses.

## Testing and backups

    npm test
    npm run test:restore

These use disposable databases. For real local backups stop the app, copy the complete .data folder to a separate encrypted location and protect it like customer records. Restore the copy into a fresh project directory as .data while the server is stopped. Start the app, check balances and change staff passwords so old sessions are revoked. Never put a live database in a ZIP for sharing.

## Future cloud setup

No remote resources were created for this local build. The server includes a pg adapter and schema.sql with a private travel schema. For a separate PostgreSQL environment configure DATABASE_URL only on the server, then run MIGRATE=1 node -e "import('./db.js').then(m=>m.close())" from a private provisioning terminal with that environment. Secure the generated credentials. Do not put MIGRATE on the running web application. This creates an empty database with starter content and does not transfer local records. The local authentication and file storage are application-managed. Supabase Auth, Storage and live Vercel operation have not been configured or verified.

Before live use verify deployment routing and static assets, enforce HTTPS and database TLS, use least-privilege database access, configure shared rate limits, test concurrent posting and file limits, review access with the agency, replace demo content and arrange automated encrypted backups. The ledger loads the agency history as a unit and is intended for a small office. The current reports are management reports. No payment gateway, airline integration or automated messaging is included.


## Public preview

With DATABASE_URL unset, node preview-build.js builds a public preview without office pages. Public forms download drafts locally and the API returns 503. Use npm start for local operation. For production, provision a separate Neon PostgreSQL database, run the migration from a secure workstation using the direct connection and store the pooled TLS connection as DATABASE_URL in the Vercel production environment only. Redeploy to enable the office, API and live forms. The build checks for an enabled admin and site configuration. Never commit connection strings or initial passwords.
