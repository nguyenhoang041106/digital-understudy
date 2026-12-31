# Digital Understudy, version 1.0.0

One web page that learns from your own answers how you choose, lets a Claude chat predict what you would pick, and scores those predictions against what you really say. It works offline and nothing needs installing.

It is for drafts and guesses. It never answers other people as you, and it never decides for you. It describes how you choose, with your own words as proof. It gives no personality types, no diagnoses and no judgements of character.

`Guide.html` shows every step with pictures. This text is the short version.

## Start on Windows

1. Right-click the ZIP and choose **Extract All**. Pick a normal folder such as Documents, not your notes folder.
2. Double-click `Digital Understudy.html`. It opens in Edge or Chrome.
3. Press **See the example** to look around. It shows a made-up person and does not touch your own work.

## The four steps

1. **Interview.** 36 questions in 6 parts, in English or Vietnamese. Answer in either language or both. Skip any question, stop at any time and go on later. About ten answers are enough to begin. If you would rather talk, the page gives you a request for a Claude chat that asks the open questions one by one, and takes the block of answers back.
2. **Profile.** The page writes a request with your answers. You paste it into a Claude chat and paste the reply back. A line gets into the profile only if its quote stands word for word in the answer it names. Correct a line, strike it out, or add your own.
3. **Blind test.** 40 test questions in two rounds of 20, none of them part of the interview or of the request for a profile. Claude predicts, the page seals the predictions, and only then you answer.
4. **Result.** The score beside a simple guess and pure chance, in plain words. Then each wrong prediction is settled: a line gets another wording, is struck out, is added, or it was an exception.

The page makes no predictions by itself. They come from the Claude chat that you paste the request into. There is no key and no account in the page, and the page cannot send anything.

## The skill for a normal Claude chat

`digital-understudy-skill.zip` can be uploaded to Claude as a skill. With your profile note attached to a chat, Claude then guesses what you would pick, with the line and quote behind it, or writes a draft for you to check. It can also hold the interview. It does not change the profile: corrections are made in the page, which checks the quotes. The guide has the steps for uploading and four questions to try it with. It was not tried in a separate Claude chat.

## What a result can tell

The rival is the simple guess: what the author of the questions expected most people to say, fixed beforehand. It is an opinion, not a survey. If the understudy is no better, the page says so and advises against using its predictions.

A test this small is a coarse instrument. If the simple guess is right in 45 of 100 and the understudy truly in 70 of 100, one round calls it clearly ahead in about a third of cases, and both rounds together in about two thirds. "It could be luck" is therefore the usual outcome after one round. An understudy that is no better than the simple guess is called clearly ahead in about 3 of 100 tests.

To see whether the profile helps, or Claude alone would do as well, ask for the optional second prediction without the profile before your first answer.

## What stays out

Health, family, relationships, exact amounts of money and other people's private matters. No question asks for them. An answer that seems to touch one, or that holds a telephone number or e-mail address, is held back until you tick **Use this answer anyway**. This works with word lists in English and Vietnamese. They miss things and they flag harmless ones, so read the request before you paste it.

## Where your answers are

In this browser on this computer, and in the file you make with **Save to a file**. Another page opened from the same computer's disk could read the browser's copy. Whatever you paste into a Claude chat is with Claude, like anything else you write there. Keep the saved file out of any shared folder, repository or ZIP. **Remove from this browser** deletes the browser's copy.

## The vault

The page cannot open or change a vault. Three buttons save Markdown notes to your downloads folder: `How I choose`, `Understudy blind test` and `How I think`, each with its date. They reach your notes only if you move them there. `wiki/me` is a good place. Make a backup first. To undo, delete the notes.

## What is in the folder

| File | What it is |
|---|---|
| `Digital Understudy.html` | The tool |
| `Guide.html` | The guide with pictures |
| `digital-understudy-skill.zip` | The skill, ready to upload to Claude. Do not unpack it |
| `RESULT.md` | What was built, tested and not tested, and the choices made |
| `examples/` | The made-up person: the saved file, every text that goes to Claude and comes back, and the three notes |
| `test-report/` | What the tests and the made-up vaults showed |
| `upgrade-rules.json` | For the vault test lab: the only files this tool may add to a vault |
| `Source code/` | Everything the page is built from |

In the example, the understudy got 11 of 19 right and the simple guess 8 of 19. The page's verdict: "The understudy was ahead, but it could be luck." The person, their answers and the predictions were all written by the author of this tool, so the example proves that the parts work together. It proves nothing about predicting a real person.

## The three texts that come back from Claude

Answers from an interview held in a chat. An answer can run over several lines:

```
UNDERSTUDY ANSWERS
Q01: The wood was already lying in the hall.
Q02: (skipped)
END
```


A profile. FROM and QUOTE can repeat under one LINE:

```
UNDERSTUDY PROFILE
LINE: Begins when the material is already at hand.
FROM: Q01
QUOTE: the wood was already lying in the hall
END
```

Predictions: the question, a code that stands for one option, how sure, and the lines of the profile behind it or a dash:

```
UNDERSTUDY PREDICTIONS R1-A3DD
T01 K7 70% P1, P4
T02 M3 34% -
END
```

Text around these blocks and Markdown marks do no harm. If something is missing or does not fit, nothing is taken over and the page says what is wrong.

## Test and build

The repository holds the sources only. `npm run build` makes the page and the guide in `dist/`, and nothing has to be installed for that. In `Source code`, with Node 20 or newer:

```
npm test                       the logic
npm run build                  writes the page, the guide and the questions of the skill
node tools/example.js          writes the example again
node tests/browser.mjs         the page in a browser, needs Playwright
node tools/pictures.mjs        takes the pictures of the guide, needs Playwright
node tests/planted.mjs         plants mistakes and checks that the tests notice
python3 tools/crosscheck.py    works out the score a second time in Python
python3 tools/vault-check.py   puts the notes into made-up vaults with the vault test lab
```

MIT licence. The text is in `LICENSE.txt`.
