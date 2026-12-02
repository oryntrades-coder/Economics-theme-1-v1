import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { sections, topics, topicIndex, sectionOf, diagramNames } from '../src/content/spec.ts'
import { quizQuestions, quizByTopic } from '../src/content/questions.ts'
import { examQuestions, examIndex, examTariffs, isCorrect, mockIds, pointMarking } from '../src/content/exam.ts'
import { flashcards } from '../src/content/flashcards.ts'
import { applications } from '../src/content/applications.ts'
import { cases } from '../src/content/exam-cases.ts'
import { at, buildMarket, defaults, diagramPractice, exterior } from '../src/content/diagram-model.ts'

const expected = {
  '1.1': [3, 2, 3, 3, 4, 3],
  '1.2': [1, 3, 6, 2, 5, 4, 2, 3, 1, 1],
  '1.3': [2, 5, 2, 2],
  '1.4': [2, 3],
}

const unique = (items, label) => assert.equal(new Set(items).size, items.length, 'Duplicate ' + label)
const topicIds = topics.map(t => t.id)
unique(topicIds, 'topic ID')
unique(quizQuestions.map(q => q.id), 'quiz ID')
unique(quizQuestions.map(q => q.prompt.trim().toLowerCase()), 'quiz prompt')
unique(examQuestions.map(q => q.id), 'exam ID')
unique(examQuestions.map(q => q.prompt.trim().toLowerCase()), 'exam prompt')
unique(flashcards.map(c => c.id), 'flashcard ID')
assert.deepEqual(examTariffs, [1,2,3,4,5,8,10,12,15,25])
const validDiagram = id => Object.hasOwn(diagramNames, id)
for (const section of sections) {
  const actual = topics.filter(t => sectionOf(t.id) === section.id)
  assert.deepEqual(actual.map(t => t.id), expected[section.id].map((_,i)=>section.id+'.'+(i+1)))
  assert.deepEqual(actual.map(t => t.requirements.length), expected[section.id])
  assert(examQuestions.filter(q => q.section === section.id).length >= 20)
}
for (const topic of topics) {
  assert(topic.sourcePages && topic.summary && topic.mastery && topic.pitfall && topic.example)
  assert(topic.definitions.length >= 3 && topic.chain.length >= 3)
  for (const requirement of topic.requirements) assert(requirement.objective && requirement.explanation.length >= 70)
  assert(topic.diagrams.every(validDiagram))
  const quizzes = quizByTopic[topic.id]
  assert(quizzes.length >= 15 && quizzes.length <= 30)
  assert.equal(new Set(quizzes.map(q=>q.difficulty)).size, 4)
  assert(flashcards.filter(c => c.topic === topic.id).length >= 5)
  assert(examQuestions.some(q => q.topics.includes(topic.id) && !q.options))
}
for (const q of quizQuestions) {
  assert(topicIndex[q.topic] && q.prompt && q.options.length >= 3, q.id)
  assert.equal(q.options.filter(o => o.correct).length, 1)
  unique(q.options.map(o => o.text), q.id+' option')
  assert(q.options.every(o => o.text && o.feedback), q.id+' feedback')
}
for (const q of examQuestions) {
  assert(q.topics.every(topic => Object.hasOwn(topicIndex, topic)), q.id)
  assert(q.prompt && q.hint && q.alternative && q.model, q.id)
  if (q.diagram) assert(validDiagram(q.diagram), q.id)
  if (q.number !== undefined) {
    assert(Number.isFinite(q.number) && isCorrect(q, String(q.number)), q.id)
    assert(!isCorrect(q, '') && !isCorrect(q, 'NaN') && !isCorrect(q, String(q.number + 10)), q.id)
  }
  if (q.options) {
    assert.equal(q.options.filter(o => isCorrect(q, o.text)).length, 1)
    assert(pointMarking(q).length > 0)
  }
}
for (const c of flashcards) assert((c.topic === 'technique' || Object.hasOwn(topicIndex,c.topic)) && c.front && c.back)
for (const pack of cases) {
  const questions = examQuestions.filter(q => q.caseId === pack.id)
  assert.deepEqual(questions.map(q => q.marks), [5,8,10,12,15])
  const essays=examQuestions.filter(q => q.type === 'Essay' && q.section === pack.section)
  assert.equal(essays.length,2)
  for(const essay of essays){
    const mock=mockIds(pack.id,essay.id)
    assert.equal(mock.length,16)
    unique(mock, pack.id+' mock question')
    assert.equal(mock.slice(0,10).reduce((sum,id)=>sum+examIndex[id].marks,0),25)
    assert.equal(mock.reduce((sum,id)=>sum+examIndex[id].marks,0),100)
  }
  assert(questions.every(q => q.extract?.startsWith('Fictional practice extract.')))
}
for (const [id,result] of Object.entries({
  'short-4':3, 'short-7':480, 'short-9':3, 'short-11':.75, 'short-12':20,
  'short-14':360, 'short-15':560, 'short-18':7, 'short-21':1120,
  'short-23':33.3, 'short-24':-.75, 'short-25':2.5, 'short-26':15, 'short-27':-4000,
})) assert.equal(examIndex[id]?.number,result)

const close = (a,b) => assert(Math.abs(a-b)<1e-7, a+' differs from '+b)
for (const id of Object.keys(diagramNames)) {
  const q = diagramPractice[id]
  assert(q.prompt && q.explain && q.task && q.answer >= 0 && q.answer < q.choices.length)
  if (['ppf','permits'].includes(id)) continue
  for (const demand of [-20,0,25]) for (const supply of [-22,0,9]) for (const dSlope of [.45,1,1.65]) for (const sSlope of [.35,.75,1.45]) {
    const base = {...defaults(id), demand, supply, dSlope, sSlope}
    for (const [policy,rate] of (id==='tax'?[[0,false],[35,false],[60,true]]:id==='subsidy'?[[0,false],[20,false]]:id==='ceiling'||id==='floor'?[[22,false],[94,false]]:exterior.includes(id)?[[0,false],[36,false]]:[[base.policy,false]])) {
      const m=buildMarket(id,{...base,policy,rate})
      close(at(m.demand,m.equilibrium), at(m.supply,m.equilibrium))
      close(at(m.socialDemand,m.efficientQ), at(m.socialSupply,m.efficientQ))
      assert(m.equilibrium>0&&m.quantity>=0&&m.buyerPrice>=0&&m.sellerPrice>=0)
      assert(m.privateLoss>=0&&m.socialLoss>=0&&m.consumerSurplus>=-1e-7&&m.producerSurplus>=-1e-7)
      if (id==='tax') {close(m.buyerPrice-m.sellerPrice,rate?m.sellerPrice*policy/100:policy);assert(m.quantity<=m.equilibrium)}
      if (id==='subsidy') {close(m.sellerPrice-m.buyerPrice,policy);assert(m.quantity>=m.equilibrium)}
      if (id==='ceiling') assert.equal(m.binds,policy<m.basePrice)
      if (id==='floor') assert.equal(m.binds,policy>m.basePrice)
      if ((id==='negative'||id==='negativeConsumption')&&policy) assert(m.efficientQ<m.equilibrium)
      if ((id==='positive'||id==='positiveProduction')&&policy) assert(m.efficientQ>m.equilibrium)
    }
  }
}

const requirements = topics.reduce((total,topic)=>total+topic.requirements.length,0)
const lines = [
  '# Theme 1 content coverage',
  '',
  'Pearson Edexcel Level 3 Advanced GCE in Economics A (9EC0), specification Issue 2, printed pp. 5–10. The application preserves the official subtopic titles and numbering. Learning objectives paraphrase the lettered requirements and explain their component points. The four supplied note packs informed the lessons. The repository contains original text, examples and practice extracts.',
  '',
  `**Inventory:** ${topics.length} lessons, ${requirements} lettered requirements, ${Object.keys(diagramNames).length} diagram models, ${quizQuestions.length} quiz items, ${flashcards.length} flashcards, ${examQuestions.length} exam-bank items and ${cases.length} fictional case-study packs. The bank includes ${examQuestions.filter(q=>q.options).length} multiple-choice items adapted from the quiz bank.`,
  '',
  '| Section | Subtopics | Lettered requirements | Quiz questions | Flashcards | Exam-bank items led by section |',
  '| --- | ---: | ---: | ---: | ---: | ---: |',
  ...sections.map(s=>{
    const subset=topics.filter(t=>sectionOf(t.id)===s.id)
    return `| ${s.id} ${s.title} | ${subset.length} | ${subset.reduce((acc,t)=>acc+t.requirements.length,0)} | ${subset.reduce((acc,t)=>acc+quizByTopic[t.id].length,0)} | ${flashcards.filter(c=>sectionOf(c.topic)===s.id).length} | ${examQuestions.filter(q=>q.section===s.id).length} |`
  }),
  '',
  'A question can appear under several specification points. The subtopic counts below reflect all question tags, while the section totals above count each question once.',
  '',
]
for (const topic of topics) {
  lines.push(`## ${topic.id} ${topic.title}`,'',`Source notes: ${topic.sourcePages}.`,'',
    '| Requirement | Lesson objective |','| --- | --- |',
    ...topic.requirements.map(req=>`| ${topic.id}(${req.letter}) | ${req.objective} |`),'',
    `- Diagrams: ${topic.diagrams.length?topic.diagrams.map(id=>diagramNames[id]).join(', '):'No dedicated diagram for this requirement.'}`,
    `- Quiz items: ${quizByTopic[topic.id].length} (${quizByTopic[topic.id][0].id} through ${quizByTopic[topic.id].at(-1).id}).`,
    `- Flashcards: ${flashcards.filter(c=>c.topic===topic.id).map(c=>c.id).join(', ')}.`,
    `- Examination questions: ${examQuestions.filter(q=>q.topics.includes(topic.id)).map(q=>q.id).join(', ')}.`,
    ...(applications[topic.id]??[]).map(item=>`- Supplementary UK application: [${item.title}](${item.url}).`),
    ...(topic.supplement?[`- Supplementary clarification: ${topic.supplement}`]:[]),'')
}
lines.push('## Verification','',
  'The content check verifies specification IDs and requirement counts, minimum quiz and flashcard coverage, unique prompts and IDs, answer feedback, valid case-study tariffs, references and numerical answer data. It exercises the plotted market equations over control ranges and checks equilibrium, intervention wedges, eligibility of price controls, and the direction of externality results. The check validates structure and model invariants. It does not predict an examination grade or provide exam-board endorsement.','',
  'The production bundle was built and its relative asset paths checked. A simulated DOM test exercised global search, lesson modes, checklist persistence, quiz retakes, diagram settings, objective marking and written self-assessment, mock autosave and timer expiry, flashcard scheduling, dark-mode persistence and backup export/import/reset. Live desktop and mobile visual checks and a GitHub Pages deployment were unavailable for this delivery.','')
const report = lines.join('\n')
const file = new URL('../COVERAGE.md', import.meta.url)
if (process.argv.includes('--write')) writeFileSync(file, report)
else assert.equal(readFileSync(file,'utf8'),report,'Regenerate COVERAGE.md with npm run check:content -- --write')
console.log(`Verified ${topics.length} subtopics, ${requirements} requirements, ${quizQuestions.length} quiz items, ${examQuestions.length} exam items, ${flashcards.length} flashcards and ${Object.keys(diagramNames).length} diagram models.`)
