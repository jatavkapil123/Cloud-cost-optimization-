import json
import asyncio
from fastapi import FastAPI, Depends, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db, init_db, User, Analysis, Optimization
from auth import hash_password, verify_password, create_token, get_current_user
import analyzer
from cloud import azure_scanner, aws_scanner, gcp_scanner

app = FastAPI(title="AI Cloud Cost Detective")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    init_db()


# ── Auth ──────────────────────────────────────────────────────────────────────

class AuthBody(BaseModel):
    email: str
    password: str


@app.post("/auth/signup")
def signup(body: AuthBody, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == body.email).first():
        raise HTTPException(400, "Email already registered")
    user = User(email=body.email, hashed_password=hash_password(body.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"token": create_token(user.id)}


@app.post("/auth/login")
def login(body: AuthBody, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body.email).first()
    if not user or not verify_password(body.password, user.hashed_password):
        raise HTTPException(401, "Invalid credentials")
    return {"token": create_token(user.id)}


# ── Analysis history ──────────────────────────────────────────────────────────

@app.get("/analyses")
def list_analyses(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(Analysis).filter(Analysis.user_id == user.id).order_by(Analysis.created_at.desc()).all()
    return [
        {"id": r.id, "cloud": r.cloud, "scope": r.resource_group, "created_at": str(r.created_at)}
        for r in rows
    ]


@app.get("/analyses/{analysis_id}")
def get_analysis(analysis_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = db.query(Analysis).filter(Analysis.id == analysis_id, Analysis.user_id == user.id).first()
    if not row:
        raise HTTPException(404, "Not found")
    return {"cloud": row.cloud, "scope": row.resource_group, "findings": json.loads(row.result)}


# ── Optimization history ──────────────────────────────────────────────────────

@app.get("/optimizations")
def list_optimizations(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(Optimization).filter(Optimization.user_id == user.id).order_by(Optimization.created_at.desc()).all()
    return [
        {"id": r.id, "cloud": r.cloud, "scope": r.scope, "created_at": str(r.created_at)}
        for r in rows
    ]


@app.get("/optimizations/{opt_id}")
def get_optimization(opt_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = db.query(Optimization).filter(Optimization.id == opt_id, Optimization.user_id == user.id).first()
    if not row:
        raise HTTPException(404, "Not found")
    return {"cloud": row.cloud, "scope": row.scope, "plan": json.loads(row.plan)}


# ── WebSocket scan ────────────────────────────────────────────────────────────

@app.websocket("/ws/scan")
async def ws_scan(websocket: WebSocket, db: Session = Depends(get_db)):
    await websocket.accept()
    try:
        data = await websocket.receive_json()
        token = data.get("token")
        cloud = data.get("cloud")       # azure | aws | gcp
        scope = data.get("scope")       # resource group / region / project

        # validate token
        import jwt, os
        payload = jwt.decode(token, os.getenv("JWT_SECRET", "changeme"), algorithms=["HS256"])
        user = db.query(User).filter(User.id == int(payload["sub"])).first()
        if not user:
            await websocket.send_json({"error": "Unauthorized"})
            return

        await websocket.send_json({"step": "scanning", "message": f"Scanning {cloud} resources in {scope}..."})
        await asyncio.sleep(0)

        loop = asyncio.get_event_loop()

        if cloud == "azure":
            resources = await loop.run_in_executor(None, azure_scanner.scan, scope)
        elif cloud == "aws":
            resources = await loop.run_in_executor(None, aws_scanner.scan, scope)
        elif cloud == "gcp":
            resources = await loop.run_in_executor(None, gcp_scanner.scan, scope)
        else:
            await websocket.send_json({"error": f"Unknown cloud: {cloud}"})
            return

        await websocket.send_json({"step": "analyzing", "message": f"Found {len(resources)} resources. Running AI analysis..."})
        await asyncio.sleep(0)

        findings = await loop.run_in_executor(None, analyzer.analyze, resources, cloud)

        # persist
        row = Analysis(user_id=user.id, cloud=cloud, resource_group=scope, result=json.dumps(findings))
        db.add(row)
        db.commit()
        db.refresh(row)

        await websocket.send_json({"step": "done", "analysis_id": row.id, "findings": findings})

    except WebSocketDisconnect:
        pass
    except Exception as e:
        await websocket.send_json({"error": str(e)})


# ── WebSocket optimize ────────────────────────────────────────────────────────

@app.websocket("/ws/optimize")
async def ws_optimize(websocket: WebSocket, db: Session = Depends(get_db)):
    await websocket.accept()
    try:
        data = await websocket.receive_json()
        token = data.get("token")
        cloud = data.get("cloud")
        scope = data.get("scope")

        import jwt, os
        payload = jwt.decode(token, os.getenv("JWT_SECRET", "changeme"), algorithms=["HS256"])
        user = db.query(User).filter(User.id == int(payload["sub"])).first()
        if not user:
            await websocket.send_json({"error": "Unauthorized"})
            return

        await websocket.send_json({"step": "scanning", "message": f"Scanning {cloud} resources in {scope}..."})
        await asyncio.sleep(0)

        loop = asyncio.get_event_loop()

        if cloud == "azure":
            resources = await loop.run_in_executor(None, azure_scanner.scan, scope)
        elif cloud == "aws":
            resources = await loop.run_in_executor(None, aws_scanner.scan, scope)
        elif cloud == "gcp":
            resources = await loop.run_in_executor(None, gcp_scanner.scan, scope)
        else:
            await websocket.send_json({"error": f"Unknown cloud: {cloud}"})
            return

        await websocket.send_json({"step": "optimizing", "message": f"Analyzing {len(resources)} resources for cost optimizations..."})
        await asyncio.sleep(0)

        plan = await loop.run_in_executor(None, analyzer.optimize, resources, cloud)

        # persist
        row = Optimization(user_id=user.id, cloud=cloud, scope=scope, plan=json.dumps(plan))
        db.add(row)
        db.commit()
        db.refresh(row)

        await websocket.send_json({"step": "done", "optimization_id": row.id, "plan": plan})

    except WebSocketDisconnect:
        pass
    except Exception as e:
        await websocket.send_json({"error": str(e)})
