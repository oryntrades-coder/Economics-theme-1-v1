import { useEffect, useState } from 'react'
import { Bookmark, CheckCircle2, ChevronLeft, ChevronRight, ClipboardList, Clock3, FileCheck2, ListFilter, Play, SquarePen, TimerReset } from 'lucide-react'
import { sections, topicIndex, topics, sectionOf, diagramNames } from '../content/spec'
import { examCommands, examIndex, examQuestions, examTariffs, examTypes, isCorrect, judged, marking, mockIds, pointMarking, type ExamQuestion } from '../content/exam'
import { cases } from '../content/exam-cases'
import { rubricNotes, weakEssayExamples } from '../content/exam-rubrics'
import { difficulties } from '../content/questions'
import { dateFormat, logActivity, recordAnswer, shuffled, toggle, type ExamRun, type Progress, type ProgressUpdate } from '../state'
import { Action, Breadcrumb, Empty, LinkButton, PageHead, Pill, TextLink } from './ui'

type Filters = {section:string;topic:string;difficulty:string;marks:string;command:string;type:string;history:string}
const emptyFilters:Filters={section:'',topic:'',difficulty:'',marks:'',command:'',type:'',history:''}
const guess = (id?:string)=>({...emptyFilters,section:sections.some(item=>item.id===id)?id??'':'',topic:id&&topicIndex[id]?id:''})
function filterQuestions(f:Filters,data:Progress,query='') {
  const attempted=new Set(data.attempts.filter(item=>item.source==='exam').map(item=>item.id))
  const wrong=new Map(data.attempts.filter(item=>item.source==='exam').map(item=>[item.id,!item.correct]))
  const written=new Set(data.exams.flatMap(run=>run.ids.filter(id=>run.responses[id]?.trim())))
  const lower=query.toLowerCase().trim()
  return examQuestions.filter(q=>
    (!f.section||q.section===f.section)&&(!f.topic||q.topics.includes(f.topic))&&(!f.difficulty||q.difficulty===f.difficulty)
    &&(!f.marks||q.marks===Number(f.marks))&&(!f.command||q.command===f.command)&&(!f.type||q.type===f.type)
    &&(f.history==='incorrect'?wrong.get(q.id)===true:f.history==='unattempted'?!attempted.has(q.id)&&!written.has(q.id):true)
    &&(!lower||[q.prompt,q.context,q.extract,q.id,...q.topics.map(id=>topicIndex[id]?.title)].join(' ').toLowerCase().includes(lower)),
  )
}
type Pick={id:string;label:string}
function SelectField({label,value,onChange,values,blank}:{label:string;value:string;onChange:(value:string)=>void;values:(string|Pick)[];blank?:string}) {
  return <label className="select-field">{label}<select value={value} onChange={e=>onChange(e.target.value)}>
    {blank&&<option value="">{blank}</option>}
    {values.map(value=>typeof value==='string'?<option key={value}>{value}</option>:<option key={value.id} value={value.id}>{value.label}</option>)}
  </select></label>
}
function FiltersPanel({filters,onChange}:{filters:Filters;onChange:(value:Filters)=>void}) {
  const change=(name:keyof Filters,value:string)=>onChange({...filters,[name]:value,...(name==='section'?{topic:''}:{})})
  return <div className="filters-grid">
    <SelectField label="Section" value={filters.section} onChange={value=>change('section',value)} values={sections.map(section=>({id:section.id,label:section.id+' '+section.title}))} blank="All sections"/>
    <SelectField label="Specification point" value={filters.topic} onChange={value=>change('topic',value)} values={topics.filter(topic=>!filters.section||sectionOf(topic.id)===filters.section).map(topic=>({id:topic.id,label:topic.id+' '+topic.title}))} blank="All subtopics"/>
    <SelectField label="Difficulty" value={filters.difficulty} onChange={value=>change('difficulty',value)} values={[...difficulties]} blank="Any difficulty"/>
    <SelectField label="Marks" value={filters.marks} onChange={value=>change('marks',value)} values={examTariffs.map(String)} blank="Any tariff"/>
    <SelectField label="Command word" value={filters.command} onChange={value=>change('command',value)} values={examCommands} blank="Any command word"/>
    <SelectField label="Question type" value={filters.type} onChange={value=>change('type',value)} values={examTypes} blank="Any type"/>
    <SelectField label="Previous attempts" value={filters.history} onChange={value=>change('history',value)} values={[{id:'incorrect',label:'Previously incorrect objective questions'},{id:'unattempted',label:'Unattempted questions'}]} blank="Any history"/>
  </div>
}

export function ExamBank({id,data,update}:{id?:string;data:Progress;update:ProgressUpdate}) {
  const question=id?examIndex[id]:undefined
  return question?<BankQuestion key={question.id} question={question} data={data} update={update}/>:<BankList key={id} initial={id} data={data}/>
}
function BankList({initial,data}:{initial?:string;data:Progress}) {
  const [filters,set]=useState(()=>guess(initial))
  const [query,setQuery]=useState('')
  const [page,setPage]=useState(1)
  const list=filterQuestions(filters,data,query)
  const section=sections.find(item=>item.id===initial)
  const topic=initial?topicIndex[initial]:undefined
  return <>
    <PageHead eyebrow="ORIGINAL EDEXCEL-STYLE PRACTICE" title={section?section.title+' exam practice':topic?topic.title+' exam practice':'Examination question bank'} description="Practise short answers, calculations, data response and essays. Reveal hints and marking guidance when you’re ready." icon={ClipboardList}><LinkButton to="/simulator" icon={Clock3}>Timed practice</LinkButton></PageHead>
    <div className="button-row bank-sections"><LinkButton to="/bank" variant={!initial?'primary':'secondary'}>All sections</LinkButton>{sections.map(section=><LinkButton to={`/bank/${section.id}`} key={section.id} variant={initial===section.id?'primary':'secondary'}>{section.id} {section.title}</LinkButton>)}</div>
    <section className="card filters"><h2><ListFilter size={19}/> Filters</h2>
      <label className="select-field">Search questions<input type="search" placeholder="e.g. rent ceiling" value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}}/></label>
      <FiltersPanel filters={filters} onChange={value=>{set(value);setPage(1)}}/>
      <Action variant="quiet" onClick={()=>{set(emptyFilters);setQuery('');setPage(1)}}>Clear filters</Action></section>
    <p className="result-count" role="status">{list.length} {list.length===1?'question':'questions'}</p>
    {!list.length?<Empty title="No questions match these filters"/>:<div className="card rows">
      {list.slice(0,page*16).map(q=><a key={q.id} className="list-row question-row" href={`#/bank/${q.id}`}><span className="row-code">{q.topics[0]}</span><div><strong>{q.prompt}</strong><small>{q.type} · {q.difficulty}</small></div><span className="row-tail">{q.marks} {q.marks===1?'mark':'marks'} <ChevronRight size={16}/></span></a>)}
    </div>}
    {page*16<list.length&&<Action className="spaced" variant="secondary" onClick={()=>setPage(previous=>previous+1)}>Show more questions</Action>}
  </>
}

function BankQuestion({question:q,data,update}:{question:ExamQuestion;data:Progress;update:ProgressUpdate}) {
  const [response,respond]=useState('')
  const [checked,check]=useState(false)
  const [writtenRun,setWrittenRun]=useState('')
  const wrote=Boolean(writtenRun)
  const [score,setScore]=useState<number|undefined>()
  const saved=data.bookmarks.includes(q.id)
  return <>
    <Breadcrumb items={[{name:'Question bank',href:'/bank'},{name:q.section,href:`/bank/${q.section}`},{name:q.command}]}/>
    <PageHead eyebrow={`${q.topics.join(' · ')} · ${q.marks} ${q.marks===1?'MARK':'MARKS'}`} title={q.context&&!q.extract?q.command+' essay':q.context??q.type+' practice'} description="Original practice question" icon={ClipboardList}>
      <Action icon={Bookmark} variant={saved?'primary':'secondary'} aria-pressed={saved} onClick={()=>update(previous=>({...previous,bookmarks:toggle(previous.bookmarks,q.id)}))}>{saved?'Bookmarked':'Bookmark'}</Action>
    </PageHead>
    <section className="card exam-question">
      <QuestionBody q={q} response={response} onChange={respond} disabled={checked||wrote} />
      <div className="button-row">
        {judged(q)?<Action icon={SquarePen} disabled={!response.trim()||wrote} onClick={()=>{const id=crypto.randomUUID();setWrittenRun(id);setScore(undefined);update(previous=>saveRun(previous,{id,title:q.context??q.type,ids:[q.id],responses:{[q.id]:response},scores:{},created:Date.now(),deadline:null}))}}>{wrote?'Attempt recorded':'Record written attempt'}</Action>:
          <Action icon={CheckCircle2} disabled={!response.trim()||checked} onClick={()=>{check(true);update(previous=>saveRun(previous,{id:crypto.randomUUID(),title:q.context??q.type,ids:[q.id],responses:{[q.id]:response},scores:{},created:Date.now(),deadline:null}))}}>Check answer</Action>}
        {(checked||wrote)&&<Action variant="secondary" onClick={()=>{respond('');check(false);setWrittenRun('');setScore(undefined)}}>Try again</Action>}
      </div>
      {checked&&<ObjectiveResult q={q} response={response}/>}
    </section>
    <section className="card lesson-card card-section"><h2>Answer resources</h2><p>Attempt the question before opening the mark scheme or model answer.</p>
      <Resources q={q}/>
      {wrote&&<label className="select-field self-score">Self-assessed mark after review<input type="number" min={0} max={q.marks} step={1} value={score??''} onChange={e=>{
        const n=e.target.value===''?undefined:Math.max(0,Math.min(q.marks,Math.trunc(Number(e.target.value))))
        setScore(n)
        update(old=>{
          const exam=old.exams.find(run=>run.id===writtenRun)
          if(!exam)return old
          const scores={...exam.scores}
          if(n===undefined)delete scores[q.id];else scores[q.id]=n
          return {...old,exams:old.exams.map(run=>run.id===exam.id?{...run,scores}:run)}
        })
      }}/></label>}
      <div className="button-row spaced">{q.topics.map(id=><LinkButton key={id} to={`/learn/${id}`}>{id} notes</LinkButton>)}</div>
    </section>
  </>
}

function QuestionBody({q,response,onChange,disabled=false,expandedExtract=true}:{q:ExamQuestion;response:string;onChange:(value:string)=>void;disabled?:boolean;expandedExtract?:boolean}) {
  return <>
    <div className="button-row question-labels"><Pill kind="accent">{q.marks} {q.marks===1?'mark':'marks'}</Pill><Pill>{q.type}</Pill><Pill>{q.command}</Pill></div>
    {q.extract?<details className="extract" open={expandedExtract}><summary>{q.context} · read extract</summary><p>{q.extract}</p></details>:q.context&&<div className="extract"><p>{q.context}</p></div>}
    <h2 className="exam-prompt">{q.prompt}</h2>
    {q.options?<fieldset className="quiz-options" disabled={disabled}><legend className="sr-only">Select an answer</legend>{q.options.map((option,i)=><label className={`answer-option ${response===option.text?'selected':''}`} key={option.text}><input type="radio" name={q.id} checked={response===option.text} onChange={()=>onChange(option.text)}/><span className="answer-letter">{String.fromCharCode(65+i)}</span>{option.text}</label>)}</fieldset>:
    q.number!==undefined?<label className="select-field numeric-input">Numeric answer<input value={response} disabled={disabled} onChange={e=>onChange(e.target.value)} inputMode="decimal" placeholder="Enter the requested value"/></label>:
      <label className="select-field">Your answer<textarea rows={q.marks>=15?12:6} value={response} disabled={disabled} onChange={e=>onChange(e.target.value)} placeholder={q.type==='Diagram'?'Describe your diagram here and draw it on paper.':'Write your response here.'}/></label>}
  </>
}

function ObjectiveResult({q,response}:{q:ExamQuestion;response:string}) {
  const right=isCorrect(q,response)
  return <div className={`feedback ${right?'positive':'negative'}`} role="status">
    <strong>{right?'Correct':response.trim()?'Incorrect':'Unanswered'} · {right?q.marks:0}/{q.marks} automatically marked</strong>
    {q.options&&<p>Correct answer <strong>{q.options.find(option=>option.correct)?.text}</strong></p>}
    <p>{q.model}</p>
    {q.options&&<ul>{q.options.map(option=><li key={option.text}><b>{option.text}</b><span>{option.feedback}</span></li>)}</ul>}
    {q.number!==undefined&&<p>Automatic marking checks the result. Use the working in the mark scheme to review method credit.</p>}
  </div>
}

function Resources({q}:{q:ExamQuestion}) {
  const band=marking[q.marks]
  const point=(q.marks===5&&rubricNotes[q.id])?[]:pointMarking(q)
  const concept=topicIndex[q.topics[0]].title.toLowerCase()
  return <div className="resources">
    <details><summary>Small hint</summary><p>{q.hint}</p></details>
    <details><summary>Suggested approach</summary><p>{q.options?'Eliminate choices that confuse the initiating change with the response.':q.type==='Calculation'?'List the given values with units, state the formula, substitute and interpret the resulting sign or magnitude.':`Start by identifying the relevant relationship in ${concept}. Apply it directly to the question’s context.`}</p><p>{q.alternative}</p></details>
    <details><summary>{q.marks>=10?'Essay plan':'Answer plan'}</summary>
      <ol><li>{q.hint}</li><li>{q.extract?'Select a detail from the extract and connect it to the mechanism.':'Use the given scenario or a relevant market example.'}</li>
      <li>{q.diagram?`Draw and refer to the ${diagramNames[q.diagram].toLowerCase()} diagram.`:'Explain how one agent’s response affects the final outcome.'}</li>
      {q.marks>=8&&<li>{q.marks>=15?'Compare the strongest counterargument and end with a conditional judgement.':'Explain one condition that changes the strength or direction of the effect.'}</li>}</ol></details>
    <details><summary>Mark scheme</summary>
      {band&&<><Pill kind="accent">{band.split}</Pill><p>{band.guidance}</p><p><strong>Assessment objectives</strong> AO1 knowledge, AO2 application, AO3 analysis and AO4 evaluation.</p></>}
      {point.length>0&&<ul>{point.map(line=><li key={line}>{line}</li>)}</ul>}
      <h4>Indicative content</h4><p>{rubricNotes[q.id]??(q.options?q.model:q.model.split('\n\n')[0])}</p>
      <p><strong>Credit alternatives</strong> {q.alternative}</p>{q.diagram&&<p><TextLink to={`/diagrams/${q.diagram}`}>Review the relevant diagram</TextLink></p>}
    </details>
    <details><summary>Full model answer</summary>
      {q.options&&<p><strong>{q.options.find(option=>option.correct)?.text}</strong></p>}
      {q.model.split('\n\n').map(line=><p key={line}>{line}</p>)}
      {q.diagram&&<p><TextLink to={`/diagrams/${q.diagram}`}>{diagramNames[q.diagram]}</TextLink></p>}
    </details>
    <details><summary>Examiner-style commentary</summary>
      <p>{q.marks>=8?'Reward explanation that uses the named market and carries the chain through to the requested outcome. A generic “it depends” earns little without a condition and a consequence.':q.number!==undefined?'Show the original values and units before substituting. A correct number without working does not demonstrate the method.':'Use the technical distinction and make the link to the specific case explicit.'}</p>
      <p>{q.marks>=8?`Strengthen a merely descriptive answer by acting on this prompt. ${q.hint}`:q.alternative}</p>
      {weakEssayExamples[q.id]&&<p><strong>Improve a weaker answer</strong> {weakEssayExamples[q.id]}</p>}
      {q.marks>=15&&<p>Use the strongest objection to set the condition in your judgement. Explain what evidence would make a different option preferable.</p>}
    </details>
  </div>
}

const modes=['Individual subtopic','Full section','Mixed topics','Multiple choice','Calculations','Diagrams','Essays','Timed practice','Theme 1 mock'] as const
type Mode=typeof modes[number]
const timerText=(seconds:number)=>`${Math.floor(seconds/60).toString().padStart(2,'0')}:${(seconds%60).toString().padStart(2,'0')}`
const totalMarks=(ids:string[])=>ids.reduce((sum,id)=>sum+examIndex[id].marks,0)
function saveRun(data:Progress,run:ExamRun) {
  if(data.exams.some(item=>item.id===run.id))return data
  const finished={...run,finished:Date.now()}
  let next={...data,draft:data.draft?.id===run.id?null:data.draft,exams:[...data.exams,finished]}
  for(const id of run.ids){
    const q=examIndex[id]
    if(!judged(q)&&run.responses[id]?.trim())next=recordAnswer(next,id,q.topics[0],isCorrect(q,run.responses[id]),'exam')
  }
  const link=`/simulator/${run.id}`
  return logActivity(next,`Exam practice · ${run.title}`,link)
}

const selectionTypes:Partial<Record<Mode,string>>={'Multiple choice':'Multiple choice',Calculations:'Calculation',Diagrams:'Diagram',Essays:'Essay'}

export function Simulator({id,data,update}:{id?:string;data:Progress;update:ProgressUpdate}) {
  const history=id?data.exams.find(run=>run.id===id):undefined
  if(history)return <Review key={history.id} run={history} update={update}/>
  if(data.draft)return <ActiveRun key={data.draft.id} run={data.draft} update={update}/>
  return <SimulatorSetup key={id??'setup'} data={data} update={update}/>
}

function SimulatorSetup({data,update}:{data:Progress;update:ProgressUpdate}) {
  const [mode,choose]=useState<Mode>('Mixed topics')
  const [filters,set]=useState<Filters>(emptyFilters)
  const [count,setCount]=useState(10)
  const [timed,setTimed]=useState(true)
  const [minutes,setMinutes]=useState(25)
  const [mix,setMix]=useState(false)
  const [caseId,setCase]=useState<string>(cases[0].id)
  const caseItem=cases.find(item=>item.id===caseId)!
  const essayOptions=examQuestions.filter(q=>q.type==='Essay'&&q.section===caseItem.section)
  const [essay,setEssay]=useState('')
  const chosenEssay=essayOptions.find(q=>q.id===essay)?.id??essayOptions[0].id
  const mock=mode==='Theme 1 mock'
  const actualFilters={...filters,type:selectionTypes[mode]??filters.type}
  const pool=filterQuestions(actualFilters,data)
  const needsTopic=mode==='Individual subtopic'&&!filters.topic
  const needsSection=mode==='Full section'&&!filters.section
  const useTime=mock||mode==='Timed practice'||timed
  const available=mock?mockIds(caseId,chosenEssay):pool.slice(0,count).map(q=>q.id)
  const start=()=>{
    const ids=mock?available:mix?shuffled(pool).slice(0,count).map(q=>q.id):available
    if(!ids.length||needsTopic||needsSection)return
    const now=Date.now()
    update(previous=>({...previous,draft:{id:crypto.randomUUID(),title:mock?`Theme 1 mock · ${caseItem.title}`:mode,ids,responses:{},scores:{},created:now,deadline:useTime?now+(mock?120:minutes)*60_000:null}}))
  }
  return <>
    <PageHead eyebrow="ORIGINAL THEME 1 ASSESSMENT" title="Examination simulator" description="Build a practice session, save answers as you go and review marks after submitting." icon={TimerReset}/>
    <section className="card filters">
      <h2>Set up a session</h2>
      <div className="segmented mode-choices" aria-label="Practice mode">{modes.map(item=><button key={item} aria-pressed={item===mode} onClick={()=>{choose(item);set(emptyFilters);setCount(item==='Full section'?25:10)}}>{item}</button>)}</div>
      {mock?<><p>This original Theme 1 mock follows a 25-mark short-answer section, 50-mark case study and one 25-mark essay. The complete official Paper 1 also assesses Theme 3.</p>
        <SelectField label="Case-study pack" value={caseId} onChange={value=>{setCase(value);setEssay('')}} values={cases.map(item=>({id:item.id,label:item.title}))}/>
        <SelectField label="Choose one essay" value={chosenEssay} onChange={setEssay} values={essayOptions.map(q=>({id:q.id,label:q.prompt}))}/>
        <p className="muted">120 minutes · 100 marks</p>
      </>:<>
        <FiltersPanel filters={actualFilters} onChange={set}/>
        {needsTopic&&<p className="muted">Choose a specification point to start.</p>}{needsSection&&<p className="muted">Choose a section to start.</p>}
        <div className="filters-grid">
          <label className="select-field">Maximum questions<input type="number" min={1} max={60} value={count} onChange={e=>setCount(Math.max(1,Math.min(60,Math.trunc(Number(e.target.value)||1))))}/></label>
          <label className="select-field">Minutes<input type="number" min={1} max={180} disabled={!useTime} value={minutes} onChange={e=>setMinutes(Math.max(1,Math.min(180,Math.trunc(Number(e.target.value)||1))))}/></label>
        </div>
        <label className="check"><input type="checkbox" checked={useTime} disabled={mode==='Timed practice'} onChange={e=>setTimed(e.target.checked)}/> Run with a timer</label>
        <label className="check"><input type="checkbox" checked={mix} onChange={e=>setMix(e.target.checked)}/> Randomise question selection and order</label>
        <p role="status">{pool.length} eligible · {available.length} selected {mix?'· marks shown after selection':`· ${totalMarks(available)} marks`}</p>
      </>}
      <Action icon={Play} disabled={!available.length||needsTopic||needsSection} onClick={start}>Start practice</Action>
    </section>
    <ExamHistory data={data}/>
  </>
}

function ActiveRun({run,update}:{run:ExamRun;update:ProgressUpdate}) {
  const [position,move]=useState(0)
  const [now,setNow]=useState(Date.now)
  const [confirm,ask]=useState(false)
  const q=examIndex[run.ids[position]]
  const elapsed=run.deadline===null?null:Math.max(0,Math.ceil((run.deadline-now)/1000))
  useEffect(()=>{
    if(run.deadline===null)return
    const timer=window.setInterval(()=>setNow(Date.now()),400)
    return ()=>window.clearInterval(timer)
  },[run.deadline])
  useEffect(()=>{
    if(elapsed===0){update(previous=>saveRun(previous,run));location.hash=`/simulator/${run.id}`}
  },[elapsed,run,update])
  const respond=(response:string)=>update(previous=>previous.draft?.id===run.id?{...previous,draft:{...previous.draft,responses:{...previous.draft.responses,[q.id]:response}}}:previous)
  const submit=()=>{update(previous=>saveRun(previous,previous.draft?.id===run.id?previous.draft:run));location.hash=`/simulator/${run.id}`}
  const completed=run.ids.filter(id=>run.responses[id]?.trim()).length
  return <>
    <PageHead eyebrow="ASSESSMENT IN PROGRESS" title={run.title} description={`${run.ids.length} questions · ${totalMarks(run.ids)} available marks · ${completed} answered`} icon={Clock3}>
      <div className="timer" aria-label="Time remaining">{elapsed===null?'Untimed':timerText(elapsed)}</div>
    </PageHead>
    <div className="card quiz-nav" aria-label="Question navigation">{run.ids.map((id,i)=><button aria-label={`Question ${i+1}${run.responses[id]?.trim()?', answered':''}`} className={run.responses[id]?.trim()?'answered':''} aria-current={i===position?'step':undefined} key={id} onClick={()=>move(i)}>{i+1}</button>)}</div>
    <section className="card exam-question card-section">
      <p className="muted">Question {position+1} of {run.ids.length} · Answers save as you type</p>
      <QuestionBody key={q.id} q={q} response={run.responses[q.id]??''} onChange={respond}/>
      <div className="button-row">
        <Action variant="secondary" icon={ChevronLeft} disabled={position===0} onClick={()=>move(position-1)}>Previous</Action>
        <Action variant="secondary" icon={ChevronRight} disabled={position===run.ids.length-1} onClick={()=>move(position+1)}>Next</Action>
        <Action icon={FileCheck2} onClick={()=>ask(true)}>Finish session</Action>
      </div>
      {confirm&&<div className="feedback" role="status"><p>{run.ids.length-completed} unanswered. Submit to open the review and end this attempt.</p><div className="button-row"><Action onClick={submit}>Submit assessment</Action><Action variant="secondary" onClick={()=>ask(false)}>Keep working</Action></div></div>}
    </section>
  </>
}

function Review({run,update}:{run:ExamRun;update:ProgressUpdate}) {
  const [position,move]=useState(0)
  const objectives=run.ids.map(id=>examIndex[id]).filter(q=>!judged(q))
  const written=run.ids.map(id=>examIndex[id]).filter(judged)
  const auto=objectives.reduce((sum,q)=>sum+(isCorrect(q,run.responses[q.id]??'')?q.marks:0),0)
  const manual=Object.values(run.scores).reduce((a,b)=>a+b,0)
  const q=examIndex[run.ids[position]]
  const value=run.responses[q.id]??''
  return <>
    <Breadcrumb items={[{name:'Simulator',href:'/simulator'},{name:'Review'}]}/>
    <PageHead eyebrow="ASSESSMENT REVIEW" title={run.title} description={`${totalMarks(run.ids)} marks available · ${dateFormat(run.finished??run.created)}`} icon={FileCheck2}/>
    <div className="diagram-metrics report-metrics"><div className="diagram-metric"><small>Automatically marked</small><strong>{auto}/{objectives.reduce((sum,q)=>sum+q.marks,0)}</strong></div><div className="diagram-metric"><small>Self-assessed marks</small><strong>{manual}/{written.reduce((sum,q)=>sum+q.marks,0)}</strong></div><div className="diagram-metric"><small>Written reviews entered</small><strong>{written.filter(item=>run.scores[item.id]!==undefined).length}/{written.length}</strong></div></div>
    <div className="card quiz-nav card-section" aria-label="Question navigation">{run.ids.map((id,i)=><button key={id} aria-current={i===position?'step':undefined} aria-label={`Review question ${i+1}`} onClick={()=>move(i)}>{i+1}</button>)}</div>
    <section className="card exam-question card-section" key={q.id}>
      <QuestionBody q={q} response={value} onChange={()=>{}} disabled expandedExtract={false}/>
      {judged(q)?<>
        <p className="muted">Use the mark scheme and compare your answer before entering an estimated mark.</p>
        <label className="select-field self-score">Your self-assessed mark out of {q.marks}<input type="number" min={0} max={q.marks} step={1} value={run.scores[q.id]??''} onChange={e=>{
          const input=e.target.value
          update(previous=>({...previous,exams:previous.exams.map(item=>{
            if(item.id!==run.id)return item
            const scores={...item.scores}
            if(input==='')delete scores[q.id];else scores[q.id]=Math.max(0,Math.min(q.marks,Math.trunc(Number(input))))
            return {...item,scores}
          })}))
        }}/></label></>:<ObjectiveResult q={q} response={value}/>}
      <Resources q={q}/>
    </section>
  </>
}
export function ExamHistory({data}:{data:Progress}) {
  if(!data.exams.length)return <Empty title="No completed examination attempts yet"><p>Complete a question or simulator session to view it here.</p></Empty>
  return <section className="card rows card-section"><h2 className="rows-title">Examination history</h2>{[...data.exams].reverse().map(run=><a key={run.id} className="list-row" href={`#/simulator/${run.id}`}><div><strong>{run.title}</strong><small>{dateFormat(run.finished??run.created)}</small></div><span className="row-tail">{run.ids.length} {run.ids.length===1?'question':'questions'} <ChevronRight size={16}/></span></a>)}</section>
}
