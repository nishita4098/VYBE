# VYBE – Event Ticket Booking Platform

## About the Project

VYBE is an event discovery and ticket booking platform where users can explore events, find experiences based on their interests, and book tickets easily.

The main idea behind VYBE is to make discovering and booking events simple and convenient. It also provides an admin dashboard to manage events and track booking activity.

I developed this project as part of my software development assessment, focusing on functionality, user experience, proper validation, and code quality.

## Features

### User Features
- User registration and login.
- Browse and discover upcoming events.
- Search events and filter them by category.
- View event details and ticket pricing.
- Book tickets and receive booking confirmation.
- Cancel bookings.
- View booking history, upcoming events, and past events.
- Save favourite events.
- Set preferences for personalized event recommendations.

### Admin Features
- Admin dashboard with event and booking analytics.
- Create, edit, and delete events.
- Manage event details, pricing, and available seats.
- View booking and sales information.
- Track event performance.

### Additional Features
- Input validation and error handling.
- Booking quantity and seat availability checks.
- Automatic seat restoration after cancellation.
- Personalized event discovery.
- Responsive and user-friendly interface.

## Technology Stack

| Area | Technology |
|---|---|
| Frontend | React, TypeScript |
| Styling | Tailwind CSS |
| Frontend Build Tool | Vite |
| Backend | Node.js, Express.js |
| Language | TypeScript |
| Database | SQLite |
| Database Library | better-sqlite3 |
| Authentication | JWT |
| Testing | Vitest, Supertest |
| Code Quality | ESLint |

## Project Structure

```text
VYBE/
│
├── client/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── ...
│
├── server/
│   ├── src/
│   ├── tests/
│   ├── package.json
│   └── ...
│
├── docs/
│   ├── screenshots/
│   └── ...
│
├── prompts/
│   └── README.md
│
└── README.md
```

## Getting Started

### Prerequisites

Make sure you have installed:
- Node.js (Node.js 22 LTS is the recommended version).
- npm.
- Git (if cloning the repository).

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd vybe
```

### 2. Set Up the Backend

```bash
cd server
npm install
```

For PowerShell, configure the environment variables:

```powershell
$env:JWT_SECRET="change-me"
$env:ADMIN_EMAILS="admin@vybe.test"
```

Start the backend:

```bash
npm start
```

The backend will run at:

`http://localhost:4000`

### 3. Set Up the Frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

The frontend will be available at:

`http://localhost:5173`

Open this address in your browser to use VYBE.

## Admin Access

To access the admin dashboard during local testing, use the email configured in the `ADMIN_EMAILS` environment variable.

Example:

```text
admin@vybe.test
```

The admin email must be configured before starting the backend.

## Running Tests

### Backend Tests

```bash
cd server
npm test
```

### Frontend Tests

```bash
cd client
npm test
```

## Code Quality Checks

The following commands can be used to check the project.

### Backend

```bash
cd server
npm run typecheck
npm run lint
```

### Frontend

```bash
cd client
npm run lint
npx tsc --noEmit
npm run build
```

## Testing Results

The following checks were completed locally during project verification:

| Check | Result |
|---|---|
| Backend automated tests | 26/26 passed |
| Frontend automated tests | 7/7 passed |
| Backend statement coverage | 98.24% |
| Backend line coverage | 100% |
| Backend TypeScript check | Passed |
| Backend linting | No errors reported |
| Frontend TypeScript check | Passed |
| Frontend linting | No errors reported |
| Frontend production build | Successful |

Manual testing was also performed for registration, login, event discovery, ticket booking, cancellation, saved events, recommendations, admin access, event management, analytics, booking history, and invalid input handling.

## AI Usage

AI tools were used as supporting tools during development for planning, implementation assistance, debugging, code review, and improving the user interface.

The development process involved reviewing suggestions, making changes, and testing the application locally.

Original AI session records are documented separately in the `prompts/` folder.

## Future Improvements

Some areas that can be explored further include:
- Integration of a real payment gateway.
- Email notifications for booking confirmations.
- More advanced event recommendation logic.
- Additional analytics and reporting features.
- Further accessibility and performance improvements.

## Conclusion

Building VYBE helped me understand how different parts of a full-stack application work together. From authentication and event management to ticket booking, database operations, and testing, I got practical experience in developing and improving a complete application.

The project also helped me understand the importance of validating inputs, handling edge cases, testing functionality, and improving the user experience.

---
