/**
 * Returns the sentences in `files` that hide who acts. There are three rules:
 *
 * - `made-up-actor`: a thing does what a person does, as in "Storage can't read it".
 * - `agentless-passive`: a passive names no one, as in "The data is downloaded".
 * - `vague-subject`: "it", "this", "that", or "which" does what a person does.
 *
 * It parses each sentence with spaCy in `actors.py`. Set `PYTHON` to pick the Python; the default
 * is `python3`. It throws an `Error` with the install commands when Python, spaCy, or the
 * `en_core_web_sm` model is missing.
 *
 * It skips fenced code, headings, quotes, and the project lead's prose between human markers. It
 * reads each table cell as a sentence. To keep a flagged line, put `<!-- actor-ok: reason -->` on
 * it or on the line before.
 *
 * @example
 * const findings = checkActors([join(root, 'README.md')], { root, people: ['committer'] });
 */
export declare function checkActors(files: readonly string[], options: checkActors.Options): checkActors.Finding[];
export declare namespace checkActors {
    /** The sentence shape that a finding breaks. */
    type Rule = 'made-up-actor' | 'agentless-passive' | 'vague-subject';
    /**
     * A sentence that hides who acts. `path` is relative to `root`, `line` is the source line of
     * the verb, and `subject` is the subject's words, or `null` for a passive with no subject.
     */
    type Finding = {
        path: string;
        line: number;
        rule: Rule;
        text: string;
        verb: string;
        subject: string | null;
    };
    type Options = {
        /** The directory that each `Finding.path` is relative to. */
        root: string;
        /** Nouns for people to add to the defaults, such as `committer` or `owner`, in singular form. */
        people?: readonly string[] | undefined;
        /** Verbs a thing may do, to add to the defaults, such as `store` or `send`, as lemmas. */
        verbs?: readonly string[] | undefined;
        /** Absolute paths of files to leave out of each rule. */
        skip?: Partial<Record<Rule, readonly string[]>> | undefined;
    };
}
