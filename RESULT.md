# Result: Digital Understudy, version 0.1.0

Finished 31 December 2026. This is stage 1 of 2: everything that works before the real interview.

It is for drafts and guesses. It never answers other people as you, and it never decides for you.

## What works

- **Interview:** 36 questions in 6 parts, English or Vietnamese, each can be skipped, answered in pieces, kept while typing.
- **Profile:** a request for a Claude chat, a check of the reply, and lines that each quote the answer they came from. Lines can be corrected, struck out, brought back and added.
- **Blind test:** 40 test questions in two rounds, kept apart from the interview. Predictions are sealed with a fingerprint before the first answer.
- **Score:** against a simple guess, pure chance and, if wanted, Claude without the profile. It says plainly when the understudy is no better, and when there are too few answers.
- **Correction:** every wrong prediction ends in a changed line, a line less, a new line, or an exception.
- **Notes:** the profile, the result and the answers as Markdown files. The page never opens a vault.
- **Worked example** with a made-up person: 11 of 19 right, the simple guess 8 of 19. Verdict: "The understudy was ahead, but it could be luck."

**How the example was made:** the person, their answers, the profile, the predictions and their answers to the test were all written by the author of this tool. No separate Claude chat was asked. The example proves that the machinery works. It proves nothing about predicting a real person.

## What was tested

| Test | Result |
|---|---|
| Automatic tests of the logic and the texts | 99 of 99 pass |
| The finished page driven in Chromium on Linux: the whole way from the interview to round 2, Vietnamese, reload, two open pages, damaged storage, files, notes, keyboard, dark, phone width | 16 of 16 checks pass |
| Mistakes put into the code on purpose, such as "a quote need not stand in the answer" or "answers are taken before the seal" | 40 of 40 are caught, one of them only after a test was added |
| The score worked out a second time in Python with exact fractions, all 14,112 possible results of 20 and 40 questions | None differs |
| The three notes, each twice, in four made-up vaults of the vault test lab 1.0.0: two seeds, odd names and contents, large | Only the notes were added. A planted change elsewhere was noticed. After deleting the notes, each vault equalled its start |

The page asked for no other address in any of these checks. The reports are in `test-report/`.

## What was not tested

- Whether it can predict a real person. Only the real interview and a blind test can show that.
- A reply from a real, separate Claude chat. The reader accepts Markdown, extra words and small slips, but real replies may bring others.
- Windows, Edge, Firefox and Safari. The checks ran in Chromium on Linux.
- Obsidian itself. The notes were checked as plain Markdown files in made-up vaults.
- The Vietnamese wording by a second reader.

## How much a test can show

Worked out from 20,000 played tests each, with a simple guess that is right in 45 of 100:

| The understudy is truly right in | Called clearly ahead after 1 round | After both rounds |
|---|---|---|
| 45 of 100, no better | 2% | 3% |
| 60 of 100 | 15% | 31% |
| 70 of 100 | 33% | 66% |
| 80 of 100 | 62% | 93% |

So a small real advantage will mostly end as "it could be luck". The table treats both rounds as one test with an unchanged profile, although the profile may improve in between.

## Choices made

- **Left out by default:** health, family, relationships, exact amounts of money, other people's private matters and contact details. No question asks for them, and answers that seem to touch one are held back until allowed. Word lists decide this, for English and Vietnamese, so they err both ways. Other people's private matters have no word list of their own.
- **The questions are everyday ones:** starting, planning, buying, learning, working with others, mistakes. A good score there says nothing about large decisions.
- **An offline page instead of a Python program**, because typing Vietnamese, ticking answers and pasting texts are easier there.
- **The page is in English.** The questions, and the texts that Claude writes, can be Vietnamese.
- **Predictions come back as codes**, so carrying them does not give them away. Looking the codes up is possible, and so is opening the saved file. The seal shows changes; it is not a lock.
- **An incognito chat is advised** for predictions, because Claude may know the person from other chats.
- **Label words are refused** in the profile, such as "introvert" or "lazy", also in the person's own wording.
- **Each test question works once.** Two rounds are all there is, because the corrections may have learned from the answers.
- **Real answers stay out of the source code folder and this ZIP.**

## Open points

- The simple guess is one author's opinion of what most people say. If it is weak, beating it means less. The comparison with Claude without the profile is the stronger one.
- An answer may come out differently on another day. The test does not measure that.

## Stage 2

A skill file so that a normal Claude chat can hold the interview, write the profile and predict; a guide with pictures; a final review; version 1.0.0. It has not been started.
