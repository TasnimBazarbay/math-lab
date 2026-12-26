# Guide for the AI assistants of the group

Math Lab is one website made by 11 pairs of college students (grades 10 and 11). Each pair owns one folder in `sections/`. The site builds the page of a pair from the file `section.json` in that folder, so nobody has to write HTML.

## Rules

1. Ask which pair you are helping. Work **only** in the folder of that pair, for example `sections/vectors/`.
2. Do not change `assets/`, `solids/`, `tools/`, `index.html`, `teacher.html`, `firebase-rules.json` or folders of other pairs. If something there is wrong, tell the student to write to Tasnim and Bibifatima.
3. Do not edit `index.html` in the folder of the pair. Fill `section.json` and put pictures in `materials/`.
4. Everything on the site is in **simple English** (level A2 to B1): short sentences, no slang.
5. Solve every question yourself and check the answer before you write it.
6. Do not copy text or pictures from textbooks. Explain in your own words and use new numbers. Do not upload whole books.
7. The repository is public. Never put passwords, keys, phone numbers, emails or private photos in it.
8. Keep `title`, `team` and the `id` of topics as they are. `plan` is what the teacher asked for in this topic: cover all of it.
9. Before you finish, run `node tools/check.mjs <folder>` and fix everything it reports. Then set `"ready": true` for finished topics.

## Drafts

Some topics have `"draft": true`. It is a first version, written with the help of AI, so that the pair does not start from an empty page. The site shows "Draft" near such a topic.

What the pair does with every draft:

1. Read the topic on the site. Compare the formulas and the words with your textbook and with `plan`.
2. Solve every question on paper and compare the answers.
3. Change what you do not like: texts, examples, numbers, videos. It is your topic now.
4. Delete the line `"draft": true`, run `node tools/check.mjs <folder>` and send the change.

An AI assistant must not delete `"draft": true` by itself. It does so only when the student says that they have checked the topic.

## What one topic needs

- `intro`: 1 to 3 sentences.
- `formulas`, `terms`: the main ones.
- `examples`: 1 or 2 with steps.
- `videos`: 1 or 2 YouTube lessons. Open the link and make sure it works.
- `graph`: a GeoGebra model that the student can move.
- `questions`: at least 5. **Each one has a graph** and an `explain` for a wrong answer.
- `tools`: links to Curipod, ThingLink or Web-AR.Studio made by the pair. They open inside the site.

The site adds the rest by itself: the tabs Learn, Explore, Practice, Live board and Tools, the buttons Play, Voice, Show why, Try again and Next topic, the drawing tools and the teacher page. For a topic as good as the best ones also fill:

- `stories`: 3 to 5 short step-by-step stories with moving pictures.
- `models`: 1 or 2 models with sliders and calculations next to them.
- `why` in every formula, `mistakes` in every question.
- `make`: 2 kinds of questions with new numbers. The teacher and the AI chat use them.
- One question "Find the mistake" (`"find": true`), and where the answer is a formula, one question with a formula. Add new questions at the **end** of the list: the progress of the students remembers the places.
- `dots`, `board`, `desmos`, `wolfram`, and one `sheet` for the whole section.

## section.json

A finished topic is in `sections/_example/section.json`. Copy its shape.

| Field of a topic | Value |
| --- | --- |
| `ready` | `true` when the topic is finished |
| `draft` | `true` when the pair has not checked this first version yet. See "Drafts" below |
| `intro` | text |
| `formulas` | `[{ "name": "Roots", "tex": "x = \\frac{a}{b}" }]` |
| `terms` | `[{ "word": "Vertex", "text": "..." }]` |
| `examples` | `[{ "task": "...", "steps": ["...", "..."] }]` |
| `pictures` | `[{ "file": "materials/graph.png", "caption": "..." }]` |
| `videos` | `[{ "title": "...", "url": "https://www.youtube.com/watch?v=..." }]` |
| `graph` | GeoGebra commands: `["a=Slider(-3,3,0.1)", "f(x)=a x^2"]` |
| `graph3d` | `true` if the graph is in space |
| | `"ZoomIn(-2,-6,8,6)"` as the last command shows the area from x = -2, y = -6 to x = 8, y = 6 |
| `tools` | `[{ "name": "Curipod", "url": "https://..." }]` |
| `formulas` with a reason | `{ "name", "tex", "why": "text for Show why", "story": "id of a story" }` |
| `stories` | `[{ "id", "title", "scene": {...}, "steps": [{ "say", "math", "to": { "h": 0 } }] }]`. `to` moves the numbers of the scene slowly, `set` changes them at once |
| `models` | `[{ "name", "about", "params": [{ "k": "a", "label", "min", "max", "step", "value" }], "scene", "calc": [["name", "calculation", "result"]], "notes": [{ "on": "a>0", "text" }] }]` |
| `make` | `[{ "name", "vars": { "a": [2, 3, 4] }, "text", "answer": "2*a", "explain", "mistakes": [{ "answer": "a", "name", "say" }], "scene" }]`. For a formula write `"formula": "[[a*n]]x^{[[n-1]]}"` instead of `answer` |
| `dots` | `[{ "title", "scene" or "file", "dots": [{ "at": [x, y], "name", "text" }] }]`. For a file `at` is in percent |
| `board` | `["Task for the live board", "axes"]`. Backgrounds: `blank`, `grid`, `axes`, `quarter`, `venn`, `tree` |
| `desmos` | `{ "lines": [{ "latex": "y=x^2" }], "view": [left, bottom, right, top] }` |
| `wolfram` | what to ask in Wolfram Alpha: `"derivative of x^2"` |
| `extras` | own pages of the pair: `[{ "tab": "practice", "name": "Game", "url": "game.html" }]` |

Next to `topics` the section may have `sheet`: `[{ "name", "tex", "tip" }]`, all formulas for one page.

| Field of a question | Value |
| --- | --- |
| `text` | the question |
| `answer` | a number: `3` or `0.5`. Or a formula in quotes: `"3x^2-4"`. Then the student types a formula, and every form of it is right (`(3x^2) - 4`, `-4+3x^2`). For an integral write `+C` at the end |
| `find` | `true` for "Find the mistake": `text` tells what a student solved, `options` are the steps of the solution, `answer` is the number of the first wrong step, **counted from 0**. `explain` gives the right step. A picture is not needed |
| `options` | only for a question with a choice. Then `answer` is the number of the right option, **counted from 0** |
| `unit` | `"cm"`, or leave it out |
| `graph`, `graph3d` | GeoGebra commands, as above |
| `picture` | a file from `materials/`, when a graph makes no sense |
| `explain` | steps shown one by one after a wrong answer: `[{ "say": "...", "graph": ["g: x=3"] }]`. The commands in `graph` change the model at that step, so the student sees an animated explanation |

| `scene` | instead of `graph`: a picture that changes with every step of `explain` |
| `mistakes` | `[{ "answer": 6, "name": "Forgot to divide by 2", "say": "Divide by 2a." }]`. A student with this answer sees the name of the mistake, and the teacher too |

### A scene

A scene is a picture that the site draws. With `x` and `y` it is a graph: `{ "x": [-5, 5], "y": [-3, 8], "items": [...] }`. Without them it is a sheet 400 wide and 300 high.

- Items: `{ "fn": "x^2" }`, `{ "point": [1, 2], "label": "A" }`, `{ "line": [[0, 0], [2, 3]] }`, `{ "vline": 2 }`, `{ "hline": 3 }`, `{ "area": ["x^2", "0"], "from": 0, "to": 2 }`, `{ "curve": ["cos(u)", "sin(u)"], "from": 0, "to": "pi" }`, `{ "text": "...", "at": [1, 2] }`, `{ "box": "...", "at": [200, 100] }`, `{ "arrow": [[0, 0], [1, 1]] }`, `{ "bars": [2, 5, 3] }`, `{ "tiles": ["A", "B"], "at": [200, 100] }`.
- `"xpi": 2` writes π/2, π, 3π/2 on the x-axis (`"xpi": 1`: π, 2π). Good for trigonometry.
- `color`: blue, orange, green, red, purple, teal, grey, navy. `"dash": true` makes a dashed line.
- `"step": 1` shows the item from step 1 on (steps are counted from 0), `"step": [0, 1]` only in steps 0 and 1. Never show the answer in step 0.
- Any number can be a calculation: `"point": ["h", "f(h)"]` with `"fns": { "f": "x^2" }` and `"start": { "h": 2 }`. Write `2*x`, not `2x`.
- `[[a+1]]` inside a text shows the number. `[[a|+]]` shows it with its sign, `[[a|2]]` with 2 digits.

Every kind is used in `sections/_example/section.json` or in the sections that are ready.

Formulas inside any text go between dollar signs: `"Find $x^2$"`. In JSON every backslash is written twice: `\\frac`, `\\sqrt`.

## See the page

    python -m http.server 5173 --bind 127.0.0.1

Run it in the main folder of the repository, open http://localhost:5173/?demo, press **Demo student** and then go to http://localhost:5173/sections/vectors/ (use the folder of the pair).

## Send the work

The students do not have write access to the main repository, so the work goes through a fork and a pull request:

1. Work in the student's fork of `TasnimBazarbay/math-lab`. If there is no fork yet, ask the student to press **Fork** on GitHub. Get the newest version before you start (**Sync fork**, or `git pull upstream main`).
2. Commit only the folder of the pair and push to the fork.
3. Open a pull request to `main` of `TasnimBazarbay/math-lab`. In the title write the pair and the topic: `Aisha and Aruzhan: angles in space`.

GitHub checks the files of the pull request: a green tick means they are fine, a red cross shows what to fix. The first check of a new person may wait until Tasnim allows it.
