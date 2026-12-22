/**
 * Returns the sentences in `files` where a thing is the subject of an action, and the sentences
 * with too many subordinate clauses. An action is any verb that isn't a copula:
 * "The host holds data" and "The page is read by a query" are findings, and "A page is 4 KiB",
 * "Data is stored on the host", and "The record is written by a user" are not. There are three
 * rules:
 *
 * - `made-up-actor`: the subject isn't a person, as in "Storage keeps it sealed", or a thing is
 *   named after "by" in a passive, as in "The page is read by a query".
 * - `vague-subject`: the subject is "it", "this", "that", or "which", as in "It sends the write".
 * - `stacked-clauses`: a sentence with more than `maxClauses` subordinate clauses. A relative
 *   clause, an adverbial clause, a complement clause, and a clause after "to" each count as one.
 *   You get one finding for the sentence, on the line of its first word, with the count in
 *   `clauses`.
 *
 * A person is a pronoun such as "you", a word in `people`, a name that spaCy tags as a person or
 * as a company, or a clause such as "whoever runs the host". A bare singular noun after "by", as
 * in "sorted by key", is read as a manner, and isn't flagged.
 *
 * Each sentence is parsed with spaCy in `actors.py`. The findings of each paragraph are kept in
 * `node_modules/.cache/repo-defaults/actors.json` under `root`, so the next run parses only the
 * paragraphs that changed, and needs no spaCy when none did. To choose the Python, set `PYTHON`.
 * When `PYTHON` isn't set, pinned versions of spaCy and its `en_core_web_sm` model are installed
 * once, in about 10 s, in a virtual environment in `repo-defaults` under `XDG_CACHE_HOME`, or
 * under `~/.cache`. An `Error` with the install commands is thrown when that install fails, and
 * when the Python in `PYTHON` can't load spaCy or its model.
 *
 * In Markdown, fenced code, headings, quotes, and the project lead's prose between human markers
 * are skipped. Each list item and each table cell is read on its own, so a list item is never
 * read as part of the next one. A verb inside a link's text isn't flagged, and neither is a table
 * cell of up to three words with no period, because spaCy reads a label such as "Package
 * interfaces" as a clause. In a JavaScript or TypeScript file, each comment is read without
 * its `@example` and without the name after a tag such as `@param`. Each string literal of four
 * words or more is read too, except code and import paths. To keep a flagged line, put
 * `<!-- actor-ok: reason -->` on it or on the line before. In code, write `// actor-ok: reason`
 * there instead.
 *
 * @example
 * const findings = checkActors([join(root, 'README.md')], { root, people: ['signer'] });
 */
export declare function checkActors(files: readonly string[], options: checkActors.Options): checkActors.Finding[];
export declare namespace checkActors {
    /** The sentence shape that a finding breaks. */
    type Rule = Finding['rule'];
    /**
     * A flagged sentence in a file. Its `path` is relative to `root`. Its `line` is the line of the
     * verb, or of the first word for `stacked-clauses`.
     */
    type Finding = {
        path: string;
        line: number;
        text: string;
    } & ({
        rule: 'made-up-actor' | 'vague-subject';
        verb: string;
        subject: string;
    } | {
        rule: 'stacked-clauses';
        clauses: number;
    });
    type Options = {
        /** The directory that each `Finding.path` is relative to. */
        root: string;
        /**
         * Nouns for people to add to the defaults, in singular form. The defaults are pronouns and
         * generic words such as `user` and `reviewer`. Add the roles your docs use, such as `owner`
         * or `signer`. You can't use WordNet in place of this list, because "host", "server",
         * "client", and "browser" are filed under person in WordNet.
         */
        people?: readonly string[] | undefined;
        /**
         * The most subordinate clauses that are allowed in one sentence. The default is 3.
         */
        maxClauses?: number | undefined;
        /** Absolute paths of files to leave out of each rule. */
        skip?: Partial<Record<Rule, readonly string[]>> | undefined;
    };
}
