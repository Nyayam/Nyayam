"""DETERMINISTIC journey engine (FR8-FR10; constraint C1; DEC-015).

Pure functions over the active, published knowledge release: route, rights, duties, documents,
authorities, timelines, branches, next steps and the checklist. MUST NOT import app.classify,
app.retrieval, app.explain or any ML library (import-linter contract; test T-JG-07). First code: W03-03
(Condition evaluator).
"""
