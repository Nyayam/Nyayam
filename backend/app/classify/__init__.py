"""Local situation classifier (FR2; DEC-033).

e5-small + logistic regression with TF-IDF fallback, loaded ONLY from verified local files (SHA-256,
offline env; DEC-031). Never loads by Hugging Face Hub ID.

- ``classifier.py`` (W03-08): ``load_classifier`` and ``SituationClassifier.predict``, which returns a ranked
  ``Prediction`` and the exact artifacts that produced it.
- ``artifacts.py``: unpickles the team-trained artifacts with an allow-list, after SHA-256 verification.

The confidence policy and the API (``/situations``) follow in W04-09.
"""
