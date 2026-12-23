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

## What one topic needs

- `intro`: 1 to 3 sentences.
- `formulas`, `terms`: the main ones.
- `examples`: 1 or 2 with steps.
- `videos`: 1 or 2 YouTube lessons. Open the link and make sure it works.
- `graph`: a GeoGebra model that the student can move.
- `questions`: at least 5. **Each one has a graph** and an `explain` for a wrong answer.
- `tools`: links to Curipod, ThingLink, Web-AR.Studio or Desmos made by the pair. They open inside the site.

## section.json

A finished topic is in `sections/_example/section.json`. Copy its shape.

| Field of a topic | Value |
| --- | --- |
| `ready` | `true` when the topic is finished |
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

| Field of a question | Value |
| --- | --- |
| `text` | the question |
| `answer` | a number: `3` or `0.5` |
| `options` | only for a question with a choice. Then `answer` is the number of the right option, **counted from 0** |
| `unit` | `"cm"`, or leave it out |
| `graph`, `graph3d` | GeoGebra commands, as above |
| `picture` | a file from `materials/`, when a graph makes no sense |
| `explain` | steps shown one by one after a wrong answer: `[{ "say": "...", "graph": ["g: x=3"] }]`. The commands in `graph` change the model at that step, so the student sees an animated explanation |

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
