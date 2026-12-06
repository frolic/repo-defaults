"""Find made-up actors, agentless passives, and vague subjects in prose.

`checkActors` in actors.ts runs this file. It reads JSON on stdin:

    { "files": [{ "path": "...", "text": "..." }], "people": [...], "verbs": [...] }

and writes a JSON array of findings on stdout:

    [{ "path", "line", "rule", "text", "verb", "subject" }]

spaCy's dependency parse decides each rule:

- agentless-passive: a verb with an `auxpass` child and no `agent` child.
- made-up-actor: a verb whose subject isn't a person and whose lemma isn't in `verbs`.
- vague-subject: "it", "this", "that", or "which" as the subject of a verb outside `verbs`.

A conjoined verb takes the subject of the verb it joins, a relative clause takes the noun it
describes, and a clausal subject ("whoever runs the host") counts as a person when its own subject
is one.
"""

import json
import re
import sys

try:
    import spacy
except ImportError:
    sys.stderr.write("missing: spacy\n")
    sys.exit(3)

try:
    nlp = spacy.load("en_core_web_sm")
except OSError:
    sys.stderr.write("missing: en_core_web_sm\n")
    sys.exit(4)

VAGUE = {"it", "this", "that", "which"}
RELATIVE = {"that", "which", "who", "whom"}

FENCE = re.compile(r"^\s*(```|~~~)")
HEADING = re.compile(r"^\s*#{1,6}\s")
TABLE_RULE = re.compile(r"^[\s|:-]+$")
ITEM = re.compile(r"^\s*(?:[-*+]|\d+[.)])\s+")
COMMENT = re.compile(r"^\s*(?://+|/\*\*?|\*/?)\s?(.*)$")


def mask(line: str) -> str:
    """Replace the parts of a line that aren't the author's sentences."""
    line = line.replace("’", "'")
    line = re.sub(r"<!--.*?-->", "", line)
    line = re.sub(r"\{/\*.*?\*/\}", "", line)
    line = re.sub(r"`[^`]*`", "Code", line)
    line = re.sub(r'"[^"]*"|“[^”]*”', "Quote", line)
    line = re.sub(r"!?\[([^\]]*)\]\([^)]*\)", r"\1", line)
    line = re.sub(r"</?[A-Za-z][^>]*>", "", line)
    line = re.sub(r"\*\*|__|(?<!\w)[*_]|[*_](?!\w)", "", line)
    return line


def strip_human(lines: list[str]) -> list[str]:
    """Blank the project lead's own prose, between human markers, keeping the line count."""
    out = []
    inside = False
    for line in lines:
        kept = ""
        rest = line
        while rest:
            if inside:
                end = re.search(r"<!-- /human -->|\{/\* /human \*/\}", rest)
                if end is None:
                    rest = ""
                else:
                    inside = False
                    rest = rest[end.end():]
            else:
                start = re.search(r"<!-- human -->|\{/\* human \*/\}", rest)
                if start is None:
                    kept += rest
                    rest = ""
                else:
                    kept += rest[: start.start()]
                    inside = True
                    rest = rest[start.end():]
        out.append(kept)
    return out


def paragraphs(path: str, text: str):
    """Yield (text, line starts) for each paragraph, list item, and table cell in a file.

    `line starts` maps each character offset where a source line begins to its line number.
    """
    markdown = re.search(r"\.mdx?$", path) is not None
    lines = strip_human(text.split("\n"))
    if markdown and lines and lines[0].strip() == "---":
        for end in range(1, len(lines)):
            if lines[end].strip() == "---":
                lines = [""] * (end + 1) + lines[end + 1 :]
                break
    fenced = False
    current: list[tuple[int, str]] = []

    def flush():
        if current:
            starts = []
            parts = []
            offset = 0
            for number, part in current:
                starts.append((offset, number))
                parts.append(part)
                offset += len(part) + 1
            yield " ".join(parts), starts
            current.clear()

    for index, raw in enumerate(lines):
        number = index + 1
        if markdown:
            line = raw
        else:
            comment = COMMENT.match(raw)
            if comment is None:
                yield from flush()
                continue
            line = comment.group(1)
        if FENCE.match(line):
            yield from flush()
            fenced = not fenced
            continue
        if fenced:
            continue
        if not line.strip() or HEADING.match(line):
            yield from flush()
            continue
        if line.lstrip().startswith("|"):
            yield from flush()
            if TABLE_RULE.match(line):
                continue
            for cell in line.strip().strip("|").split("|"):
                cell = mask(cell).strip()
                if cell:
                    yield cell, [(0, number)]
            continue
        if ITEM.match(line):
            yield from flush()
            line = ITEM.sub("", line)
        current.append((number, mask(line).strip()))
    yield from flush()


def line_of(starts, offset: int) -> int:
    number = starts[0][1]
    for start, line in starts:
        if start > offset:
            break
        number = line
    return number


def is_person(token, people: set[str]) -> bool:
    if token.ent_type_ == "PERSON":
        return True
    if token.lemma_.lower() in people or token.text.lower() in people:
        return True
    if token.dep_ == "csubj" or token.pos_ in ("VERB", "AUX"):
        inner = next((child for child in token.children if child.dep_ in ("nsubj", "nsubjpass")), None)
        return inner is not None and is_person(inner, people)
    return False


def subject_of(verb):
    """Return the verb's subject, following conjoined verbs and relative clauses."""
    while True:
        for child in verb.children:
            if child.dep_ in ("nsubj", "csubj"):
                if child.dep_ == "nsubj" and child.text.lower() in RELATIVE and verb.dep_ == "relcl":
                    return verb.head
                return child
        if verb.dep_ == "conj" and verb.head.pos_ in ("VERB", "AUX") and not any(
            child.dep_ in ("nsubjpass", "expl") for child in verb.children
        ):
            verb = verb.head
            continue
        return None


def phrase(token) -> str:
    doc = token.doc
    if token.dep_ in ("csubj", "csubjpass"):
        return doc[token.left_edge.i : token.right_edge.i + 1].text
    return doc[token.left_edge.i : token.i + 1].text


def findings(doc, people: set[str], verbs: set[str]):
    for verb in doc:
        if verb.pos_ not in ("VERB", "AUX"):
            continue
        deps = {child.dep_ for child in verb.children}
        if "auxpass" in deps:
            if "agent" not in deps:
                subject = next((c for c in verb.children if c.dep_ in ("nsubjpass", "csubjpass")), None)
                yield "agentless-passive", verb, subject
            continue
        if verb.lemma_.lower() in verbs:
            continue
        subject = subject_of(verb)
        if subject is None or is_person(subject, people):
            continue
        if subject.dep_ == "nsubj" and subject.text.lower() in VAGUE:
            yield "vague-subject", verb, subject
        else:
            yield "made-up-actor", verb, subject


def main():
    request = json.load(sys.stdin)
    people = {word.lower() for word in request["people"]}
    verbs = {word.lower() for word in request["verbs"]}
    units = []
    for file in request["files"]:
        for text, starts in paragraphs(file["path"], file["text"]):
            units.append((file["path"], text, starts))
    out = []
    for (path, text, starts), doc in zip(units, nlp.pipe(text for _, text, _ in units)):
        for rule, verb, subject in findings(doc, people, verbs):
            out.append(
                {
                    "path": path,
                    "line": line_of(starts, verb.idx),
                    "rule": rule,
                    "text": verb.sent.text.strip(),
                    "verb": verb.text,
                    "subject": phrase(subject) if subject is not None else None,
                }
            )
    json.dump(out, sys.stdout)


main()
