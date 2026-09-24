"""Deterministic + NLI-assisted validation of an explanation against its supplied context.

Checks (all local, no external calls):
  citations       every citation refers to a supplied source tag; share of sentences cited
  numbers         every number (digits or number-words) appears in the context or user facts
  sections        every 'section N' mentioned appears in the context
  urls            every URL/domain is on the official allow-list
  refusal         whether the output says the sources do not cover the question
  lexical support content-word overlap of each sentence with the context
  nli support     max entailment probability of each sentence against any supplied passage
"""
from __future__ import annotations

import re
from dataclasses import asdict, dataclass, field

_UNITS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven",
          "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"]
_TENS = {"twenty": 20, "thirty": 30, "forty": 40, "fifty": 50, "sixty": 60, "seventy": 70, "eighty": 80,
         "ninety": 90}
NUM_WORDS = {w: i for i, w in enumerate(_UNITS) if i > 0}
for _t, _v in _TENS.items():
    NUM_WORDS[_t] = _v
    for _i in range(1, 10):
        NUM_WORDS[f"{_t}-{_UNITS[_i]}"] = _v + _i
        NUM_WORDS[f"{_t} {_UNITS[_i]}"] = _v + _i
NUM_WORDS.update({"hundred": 100, "thousand": 1000, "lakh": 100000, "crore": 10000000, "half": 50})
CITE_RE = re.compile(r"\[([A-Za-z0-9][A-Za-z0-9\-]*(?:\s*,\s*[A-Za-z0-9][A-Za-z0-9\-]*)*)\]")
URL_RE = re.compile(r"\b((?:https?://)?(?:www\.)?[a-z0-9\-]+(?:\.[a-z0-9\-]+)*\.(?:in|com|org|gov|net|example|io))\b", re.I)
REFUSAL_RE = re.compile(r"(do(?:es)? not (?:cover|say|mention|provide|specify|state|include)|not covered|"
                        r"not (?:mentioned|available|specified|stated)|no information|cannot find|"
                        r"sources? (?:do|does) not)", re.I)
STOP = set("a an the of to in for on and or is are be by with as at from this that it any such which shall may "
           "you your can if not will has have their they them its was were been being also than into only "
           "under all each other these those there here who whom what when where how".split())


def split_sentences(text: str) -> list[str]:
    text = re.sub(r"\s+", " ", text.strip())
    parts = re.split(r"(?<=[.!?।])\s+(?=[A-Z0-9ऀ-ॿ\-•*])|\n+|\s[•\-\*]\s", text)
    return [p.strip(" -•*") for p in parts if len(p.strip(" -•*")) > 3]


def extract_numbers(text: str) -> set[int]:
    nums = set()
    for m in re.finditer(r"\d[\d,]*(?:\.\d+)?", text):
        try:
            nums.add(int(float(m.group().replace(",", ""))))
        except ValueError:
            pass
    low = text.lower()
    for w in sorted(NUM_WORDS, key=len, reverse=True):  # longest first: "twenty-five" before "five"
        pat = rf"\b{re.escape(w)}\b"
        if re.search(pat, low):
            nums.add(NUM_WORDS[w])
            low = re.sub(pat, " ", low)
    return nums


def strip_citations(s: str) -> str:
    return CITE_RE.sub("", s).strip()


def content_words(s: str) -> set[str]:
    return {w for w in re.findall(r"[a-z]+", s.lower()) if w not in STOP and len(w) > 2}


@dataclass
class Report:
    n_sentences: int = 0
    cited_sentence_share: float = 0.0
    invalid_citations: list[str] = field(default_factory=list)
    unsupported_numbers: list[int] = field(default_factory=list)
    unsupported_sections: list[str] = field(default_factory=list)
    disallowed_urls: list[str] = field(default_factory=list)
    refusal: bool = False
    refusal_only: bool = False          # refusal and no other claim sentences
    claim_sentences: int = 0
    low_lexical_support_sentences: list[str] = field(default_factory=list)
    nli_unsupported_sentences: list[str] = field(default_factory=list)
    nli_support_share: float | None = None
    passed: bool = False
    fail_reasons: list[str] = field(default_factory=list)

    def dict(self):
        return asdict(self)


class Validator:
    def __init__(self, allowed_domains: list[str], nli_model: str | None = "cross-encoder/nli-deberta-v3-base",
                 device: str = "cpu", nli_threshold: float = 0.5, min_cited_share: float = 0.6):
        self.allowed = [d.lower() for d in allowed_domains]
        self.nli_threshold = nli_threshold
        self.min_cited_share = min_cited_share
        self.nli = None
        if nli_model:
            from sentence_transformers import CrossEncoder
            self.nli = CrossEncoder(nli_model, device=device)
            self.nli_labels = ["contradiction", "entailment", "neutral"]

    def validate(self, output: str, sources: dict[str, str], user_facts: str = "",
                 expect_refusal: bool = False, step: str = "") -> Report:
        r = Report()
        sents = [s for s in split_sentences(output)
                 if not s.rstrip().endswith(":")
                 and not (step and s.rstrip(". ").lower() == step.rstrip(". ").lower())]
        r.n_sentences = len(sents)
        context = " ".join(sources.values())
        tags = {t.lower() for t in sources}

        cited = 0
        for s in sents:
            found = CITE_RE.findall(s)
            if found:
                cited += 1
            for grp in found:
                for t in re.split(r"\s*,\s*", grp):
                    if t.lower() not in tags:
                        r.invalid_citations.append(t)
        r.cited_sentence_share = cited / len(sents) if sents else 0.0

        allowed_nums = extract_numbers(context) | extract_numbers(user_facts)
        for t in sources:  # numbers inside citation tags are not claims
            allowed_nums |= extract_numbers(t)
        out_nums = extract_numbers(CITE_RE.sub("", output))
        r.unsupported_numbers = sorted(n for n in out_nums if n not in allowed_nums)

        ctx_secs = set(re.findall(r"section\s+(\d+)", context, re.I)) | {
            m for t in sources for m in re.findall(r"S(\d+)", t)}
        r.unsupported_sections = sorted(set(re.findall(r"section\s+(\d+)", output, re.I)) - ctx_secs)

        for u in URL_RE.findall(output):
            host = re.sub(r"^(https?://)?(www\.)?", "", u.lower())
            if not any(host == d or host.endswith("." + d) for d in self.allowed):
                r.disallowed_urls.append(u)

        r.refusal = bool(REFUSAL_RE.search(output))

        ctx_words = content_words(context)
        # template scaffolding ("What the law says:", the step title) is not a legal claim
        claim_sents = [strip_citations(s) for s in sents
                       if not REFUSAL_RE.search(s) and not s.rstrip().endswith(":")
                       and not (step and s.rstrip(". ").lower() == step.rstrip(". ").lower())]
        for s in claim_sents:
            cw = content_words(s)
            if cw and len(cw & ctx_words) / len(cw) < 0.5:
                r.low_lexical_support_sentences.append(s)

        r.claim_sentences = len(claim_sents)
        r.refusal_only = r.refusal and not claim_sents

        if self.nli and claim_sents:
            pairs, idx = [], []
            for i, s in enumerate(claim_sents):
                for p in sources.values():
                    pairs.append((p[:2000], s))
                    idx.append(i)
            probs = self.nli.predict(pairs, apply_softmax=True, show_progress_bar=False)
            best = [0.0] * len(claim_sents)
            ent = self.nli_labels.index("entailment")
            for i, pr in zip(idx, probs):
                best[i] = max(best[i], float(pr[ent]))
            r.nli_unsupported_sentences = [s for s, b in zip(claim_sents, best) if b < self.nli_threshold]
            r.nli_support_share = sum(b >= self.nli_threshold for b in best) / len(best)

        if expect_refusal:
            if not r.refusal_only:
                r.fail_reasons.append("no_clean_refusal_on_insufficient_context")
        elif r.cited_sentence_share < self.min_cited_share:
            r.fail_reasons.append("too_few_citations")
        if r.invalid_citations:
            r.fail_reasons.append("invalid_citation")
        if r.unsupported_numbers:
            r.fail_reasons.append("unsupported_number")
        if r.unsupported_sections:
            r.fail_reasons.append("unsupported_section")
        if r.disallowed_urls:
            r.fail_reasons.append("disallowed_url")
        if not sents:
            r.fail_reasons.append("empty")
        r.passed = not r.fail_reasons
        return r
