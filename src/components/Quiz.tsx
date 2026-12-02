import { useState } from 'react'
import { Zap, CheckCircle2, XCircle, Bookmark, Flag, RotateCcw, Shuffle, Target, ArrowRight } from 'lucide-react'
import { sections, topics, topicIndex, sectionOf } from '../content/spec'
import { quizByTopic, type QuizQuestion, type Option } from '../content/questions'
import { dateFormat, logActivity, metricFor, recordAnswer, shuffled, toggle, type Progress, type ProgressUpdate, type QuizResult } from '../state'
import { SectionCards } from './Learn'
import { Action, Breadcrumb, LinkButton, PageHead, Pill, ProgressBar, TextLink } from './ui'

export function Quizzes({id,questionId,data,update}:{id?:string;questionId?:string;data:Progress;update:ProgressUpdate}) {
  const topic=id?topicIndex[id]:undefined
  const section=sections.find(item=>item.id===id)
  if(topic) return <QuizTopic key={id+':'+(questionId??'')} topicId={topic.id} initialId={questionId} data={data} update={update}/>
  return <>
    {section&&<Breadcrumb items={[{name:'Topic quizzes',href:'/quiz'},{name:section.title}]}/>}
    <PageHead eyebrow={section?.id??'ACTIVE RECALL'} title={section?section.title+' quizzes':'Topic quizzes'} description="Answer original questions and review the reasoning behind each option." icon={Zap}/>
    {section ? <div className="card rows">{topics.filter(item=>sectionOf(item.id)===section.id).map(item=><a className="list-row" href={`#/quiz/${item.id}`} key={item.id}><span className="row-code">{item.id}</span><strong>{item.title}</strong><span className="row-tail">{quizByTopic[item.id].length} questions</span></a>)}</div> : <SectionCards data={data} target="quiz"/>}
  </>
}
type Item = { question:QuizQuestion; options:Option[] }
type Answer = {id:string;text:string;correct:boolean}
const build=(questions:QuizQuestion[], random:boolean, mix:boolean):Item[]=>(random?shuffled(questions):questions).map(question=>({question,options:mix?shuffled(question.options):orderedOptions(question)}))
function orderedOptions(question:QuizQuestion):Option[] {
  const options=[...question.options]
  const position=Number(question.id.split('-').at(-1))%options.length
  options.splice(position,0,options.shift()!)
  return options
}

function QuizTopic({topicId,initialId,data,update}:{topicId:string;initialId?:string;data:Progress;update:ProgressUpdate}) {
  const topic=topicIndex[topicId]
  const questions=quizByTopic[topicId]
  const single=questions.find(question=>question.id===initialId)
  const [random,shuffleQuestion]=useState(false)
  const [mix,shuffleOptions]=useState(true)
  const [items,setItems]=useState<Item[]>(()=>single?build([single],false,true):[])
  const [answers,setAnswers]=useState<Answer[]>([])
  const [selected,select]=useState('')
  const [finished,finish]=useState(false)
  const score=answers.filter(answer=>answer.correct).length
  const history=data.quizzes.filter(attempt=>attempt.topic===topicId).slice().reverse()
  const latest=new Map(data.attempts.filter(a=>a.source==='quiz'&&a.topic===topicId).map(item=>[item.id,item.correct]))
  const incorrect=questions.filter(question=>latest.get(question.id)===false)
  const flagged=questions.filter(question=>data.flags.includes(question.id))
  const start=(bank=questions)=>{setItems(build(bank,random,mix));setAnswers([]);select('');finish(false)}
  const [position,setPosition]=useState(0)
  const begin=(bank=questions)=>{start(bank);setPosition(0)}
  // The position stays fixed while the current response is being reviewed.
  const item=items[position]
  const answered=answers[position]
  const check=()=>{
    if(!item||answered||!selected)return
    const correct=item.options.some(option=>option.text===selected&&option.correct)
    const answer={id:item.question.id,text:selected,correct}
    setAnswers(previous=>[...previous,answer])
    update(previous=>recordAnswer({...previous,lastTopic:topicId},answer.id,topicId,correct,'quiz'))
  }
  const advance=()=>{
    if(!answered)return
    if(position+1<items.length){setPosition(position+1);select('');return}
    const attempt:QuizResult={id:crypto.randomUUID(),topic:topicId,time:Date.now(),correct:score,total:items.length,answers}
    update(previous=>logActivity({...previous,quizzes:[...previous.quizzes,attempt]},`Quiz · ${topic.title} · ${score}/${items.length}`,`/quiz/${topicId}`))
    finish(true)
  }
  const metric=metricFor(data,topicId)
  return <>
    <Breadcrumb items={[{name:'Topic quizzes',href:'/quiz'},{name:sectionOf(topicId),href:`/quiz/${sectionOf(topicId)}`},{name:topicId}]}/>
    <PageHead eyebrow={`${topicId} · SUBTOPIC QUIZ`} title={topic.title} description="Submit an answer to see the explanation. Your progress is saved in this browser." icon={Zap}><LinkButton to={`/learn/${topicId}`}>Revision notes</LinkButton></PageHead>
    {finished ? <section className="card quiz-card">
      <Pill kind="good">Attempt finished</Pill><h2>{score} of {items.length} correct</h2><ProgressBar value={Math.round(100*score/items.length)} label="Quiz accuracy"/>
      <p>Current subtopic mastery is {metric.mastery}%.</p><div className="button-row"><Action icon={RotateCcw} onClick={()=>begin()}>Retake full quiz</Action><Action variant="secondary" disabled={!incorrect.length} onClick={()=>begin(incorrect)}>Retry incorrect questions</Action><LinkButton to={`/bank/${topicId}`}>Exam practice</LinkButton></div>
    </section> : item ? <section className="card quiz-card">
      <div className="quiz-top"><Pill kind="accent">{item.question.difficulty}</Pill><span>Question {position+1} of {items.length}</span>
        <Action variant={data.flags.includes(item.question.id)?'primary':'quiet'} icon={Flag} aria-label="Flag question" aria-pressed={data.flags.includes(item.question.id)} onClick={()=>update(previous=>({...previous,flags:toggle(previous.flags,item.question.id)}))}/>
        <Action variant={data.bookmarks.includes(item.question.id)?'primary':'quiet'} icon={Bookmark} aria-label="Bookmark question" aria-pressed={data.bookmarks.includes(item.question.id)} onClick={()=>update(previous=>({...previous,bookmarks:toggle(previous.bookmarks,item.question.id)}))}/>
      </div>
      <ProgressBar value={Math.round(100*answers.length/items.length)} label="Questions answered"/>
      <fieldset className="quiz-options" disabled={Boolean(answered)}><legend>{item.question.prompt}</legend>
        {item.options.map((option,i)=><label className={`answer-option ${selected===option.text?'selected':''} ${answered?(option.correct?'correct':selected===option.text?'wrong':''):''}`} key={option.text}>
          <input type="radio" name="quiz-answer" checked={selected===option.text} onChange={()=>select(option.text)}/>
          <span className="answer-letter">{String.fromCharCode(65+i)}</span><span>{option.text}</span>{answered&&option.correct&&<CheckCircle2 size={18}/>}
        </label>)}
      </fieldset>
      {answered ? <>
        <div className={`feedback ${answered.correct?'positive':'negative'}`} role="status">
          <strong>{answered.correct?<CheckCircle2 size={20}/>:<XCircle size={20}/>} {answered.correct?'Correct':'Incorrect'}</strong>
          <p><strong>Correct answer</strong> {item.options.find(option=>option.correct)?.text}</p>
          <ul>{item.options.map(option=><li key={option.text}><b>{option.text}</b><span>{option.feedback}</span></li>)}</ul>
          <p><TextLink to={`/learn/${topicId}`}>Review {topic.title}</TextLink></p>
        </div>
        <Action icon={ArrowRight} onClick={advance}>{position+1===items.length?'Finish quiz':'Next question'}</Action>
      </> : <Action disabled={!selected} onClick={check}>Submit answer</Action>}
    </section> : <section className="card quiz-card"><Target className="feature-icon" size={27}/><h2>{questions.length} questions</h2><p>Start with definitions and progress to application and A* challenges, or shuffle the order.</p>
      <div className="quiz-settings"><label className="check"><input type="checkbox" checked={random} onChange={e=>shuffleQuestion(e.target.checked)}/><Shuffle size={16}/> Randomise questions</label><label className="check"><input type="checkbox" checked={mix} onChange={e=>shuffleOptions(e.target.checked)}/> Shuffle answer options</label></div>
      <div className="button-row"><Action onClick={()=>begin()}>Start quiz</Action><Action variant="secondary" disabled={!incorrect.length} onClick={()=>begin(incorrect)}>Retry incorrect ({incorrect.length})</Action><Action variant="secondary" disabled={!flagged.length} onClick={()=>begin(flagged)}>Review flagged ({flagged.length})</Action></div>
    </section>}
    {history.length>0&&<section className="card card-section lesson-card"><h2>Previous attempts</h2>{history.map(attempt=><details className="lesson-detail" key={attempt.id}><summary>{dateFormat(attempt.time)} · {attempt.correct}/{attempt.total} correct</summary>
      {attempt.answers?.map(answer=>{const q=questions.find(question=>question.id===answer.id);return q&&<p key={answer.id}><Pill kind={answer.correct?'good':'warning'}>{answer.correct?'Correct':'Incorrect'}</Pill> {q.prompt} <TextLink to={`/quiz/${topicId}/${q.id}`}>Try question</TextLink></p>})}
    </details>)}</section>}
  </>
}
