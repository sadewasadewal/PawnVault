# Pawn Center Database Management System Design

## 1. System Overview
The Pawn Center Database Management System is a comprehensive, secure, and scalable solution designed to manage the end-to-end operations of a modern pawn shop. From customer KYC and item evaluation to loan issuance, interest calculation, and final settlement or auction, the system automates and tracks every step. Built with a robust technology stack (Node.js/Express, PostgreSQL, React.js with Tailwind CSS), it emphasizes security, role-based access control, accurate financial tracking, and transparent auditing.

---

## 2. Pawn Center Workflow

### Workflow Steps
1. **Customer enters pawn center:** Customer arrives with an item they wish to pawn.
2. **Staff verifies customer:** Staff checks if the customer exists. If new, completes KYC (ID, photo).
3. **Item is evaluated:** Staff appraises the item, determines its value, and calculates the maximum loan amount to offer.
4. **Loan is issued:** Terms are agreed upon. The item is securely stored, and a loan contract/ticket is generated. Funds are disbursed.
5. **Loan is active:** Customer has a set period to repay the loan or renew it, accruing interest based on business rules.
6. **Customer renews or pays:** 
   - **Full Payment:** Customer pays principal + accrued interest.
   - **Renewal:** Customer pays only accrued interest to extend the loan term.
7. **If overdue → penalties apply:** If the due date passes without payment or renewal, late fees/penalties start accruing within a grace period.
8. **If too overdue → item becomes forfeited:** Once the grace period expires, ownership of the item officially transfers to the pawn shop.
9. **Item auctioned or sold:** The shop sells the forfeited item to recover the loan amount.
10. **Final transaction archived:** The loan is marked as closed/settled/auctioned, and the ledger is updated securely.

### Workflow Diagram
```mermaid
graph TD
    A[Customer enters] --> B{New Customer?}
    B -- Yes --> C[Register & KYC]
    B -- No --> D[Evaluate Item]
    C --> D
    D --> E[Agree on Terms & Issue Loan]
    E --> F((Loan Active))
    F -->|Pays Principal + Interest| G[Settle & Release Item]
    F -->|Pays Interest Only| H[Renew Loan]
    H --> F
    F -->|Misses Due Date| I[Grace Period & Penalities]
    I -->|Pays Overdue + Penalties| G
    I -->|Misses Grace Period| J[Item Forfeited]
    J --> K[Auction / Sold]
    K --> L[Transaction Archived]
    G --> L
```

---

## 3. Modules Breakdown

### Customer Module
- **Purpose:** Manage customer identities, KYC documents, and contact details.
- **Inputs:** Name, contact, ID proofs, address, photos.
- **Outputs:** Customer profiles, eligibility status.
- **Tables:** `customers`, `customer_documents`

### Pawn Item Module
- **Purpose:** Track inventory of pawned physical items.
- **Inputs:** Item description, category, evaluated value, photos, storage location.
- **Outputs:** Barcode/tag, inventory list, item status (Pawned, Released, Forfeited).
- **Tables:** `pawn_items`, `item_photos`

### Loan Module
- **Purpose:** Core module to issue and track loans against items.
- **Inputs:** Customer ID, Item ID, Principal amount, Interest rate, Due date.
- **Outputs:** Loan agreement, remaining balance, due tracking.
- **Tables:** `loans`, `loan_interest_rules`

### Payment Module
- **Purpose:** Process full or partial settlements.
- **Inputs:** Loan ID, payment amount, payment method.
- **Outputs:** Receipts, updated loan balances.
- **Tables:** `payments`

### Renewal Module
- **Purpose:** Extend loan periods without settling the principal.
- **Inputs:** Loan ID, interest payment amount, new due date.
- **Outputs:** Updated loan maturity date, renewal receipts.
- **Tables:** `renewals`

### Auction/Forfeit Module
- **Purpose:** Handle items that exceed grace periods.
- **Inputs:** Expired loans, sale price, buyer details (if applicable).
- **Outputs:** Forfeited inventory report, auction revenue report.
- **Tables:** `auctions`, `auction_sales`

### Reports Module
- **Purpose:** Generate financial and operational insights.
- **Inputs:** Date ranges, branch IDs, specific metrics.
- **Outputs:** CSV/PDF reports for daily transactions, income, overdue loans.
- **Tables:** Joins across `payments`, `loans`, `auctions`.

### Staff & Roles Module
- **Purpose:** Manage system access and security.
- **Inputs:** Staff details, role assignments, passwords.
- **Outputs:** Authorized sessions, role matrix.
- **Tables:** `staff`, `roles`, `permissions`

### Audit Log Module
- **Purpose:** Keep an immutable ledger of system actions.
- **Inputs:** Action type, user ID, timestamp, old/new data payload.
- **Outputs:** Change history, security alerts.
- **Tables:** `audit_logs`

---

## 4. Database Schema + ERD

### Entity Relationship Diagram
```mermaid
erDiagram
    customers ||--o{ customer_documents : has
    customers ||--o{ loans : receives
    loans ||--|| pawn_items : secured_by
    pawn_items ||--o{ item_photos : has
    loans ||--o{ payments : tracks
    loans ||--o{ renewals : extends
    loans }|--|| loan_interest_rules : uses
    pawn_items ||--o| auctions : placed_in
    staff ||--o{ loans : issues
    staff ||--o{ payments : processes
    roles ||--o{ staff : assigns
    roles ||--o{ permissions : has
```

### Table Definitions (PostgreSQL)

**`customers`**
- `id` (UUID, PK)
- `first_name` (VARCHAR)
- `last_name` (VARCHAR)
- `id_number` (VARCHAR, UNIQUE)
- `phone` (VARCHAR)
- `address` (TEXT)
- `created_at` (TIMESTAMP)

**`customer_documents`**
- `id` (UUID, PK)
- `customer_id` (UUID, FK -> customers.id)
- `document_type` (VARCHAR)
- `file_url` (VARCHAR)

**`pawn_items`**
- `id` (UUID, PK)
- `category` (VARCHAR)
- `description` (TEXT)
- `estimated_value` (DECIMAL)
- `status` (ENUM: 'PAWNED', 'RELEASED', 'FORFEITED', 'SOLD')
- `storage_location` (VARCHAR)

**`loans`**
- `id` (UUID, PK)
- `customer_id` (UUID, FK -> customers.id)
- `item_id` (UUID, FK -> pawn_items.id)
- `staff_id` (UUID, FK -> staff.id)
- `principal_amount` (DECIMAL)
- `issue_date` (DATE)
- `due_date` (DATE)
- `status` (ENUM: 'ACTIVE', 'SETTLED', 'DEFAULTED')

**`loan_interest_rules`**
- `id` (UUID, PK)
- `name` (VARCHAR)
- `monthly_rate` (DECIMAL)
- `penalty_rate_per_day` (DECIMAL)
- `grace_period_days` (INT)

**`payments`**
- `id` (UUID, PK)
- `loan_id` (UUID, FK -> loans.id)
- `staff_id` (UUID, FK -> staff.id)
- `amount` (DECIMAL)
- `payment_type` (ENUM: 'SETTLEMENT', 'PARTIAL', 'PENALTY', 'RENEWAL_FEE')
- `payment_date` (TIMESTAMP)

**`renewals`**
- `id` (UUID, PK)
- `loan_id` (UUID, FK -> loans.id)
- `old_due_date` (DATE)
- `new_due_date` (DATE)
- `amount_paid` (DECIMAL)
- `renewal_date` (TIMESTAMP)

**`staff` & `roles` & `permissions`**
- `staff`: `id` (PK), `role_id` (FK -> roles.id), `name`, `email`, `password_hash`
- `roles`: `id` (PK), `role_name`
- `permissions`: `id` (PK), `role_id` (FK), `resource`, `action`

**`auctions` & `auction_sales`**
- `auctions`: `id` (PK), `item_id` (FK), `start_price`, `auction_date`, `status`
- `auction_sales`: `id` (PK), `auction_id` (FK), `sold_price`, `buyer_details`, `sale_date`

**`audit_logs`**
- `id` (UUID, PK)
- `staff_id` (UUID, FK)
- `action` (VARCHAR)
- `table_name` (VARCHAR)
- `record_id` (UUID)
- `payload` (JSONB)
- `created_at` (TIMESTAMP)

---

## 5. Business Rules
- **Interest calculation method:** Monthly compound or flat percentage based on rules table. Fractional months maybe pro-rated daily.
- **Late payment penalties:** Fixed penalty fee per day applied immediately after due date + grace period.
- **Grace period:** Usually 7-14 days after `due_date` where standard interest applies before triggering 'late' state.
- **Renewal conditions:** Customer MUST pay at least the accumulated interest (and penalties) to roll over the principal to a new term.
- **Maximum LTV Ratio:** Shop lends maximum 70% of the estimated item value.
- **Item forfeiture rules:** If loan goes unpaid for 30 days past the due date and grace period, status changes to FORFEITED.
- **Auction rules:** Forfeited items are queued for auction. Excess funds above loan+interest may be returned to customer or retained based on local laws.
- **Payment allocation priority:** Payments automatically cover: Penalty → Interest → Principal.

---

## 6. Algorithms (Interest/Penalty)

### Pseudo-code & Formulas
```text
Variables:
P = Principal
R_monthly = Base Monthly Rate (e.g., 5%)
D_overdue = Days past due date
R_penalty = Penalty per day
Grace = Grace period days

1. Interest per month
Monthly_Interest = P * (R_monthly / 100)

2. Total payable amount (Active/On-Time)
Months_Active = Ceil( (CurrentDate - IssueDate) / 30 )
Total_Interest = Monthly_Interest * Months_Active
Payable = P + Total_Interest

3. Overdue Penalty
If CurrentDate > (DueDate + Grace):
    D_overdue = CurrentDate - DueDate
    Total_Penalty = D_overdue * R_penalty
Else:
    Total_Penalty = 0

4. Settlement Amount
Final_Settlement = P + Total_Interest + Total_Penalty

5. Renewal Recalculation
Required_Renewal_Payment = Total_Interest + Total_Penalty
New_Due_Date = CurrentDate + 30 days
New_Principal = P (Remains unchanged)
```

---

## 7. UI Screens
- **Login / 2FA:** Secure access portal.
- **Dashboard:** Metrics (Loans today, Revenue, Items pending forfeit).
- **Add Customer & Customer Profile:** Form + KYC doc uploader, history view.
- **Pawn Item Intake Form:** Capture item specs + upload photos.
- **Loan Issuing Form:** Pair Item + Customer + terms.
- **Loan List + Filters:** Datatable with sorting (Status, Date).
- **Loan Details Page:** View ledger for specific loan.
- **Payment Page:** Quick modal to accept cash/card for a loan.
- **Renewal Page:** Calculate renewal minimums and print new ticket.
- **Auction Management:** Stage items, record final sale prices.
- **Reports Page:** Date pickers and export to PDF/CSV.
- **User Management & Settings:** Add staff, configure interest rules, audit logs.

---

## 8. API Endpoints

### Authentication
- `POST /api/auth/login` (Returns JWT)
- `POST /api/auth/refresh` (Refreshes JWT token)

### Customers
- `POST /api/customers` (Create customer)
- `GET /api/customers/{id}` (Get details)

### Loans & Payments
- `POST /api/loans` (Issue loan)
- `GET /api/loans/{id}` (Get loan details + ledger)
- `POST /api/payments` (Settle or partial pay)
- `POST /api/renewals` (Process renewal)

### Items & Auctions
- `GET /api/items/forfeited` (List items to auction)
- `POST /api/auctions/sell` (Record an auction sale)

### Reports
- `GET /api/reports/daily?date=YYYY-MM-DD` 
- `GET /api/reports/overdue`

---

## 9. Reports + SQL Queries

### Daily Transactions Report
**Filters:** Date, Branch
```sql
SELECT payment_type, SUM(amount) as total_collected, COUNT(id) as transaction_count
FROM payments
WHERE DATE(payment_date) = '2023-10-01'
GROUP BY payment_type;
```

### Overdue Loans Report
**Filters:** Days Overdue
```sql
SELECT l.id, c.first_name, c.phone, l.principal_amount, l.due_date 
FROM loans l
JOIN customers c ON l.customer_id = c.id
WHERE l.status = 'ACTIVE' 
AND l.due_date < CURRENT_DATE - INTERVAL '14 days';
```

### Monthly Income Report (Interest Earned)
**Filters:** Month, Year
```sql
SELECT DATE_TRUNC('month', payment_date) AS month, SUM(amount) AS interest_revenue
FROM payments 
WHERE payment_type IN ('RENEWAL_FEE', 'SETTLEMENT') -- assuming portion of settlement is calculated
GROUP BY month;
```

---

## 10. Security & RBAC

- **Authentication:** JWT with Short Expiry + HttpOnly Cookie Refresh Tokens.
- **RBAC Matrix:**
  - `Admin`: Full access, settings, reporting, user management.
  - `Manager`: Approve high-value loans, manage auctions.
  - `Clerk`: Register customers, issue standard loans, accept payments.
- **Passwords:** Hashed using `bcrypt` (salt rounds: 12).
- **Injection:** Handled natively by PostgreSQL ORM/Query Builders (Prisma/TypeORM/Sequelize) via parameterized queries.
- **Audit Logs:** Middlewares intercept `PUT`/`POST`/`DELETE` calls and asynchronously write changes to `audit_logs`.

---

## 11. Development Roadmap

- **Step 1: Requirements + Use Cases:** Finalize this document, sign-off on business rules.
- **Step 2: Database Schema:** Provision PostgreSQL, run initial schema migrations.
- **Step 3: Backend API Build:** Setup Node.js/Express, JWT auth, connect to DB, build CRUD and transaction logic.
- **Step 4: Frontend UI Build:** Scaffold React/Tailwind, route setup, build forms with React Hook Form, connect to API.
- **Step 5: Testing:** Jest for unit logic (interest calculators), Supertest for API, Cypress for critical UI flows (Loan Issuance).
- **Step 6: Deployment:** Dockerize Node app and React build. Setup Github Actions. Deploy to AWS/DigitalOcean.
- **Step 7: Maintenance & Upgrades:** Monitor logs, perform routine DB backups.

---

## 12. Future Improvements (Optional/Advanced)
- **SMS/Email Reminders:** Integrate Twilio/SendGrid to auto-notify customers 3 days before due date.
- **QR Code integration:** Print QR on physical tickets; scan QR to instantly load loan on the Staff Dashboard.
- **Biometrics:** Customer fingerprint/facial recognition integration for ultra-fast, secure KYC and retrieval.
- **AI Price Estimation:** Integration with eBay/Marketplace APIs + OpenAI to suggest market value based on item photos/category.
- **Multi-Branch Capability:** Add `branch_id` to all core tables to support an evolving franchise model.
