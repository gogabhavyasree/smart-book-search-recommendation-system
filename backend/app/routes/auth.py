import base64
from datetime import datetime, timedelta, timezone
from typing import List
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models.active_session import ActiveUserSession
from app.models.reading_list import ReadingListItem
from app.models.user import User
from app.schemas.auth import (
    ActiveSessionSchema,
    ChangePasswordRequest,
    PasswordResetRequest,
    TokenResponse,
    UserLoginRequest,
    UserProfileUpdate,
    UserRegisterRequest,
    UserResponse,
)
from app.services.live_users_manager import live_users_manager
from app.services.serializers import serialize_user
from app.utils.security import (
    create_access_token,
    get_current_user,
    hash_password,
    validate_college_email_domain,
    verify_password,
)

router = APIRouter(tags=["Authentication & Profile"])

DEFAULT_STARTER_BOOKS = [
    ("bk-01", "Currently Reading"),
    ("bk-04", "Want to Read"),
    ("bk-14", "Want to Read"),
    ("bk-17", "Completed"),
]


@router.post("/api/auth/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register_user(payload: UserRegisterRequest, db: Session = Depends(get_db)):
    clean_email = payload.email.strip().lower()
    if not validate_college_email_domain(clean_email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please use an approved college email domain (e.g. @university.edu, .edu, .edu.in, .ac.in).",
        )

    existing = db.query(User).filter(User.email == clean_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this college email already exists.",
        )

    user = User(
        full_name=payload.fullName.strip(),
        email=clean_email,
        institution_id=payload.institutionId.strip().upper(),
        department=payload.department.strip(),
        role=payload.role.strip(),
        year_of_study="Faculty / Lecturer" if payload.role == "Faculty" else payload.yearOfStudy,
        hashed_password=hash_password(payload.password),
        interests=["AI", "DSA", "Java", "DBMS"],
        viewed_book_ids=[],
    )
    db.add(user)
    db.flush()

    for book_id, reading_status in DEFAULT_STARTER_BOOKS:
        db.add(
            ReadingListItem(
                user_id=user.id,
                book_id=book_id,
                status=reading_status,
                added_at=datetime.now(timezone.utc),
            )
        )

    db.commit()
    db.refresh(user)

    token = create_access_token(subject=str(user.id), token_version=user.token_version)
    return TokenResponse(access_token=token, user=serialize_user(user))


@router.post("/api/auth/login", response_model=TokenResponse)
def login_user(payload: UserLoginRequest, db: Session = Depends(get_db)):
    clean_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == clean_email).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid college email or password.",
        )

    token = create_access_token(subject=str(user.id), token_version=user.token_version)
    return TokenResponse(access_token=token, user=serialize_user(user))


@router.post("/api/auth/reset-password")
def reset_password(payload: PasswordResetRequest, db: Session = Depends(get_db)):
    clean_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == clean_email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No library account found for that college email.",
        )
    user.hashed_password = hash_password(payload.newPassword)
    db.commit()
    return {"message": "Password updated successfully."}


@router.get("/api/auth/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return serialize_user(current_user)


@router.post("/api/auth/logout")
async def logout_user(current_user: User = Depends(get_current_user)):
    await live_users_manager.disconnect_user(current_user.id)
    return {"message": "Logged out successfully."}


@router.post("/api/auth/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.currentPassword, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    if payload.currentPassword == payload.newPassword:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from your current password.",
        )
    current_user.hashed_password = hash_password(payload.newPassword)
    db.commit()
    return {"message": "Password changed successfully."}


@router.get("/api/auth/sessions", response_model=List[ActiveSessionSchema])
def list_my_active_sessions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cutoff = datetime.now(timezone.utc) - timedelta(
        seconds=settings.LIVE_SESSION_TIMEOUT_SECONDS
    )
    rows = (
        db.query(ActiveUserSession)
        .filter(
            ActiveUserSession.user_id == current_user.id,
            ActiveUserSession.last_seen_at >= cutoff,
        )
        .order_by(ActiveUserSession.connected_at.desc())
        .all()
    )
    return [
        ActiveSessionSchema(
            id=row.id,
            connectedAt=row.connected_at.isoformat(),
            lastSeenAt=row.last_seen_at.isoformat(),
        )
        for row in rows
    ]


@router.post("/api/auth/logout-all")
async def logout_all_devices(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    current_user.token_version = (current_user.token_version or 1) + 1
    db.commit()
    await live_users_manager.disconnect_user(current_user.id)
    return {"message": "Logged out from all devices successfully."}


@router.put("/api/users/profile", response_model=UserResponse)
async def update_user_profile(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.email is not None:
        clean_email = payload.email.strip().lower()
        if not validate_college_email_domain(clean_email):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Please use an approved college email domain.",
            )
        if clean_email != current_user.email:
            duplicate = db.query(User).filter(User.email == clean_email).first()
            if duplicate:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="That college email is already used by another account.",
                )
            current_user.email = clean_email

    if payload.fullName is not None:
        current_user.full_name = payload.fullName.strip()
    if payload.institutionId is not None:
        current_user.institution_id = payload.institutionId.strip().upper()
    if payload.department is not None:
        current_user.department = payload.department.strip()
    if payload.role is not None:
        current_user.role = payload.role.strip()
    if payload.yearOfStudy is not None:
        current_user.year_of_study = (
            "Faculty / Lecturer" if current_user.role == "Faculty" else payload.yearOfStudy
        )
    if payload.interests is not None:
        current_user.interests = payload.interests

    db.commit()
    db.refresh(current_user)
    await live_users_manager.broadcast_presence()
    return serialize_user(current_user)


ALLOWED_PHOTO_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
MAX_PHOTO_BYTES = 5 * 1024 * 1024  # 5 MB


@router.post("/api/users/profile/photo", response_model=UserResponse)
async def upload_profile_photo(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    content_type = (file.content_type or "").lower()
    if content_type not in ALLOWED_PHOTO_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file format. Please upload a JPG, JPEG, PNG, or WEBP image.",
        )

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is empty.",
        )
    if len(raw_bytes) > MAX_PHOTO_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image size exceeds the 5 MB maximum limit.",
        )

    mime = "image/jpeg" if content_type == "image/jpg" else content_type
    encoded = base64.b64encode(raw_bytes).decode("ascii")
    current_user.profile_photo = f"data:{mime};base64,{encoded}"
    db.commit()
    db.refresh(current_user)
    return serialize_user(current_user)


@router.delete("/api/users/profile/photo", response_model=UserResponse)
def remove_profile_photo(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    current_user.profile_photo = None
    db.commit()
    db.refresh(current_user)
    return serialize_user(current_user)
