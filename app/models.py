from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, Float
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default="engineer") # manager, engineer
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    projects = relationship("Project", back_populates="owner")
    tasks = relationship("Task", back_populates="assignee")

class Project(Base):
    __tablename__ = "projects"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    owner_id = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    owner = relationship("User", back_populates="projects")
    work_items = relationship("WorkItem", back_populates="project")
    tasks = relationship("Task", back_populates="project")
    contractors = relationship("Contractor", back_populates="project")
    wbs_items = relationship("WBSItem", back_populates="project")
    object_types = relationship("ObjectType", back_populates="project")
    building_objects = relationship("BuildingObject", back_populates="project")
    defects = relationship("Defect", back_populates="project")
    members = relationship("ProjectMember", back_populates="project")
    forms = relationship("ProjectForm", back_populates="project")

class ProjectMember(Base):
    """專案內部人員 (Project Members)"""
    __tablename__ = "project_members"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    user_id = Column(Integer, ForeignKey("users.id"))
    # 可以加上擔任的職位等資訊
    role_in_project = Column(String, default="engineer") # 例如：engineer, manager等
    
    project = relationship("Project", back_populates="members")
    user = relationship("User")

class ProjectForm(Base):
    """專案表單 (Project Form Library)"""
    __tablename__ = "project_forms"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    name = Column(String, nullable=False)
    description = Column(String)
    
    project = relationship("Project", back_populates="forms")
    items = relationship("ProjectFormItem", back_populates="form", cascade="all, delete-orphan")

class ProjectFormItem(Base):
    """專案表單查驗項目"""
    __tablename__ = "project_form_items"
    id = Column(Integer, primary_key=True, index=True)
    form_id = Column(Integer, ForeignKey("project_forms.id"))
    name = Column(String, nullable=False) # 查驗項目名稱
    is_required = Column(Boolean, default=True)
    
    form = relationship("ProjectForm", back_populates="items")

class ObjectType(Base):
    """物件類型資料"""
    __tablename__ = "object_types"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    name = Column(String, nullable=False) # e.g. 柱, 樑, 版, 牆
    
    project = relationship("Project", back_populates="object_types")
    objects = relationship("BuildingObject", back_populates="object_type")

class BuildingObject(Base):
    """物件資料 (Where)"""
    __tablename__ = "building_objects"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    object_type_id = Column(Integer, ForeignKey("object_types.id"))
    name = Column(String, nullable=False) # e.g. 1F-C1
    floor = Column(String, nullable=True) # 樓層 e.g. 1F
    
    project = relationship("Project", back_populates="building_objects")
    object_type = relationship("ObjectType", back_populates="objects")
    tasks = relationship("Task", back_populates="building_object")

class WorkItem(Base):
    """工項資料 (What)"""
    __tablename__ = "work_items"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    name = Column(String, nullable=False)
    unit = Column(String, nullable=True)
    
    project = relationship("Project", back_populates="work_items")

class Contractor(Base):
    """廠商資料"""
    __tablename__ = "contractors"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    name = Column(String, nullable=False)
    contact_person = Column(String, nullable=True)
    phone = Column(String, nullable=True)

    project = relationship("Project", back_populates="contractors")

class WBSItem(Base):
    """作業資料 (WBS 時程)"""
    __tablename__ = "wbs_items"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    name = Column(String, nullable=False)
    start_date = Column(DateTime(timezone=True), nullable=True)
    end_date = Column(DateTime(timezone=True), nullable=True)

    project = relationship("Project", back_populates="wbs_items")

class Task(Base):
    """任務資料"""
    __tablename__ = "tasks"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    assignee_id = Column(Integer, ForeignKey("users.id"))
    building_object_id = Column(Integer, ForeignKey("building_objects.id"), nullable=True) # 新增的 Phase 5 關聯
    name = Column(String, nullable=False) # 例如: 1F-C1 柱鋼筋工程
    object_location = Column(String, nullable=True) # 歷史遺留欄位 (Where)，將備註為廢棄或過渡用
    status = Column(String, default="pending")
    is_draft = Column(Boolean, default=False) # Phase 7: 是否為未定稿(草稿)狀態
    
    project = relationship("Project", back_populates="tasks")
    assignee = relationship("User", back_populates="tasks")
    attachments = relationship("TaskAttachment", back_populates="task")
    building_object = relationship("BuildingObject", back_populates="tasks")
    defects = relationship("Defect", back_populates="task")

class TaskAttachment(Base):
    """任務附件 (現場照片、檔案)"""
    __tablename__ = "task_attachments"
    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("tasks.id"))
    file_path = Column(String)
    file_name = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    task = relationship("Task", back_populates="attachments")

class Defect(Base):
    __tablename__ = "defects"
    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("tasks.id"))
    project_id = Column(Integer, ForeignKey("projects.id"))
    description = Column(String, nullable=False)
    status = Column(String, default="open") # open, fixed, verified
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    task = relationship("Task", back_populates="defects")
    project = relationship("Project", back_populates="defects")
