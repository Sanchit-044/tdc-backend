# TDC Matchmaker — Backend API

Node.js / Express REST API for the TDC internal matchmaking dashboard.

---

## Folder Structure

```
backend/
├── src/
│   ├── app.js                  # Express app (middleware, routes)
│   ├── server.js               # Entry point — boot + pool load
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── customer.controller.js
│   │   ├── match.controller.js
│   │   ├── note.controller.js
│   │   └── dashboard.controller.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── customer.routes.js
│   │   ├── match.routes.js
│   │   ├── note.routes.js
│   │   └── dashboard.routes.js
│   ├── services/
│   │   ├── auth.service.js       # JWT + bcrypt
│   │   ├── customer.service.js   # Customer CRUD + stats
│   │   ├── matching.service.js   # Core matching algorithm
│   │   ├── ai.service.js         # Anthropic Claude integration
│   │   ├── note.service.js       # Notes CRUD
│   │   └── sentMatch.service.js  # Send-match history
│   ├── middleware/
│   │   ├── auth.middleware.js    # JWT verification + role guards
│   │   ├── error.middleware.js   # Global error handler
│   │   └── validate.middleware.js
│   ├── data/
│   │   ├── store.js              # In-memory store (matchmakers, customers, notes)
│   │   └── profiles.json         # ← Place your 100 profiles here
│   └── utils/
│       └── profilePool.js        # Profile JSON loader + validator
├── tests/
│   ├── api.test.js               # Integration tests (supertest)
│   └── matching.test.js          # Unit tests for matching algorithm
├── .env.example
├── .gitignore
└── package.json
```

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Copy env file and fill in your values
cp .env.example .env

# 3. Place your 100 dummy profiles at:
#    src/data/profiles.json
#    (Array of profile objects — see schema below)

# 4. Start dev server
npm run dev

# 5. Run tests
npm test
```

---

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `5000` | Server port |
| `JWT_SECRET` | Yes (prod) | fallback string | Sign/verify JWTs |
| `JWT_EXPIRES_IN` | No | `8h` | Token lifespan |
| `FRONTEND_URL` | No | `http://localhost:3000` | CORS origin |
| `ANTHROPIC_API_KEY` | No | — | Enables AI features |

---

## Sample Credentials

| Role | Username | Password |
|---|---|---|
| Matchmaker | `priya.sharma` | `TDC@2024` |
| Matchmaker | `rahul.verma` | `TDC@2024` |
| Admin | `admin` | `Admin@123` |

---

## API Reference

### Auth
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/login` | ❌ | Login, returns JWT |
| GET | `/api/auth/me` | ✅ | Current matchmaker profile |

### Customers
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/customers` | ✅ | List (filtered by role). Query: `status`, `gender`, `search` |
| GET | `/api/customers/:id` | ✅ | Full customer detail |
| POST | `/api/customers` | ✅ | Create customer |
| PUT | `/api/customers/:id` | ✅ | Update customer |
| PATCH | `/api/customers/:id/status` | ✅ | Update status only |
| GET | `/api/customers/:id/profile-feedback` | ✅ | AI profile improvement tips |
| DELETE | `/api/customers/:id` | Admin | Delete customer |

**Customer statuses:** `new` · `active_search` · `matches_sent` · `on_hold` · `success` · `inactive`

### Matches
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/matches/:customerId` | ✅ | Get ranked matches. Query: `limit`, `ai=true` |
| POST | `/api/matches/:customerId/send` | ✅ | Send a match. Body: `{ profileId, generateIntro }` |
| GET | `/api/matches/:customerId/sent` | ✅ | Sent match history |
| PATCH | `/api/matches/sent/:id/status` | ✅ | Update sent match status |
| POST | `/api/matches/:customerId/icebreaker` | ✅ | AI icebreaker question |

### Notes
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/notes/:customerId` | ✅ | List notes |
| POST | `/api/notes/:customerId` | ✅ | Add note. Body: `{ type, title, body, followUpDate }` |
| PUT | `/api/notes/entry/:id` | ✅ | Edit note |
| DELETE | `/api/notes/entry/:id` | ✅ | Delete note |

**Note types:** `call` · `meeting` · `email` · `observation` · `general`

### Dashboard
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/dashboard/stats` | ✅ | Aggregate stats |
| GET | `/api/dashboard/activity` | ✅ | Recent activity feed |

---

## profiles.json Schema

Place at `src/data/profiles.json`. Required fields per profile:

```json
{
  "id": "prof_001",
  "gender": "female",
  "firstName": "Priya",
  "lastName": "Sharma",
  "dateOfBirth": "1995-03-12",
  "city": "Mumbai",
  "country": "India",
  "height": 162,
  "religion": "Hindu",
  "caste": "Brahmin",
  "income": 1200000,
  "wantKids": "yes",
  "openToRelocate": "yes",
  "openToPets": "maybe",
  "dietaryPreference": "vegetarian",
  "smokingHabits": "never",
  "drinkingHabits": "occasionally",
  "hobbies": ["Reading", "Yoga"],
  "undergraduateCollege": "Delhi University",
  "degree": "B.Com",
  "currentCompany": "HDFC Bank",
  "designation": "Assistant Manager",
  "maritalStatus": "never_married",
  "aboutMe": "..."
}
```

---

## Matching Algorithm

### Male Customers (Traditional Matrix)
Weights: age gap (15%) · kids alignment (15%) · religion/caste (15%) · income ratio (10%) · relocation (10%) · lifestyle (10%) · education (10%) · height (5%) · pets (5%) · hobbies (5%)

Key rules:
- Partner should be younger (0–5 yr gap is ideal)
- Partner should be shorter
- Partner income ≤ customer income is preferred
- Kids preference mismatch (yes vs no) = hard filter out

### Female Customers (Modern Matrix)
Weights: kids (15%) · education (13%) · relocation (12%) · lifestyle (12%) · religion/caste (12%) · age (10%) · income (8%) · pets (5%) · hobbies (10%) · height (3%)

Key rules:
- Partner slightly older preferred (0–5 yrs)
- Partner income higher preferred
- Shared values (relocation, kids, lifestyle) weighted higher
- Hobby overlap boosts score

### Score Bands
| Score | Label |
|---|---|
| 85–100 | ⭐ Exceptional Match |
| 70–84 | 🌟 High Potential Match |
| 55–69 | 👍 Good Match |
| 40–54 | 🤝 Possible Match |
| < 40 | Filtered out |

---

## AI Features (Anthropic Claude)

All AI features are **optional** — they activate only when `ANTHROPIC_API_KEY` is set.

| Feature | Trigger | Description |
|---|---|---|
| Match intro email | `POST /send` with `generateIntro: true` | Personalised email from matchmaker to client introducing a match |
| Compatibility summary | `GET /matches?ai=true` | 2–3 sentence natural language explanation for top 5 matches |
| Icebreaker | `POST /icebreaker` | Fun conversation starter based on shared hobbies/city |
| Profile feedback | `GET /profile-feedback` | 3 bullet tips to improve a client's profile |