"""Build a passage corpus from the official Gazette text of the Consumer Protection Act, 2019.

Source: Gazette of India Extraordinary, Part II Section 1, No. 54, 9 August 2019
        (downloaded from egazette.gov.in, file ml/corpus/consumer_protection_act_2019_gazette.pdf).

Chunking rules (the same rules proposed for the production ingestion pipeline):
  * one passage per section;
  * section 2 (definitions) is split into one passage per defined term;
  * sections longer than MAX_CHARS are split at sub-section "(n)" boundaries;
  * gazette page furniture (headers, Hindi masthead transliteration debris) is removed.

Output: ml/corpus/cpa2019_passages.jsonl  {id, source_id, section, clause, chapter, text}
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import CORPUS_DIR  # noqa: E402

SOURCE_ID = "SRC-CPA-2019-GAZ"
MAX_CHARS = 1400
N_SECTIONS = 107

NOISE = re.compile(
    r"(GAZETTE OF INDIA|^SEC\. 1\]|PART II|REGISTERED NO|PUBLISHED\s+BY|EXTRAORDINARY|"
    r"Separate paging|^No\. 54\]|^MINISTRY OF LAW|^\(Legislative Department\)|^New Delhi, the|"
    r"received the assent|^_+$)")


def clean_lines(raw: str) -> list[str]:
    out = []
    for line in raw.splitlines():
        s = line.strip()
        if not s or NOISE.search(s):
            continue
        # drop transliterated-Hindi masthead debris (high share of unusual symbols)
        odd = sum(ch in "/\\;`~^¼½@]" or ord(ch) > 0x2000 for ch in s)
        if len(s) < 120 and odd / max(len(s), 1) > 0.08:
            continue
        out.append(s)
    return out


def split_sections(lines: list[str]) -> dict[int, dict]:
    text = "\n".join(lines)
    sections, pos = {}, 0
    starts = []
    for n in range(1, N_SECTIONS + 1):
        m = re.compile(rf"^{n}\.\s", re.M).search(text, pos)
        if not m:
            raise RuntimeError(f"section {n} not found")
        starts.append((n, m.start()))
        pos = m.end()
    starts.append((None, len(text)))
    chapter = "PRELIMINARY"
    for (n, s), (_, e) in zip(starts, starts[1:]):
        body = text[s:e]
        # a chapter heading inside this block belongs to the NEXT section
        ch = re.search(r"\nCHAPTER [IVX]+\n([A-Z ,\-]+)\n", body)
        sections[n] = {"text": body[: ch.start()] if ch else body, "chapter": chapter}
        if ch:
            chapter = ch.group(1).strip()
    return sections


def split_long(sec_text: str) -> list[str]:
    if len(sec_text) <= MAX_CHARS:
        return [sec_text]
    parts = re.split(r"\n(?=\(\d+\)\s)", sec_text)
    chunks, cur = [], ""
    for p in parts:
        if cur and len(cur) + len(p) > MAX_CHARS:
            chunks.append(cur)
            cur = p
        else:
            cur = f"{cur}\n{p}" if cur else p
    if cur:
        chunks.append(cur)
    return chunks


def main():
    raw = (CORPUS_DIR / "cpa2019_raw.txt").read_text(encoding="utf-8")
    sections = split_sections(clean_lines(raw))
    passages = []
    for n, sec in sections.items():
        body = re.sub(r"[ \t]+", " ", sec["text"]).strip()
        if n == 2:
            clauses = re.split(r"\n(?=\(\d+\)\s*[\"“])", body)
            for c in clauses[1:]:
                num = re.match(r"\((\d+)\)", c).group(1)
                passages.append({"id": f"CPA2019-S2-{num}", "source_id": SOURCE_ID, "section": "2",
                                 "clause": num, "chapter": sec["chapter"], "text": c.replace("\n", " ")})
            continue
        for i, chunk in enumerate(split_long(body), 1):
            pid = f"CPA2019-S{n}" + (f"-P{i}" if len(split_long(body)) > 1 else "")
            passages.append({"id": pid, "source_id": SOURCE_ID, "section": str(n), "clause": None,
                             "chapter": sec["chapter"], "text": chunk.replace("\n", " ")})
    with open(CORPUS_DIR / "cpa2019_passages.jsonl", "w", encoding="utf-8") as f:
        for p in passages:
            f.write(json.dumps(p, ensure_ascii=False) + "\n")
    lens = [len(p["text"]) for p in passages]
    print(f"{len(passages)} passages from {len(sections)} sections; "
          f"chars min={min(lens)} median={sorted(lens)[len(lens)//2]} max={max(lens)}")


if __name__ == "__main__":
    main()
