# Nexus Leads: AI-Powered Discovery Engine

Nexus Leads is a professional-grade LinkedIn intelligence and lead discovery platform. Built with Next.js and Node.js, it leverages advanced AI to extract, analyze, and score leads from LinkedIn search results and posts.

## Core Features
- **Intelligent Discovery:** Support for both Keyword-based and Direct URL discovery segments.
- **AI Scoring:** Integrates with Google Gemini AI to analyze profile quality and lead relevance.
- **Automated Scheduling:** Built-in scheduler for daily lead discovery cycles.
- **Modern Dashboard:** A high-fidelity, dark-mode dashboard built with Tailwind CSS v4.
- **Live Monitoring:** Real-time server time tracking and discovery status monitoring.

## 🚀 Getting Started

### Prerequisites
- **Node.js**: v18 or newer.
- **PostgreSQL**: Hosted (Supabase recommended) or local.
- **Apify API Key**: Required for LinkedIn data extraction.
- **Gemini API Key**: Required for AI lead analysis.

### Installation

1. **Clone and Install Backend**
   ```bash
   cd backend
   npm install
   ```
   - Configure `.env` with `DATABASE_URL` and `GEMINI_API_KEY`.
   - Run `npm run dev` to start the Discovery Engine.

2. **Clone and Install Frontend**
   ```bash
   cd frontend
   npm install
   ```
   - Configure `.env` with `NEXT_PUBLIC_API_URL`.
   - Run `npm run dev` to start the Dashboard.

## 🛠️ Tech Stack
- **Frontend**: Next.js 15, React 19, Tailwind CSS v4, Lucide Icons.
- **Backend**: Node.js, Express, PostgreSQL, Prisma, node-cron.
- **Intelligence**: Google Gemini AI (Generative AI).
- **Extraction**: Apify (LinkedIn Post Actor).

## 📊 How it Works
1. **Define**: Save configuration segments by keyword or LinkedIn URL.
2. **Discover**: Trigger discovery manually or wait for the automated schedule.
3. **Analyze**: Use the integrated AI to index and score potential leads.
4. **Export**: Export high-value discoveries to CSV for your outreach stack.

---
*Developed for professional lead intelligence.*
