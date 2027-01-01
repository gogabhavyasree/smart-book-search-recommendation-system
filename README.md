
# Smart Book Search and Recommendation System

> **Discover Smarter. Read Better. Learn More.**

**Live Website:** https://smart-book-search-recommendation-system.onrender.com

An AI-powered university digital library discovery platform built with **React**, **Tailwind CSS**, **FastAPI**, **PostgreSQL**, **WebSockets**, and **Google Gemini LLM**.

> **Discover Smarter. Read Better. Learn More.**

An AI-powered university digital library discovery platform built with **React**, **Tailwind CSS**, **FastAPI**, **PostgreSQL**, **WebSockets**, and **Google Gemini LLM**. Designed with a classic academic library interface (`#1E3557` Navy, `#527C78` Teal, `#FFFFFF` White, `#B79555` Gold), the system helps students and faculty find textbooks by intent, match course syllabi unit-by-unit, locate physical racks via QR codes, track live campus readers, and consult an AI Library Assistant grounded in real PostgreSQL inventory.

---

## Screenshots

### 1. University Sign In & Authentication
College email domain validation, password visibility toggle, Remember Me, Forgot Password, Sign Up with 6-digit OTP verification demo, and one-click demo student login.

![Sign In Page](docs/screenshots/01-signin.png)

### 2. University Library Dashboard
Enlarged library bookshelf welcome banner with natural-language search, live catalog statistics (`Total Books`, `Available Books`, `Books Viewed`, `My Saved Books`), real-time `LIVE Users` WebSocket indicator in the top navbar, and `Popular Books`.

![Library Dashboard](docs/screenshots/02-dashboard.png)

### 3. Smart Semantic Book Search
Natural-language and keyword search across 34 curated university textbooks with concept matching, suggestions, persisted search history, category/author/rating/availability filters, and sorting.

![Smart Search Books](docs/screenshots/03-search-books.png)

### 4. AI Recommendations
Explainable book recommendations grouped by **Recommended for You**, **Reading Interests**, **Department**, **Similar Books**, and **Trending Books**.

![AI Recommendations](docs/screenshots/04-ai-recommendations.png)

### 5. Syllabus Matcher
Upload a syllabus PDF/TXT or load preset university syllabi (`CS301`, `AI402`, `IT204`) to map unit-wise topics to matching library textbooks with match percentages and live availability.

![Syllabus Matcher](docs/screenshots/05-syllabus-matcher.png)

### 6. QR Shelf Finder & Visual Floor Layout
Search by title, enter a physical Book ID (`LIB-DSA-101`), generate scannable SVG QR tags, simulate QR scanning, and view the highlighted Block, Rack, and Shelf on the floor map.

![QR Shelf Finder](docs/screenshots/06-qr-shelf-finder.png)

### 7. AI Library Assistant (Google Gemini + PostgreSQL Grounding)
Multi-turn conversational assistant powered by Google Gemini (`gemini-3.5-flash-lite`) using live PostgreSQL catalog, inventory, and shelf records—with inline book cards, **View Details**, **Add to Reading List**, and persisted conversation history.

![AI Library Assistant](docs/screenshots/07-ai-assistant.png)

### 8. My Reading List
Track saved books across `Want to Read`, `Currently Reading`, and `Completed` states with PostgreSQL persistence and category filtering.

![Reading List](docs/screenshots/08-reading-list.png)

### 9. My Profile (with Photo Crop, Zoom & Reposition)
Editable academic profile with JPG/JPEG/PNG/WEBP profile photo upload (`<= 5 MB`), interactive drag-to-reposition, zoom, canvas cropping, replace, and remove photo controls.

![My Profile](docs/screenshots/09-my-profile.png)

### 10. Settings
Seven dedicated sections: **Account Settings**, **Notifications**, **Reading Preferences**, **Privacy & Security** (live sessions & Logout from All Devices), **AI Assistant Settings**, **Appearance** (Light/Dark theme, font size, compact sidebar), and **About & Support**.

![Settings](docs/screenshots/10-settings.png)

---

## Technology Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS v4, React Router DOM, Lucide React, `qrcode`
- **Backend:** Python 3.11, FastAPI, SQLAlchemy 2.0, Pydantic v2, Alembic, `uvicorn`, `httpx`
- **Database:** PostgreSQL 16 (`users`, `books`, `book_inventory`, `shelf_locations`, `reading_list`, `chat_sessions`, `chat_messages`, `active_user_sessions`)
- **Real-Time & Auth:** FastAPI WebSockets (`WS /api/ws/live-users`), `bcrypt` password hashing, HS256 JWT with `token_version` revocation
- **AI / LLM:** Google Gemini API (`gemini-3.5-flash-lite`) grounded in PostgreSQL catalog records

---

## Project Structure

```text
Book Recommendation system/
├── backend/
│   ├── alembic/                  # Database migrations (0001 -> 0005)
│   ├── app/
│   │   ├── models/               # SQLAlchemy ORM models
│   │   ├── routes/               # Auth, Books, Shelf Finder, Recommendations, Reading List, Dashboard, Chat, Live Users
│   │   ├── schemas/              # Pydantic request/response schemas
│   │   ├── services/             # Search, Recommendations, Gemini LLM service, WebSocket Live Users Manager
│   │   ├── utils/                # JWT & bcrypt security helpers
│   │   ├── config.py             # Environment settings
│   │   ├── database.py           # SQLAlchemy engine & session
│   │   ├── main.py               # FastAPI app & background presence timeout loop
│   │   └── seed.py               # Seeds 34 academic books + demo student account
│   ├── .env.example
│   └── requirements.txt
├── docs/
│   └── screenshots/              # Application UI screenshots
├── src/
│   ├── assets/                   # Library hero banner
│   ├── components/               # Layout (Sidebar, Top Navbar, LIVE Users dropdown), BookCard, AuthShell, QrCodeSvg
│   ├── config/                   # Configurable college email domains & academic metadata
│   ├── context/                  # LibraryContext (Auth, Catalog, Reading List, Stats)
│   ├── data/                     # Sample syllabus presets & fallback catalog
│   ├── hooks/                    # useLiveUsers WebSocket hook
│   ├── pages/                    # SignIn, SignUp, OTP, ForgotPassword, Dashboard, Search, Recommendations, Syllabus, QR, Chat, ReadingList, BookDetails, Profile, Settings
│   ├── services/                 # REST API client (src/services/api.js)
│   └── utils/                    # Cover generator, semantic matcher, settings persistence
├── .env.example
├── package.json
└── README.md
```

---

## Local Setup & Running

### 1. Prerequisites
- **Node.js** 18+
- **Python** 3.10+ (or `uv`)
- **PostgreSQL** 14+

### 2. Backend Setup (`FastAPI + PostgreSQL`)
```bash
# Create the PostgreSQL database
createdb smart_library_db

# Set up Python environment & install dependencies
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
# Edit backend/.env with your DATABASE_URL, SECRET_KEY, and GEMINI_API_KEY

# Run database migrations and seed 34 books + demo user
alembic upgrade head
python -m app.seed

# Start FastAPI server
uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload
```
- **Swagger API Docs:** http://127.0.0.1:8001/docs

### 3. Frontend Setup (`React + Vite`)
```bash
# From project root
npm install
cp .env.example .env
# Ensure VITE_API_URL=http://127.0.0.1:8001/api in .env

npm run dev -- --port 5175
```
- **Frontend App:** http://localhost:5175/

### 4. Demo Credentials
- **Email:** `alex.morgan@university.edu`
- **Password:** `Library@2026`

*(Or click **Auto-Fill Demo** on the Sign In screen, or register a new college email through the 6-digit OTP Demo flow.)*

---

## Key API Endpoints

| Method & Path | Purpose |
| :--- | :--- |
| `POST /api/auth/register` | Register student/faculty account (JWT) |
| `POST /api/auth/login` | Sign in and receive JWT |
| `POST /api/auth/logout` | Terminate active WebSocket session |
| `POST /api/auth/logout-all` | Invalidate tokens & sessions across all devices |
| `POST /api/auth/change-password` | Update password with current password check |
| `GET /api/auth/sessions` | List active authenticated sessions |
| `PUT /api/users/profile` | Update user profile & reading interests |
| `POST / DELETE /api/users/profile/photo` | Upload or remove user profile photo (`<= 5 MB`) |
| `GET /api/books` | Search & filter catalog (`q`, `category`, `author`, `min_rating`, `availability`, `sort`) |
| `GET /api/books/{book_id}` & `/availability` | Book details & copy availability |
| `GET /api/shelf-finder` | Locate floor, block, rack, shelf & QR tag |
| `GET /api/recommendations` & `/books/{id}/similar` | Explainable & similar book recommendations |
| `GET / POST / PATCH / DELETE /api/reading-list` | Manage user Reading List in PostgreSQL |
| `GET /api/dashboard/stats` | Retrieve live dashboard counters |
| `POST / GET / DELETE /api/chat` & `/chat/history` | Google Gemini AI Library Assistant & PostgreSQL chat history |
| `WS /api/ws/live-users` | Real-time active authenticated users stream with heartbeat & timeout |

---

## Author

- **GitHub:** [gogabhavyasree](https://github.com/gogabhavyasree)
