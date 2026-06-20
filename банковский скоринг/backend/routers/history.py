"""Роутер: история заявок и дашборд."""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, cast, Date

from models.database import get_db, Application
from schemas import DashboardStats

router = APIRouter(prefix="/api/history", tags=["history"])


@router.get("/dashboard", response_model=DashboardStats)
async def dashboard(db: AsyncSession = Depends(get_db)):
    total_q = await db.execute(select(func.count()).select_from(Application))
    total = total_q.scalar() or 0

    approved_q = await db.execute(
        select(func.count()).where(Application.decision == 'approved')
    )
    approved = approved_q.scalar() or 0
    rejected = total - approved

    avg_score_q = await db.execute(select(func.avg(Application.score)))
    avg_score = round(float(avg_score_q.scalar() or 0), 1)

    avg_loan_q = await db.execute(select(func.avg(Application.loan_amount)))
    avg_loan = round(float(avg_loan_q.scalar() or 0), 0)

    # Score distribution (buckets of 10)
    all_scores_q = await db.execute(select(Application.score))
    scores = [r[0] for r in all_scores_q.all()]
    buckets = {f"{i*10}-{i*10+9}": 0 for i in range(10)}
    for s in scores:
        bucket_idx = min(s // 10, 9)
        key = f"{bucket_idx*10}-{bucket_idx*10+9}"
        buckets[key] += 1
    score_distribution = [{"range": k, "count": v} for k, v in buckets.items()]

    # Daily counts last 30 days
    daily_q = await db.execute(
        select(
            cast(Application.created_at, Date).label('date'),
            func.count().label('total'),
            func.sum(func.case((Application.decision == 'approved', 1), else_=0)).label('approved')
        ).group_by(cast(Application.created_at, Date))
        .order_by(cast(Application.created_at, Date).desc())
        .limit(30)
    )
    daily_counts = [
        {'date': str(r.date), 'total': r.total, 'approved': r.approved}
        for r in daily_q.all()
    ]

    return DashboardStats(
        total=total,
        approved=approved,
        rejected=rejected,
        approval_rate=round(approved / total, 4) if total > 0 else 0.0,
        avg_score=avg_score,
        avg_loan_amount=avg_loan,
        score_distribution=score_distribution,
        daily_counts=daily_counts,
    )
