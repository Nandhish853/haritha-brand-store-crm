# HARITHA ENTERPRISES — Brand Store Visitor Management & Sales Follow-up CRM

An enterprise-grade, full-stack Brand Store Visitor Management and Sales Follow-up CRM system engineered specifically for **HARITHA ENTERPRISES** luxury home appliance retail showrooms. Designed with executive aesthetic standards derived from Google Stitch (*Timeless Executive Craft*), the system streamlines public customer registrations via WhatsApp, salesperson pipeline management, multi-product requirements, and multi-branch administrative reporting across Bengaluru.

---

## 🏢 Supported Store Branches

1. **Whitefield Branch** (`BLR-WF`) — ITPL Main Rd, Whitefield, Bengaluru
2. **Battarahalli Branch** (`BLR-BH`) — Old Madras Rd, Battarahalli, KR Puram, Bengaluru
3. **Basavanagudi Branch** (`BLR-BG`) — Gandhi Bazaar Main Rd, Basavanagudi, Bengaluru

---

## 🌟 The Three Separate Core Experiences

### 1. Customer Visitor Form (Public Access — Stage 1)
* **URL**: `http://localhost:3000/visitor-form`
* **Direct Access via WhatsApp**: Customers receive a personalized link (`/visitor-form?ref=[salesperson_username]`) or blank form link.
* **Section A — Customer Details**:
  * Date (auto-populated)
  * Customer Name & 10-Digit Mobile Number (Required)
  * Alternate Number & Email Address
  * Site Address & Billing Address (with "Same as Site Address" 1-click toggle)
  * Architect / Interior Designer, Kitchen Vendor, Builder / Project Name
* **Section B — Purchase Timeline & Contact Preferences**:
  * Expected Purchase Timeline (*Immediate, 15 Days, 1 Month, 3 Months, Later*)
  * Preferred Mode of Contact (*Call, WhatsApp, Email*)
* **Privacy & Security**: Customers **never** see internal sales notes, sales rep credentials, estimated values, follow-up logs, or admin controls.
* **Confirmation**: Generates a standardized, unique Reference ID (`VST-YYYY-XXXXX`) upon submission.

### 2. Salesperson Module (Private Dashboard — Stage 2)
* **Login URL**: `http://localhost:3000/salesperson/login`
* **Dashboard URL**: `http://localhost:3000/salesperson/dashboard`
* **Features**:
  * **WhatsApp Form Sharing**: 1-click button generates a pre-formatted message with a personalized referral token link (`https://wa.me/` and "Copy Link" options).
  * **New Submissions Queue**: Highlights incoming Stage 1 public submissions awaiting completion.
  * **Two-Stage Workflow Completion**:
    * **Multi-Product Grid**: Add unlimited product rows with Category dropdown, Model Number / Requirement, and independent PDI, Installation, and Demo Call numbers.
    * **Custom Budgeting**: Supports both predefined range dropdowns and custom manual budget entry with notes.
    * **Quotation Management**: Record quotation status, quotation number, amount, date, and terms.
    * **Follow-up Pipeline**: Log Follow-up 1 and Follow-up 2 dates and outcomes, schedule next follow-up dates, and update sales pipeline status (*New, Contacted, Consultation Scheduled, Quotation Shared, Negotiation, Converted, Lost, On Hold*).
  * **Strict Role Boundaries**: Salespeople are isolated to their own assigned records and cannot access administrative settings, other reps' clients, or global company metrics.

### 3. Administrator Module (Command & Control)
* **Login URL**: `http://localhost:3000/login`
* **Dashboard URL**: `http://localhost:3000/admin/dashboard`
* **Features**:
  * **Store-Wide Telemetry**: Real-time KPI cards for total visits, active leads, today's follow-ups, overdue follow-ups, converted sales, and total estimated pipeline value.
  * **Salesperson Management**: Create new sales representatives, assign usernames and initial passwords, assign store branches, edit details, activate/deactivate accounts, and reset passwords.
  * **Branch Management**: View traffic and performance across Whitefield, Battarahalli, and Basavanagudi branches.
  * **Master Customer Directory**: 360-degree timeline view of every customer's visit history, product interests, and follow-up activities.
  * **Excel (.XLSX) Export Engine**: Export publication-ready, styled workbooks (with company navy headers, currency formatting, and totals) filtered by date range, branch, salesperson, product category, and status.

---

## ⚡ Technology Stack

- **Framework**: Next.js 14 (App Router) with TypeScript
- **Styling**: Tailwind CSS, Google Fonts (*Newsreader*, *Inter*, *JetBrains Mono*)
- **Icons**: Lucide React Icons
- **Database & ORM**: SQLite (zero-install Windows local running) / PostgreSQL (Docker Compose included), Prisma ORM
- **Authentication**: JWT HTTP-Only Cookies, BCrypt Password Hashing, Server-Side Route Guard Middleware
- **Analytics & Visualizations**: Recharts interactive time-series & breakdown charts
- **Reporting Engine**: ExcelJS for styled XLSX workbooks with headers, currency formats, and totals
- **Testing**: Automated integration and 15-point specification test suite

---

## 🚀 Quick Start for Windows (One-Click Setup)

The project includes pre-configured Windows batch files for effortless local deployment:

### Step 1: Install Dependencies & Database
Double-click `install.bat` (or run in Command Prompt):
```cmd
install.bat
```
*Verifies Node.js installation, installs npm packages, generates Prisma client, and initializes the local database with default stores and sample datasets.*

### Step 2: Launch the Application
Double-click `start.bat`:
```cmd
start.bat
```
*Verifies Prisma client, starts dev server on `http://localhost:3000`, and opens your default browser.*

### Step 3: Stop the Server
When you want to shut down the server, double-click:
```cmd
stop.bat
```
*Gracefully finds and terminates any process running on port 3000.*

---

## 👤 Default System Credentials (Sample Seed Data)

| Role | Username | Password | Assigned Branch | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Administrator** | `admin` | `AdminPassword123!` | All Branches | Store General Manager / Full Admin |
| **Sales Representative** | `rajesh.s` | `Sales123!` | Whitefield (`BLR-WF`) | Senior Sales Executive |
| **Sales Representative** | `priya.n` | `Sales123!` | Whitefield (`BLR-WF`) | Appliance Consultant |
| **Sales Representative** | `vikram.r` | `Sales123!` | Battarahalli (`BLR-BH`) | Senior Sales Specialist |
| **Sales Representative** | `sneha.r` | `Sales123!` | Basavanagudi (`BLR-BG`) | In-Store Consultant |

> [!NOTE]
> When logged in, any user can change their password at any time via the "Change Password" modal in the navigation.

---

## 🧪 Automated Testing & Verification

Run the built-in test suites:

```cmd
npm test
```
*Runs the 25-point unit and regression suite covering database relations, JWT authentication, role boundaries, and batch scripts.*

```cmd
node scripts/test-complete-e2e.js
```
*Runs the 15-point end-to-end specification test suite covering admin login, rep creation, WhatsApp link generation, Stage 1 submission, Stage 2 multi-product completion, follow-up tracking, Excel export, and isolation boundaries.*

---

## 🔧 Windows Troubleshooting

- **Port 3000 in use**: Run `stop.bat` to terminate any hanging process on port 3000, then run `start.bat`.
- **Node.js not recognized**: Install Node.js 18+ from [nodejs.org](https://nodejs.org/) and ensure "Add to PATH" is checked.
- **Lockout Reset**: If locked out due to multiple failed login attempts, click the red "Reset Lockout Timer Now" button on the login screen or wait 60 seconds.

---

© 2026 Haritha Enterprises. Engineered for Windows Enterprise Deployment.
