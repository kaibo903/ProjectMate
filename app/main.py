from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.routers import auth, projects, tasks

app = FastAPI(title="ProjectMate API", version="1.0.0")

app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

app.include_router(auth.router, prefix="/api/v1/auth", tags=["auth"])
app.include_router(projects.router, prefix="/api/v1/projects", tags=["projects"])
app.include_router(tasks.router, prefix="/api/v1/tasks", tags=["tasks"])


# 設定 CORS (開發環境設定)
origins = [
    "http://localhost:5173", # Vite 預設 Port
    "http://127.0.0.1:5173",
    "http://localhost:5174", # Vite alternate
    "*" # 為了開發方便暫時全開
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Welcome to ProjectMate API!"}

@app.get("/health")
def health_check():
    return {"status": "ok"}
