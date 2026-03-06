from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user_optional
from app.models.models import Feedback, User
from app.schemas.schemas import FeedbackCreate

router = APIRouter(prefix="/feedback", tags=["反馈"])


@router.post("")
async def create_feedback(
    payload: FeedbackCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
):
    fb = Feedback(
        feedback_type=payload.feedback_type,
        content=payload.content,
        contact=payload.contact,
        target_type=payload.target_type,
        target_id=payload.target_id,
        original_text=payload.original_text,
        corrected_text=payload.corrected_text,
    )
    db.add(fb)
    await db.commit()
    await db.refresh(fb)

    return {
        "id": fb.id,
        "message": "反馈已提交",
        "feedback_type": fb.feedback_type,
        "user": current_user.id if current_user else None,
    }
