# NexPath — AI-Powered Career Intelligence Platform

NexPath is an all-in-one career guidance and preparation platform engineered with a modern microservices architecture. It is designed for students and early-career individuals to help them discover their strengths, choose the right career path, build step-by-step personalized learning roadmaps, track daily coding progress, find universities, and audit their resumes.

---

## Key Features & Real Use Cases

### 1. 🎯 AI Career Quiz
- **Use Case**: Students unsure of which domain to pursue take an 8-question assessment evaluating preferences, working styles, analytical aptitude, and impact goals.
- **Under the Hood**: Answers are mathematically scored across 8 distinct career paths (*Software Developer, UI/UX Designer, Data Scientist, Product Manager, Doctor / Medical, Business Analyst, Graphic Designer, Research Scientist*). The top career match and match percentage are computed, and Google Gemini generates a concise 2-sentence personalized insight tailored to Indian entrance exams and key skills. Quiz results (`careerMatch`, `careerMatchPct`, `quizCompleted`) are automatically persisted to the student's profile.

### 2. 🗺️ AI-Generated Roadmap
- **Use Case**: Once a career target is identified, students need a clear, structured curriculum to transition from novice to job-ready.
- **Under the Hood**: Google Gemini (`gemini-3.8-flash` with graceful fallbacks and comprehensive built-in templates) generates a multi-phase learning plan divided into practical steps with recommended learning resources. Students can tick off steps as they complete them (`PATCH /roadmaps/:id/step`), and their overall roadmap progress is dynamically tracked and displayed on the Dashboard overview.

### 3. 📊 LeetCode Live Tracker
- **Use Case**: Students practicing data structures and algorithms need real-time accountability and visibility over their problem-solving consistency.
- **Under the Hood**: Connects to the student's LeetCode username and queries LeetCode's public GraphQL API (`https://leetcode.com/graphql`). Displays total solved count, easy/medium/hard breakdown, global ranking, current active streaks, submission history, and an interactive submission calendar heatmap.

### 4. 🏛️ College Finder
- **Use Case**: Researching higher education options in India and worldwide for specific degrees and universities.
- **Under the Hood**: Live search across universities by keyword and country (defaults to India). Integrates with the Hipolabs Universities API with a resilient timeout and SerpAPI for enriched college details. If external APIs fail or are unreachable, it automatically falls back to an offline curated dataset of top Indian engineering institutions (IIT Delhi, IIT Bombay, NIT Trichy, BITS Pilani, VIT Vellore, DTU, Chitkara University, Thapar Institute, PEC, IIIT Hyderabad).

### 5. 📄 100% Private Client-Side Resume Analyzer
- **Use Case**: Auditing resumes for ATS (Applicant Tracking System) readability before applying for internships and campus placements.
- **Under the Hood**: Runs entirely client-side in the user's browser using `pdfjs-dist`. Resumes are never transmitted to any backend server. It inspects section completeness (Contact Info, Education, Experience, Projects, Skills), quantifies active action verbs, checks keyword densities, and provides instant actionable tips to improve scoring.

### 6. 🌐 3D Interactive Career Tree
- **Use Case**: Visualizing career evolution, cross-domain pivots, and related skill clusters in an engaging, spatial format.
- **Under the Hood**: Interactive 3D visualization built with Three.js and React Three Fiber, allowing students to explore career branches, sub-disciplines, and trajectories in three-dimensional space.

---

## Architecture Overview

NexPath is built as an independent, decoupled microservices suite communicating via an API Gateway.

```
                              ┌─────────────────────────┐
                              │     Vite / React UI     │
                              │     (Port 3000)         │
                              └────────────┬────────────┘
                                           │  HTTP / REST
                                           ▼
                              ┌─────────────────────────┐
                              │       API Gateway       │
                              │       (Port 4000)       │
                              └────────────┬────────────┘
                                           │
         ┌──────────────────┬──────────────┼──────────────┬──────────────────┐
         │                  │              │              │                  │
         ▼                  ▼              ▼              ▼                  ▼
┌────────────────┐ ┌────────────────┐ ┌─────────┐ ┌────────────────┐ ┌────────────────┐
│  Auth Service  │ │ Career Service │ │LeetCode │ │ College Service│ │ Roadmap Service│
│  (Port 4001)   │ │  (Port 4002)   │ │ (4003)  │ │  (Port 4004)   │ │  (Port 4005)   │
└────────┬───────┘ └────────┬───────┘ └────┬────┘ └────────┬───────┘ └────────┬───────┘
         │                  │              │               │                  │
         └──────────────────┴──────────────┼───────────────┴──────────────────┘
                                           ▼
                              ┌─────────────────────────┐
                              │  MongoDB Atlas Cluster  │
                              │   (Dedicated DBs/svc)   │
                              └─────────────────────────┘
```

### Microservices Breakdown

1. **API Gateway (`services/api-gateway`, Port `4000`)**:
   - Single reverse-proxy entry point for all frontend requests.
   - Built with Express, `express-http-proxy`, `cors`, `helmet`, and `morgan`.
   - Validates JWT tokens on protected routes (`/api/profile`, `/api/career`, `/api/leetcode`, `/api/roadmap`) using token verification middleware, attaching `x-user-id` to upstream requests.
   - Applies global and authentication-specific rate limiting (`express-rate-limit`).

2. **Auth Service (`services/auth-service`, Port `4001`)**:
   - Manages user registration, bcrypt password hashing, login, access tokens (15m), and refresh tokens (7d) via secure httpOnly cookies.
   - Manages profile read/update operations and persists career quiz results to the user document.
   - Database: MongoDB Atlas (`nexpath-auth`).

3. **Career Service (`services/career-service`, Port `4002`)**:
   - Provides static career quiz questions and computes option weighting logic against 8 career paths.
   - Integrates with the Google GenAI SDK (`@google/genai`) to generate personalized 2-sentence career advice based on quiz outcomes.
   - Database: MongoDB Atlas (`nexpath-career`).

4. **LeetCode Service (`services/leetcode-service`, Port `4003`)**:
   - Fetches and transforms live LeetCode stats via GraphQL queries to `https://leetcode.com/graphql`.
   - Returns solved counts, submission calendar activity, difficulty distributions, and recent problem history.
   - Database: MongoDB Atlas (`nexpath-leetcode`).

5. **College Service (`services/college-service`, Port `4004`)**:
   - Manages college and university search, querying Hipolabs University API and SerpAPI for external ranking data.
   - Provides a resilient offline fallback for high-traffic engineering colleges in India.
   - Database: MongoDB Atlas (`nexpath-colleges`).

6. **Roadmap Service (`services/roadmap-service`, Port `4005`)**:
   - Generates personalized, step-by-step technical roadmaps with Google Gemini (`gemini-3.8-flash` with model fallbacks).
   - Supplies built-in curriculum templates for major technology and design roles.
   - Stores user roadmaps, updates step completion status, and calculates progress.
   - Database: MongoDB Atlas (`nexpath-roadmaps`).

---

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Lucide React, Three.js, React Three Fiber (`@react-three/fiber`, `@react-three/drei`), Zustand, React Router DOM, React Hot Toast, PDF.js (`pdfjs-dist`).
- **Backend Microservices**: Node.js, Express, Mongoose, Axios, JSONWebToken, Bcrypt.js, Express Validator, Express HTTP Proxy, Express Rate Limit.
- **AI & Integrations**: Google GenAI SDK (`@google/genai`) with Gemini models, LeetCode Public GraphQL API, Hipolabs Universities API, SerpAPI.
- **Databases**: MongoDB Atlas (Cloud Cluster with dedicated databases per service).
- **Containerization & Orchestration**: Docker, Docker Compose.

---

## Environment Variables

Create a `.env` file in the project root (reference [.env.example](file:///c:/Users/DELL/Downloads/nexpath/nexpath/.env.example)).

| Variable | Description |
| :--- | :--- |
| `MONGODB_USER` | MongoDB Atlas cluster username |
| `MONGODB_PASSWORD` | MongoDB Atlas cluster password |
| `MONGODB_HOST` | MongoDB Atlas cluster hostname (e.g., `cluster0.xxxx.mongodb.net`) |
| `JWT_SECRET` | Secret key for signing short-lived access tokens |
| `JWT_REFRESH_SECRET` | Secret key for signing long-lived refresh tokens |
| `GEMINI_API_KEY` | Google Gemini API key for career insights and roadmap generation |
| `SERPAPI_KEY` | (Optional) SerpAPI key for enriched college metadata |
| `FRONTEND_URL` | Allowed frontend origin for CORS (e.g., `http://localhost:3000`) |
| `VITE_API_URL` | Base API Gateway endpoint consumed by the frontend client |

---

## Running Locally

### Option 1: Native (Node.js & Concurrently)

**Prerequisites**: Node.js 18+ and npm installed.

1. Clone the repository and configure your environment variables:
   ```bash
   cp .env.example .env
   # Edit .env with your MongoDB Atlas and Gemini API credentials
   ```

2. Install dependencies across root, all services, and frontend:
   ```bash
   npm run install:all
   ```

3. Start all microservices and the Vite frontend concurrently:
   ```bash
   npm run dev
   ```

The applications will boot at:
- **Frontend**: [http://localhost:3000](http://localhost:3000)
- **API Gateway**: [http://localhost:4000](http://localhost:4000)
- **Auth Service**: `http://localhost:4001`
- **Career Service**: `http://localhost:4002`
- **LeetCode Service**: `http://localhost:4003`
- **College Service**: `http://localhost:4004`
- **Roadmap Service**: `http://localhost:4005`

---

### Option 2: Docker Compose

**Prerequisites**: Docker Desktop or Docker Engine installed.

Build images and run all services in unified Docker containers:
```bash
docker compose up --build
```

To stop containers:
```bash
docker compose down
```

---

## Deployment Layout

- **Frontend**: Deployed to **Vercel** as a static single-page application built with Vite (`frontend/dist`), with client-side SPA route rewrites configured via `vercel.json`.
- **Backend Microservices**: Deployed to **Render** using the unified infrastructure-as-code blueprint ([render.yaml](file:///c:/Users/DELL/Downloads/nexpath/nexpath/render.yaml)), deploying `nexpath-gateway`, `nexpath-auth`, `nexpath-career`, `nexpath-leetcode`, `nexpath-college`, and `nexpath-roadmap` as independent web services connected to MongoDB Atlas.

---

## Future Scope

- **Email Notifications & Progress Digests**: Automated weekly email summaries detailing roadmap milestones achieved, upcoming coding streak goals, and recommended colleges.
- **Deep College Insights**: Expansion of college search to include verified NIRF rankings, historic cutoff trends, annual tuition fees, and placement metrics.
- **AI-Powered Deep Resume Feedback**: Upgrading the resume scanner with Gemini-driven contextual analysis for bullet rewrites, industry keyword alignment, and role-tailored ATS optimization.
