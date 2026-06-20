# CreditScore AI — Банковский кредитный скоринг

Система предсказания кредитных решений на основе машинного обучения.

## Стек

- **Backend**: Python 3.11+ · FastAPI · SQLite · SQLAlchemy (async)
- **ML**: scikit-learn · SHAP · Логистическая регрессия · Градиентный бустинг
- **Frontend**: React 18 · Vite · Tailwind CSS · Recharts · jQuery

## Быстрый старт

### 1. Бэкенд

```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

pip install -r requirements.txt
python main.py
```

API будет доступен на **http://localhost:8000**  
Swagger: **http://localhost:8000/docs**

При первом запуске автоматически:
- генерируется синтетический датасет (5000 строк)
- обучается начальная модель (Gradient Boosting)

### 2. Фронтенд

```bash
cd frontend
npm install
npm run dev
```

Откройте **http://localhost:5173**

## Функции

| Страница     | Описание |
|:-------------|:---------|
| Скоринг      | Форма заявки с пошаговым вводом данных, скоринговый балл и объяснение SHAP |
| Дашборд      | Статистика решений, распределение баллов, динамика заявок |
| История      | Таблица всех заявок с детальным просмотром |
| Обучение     | Загрузка CSV, обучение модели, метрики, версионирование |

## CSV-формат для обучения

Требуемые столбцы:

```
age, income, work_experience, loan_amount, loan_term,
has_other_loans, overdue_count, loan_purpose, employment_type,
education, marital_status, dependents, target
```

Значения `loan_purpose`: `mortgage`, `car`, `consumer`, `business`, `education`, `refinancing`  
Значения `employment_type`: `employed`, `self_employed`, `business_owner`, `pensioner`, `unemployed`  
Значения `education`: `secondary`, `vocational`, `bachelor`, `master`, `phd`  
Значения `marital_status`: `single`, `married`, `divorced`, `widowed`  
`target`: 1 = одобрено, 0 = отказано

### Генерация тестового датасета

```bash
cd backend
mkdir data
python generate_dataset.py
# Создаёт data/synthetic_dataset.csv (5000 строк)
```

## API

```
POST /api/scoring/predict          — предсказание по заявке
GET  /api/scoring/applications     — список заявок
GET  /api/scoring/applications/{id}— детали заявки
POST /api/training/train           — обучение модели (multipart/form-data)
GET  /api/training/models          — список версий
POST /api/training/models/{v}/activate — активация версии
GET  /api/training/active          — активная модель
GET  /api/history/dashboard        — статистика дашборда
```

## Структура проекта

```
банковский скоринг/
├── backend/
│   ├── main.py               # FastAPI + lifespan (auto-bootstrap)
│   ├── schemas.py            # Pydantic-схемы
│   ├── generate_dataset.py   # Генератор синтетических данных
│   ├── requirements.txt
│   ├── models/
│   │   ├── ml_model.py       # Обучение, предсказание, SHAP-объяснение
│   │   └── database.py       # SQLite модели
│   ├── routers/
│   │   ├── scoring.py        # Эндпоинты скоринга
│   │   ├── training.py       # Эндпоинты обучения
│   │   └── history.py        # Эндпоинты истории
│   ├── data/                 # SQLite БД + датасеты
│   └── saved_models/         # Сохранённые модели + метаданные
└── frontend/
    ├── src/
    │   ├── pages/            # ScoringPage, DashboardPage, HistoryPage, TrainingPage
    │   ├── components/       # ScoreGauge, ExplanationChart, FormField
    │   ├── api.js            # Axios-клиент
    │   └── App.jsx
    ├── package.json
    └── vite.config.js        # Proxy /api → localhost:8000
```
