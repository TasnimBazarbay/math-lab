# Math Lab

An interactive maths website for first-year college students, made by the students of one group for their teacher, Miss Kamshat.
Students learn a topic with moving pictures, try it with their own hands and solve questions. The teacher gives live lessons and homework and sees who needs help.

**Open the site: https://tasnimbazarbay.github.io/math-lab/** (sign in with your `@apec.edu.kz` Google account)

![The first page with the list of sections](docs/first-page.jpg)

| | |
| --- | --- |
| For | First-year students and their maths teacher |
| Language | English |
| Topics | 50 in 11 sections, 30 are ready |
| Questions | 251, and new ones with other numbers |
| Works on | Computers and phones, in the browser. Nothing to install |
| Price | Free: GitHub Pages, the free plan of Firebase, Cloudflare Workers AI up to its daily limit |
| Assembled by | Tasnim and Bibifatima |

**On this page:** [Students](#for-students) · [Teacher](#for-the-teacher) · [Sections](#sections-and-authors) · [Add your work](#add-your-work) · [How it works](#how-it-works) · [Run it](#run-it) · [Files](#files) · [Good to know](#good-to-know) · [Libraries](#libraries)

## For students

![The topic Cone with the list of steps and an animation](docs/topic.jpg)

1. Sign in and choose your group. You do this once.
2. Choose a topic. Every topic has four parts:
   - **Learn:** short animations with formulas, videos and pictures with dots.
   - **Explore:** a model with sliders, GeoGebra and Desmos. In Solids you can also put the solid on your desk with AR.
   - **Practice:** questions. After a wrong answer the site shows a hint and then the steps on the picture.
   - **Vibe coding:** code turns into a real 3D figure. The student writes a prompt for any AI (ChatGPT, Gemini and others) and pastes the code, changes an example, or writes short commands such as `cone(2, 5)`. **Send** gives the work to the teacher: **Students → Vibe coding**.
3. **My progress** shows your homework, the questions to repeat today and all your topics. A short starting test shows where to begin.
4. When the teacher starts a lesson, press **Join**. No code is needed.

The button **Help** at the top shows the tips again and answers common questions.

## For the teacher

![The page Lesson of the teacher](docs/teacher.jpg)

| Page | What you can do |
| --- | --- |
| **Lesson** | Write what you want, for example "40 minutes, more practice, no drawing", and get a lesson. Change the steps and start it on the big screen. Steps: explanation, drawing, question, vibe coding, poll, word cloud, written answer, team game. **Vibe coding now** starts one problem for the whole group: the students get only the problem, without examples, and the teacher sees all figures on a wall |
| **Tasks** | Switch questions on and off, add your own, give homework, print a test on paper |
| **Students** | The report of a group: who needs help, weak topics, common mistakes, a table for Excel, works of Vibe coding |
| **Materials** | Add videos and links from YouTube, Instagram, TikTok and Google Drive, and pictures with dots, for all groups or for chosen ones |
| **Ask AI** | A chat that helps to prepare a lesson. Only the teacher sees it |

Groups at the start: Power Supply 1-26, 2-26 and 3-26, Automation and Control 1-26, Software Engineering 1-26. The teacher can add and hide groups.

The parts of the site do the same work as some well-known services: live lessons like Curipod, pictures with dots like ThingLink, AR on the phone like Web-AR.Studio.

## Sections and authors

| Section | Authors | Folder | Topics ready | Questions |
| --- | --- | --- | --- | --- |
| Solids | Tasnim and Bibifatima | [solids](solids) | 11 of 11 | 67 |
| Derivatives | Akniet and Ayaulim | [sections/derivatives](sections/derivatives) | 7 of 7 | 53 |
| Integrals | Khanzhar and Islam | [sections/integrals](sections/integrals) | 4 of 4 | 27 |
| Probability | Medina and Amina | [sections/probability](sections/probability) | 4 of 4 | 52 |
| Exponential function | Gulnur and Dilnaz | [sections/exponential](sections/exponential) | 2 of 2 | 24 |
| Limits and continuity | Zhanadil and Assylkhan | [sections/limits](sections/limits) | 2 of 2 | 28 |
| Lines, planes and vectors | Aisha and Aruzhan | [sections/vectors](sections/vectors) | 5 of 5 | 89 |
| Trigonometry | Amanbek and Alizhan | [sections/trigonometry](sections/trigonometry) | Coming soon, 5 topics | |
| Functions | Beket, Daniyar and Alikhan | [sections/functions](sections/functions) | Coming soon, 4 topics | |
| Roots and powers | Ali and Akylbek | [sections/roots](sections/roots) | Coming soon, 3 topics | |
| Logarithms | Sanzhar and Beibarys | [sections/logarithms](sections/logarithms) | Coming soon, 3 topics | |

## Add your work

You need a free GitHub account. You do not need an invitation: GitHub makes your own copy (a "fork"), and you send your changes from it.

1. Press **Fork** at the top of this page, then **Create fork**. Do this once.
2. In your copy open your folder and add your work in one of the three ways below.
3. Press **Contribute → Open pull request → Create pull request**. In the title write your names and the topic.

Tasnim and Bibifatima check the request and put it on the site. If your copy is old, press **Sync fork** before you start.

This repository is open to everyone on the internet. Do not upload phone numbers, passwords, private photos or whole books.

**With an AI that can open GitHub or your computer** (Claude Code, Cursor, Codex and others): give it your copy of this repository and write

> Read AGENTS.md. We are the pair Aisha and Aruzhan, our folder is sections/vectors. Fill in the first topic and run the check.

**With an ordinary AI chat:** give it two files, `AGENTS.md` and `section.json` from your folder, plus `sections/_example/section.json`. Ask it to return the whole new `section.json`. Then open your `section.json` in your copy on GitHub, press the pencil, replace the text and press **Commit changes**.

**Without an AI:** open the `materials` folder in your folder, press **Add file → Upload files** and drop your pictures, notes and links there. We will put them on the site.

Change only your own folder. GitHub checks the files of every pull request: a green tick means they are fine, a red cross shows what to fix.

## How it works

```mermaid
flowchart LR
  S[Student] --> P[Website on GitHub Pages]
  T[Teacher] --> P
  P --> G[Google sign-in]
  P --> D[(Firebase database)]
  P -->|only the teacher| W[AI server on Cloudflare]
  W --> A[Ready open AI model]
```

- **The website** is plain HTML, CSS and JavaScript without a build step. It updates by itself a few minutes after every change in `main`.
- **The database** keeps answers, progress, groups, lessons and materials. The rules in `firebase-rules.json` say who can read and write what.
- **The AI** is a ready open model. We did not train it: it gets instructions, the formulas of the topic and checked questions.
- **The lesson from a few words** is not AI. It follows fixed rules, is always free and works without the AI server.

**Privacy.** Only college accounts can sign in, and the few addresses in `assets/config.js`. Only the teacher can open the answers and the progress of all students. Drawings from a live lesson can be shown to the class. The AI does not get the names of students.

## Run it

The pages use JavaScript modules, so they need a small local server (opening the file directly does not work).

    python -m http.server 5173 --bind 127.0.0.1

Run this command in the `math-lab` folder.

- http://localhost:5173 opens the real site with Google sign-in.
- http://localhost:5173/?demo opens the demo. It needs no account and keeps everything in this browser. Open one tab as the demo teacher and another as the demo student to try the live board. Close the tab to leave the demo. The demo works only on your own computer, never on the published site.

## Set up Firebase (once)

1. In the Firebase console open **Authentication → Sign-in method**, choose **Google** and switch it on.
2. Open **Realtime Database → Rules**, delete the old text, paste everything from `firebase-rules.json` and press **Publish**.
3. After publishing the site on another address, add that address in **Authentication → Settings → Authorized domains**.

The settings of the project are in `assets/config.js`. They are not a secret. The rules protect the data.

## The AI server (once)

1. In the Cloudflare dashboard open **Workers & Pages → Create application** and import this GitHub repository. Keep the name `math-lab` and the other settings, press **Deploy**.
2. Write the address of the server (`https://math-lab....workers.dev`) in `AI_SERVER` in `assets/config.js`. With an empty address the AI chat does not answer.

Cloudflare updates the server by itself after every change in `main`. The server asks Firebase if the person is a teacher, so there is no second list of teachers.

## Teachers

The teacher page opens for the emails listed in `TEACHERS` in `assets/config.js`.
To add a teacher, write the email there **and** in `firebase-rules.json` everywhere the first teacher's email appears, then publish the rules again.

## Put a finished section on the site

1. Run `node tools/check.mjs`. It shows how many topics of each pair are ready and what to fix.
2. Open `assets/config.js`, find the section in `SECTIONS` and write its folder in `url`, for example `sections/vectors/`. The card on the first page opens it.

A full address (`https://...`) works too, if a pair has its own site.

## Files

| Path | What it does |
| --- | --- |
| `docs/` | Pictures for this page |
| `index.html`, `assets/hub.js` | Sign-in and the list of sections |
| `teacher.html`, `assets/teacher.js` | The teacher page: Lesson, Tasks, Students, Materials for one group, and the AI helper |
| `assets/desk.js`, `assets/plans.js` | The live lesson of the teacher: ready plans, the big screen, results |
| `assets/maker.js` | "What lesson do you want?": a lesson from a few words. Fixed rules, not a neural network |
| `assets/tour.js` | The tips on the first visit and the button Help |
| `assets/audience.js` | Which groups see a video, a link or a picture |
| `lesson.html`, `assets/lesson.js`, `assets/lesson-show.js`, `assets/live-bar.js` | The live lesson of a student, the answers of the group, the blue line and the choice of the group |
| `assets/lesson-data.js`, `assets/groups.js` | The data of the lessons and of the groups |
| `assets/bank.js`, `assets/homework.js`, `assets/paper.js`, `assets/students.js`, `assets/pictures-editor.js` | Parts of the teacher page: questions, homework, a test on paper, the report of a group, pictures with dots |
| `assets/know.js`, `assets/xlsx.js` | Who may need help (Bayesian Knowledge Tracing), Excel files |
| `sections/`, `assets/section.js` | The pages of the other pairs, built from `section.json` |
| `assets/sections.js`, `assets/explore.js`, `assets/practice.js`, `assets/question.js` | Parts of these pages: loading, models with sliders, questions |
| `assets/plot.js`, `assets/expr.js`, `assets/maths.js`, `assets/embed.js` | Drawing of graphs, calculations, formulas, other sites in a frame |
| `my.html`, `assets/my.js` | My progress: Continue, Repeat, Starting test, Homework, all topics with levels |
| `assets/steps.js` | The hint and the steps after a wrong answer |
| `assets/voice.js`, `assets/spoken.js`, `voice/` | The voice of the lessons: the player, formulas in words, the recordings. How to make new ones: [tools/voice](tools/voice) |
| `assets/progress.js`, `assets/runner.js` | Levels of the topics, dates of the repetition, questions from different topics one after another |
| `assets/formula.js` | The field for a formula and the check of a formula |
| `solids/find.js` | "Find the mistake" for the topics of Solids |
| `tools/check.mjs` | Checks the files of the pairs |
| `tools/look.js` | Opens the pages in the browser and finds links and buttons without a style, cut text and pages that are too wide |
| `tools/test-answers.mjs` | Tests how answers are read and compared, for every question of the site |
| `tools/test-data.mjs`, `tools/test-rules.mjs` | Tests of the data and of `firebase-rules.json`, without the real Firebase |
| `assets/store.js` | The only door to accounts and data. It picks one of the two files below |
| `assets/store-cloud.js` | Google sign-in and Firebase |
| `assets/store-demo.js` | The demo inside one browser |
| `assets/chat.js`, `assets/ai.js` | The AI chat of the teacher: the page, and what the AI gets to know about the topic and the class |
| `server/worker.js`, `server/math.js`, `server/proofs.js`, `wrangler.jsonc` | The AI server on Cloudflare Workers AI: rules and examples for the AI, check of its calculations, ready proofs of the formulas |
| `solids/topic-*.js`, `solids/topics.js` | Text, animations, formulas and question types of the 11 topics |
| `solids/stage.js`, `solids/scenes.js`, `solids/platonic.js` | The 3D models |
| `solids/questions.js`, `solids/quiz.js` | Checking answers and explaining mistakes |
| `solids/media.js` | Videos and links of a topic: YouTube, Instagram, TikTok, Google Drive, and the editor for the teacher |
| `solids/board.js` | The drawing board |
| `assets/phone.css` | How every page looks on a phone, up to 640 px wide: smaller letters, lists, the menu at the bottom. It is loaded last, a laptop does not use it |
| `assets/vibe.js` | The tab Vibe coding, the list of works of the teacher. Data: `works/<student>/<topic>` and `codes/<student>/<topic>`, in a lesson also `lessons/<group>/codes` |
| `assets/sandbox.js` | Runs pasted code in a closed window: it cannot see the account, the page or the database, and it has no internet except libraries from public CDNs |
| `assets/scene3d.js` | The 3D scene for this code: light, floor, camera, turning, short commands. It understands plain three.js code and whole HTML pages |
| `assets/vibe-examples.js` | One 3D example for every topic of Solids and for every section, and the problems for a live lesson |
| `assets/topic.js`, `assets/topic.css` | The page around a topic: list of topics, tabs, progress, link to the next part, cards that open a big window |
| `solids/pictures.js`, `solids/ar.js` | Pictures with dots and 360° photos, a solid on a real desk |
| `ar.html`, `assets/ar-page.js`, `assets/ar-card.js` | AR by a printed card: the page with the camera and the cards for the printer |
| `assets/vendor/tracear/` | TraceAR 0.2.1, it has to lie on the same site as the page |

## Good to know

- The free Firebase plan allows 100 people online at once and 10 GB of traffic a month.
- Levels of a topic: Started, Halfway (half of the questions are right), Learned (the goal is reached: 4 of 5 questions, never more than 7), Learned for good (three of them are right again on another day). Students see the goal at the top of the topic, a ring that fills up and a green tick for Learned.
- A whole answer must be exact: 717 is not 720. An answer with decimals may be rounded to two places. After the number only the unit of the question is allowed.
- Homework keeps the right answers of the first try and the last answers. The teacher sees both.
- Every student chooses the group once. The teacher can move a student (Students, press the name) and add or hide groups (the list Group, Change the groups).
- A live lesson belongs to one group, so two groups can have lessons at the same time. The next lesson of a group deletes the drawings and answers of its last lesson. Answers to questions stay in Students.
- "Who needs help" is counted from the answers. It is a hint, not a mark.
- Groups, live lessons, homework, works of Vibe coding and the progress on all devices of a student need the rules from `firebase-rules.json`. After a change of this file copy it to Firebase again: Realtime Database, Rules, Publish.
- Security: the code of a website is always open to its visitors, also when the repository is private. So there are no passwords or secret keys in it, and the data is protected by the rules in Firebase. The right answers of the questions are in the code too: Practice is for learning, not for an exam.
- "Create 5 for me" builds questions from templates with random sizes. It is not AI.
- The AI chat is only for teachers. With every message the AI gets the formulas of the topic, checked questions with answers and the common mistakes of the class, without names of students. The server checks simple calculations in the answers, but the AI can still be wrong in other things. Proofs of the main formulas are ready texts in `server/proofs.js`, not written by the AI. It is free up to a daily limit.
- A video, a link or a picture can be for all groups or for some of them. This only sorts the page of a student: the database gives the whole list to everybody who is signed in, so do not put answers of a test there.
- Pictures with dots replace ThingLink. A dot can have a text, a formula, a video, a sound or a question. A photo twice as wide as high opens as a 360° photo.
- AR on a phone needs an https address. AR by a card was tested only with a drawn camera picture, not on a real phone yet.

## Libraries

- [three.js](https://github.com/mrdoob/three.js), MIT
- [perfect-freehand](https://github.com/steveruizok/perfect-freehand), MIT
- [model-viewer](https://github.com/google/model-viewer), Apache-2.0
- [TraceAR](https://github.com/CagKebabi/TraceAR), MIT: finds the AR card in the camera
- [Pannellum](https://github.com/mpetroff/pannellum), MIT: 360° photos
- [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), MIT: the codes on the AR cards
- [gpt-oss-120b](https://huggingface.co/openai/gpt-oss-120b) by OpenAI, Apache-2.0, on Cloudflare Workers AI
- [Llama 3.3](https://www.llama.com/llama3_3/license/) by Meta on [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/). Built with Llama
- [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), Apache-2.0: the voice of the lessons, recorded before (see [tools/voice](tools/voice))
- [Firebase JavaScript SDK](https://github.com/firebase/firebase-js-sdk), Apache-2.0
- [GeoGebra](https://www.geogebra.org/license), free for non-commercial use
- [KaTeX](https://github.com/KaTeX/KaTeX), MIT
- [MathLive](https://github.com/arnog/mathlive), MIT: the field for a formula
- [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs), MIT: when to repeat a question
- [canvas-confetti](https://github.com/catdad/canvas-confetti), ISC
- Fonts: IBM Plex Sans and Outfit, SIL Open Font License
