"""
ML-модуль: обучение, предсказание, объяснение решений.
Поддерживает LogisticRegression и GradientBoostingClassifier.
"""
import os
import json
import joblib
import numpy as np

try:
    import shap as _shap
    SHAP_AVAILABLE = True
except ImportError:
    SHAP_AVAILABLE = False
import pandas as pd
from datetime import datetime
from pathlib import Path
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import (accuracy_score, precision_score, recall_score,
                              roc_auc_score, confusion_matrix, classification_report)
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.utils.validation import check_is_fitted

MODELS_DIR = Path(__file__).parent.parent / "saved_models"
MODELS_DIR.mkdir(exist_ok=True)

CATEGORICAL_FEATURES = ['loan_purpose', 'employment_type', 'education', 'marital_status']
NUMERIC_FEATURES = ['age', 'income', 'work_experience', 'loan_amount',
                    'loan_term', 'has_other_loans', 'overdue_count', 'dependents']
ALL_FEATURES = NUMERIC_FEATURES + CATEGORICAL_FEATURES

PURPOSE_MAP = {
    'mortgage': 'Ипотека',
    'car': 'Автокредит',
    'consumer': 'Потребительский',
    'business': 'Бизнес',
    'education': 'Образование',
    'refinancing': 'Рефинансирование',
}
EMPLOYMENT_MAP = {
    'employed': 'Работник по найму',
    'self_employed': 'Самозанятый',
    'business_owner': 'Владелец бизнеса',
    'pensioner': 'Пенсионер',
    'unemployed': 'Безработный',
}
EDUCATION_MAP = {
    'secondary': 'Среднее',
    'vocational': 'Среднее специальное',
    'bachelor': 'Бакалавр',
    'master': 'Магистр',
    'phd': 'Доктор наук',
}
MARITAL_MAP = {
    'single': 'Холост/Не замужем',
    'married': 'Женат/Замужем',
    'divorced': 'Разведён(а)',
    'widowed': 'Вдовец/Вдова',
}

FEATURE_LABELS = {
    'age': 'Возраст',
    'income': 'Доход',
    'work_experience': 'Стаж работы',
    'loan_amount': 'Сумма кредита',
    'loan_term': 'Срок кредита',
    'has_other_loans': 'Наличие других кредитов',
    'overdue_count': 'Просрочки',
    'dependents': 'Иждивенцы',
    'loan_purpose': 'Цель кредита',
    'employment_type': 'Тип занятости',
    'education': 'Образование',
    'marital_status': 'Семейное положение',
}


def build_preprocessor():
    numeric_transformer = StandardScaler()
    categorical_transformer = OneHotEncoder(handle_unknown='ignore', sparse_output=False)
    return ColumnTransformer([
        ('num', numeric_transformer, NUMERIC_FEATURES),
        ('cat', categorical_transformer, CATEGORICAL_FEATURES),
    ])


def build_pipeline(model_type: str = 'gradient_boosting') -> Pipeline:
    preprocessor = build_preprocessor()
    if model_type == 'logistic_regression':
        clf = LogisticRegression(max_iter=1000, C=1.0, random_state=42)
    else:
        clf = GradientBoostingClassifier(
            n_estimators=200, learning_rate=0.1, max_depth=4,
            random_state=42, subsample=0.8
        )
    return Pipeline([('preprocessor', preprocessor), ('classifier', clf)])


def train_model(df: pd.DataFrame, model_type: str = 'gradient_boosting') -> dict:
    X = df[ALL_FEATURES].copy()
    y = df['target']

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    pipeline = build_pipeline(model_type)
    pipeline.fit(X_train, y_train)

    y_pred = pipeline.predict(X_test)
    y_proba = pipeline.predict_proba(X_test)[:, 1]

    cm = confusion_matrix(y_test, y_pred).tolist()
    metrics = {
        'accuracy': round(accuracy_score(y_test, y_pred), 4),
        'precision': round(precision_score(y_test, y_pred), 4),
        'recall': round(recall_score(y_test, y_pred), 4),
        'roc_auc': round(roc_auc_score(y_test, y_proba), 4),
        'confusion_matrix': cm,
        'train_size': len(X_train),
        'test_size': len(X_test),
        'approval_rate': round(float(y.mean()), 4),
    }

    version = datetime.now().strftime('%Y%m%d_%H%M%S')
    model_path = MODELS_DIR / f"model_{model_type}_{version}.joblib"
    meta_path = MODELS_DIR / f"model_{model_type}_{version}_meta.json"

    joblib.dump(pipeline, model_path)

    meta = {
        'version': version,
        'model_type': model_type,
        'model_path': str(model_path),
        'metrics': metrics,
        'created_at': datetime.now().isoformat(),
        'active': False,
        'rows_trained': len(df),
        'feature_names': ALL_FEATURES,
    }
    with open(meta_path, 'w', encoding='utf-8') as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)

    _set_active_model(version, model_type)

    return {'metrics': metrics, 'version': version, 'model_type': model_type}


def _set_active_model(version: str, model_type: str):
    active_path = MODELS_DIR / "active_model.json"
    for meta_file in MODELS_DIR.glob("*_meta.json"):
        with open(meta_file, 'r', encoding='utf-8') as f:
            meta = json.load(f)
        meta['active'] = (meta['version'] == version and meta['model_type'] == model_type)
        with open(meta_file, 'w', encoding='utf-8') as f:
            json.dump(meta, f, ensure_ascii=False, indent=2)
    with open(active_path, 'w') as f:
        json.dump({'version': version, 'model_type': model_type}, f)


def load_active_model():
    active_path = MODELS_DIR / "active_model.json"
    if not active_path.exists():
        return None
    with open(active_path) as f:
        active = json.load(f)
    version = active['version']
    model_type = active['model_type']
    model_path = MODELS_DIR / f"model_{model_type}_{version}.joblib"
    if not model_path.exists():
        return None
    return joblib.load(model_path)


def predict(features: dict) -> dict:
    pipeline = load_active_model()
    if pipeline is None:
        raise RuntimeError("Модель не обучена. Сначала обучите модель.")

    df = pd.DataFrame([features])[ALL_FEATURES]
    proba = pipeline.predict_proba(df)[0][1]
    decision = 'approved' if proba >= 0.5 else 'rejected'
    score = int(round(proba * 100))

    explanation = _explain(pipeline, df)

    return {
        'decision': decision,
        'probability': round(float(proba), 4),
        'score': score,
        'explanation': explanation,
    }


def _explain(pipeline: Pipeline, df: pd.DataFrame) -> list:
    clf = pipeline.named_steps['classifier']
    preprocessor = pipeline.named_steps['preprocessor']
    X_transformed = preprocessor.transform(df)

    cat_encoder = preprocessor.named_transformers_['cat']
    cat_feature_names = cat_encoder.get_feature_names_out(CATEGORICAL_FEATURES).tolist()
    all_transformed_names = NUMERIC_FEATURES + cat_feature_names

    if isinstance(clf, GradientBoostingClassifier) and SHAP_AVAILABLE:
        try:
            explainer = _shap.TreeExplainer(clf)
            shap_values = explainer.shap_values(X_transformed)
            if isinstance(shap_values, list):
                sv = shap_values[1][0]
            else:
                sv = shap_values[0]

            contributions = {}
            for i, name in enumerate(all_transformed_names):
                base_name = _map_feature_name(name)
                contributions[base_name] = contributions.get(base_name, 0) + float(sv[i])

            result = []
            for feat, val in sorted(contributions.items(), key=lambda x: abs(x[1]), reverse=True)[:8]:
                result.append({
                    'feature': feat,
                    'label': FEATURE_LABELS.get(feat, feat),
                    'impact': round(val, 4),
                    'direction': 'positive' if val > 0 else 'negative',
                })
            return result
        except Exception:
            pass

    if isinstance(clf, GradientBoostingClassifier):
        # Fallback: use feature_importances_ with input value sign
        importances = clf.feature_importances_
        contributions = {}
        for i, name in enumerate(all_transformed_names):
            base_name = _map_feature_name(name)
            sign = 1.0 if X_transformed[0, i] > 0 else -1.0
            contributions[base_name] = contributions.get(base_name, 0) + importances[i] * sign * 0.5

        result = []
        for feat, val in sorted(contributions.items(), key=lambda x: abs(x[1]), reverse=True)[:8]:
            result.append({
                'feature': feat,
                'label': FEATURE_LABELS.get(feat, feat),
                'impact': round(val, 4),
                'direction': 'positive' if val > 0 else 'negative',
            })
        return result

    if isinstance(clf, LogisticRegression):
        coef = clf.coef_[0]
        contributions = {}
        for i, name in enumerate(all_transformed_names):
            base_name = _map_feature_name(name)
            impact = float(coef[i] * X_transformed[0, i])
            contributions[base_name] = contributions.get(base_name, 0) + impact

        result = []
        for feat, val in sorted(contributions.items(), key=lambda x: abs(x[1]), reverse=True)[:8]:
            result.append({
                'feature': feat,
                'label': FEATURE_LABELS.get(feat, feat),
                'impact': round(val, 4),
                'direction': 'positive' if val > 0 else 'negative',
            })
        return result

    return []


def _map_feature_name(transformed_name: str) -> str:
    for cat in CATEGORICAL_FEATURES:
        if transformed_name.startswith(cat + '_'):
            return cat
    return transformed_name


def list_models() -> list:
    models = []
    for meta_file in sorted(MODELS_DIR.glob("*_meta.json"), reverse=True):
        with open(meta_file, 'r', encoding='utf-8') as f:
            meta = json.load(f)
        models.append(meta)
    return models


def activate_model(version: str, model_type: str) -> bool:
    model_path = MODELS_DIR / f"model_{model_type}_{version}.joblib"
    if not model_path.exists():
        return False
    _set_active_model(version, model_type)
    return True


def get_active_model_info() -> dict | None:
    active_path = MODELS_DIR / "active_model.json"
    if not active_path.exists():
        return None
    with open(active_path) as f:
        active = json.load(f)
    version = active['version']
    model_type = active['model_type']
    meta_path = MODELS_DIR / f"model_{model_type}_{version}_meta.json"
    if not meta_path.exists():
        return None
    with open(meta_path, 'r', encoding='utf-8') as f:
        return json.load(f)
