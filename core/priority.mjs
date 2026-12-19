// Որ ապրանքին նայել առաջինը։ Ավելի փոքր tier = ավելի հրատապ։
// Նույն tier-ի ներսում՝ ըստ ռուբլիով ազդեցության մեկ վաճառքի վրա (impact)։
//   1 loss   վաճառում է վնասով (գինը < ինքնարժեք)
//   2 low    շահույթը նվազագույնից ցածր է
//   3 over   թանկ է ուղիղ մրցակիցներից (կորցնում է վաճառքներ)
//   4 under  էժան է մրցակիցներից (կորցնում է շահույթ)
//   5 data   տվյալները կասկածելի են, պետք է ձեռքով ստուգել
//   6 ok     ամեն ինչ կարգին է
export const TIERS = ['loss', 'low', 'over', 'under', 'data', 'ok'];

export function priority(r) {
  const d = r.decision || {};
  const price = r.price || 0;
  const floor = (r.cost || 0) + (r.minProfit || 0);
  let key = 'ok', impact = 0;
  if (d.action === 'no_price' || d.action === 'review' || d.action === 'check_card' || d.action === 'thin') { key = 'data'; }
  else if (d.status === 'loss') { key = 'loss'; impact = floor - price; }
  else if (d.status === 'low') { key = 'low'; impact = floor - price; }
  else if (d.action === 'lower') { key = 'over'; impact = price - (d.target || price); }
  else if (d.action === 'raise') { key = 'under'; impact = (d.target || price) - price; }
  const tier = TIERS.indexOf(key) + 1;
  return { tier, key, impact: Math.round(impact), score: tier * 1e7 - Math.max(0, Math.round(impact)) };
}
