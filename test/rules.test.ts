import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vite-plus/test';
import plugin from '../src/oxlint.ts';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } });

tester.run('optional-undefined', plugin.rules['optional-undefined'], {
  valid: [
    'type Options = { signal?: AbortSignal | undefined }',
    'type Options = { value?: unknown }',
    'type Options = { signal: AbortSignal }',
  ],
  invalid: [
    {
      code: 'type Options = { signal?: AbortSignal }',
      output: 'type Options = { signal?: AbortSignal | undefined }',
      errors: [{ messageId: 'optionalUndefined' }],
    },
    {
      code: 'type Options = { fetch?: (request: Request) => Promise<Response> }',
      output: 'type Options = { fetch?: ((request: Request) => Promise<Response>) | undefined }',
      errors: [{ messageId: 'optionalUndefined' }],
    },
  ],
});

tester.run('import-extension', plugin.rules['import-extension'], {
  valid: [
    "import { a } from './a.js'",
    "import * as Lines from 'lines'",
    "export * from '../decode.js'",
    "import data from './fixture.json'",
    "const url = import('./image.png?url')",
    "import './styles.css'",
    "import { run } from './cli.mjs'",
  ],
  invalid: [
    { code: "import { a } from './a'", errors: [{ messageId: 'importExtension' }] },
    { code: "export { a } from '../a.ts'", errors: [{ messageId: 'importExtension' }] },
    { code: "import { Page } from './page.tsx'", errors: [{ messageId: 'importExtension' }] },
    {
      code: "import { routes } from './routeTree.gen'",
      errors: [{ messageId: 'importExtension' }],
    },
    { code: "const a = import('./a')", errors: [{ messageId: 'importExtension' }] },
  ],
});

tester.run('no-enum', plugin.rules['no-enum'], {
  valid: ["type Mode = 'read' | 'write'"],
  invalid: [{ code: 'enum Mode { Read, Write }', errors: [{ messageId: 'noEnum' }] }],
});

tester.run('comment-structure', plugin.rules['comment-structure'], {
  valid: [
    '// Short comments are not scored.\nconst a = 1;',
    // A human comment from tldraw's Editor.ts (2025).
    [
      '// In tldraw, events are sometimes handled by multiple components. For example, the shapes might',
      '// have events, but the canvas handles events too. The way that the canvas handles events can',
      '// interfere with the with the shapes event handlers - for example, it calls `.preventDefault()`',
      '// on `pointerDown`, which also prevents `click` events from firing on the shapes.',
      'const a = 1;',
    ].join('\n'),
  ],
  invalid: [
    {
      code: [
        '/**',
        ' * Flush any modifier still sitting in its 150ms release-debounce window, so a new',
        ' * interaction (a pointer down) starts with correct modifier state instead of a',
        ' * just-released key still being counted as held. A pending timer is exactly',
        ' * "released but still counted as held"; a genuinely-held modifier has no timer',
        ' * (-1) and is left alone.',
        ' *',
        ' * Each modifier is released through the same path its timer would have taken',
        ' * (`_releaseShiftKey` and friends), which dispatches the synthetic `key_up` so',
        ' * stale codes (e.g. `ShiftLeft`) leave `inputs.keys` and tool `onKeyUp` handlers run.',
        ' * We clear every pending modifier atom and timer *first*, then dispatch: a synthetic',
        ' * `key_up` reports all currently-held modifiers, so releasing them one at a time',
        ' * would make each event re-confirm the not-yet-released ones and cancel their flush.',
        ' * @internal',
        ' */',
        'function flush() {}',
      ].join('\n'),
      errors: [{ messageId: 'commentStructure' }],
    },
  ],
});
