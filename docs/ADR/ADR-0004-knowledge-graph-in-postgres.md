# ADR-0004: Knowledge graph as typed node and edge tables in PostgreSQL

- **Status:** Accepted — 24 September 2026 (team/mentor approval recorded in [DECISIONS.md](../DECISIONS.md))
- **Date:** 2026-09-24

## Context

The journey engine walks relationships such as `LifeEvent -HAS_PROCEDURE-> Procedure -NEXT_STEP-> Procedure`, `Procedure -REQUIRES-> Document`, `* -CITES-> Source` ([KNOWLEDGE_MODEL.md](../KNOWLEDGE_MODEL.md) §3). Estimated size: 5 life events × roughly 40–80 objects ≈ 200–400 nodes and under 2,000 edges. Queries are shallow and anchored: "for this life event and these answers, give me the ordered steps with their documents, authorities, timelines and citations". There are no open-ended graph analytics (no shortest paths across the whole graph, no community detection).

## Options considered

| Option | For | Against |
|---|---|---|
| **A. Node + edge tables in PostgreSQL**, traversal in application code over the (small) published snapshot | Same transactions and constraints as the rest of the data; allowed-triple rules as a foreign key; trivial to test | No graph query language; very deep or ad-hoc traversals would be clumsy (not needed) |
| B. Neo4j | Natural modelling, Cypher, good visual tooling | A second datastore to deploy, back up and keep consistent with PostgreSQL; no transactional link to the publish workflow; overkill at < 500 nodes |
| C. Apache AGE (graph extension for PostgreSQL) | Cypher inside PostgreSQL | Extension maturity and packaging risk; not in the standard pgvector image; team learning curve |
| D. Per-type relational tables with foreign keys (no generic edge table) | Strongest typing | Every new relationship type is a schema migration; harder to write generic integrity checks |

## Decision

**Option A.** A `knowledge_object` table (common header + JSONB payload validated by typed application models), a `relation` table (from_id, rel_type, to_id, properties), and a `relation_rule` table listing allowed `(from_type, rel_type, to_type)` triples enforced by a trigger. The journey engine loads the **active release** into an in-memory graph (a few hundred nodes, well under 1 MB), caches it per `release_id`, and performs traversal and condition evaluation in pure Python.

## Reason

At this size a graph database adds operational cost without adding capability. Loading the whole active release into memory makes the journey engine a **pure function** `journey(release, life_event, answers) → Journey`, which is the easiest thing to unit-test exhaustively — and the report requires the legal route to be deterministic and testable (§14).

## Trade-offs

- JSONB payloads are validated in the application, not by column types. Mitigation: the same Pydantic models run on every write path (API, import tool, CI), and a CHECK constraint enforces the `type` enum.
- If the knowledge base someday reaches tens of thousands of nodes, the in-memory approach should be revisited. Not expected within the capstone.

## Consequences

- Graph integrity rules G1–G9 run as Python functions over the in-memory snapshot, both in CI (on YAML drafts) and at release activation.
- A read-only graph visualisation for editors in the admin console can reuse React Flow (ADR-0002).
