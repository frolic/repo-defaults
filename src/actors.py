"""Find things that are the subject of an action in prose.

`checkActors` in actors.ts runs this file. It reads JSON on stdin:

    { "files": [{ "path": "...", "text": "..." }], "people": [...], "maxClauses": 3, "cache": "..." }

and writes a JSON array of findings on stdout. The findings of each paragraph are kept in the
`cache` file, keyed by the paragraph's text, so a second run parses only the paragraphs that
changed. A change to this file, to `people`, to `maxClauses`, or to the spaCy or model version
starts a new cache. A batch of `PARALLEL_FROM` paragraphs or more is parsed in one process per
core, up to `MAX_PROCESSES`.

The output is:

    [{ "path", "line", "rule", "text", "verb", "subject" }]

A stacked-clauses finding has `clauses` in place of `verb` and `subject`.

spaCy's dependency parse decides each rule. The two actor rules read only a lexical verb: spaCy's
`VERB`, not a copula or an auxiliary (`AUX`).

- made-up-actor: an active verb's subject isn't a person, or a thing is named after "by" in a
  passive (spaCy's `agent`), as in "the page is read by a query".
- vague-subject: an active verb's subject is "it", "this", "that", or "which".
- stacked-clauses: a sentence has more than `maxClauses` subordinate clauses. Each `VERB` or `AUX`
  whose dependency is in `SUBORDINATE` counts as one clause. The finding is on the line of the
  sentence's first word.

A person is a word in `people`, a `PERSON` or `ORG` entity, or a clausal subject ("whoever runs
the host") whose own subject is a person. A conjoined verb takes the subject of the verb it joins,
and a relative clause takes the noun it describes. A passive with no "by" phrase ("data is stored
on the host") and a "by" phrase with a bare singular noun ("sorted by key", "by default") are not
flagged.

Three misreadings of a noun as a verb are left out: a verb that is itself a word in `people` ("the
project lead chooses", with `lead` in `people`), a verb inside a link's text ("[Package
interfaces](...)"), and a table cell of fewer than `SHORTEST_CELL` words with no period ("The
database tests"). A link's text is still the subject of a verb after the link.

A Markdown file is read as prose. In any other file, the JavaScript or TypeScript source is
scanned: each comment is read as prose, without its `@example` and without the names after tags
such as `@param`, and so is each string literal that holds a sentence.
"""

import hashlib
import json
import os
import re
import sys

# A batch is parsed in at most this many processes. On 232,000 words on 4 cores, 1 process takes
# 20 s, 2 take 12 s, and 4 take 7 s.
MAX_PROCESSES = 4
# Fewer paragraphs than this are parsed in one process, because each new process loads the model
# again, in about a second.
PARALLEL_FROM = 500


def load_model():
    """Load spaCy's English model. The load takes about a second, so `main` calls this only when a
    paragraph isn't in the cache."""
    try:
        import spacy
    except ImportError:
        sys.stderr.write("missing: spacy\n")
        sys.exit(3)
    try:
        return spacy.load("en_core_web_sm")
    except OSError:
        sys.stderr.write("missing: en_core_web_sm\n")
        sys.exit(4)


VAGUE = {"it", "this", "that", "which"}
RELATIVE = {"that", "which", "who", "whom"}
SUBORDINATE = {"relcl", "advcl", "acl", "ccomp", "csubj", "xcomp"}

FENCE = re.compile(r"^\s*(```|~~~)")
HEADING = re.compile(r"^\s*#{1,6}\s")
TABLE_RULE = re.compile(r"^[\s|:-]+$")
ITEM = re.compile(r"^\s*(?:[-*+]|\d+[.)])\s+")

WORD = re.compile(r"[A-Za-z_$][\w$]*")
NUMBER = re.compile(r"[\w.]+")
REGEX_AFTER = {
    "return", "typeof", "case", "do", "else", "in", "of", "new", "delete", "void", "throw",
    "yield", "await", "instanceof",
}  # fmt: skip
VALUE = "value"
TAG = re.compile(r"^\s*@([\w-]+)\s*(?:\{[^}]*\}\s*)?")
NAMED_TAGS = {"param", "property", "prop", "arg", "argument", "template", "typeParam"}
DIRECTIVE = re.compile(r"^\s*(?:(?:eslint|oxlint)[\w-]*|(?:biome|prettier)-ignore\S*|(?:istanbul|c8|v8) ignore)")
SQL = re.compile(
    r"^\s*(?:SELECT|INSERT|UPDATE|DELETE|CREATE|WITH|DROP|ALTER|PRAGMA)\b|\bSELECT\b.*\bFROM\b|\bINSERT INTO\b|\bDELETE FROM\b"
)
# A word with a Tailwind variant, arbitrary value, or modifier, such as `sm:grid`, `top-[50%]`, or `bg-canvas/80`.
CLASS_WORD = re.compile(r"^[a-z0-9-]*(?::|\[|/|-)[a-z0-9:\[\]()%/.!-]*$")
# Marks around a link's text, from the Unicode private use area. `unmark` removes them before the parse.
LINK_START = "\ue000"
LINK_END = "\ue001"
MARK = re.compile(f"[{LINK_START}{LINK_END}]")
# A table cell with fewer words than this and no period is a label, not a sentence.
SHORTEST_CELL = 4
CODE_LIKE = re.compile(r"=>|\{|^\s*(?:[/.#]|[a-z][\w+.-]*://)")


def mask(line: str) -> str:
    """Replace the parts of a line that aren't the author's sentences."""
    line = line.replace("’", "'")
    line = re.sub(r"<!--.*?-->", "", line)
    line = re.sub(r"\{/\*.*?\*/\}", "", line)
    line = re.sub(r"\{@\w+[^}]*\}", "Code", line)
    line = re.sub(r"^\s*\*\*[^*]+:\*\*\s*", "", line)
    line = re.sub(r"`[^`]*`", "Code", line)
    line = re.sub(r'"[^"]*"|“[^”]*”', "Quote", line)
    line = re.sub(r"!?\[([^\]]*)\]\([^)]*\)", rf"{LINK_START}\1{LINK_END}", line)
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


def unit(parts: list[tuple[int, str]]):
    """Join (line number, text) parts into one text, with the offset where each line starts."""
    starts = []
    texts = []
    offset = 0
    for number, part in parts:
        starts.append((offset, number))
        texts.append(part)
        offset += len(MARK.sub("", part)) + 1
    return " ".join(texts), starts


def unmark(text: str):
    """Return the text without the marks around each link's text, and the (start, end) of each link."""
    plain = ""
    links = []
    start = 0
    for part in re.split(f"([{LINK_START}{LINK_END}])", text):
        if part == LINK_START:
            start = len(plain)
        elif part == LINK_END:
            links.append((start, len(plain)))
        else:
            plain += part
    return plain, links


def is_label(cell: str) -> bool:
    return len(cell.split()) < SHORTEST_CELL and not cell.endswith((".", "!", "?"))


def blocks(lines):
    """Yield (text, line starts) for each paragraph, list item, and table cell in numbered lines."""
    fenced = False
    current: list[tuple[int, str]] = []

    def flush():
        if current:
            yield unit(current)
            current.clear()

    for number, line in lines:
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
                if cell and not is_label(MARK.sub("", cell)):
                    yield cell, [(0, number)]
            continue
        if ITEM.match(line):
            yield from flush()
            line = ITEM.sub("", line)
        current.append((number, mask(line).strip()))
    yield from flush()


def read_template(text: str, i: int, parts: list[list]):
    """Read a template literal from `i` into `parts` up to its end or its next `${`.

    Returns the index after what was read, and whether the literal ended.
    """
    while i < len(text):
        c = text[i]
        if c == "\\" and i + 1 < len(text):
            following = text[i + 1]
            if following == "\n":
                parts.append([parts[-1][0] + 1, ""])
            else:
                parts[-1][1] += " " if following in "ntr" else following
            i += 2
        elif c == "`":
            return i + 1, True
        elif text.startswith("${", i):
            parts[-1][1] += "Code"
            return i + 2, False
        elif c == "\n":
            parts.append([parts[-1][0] + 1, ""])
            i += 1
        else:
            parts[-1][1] += c
            i += 1
    return i, True


def scan(text: str):
    """Yield (kind, tokens, parts) for each comment and string literal in JavaScript or TypeScript.

    `kind` is "line", "block", "string", or "import". `tokens` is the number of code tokens before
    it, so the number is the same for two line comments with no code between them. `parts` is a
    list of (line number, text).
    """
    i = 0
    line = 1
    tokens = 0
    previous = ""
    before = ""
    stack: list = []

    def take(token: str):
        nonlocal previous, before, tokens
        before, previous = previous, token
        tokens += 1

    def literal(parts, tag=""):
        is_import = previous in ("from", "import") or (previous == "(" and before in ("import", "require"))
        is_sql = tag == "sql" or SQL.search(" ".join(part for _, part in parts))
        kind = "import" if is_import else "code" if is_sql else "string"
        return kind, tokens, [(number, part) for number, part in parts]

    def template(start: int, parts: list[list]):
        nonlocal line
        end, closed = read_template(text, start, parts)
        line = parts[-1][0]
        return end, closed

    while i < len(text):
        c = text[i]
        if c == "\n":
            line += 1
            i += 1
        elif c in " \t\r":
            i += 1
        elif text.startswith("//", i):
            end = text.find("\n", i)
            end = len(text) if end < 0 else end
            yield "line", tokens, [(line, text[i + 2 : end])]
            i = end
        elif text.startswith("/*", i):
            end = text.find("*/", i + 2)
            end = len(text) if end < 0 else end
            parts = text[i + 2 : end].split("\n")
            yield "block", tokens, [(line + k, part) for k, part in enumerate(parts)]
            line += len(parts) - 1
            i = end + 2
        elif c in "'\"":
            j = i + 1
            value = ""
            while j < len(text) and text[j] not in (c, "\n"):
                if text[j] == "\\" and j + 1 < len(text) and text[j + 1] != "\n":
                    value += " " if text[j + 1] in "ntr" else text[j + 1]
                    j += 2
                else:
                    value += text[j]
                    j += 1
            yield literal([(line, value)])
            take(VALUE)
            i = j + 1 if j < len(text) and text[j] == c else j
        elif c == "`":
            parts = [[line, ""]]
            tag = previous
            i, closed = template(i + 1, parts)
            if closed:
                yield literal(parts, tag)
                take(VALUE)
            else:
                stack.append(parts)
        elif c == "{":
            stack.append("{")
            take(c)
            i += 1
        elif c == "}":
            top = stack.pop() if stack else "{"
            if top == "{":
                take(c)
                i += 1
            else:
                if top[-1][0] != line:
                    top.append([line, ""])
                i, closed = template(i + 1, top)
                if closed:
                    yield literal(top)
                    take(VALUE)
                else:
                    stack.append(top)
        elif c == "/" and (
            previous in REGEX_AFTER or (previous not in (")", "]", "}") and not WORD.fullmatch(previous))
        ):
            j = i + 1
            in_class = False
            while j < len(text) and text[j] != "\n":
                if text[j] == "\\":
                    j += 1
                elif text[j] == "[":
                    in_class = True
                elif text[j] == "]":
                    in_class = False
                elif text[j] == "/" and not in_class:
                    break
                j += 1
            if j >= len(text) or text[j] == "\n":
                take(c)
                i += 1
                continue
            i = j + 1
            while i < len(text) and text[i].isalpha():
                i += 1
            take(VALUE)
        elif WORD.match(text, i):
            word = WORD.match(text, i).group()
            take(word)
            i += len(word)
        elif c.isdigit():
            i += len(NUMBER.match(text, i).group())
            take(VALUE)
        else:
            take(c)
            i += 1


def comment_lines(kind: str, parts):
    """Return a comment's (line number, text) lines, without markers, `@example`, and tag names."""
    out = []
    example = False
    for number, raw in parts:
        text = re.sub(r"^/*\s?", "", raw) if kind == "line" else re.sub(r"^\s*\*?\s?", "", raw)
        tag = TAG.match(text)
        if tag:
            out.append((number, ""))
            example = tag.group(1) == "example"
            text = text[tag.end():]
            if tag.group(1) in NAMED_TAGS:
                text = re.sub(r"^(?:\[[^\]]*\]|[\w$.]+)\s*(?:-\s*)?", "", text)
        if example:
            continue
        if DIRECTIVE.match(text):
            text = text.split(" -- ", 1)[1] if " -- " in text else ""
        if text.strip().startswith("actor-ok:"):
            text = ""
        out.append((number, text))
    out.append((parts[-1][0], ""))
    return out


def is_sentence(value: str) -> bool:
    words = value.split()
    is_class_list = sum(1 for word in words if CLASS_WORD.match(word)) * 2 >= len(words)
    return (
        len(words) >= 4
        and any(re.search(r"[A-Za-z]", word) for word in words)
        and not CODE_LIKE.search(value)
        and not is_class_list
    )


def script_units(text: str):
    """Yield (text, line starts) for each comment paragraph and sentence string in a source file."""
    group: list[tuple[int, str]] = []
    last = None
    for kind, tokens, parts in scan(text):
        if not (kind == "line" and last == (tokens, parts[0][0] - 1)):
            yield from blocks(group)
            group = []
        last = (tokens, parts[0][0]) if kind == "line" else None
        if kind == "line":
            group.extend(comment_lines(kind, parts)[:-1])
        elif kind == "block":
            yield from blocks(comment_lines(kind, parts))
        elif kind == "string" and is_sentence(" ".join(part for _, part in parts)):
            yield unit([(number, mask(part).strip()) for number, part in parts])
    yield from blocks(group)


def paragraphs(path: str, text: str):
    """Yield (text, line starts) for each piece of prose in a file.

    `line starts` maps each character offset where a source line begins to its line number.
    """
    lines = strip_human(text.split("\n"))
    if re.search(r"\.mdx?$", path) is None:
        yield from script_units("\n".join(lines))
        return
    if lines and lines[0].strip() == "---":
        for end in range(1, len(lines)):
            if lines[end].strip() == "---":
                lines = [""] * (end + 1) + lines[end + 1 :]
                break
    yield from blocks(enumerate(lines, 1))


def line_of(starts, offset: int) -> int:
    number = starts[0][1]
    for start, line in starts:
        if start > offset:
            break
        number = line
    return number


def is_person(token, people: set[str]) -> bool:
    if token.ent_type_ in ("PERSON", "ORG"):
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


def agent_of(verb):
    """Return the noun in a passive verb's "by" phrase, unless it is a bare singular noun."""
    for child in verb.children:
        if child.dep_ == "agent":
            noun = next((word for word in child.children if word.dep_ == "pobj"), None)
            if noun is None or (noun.tag_ == "NN" and not any(True for _ in noun.lefts)):
                return None
            return noun
    return None


def phrase(token) -> str:
    doc = token.doc
    if token.dep_ in ("csubj", "csubjpass"):
        return doc[token.left_edge.i : token.right_edge.i + 1].text
    return doc[token.left_edge.i : token.i + 1].text


def findings(doc, people: set[str], links: list[tuple[int, int]]):
    for verb in doc:
        if verb.pos_ != "VERB" or verb.text.lower() in people:
            continue
        if any(start <= verb.idx < end for start, end in links):
            continue
        if any(child.dep_ in ("auxpass", "agent") for child in verb.children):
            agent = agent_of(verb)
            if agent is not None and not is_person(agent, people):
                yield "made-up-actor", verb, agent
            continue
        subject = subject_of(verb)
        if subject is None or is_person(subject, people):
            continue
        if subject.dep_ == "nsubj" and subject.text.lower() in VAGUE:
            yield "vague-subject", verb, subject
        else:
            yield "made-up-actor", verb, subject


def clause_count(sentence) -> int:
    return sum(1 for token in sentence if token.dep_ in SUBORDINATE and token.pos_ in ("VERB", "AUX"))


def unit_findings(doc, links, people: set[str], max_clauses: int) -> list[dict]:
    """Return a paragraph's findings, each with `at`, the offset of its word in the paragraph."""
    out = []
    for sentence in doc.sents:
        clauses = clause_count(sentence)
        if clauses > max_clauses:
            out.append(
                {
                    "at": sentence[0].idx,
                    "rule": "stacked-clauses",
                    "text": sentence.text.strip(),
                    "clauses": clauses,
                }
            )
    for rule, verb, subject in findings(doc, people, links):
        out.append(
            {
                "at": verb.idx,
                "rule": rule,
                "text": verb.sent.text.strip(),
                "verb": verb.text,
                "subject": phrase(subject),
            }
        )
    return out


def versions() -> list:
    """Return the installed spaCy and model versions, read without importing spaCy."""
    from importlib.metadata import PackageNotFoundError, version

    out = []
    for package in ("spacy", "en_core_web_sm"):
        try:
            out.append(version(package))
        except PackageNotFoundError:
            out.append(None)
    return out


def read_cache(path: str | None, key: str) -> dict:
    if path is None:
        return {}
    try:
        with open(path, encoding="utf8") as file:
            cache = json.load(file)
    except (OSError, ValueError):
        return {}
    is_current = isinstance(cache, dict) and cache.get("key") == key
    return cache["units"] if is_current and isinstance(cache.get("units"), dict) else {}


def write_cache(path: str | None, key: str, units: dict):
    if path is None:
        return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    temporary = f"{path}.{os.getpid()}"
    with open(temporary, "w", encoding="utf8") as file:
        json.dump({"key": key, "units": units}, file)
    os.replace(temporary, path)


def main():
    request = json.load(sys.stdin)
    people = {word.lower() for word in request["people"]}
    max_clauses = request["maxClauses"]
    with open(__file__, "rb") as file:
        source = file.read()
    key = hashlib.sha256(
        source + json.dumps([sorted(people), max_clauses, versions()]).encode()
    ).hexdigest()
    units = []
    for file in request["files"]:
        for text, starts in paragraphs(file["path"], file["text"]):
            units.append((file["path"], text, starts, hashlib.sha256(text.encode()).hexdigest()))
    cached = read_cache(request.get("cache"), key)
    misses = list({digest: text for _, text, _, digest in units if digest not in cached}.items())
    if misses:
        nlp = load_model()
        processes = min(MAX_PROCESSES, os.cpu_count() or 1) if len(misses) >= PARALLEL_FROM else 1
        plain = [unmark(text) for _, text in misses]
        docs = nlp.pipe((text for text, _ in plain), n_process=processes, batch_size=256)
        for (digest, _), (_, links), doc in zip(misses, plain, docs):
            cached[digest] = unit_findings(doc, links, people, max_clauses)
    write_cache(request.get("cache"), key, {digest: cached[digest] for *_, digest in units})
    out = []
    for path, _, starts, digest in units:
        for finding in cached[digest]:
            out.append({"path": path, "line": line_of(starts, finding["at"]), **{
                name: value for name, value in finding.items() if name != "at"
            }})
    json.dump(out, sys.stdout)


if __name__ == "__main__":
    main()

