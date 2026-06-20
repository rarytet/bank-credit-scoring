"""Роутер: обучение модели."""
import io
import pandas as pd
from fastapi import APIRouter, UploadFile, File, HTTPException, Form
from typing import Literal

from models import ml_model
from schemas import TrainResponse, ModelMeta

router = APIRouter(prefix="/api/training", tags=["training"])

REQUIRED_COLUMNS = set(ml_model.ALL_FEATURES + ['target'])


@router.post("/train", response_model=TrainResponse)
async def train(
    file: UploadFile = File(...),
    model_type: Literal['logistic_regression', 'gradient_boosting'] = Form('gradient_boosting')
):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Только CSV файлы поддерживаются")

    contents = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(contents))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Ошибка чтения CSV: {e}")

    missing = REQUIRED_COLUMNS - set(df.columns)
    if missing:
        raise HTTPException(
            status_code=400,
            detail=f"Отсутствуют столбцы: {', '.join(missing)}"
        )

    if len(df) < 50:
        raise HTTPException(status_code=400, detail="Датасет должен содержать не менее 50 строк")

    if df['target'].nunique() < 2:
        raise HTTPException(status_code=400, detail="Датасет должен содержать оба класса (0 и 1)")

    try:
        result = ml_model.train_model(df, model_type=model_type)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ошибка обучения: {str(e)}")

    return TrainResponse(
        message=f"Модель '{model_type}' успешно обучена",
        metrics=result['metrics'],
        version=result['version'],
        model_type=result['model_type'],
    )


@router.get("/models", response_model=list[ModelMeta])
async def list_models():
    models = ml_model.list_models()
    return [ModelMeta(**m) for m in models]


@router.post("/models/{version}/activate")
async def activate_model(version: str, model_type: str):
    success = ml_model.activate_model(version, model_type)
    if not success:
        raise HTTPException(status_code=404, detail="Модель не найдена")
    return {"message": f"Модель {version} активирована"}


@router.get("/active")
async def get_active():
    info = ml_model.get_active_model_info()
    if not info:
        return {"active": False}
    return {"active": True, **info}
