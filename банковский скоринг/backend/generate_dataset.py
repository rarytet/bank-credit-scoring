"""
Генерация синтетического датасета для кредитного скоринга.
~5000 строк с реалистичными корреляциями.
"""
import numpy as np
import pandas as pd

np.random.seed(42)
N = 5000

def generate():
    age = np.random.randint(20, 70, N)
    income = np.random.lognormal(mean=10.8, sigma=0.6, size=N).astype(int)
    income = np.clip(income, 15000, 500000)

    work_experience = np.clip(age - 22 + np.random.randint(-3, 4, N), 0, 45)

    loan_amount = np.random.lognormal(mean=12.5, sigma=0.8, size=N).astype(int)
    loan_amount = np.clip(loan_amount, 50000, 5000000)

    loan_term = np.random.choice([12, 24, 36, 48, 60, 84, 120], N,
                                  p=[0.05, 0.1, 0.2, 0.2, 0.25, 0.1, 0.1])

    has_other_loans = np.random.binomial(1, 0.35, N)

    overdue_count = np.zeros(N, dtype=int)
    mask_bad = np.random.random(N) < 0.25
    overdue_count[mask_bad] = np.random.randint(1, 10, mask_bad.sum())

    loan_purpose = np.random.choice(
        ['mortgage', 'car', 'consumer', 'business', 'education', 'refinancing'],
        N, p=[0.25, 0.2, 0.3, 0.1, 0.08, 0.07]
    )

    employment_type = np.random.choice(
        ['employed', 'self_employed', 'business_owner', 'pensioner', 'unemployed'],
        N, p=[0.55, 0.2, 0.1, 0.1, 0.05]
    )

    education = np.random.choice(
        ['secondary', 'vocational', 'bachelor', 'master', 'phd'],
        N, p=[0.15, 0.2, 0.35, 0.25, 0.05]
    )

    marital_status = np.random.choice(
        ['single', 'married', 'divorced', 'widowed'],
        N, p=[0.3, 0.5, 0.15, 0.05]
    )

    dependents = np.random.choice([0, 1, 2, 3, 4], N, p=[0.3, 0.25, 0.25, 0.15, 0.05])

    debt_to_income = loan_amount / (income * loan_term / 12)

    # Scoring logic (realistic credit decision)
    score = np.zeros(N)

    # Age factor
    score += np.where(age < 25, -0.3, 0)
    score += np.where((age >= 25) & (age <= 55), 0.2, 0)
    score += np.where(age > 55, -0.1, 0)

    # Income factor
    income_norm = (income - income.min()) / (income.max() - income.min())
    score += income_norm * 0.5

    # Work experience
    exp_norm = work_experience / 45
    score += exp_norm * 0.3

    # Debt-to-income
    score -= np.clip(debt_to_income, 0, 2) * 0.4

    # Overdue history
    score -= overdue_count * 0.25

    # Other loans
    score -= has_other_loans * 0.15

    # Employment type
    emp_bonus = {'employed': 0.2, 'self_employed': 0.05, 'business_owner': 0.1,
                 'pensioner': 0.1, 'unemployed': -0.5}
    score += np.array([emp_bonus[e] for e in employment_type])

    # Education
    edu_bonus = {'secondary': -0.05, 'vocational': 0.05, 'bachelor': 0.1,
                 'master': 0.15, 'phd': 0.2}
    score += np.array([edu_bonus[e] for e in education])

    # Loan purpose
    purpose_bonus = {'mortgage': 0.1, 'car': 0.05, 'consumer': 0.0,
                     'business': -0.05, 'education': 0.05, 'refinancing': 0.0}
    score += np.array([purpose_bonus[p] for p in loan_purpose])

    # Add noise
    score += np.random.normal(0, 0.15, N)

    # Convert to binary target
    prob = 1 / (1 + np.exp(-score * 2))
    target = (np.random.random(N) < prob).astype(int)

    df = pd.DataFrame({
        'age': age,
        'income': income,
        'work_experience': work_experience,
        'loan_amount': loan_amount,
        'loan_term': loan_term,
        'has_other_loans': has_other_loans,
        'overdue_count': overdue_count,
        'loan_purpose': loan_purpose,
        'employment_type': employment_type,
        'education': education,
        'marital_status': marital_status,
        'dependents': dependents,
        'target': target
    })

    return df


if __name__ == '__main__':
    df = generate()
    df.to_csv('data/synthetic_dataset.csv', index=False)
    print(f"Dataset generated: {len(df)} rows")
    print(f"Approval rate: {df['target'].mean():.1%}")
    print(df.head())
