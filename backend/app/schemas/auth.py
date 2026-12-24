from typing import List, Optional
from pydantic import BaseModel, EmailStr, Field


class UserResponse(BaseModel):
    id: int
    fullName: str
    email: EmailStr
    institutionId: str
    department: str
    role: str
    yearOfStudy: str
    interests: List[str] = Field(default_factory=list)
    profilePhoto: Optional[str] = None


class UserRegisterRequest(BaseModel):
    fullName: str = Field(min_length=2, max_length=120)
    email: EmailStr
    institutionId: str = Field(min_length=3, max_length=64)
    department: str = Field(min_length=2, max_length=120)
    role: str = Field(default="Student", max_length=40)
    yearOfStudy: str = Field(default="1st Year (Freshman)", max_length=64)
    password: str = Field(min_length=6, max_length=128)


class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserProfileUpdate(BaseModel):
    fullName: Optional[str] = Field(default=None, min_length=2, max_length=120)
    email: Optional[EmailStr] = None
    institutionId: Optional[str] = Field(default=None, min_length=3, max_length=64)
    department: Optional[str] = Field(default=None, min_length=2, max_length=120)
    role: Optional[str] = Field(default=None, max_length=40)
    yearOfStudy: Optional[str] = Field(default=None, max_length=64)
    interests: Optional[List[str]] = None


class PasswordResetRequest(BaseModel):
    email: EmailStr
    newPassword: str = Field(min_length=8, max_length=128)


class ChangePasswordRequest(BaseModel):
    currentPassword: str = Field(min_length=1, max_length=128)
    newPassword: str = Field(min_length=8, max_length=128)


class ActiveSessionSchema(BaseModel):
    id: str
    connectedAt: str
    lastSeenAt: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
