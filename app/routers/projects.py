from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from typing import List
import pandas as pd
import io
from app import database, models, schemas, auth

router = APIRouter()

@router.get("/", response_model=List[schemas.ProjectResponse])
def read_projects(skip: int = 0, limit: int = 100, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_user)):
    # 簡單取得所有專案
    projects = db.query(models.Project).offset(skip).limit(limit).all()
    return projects

@router.post("/", response_model=schemas.ProjectResponse)
def create_project(project: schemas.ProjectCreate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_project = models.Project(**project.model_dump(), owner_id=current_user.id)
    db.add(db_project)
    db.commit()
    db.refresh(db_project)
    return db_project

@router.post("/{project_id}/contractors", response_model=schemas.ContractorResponse)
def create_contractor_for_project(project_id: int, contractor: schemas.ContractorCreate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_item = models.Contractor(**contractor.model_dump(), project_id=project_id)
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@router.post("/{project_id}/wbs_items", response_model=schemas.WBSItemResponse)
def create_wbs_item_for_project(project_id: int, item: schemas.WBSItemCreate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_item = models.WBSItem(**item.model_dump(), project_id=project_id)
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@router.post("/{project_id}/work_items", response_model=schemas.WorkItemResponse)
def create_work_item_for_project(project_id: int, item: schemas.WorkItemCreate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_item = models.WorkItem(**item.model_dump(), project_id=project_id)
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@router.post("/{project_id}/object_types", response_model=schemas.ObjectTypeResponse)
def create_object_type_for_project(project_id: int, item: schemas.ObjectTypeCreate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_item = models.ObjectType(**item.model_dump(), project_id=project_id)
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@router.post("/{project_id}/building_objects", response_model=schemas.BuildingObjectResponse)
def create_building_object_for_project(project_id: int, item: schemas.BuildingObjectCreate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_item = models.BuildingObject(**item.model_dump(), project_id=project_id)
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@router.post("/{project_id}/building_objects/batch_import")
async def batch_import_building_objects(
    project_id: int, 
    file: UploadFile = File(...), 
    db: Session = Depends(database.get_db), 
    current_user: models.User = Depends(auth.get_current_manager)
):
    """
    批次匯入物件資料 (CSV)
    支援欄位: object_type_id, name, floor
    """
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are supported")

    content = await file.read()
    try:
        # 讀取 CSV
        df = pd.read_csv(io.StringIO(content.decode('utf-8')))
        
        # 尋找必備欄位
        if not all(col in df.columns for col in ['object_type_id', 'name']):
            raise ValueError("CSV missing required columns: object_type_id, name")

        imported_count = 0
        for _, row in df.iterrows():
            item = models.BuildingObject(
                project_id=project_id,
                object_type_id=int(row['object_type_id']),
                name=str(row['name']),
                floor=str(row['floor']) if 'floor' in row and not pd.isna(row['floor']) else None
            )
            db.add(item)
            imported_count += 1
            
        db.commit()
        return {"message": f"Successfully imported {imported_count} building objects."}
        
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Error processing CSV: {str(e)}")

@router.post("/{project_id}/defects", response_model=schemas.DefectResponse)
def create_defect_for_project(project_id: int, item: schemas.DefectCreate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_user)):
    # Any user (including engineer) can technically create a defect if allowed, 
    # but based on requirements, let's allow any logged-in user report a defect for a task.
    # Validate task belongs to project
    db_task = db.query(models.Task).filter(models.Task.id == item.task_id, models.Task.project_id == project_id).first()
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found in this project")
        
    db_item = models.Defect(**item.model_dump(), project_id=project_id)
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@router.get("/{project_id}/defects", response_model=List[schemas.DefectResponse])
def get_defects_for_project(project_id: int, skip: int = 0, limit: int = 100, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_user)):
    defects = db.query(models.Defect).filter(models.Defect.project_id == project_id).offset(skip).limit(limit).all()
    return defects

@router.put("/defects/{defect_id}/status", response_model=schemas.DefectResponse)
def update_defect_status(defect_id: int, update_data: schemas.DefectUpdate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_user)):
    db_defect = db.query(models.Defect).filter(models.Defect.id == defect_id).first()
    if not db_defect:
        raise HTTPException(status_code=404, detail="Defect not found")
        
    if update_data.status:
        db_defect.status = update_data.status
    if update_data.description:
        db_defect.description = update_data.description
        
    db.commit()
    db.refresh(db_defect)
    return db_defect

@router.post("/{project_id}/members", response_model=schemas.ProjectMemberResponse)
def add_project_member(project_id: int, member: schemas.ProjectMemberCreate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    # 檢查 user_id 是否存在
    db_user = db.query(models.User).filter(models.User.id == member.user_id).first()
    if not db_user:
         raise HTTPException(status_code=404, detail="User not found")
         
    # 檢查是否已加入
    existing = db.query(models.ProjectMember).filter(models.ProjectMember.project_id == project_id, models.ProjectMember.user_id == member.user_id).first()
    if existing:
         raise HTTPException(status_code=400, detail="User is already a member of this project")
         
    db_item = models.ProjectMember(**member.model_dump(), project_id=project_id)
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@router.post("/{project_id}/forms", response_model=schemas.ProjectFormResponse)
def create_project_form(project_id: int, form: schemas.ProjectFormCreate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    # Create the form first
    db_form = models.ProjectForm(name=form.name, description=form.description, project_id=project_id)
    db.add(db_form)
    db.commit()
    db.refresh(db_form)
    
    # Create associated form items if provided
    items = []
    if form.items:
        for item in form.items:
            db_item = models.ProjectFormItem(**item.model_dump(), form_id=db_form.id)
            db.add(db_item)
            items.append(db_item)
        db.commit()
        
    db.refresh(db_form)
    return db_form

@router.post("/forms/{form_id}/items", response_model=schemas.ProjectFormItemResponse)
def create_project_form_item(form_id: int, item: schemas.ProjectFormItemCreate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_form = db.query(models.ProjectForm).filter(models.ProjectForm.id == form_id).first()
    if not db_form:
        raise HTTPException(status_code=404, detail="ProjectForm not found")
        
    db_item = models.ProjectFormItem(**item.model_dump(), form_id=form_id)
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@router.delete("/{project_id}/wbs_items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_wbs_item(project_id: int, item_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_item = db.query(models.WBSItem).filter(models.WBSItem.id == item_id, models.WBSItem.project_id == project_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Item not found")
    db.delete(db_item)
    db.commit()

@router.delete("/{project_id}/work_items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_work_item(project_id: int, item_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_item = db.query(models.WorkItem).filter(models.WorkItem.id == item_id, models.WorkItem.project_id == project_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Item not found")
    db.delete(db_item)
    db.commit()

@router.delete("/{project_id}/contractors/{contractor_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_contractor(project_id: int, contractor_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_item = db.query(models.Contractor).filter(models.Contractor.id == contractor_id, models.Contractor.project_id == project_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Contractor not found")
    db.delete(db_item)
    db.commit()

@router.delete("/{project_id}/object_types/{type_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_object_type(project_id: int, type_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_item = db.query(models.ObjectType).filter(models.ObjectType.id == type_id, models.ObjectType.project_id == project_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="ObjectType not found")
    db.delete(db_item)
    db.commit()

@router.delete("/{project_id}/building_objects/{object_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_building_object(project_id: int, object_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_item = db.query(models.BuildingObject).filter(models.BuildingObject.id == object_id, models.BuildingObject.project_id == project_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="BuildingObject not found")
    db.delete(db_item)
    db.commit()

@router.delete("/{project_id}/members/{member_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project_member(project_id: int, member_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_item = db.query(models.ProjectMember).filter(models.ProjectMember.id == member_id, models.ProjectMember.project_id == project_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="ProjectMember not found")
    db.delete(db_item)
    db.commit()

@router.delete("/{project_id}/forms/{form_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project_form(project_id: int, form_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_form = db.query(models.ProjectForm).filter(models.ProjectForm.id == form_id, models.ProjectForm.project_id == project_id).first()
    if not db_form:
        raise HTTPException(status_code=404, detail="ProjectForm not found")
    db.delete(db_form) # This will cascade delete form items because of cascade="all, delete-orphan" in models.py
    db.commit()

@router.put("/{project_id}/wbs_items/{item_id}", response_model=schemas.WBSItemResponse)
def update_wbs_item(project_id: int, item_id: int, update_data: schemas.WBSItemUpdate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_item = db.query(models.WBSItem).filter(models.WBSItem.id == item_id, models.WBSItem.project_id == project_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    update_dict = update_data.model_dump(exclude_unset=True)
    for k, v in update_dict.items():
        setattr(db_item, k, v)
        
    db.commit()
    db.refresh(db_item)
    return db_item

@router.put("/{project_id}/work_items/{item_id}", response_model=schemas.WorkItemResponse)
def update_work_item(project_id: int, item_id: int, update_data: schemas.WorkItemUpdate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_item = db.query(models.WorkItem).filter(models.WorkItem.id == item_id, models.WorkItem.project_id == project_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Item not found")
        
    update_dict = update_data.model_dump(exclude_unset=True)
    for k, v in update_dict.items():
        setattr(db_item, k, v)
        
    db.commit()
    db.refresh(db_item)
    return db_item

@router.put("/{project_id}/contractors/{contractor_id}", response_model=schemas.ContractorResponse)
def update_contractor(project_id: int, contractor_id: int, update_data: schemas.ContractorUpdate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_item = db.query(models.Contractor).filter(models.Contractor.id == contractor_id, models.Contractor.project_id == project_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Contractor not found")
        
    update_dict = update_data.model_dump(exclude_unset=True)
    for k, v in update_dict.items():
        setattr(db_item, k, v)
        
    db.commit()
    db.refresh(db_item)
    return db_item

@router.put("/{project_id}/object_types/{type_id}", response_model=schemas.ObjectTypeResponse)
def update_object_type(project_id: int, type_id: int, update_data: schemas.ObjectTypeUpdate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_item = db.query(models.ObjectType).filter(models.ObjectType.id == type_id, models.ObjectType.project_id == project_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="ObjectType not found")
        
    update_dict = update_data.model_dump(exclude_unset=True)
    for k, v in update_dict.items():
        setattr(db_item, k, v)
        
    db.commit()
    db.refresh(db_item)
    return db_item

@router.put("/{project_id}/building_objects/{object_id}", response_model=schemas.BuildingObjectResponse)
def update_building_object(project_id: int, object_id: int, update_data: schemas.BuildingObjectUpdate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_item = db.query(models.BuildingObject).filter(models.BuildingObject.id == object_id, models.BuildingObject.project_id == project_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="BuildingObject not found")
        
    update_dict = update_data.model_dump(exclude_unset=True)
    for k, v in update_dict.items():
        setattr(db_item, k, v)
        
    db.commit()
    db.refresh(db_item)
    return db_item

@router.put("/{project_id}/members/{member_id}", response_model=schemas.ProjectMemberResponse)
def update_project_member(project_id: int, member_id: int, update_data: schemas.ProjectMemberUpdate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_item = db.query(models.ProjectMember).filter(models.ProjectMember.id == member_id, models.ProjectMember.project_id == project_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="ProjectMember not found")
        
    update_dict = update_data.model_dump(exclude_unset=True)
    for k, v in update_dict.items():
        setattr(db_item, k, v)
        
    db.commit()
    db.refresh(db_item)
    return db_item

@router.put("/{project_id}/forms/{form_id}", response_model=schemas.ProjectFormResponse)
def update_project_form(project_id: int, form_id: int, update_data: schemas.ProjectFormUpdate, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_manager)):
    db_form = db.query(models.ProjectForm).filter(models.ProjectForm.id == form_id, models.ProjectForm.project_id == project_id).first()
    if not db_form:
        raise HTTPException(status_code=404, detail="ProjectForm not found")
        
    update_dict = update_data.model_dump(exclude_unset=True)
    for k, v in update_dict.items():
        setattr(db_form, k, v)
        
    db.commit()
    db.refresh(db_form)
    return db_form
