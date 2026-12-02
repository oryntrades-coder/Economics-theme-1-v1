import { useState } from 'react'
import { BookOpen, BookOpenCheck, ChartNoAxesCombined, ClipboardList, GraduationCap, Lightbulb, ListChecks, Zap, Check, Bookmark, ChevronRight } from 'lucide-react'
import { sections, topics, topicIndex, diagramNames, sectionOf, type Topic } from '../content/spec'
import { quizByTopic } from '../content/questions'
import { assessmentPaper, assessmentSource, examQuestions } from '../content/exam'
import { flashcards } from '../content/flashcards'
import { applications } from '../content/applications'
import { comparisons } from '../content/comparisons'
import { metricFor, toggle, logActivity, type Progress, type ProgressUpdate } from '../state'
import { PageHead, Breadcrumb, ProgressBar, LinkButton, TextLink, Action, Pill, Empty } from './ui'

export function SectionCards({data, target='learn'}:{data:Progress;target?:'learn'|'quiz'|'bank'}) {
  return <div className="section-grid">{sections.map((section,i)=>{
    const lessons=topics.filter(topic=>sectionOf(topic.id)===section.id)
    const mastered=lessons.filter(topic=>metricFor(data,topic.id).done).length
    return <a className="card course-card" key={section.id} href={`#/${target}/${section.id}`}>
      <div className="course-card-top"><span className={`section-icon section-${i}`}>{section.id}</span><ChevronRight size={18}/></div>
      <h3>{section.title}</h3><p>{section.description}</p>
      <div className="course-meta"><span>{lessons.length} subtopics</span><span>{mastered}/{lessons.length} mastered</span></div>
      <ProgressBar value={Math.round(100*mastered/lessons.length)} label={section.title+' mastery'}/>
    </a>
  })}</div>
}

export function Learn({ id,data,update }:{id?:string;data:Progress;update:ProgressUpdate}) {
  const section=sections.find(section=>section.id===id)
  const topic=id?topicIndex[id]:undefined
  if(topic) return <Lesson key={topic.id} topic={topic} data={data} update={update}/>
  if(section) return <>
    <Breadcrumb items={[{name:'Learn',href:'/learn'},{name:section.title}]}/>
    <PageHead eyebrow={section.id} title={section.title} description={section.description} icon={BookOpen}/>
    <div className="card rows">{topics.filter(topic=>sectionOf(topic.id)===section.id).map(topic=>{
      const metric=metricFor(data,topic.id)
      return <a className="list-row" key={topic.id} href={`#/learn/${topic.id}`}><span className="row-code">{topic.id}</span><strong>{topic.title}</strong><span className="row-tail">{metric.mastery}% mastery<ChevronRight size={16}/></span></a>
    })}</div>
    <div className="button-row spaced"><LinkButton to={`/bank/${section.id}`} variant="primary" icon={ClipboardList}>Section exam practice</LinkButton><LinkButton to={`/quiz/${section.id}`}>Subtopic quizzes</LinkButton></div>
  </>
  if(id)return <MissingTopic/>
  return <><PageHead eyebrow="THEME 1 CURRICULUM" title="Learn economics" description="Work through the Edexcel specification in order or select a subtopic." icon={BookOpen}/><SectionCards data={data}/></>
}

function Lesson({ topic,data,update }:{topic:Topic;data:Progress;update:ProgressUpdate}) {
  const [mode,changeMode]=useState('Detailed learning')
  const [recall,reveal]=useState(false)
  const section=sections.find(item=>item.id===sectionOf(topic.id))!
  const metric=metricFor(data,topic.id)
  const next=topics[topics.indexOf(topic)+1]
  const bookmarked=data.bookmarks.includes(topic.id)
  const comparison=comparisons[topic.id]
  return <>
    <Breadcrumb items={[{name:'Learn',href:'/learn'},{name:section.title,href:`/learn/${section.id}`},{name:topic.id}]}/>
    <PageHead eyebrow={`${topic.id} · ${section.title.toUpperCase()}`} title={topic.title} description={topic.summary} icon={BookOpen}>
      <Action variant={bookmarked?'primary':'secondary'} icon={Bookmark} aria-pressed={bookmarked} onClick={()=>update(previous=>({...previous,bookmarks:toggle(previous.bookmarks,topic.id)}))}>{bookmarked?'Bookmarked':'Bookmark'}</Action>
    </PageHead>
    <div className="lesson-layout">
      <div className="lesson-main">
        <div className="segmented" aria-label="Learning mode">{['Detailed learning','Quick revision','A* mastery'].map(item=><button key={item} aria-pressed={mode===item} onClick={()=>changeMode(item)}>{item}</button>)}</div>
        {mode==='Detailed learning'&&<>
          <section className="card lesson-card"><h2>Specification and learning objectives</h2>{topic.requirements.map(req=><details className="lesson-detail" key={req.letter} open><summary><span className="row-code">{req.letter}</span>{req.objective}</summary><p>{req.explanation}</p></details>)}</section>
          <Definitions topic={topic}/>
        </>}
        {mode==='Quick revision'&&<>
          <section className="card lesson-card"><h2>Revision summary</h2><p>{topic.summary}</p><ul>{topic.requirements.map(req=><li key={req.letter}>{req.objective}</li>)}</ul></section>
          <Definitions topic={topic}/>
        </>}
        {mode==='A* mastery'&&<section className="card lesson-card mastery-card"><Pill kind="accent">A* mastery</Pill><h2>Deepen the analysis</h2><p>{topic.mastery}</p><h3>Develop a contextual judgement</h3><p>{topic.example}</p><p>Identify a condition that changes the strength of the result. Explain which agent responds differently and how that would alter the outcome.</p></section>}
        {mode!=='Quick revision'&&<section className="card lesson-card"><h2>Chain of analysis</h2><ol className="chain">{topic.chain.map(text=><li key={text}>{text}</li>)}</ol>{mode==='Detailed learning'&&<><h3>Application</h3><p>{topic.example}</p></>}{topic.worked&&<><h3>Worked example</h3><p>{topic.worked}</p></>}</section>}
        {mode==='Quick revision'&&topic.worked&&<section className="card lesson-card"><h2>Worked example</h2><p>{topic.worked}</p></section>}
        {comparison&&mode!=='A* mastery'&&<section className="card lesson-card"><h2>{comparison.title}</h2><div className="table-scroll" tabIndex={0} aria-label={comparison.title}><table><thead><tr>{comparison.columns.map(name=><th scope="col" key={name}>{name}</th>)}</tr></thead><tbody>{comparison.rows.map(([heading,...values])=><tr key={heading}><th scope="row">{heading}</th>{values.map((value,i)=><td key={i}>{value}</td>)}</tr>)}</tbody></table></div></section>}
        <section className="card lesson-card"><h2><Lightbulb size={20}/> Exam technique and common errors</h2><p>{topic.pitfall}</p>{mode!=='A* mastery'&&<details className="lesson-detail"><summary>Evaluation and advanced understanding</summary><p>{topic.mastery}</p></details>}</section>
        {mode!=='Quick revision'&&applications[topic.id]?.map(item=><section className="card lesson-card supplement" key={item.title}><span className="eyebrow">SUPPLEMENTARY UK APPLICATION</span><h2>{item.title}</h2><p>{item.evidence}</p><p>{item.analysis}</p><p><a href={item.url} target="_blank" rel="noreferrer">{item.source}</a></p></section>)}
        {topic.supplement&&<section className="card lesson-card supplement"><h2>Supplementary clarification</h2><p>{topic.supplement}</p></section>}
        <section className="card lesson-card"><h2>Active recall</h2><p>What does <strong>{topic.definitions[0].term}</strong> mean?</p>
          <Action variant="secondary" aria-expanded={recall} onClick={()=>reveal(!recall)}>{recall?'Hide answer':'Reveal answer'}</Action>{recall&&<p role="status">{topic.definitions[0].meaning}</p>}
          <p><TextLink to={`/cards/${topic.id}`}>Review this topic’s flashcards</TextLink></p></section>
        <div className="lesson-footer card">
          <div><h2>Test this subtopic</h2><p>{quizByTopic[topic.id].length} questions with feedback for every option.</p></div><LinkButton to={`/quiz/${topic.id}`} variant="primary" icon={Zap}>Start quiz</LinkButton>
        </div>
      </div>
      <aside className="lesson-aside">
        <section className="card lesson-card"><h3>Subtopic mastery</h3><strong className="aside-number">{metric.mastery}%</strong><ProgressBar value={metric.mastery} label="Subtopic mastery"/><p>{metric.uniqueCorrect} of {metric.total} questions correct on the latest attempt for each.</p>
          <Action icon={data.notes[topic.id]?Check:BookOpenCheck} variant="secondary" disabled={Boolean(data.notes[topic.id])} onClick={()=>update(previous=>logActivity({...previous,notes:{...previous.notes,[topic.id]:Date.now()},lastTopic:topic.id},`Reviewed ${topic.title}`,`/learn/${topic.id}`))}>{data.notes[topic.id]?'Notes reviewed':'Mark notes reviewed'}</Action>
        </section>
        {topic.diagrams.length>0&&<section className="card lesson-card"><h3><ChartNoAxesCombined size={18}/> Diagrams</h3>{topic.diagrams.map(diagram=><p key={diagram}><TextLink to={`/diagrams/${diagram}`}>{diagramNames[diagram]}</TextLink></p>)}</section>}
        <section className="card lesson-card"><h3>Continue studying</h3><p><TextLink to={`/bank/${topic.id}`}>Exam questions for {topic.id}</TextLink></p>{next&&<p><TextLink to={`/learn/${next.id}`}>{next.id} {next.title}</TextLink></p>}<small>{topic.sourcePages}</small></section>
      </aside>
    </div>
  </>
}

function Definitions({topic}:{topic:Topic}) {
  return <section className="card lesson-card"><h2>Key definitions</h2><dl className="definitions">{topic.definitions.map(item=><div key={item.term}><dt>{item.term}</dt><dd>{item.meaning}</dd></div>)}</dl></section>
}

export function Checklist({data,update}:{data:Progress;update:ProgressUpdate}) {
  const total=topics.reduce((sum,topic)=>sum+topic.requirements.length,0)
  const checked=topics.reduce((sum,topic)=>sum+topic.requirements.filter(req=>data.checked.includes(topic.id+req.letter)).length,0)
  return <>
    <PageHead eyebrow="THEME 1 CURRICULUM" title="Specification checklist" description="Check off the requirements you can explain independently. Use the linked practice to verify your understanding." icon={ListChecks}/>
    <div className="card checklist-progress"><div><strong>{checked} of {total} requirements checked</strong><span>{Math.round(checked/total*100)}%</span></div><ProgressBar value={Math.round(checked/total*100)} label="Requirements checked"/></div>
    {sections.map(section=><section className="card checklist card-section" key={section.id}>
      <h2>{section.id} {section.title}</h2>
      {topics.filter(topic=>sectionOf(topic.id)===section.id).map(topic=><details key={topic.id}>
        <summary><strong>{topic.id} {topic.title}</strong><span>{topic.requirements.filter(req=>data.checked.includes(topic.id+req.letter)).length}/{topic.requirements.length}</span></summary>
        <div className="checklist-body">{topic.requirements.map(req=><label className="check" key={req.letter}><input type="checkbox" checked={data.checked.includes(topic.id+req.letter)} onChange={()=>update(previous=>({...previous,checked:toggle(previous.checked,topic.id+req.letter)}))}/><span>{req.letter}) {req.objective}</span></label>)}
          <div className="button-row"><LinkButton to={`/learn/${topic.id}`}>Notes</LinkButton><LinkButton to={`/quiz/${topic.id}`}>{quizByTopic[topic.id].length} quiz questions</LinkButton><LinkButton to={`/cards/${topic.id}`}>{flashcards.filter(card=>card.topic===topic.id).length} cards</LinkButton><LinkButton to={`/bank/${topic.id}`}>{examQuestions.filter(question=>question.topics.includes(topic.id)).length} exam questions</LinkButton>{topic.diagrams.map(diagram=><LinkButton key={diagram} to={`/diagrams/${diagram}`}>{diagramNames[diagram]}</LinkButton>)}</div>
        </div>
      </details>)}
    </section>)}
  </>
}

export function Technique() {
  const technique = [
    ['Command words', 'Define gives a precise economic meaning. Calculate shows the relationship, working and units. Explain connects a cause to a consequence. Examine develops the named factors and considers an appropriate limit when the tariff uses evaluation. Assess and discuss weigh plausible arguments in context. Evaluate reaches a supported judgement about extent or comparative effectiveness.'],
    ['Build a chain of analysis', 'Weak: “The subsidy increases demand and helps consumers.” Stronger: “A £3 per-trip subsidy reduces the buyer fare from £10 to £8. The lower own fare extends quantity demanded along demand. If coaches replace car journeys, fewer drivers impose delays on others.” Identify the agent, its constraint, the response and the outcome.'],
    ['Use data as evidence', 'Weak: “The extract says 1,400.” Stronger: “At £700 there are 1,400 households seeking 1,000 units, so the 400-unit shortage could push allocation toward queues or landlord screening.” Quote units and time, calculate a comparison and weave it into the explanation.'],
    ['Integrate the diagram', 'Choose the correct market and axes. Label initial and new curves and relevant equilibria. Refer to the change in the answer: “The levy shifts S to S + tax. Passenger prices rise from P₀ to Pᵦ, while producer receipts fall to Pₛ, reducing journeys from Q₀ to Q₁.” For externalities identify both social curves and limit the shaded area to the relevant interval.'],
    ['Evaluate conditions', 'Magnitude is relevant where a small effect would change the policy ranking. Time matters when firms can add capacity or households can switch. Use elasticity when judging pass-through, revenue or deadweight loss. Use opportunity cost for public spending or constrained capacity. Use government failure where monitoring, information or unintended effects could outweigh the intended gains.'],
    ['Compare stakeholders', 'A rent cap can protect existing tenants who keep contracts while new renters face a shortage. A tax may raise consumer prices, change producers’ receipts, fund government services and benefit third parties from avoided pollution. Compare the scale, timing and distribution of these effects.'],
    ['Form a justified judgement', 'Choose a criterion such as reducing covered emissions at least cost. Compare the strongest alternatives under that criterion and identify which factual condition changes your decision. “It depends on elasticity” is incomplete. Explain how market-specific substitutes change the size of the response.'],
    ['Manage time', 'Official Paper 1 lasts 120 minutes for 100 marks. About 1.2 minutes per mark is a planning heuristic. Allow time to read extracts and check units. For a 25-mark essay, reserve a few minutes for outlining two or more developed mechanisms and a conditional judgement.'],
    ['Use quantitative evidence', 'Market examples often require ratios, percentage changes, percentage points, indices, real values and marginal or total calculations. A move from an index of 105 to 115 is about 9.52%, not 10%. With an income index of 110 and price index of 105, the real-income index is 110 ÷ 105 × 100 ≈ 104.76. Sales can keep growing while the growth rate falls. Use the baseline and units the prompt specifies.'],
  ]
  return <><PageHead eyebrow="EXAM SKILLS" title="Examination technique" description="Build an applied chain, test its assumptions and justify a judgement." icon={GraduationCap}/>
    <div className="card checklist">{technique.map(([title,body],index)=><details key={title} open={index===0||undefined}><summary><strong>{title}</strong></summary><p className="checklist-body">{body}</p></details>)}</div>
    <section className="card lesson-card card-section"><h2>Paper 1 format</h2><p>Pearson Edexcel 9EC0/01 covers Themes 1 and 3. Section A uses multiple choice and short answers, Section B uses data response, and Section C asks for one of two extended answers. The simulator contains original Theme 1 practice.</p><p><a href={assessmentPaper} target="_blank" rel="noreferrer">Pearson Paper 1 example</a> · <a href={assessmentSource} target="_blank" rel="noreferrer">Pearson mark scheme</a></p><LinkButton to="/simulator" variant="primary">Practise under timed conditions</LinkButton></section>
  </>
}

export function MissingTopic() {return <Empty title="Subtopic not found"><LinkButton to="/learn">View the curriculum</LinkButton></Empty>}
