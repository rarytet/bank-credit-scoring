"""Роутер: скоринг заявок."""
import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc

from models.database import get_db, Application
from models import ml_model
from schemas import ApplicationInput, PredictionResult, ApplicationRecord

router = APIRouter(prefix="/api/scoring", tags=["scoring"])


@router.post("/predict", response_model=PredictionResult)
async def predict(data: ApplicationInput, db: AsyncSession = Depends(get_db)):
    try:
        features = data.model_dump()
        result = ml_model.predict(features)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ошибка предсказания: {str(e)}")

    model_info = ml_model.get_active_model_info()
    model_version = model_info['version'] if model_info else None

    app = Application(
        **data.model_dump(),
        decision=result['decision'],
        probability=result['probability'],
        score=result['score'],
        explanation=json.dumps(result['explanation'], ensure_ascii=False),
        model_version=model_version,
    )
    db.add(app)
    await db.commit()
    await db.refresh(app)

    return PredictionResult(
        decision=result['decision'],
        probability=result['probability'],
        score=result['score'],
        explanation=result['explanation'],
        application_id=app.id,
        model_version=model_version,
    )


@router.get("/applications", response_model=list[ApplicationRecord])
async def get_applications(
    limit: int = 50,
    offset: int = 0,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Application).order_by(desc(Application.created_at))
        .limit(limit).offset(offset)
    )
    return result.scalars().all()


@router.get("/applications/{app_id}")
async def get_application(app_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Application).where(Application.id == app_id))
    app = result.scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=404, detail="Заявка не найдена")
    data = {c.name: getattr(app, c.name) for c in app.__table__.columns}
    if data.get('explanation'):
        data['explanation'] = json.loads(data['explanation'])
    return data
