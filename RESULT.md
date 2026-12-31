# Result: Digital Understudy, version 1.0.0

Finished 31 December 2026, in two stages. The real interview has not taken place.

It is for drafts and guesses. It never answers other people as you, and it never decides for you.

## What works

- **Interview:** 36 questions in 6 parts, English or Vietnamese, each can be skipped, answered in pieces, kept while typing. It can also be held in a Claude chat: the page writes the request with the open questions and takes the answers back word for word. An answer that is already there is never replaced.
- **Profile:** a request for a Claude chat, a check of the reply, and lines that each quote the answer they came from. Lines can be corrected, struck out, brought back and added.
- **Blind test:** 40 test questions in two rounds, kept apart from the interview. Predictions are sealed with a fingerprint before the first answer.
- **Score:** against a simple guess, pure chance and, if wanted, Claude without the profile. It says plainly when the understudy is no better, and when there are too few answers.
- **Correction:** every wrong prediction ends in a changed line, a line less, a new line, or an exception.
- **Notes:** the profile, the result and the answers as Markdown files. The page never opens a vault.
- **Skill for a normal Claude chat:** holds the interview, guesses with the quote behind each guess, and writes drafts that the person checks. It sends nothing and makes no decision.
- **Guide** with pictures, in one file that works offline.
- **Worked example** with a made-up person: 11 of 19 right, the simple guess 8 of 19. Verdict: "The understudy was ahead, but it could be luck."

**How the example was made:** the person, their answers, the profile, the predictions and their answers to the test were all written by the author of this tool. No separate Claude chat was asked. The example proves that the machinery works. It proves nothing about predicting a real person.

## What was tested

| Test | Result |
|---|---|
| Automatic tests of the logic and the texts | 113 of 113 pass |
| The finished page driven in Chromium on Linux: the whole way from the interview to round 2, Vietnamese, reload, two open pages, damaged storage, an interview from a chat, files, notes, keyboard, dark, phone width | 17 of 17 checks pass |
| Mistakes put into the code on purpose, such as "a quote need not stand in the answer" or "answers are taken before the seal" | 51 of 51 are caught |
| The score worked out a second time in Python with exact fractions, all 14,112 possible results of 20 and 40 questions | None differs |
| The three notes, each twice, in four made-up vaults of the vault test lab 1.0.0: two seeds, odd names and contents, large | Only the notes were added. A planted change elsewhere was noticed. After deleting the notes, each vault equalled its start |

The page asked for no other address in any of these checks. The reports are in `test-report/`.

## What was not tested

- Whether it can predict a real person. Only the real interview and a blind test can show that.
- **The skill.** Its form, its links and its questions were checked by the tests, and its text was read again. No separate Claude chat has used it. The guide has four questions to try it with first.
- **Uploading the skill.** The steps come from Claude's help pages and were not walked through.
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
- **The skill never changes the profile.** Corrections go through the page, because the page checks each quote and keeps the history.
- **The test questions are not in the skill**, so a chat that writes the profile does not know them.
- **Each test question works once.** Two rounds are all there is, because the corrections may have learned from the answers.
- **Real answers stay out of the source code folder and this ZIP.**

## Open points

- The simple guess is one author's opinion of what most people say. If it is weak, beating it means less. The comparison with Claude without the profile is the stronger one.
- An answer may come out differently on another day. The test does not measure that.

## What the final review changed

- A line whose answer has changed or is held back no longer gets into the profile note. Before, its quote was still copied there with a remark.
- An interview from a chat is refused if its last line is missing. Otherwise the chat's closing words could have passed as part of the last answer.
- A line of an answer that holds only the word "end" no longer cuts the rest off.

## Next

The real interview, then the blind test. Both are the person's own to do, at any time. Whether the tool is worth using is decided there.
