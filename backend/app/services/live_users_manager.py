import asyncio
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from fastapi import WebSocket
from sqlalchemy.orm import Session, joinedload

from app.config import settings
from app.database import SessionLocal
from app.models.active_session import ActiveUserSession


class LiveUsersManager:
    def __init__(self) -> None:
        # session_id -> {"websocket": WebSocket, "user_id": int}
        self._connections: Dict[str, Dict[str, Any]] = {}
        self._lock = asyncio.Lock()

    def build_snapshot(self, db: Session) -> Dict[str, Any]:
        cutoff = datetime.now(timezone.utc) - timedelta(
            seconds=settings.LIVE_SESSION_TIMEOUT_SECONDS
        )
        sessions = (
            db.query(ActiveUserSession)
            .options(joinedload(ActiveUserSession.user))
            .filter(ActiveUserSession.last_seen_at >= cutoff)
            .order_by(ActiveUserSession.connected_at.asc())
            .all()
        )

        users_map: Dict[int, Dict[str, Any]] = {}
        for sess in sessions:
            u = sess.user
            if not u or not u.is_active:
                continue
            if u.id not in users_map:
                users_map[u.id] = {
                    "id": u.id,
                    "fullName": u.full_name,
                    "role": u.role,
                    "department": u.department,
                    "institutionId": u.institution_id,
                    "connectedAt": sess.connected_at.isoformat(),
                    "lastSeenAt": sess.last_seen_at.isoformat(),
                    "connections": 1,
                }
            else:
                users_map[u.id]["connections"] += 1
                if sess.last_seen_at.isoformat() > users_map[u.id]["lastSeenAt"]:
                    users_map[u.id]["lastSeenAt"] = sess.last_seen_at.isoformat()

        active_users = sorted(
            users_map.values(),
            key=lambda item: (0 if item["role"].lower() == "faculty" else 1, item["fullName"].lower()),
        )
        students_online = sum(1 for u in active_users if u["role"].lower() == "student")
        faculty_online = sum(1 for u in active_users if u["role"].lower() == "faculty")

        return {
            "type": "presence_update",
            "totalOnline": len(active_users),
            "studentsOnline": students_online,
            "facultyOnline": faculty_online,
            "activeUsers": active_users,
            "serverTime": datetime.now(timezone.utc).isoformat(),
        }

    async def register_connection(
        self, session_id: str, user_id: int, websocket: WebSocket
    ) -> None:
        now = datetime.now(timezone.utc)
        db = SessionLocal()
        try:
            existing = (
                db.query(ActiveUserSession).filter(ActiveUserSession.id == session_id).first()
            )
            if existing:
                existing.user_id = user_id
                existing.last_seen_at = now
            else:
                db.add(
                    ActiveUserSession(
                        id=session_id,
                        user_id=user_id,
                        connected_at=now,
                        last_seen_at=now,
                    )
                )
            db.commit()
        finally:
            db.close()

        async with self._lock:
            self._connections[session_id] = {
                "websocket": websocket,
                "user_id": user_id,
            }

        await self.broadcast_presence()

    async def touch_heartbeat(self, session_id: str) -> None:
        now = datetime.now(timezone.utc)
        db = SessionLocal()
        try:
            sess = db.query(ActiveUserSession).filter(ActiveUserSession.id == session_id).first()
            if sess:
                sess.last_seen_at = now
                db.commit()
        finally:
            db.close()

    async def unregister_connection(
        self, session_id: str, websocket: Optional[WebSocket] = None
    ) -> None:
        should_delete = True
        async with self._lock:
            current = self._connections.get(session_id)
            if current and websocket is not None and current["websocket"] is not websocket:
                should_delete = False
            elif current:
                self._connections.pop(session_id, None)

        if not should_delete:
            return

        db = SessionLocal()
        try:
            sess = db.query(ActiveUserSession).filter(ActiveUserSession.id == session_id).first()
            if sess:
                db.delete(sess)
                db.commit()
        finally:
            db.close()

        await self.broadcast_presence()

    async def disconnect_user(self, user_id: int) -> None:
        sockets_to_close: List[WebSocket] = []
        async with self._lock:
            stale_keys = [
                sid for sid, entry in self._connections.items() if entry["user_id"] == user_id
            ]
            for sid in stale_keys:
                entry = self._connections.pop(sid, None)
                if entry:
                    sockets_to_close.append(entry["websocket"])

        db = SessionLocal()
        try:
            db.query(ActiveUserSession).filter(ActiveUserSession.user_id == user_id).delete(
                synchronize_session=False
            )
            db.commit()
        finally:
            db.close()

        for ws in sockets_to_close:
            try:
                await asyncio.wait_for(ws.close(code=1000, reason="User logged out"), timeout=0.5)
            except Exception:
                pass

        await self.broadcast_presence()

    async def cleanup_expired_sessions(self) -> int:
        cutoff = datetime.now(timezone.utc) - timedelta(
            seconds=settings.LIVE_SESSION_TIMEOUT_SECONDS
        )
        expired_ids: List[str] = []
        db = SessionLocal()
        try:
            expired_rows = (
                db.query(ActiveUserSession)
                .filter(ActiveUserSession.last_seen_at < cutoff)
                .all()
            )
            if not expired_rows:
                return 0
            expired_ids = [row.id for row in expired_rows]
            for row in expired_rows:
                db.delete(row)
            db.commit()
        finally:
            db.close()

        sockets_to_close: List[WebSocket] = []
        async with self._lock:
            for sid in expired_ids:
                entry = self._connections.pop(sid, None)
                if entry:
                    sockets_to_close.append(entry["websocket"])

        for ws in sockets_to_close:
            try:
                await asyncio.wait_for(
                    ws.close(code=1001, reason="Session heartbeat timeout"), timeout=0.5
                )
            except Exception:
                pass

        await self.broadcast_presence()
        return len(expired_ids)

    def clear_all_sessions_sync(self) -> None:
        db = SessionLocal()
        try:
            db.query(ActiveUserSession).delete(synchronize_session=False)
            db.commit()
        finally:
            db.close()

    async def broadcast_presence(self) -> None:
        db = SessionLocal()
        try:
            snapshot = self.build_snapshot(db)
        finally:
            db.close()

        async with self._lock:
            items = list(self._connections.items())

        dead_sessions: List[str] = []
        for sid, entry in items:
            ws = entry["websocket"]
            try:
                await ws.send_json(snapshot)
            except Exception:
                dead_sessions.append(sid)

        if dead_sessions:
            async with self._lock:
                for sid in dead_sessions:
                    self._connections.pop(sid, None)
            db = SessionLocal()
            try:
                db.query(ActiveUserSession).filter(
                    ActiveUserSession.id.in_(dead_sessions)
                ).delete(synchronize_session=False)
                db.commit()
            finally:
                db.close()


live_users_manager = LiveUsersManager()
