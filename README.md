# Math Buddy

A browser game for practicing first-grade math. Pick a level and an activity, or use Continue to resume the last activity for the selected level. Each of the 32 combinations has a separate save.

## Play together

Start with a short round and ask “How did you work that out?” Tap the apples to count, or use the Hint and Read to me buttons. Speech uses the device’s browser speech service when available. The speaker switch controls game sounds. After a hint or an incorrect answer, the game shows a worked example when the problem is solved and schedules the question again after two intervening questions. Review can carry over into the next round of that activity.

| Level | Range | Ideas to talk about |
| --- | --- | --- |
| 1 | Up to 10 | Count on, take away, and spot groups of five. |
| 2 | Up to 20 | Fill a ten-frame, then count the extra ones. Try splitting 8 + 5 into 8 + 2 + 3. |
| 3 | Up to 50 | Count by tens. Ask what changes when adding 10. |
| 4 | Up to 100 | Compare tens before ones. Add a single digit or whole tens and subtract tens. |

Each level offers mixed practice, addition, subtraction, missing numbers, comparison, number hops, stories and building numbers. Higher ranges are optional. A ten-star round marks practice completed. It is not a mastery test.

Tap the star counter for lifetime stars and first-try results. A first try means the child answered correctly without requesting a hint or trying another answer. The suggested activity has the lowest first-try fraction among activities with assisted answers. Small samples and repeated questions affect that fraction.

Progress is saved in local storage on the same browser profile and site. It is not synced between devices, the preview, a downloaded file or a new website. Clearing site data removes it. Some browsers restrict saving for local files. The app asks for no names, uses no analytics and has no backend.

## Learning references

* [What Works Clearinghouse elementary math practice guide](https://ies.ed.gov/ncee/wwc/PracticeGuide/26) informed the visual models, explicit hints, number sequences and story problems. Practice is untimed.
* [Illustrative Mathematics grade 1 operations](https://www.illustrativemathematics.org/content-standards/1/OA) and [base ten](https://www.illustrativemathematics.org/content-standards/1/NBT/C) informed the move from arithmetic within 20 to place-value strategies. These four bands are game design choices.
* The Math Learning Center’s [Number Frames](https://www.mathlearningcenter.org/apps/number-frames) and [Number Line](https://www.mathlearningcenter.org/apps/number-line) illustrate grouping and jumps. The game uses original graphics and generated problems.

## Run or publish

Serve the static game with `python3 -m http.server 3000 --directory game` and visit http://localhost:3000/. For GitHub Pages, serving the repository root from a branch opens the game via the root index. No build step or external font request is required.

Generate a single-file copy with `python3 offline.py`. The bundled Fredoka font is licensed under the [SIL Open Font License](game/OFL.txt).

## Checks

Run `node tests/questions.cjs` to check the problem generator. With the local server running, Python Playwright and Chromium installed, run `python3 tests/browser.py` for the browser checks. The browser test uses a new profile and clears its own test data.
