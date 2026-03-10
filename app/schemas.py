from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

# Common
class UserBase(BaseModel):
    email: str
    name: str
    role: str

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    is_active: bool

    class Config:
        orm_mode = True
        from_attributes = True

# Task Attachments
class TaskAttachmentBase(BaseModel):
    file_path: str
    file_name: str

class TaskAttachmentCreate(TaskAttachmentBase):
    pass

class TaskAttachmentResponse(TaskAttachmentBase):
    id: int
    task_id: int
    created_at: datetime

    class Config:
        orm_mode = True
        from_attributes = True

# Object Types
class ObjectTypeBase(BaseModel):
    name: str

class ObjectTypeCreate(ObjectTypeBase):
    pass

class ObjectTypeUpdate(BaseModel):
    name: Optional[str] = None

class ObjectTypeResponse(ObjectTypeBase):
    id: int
    project_id: int

    class Config:
        orm_mode = True
        from_attributes = True

# Building Objects
class BuildingObjectBase(BaseModel):
    name: str # e.g. 1F-C1
    floor: Optional[str] = None

class BuildingObjectCreate(BuildingObjectBase):
    object_type_id: int

class BuildingObjectUpdate(BaseModel):
    name: Optional[str] = None
    floor: Optional[str] = None
    object_type_id: Optional[int] = None

class BuildingObjectResponse(BuildingObjectBase):
    id: int
    project_id: int
    object_type_id: int

    class Config:
        orm_mode = True
        from_attributes = True

# Tasks
class TaskBase(BaseModel):
    name: str
    object_location: Optional[str] = None # Legacy/transitional
    status: Optional[str] = "pending"
    is_draft: Optional[bool] = False

class TaskCreate(TaskBase):
    project_id: int
    assignee_id: Optional[int] = None
    building_object_id: Optional[int] = None

class TaskUpdate(BaseModel):
    name: Optional[str] = None
    object_location: Optional[str] = None
    status: Optional[str] = None
    is_draft: Optional[bool] = None
    assignee_id: Optional[int] = None
    building_object_id: Optional[int] = None

class TaskResponse(TaskBase):
    id: int
    project_id: int
    assignee_id: Optional[int] = None
    building_object_id: Optional[int] = None
    attachments: List[TaskAttachmentResponse] = []

    class Config:
        orm_mode = True
        from_attributes = True

# Defects
class DefectBase(BaseModel):
    description: str
    status: Optional[str] = "open"

class DefectCreate(DefectBase):
    task_id: int

class DefectUpdate(BaseModel):
    description: Optional[str] = None
    status: Optional[str] = None

class DefectResponse(DefectBase):
    id: int
    task_id: int
    project_id: int
    created_at: datetime

    class Config:
        orm_mode = True
        from_attributes = True

# Contractors
class ContractorBase(BaseModel):
    name: str
    contact_person: Optional[str] = None
    phone: Optional[str] = None

class ContractorCreate(ContractorBase):
    pass

class ContractorUpdate(BaseModel):
    name: Optional[str] = None
    contact_person: Optional[str] = None
    phone: Optional[str] = None

class ContractorResponse(ContractorBase):
    id: int
    project_id: int

    class Config:
        orm_mode = True
        from_attributes = True

# WBS Items
class WBSItemBase(BaseModel):
    name: str
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None

class WBSItemCreate(WBSItemBase):
    pass

class WBSItemUpdate(BaseModel):
    name: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None

class WBSItemResponse(WBSItemBase):
    id: int
    project_id: int

    class Config:
        orm_mode = True
        from_attributes = True

# Work Items
class WorkItemBase(BaseModel):
    name: str
    unit: Optional[str] = None

class WorkItemCreate(WorkItemBase):
    pass

class WorkItemUpdate(BaseModel):
    name: Optional[str] = None
    unit: Optional[str] = None

class WorkItemResponse(WorkItemBase):
    id: int
    project_id: int

    class Config:
        orm_mode = True
        from_attributes = True

# Projects
class ProjectMemberBase(BaseModel):
    user_id: int
    role_in_project: Optional[str] = "engineer"

class ProjectMemberCreate(ProjectMemberBase):
    pass

class ProjectMemberUpdate(BaseModel):
    role_in_project: Optional[str] = None

class ProjectMemberResponse(ProjectMemberBase):
    id: int
    project_id: int
    user: Optional[UserResponse] = None

    class Config:
        orm_mode = True
        from_attributes = True

class ProjectFormItemBase(BaseModel):
    name: str
    is_required: Optional[bool] = True

class ProjectFormItemCreate(ProjectFormItemBase):
    pass

class ProjectFormItemResponse(ProjectFormItemBase):
    id: int
    form_id: int

    class Config:
        orm_mode = True
        from_attributes = True

class ProjectFormBase(BaseModel):
    name: str
    description: Optional[str] = None

class ProjectFormCreate(ProjectFormBase):
    items: Optional[List[ProjectFormItemCreate]] = []

class ProjectFormUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None

class ProjectFormResponse(ProjectFormBase):
    id: int
    project_id: int
    items: List[ProjectFormItemResponse] = []

    class Config:
        orm_mode = True
        from_attributes = True

class ProjectBase(BaseModel):
    name: str
    description: Optional[str] = None

class ProjectCreate(ProjectBase):
    pass

class ProjectResponse(ProjectBase):
    id: int
    owner_id: int
    created_at: datetime
    contractors: List[ContractorResponse] = []
    wbs_items: List[WBSItemResponse] = []
    work_items: List[WorkItemResponse] = []
    object_types: List[ObjectTypeResponse] = []
    building_objects: List[BuildingObjectResponse] = []
    tasks: List[TaskResponse] = []
    defects: List[DefectResponse] = []
    members: List[ProjectMemberResponse] = []
    forms: List[ProjectFormResponse] = []

    class Config:
        orm_mode = True
        from_attributes = True
