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
    npm run build
    npm run preview

## Environment Variables

| Variable | Description |
|---|---|
| VITE_API_URL | DevDesk API base URL |

Only public configuration should be exposed through Vite environment variables. Never store secrets or private credentials in frontend environment variables.

## Backend

The frontend communicates with the DevDesk API hosted on AWS:

https://941177b597.execute-api.us-east-2.amazonaws.com

## License

This project is currently published for portfolio and demonstration purposes.
