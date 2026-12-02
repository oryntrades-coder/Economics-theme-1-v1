export const applications: Record<string,{ title:string; evidence:string; analysis:string; source:string; url:string }[]> = {
  '1.2.9': [{
    title:'Soft Drinks Industry Levy',
    evidence:'The UK levy links liability to the sugar in qualifying soft drinks. The Office for Health Improvement and Disparities published industry monitoring for 2015–2020.',
    analysis:'A firm can respond by changing the recipe as well as by raising the price. A simple incidence diagram holds the product fixed. In an essay, explain how reformulation can reduce sugar sold without a proportionate fall in drink volume. Before attributing the change to the levy, consider pre-existing trends and an appropriate comparison.',
    source:'Office for Health Improvement and Disparities', url:'https://www.gov.uk/government/publications/sugar-reduction-programme-industry-progress-2015-to-2020',
  }],
  '1.3.4': [{
    title:'Used-car MOT records',
    evidence:'The official MOT history service gives prospective buyers access to previous test results and mileage readings.',
    analysis:'Access to a common record can reduce an information advantage held by a seller and give good vehicles a better chance of receiving a price reflecting their quality. The buyer still faces uncertainty about unobserved mechanical faults and events since the last test. Compare the incremental value and cost of a separate inspection.',
    source:'GOV.UK vehicle history service', url:'https://www.gov.uk/check-mot-history',
  }],
  '1.4.1': [{
    title:'The UK Emissions Trading Scheme',
    evidence:'The UK ETS limits emissions from covered activities and permits the use and trading of allowances to meet obligations.',
    analysis:'In the lab, a tighter cap shifts vertical supply to the left. In practice, firms can also respond through investment, fuel switching and production changes. Assess whether the emissions covered and monitoring rules align with the environmental objective.',
    source:'UK ETS Authority guidance', url:'https://www.gov.uk/government/publications/participating-in-the-uk-ets/participating-in-the-uk-ets',
  },{
    title:'Ofgem’s energy price cap',
    evidence:'The cap applies to unit rates and standing charges on covered energy tariffs. A household’s total bill still varies with its consumption.',
    analysis:'Analyse the regulated rate separately from total expenditure. The cap can protect customers on default tariffs, while the simple competitive-ceiling model predicts a shortage only when a cap is binding and suppliers reduce quantities offered. Describe the institutional context before applying that textbook prediction.',
    source:'Ofgem price cap explanation', url:'https://www.ofgem.gov.uk/your-energy-supply/your-energy-bill/energy-price-cap-and-standing-charges-explained',
  }],
}
