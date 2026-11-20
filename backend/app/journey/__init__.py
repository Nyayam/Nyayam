"""DETERMINISTIC journey engine (FR8-FR10; constraint C1; DEC-015).

Pure functions over the active, published knowledge release: route, rights, duties, documents,
authorities, timelines, branches, next steps and the checklist. MUST NOT import app.classify,
app.retrieval, app.explain or any ML library (import-linter contract; test T-JG-07).

The Condition evaluator lives in ``app.knowledge.conditions`` (W03-03), because graph rule G7 needs it too.
The engine imports it from there. The engine's first code here is the journey builder (W04-05).
"""
