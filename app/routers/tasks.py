import os
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from typing import List
import uuid
import shutil
from app import database, models, schemas, auth

router = APIRouter()

# 確保上傳資料夾存在
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.get("/", response_model=List[schemas.TaskResponse])
def get_tasks(project_id: int, skip: int = 0, limit: int = 100, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_user)):
    tasks = db.query(models.Task).filter(models.Task.project_id == project_id).offset(skip).limit(limit).all()
    return tasks

@router.post("/", response_model=schemas.TaskResponse)
def create_task(task: schemas.TaskCreate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_user)):
    # 若前端沒指定 assignee_id，就預設指派給建立者
    if task.assignee_id is None:
        task.assignee_id = current_user.id
        
    db_task = models.Task(**task.model_dump())
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return db_task

@router.put("/{task_id}/status", response_model=schemas.TaskResponse)
def update_task_status(task_id: int, status_update: schemas.TaskUpdate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_user)):
    db_task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    if status_update.status:
        db_task.status = status_update.status
    if status_update.is_draft is not None:
        db_task.is_draft = status_update.is_draft
    
    db.commit()
    db.refresh(db_task)
    return db_task

@router.post("/{task_id}/upload", response_model=schemas.TaskAttachmentResponse)
async def upload_task_attachment(task_id: int, file: UploadFile = File(...), db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_user)):
    """支援手機拍照上傳的附件端點"""
    db_task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")

    # 產生不重複的檔名避免覆蓋
    unique_filename = f"{uuid.uuid4()}_{file.filename}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # 將紀錄存入資料庫
    attachment = models.TaskAttachment(
        task_id=task_id,
        file_name=file.filename,
        file_path=f"/{UPLOAD_DIR}/{unique_filename}" # 前端存取的相對 URL
    )
    db.add(attachment)
    db.commit()
    db.refresh(attachment)

    return attachment
