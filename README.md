# DevDesk Frontend

Modern incident management platform built with React, TypeScript and Vite.

DevDesk provides an interface for managing incidents, monitoring operational activity and visualizing application metrics.

## Features

- User authentication and registration.
- Protected and public routes.
- JWT-based authentication with cookie-based sessions.
- API communication using Axios.
- Dashboard with operational metrics and charts.
- Incident listing and management.
- Reusable UI components.

## Tech Stack

- React 19
- TypeScript
- Vite
- Tailwind CSS 4
- React Router
- Axios
- Recharts
- Lucide React

## Requirements

- Node.js
- npm

## Getting Started

Clone the repository:

    git clone https://github.com/NFernandez01/devdesk-frontend.git
    cd devdesk-frontend

Install dependencies:

    npm install

Create your environment file:

    Copy-Item .env.example .env

Configure VITE_API_URL in .env:

    VITE_API_URL=https://941177b597.execute-api.us-east-2.amazonaws.com

Start the development server:

    npm run dev

## Production Build

    npm run lint
    npm test
    npm run build
    npm run preview

## Environment Variables

| Variable | Description |
|---|---|
| VITE_API_URL | DevDesk API base URL |

Only public configuration should be exposed through Vite environment variables. Never store secrets or private credentials in frontend environment variables.

## Security Headers

`vercel.json` sends these headers on every response:

| Header | Purpose |
|---|---|
| `Content-Security-Policy` | Only scripts, styles and fonts from this site run or load; network requests can go only to this site and the DevDesk API. Blocks most injected (XSS) scripts and data exfiltration. |
| `X-Frame-Options: DENY` and `frame-ancestors 'none'` | The app cannot be embedded in another site (clickjacking). |
| `X-Content-Type-Options: nosniff` | Browsers use the declared file type instead of guessing it. |
| `Referrer-Policy: strict-origin-when-cross-origin` | Other sites receive only the origin, never full URLs. |
| `Permissions-Policy` | Disables camera, microphone, geolocation, payment and USB. |
| `Cross-Origin-Opener-Policy: same-origin` | Pages opened from other sites cannot control this window. |

**If `VITE_API_URL` changes, update `connect-src` in `vercel.json` too**, or every API request will be blocked. Adding an external script, font, image or analytics service also requires adding its domain to the policy.

The policy does not allow `'unsafe-inline'`: do not add inline `<script>` or `<style>` tags. React's `style` prop is fine.

## Backend

The frontend communicates with the DevDesk API hosted on AWS:

https://941177b597.execute-api.us-east-2.amazonaws.com

## License

This project is currently published for portfolio and demonstration purposes.
