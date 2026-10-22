# Zuup Code

Zuup Code is a free online code editor and compiler for learning, experimentation, and quick prototyping. It lets users write, run, and share code directly in the browser without installing a local toolchain.

## Features

- Run code in the browser with real execution support
- Multi-language editing experience for Python, JavaScript, TypeScript, Java, C, C++, Go, Rust, and more
- GitHub sync for saving and tracking project work
- Shareable code links for read-only viewing
- Secure login flow through the Zuup authentication gateway
- Modern React + Vite + Tailwind frontend

## Tech Stack

- React 18
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui
- Supabase
- React Router
- Vitest

## Repository Structure

```text
.
├── api/                  # API-related project files
├── docs/                 # Documentation and project notes
├── functions/            # Serverless/function code
├── public/               # Static assets
├── src/                  # React application source
│   ├── components/       # Reusable UI components
│   ├── content/          # Marketing and site content
│   ├── contexts/         # React context providers
│   ├── lib/              # Shared utilities and language definitions
│   ├── pages/            # App pages and routes
│   └── ...
├── supabase/             # Supabase configuration and SQL
├── .env.example          # Example environment variables
├── components.json       # shadcn/ui configuration
├── package.json          # Scripts and dependencies
├── tailwind.config.ts    # Tailwind config
├── vite.config.ts        # Vite config
├── vitest.config.ts      # Vitest config
├── README.md             # Project documentation
├── vercel.json           # Vercel deployment config
└── .gitignore            # Git ignore rules
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Install dependencies

```bash
git clone https://github.com/Jagrit0711/zuup-code.git
cd zuup-code
npm install
```

### Environment variables

Copy the example environment file before running the app:

```bash
cp .env.example .env
```

The default values in `.env.example` are:

```env
VITE_SUPABASE_URL=https://auth.zuup.dev
VITE_SUPABASE_ANON_KEY=zuup_gateway_secret
VITE_ZUUP_AUTH_URL=https://auth.zuup.dev
```

### Run locally

```bash
npm run dev
```

The app will typically run at:

```text
http://localhost:5173
```

## Available Scripts

```bash
npm run dev        # Start the Vite development server
npm run build      # Build the production bundle
npm run preview    # Preview the production build locally
npm run lint       # Run ESLint checks
npm run test       # Run Vitest tests
```

## Production Build

```bash
npm run build
```

This generates the production output in the `dist/` directory.

## Deployment

This project is set up for deployment as a frontend app, with Vercel configuration included.

Typical deployment flow:

1. Push the repository to GitHub
2. Import the repo into Vercel
3. Add required environment variables from `.env.example`
4. Deploy the app

## Contributing

Contributions are welcome. If you want to improve the project:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Open a pull request with a clear description

## Contact

- Website: https://zuup.dev
- GitHub: https://github.com/Jagrit0711
- Email: hello@zuup.dev
