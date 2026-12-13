# Incident & Bug Triage Tracker

A full-stack MERN (MongoDB, Express.js, React.js, Node.js) web application built for engineering teams to log, prioritize, filter, and resolve production bugs and service incidents.

---

## Features & Functionality

- **Real-Time Summary Metrics:** Displays live counts for Total, Open, Critical, and Resolved incidents (`GET /api/incidents/stats`).
- **Incident Reporting with Validation:** Create new incident tickets with client-side and server-side validation for `title`, `description`, `serviceName`, `severity` (`Low`, `Medium`, `High`, `Critical`), and `assignee`.
- **Search & Multi-Criteria Filtering:** Filter incidents dynamically by status (`Open`, `In Progress`, `Resolved`), severity level, or keyword search across title, description, and service name.
- **Lifecycle & Resolution Workflow:** Update incident status with enforced business logic requiring `resolutionNotes` before an incident can be marked `Resolved`.
- **Delete & Error Handling:** Clean deletion of duplicate/invalid records, centralized Express error handling (including invalid MongoDB `ObjectId` casting), and user-friendly UI feedback banners.

---

## Screenshots

### Incident Triage Dashboard
![Incident Triage Dashboard](screenshots/dashboard.png)

### AI Development with CodeZero (Code0)
![CodeZero AI Assistant](screenshots/code0.png)

 ---

## Tech Stack

- **Frontend:** React.js (Vite), Axios, Lucide React Icons, Custom Responsive CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas with Mongoose ODM
- **Testing:** Node.js Test Runner (`node --test`) & Supertest
- **AI Development Tool:** Frigga Cloud **CodeZero (`frigga.code0`)** VS Code Extension

---

## Application Architecture

```text
Incident_triage_tracker/
├── backend/
│   ├── src/
│   │   ├── config/db.js               # MongoDB Atlas connection handler
│   │   ├── models/Incident.js         # Mongoose schema & enum/required validations
│   │   ├── controllers/               # CRUD, stats aggregation & business rules
│   │   ├── routes/incidentRoutes.js   # REST API route definitions
│   │   ├── middleware/errorHandler.js # Centralized validation & CastError handling
│   │   └── app.js                     # Express middleware & route mounting
│   ├── tests/                         # Automated API integration tests
│   ├── .env.example                   # Environment variable template
│   └── server.js                      # Application entry point (Port 5000)
├── frontend/
│   ├── src/
│   │   ├── api/                       # Axios API client service
│   │   ├── components/                # Summary cards, IncidentForm, FilterBar, IncidentCard
│   │   ├── App.jsx                    # Main dashboard state & workflows
│   │   └── index.css                  # Responsive dashboard styling
│   └── package.json
└── README.md
```

**Request Flow:** `React UI (Port 5173)` ➔ `Axios Service Layer` ➔ `Express REST API (Port 5000)` ➔ `Mongoose Validation` ➔ `MongoDB Atlas`

---

## Setup & Installation Instructions

### Prerequisites
- Node.js (v20+)
- MongoDB Atlas account (or local MongoDB instance)

### 1. Clone the Repository
```bash
git clone https://github.com
cd Incident_triage_tracker
```

### 2. Backend Setup
```bash
cd backend
npm install
```
Create a `.env` file inside `backend/` (refer to `backend/.env.example`):
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
```

---

## Running the Application

1. **Start the Backend Server** (from `backend/`):
   ```bash
   node server.js
   ```
   *Runs on `http://localhost:5000`*

2. **Start the React Frontend** (from `frontend/`):
   ```bash
   npm run dev
   ```
   *Runs on `http://localhost:5173`*

3. **Run Backend Integration Tests** (from `backend/`):
   ```bash
   npm test
   ```

---

## AI Development Experience (CodeZero / Code0)

Throughout development, I used the **Frigga Cloud CodeZero (`frigga.code0`)** VS Code extension via OpenRouter across four key engineering tasks:

### 1. Backend Architecture & REST API Scaffolding (Planned Mode)
- **How Code0 Helped:** Generated the modular Express backend (`config/db.js`, `models/Incident.js`, `controllers`, `routes`, and centralized `errorHandler.js`) with Mongoose schema validation and status-transition rules.
- **What I Independently Verified:** Verified environment variable loading in `server.js`, configured `.gitignore` to ensure `backend/.env` credentials were never committed, and tested all endpoints against MongoDB Atlas.
- **Final Outcome:** A structured, clean REST API supporting CRUD operations, query filtering, and summary statistics.

### 2. React Dashboard Component Generation (Context-Aware Chat)
- **How Code0 Helped:** Inspected `backend/src/routes/incidentRoutes.js` and `Incident.js` first so the React frontend (`App.jsx`, `IncidentForm`, `IncidentCard`) matched exact backend field names and response shapes.
- **What I Independently Verified:** Tested all four user workflows end-to-end in the browser—creating incidents, validating empty submissions, filtering by severity/status, resolving incidents with required `resolutionNotes`, and deleting records.
- **Final Outcome:** A responsive, single-page incident triage dashboard with real-time summary metrics and status banners.

### 3. Automated API Integration Testing (`Test Writer` Specialist)
- **How Code0 Helped:** Used Code0's built-in **Test Writer** agent to generate integration tests in `backend/tests/` covering `GET /api/incidents`, `POST` validation errors (`400`), `PATCH` resolution-note enforcement, and `DELETE` flows.
- **What I Independently Verified:** Executed the test suite locally and confirmed assertions matched the actual HTTP status codes and JSON payloads returned by Express.
- **Final Outcome:** Repeatable automated tests verifying core API behavior and error responses.

### 4. Security & Edge-Case Audit (`Security Reviewer` Specialist)
- **How Code0 Helped:** Used Code0's **Security Reviewer** agent to audit both `backend/` and `frontend/src/` for secret exposure, XSS risks, and mass-assignment vulnerabilities.
- **What I Independently Verified:** Confirmed `backend/.env` is ignored by Git, React safely escapes rendered incident strings, and `PATCH /api/incidents/:id` uses an explicit field allowlist with `runValidators: true`.
- **Final Outcome:** Hardened API update logic and verified zero leaked secrets in the repository.

---

## Known Limitations & Future Improvements

- **Authentication & RBAC:** Currently designed as an internal single-team workspace without JWT login or role-based permissions to keep focus on core triage workflows.
- **Pagination:** `GET /api/incidents` returns all matching documents; server-side cursor/page pagination would be added for large datasets (>1,000 incidents).
- **Real-Time WebSockets:** Stats and lists refresh on user actions; Socket.io could be added for multi-user live updates.