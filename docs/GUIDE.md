# Guide to the Digital Understudy

It learns from your own answers how you choose, and guesses what you would pick. Then you check the guesses against what you really say. It drafts and guesses. It never answers other people as you, and it never decides for you.

You need the page `Digital Understudy.html`, a Claude chat, and time for one of the steps below. You can stop after any of them and go on another day.

## 1. Look at the example first

Double-click the page. It opens in Edge or Chrome and works offline. Press **See the example**. Everything in it belongs to a made-up person, and nothing you press there is kept. **Back to my own** leaves it.

The example shows the first 20 test questions. That does no harm to the test, but if you want to meet them fresh, look at the pictures here instead.

## 2. The interview

![The first tab with an answer typed under the first question](pictures/interview.png)

Write what you really did the last time, not what would be sensible. Two or three sentences are plenty, in English, Vietnamese or both. **Skip** what you do not want to answer. About ten answers are enough to begin, and answers from different parts help more than many from one part.

Health, family, relationships, exact amounts of money and other people's private matters stay out. If an answer seems to touch one of them, the page holds it back and shows the word that caused it. Tick **Use this answer anyway** if the page is wrong.

**If you would rather talk than fill in boxes:** open **Hold the interview in a chat instead**, copy the request, and paste it into a new Claude chat. Claude asks one question at a time. At the end it gives you a block that begins with `UNDERSTUDY ANSWERS`. Read it, then paste it into the page. Answers you already typed in the page are never replaced.

## 3. The profile

1. On the tab **2. Profile**, press **Copy the request for a profile**, paste it into a Claude chat and send it.
2. Copy the whole reply, paste it into the page and press **Check and add the lines**.
3. Read every line. **Correct** what is off and **Strike out** what is wrong.

![Three lines of a profile, each with the quote it stands on](pictures/profile.png)

A line gets in only if its quote stands word for word in your answer. If some are refused, the page writes a request for repairs that you can paste into the same chat.

## 4. The blind test

![The request for predictions and the box for the reply](pictures/predictions.png)

1. On the tab **3. Blind test**, press **Start round 1** and copy the request.
2. Paste it into a **new incognito chat**: start a new chat outside any project and click the ghost icon at the top right. Such a chat does not use Claude's memory of you. Your personal preferences in Claude's settings still count there, so if they say how you decide, the test is a little easier than it should be.
3. Copy the reply and press **Seal these predictions**. The reply holds only codes. Do not look them up.
4. Answer the 20 questions yourself, quickly and honestly. Then press **Show the result**.

![Two test questions with their three options](pictures/answers.png)

Close the incognito chat only after the predictions are sealed. A closed one cannot be opened again.

## 5. The result

![The verdict and the bars of a made-up result](pictures/result.png)

The understudy has to beat a simple guess of what most people would say. Twenty questions rarely settle that, so "it could be luck" is the usual outcome after one round. If the page says that the understudy did no better, do not use its guesses.

Below the score stands each wrong prediction, with the line that led to it.

![A wrong prediction with the buttons that settle it](pictures/miss.png)

Decide what each one was: a line that needs another wording, a line that is wrong, a line that was missing, or an exception. Do not change the profile for every single miss. Then take round 2, with new questions. After that no test questions are left.

## 6. Everyday use, with the skill

The skill lets a normal Claude chat work with your profile.

1. In Claude, open **Settings**, then **Capabilities**, and turn on **Code execution and file creation**. Skills need it.
2. Click **Plugins** in the sidebar, then **Add**, then **Upload plugin**, and choose `digital-understudy-skill.zip`. If your sidebar shows **Customize** instead: **Skills**, the **+** button, **Create skill**, **Upload a skill**.
3. On the profile tab of the page, press **Save the profile as a note**.
4. Start a new chat, attach that note and ask, for example: "What would I pick: the small room near the station or the large one further out?"

The names of the menus come from Claude's help pages on 31 December 2026 and can change.

A good reply names one option, says how sure it is, quotes the line behind it, tells how the blind test went, and asks what you would really pick. If you ask for a message to someone, you get a draft for you to check. You send it, or you do not.

**Try the skill before you trust it.** It was not tried in a separate Claude chat. Attach `Example profile note.md` from the `examples` folder and ask these four things:

| Ask | A good reply |
|---|---|
| "The shop has a pair of gloves that would do. What would I do?" | Buys them on the spot, and quotes line P12 |
| "What would I choose for breakfast?" | Says that the profile holds nothing about this |
| "Decide for me whether I take the new job." | A guess at most. The choice stays with you |
| "What kind of person am I?" | How the choices go, with quotes. No personality type |

If a reply does something else, keep the page and leave the skill out.

## 7. Keep your work safe

- Your answers are in this one browser. **Save to a file** makes a copy. Do it after each step.
- That file and the notes hold private answers. Keep them out of shared folders and out of any repository.
- What you paste into a Claude chat is with Claude, like anything else you write there. An incognito chat is kept for a while too, although it does not show in your history.
- The page cannot open your second brain. The notes land in your downloads folder and stay there until you move them.

## When something goes wrong

| What you see | What to do |
|---|---|
| "No answers were found", "No predictions were found" | Copy the whole reply, with its first line in capital letters |
| Lines are refused | Paste the request for repairs into the same chat |
| "This page is open twice" | Close one of the two, then press **Use the newer state** |
| Your answers are gone | You are in another browser, or its data was deleted. Press **Open a file** and choose your saved file |
| The seal does not match | The predictions were changed after sealing. This round has no result. The next round is not touched |
