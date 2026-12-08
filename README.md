# Setu

Full-stack foundation with a React + Vite frontend and a Node + Express + MongoDB + Socket.io backend.

## Project Structure

```text
setu/
├── backend/    # Express (ES modules), Mongoose, Socket.io
├── frontend/   # React, Vite, Tailwind CSS
└── package.json
```

## Setup

### Prerequisites

- Node.js v20+
- npm

### 1. Install Dependencies

```bash
npm install
npm --prefix frontend install
npm --prefix backend install
```

### 2. Configure Environment Variables

Copy the example environment files and fill in your values:

```bash
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
```

### 3. Run in Development

Start both the backend (`http://localhost:5000`) and frontend (`http://localhost:5173`) together:

```bash
npm run dev
```

### 4. Build, Lint, and Test

```bash
npm run build
npm test
npm --prefix frontend run lint
npm --prefix backend run lint
```
