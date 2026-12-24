import json
from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4

from fastapi import APIRouter, Depends, Query, WebSocket, WebSocketDisconnect
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from app.config import settings
from app.database import SessionLocal, get_db
from app.models.user import User
from app.services.live_users_manager import live_users_manager
from app.utils.security import get_current_user

router = APIRouter(tags=["Live Users Presence"])


@router.get("/api/live-users")
def get_live_users_snapshot(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return live_users_manager.build_snapshot(db)


@router.websocket("/api/ws/live-users")
async def live_users_websocket(
    websocket: WebSocket,
    token: Optional[str] = Query(default=None),
    session_id: Optional[str] = Query(default=None),
):
    if not token:
        await websocket.close(code=1008, reason="Missing authentication token")
        return

    user_id: Optional[int] = None
    token_tv: int = 1
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        sub = payload.get("sub")
        user_id = int(sub) if sub else None
        token_tv = int(payload.get("tv", 1))
    except (JWTError, ValueError):
        user_id = None

    if not user_id:
        await websocket.close(code=1008, reason="Invalid authentication token")
        return

    db = SessionLocal()
    try:
        user = db.query(User).filter(User.id == user_id, User.is_active.is_(True)).first()
    finally:
        db.close()

    if not user or token_tv != user.token_version:
        await websocket.close(code=1008, reason="User session expired or inactive")
        return

    clean_session_id = (session_id or f"ws-{uuid4().hex[:12]}").strip()[:64]
    await websocket.accept()
    await live_users_manager.register_connection(clean_session_id, user.id, websocket)

    try:
        while True:
            raw_msg = await websocket.receive_text()
            msg_type = raw_msg.strip().lower()
            try:
                parsed = json.loads(raw_msg)
                if isinstance(parsed, dict):
                    msg_type = str(parsed.get("type", "")).lower()
            except json.JSONDecodeError:
                pass

            if msg_type in ("ping", "heartbeat"):
                await live_users_manager.touch_heartbeat(clean_session_id)
                await websocket.send_json(
                    {"type": "pong", "serverTime": datetime.now(timezone.utc).isoformat()}
                )
            elif msg_type == "logout":
                await live_users_manager.disconnect_user(user.id)
                break
    except WebSocketDisconnect:
        await live_users_manager.unregister_connection(clean_session_id, websocket)
    except Exception:
        await live_users_manager.unregister_connection(clean_session_id, websocket)
