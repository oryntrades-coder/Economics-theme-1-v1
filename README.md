# MarketLab

MarketLab is an independent study application for Pearson Edexcel A-level Economics A (9EC0), Theme 1, Introduction to markets and market failure. It includes 22 lessons, 330 quiz questions, 16 interactive diagrams, 121 flashcards and 141 examination-bank questions. Of those 141, 66 are multiple-choice items adapted from the lesson quizzes. The bank also has eight fictional case studies and eight original 25-mark essays.

## Run locally

Use Node.js 22 or newer.

```sh
npm install
npm run dev
```

Open the local address printed by Vite. No account, API key, external font or paid service is required. The app stores revision progress in the browser. Progress can be exported and restored from **Progress and analytics**. Backups contain your written practice responses.

## Build and check

```sh
npm run check:content
npm run build
npm run preview
```

The production output is in `dist/`. Vite uses relative asset paths. Hash routes such as `#/learn/1.3.2` work at a repository subdirectory and on refresh, including without a custom 404 page.

The content check verifies question and card IDs, specification references, feedback, numeric solutions, expected case-study tariffs, coverage and diagram model balances. If you edit the content, run `npm run check:content -- --write` to regenerate [COVERAGE.md](COVERAGE.md). The GitHub workflow checks that this report matches the source.

## Publish to GitHub Pages

1. Create a GitHub repository and put the contents of this folder at the repository root. Include hidden files, especially `.github/workflows/pages.yml`.
2. Push to the `main` branch. If you use another default branch, update the branch in the workflow first.
3. In the repository, choose **Settings → Pages → Build and deployment → Source → GitHub Actions**.
4. Run **Deploy to GitHub Pages** from the **Actions** tab or push another commit to `main`. The workflow runs `npm ci`, checks content, builds the app and publishes `dist/`.
5. Open the URL in the workflow’s deployment result or in **Settings → Pages**. Try a direct hash link, such as `https://USERNAME.github.io/REPOSITORY/#/learn/1.3.2`.

[GitHub Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

## Study features

- **Lessons** offer detailed, quick revision and A* mastery views using the same content. Supplementary explanations are labelled.
- **Diagrams** model changes in curves, prices, quantities, wedges, surplus and welfare. Practice prompts cover diagram reasoning, controls and labelling. Values are illustrative and the model assumptions appear beside each chart.
- **Quizzes** show feedback after submission, retain completed attempts, and let learners revisit incorrect, bookmarked or flagged items. Mastery uses the latest score on each distinct item. A subtopic reaches the mastery threshold at 80% of its bank correct. This is a study metric, not a predicted Pearson grade.
- **Exam practice** includes short, calculation, diagram, extract and extended questions. Original items use Paper 1 conventions. A Theme 1 mock has 25 marks of short questions, a 50-mark case and a chosen 25-mark essay. The official Paper 1 also assesses Theme 3. Numeric checks award marks for correct results. Review the working for method credit and use self-assessment for written answers.
- **Flashcards** schedule reviews by confidence. In due order, weak ratings come first. Again returns after ten minutes. Hard, Good and Easy start at one, three and seven days.
- **Progress** stays with the browser, profile and website origin. Export before moving to another device, switching URLs or clearing the browser. Imports and resets require confirmation in the interface.

## Update the content

| File | Responsibility |
| --- | --- |
| `src/content/spec.ts` | Section titles, topic IDs, lettered learning objectives, lesson text and diagram links |
| `src/content/comparisons.ts` | Comparison tables keyed by topic ID |
| `src/content/quiz-1.ts`, `quiz-2.ts`, `quiz-3.ts` | Original subtopic quiz questions grouped by official numbering |
| `src/content/exam-cases.ts`, `exam-extra.ts`, `exam-essays.ts`, `exam-short.ts` | Data response, essay and short-answer banks |
| `src/content/exam.ts` | Exam item types, tariff guidance and numeric marking |
| `src/content/exam-rubrics.ts` | Question-specific assessment criteria and essay feedback |
| `src/content/flashcards.ts` | Active-recall prompts, definition cards and exam technique |
| `src/content/diagram-model.ts` | Supply and demand models, presets and reconstruction checks |
| `src/state.ts` | Progress schema, backup validation and mastery calculations |
| `src/components/` | Reusable learning, quiz, graph, examination and revision views |

Quiz rows use `question|option~feedback|option~feedback|…`. The first authored option is the correct one; the quiz UI reorders it. Each exam authoring file documents or uses a compact row format; `exam.ts` gives the typed schema. Within model answers, `¶` starts a new paragraph. Add new rows at the end of an existing bank to keep saved identifiers stable. If you reorder or replace existing items, preserve their IDs or write a progress migration before publishing.

To create a new lesson, add its section and numbered topic, requirement explanations and definitions, quiz items, active-recall prompts and examination questions. Link a relevant model where one is needed. Keep the topic ID consistent across files. Run the content check and the build.

## Extend to other themes

Add the theme’s sections and topics to the curriculum data, keeping the board’s distinct IDs such as `2.1.1`. The lesson views, progress store, quiz engine and general exam filters use topic IDs and can consume new content. Add a theme selector and group navigation, coverage and dashboard summaries by the first segment of each topic ID. Update the Theme 1-specific mock presets separately for each assessment structure. The content checker’s expected counts and report target are explicitly scoped to Theme 1, so add a separate expectation map or generalise the checker before adding a new theme. Preserve stable IDs for existing progress.

## Sources and assessment provenance

The attached learner notes for 1.1, 1.2, 1.3 and 1.4 were the primary teaching sources. [COVERAGE.md](COVERAGE.md) maps them to the supplied Pearson specification, Issue 2, printed pages 5–10, and highlights supplementary teaching. The application uses the official subtopic titles and paraphrased learning objectives. The source PDFs and third-party diagrams are excluded.

Pearson’s published Paper 1 and mark scheme were used to verify the assessment structure, tariffs and marking approach. The platform’s questions, extracts, rubrics and answers are original practice resources. Fictional figures are marked as such. The platform does not offer examiner marking or a guaranteed grade.

- [Pearson Edexcel 9EC0/01 Paper 1, June 2024](https://qualifications.pearson.com/content/dam/pdf/A-Level/Economics/2015/Exam-materials/9ec0-01-que-20240516.pdf)
- [Pearson Edexcel 9EC0/01 mark scheme, June 2024](https://qualifications.pearson.com/content/dam/pdf/A-Level/Economics/2015/Exam-materials/9ec0-01-rms-20240815.pdf)
