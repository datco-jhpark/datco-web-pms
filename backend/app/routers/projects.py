from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID
from datetime import datetime, date

from app.core.database import get_db
from app.routers.auth import get_current_user
from app.models.user import User
from app.models.project import Project, ProjectStatus
from pydantic import BaseModel

router = APIRouter()

class ProjectCreate(BaseModel):
    title: str
    description: str | None = None
    expected_completion_date: str | None = None

class ProjectUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    status: str | None = None
    expected_completion_date: str | None = None

class ProjectResponse(BaseModel):
    id: UUID
    project_number: str
    title: str
    description: str | None
    client_id: UUID
    status: str
    expected_completion_date: date | None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

@router.get("", response_model=List[ProjectResponse])
async def list_projects(
    skip: int = 0,
    limit: int = 20,
    status: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List projects"""
    query = db.query(Project)

    # Filter by role
    if current_user.role == "client":
        query = query.filter(Project.client_id == current_user.id)

    # Filter by status
    if status:
        query = query.filter(Project.status == status)

    projects = query.offset(skip).limit(limit).all()
    return projects

@router.post("", response_model=ProjectResponse)
async def create_project(
    project: ProjectCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new project"""
    # Debug logging
    print(f"DEBUG: User role type: {type(current_user.role)}, value: {current_user.role}")
    print(f"DEBUG: User email: {current_user.email}")

    # Only clients can create projects
    if current_user.role != "client":
        raise HTTPException(status_code=403, detail=f"Only clients can create projects. Your role: {current_user.role}")

    # Generate project number
    project_count = db.query(Project).count()
    project_number = f"PRJ-{project_count + 1:05d}"

    new_project = Project(
        project_number=project_number,
        title=project.title,
        description=project.description,
        client_id=current_user.id,
        expected_completion_date=project.expected_completion_date
    )

    db.add(new_project)
    db.commit()
    db.refresh(new_project)

    return new_project

@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(
    project_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get project by ID"""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # Check permissions
    if current_user.role == "client" and project.client_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    return project

@router.patch("/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: UUID,
    project_update: ProjectUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update project"""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # Check permissions
    if current_user.role == "client" and project.client_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    for key, value in project_update.model_dump(exclude_unset=True).items():
        if key == "status" and value:
            value = ProjectStatus(value)
        setattr(project, key, value)

    db.commit()
    db.refresh(project)

    return project

@router.delete("/{project_id}")
async def delete_project(
    project_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete project"""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # Check permissions
    if current_user.role == "client" and project.client_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    db.delete(project)
    db.commit()

    return {"success": True, "message": "Project deleted"}
