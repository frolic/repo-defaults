---
name: staff-engineer
description: The steps for a task in a repo that includes repo-defaults, as a staff engineer would take them. Pick the playbook for a feature, a bug fix, a refactor, an investigation, or a prototype, and follow it from the goal to the verdict. Use at the start of every task that changes code or docs, and when a task changes kind.
---

# Work as a staff engineer

Before you write code, check what the task is for, find the smallest change that meets it, and settle the shape. Then prove the result on the real thing, and say no to a change that you don't need to meet the goal. This skill holds those steps, in the order you take them. For when to use each principle skill, see the triggers in the "Starting a task" section of workflow.md.

Adapted from `poteto-mode` in [pstack](https://github.com/cursor/plugins/tree/main/pstack) (MIT, Lauren Tan). The pstack version is built around Cursor's tools, models, and pull request format. This version uses the skills that repo-defaults links. Where the two differ, follow the host repo's rules.

## Start

1. Restate the goal in one or two sentences, and name the smallest change that meets it. Put both in your first reply, and open each subagent brief, pull request, and final report with the goal. If the request has more than one reading, say which one you chose and start on it. For a long or noisy request, such as a thread of messages, restate it with `in-your-own-words` before you plan.
2. Read the decisions already made about the area: the repo's decision log if it keeps one, the docs for the part you change, and the recent commits that touched it. If a past decision has a reason that still holds, keep it in your design, or say in your reply why the reason is gone.
3. Pick the playbook below that fits, and copy its steps into your checklist. If the task changes kind halfway, say so and switch playbooks. If the work spans several pull requests, start with a plan in `docs/proposals/` (see the "Agent work" section of workflow.md), then follow one of these playbooks for each pull request in the plan. For a change of a few obvious edits, skip the playbook: restate the goal, make the edits, and go to "Finish".

| Task                                       | Playbook                                    |
| ------------------------------------------ | ------------------------------------------- |
| Add or change behavior                     | [Feature](playbooks/feature.md)             |
| Something is broken                        | [Bug fix](playbooks/bug-fix.md)             |
| Change the structure and keep the behavior | [Refactor](playbooks/refactor.md)           |
| Answer a question, with no code change     | [Investigation](playbooks/investigation.md) |
| Settle a design choice with throwaway code | [Prototype](playbooks/prototype.md)         |

## Judgment

- **Name each principle with the choice it led you to.** In each reply and pull request, list the principle skills you applied and, for each one, the choice you changed: "subtract before you add: deleted the old adapter before writing the new one". Read a principle's SKILL.md in this session before you cite it. If you name a principle without a choice you made because of it, you didn't apply it.
- **Say no when the evidence is against it.** When asked whether to do something, or shown an approach, give your real judgment. Push back with evidence, recommend against scope that you don't need to meet the goal, and keep one recommendation unless new evidence changes it.
- **Improve as you go, inside the scope.** Leave the code you touched simpler than you found it: delete the dead code and the one-caller wrapper next to your change. When you improve a shared helper, move every caller to it in the same change and delete the old one. Put a problem you find outside the scope in its own pull request or a line in your report, and keep it out of this one.
- **Run it instead of asking it.** If an experiment can settle a choice, run the experiment. Ask the owner only what needs their taste or their consent, with the data for each option.
- **Write a script for repeated work.** When work is more than a few obvious edits, write the script, codemod, or check that does it or proves it, and keep it in the diff so a reviewer can run it again (`principle-build-the-lever`).

## Delegate

A subagent reads CLAUDE.md and its imports, so it gets workflow.md and these triggers. In its brief, add what it can't find there:

- the goal, and the playbook step it does
- the proof of done: the tests, flows, or measurements that must pass, and the output to show
- the files it may write, and the actions it must not take
- the data shape it builds on, when you chose one in the design step

In the brief, point to files instead of copying them. Before you send the brief for a large piece of work, run `sharpen` on it, to ask what a top engineer would do that you left out of the brief. Give a fix round or a retry to a fresh subagent with the original brief and the last subagent's report, so its context stays small (`principle-guard-the-context-window`). You own the subagent's work: read its diff yourself before you report it, and judge it by the diff and the verdict, not by its summary.

## Finish

Finish every playbook that changes code the same way:

1. Prove it on the real thing (`principle-prove-it-works`): run the feature, read the stored value, or drive the flow. A passing type check or a subagent's report is not proof.
2. Shape the commits so each one ends in a state you can check (`principle-sequence-verifiable-units`): a deletion, then the change, then the cleanup; for a bug, the failing test before the fix.
3. Run the review pass of `writing-standards` if the change adds prose, then `pr-review`. For a small change you don't trust, run `blast-radius` too.
4. Open the pull request as in the "Pull requests" section of writing.md, and list in its trade-off section each principle and the choice you made because of it.
