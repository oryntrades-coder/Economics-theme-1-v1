import { cases } from './exam-cases.ts'
import { essays } from './exam-essays.ts'
import { shortItems } from './exam-short.ts'
import { quizQuestions, type Difficulty, type Option } from './questions.ts'
import { sectionOf, sections, topicIndex, type DiagramId } from './spec.ts'

export type ExamQuestion = {
  id: string; topics: string[]; section: string; marks: number; type: string; command: string
  difficulty: Difficulty; prompt: string; hint: string; model: string; alternative: string
  diagram?: DiagramId; extract?: string; caseId?: string; context?: string; number?: number; options?: Option[]
}

const commandFor = (marks: number, prompt: string) => ({
  8:'Examine', 10:'Assess', 12:'Discuss', 15:'Discuss', 25:'Evaluate',
}[marks] ?? (prompt.startsWith('Using') ? 'Explain' : prompt.split(' ')[0]))

function written(row: string, id: string, extract?: string, caseId?: string): ExamQuestion {
  const [refs, tariff, type, prompt, hint, model, alternative, diagram, numeric] = row.split('|')
  const topics = refs.split(',')
  const marks = Number(tariff)
  return {
    id, topics, section:sectionOf(topics[0]), type, marks, command:commandFor(marks, prompt), prompt, hint,
    difficulty:marks <= 3 ? 'Foundation' : marks <= 5 ? 'Intermediate' : marks <= 12 ? 'Advanced' : 'A* challenge',
    model:model.replaceAll('¶', '\n\n'), alternative,
    diagram:(diagram?.trim() || undefined) as DiagramId | undefined, extract, caseId,
    number:numeric ? Number(numeric.replace('−', '-')) : undefined,
  }
}
const essayItems = essays.trim().split('\n').map(row => {
  const [id, refs, context, prompt, hint, model, alternative, diagram] = row.split('|')
  return { ...written([refs, 25, 'Essay', prompt, hint, model, alternative, diagram].join('|'), id), context }
})
export const examQuestions: ExamQuestion[] = [
  ...cases.flatMap(({ id, extract, title, items }) => items.trim().split('\n').map((row, i) =>
    ({ ...written(row, `${id}-${i+1}`, extract, id), context:title }))),
  ...essayItems,
  ...shortItems.trim().split('\n').map((row, i) => written(row, `short-${i+1}`)),
  ...quizQuestions.filter(question => /-(5|9|14)$/.test(question.id)).map(question => {
    const options=[...question.options]
    const offset=Number(question.id.split('-').at(-1))+Number(question.topic.split('.').at(-1))
    options.splice(offset%options.length,0,options.shift()!)
    return {
      id:`exam-${question.id}`, topics:[question.topic], section:sectionOf(question.topic), marks:1,
      type:'Multiple choice', command:'Select', difficulty:question.difficulty, prompt:question.prompt,
      hint:`Identify the decision rule in ${topicIndex[question.topic].title}.`,
      model:question.options[0].feedback, alternative:'Award one mark for the correct option.', options,
    }
  }),
]
export const examIndex: Record<string, ExamQuestion> = Object.assign(Object.create(null), Object.fromEntries(examQuestions.map(question => [question.id, question])))
export const examTypes = [...new Set(examQuestions.map(question => question.type))].sort()
export const examCommands = [...new Set(examQuestions.map(question => question.command))].sort()
export const examTariffs = [...new Set(examQuestions.map(question => question.marks))].sort((a,b) => a-b)

export function mockIds(caseId:string,essay:string) {
  const offset=Math.max(0,cases.findIndex(pack=>pack.id===caseId))
  const short=examQuestions.filter(q=>q.id.startsWith('short-')&&q.marks===4)
  const choice=examQuestions.filter(q=>q.options)
  const bySection=(bank:ExamQuestion[])=>sections.map(section=>{
    const eligible=bank.filter(q=>q.section===section.id)
    return eligible[offset%eligible.length].id
  })
  const chosenShort=bySection(short)
  const chosenMc=bySection(choice)
  const extraShort=short.filter(q=>!chosenShort.includes(q.id))
  const extraMc=choice.filter(q=>q.section==='1.2'&&!chosenMc.includes(q.id))
  return [...chosenMc,extraMc[offset%extraMc.length].id,...chosenShort,extraShort[offset%extraShort.length].id,
    ...examQuestions.filter(q=>q.caseId===caseId).map(q=>q.id),essay]
}

export const assessmentSource = 'https://qualifications.pearson.com/content/dam/pdf/A-Level/Economics/2015/Exam-materials/9ec0-01-rms-20240815.pdf'
export const assessmentPaper = 'https://qualifications.pearson.com/content/dam/pdf/A-Level/Economics/2015/Exam-materials/9ec0-01-que-20240516.pdf'

export const marking: Record<number, { split: string; guidance: string }> = {
  8:{split:'K 2 · App 2 · An 2 · Ev 2',guidance:'Point-mark identifiable knowledge, linked applications and analysis. For evaluation, credit two distinct qualifications or one qualification with a developed consequence.'},
  10:{split:'KAA 6 · Evaluation 4',guidance:'KAA levels 1–2, 3–4, 5–6. Evaluation levels 1–2, 3–4. Select each level by best fit, then place within it using the quality of economic reasoning and application.'},
  12:{split:'KAA 8 · Evaluation 4',guidance:'KAA levels 1–2, 3–5, 6–8. Evaluation levels 1–2, 3–4. For the top ranges show accurate, connected, applied reasoning and a developed qualification.'},
  15:{split:'KAA 9 · Evaluation 6',guidance:'KAA levels 1–3, 4–6, 7–9. Evaluation levels 1–2, 3–4, 5–6. Use the specific evidence, build sustained chains, and compare how conditions affect the outcome.'},
  25:{split:'KAA 16 · Evaluation 9',guidance:'KAA levels 1–4, 5–8, 9–12, 13–16. Evaluation levels 1–3, 4–6, 7–9. Top responses integrate examples, connect several stages and justify a judgement after weighing mechanisms. Zero is available for no creditworthy material.'},
}

export function pointMarking(question: ExamQuestion): string[] {
  if (question.options) {
    return [`1 mark for ${question.options.find(option => option.correct)?.text}. ${question.model}`]
  }
  if (question.number !== undefined) {
    return question.marks === 2
      ? ['1 mark for the correct relationship or intermediate calculation.', '1 mark for the correct result.']
      : [`Up to ${question.marks - 1} marks for selecting the appropriate values, showing the relationship and substituting or rearranging correctly.`, '1 mark for the correct result.']
  }
  if (question.marks >= 8) return []
  if (question.type === 'Diagram') {
    return ['1 mark for correctly labelled axes and initial curves or frontier.', '1 mark for the correct change, constraint or comparison point.',
      `${question.marks-2} marks for explaining the mechanism and the contextual consequence indicated by the diagram.`]
  }
  if (question.marks === 2) return ['1 mark for each correctly explained distinction or defining property in context.']
  return [`1 mark for the relevant economic idea, 1 mark for applying it to the context, and ${question.marks-2} for the explained link or consequence.`]
}

export const judged = (question: ExamQuestion) => !question.options && question.number === undefined

export function isCorrect(question: ExamQuestion, raw: string): boolean {
  if (question.options) return question.options.some(option => option.text === raw && option.correct)
  if (question.number === undefined || !raw.trim()) return false
  const cleaned = raw.trim().replaceAll('£','').replaceAll(',','').replace('−','-').replace(/%$/, '')
  const [top, bottom, ...rest] = cleaned.split('/')
  if (!top.trim() || rest.length || (bottom !== undefined && !bottom.trim())) return false
  const value = bottom === undefined ? Number(top) : Number(top) / Number(bottom)
  const tolerance = Number.isInteger(question.number) ? 0.00001 : 0.005
  return Number.isFinite(value) && Math.abs(value-question.number) <= tolerance
}
