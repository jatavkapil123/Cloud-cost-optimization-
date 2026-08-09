# AI Cloud Cost Detective

Multi-cloud cost analyzer for **Azure**, **AWS**, and **GCP** powered by OpenAI.

## Prerequisites

| Tool | Purpose |
|---|---|
| Python 3.10+ | Backend |
| Node.js 18+ | Frontend |
| Azure CLI (`az login`) | Azure scanning |
| AWS credentials configured | AWS scanning |
| GCP service account JSON | GCP scanning |
| OpenAI API key | AI analysis |
| PostgreSQL instance | Storage |

## Setup

### Backend

```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your credentials
uvicorn main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Environment Variables

See `backend/.env.example` for all required variables.

## Cloud-specific setup

**Azure** — run `az login` before starting the backend.

**AWS** — set `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION` in `.env`.

**GCP** — set `GCP_PROJECT_ID` and `GOOGLE_APPLICATION_CREDENTIALS` (path to service account JSON).
