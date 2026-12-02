import { useState, type ReactNode } from 'react'
import { RotateCcw, ChartNoAxesCombined, CheckCircle2 } from 'lucide-react'
import { diagramNames, type DiagramId } from '../content/spec'
import { at, buildMarket, defaults, diagramPractice, exterior, practicePassed, type PlotSettings } from '../content/diagram-model'
import { PageHead, Action } from './ui'

const num = (value:number) => Number(value.toFixed(2)).toLocaleString('en-GB')
const money = (value:number) => '£'+num(value)
type Point = [number,number]
const bounds = { l:64, r:560, t:29, b:300 }
const options = Object.entries(diagramNames) as [DiagramId,string][]

function Chart({ title, xMax, yMax, xLabel, yLabel, children }: {
  title:string; xMax:number; yMax:number; xLabel:string; yLabel:string
  children:(x:(value:number)=>number,y:(value:number)=>number)=>ReactNode
}) {
  const x = (value:number) => bounds.l + (bounds.r-bounds.l)*value/xMax
  const y = (value:number) => bounds.b - (bounds.b-bounds.t)*value/yMax
  return <svg viewBox="0 0 610 350" role="img" aria-label={title} className="economics-chart">
    <title>{title}</title>
    <defs><clipPath id="plot-window"><rect x={bounds.l-1} y={bounds.t-1} width={bounds.r-bounds.l+2} height={bounds.b-bounds.t+2}/></clipPath></defs>
    {[0,.2,.4,.6,.8,1].map(fraction=><g key={fraction}>
      <line x1={bounds.l} x2={bounds.r} y1={y(yMax*fraction)} y2={y(yMax*fraction)} className="gridline"/>
      <line y1={bounds.t} y2={bounds.b} x1={x(xMax*fraction)} x2={x(xMax*fraction)} className="gridline"/>
      <text x={bounds.l-10} y={y(yMax*fraction)+4} textAnchor="end" className="tick">{num(yMax*fraction)}</text>
      <text x={x(xMax*fraction)} y={bounds.b+18} textAnchor="middle" className="tick">{num(xMax*fraction)}</text>
    </g>)}
    <path d={`M ${bounds.l},${bounds.t} V ${bounds.b} H ${bounds.r}`} className="axis"/>
    {children(x,y)}
    <text x={(bounds.l+bounds.r)/2} y="342" textAnchor="middle" className="axis-title">{xLabel}</text>
    <text x="15" y="168" transform="rotate(-90 15 168)" textAnchor="middle" className="axis-title">{yLabel}</text>
  </svg>
}

function Range({ label, value, min, max, step=1, onChange, unit='' }: {
  label:string; value:number; min:number; max:number; step?:number; onChange:(value:number)=>void; unit?:string
}) {
  return <label className="range-field"><span>{label}<span className="range-value" aria-hidden="true">{num(value)}{unit}</span></span>
    <input type="range" min={min} max={max} step={step} value={value} onChange={e=>onChange(Number(e.target.value))}/></label>
}
function Metric({ label, value }: {label:string; value:string}) {
  return <div className="diagram-metric"><small>{label}</small><strong>{value}</strong></div>
}

function Ppf({ s, labels, teach }: {s:PlotSettings; labels:boolean; teach:boolean}) {
  const cap = 100+s.growth
  const curve = (q:number, size:number) => size*(1-(q/size)**2)
  const px = cap*s.mix/100
  const py = curve(px,cap)*s.use/100
  const tradeoff = 2*px/cap
  return <>
    <Chart title="Production possibility frontier" xMax={145} yMax={165} xLabel="Consumer goods per period" yLabel="Capital goods per period">
      {(x,y)=>{
        const path = (size:number) => Array.from({length:41},(_,i)=>{const q=size*i/40;return `${i?'L':'M'}${x(q)},${y(curve(q,size))}`}).join(' ')
        return <g clipPath="url(#plot-window)">
          {s.growth!==0 && <path d={path(100)} className="plot-line prior"/>}
          <path d={path(cap)} className="plot-line demand"/>
          <path d={`M${x(0)},${y(py)} H${x(px)} V${y(0)}`} className="projection"/>
          <circle cx={x(px)} cy={y(py)} r="5.5" className="plot-point"/>
          {labels&&<><text x={x(cap*.84)} y={y(curve(cap*.84,cap))+20} className="plot-label demand-ink">PPF</text><text x={x(px)+9} y={y(py)-8} className="plot-label">A</text></>}
        </g>
      }}
    </Chart>
    <div className="diagram-metrics"><Metric label="Consumer goods at A" value={num(px)}/><Metric label="Capital goods at A" value={num(py)}/><Metric label="Frontier marginal cost" value={`${num(tradeoff)} capital units`}/></div>
    {teach&&<p>{s.use===100?'A is productively efficient. A move along the boundary changes the output mix.':s.use<100?'A is attainable and inside the frontier. Better use of existing resources can raise output.':'A lies beyond current productive capacity.'} The frontier gets steeper as more consumer goods are produced, representing increasing marginal opportunity cost.</p>}
  </>
}

function PermitMarket({s,labels,teach}:{s:PlotSettings;labels:boolean;teach:boolean}) {
  const price=Math.max(0,110+s.demand-s.policy*1.15)
  return <>
    <Chart title="Tradable emissions permit market" xMax={100} yMax={150} xLabel="Emission allowances per period" yLabel="Permit price (£)">
      {(x,y)=><g clipPath="url(#plot-window)">
        <line x1={x(0)} y1={y(110+s.demand)} x2={x(100)} y2={y(110+s.demand-115)} className="plot-line demand"/>
        {s.policy!==42&&<line x1={x(42)} y1={y(0)} x2={x(42)} y2={y(145)} className="plot-line prior"/>}
        <line x1={x(s.policy)} y1={y(0)} x2={x(s.policy)} y2={y(145)} className="plot-line supply"/>
        <path d={`M${x(0)},${y(price)}H${x(s.policy)}`} className="projection"/>
        <circle cx={x(s.policy)} cy={y(price)} r="5" className="plot-point"/>
        {labels&&<><text x={x(7)} y={y(115+s.demand)} className="plot-label demand-ink">Allowance demand</text><text x={x(s.policy)+8} y={y(136)} className="plot-label supply-ink">Cap</text></>}
      </g>}
    </Chart>
    <div className="diagram-metrics"><Metric label="Allowances under cap" value={num(s.policy)}/><Metric label="Permit price" value={money(price)}/></div>
    {teach&&<p>Tightening the cap moves vertical allowance supply left and raises the permit price when the cap binds and demand is unchanged. Firms with cheaper abatement can avoid buying permits or sell unused allowances.</p>}
  </>
}

function MarketPlot({id,s,labels,shading,teach}:{id:DiagramId;s:PlotSettings;labels:boolean;shading:boolean;teach:boolean}) {
  const m=buildMarket(id,s)
  const isSocial=exterior.includes(id)
  const wedge=id==='tax'||id==='subsidy'
  const control=id==='ceiling'||id==='floor'
  const elastic=id==='ped'||id==='pes'
  const compare=id==='market'||id==='demand'||id==='supply'||elastic
  const isD=isSocial&&m.socialDemand.a!==m.demand.a
  const isS=isSocial&&m.socialSupply.a!==m.supply.a
  const change = s.demand!==0||s.supply!==0||s.dSlope!==1||s.sSlope!==.75
  const xMax=Math.max(100, Math.ceil(Math.max(m.equilibrium,m.efficientQ,m.quantity,control?m.qAtD:0,control?m.qAtS:0,compare?m.observedD:0,compare?m.observedS:0)/20)*20+10)
  const yMax=Math.max(125, Math.ceil(Math.max(m.demand.a,m.socialDemand.a,m.buyerPrice,m.sellerPrice,s.policy)/25)*25+10)
  const margin = m.buyerPrice-m.sellerPrice
  const pe = -m.observedPrice / (m.observedD*s.dSlope)
  const se = m.observedPrice / (m.observedS*s.sSlope)
  const state = m.observedD>m.observedS ? 'Excess demand' : 'Excess supply'
  const controlGap = Math.abs(m.qAtD-m.qAtS)
  return <>
    <Chart title={diagramNames[id]} xMax={xMax} yMax={yMax} xLabel="Quantity per period" yLabel={isSocial?'Marginal cost / benefit (£)':'Price (£)'}>
      {(x,y)=>{
        const coords=(points:Point[])=>points.map(([q,p])=>`${x(q)},${y(p)}`).join(' ')
        const line=(line:{a:number;b:number}, css:string)=> <line x1={x(0)} y1={y(line.a)} x2={x(xMax)} y2={y(at(line,xMax))} className={`plot-line ${css}`}/>
        const textOn=(line:{a:number;b:number},q:number,label:string,css:string,offset:number)=><text x={x(q)+3} y={y(at(line,q))+offset} className={`plot-label ${css}`}>{label}</text>
        const dot=(q:number,p:number,label:string, offset=0)=><g><path d={`M${x(0)},${y(p)} H${x(q)} V${y(0)}`} className="projection"/><circle cx={x(q)} cy={y(p)} r="4.8" className="plot-point"/>{labels&&<text x={x(q)+7} y={y(p)-9+offset} className="plot-label">{label}</text>}</g>
        const socialY=at(m.socialDemand,m.efficientQ)
        const shadeSurplus=shading&&!isSocial&&(id==='surplus'||wedge||control)
        return <g clipPath="url(#plot-window)">
          {shadeSurplus&&<>
            <polygon className="cs-area" points={coords([[0,m.demand.a],[m.quantity,at(m.demand,m.quantity)],[m.quantity,m.buyerPrice],[0,m.buyerPrice]])}/>
            <polygon className="ps-area" points={coords([[0,m.supply.a],[m.quantity,at(m.supply,m.quantity)],[m.quantity,m.sellerPrice],[0,m.sellerPrice]])}/>
            <polygon className="loss-area" points={coords([[m.equilibrium,m.basePrice],[m.quantity,at(m.demand,m.quantity)],[m.quantity,at(m.supply,m.quantity)]])}/>
          </>}
          {shading&&wedge&&<>
            <polygon className="wedge-a" points={coords([[0,m.buyerPrice],[m.quantity,m.buyerPrice],[m.quantity,m.basePrice],[0,m.basePrice]])}/>
            <polygon className="wedge-b" points={coords([[0,m.basePrice],[m.quantity,m.basePrice],[m.quantity,m.sellerPrice],[0,m.sellerPrice]])}/>
          </>}
          {shading&&isSocial&&<polygon className="loss-area" points={coords([[m.efficientQ,socialY],[m.equilibrium,at(m.socialSupply,m.equilibrium)],[m.equilibrium,at(m.socialDemand,m.equilibrium)]])}/>}
          {change&&line({a:105,b:-1},'prior')}{change&&line({a:12,b:.75},'prior')}
          {line(m.demand,'demand')}{line(m.supply,'supply')}
          {isD&&line(m.socialDemand,'policy')}{isS&&line(m.socialSupply,'policy')}
          {wedge&&line(m.adjusted,'policy')}
          {labels&&textOn(m.demand,Math.min(xMax*.67,(m.demand.a-15)/s.dSlope),isSocial?(isD?'MPB':'MPB = MSB'):'D','demand-ink',-7)}
          {labels&&textOn(m.supply,Math.min(xMax*.82,(yMax-14-m.supply.a)/s.sSlope),isSocial?(isS?'MPC':'MPC = MSC'):'S','supply-ink',16)}
          {labels&&isD&&textOn(m.socialDemand,Math.min(xMax*.48,(m.socialDemand.a-13)/s.dSlope),'MSB','policy-ink',-6)}
          {labels&&isS&&textOn(m.socialSupply,Math.min(xMax*.76,(yMax-14-m.socialSupply.a)/s.sSlope),'MSC','policy-ink',-8)}
          {labels&&wedge&&textOn(m.adjusted,Math.min(xMax*.81,(yMax-17-m.adjusted.a)/m.adjusted.b),id==='tax'?'S + tax':'S − subsidy','policy-ink',-7)}
          {dot(m.equilibrium,m.basePrice,isSocial?'Market':'E₀')}
          {isSocial&&Math.abs(m.efficientQ-m.equilibrium)>0.001&&dot(m.efficientQ,socialY,'Social',-4)}
          {wedge&&margin!==0&&<>{dot(m.quantity,m.buyerPrice,'Buyer',-2)}{dot(m.quantity,m.sellerPrice,'Seller',19)}</>}
          {control&&<g>
            <line x1={x(0)} x2={x(xMax)} y1={y(s.policy)} y2={y(s.policy)} className="plot-line policy"/>
            {labels&&<text x={x(xMax*.83)} y={y(s.policy)-7} className="plot-label policy-ink">{id==='ceiling'?'Ceiling':'Floor'}</text>}
            {m.binds&&<><path d={`M${x(m.qAtD)},${y(0)} V${y(s.policy)} H${x(m.qAtS)} V${y(0)}`} className="projection"/><line x1={x(m.qAtD)} y1={y(s.policy)} x2={x(m.qAtS)} y2={y(s.policy)} className="gap-line"/></>}
          </g>}
          {compare&&<g><path d={`M${x(0)},${y(s.price)} H${x(Math.max(m.observedD,m.observedS))}`} className="projection"/>{!elastic&&<line x1={x(m.observedD)} y1={y(s.price)} x2={x(m.observedS)} y2={y(s.price)} className="gap-line"/>}
            <circle cx={x(id==='supply'||id==='pes'?m.observedS:m.observedD)} cy={y(s.price)} r="5" className="comparison-point"/>
          </g>}
        </g>
      }}
    </Chart>
    {shading&&<div className="legend">
      {(!isSocial&&(id==='surplus'||wedge||control))&&<><span><i className="cs-area"/>Consumer surplus</span><span><i className="ps-area"/>Producer surplus</span></>}
      {(isSocial||wedge||control)&&<span><i className="loss-area"/>{id==='positive'||id==='positiveProduction'?'Welfare gain available':'Welfare loss'}</span>}
      {wedge&&<><span><i className="wedge-a"/>Buyer portion</span><span><i className="wedge-b"/>Seller portion</span></>}
    </div>}
    <div className="diagram-metrics">
      {isSocial ? <><Metric label="Market quantity" value={num(m.equilibrium)}/><Metric label="Social quantity" value={num(m.efficientQ)}/><Metric label="Welfare gap" value={money(m.socialLoss)}/></>
      : wedge ? <><Metric label="Buyer price · seller receipt" value={`${money(m.buyerPrice)} · ${money(m.sellerPrice)}`}/><Metric label="Quantity" value={num(m.quantity)}/><Metric label={id==='tax'?'Tax revenue':'Subsidy cost'} value={money(Math.abs(margin)*m.quantity)}/><Metric label="Buyer · seller portions" value={`${money(Math.abs(m.buyerPrice-m.basePrice)*m.quantity)} · ${money(Math.abs(m.sellerPrice-m.basePrice)*m.quantity)}`}/><Metric label="Consumer surplus" value={money(m.consumerSurplus)}/><Metric label="Producer surplus" value={money(m.producerSurplus)}/><Metric label="Private deadweight loss" value={money(m.privateLoss)}/></>
      : control ? <><Metric label="Market price" value={money(m.basePrice)}/><Metric label="Maximum units traded" value={num(m.quantity)}/><Metric label={id==='ceiling'?'Excess demand':'Excess supply'} value={num(controlGap)}/><Metric label="Welfare loss benchmark" value={money(m.privateLoss)}/></>
      : id==='surplus' ? <><Metric label="Equilibrium price · quantity" value={`${money(m.basePrice)} · ${num(m.equilibrium)}`}/><Metric label="Consumer surplus" value={money(m.consumerSurplus)}/><Metric label="Producer surplus" value={money(m.producerSurplus)}/></>
      : <><Metric label="Equilibrium price" value={money(m.basePrice)}/><Metric label="Equilibrium quantity" value={num(m.equilibrium)}/>{elastic ? <Metric label={id==='ped'?'Point PED':'Point PES'} value={Number.isFinite(id==='ped'?pe:se)?num(id==='ped'?pe:se):'No positive Q'}/> : <Metric label={state+' at set price'} value={num(Math.abs(m.observedD-m.observedS))}/>}</>}
    </div>
    {teach&&<p className="graph-explain">{explanation(id,m,s)}</p>}
  </>
}

type Market = ReturnType<typeof buildMarket>
function explanation(id:DiagramId,m:Market,s:PlotSettings):string {
  if (id==='tax'||id==='subsidy') return `The difference between what buyers pay and what producers receive is ${money(Math.abs(m.buyerPrice-m.sellerPrice))} per unit. Original equilibrium is ${money(m.basePrice)} at ${num(m.equilibrium)} units. At the new quantity, read the buyer price on demand and the producer receipt on original supply. Each portion uses the new quantity. Private deadweight loss assumes no pre-existing market failure.`
  if (exterior.includes(id)) return `Compare MPB = MPC with MSB = MSC. ${m.efficientQ>m.equilibrium?'The market provides too little. The shaded area represents welfare that expansion could recover.':m.efficientQ<m.equilibrium?'The market provides too much. The shaded area represents forgone welfare on the excess units.':'The outcomes coincide at this setting.'} The gap is between the social curves over the affected interval. The plotted external amount is constant per unit.`
  if (id==='ceiling'||id==='floor') return m.binds
    ? `The ${money(s.policy)} control binds. At this price buyers want ${num(m.qAtD)} and sellers offer ${num(m.qAtS)}. In the diagram the short side limits private trade. The shaded benchmark assumes efficient allocation among those who trade and no government purchases.`
    : 'The control is non-binding. Buyers and sellers can trade at the unregulated equilibrium.'
  if (id==='surplus') return 'Consumer surplus is below demand and above the buyer price. Producer surplus is above supply and below the seller receipt. Increase supply to see how a lower price and greater quantity affect buyer surplus.'
  if (id==='ped'||id==='pes') return 'The outlined point marks the price at which elasticity is measured. Point elasticity equals (dQ/dP) × (P/Q). Moving the point can change elasticity even when the curve has constant slope. Perfectly elastic and perfectly inelastic curves are limiting cases.'
  if (id==='demand') return 'Changing the reference price moves the outlined point along demand. Changing a demand condition shifts the entire curve. A positive demand shift raises quantity demanded at the same price.'
  if (id==='supply') return 'Changing the reference price moves the outlined point along supply. A positive supply shift puts the curve down and to the right, so more is offered at each price.'
  return `At the comparison price ${money(s.price)}, Qd is ${num(m.observedD)} and Qs is ${num(m.observedS)}. The intersection clears the market. Explain how the gap pressures price and causes movements along the curves.`
}

export function DiagramLab({ initial, onRecord, compact=false }: {initial?:DiagramId;onRecord?:(id:string,correct:boolean)=>void;compact?:boolean}) {
  const [id,setId]=useState<DiagramId>(initial??'market')
  return <section className="diagram-lab">
    {!compact&&<PageHead eyebrow="APPLIED ECONOMICS" title="Interactive diagrams" description="Move the curves, read the new equilibrium and practise explaining the change." icon={ChartNoAxesCombined}/>}
    <div className="lab-picker"><label htmlFor="graph-select">Diagram</label><select id="graph-select" value={id} onChange={e=>setId(e.target.value as DiagramId)}>{options.map(([key,name])=><option value={key} key={key}>{name}</option>)}</select></div>
    <GraphWorkspace key={id} id={id} onRecord={onRecord}/>
  </section>
}

function GraphWorkspace({id,onRecord}:{id:DiagramId;onRecord?:(id:string,correct:boolean)=>void}) {
  const [s,set]=useState(()=>defaults(id))
  const [labels,showLabels]=useState(true)
  const [shading,showShade]=useState(true)
  const [practice,setPractice]=useState(false)
  const [selected,select]=useState<number|null>(null)
  const [submitted,submit]=useState(false)
  const [tested,test]=useState<boolean|null>(null)
  const [point,setPoint]=useState('')
  const [pointResult,setPointResult]=useState<boolean|null>(null)
  const task=diagramPractice[id]
  const update=(key:keyof PlotSettings,value:number|boolean)=>{set(previous=>({...previous,[key]:value}));test(null);setPointResult(null)}
  const control=(key:keyof PlotSettings,label:string,min:number,max:number,step=1,unit='')=><Range key={key} label={label} min={min} max={max} step={step} unit={unit} value={Number(s[key])} onChange={value=>update(key,value)}/>
  const expectedPoint=id==='ppf'?(s.use>100?'Outside':s.use<100?'Inside':'On the frontier'):id==='permits'?'Allowance demand × cap':'Demand × supply'
  return <div className="card graph-card">
    <div className="graph-toolbar"><div><h2>{diagramNames[id]}</h2><span className="muted">Illustrative values in model units</span></div>
      <div className="button-row"><button className="button secondary" onClick={()=>{set(defaults(id));test(null);setPointResult(null);setPoint('')}}><RotateCcw size={15}/> Reset</button>
      <button className={`button ${practice?'primary':'secondary'}`} onClick={()=>{setPractice(!practice);if(!practice){showLabels(false);showShade(false)}else{showLabels(true);showShade(true)}}}>{practice?'Explore':'Practise'}</button></div>
    </div>
    <div className="graph-layout">
      <div className="graph-plot">{id==='ppf'?<Ppf s={s} labels={labels} teach={!practice||submitted}/>:id==='permits'?<PermitMarket s={s} labels={labels} teach={!practice||submitted}/>:<MarketPlot id={id} s={s} labels={labels} shading={shading} teach={!practice||submitted}/>}</div>
      <div className="graph-controls">
        <h3>Model controls</h3>
        {id==='ppf'?<>{control('growth','Capacity',-25,25)}{control('mix','Consumer goods mix',10,86,1,'%')}{control('use','Capital output vs frontier',50,130,1,'%')}</>:id==='permits'?<>{control('policy','Allowance cap',20,70)}{control('demand','Demand shift',-14,18)}</>:<>
          {control('demand','Demand shift',-20,25)}
          {control('supply','Supply shift',-22,9)}
          {control('dSlope','Demand slope magnitude',.45,1.65,.05)}
          {control('sSlope','Supply slope',.35,1.45,.05)}
          {(id==='market'||id==='demand'||id==='supply'||id==='ped'||id==='pes')&&control('price',id==='market'?'Comparison price':'Reference price',24,90)}
          {id==='tax'&&<><label className="check"><input type="checkbox" checked={s.rate} onChange={e=>{const rate=e.target.checked;set(previous=>({...previous,rate,policy:Math.min(previous.policy,rate?60:35)}));test(null)}}/> Ad valorem tax</label>{control('policy',s.rate?'Tax on seller price':'Tax per unit',0,s.rate?60:35,1,s.rate?'%':'')}</>}
          {id==='subsidy'&&control('policy','Subsidy per unit',0,20)}
          {exterior.includes(id)&&control('policy','External effect per unit',0,36)}
          {(id==='ceiling'||id==='floor')&&control('policy','Controlled price',22,94)}
        </>}
        <div className="graph-toggles"><label className="check"><input type="checkbox" checked={labels} onChange={e=>showLabels(e.target.checked)}/> Diagram labels</label>
        {id!=='ppf'&&id!=='permits'&&<label className="check"><input type="checkbox" checked={shading} onChange={e=>showShade(e.target.checked)}/> Shaded areas</label>}</div>
      </div>
    </div>
    {practice&&<div className="graph-practice"><h3>Diagram practice</h3>
      <fieldset><legend>{task.prompt}</legend>{task.choices.map((choice,i)=><label className="check" key={choice}><input type="radio" name="graph-choice" disabled={submitted} checked={selected===i} onChange={()=>select(i)}/>{choice}</label>)}</fieldset>
      {submitted?<p className={selected===task.answer?'good-text':'warning-text'} role="status">{selected===task.answer?'Correct.':'Try another round.'} {task.explain}</p>:<button className="button primary" disabled={selected===null} onClick={()=>{submit(true);onRecord?.(`diagram-${id}`,selected===task.answer)}}>Check reasoning</button>}
      {submitted&&<button className="button secondary" onClick={()=>{select(null);submit(false)}}>Retry reasoning</button>}
      <div className="exercise"><h4>Reconstruct the diagram</h4><p>{task.task}</p><Action icon={CheckCircle2} onClick={()=>{const pass=practicePassed(id,s);test(pass);onRecord?.(`diagram-build-${id}`,pass)}}>Check settings</Action>{tested!==null&&<p role="status">{tested?'Correct. Describe the movement using the axis values.':'The settings do not yet show the requested change.'}</p>}</div>
      <div className="exercise"><h4>Label the key point</h4><label> {id==='ppf'?'Where is A relative to the frontier?':'Which intersection identifies the unregulated or permit equilibrium?'}
        <select value={point} onChange={e=>{setPoint(e.target.value);setPointResult(null)}}><option value="">Choose a label</option>
          {(id==='ppf'?['Inside','On the frontier','Outside']:['Demand × supply','Allowance demand × cap','Curve × vertical axis']).map(item=><option key={item}>{item}</option>)}</select>
      </label><button className="button secondary" disabled={!point} onClick={()=>{const pass=point===expectedPoint;setPointResult(pass);onRecord?.(`diagram-label-${id}`,pass)}}>Check label</button>{pointResult!==null&&<p role="status">{pointResult?'Correct.':`The key point is ${expectedPoint.toLowerCase()}.`}</p>}</div>
    </div>}
  </div>
}
