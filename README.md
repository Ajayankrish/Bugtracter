# 🐞 BugTracker CI/CD Sandbox

Welcome to the **BugTracker CI/CD Sandbox**, a lightweight, production-ready Single-Page Application (SPA) designed to help developers learn how to build, containerize, test, and deploy applications using **Docker** and **GitHub Actions CI/CD**.

This project provides a fully-functional Bug Tracker featuring a sleek, glassmorphic dark-theme UI on the frontend, powered by a Node.js + Express REST API and a SQLite database.

---

## 🛠️ Technology Stack
- **Frontend**: Vanilla HTML5, CSS3 (Modern Glassmorphic styling, responsive layout, CSS variables), Vanilla ES6 JavaScript (Fetch API, DOM manipulation).
- **Backend**: Node.js, Express.js.
- **Database**: SQLite3 (persistent file storage for dev/prod, in-memory isolation for testing).
- **Testing**: Jest, Supertest.
- **Containerization**: Docker, Docker Compose.
- **CI/CD**: GitHub Actions.

---

## 🏗️ Project Architecture

```mermaid
graph TD
    User([User Browser]) -->|HTTP GET/POST/PATCH/DELETE| Express[Express.js Server]
    Express -->|Static Files| Frontend[HTML/CSS/JS Assets]
    Express -->|API Router| BugsRouter[routes/bugs.js]
    BugsRouter -->|DB Queries| DBHelper[database/db.js]
    DBHelper -->|Reads/Writes| SQLite[(SQLite3 Database)]
```

---

## 🚀 Local Setup Instructions

Follow these steps to run the application locally on your machine without Docker.

### Prerequisites
- [Node.js](https://nodejs.org/) (v18.x or v20.x recommended)
- NPM (comes pre-bundled with Node.js)

### Installation Steps
1. **Navigate to the workspace root**:
   ```bash
   cd bug-tracker
   ```
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Run the application**:
   - For production mode:
     ```bash
     npm start
     ```
   - The server will output:
     ```
     Connected to the SQLite database: d:\CI\database\bugs.db
     Bugs table initialized successfully.
     Bug Tracker Server is running on http://localhost:3000
     ```
4. **Access the Web UI**:
   Open your browser and navigate to [http://localhost:3000](http://localhost:3000).

---

## 🐳 Docker Deployment Instructions

Docker containerization packages the application along with its environment, ensuring it runs identically across different operating systems.

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running.

### Using Docker Compose (Recommended)
Docker Compose handles building the image and managing a persistent volume for the SQLite database.

1. **Build and start the containers**:
   ```bash
   docker-compose up --build
   ```
2. **Verify persistence**:
   The `docker-compose.yml` mounts a named volume `bug-tracker-db` to `/usr/src/app/database` inside the container. This ensures that even if you restart or destroy the container, your bugs data remains intact!
3. **Shutdown application**:
   ```bash
   docker-compose down
   ```

### Using Plain Docker commands
If you prefer not to use Compose:
1. **Build the Docker Image**:
   ```bash
   docker build -t bug-tracker .
   ```
2. **Run the container**:
   ```bash
   docker run -p 3000:3000 -v bug-data:/usr/src/app/database bug-tracker
   ```

---

## 🧪 Testing Strategy

Automated tests verify that modifications to backend endpoints don't break existing functionality. We use **Jest** and **Supertest** to test our API endpoints.

- **In-Memory Database**: During tests, the app sets `process.env.NODE_ENV = 'test'`. This tells `db.js` to initialize SQLite in `:memory:`, ensuring every test run starts with a completely blank database and runs in isolation without touching production files.
- **Endpoints Tested**:
  - `GET /api/bugs` (Initial load & count check)
  - `POST /api/bugs` (Successful creation & validation checks)
  - `PATCH /api/bugs/:id/close` (Resolving bugs & invalid ID 404 handler)
  - `DELETE /api/bugs/:id` (Deleting bugs & invalid ID 404 handler)

### Running Tests Locally
To execute the automated test suite, run:
```bash
npm test
```

---

## 🚀 GitHub Actions CI/CD Pipeline

The pipeline config file is located at [.github/workflows/ci.yml](file:///.github/workflows/ci.yml). It automates quality assurance by running the tests and a build verification check on every push and pull request.

```mermaid
graph LR
    Push[git push / pull request] --> Trigger[GitHub Actions Triggered]
    Trigger --> Checkout[1. Checkout Repository]
    Checkout --> Node[2. Install Node.js]
    Node --> Install[3. Install Dependencies npm ci]
    Install --> Test[4. Run Jest Tests npm test]
    Test -->|Fail| Fail([Pipeline Fails / Blocks Merge])
    Test -->|Pass| Build[5. Build Check npm run build]
    Build --> Success([Pipeline Passes])
```

### Key Workflow Steps
1. **Trigger**: Occurs automatically whenever code is pushed to `main`, `master`, or `dev` branches, or when a pull request is opened against them.
2. **Environment Set Up**: Spins up a clean Ubuntu virtual machine (`ubuntu-latest`) and initializes Node.js v20. It uses GitHub's cache action to speed up package installation between runs.
3. **Dependency Installation**: Runs `npm ci` (clean install), which locks dependencies to the exact versions in `package-lock.json`.
4. **Automated Testing**: Executes `npm test`. If any test fails, the process exits with an error code, causing the GitHub Action run to **fail**. In a team setting, this blocks pull requests from being merged.
5. **Build Verification**: Runs `npm run build` to confirm the application can compile/package correctly.
