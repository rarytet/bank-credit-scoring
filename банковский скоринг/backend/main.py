"""FastAPI приложение — кредитный скоринг."""
import os
import sys
from pathlib import Path
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

# Ensure backend dir is on path
sys.path.insert(0, str(Path(__file__).parent))

from models.database import init_db
from routers import scoring, training, history


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    _bootstrap_model()
    yield


def _bootstrap_model():
    """Auto-train on synthetic data if no model exists yet."""
    from pathlib import Path
    import pandas as pd
    from models.ml_model import list_models, train_model, MODELS_DIR

    if list_models():
        return

    data_path = Path(__file__).parent / "data" / "synthetic_dataset.csv"
    if not data_path.exists():
        data_path.parent.mkdir(exist_ok=True)
        from generate_dataset import generate
        df = generate()
        df.to_csv(data_path, index=False)
        print(f"[Bootstrap] Synthetic dataset generated: {len(df)} rows")

    df = pd.read_csv(data_path)
    print("[Bootstrap] Training initial model on synthetic data...")
    result = train_model(df, model_type='gradient_boosting')
    print(f"[Bootstrap] Model trained. ROC-AUC: {result['metrics']['roc_auc']}")


app = FastAPI(
    title="Банковский кредитный скоринг",
    description="Система предсказания кредитных решений на основе ML",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:3000").split(",") + ["https://bank-credit-scoring.vercel.app"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(scoring.router)
app.include_router(training.router)
app.include_router(history.router)


@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "credit-scoring"}


if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)
