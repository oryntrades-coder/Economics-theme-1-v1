export const comparisons: Record<string,{ title:string; columns:string[]; rows:string[][] }> = {
  '1.1.4': {
    title:'Reading a PPF', columns:['Feature','Interpretation','Example'],
    rows:[['Inside point','Attainable, with underused or poorly assigned resources','Machinery sits idle during a recession'],['Frontier point','Attainable and productively efficient','Reallocate workers to raise one output at the expense of another'],['Outside point','Unattainable with current resources and technology','A combination made possible by later capital investment']],
  },
  '1.1.5': {
    title:'Functions of money', columns:['Function','Economic role','Application'],
    rows:[['Medium of exchange','Allows buyers and sellers to trade without bartering','Pay wages that workers can spend elsewhere'],['Measure of value','Expresses prices in a common unit','Compare a £35 item with a £50 item'],['Store of value','Carries purchasing power into future periods','Save earnings for next month'],['Method of deferred payment','Specifies and settles future obligations','Repay a loan already denominated in pounds']],
  },
  '1.1.6': {
    title:'Allocation across economic systems', columns:['System','Main coordinating mechanism','Typical limitation'],
    rows:[['Free market','Prices and decentralised ownership decisions','Unpriced spillovers or unequal access'],['Command','Central plans, administered targets and budgets','Information is dispersed and targets can distort incentives'],['Mixed','Price signals combined with public provision and rules','Poorly targeted intervention can add resource costs']],
  },
  '1.2.2': {
    title:'Movements and shifts', columns:['Change','Diagram','Example'],
    rows:[['Own price falls','Extension along demand','Lower cinema ticket price increases attendance'],['Substitute price rises','Rightward shift','Dearer rival tickets raise demand at the original price'],['Complement price rises','Leftward shift','Dearer parking raises the combined cost of attending']],
  },
  '1.2.3': {
    title:'Compare the three elasticities', columns:['Measure','Denominator','Read the sign and magnitude'],
    rows:[['PED','%Δ own price','Usually negative. |PED| < 1 inelastic, = 1 unit elastic, > 1 elastic'],['YED','%Δ real income','Below zero inferior. Above zero normal. Above one income elastic or luxury'],['XED','%Δ price of another good','Positive substitutes, negative complements, zero indicates no measured relationship']],
  },
  '1.2.9': {
    title:'Follow the wedge', columns:['Effect','Tax','Per-unit subsidy'],
    rows:[['Buyer price','Usually rises','Usually falls'],['Seller receipt','Usually falls','Usually rises'],['Traded quantity','Usually falls','Usually rises'],['Government budget','Receives wedge × new quantity','Pays wedge × new quantity']],
  },
  '1.3.3': {
    title:'Rivalry and excludability', columns:['Type','Properties','Example'],
    rows:[['Pure public good','Non-rival and non-excludable','An uncongested open-air warning siren'],['Private good','Rival and excludable','A hospital bed in use'],['Club good','Non-rival up to capacity and excludable','An uncrowded paywalled stream'],['Common-pool resource','Rival and hard to exclude','An open-access fish stock']],
  },
  '1.4.1': {
    title:'Match the intervention to the problem', columns:['Instrument','When it fits','Condition to evaluate'],
    rows:[['Tax or subsidy','Marginal private incentives omit some social value','Can the rate reflect the marginal harm or benefit?'],['Price control','A distributional objective such as affordability or protecting producer income','How much does the control distort traded quantity and access?'],['Tradable permits','A measurable emissions quantity is the main goal','Are allowances tradable and emissions verifiable?'],['Public provision','Non-excludability weakens voluntary finance','What service level has the strongest net benefit?'],['Information','Relevant beliefs or facts are missing','Does new information reach and change the relevant decisions?'],['Regulation','Enforceable threshold or minimum quality is needed','How does compliance cost differ across firms or households?']],
  },
}
