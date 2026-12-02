import type { DiagramId } from './spec.ts'

export type PlotSettings = { demand: number; supply: number; dSlope: number; sSlope: number; policy: number; rate: boolean; growth: number; mix: number; use: number; price: number }
export const defaults = (id: DiagramId): PlotSettings => ({
  demand:0, supply:0, dSlope:1, sSlope:0.75, policy:id === 'ceiling' ? 35 : id === 'floor' ? 65 : id === 'permits' ? 42 : 16,
  rate:false, growth:0, mix:45, use:100, price:id === 'market' ? 58 : 50,
})
type Line = { a: number; b: number }
export const at = (line:Line, quantity:number) => line.a + line.b*quantity
export const cross = (first:Line, second:Line) => (first.a-second.a)/(second.b-first.b)

export const exterior = ['negative','positive','negativeConsumption','positiveProduction']
export function buildMarket(id:DiagramId, settings:PlotSettings) {
  const demand = { a:105+settings.demand, b:-settings.dSlope }
  const supply = { a:12-settings.supply, b:settings.sSlope }
  let adjusted = supply
  let socialDemand = demand
  let socialSupply = supply
  if (id === 'tax') adjusted = settings.rate
    ? { a:supply.a*(1+settings.policy/100), b:supply.b*(1+settings.policy/100) }
    : { ...supply, a:supply.a+settings.policy }
  if (id === 'subsidy') adjusted = { ...supply, a:supply.a-settings.policy }
  if (id === 'negative') socialSupply = { ...supply, a:supply.a+settings.policy }
  if (id === 'positiveProduction') socialSupply = { ...supply, a:supply.a-settings.policy }
  if (id === 'positive') socialDemand = { ...demand, a:demand.a+settings.policy }
  if (id === 'negativeConsumption') socialDemand = { ...demand, a:demand.a-settings.policy }
  const equilibrium = cross(demand,supply)
  const basePrice = at(demand,equilibrium)
  const policyQ = cross(demand,adjusted)
  const efficientQ = cross(socialDemand,socialSupply)
  const controlled = id === 'ceiling' || id === 'floor'
  const binds = id === 'ceiling' ? settings.policy<basePrice : id === 'floor' && settings.policy>basePrice
  const price = controlled && binds ? settings.policy : basePrice
  const qAtD = Math.max(0,(price-demand.a)/demand.b)
  const qAtS = Math.max(0,(price-supply.a)/supply.b)
  const quantity = controlled ? Math.min(qAtD,qAtS) : policyQ
  const buyerPrice = controlled ? price : at(demand,quantity)
  const sellerPrice = controlled ? price : at(supply,quantity)
  const consumerSurplus = quantity*(demand.a+at(demand,quantity)-2*buyerPrice)/2
  const producerSurplus = quantity*(2*sellerPrice-supply.a-at(supply,quantity))/2
  const privateLoss = Math.abs(quantity-equilibrium)*Math.abs(at(supply,quantity)-at(demand,quantity))/2
  const socialLoss = Math.abs(efficientQ-equilibrium)*Math.abs(at(socialSupply,equilibrium)-at(socialDemand,equilibrium))/2
  const observedPrice = settings.price
  const observedD = Math.max(0,(observedPrice-demand.a)/demand.b)
  const observedS = Math.max(0,(observedPrice-supply.a)/supply.b)
  return {demand,supply,adjusted,socialDemand,socialSupply,equilibrium,basePrice,efficientQ,quantity,buyerPrice,sellerPrice,
    qAtD,qAtS,binds,consumerSurplus,producerSurplus,privateLoss,socialLoss,observedPrice,observedD,observedS}
}

export const diagramPractice: Record<DiagramId, { prompt:string; choices:string[]; answer:number; explain:string; task:string }> = {
  ppf:{prompt:'A new technique improves production of both goods. How should the frontier change?',choices:['Move an inside point to the old frontier','Shift the frontier outwards','Move along the existing frontier'],answer:1,explain:'Higher productivity increases feasible combinations. Moving a point changes actual production.',task:'Use Capacity to expand the frontier. Set capacity above the baseline.'},
  demand:{prompt:'Bus fares rise. Which change illustrates demand for a close substitute such as coach travel?',choices:['Shift supply left','Move up coach demand','Shift coach demand right'],answer:2,explain:'A substitute’s price is a demand condition. Coach demand increases at each own fare.',task:'Increase Demand shift above zero.'},
  supply:{prompt:'A cheaper input makes an industry more profitable at any given selling price. Which curve shifts?',choices:['Supply right','Demand right','Supply left'],answer:0,explain:'Lower marginal cost shifts supply down and right.',task:'Increase Supply shift above zero.'},
  market:{prompt:'At the marked price, which gap would push price upwards?',choices:['An excess of supply over demand','An excess of demand over supply','The vertical distance to the demand intercept'],answer:1,explain:'At a below-equilibrium price, buyers want more than firms offer.',task:'Move the comparison price below equilibrium and look for Qd greater than Qs.'},
  ped:{prompt:'What is the correct numerator when calculating PED?',choices:['Percentage change in price','Absolute units sold','Percentage change in quantity demanded'],answer:2,explain:'PED uses the change in quantity demanded relative to the change in the good’s own price.',task:'Make demand steeper than the baseline. Compare the point elasticity at the marked price.'},
  pes:{prompt:'What is most likely to make short-run supply more price elastic?',choices:['Large stocks and spare capacity','Longer production lead times','No access to additional inputs'],answer:0,explain:'Producers with stocks or spare capacity can sell more when price rises.',task:'Make supply flatter than the baseline.'},
  surplus:{prompt:'Which area is producer surplus?',choices:['All revenue below the price line','Below demand and above price','Above supply and below the amount producers receive'],answer:2,explain:'It is the price received less minimum willingness to sell for traded units.',task:'Increase supply and identify the change in buyer surplus.'},
  tax:{prompt:'To find the net receipt after a tax, which curve should you read at the new quantity?',choices:['Original supply','Demand','Buyer-price supply including tax'],answer:0,explain:'The original supply curve gives the amount the seller needs to retain.',task:'Select a specific duty of £20 per unit.'},
  subsidy:{prompt:'What area measures subsidy expenditure by government?',choices:['The change in consumer surplus','The wedge times subsidised output','The wedge times original output'],answer:1,explain:'The payment applies to every unit traded after the subsidy.',task:'Set the subsidy to £10 per unit.'},
  negative:{prompt:'Where do you label the socially efficient equilibrium?',choices:['At MPB = MPC','At MSB = MSC','Where the MSC–MPC gap is largest'],answer:1,explain:'Social efficiency compares the full additional benefit and cost.',task:'Increase external damage above the default and compare the quantity gap.'},
  positive:{prompt:'The welfare gain from extra flu vaccinations is which area?',choices:['The MSB–MSC gap from market to social output','The MPB–MSB gap from zero to market output','The spending rectangle at the market price'],answer:0,explain:'Only additional worthwhile vaccinations enter the gain available from expansion.',task:'Increase the external benefit above the default and compare social and market output.'},
  negativeConsumption:{prompt:'Where is MSB relative to MPB under a negative consumption spillover?',choices:['Above it','Exactly on it','Below it'],answer:2,explain:'The adverse third-party effect reduces social benefit from the additional unit.',task:'Increase the external effect above the default.'},
  positiveProduction:{prompt:'Where is MSC relative to MPC under a positive production spillover?',choices:['Always on it','Below it','Above it'],answer:1,explain:'The external gain lowers net social resource cost of producing one more unit.',task:'Increase the external effect above the default.'},
  ceiling:{prompt:'When is a maximum price binding?',choices:['Below the market-clearing price','Above the market-clearing price','Whenever set by the government'],answer:0,explain:'The legal maximum prevents price from rising enough to clear excess demand.',task:'Move the ceiling above equilibrium so it becomes non-binding.'},
  floor:{prompt:'Which gap occurs when the minimum price is set above equilibrium?',choices:['Excess demand','Excess supply','No gap'],answer:1,explain:'At the high price firms offer more than buyers wish to buy.',task:'Move the floor below equilibrium so it becomes non-binding.'},
  permits:{prompt:'Which curve shifts when the regulator cuts the cap but abatement costs are unchanged?',choices:['Demand shifts left','Demand shifts right','Vertical supply shifts left'],answer:2,explain:'The cap determines the total quantity of allowances available.',task:'Reduce the allowance cap below its original level.'},
}

export function practicePassed(id:DiagramId, s:PlotSettings):boolean {
  const {basePrice} = buildMarket(id,s)
  switch(id) {
    case 'ppf': return s.growth>0
    case 'demand': return s.demand>0
    case 'supply': case 'surplus': return s.supply>0
    case 'market': return s.price<basePrice
    case 'ped': return s.dSlope>1
    case 'pes': return s.sSlope<0.75
    case 'tax': return !s.rate && s.policy===20
    case 'subsidy': return s.policy===10
    case 'ceiling': return s.policy>basePrice
    case 'floor': return s.policy<basePrice
    case 'permits': return s.policy<42
    default: return s.policy>16
  }
}
