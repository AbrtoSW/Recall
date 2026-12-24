# Changelog

All notable changes to Recall are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.18.0] - 2026-12-24

### Added

- Import an accepted LeetCode solution with its date, language and rating from Roadmap or Solutions. Send selected text from Chrome or Edge with the optional Send to Recall extension.
- Paste a list of known problems to preview exact roadmap matches before marking them known.

### Changed

- Continue from newly studied problems and revisit earlier gaps later.
- Close Tutor when opening C++23 examples or Compare.
- Refine feedback prompts and add a development-only simulation of same-tab ChatGPT approval. Hosted Tutor remains offline.

## [0.17.1] - 2026-12-23

### Fixed

- Review the selected solution directly in the hosted Tutor panel without opening another window or requiring a local server.
- Explain the approach with a code excerpt and reference comparison in place of generic verdicts and study suggestions.
- Switch the Windows development tutor to offline feedback when ChatGPT reports an exhausted subscription allowance.

## [0.17.0] - 2026-12-23

### Changed

- Open ChatGPT first for code in new solutions and earlier rated submissions.
- Send the selected code from hosted Recall to the local Windows tutor on request. Feedback returns to the matching solution while the problem stays open.
- Restore the offline tutor's score out of 10 and show its assessment alongside the score.

## [0.16.0] - 2026-12-23

### Changed

- Edit a saved solution in place and browse multiple versions under one study date.
- Record solve times when saving or rating. Stop on paste, adjust the time or resume before saving.
- Review code with GPT-6 Luna through optional ChatGPT plan sign-in on local Windows installations. Hosted Recall continues to use the offline tutor.

## [0.15.0] - 2026-12-23

### Changed

- Start with one new problem before the review queue. Follow progress through each topic's core Mediums and revisit earlier gaps later.
- Set FSRS retention to 82% by default for future ratings and add adjustable study settings and a reviews-only option.
- Spread first reviews of known problems across days, starting with Hards, without counting imports as study sessions.
- Open the solution for a specific attempt in History. Deleting an attempt removes its code when no other attempt uses it.
- Simplify full-code practice and keep the tutor offline with a manual copy option for ChatGPT.
- Count saved solutions as complete and support abbreviated problem searches (#11).

## [0.14.6] - 2026-12-16

### Changed

- Merge pull request #10 from AbrtoSW/cursor/new-draft-not-old-2c33 Co-authored-by: AC <AbrtoSW@users.noreply.github.com>
- Open a blank draft instead of the previous solution

## [0.14.5] - 2026-12-16

### Changed

- Merge pull request #9 from AbrtoSW/cursor/show-solution-sheet-2c33 Co-authored-by: AC <AbrtoSW@users.noreply.github.com>
- Present the solution sheet before a new draft

## [0.14.4] - 2026-12-16

### Changed

- Merge pull request #8 from AbrtoSW/cursor/study-reminders-2c33 Co-authored-by: AC <AbrtoSW@users.noreply.github.com>
- Show study reminders and per-question time targets

## [0.14.3] - 2026-12-16

### Changed

- Merge pull request #7 from AbrtoSW/cursor/track-daily-progress-2c33 Co-authored-by: AC <AbrtoSW@users.noreply.github.com>
- Track today’s new solutions and show done or pending work

## [0.14.2] - 2026-12-16

### Changed

- Merge pull request #6 from AbrtoSW/cursor/daily-study-quota-2c33 Co-authored-by: AC <AbrtoSW@users.noreply.github.com>
- Show a daily quota of 2 new problems plus due reviews

## [0.14.1] - 2026-12-16

### Changed

- Merge pull request #5 from AbrtoSW/cursor/rating-date-hints-2c33 Co-authored-by: AC <AbrtoSW@users.noreply.github.com>
- Show full due date and grade usage hints on ratings

## [0.14.0] - 2026-12-15

### Changed

- Merge dyslexia UI with rating slot and history delete
- Merge pull request #4 from AbrtoSW/cursor/delete-history-fsrs-2c33 Co-authored-by: AC <AbrtoSW@users.noreply.github.com>
- Merge pull request #3 from AbrtoSW/cursor/fix-rating-layout-shift-2c33 Co-authored-by: AC <AbrtoSW@users.noreply.github.com>
- Allow deleting history attempts and rebuild FSRS
- Keep Rate control width fixed so toolbar tabs do not shift
- Restore Change rating button after a grade is set
- Keep Roadmap topics collapsed; group Solutions by topic
- Calm layout chrome for ADHD-friendly focus
- Use Lexend and Atkinson for ADHD/dyslexia-friendly type
- Merge pull request #1 from AbrtoSW/cursor/fsrs-cap-today-bulk-ui-4c09
- Render Big-O with math-friendly type and superscripts
- Explain when Compare differences matter vs when they don’t
- Use one rating Select for both Rate and Change
- Add Compare tab, full-width Approach, and fair tutor match scores
- Open approach menu under the trigger and hide current pick
- Focus explore on active topic and slide approach details open
- Animate approach panel, stagger bulk Easy, multi-source interview picks
- Cap FSRS intervals, surface explore on Today, and polish examples UI
- Point release links at AbrtoSW/Recall
- Add GitHub Releases workflow and historical CHANGELOG

## [0.13.0] - 2026-12-15

### Changed

- Why interview pick explains algorithm merit and interviewer expectations instead of NeetCode Best branding.
- Compact C++23 workspace with Approach Select in the toolbar; Rate Select on My solution; hide Rate/History while tutor is open.

## [0.12.0] - 2026-12-15

### Changed

- Concise tutor output with approach, pattern, and Big-O; clearer used-approach detection; wider solution/tutor split.

## [0.11.0] - 2026-12-15

### Changed

- Tutor scores against the interview pick (solution quality + focus interview chips), not mere correctness.

## [0.10.0] - 2026-12-15

### Changed

- Clarify Roadmap topic vs Best approach labels; switch live tutor to free AI Gateway model.

## [0.9.0] - 2026-12-15

### Added

- Tutor sliding panel beside the solution editor; Ask tutor until the review opens.

## [0.8.0] - 2026-12-15

### Changed

- Align Interview pick with NeetCode Best approach patterns in idiomatic C++23.

## [0.7.0] - 2026-12-15

### Changed

- Unify versions and attempts into one History sidebar.

## [0.6.0] - 2026-12-15

### Fixed

- Dedupe legacy same-day attempts on load.

## [0.5.0] - 2026-12-15

### Added

- NeetCode approach patterns with a Best pick on solution pages.

## [0.4.0] - 2026-12-15

### Added

- Sync NeetCode C++ references from neetcode.io solution pages.

## [0.3.0] - 2026-12-15

### Changed

- Same-day attempt updates and Input solution UX.

## [0.2.0] - 2026-12-15

### Fixed

- FSRS grade collapse across Hard/Good/Easy.

### Changed

- Call xAI Grok directly for the tutor path of that iteration.

## [0.1.0] - 2026-12-14

### Added

- Core Recall tracker: NeetCode 150 catalog, FSRS reviews, solution versions, and Add problem UX.

[0.13.0]: https://github.com/AbrtoSW/Recall/releases/tag/v0.13.0
[0.12.0]: https://github.com/AbrtoSW/Recall/releases/tag/v0.12.0
[0.11.0]: https://github.com/AbrtoSW/Recall/releases/tag/v0.11.0
[0.10.0]: https://github.com/AbrtoSW/Recall/releases/tag/v0.10.0
[0.9.0]: https://github.com/AbrtoSW/Recall/releases/tag/v0.9.0
[0.8.0]: https://github.com/AbrtoSW/Recall/releases/tag/v0.8.0
[0.7.0]: https://github.com/AbrtoSW/Recall/releases/tag/v0.7.0
[0.6.0]: https://github.com/AbrtoSW/Recall/releases/tag/v0.6.0
[0.5.0]: https://github.com/AbrtoSW/Recall/releases/tag/v0.5.0
[0.4.0]: https://github.com/AbrtoSW/Recall/releases/tag/v0.4.0
[0.3.0]: https://github.com/AbrtoSW/Recall/releases/tag/v0.3.0
[0.2.0]: https://github.com/AbrtoSW/Recall/releases/tag/v0.2.0
[0.1.0]: https://github.com/AbrtoSW/Recall/releases/tag/v0.1.0
[0.14.0]: https://github.com/AbrtoSW/Recall/releases/tag/v0.14.0
[0.14.1]: https://github.com/AbrtoSW/Recall/releases/tag/v0.14.1
[0.14.2]: https://github.com/AbrtoSW/Recall/releases/tag/v0.14.2
[0.14.3]: https://github.com/AbrtoSW/Recall/releases/tag/v0.14.3
[0.14.4]: https://github.com/AbrtoSW/Recall/releases/tag/v0.14.4
[0.14.5]: https://github.com/AbrtoSW/Recall/releases/tag/v0.14.5
[0.14.6]: https://github.com/AbrtoSW/Recall/releases/tag/v0.14.6
[0.15.0]: https://github.com/AbrtoSW/Recall/releases/tag/v0.15.0
[0.16.0]: https://github.com/AbrtoSW/Recall/releases/tag/v0.16.0
[0.17.0]: https://github.com/AbrtoSW/Recall/releases/tag/v0.17.0
[0.17.1]: https://github.com/AbrtoSW/Recall/releases/tag/v0.17.1
[0.18.0]: https://github.com/AbrtoSW/Recall/releases/tag/v0.18.0
