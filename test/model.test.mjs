// Մոդելի թեստեր (Մաս 1-ի կանոնները, v3)։ Տեղափոխված են ../algoritm/test.mjs-ից։
import { test as t } from 'node:test';
import assert from 'node:assert';
import { parseSize, detectType, detectPurpose, profile } from '../core/parse.mjs';
import { classify, checkAllowance } from '../core/classify.mjs';
import { decide } from '../core/decide.mjs';


// Քաշ և քանակ
t('N шт по X г', () => assert.strictEqual(parseSize('Батончики 40 шт по 23,5 г').totalG, 940));
t('N×X г', () => assert.strictEqual(parseSize('Драже Арбуз 8×20 г').totalG, 160));
t('N шт*X г', () => assert.strictEqual(parseSize('Orbit 6шт*68г').totalG, 408));
t('կգ', () => assert.strictEqual(parseSize('Конфеты ассорти, 1 кг').totalG, 1000));
t('X г N пачек', () => assert.strictEqual(parseSize('Орбит 19г 20 пачек', 0.45).totalG, 380));
t('weight դաշտը ընտրում է «ընդհանուր» տարբերակը', () => assert.strictEqual(parseSize('Choco Pie 12 шт 360г', 0.4).totalG, 360));
t('առանց քաշի', () => assert.strictEqual(parseSize('Жевательная резинка Pure Fresh 6 роллов').totalG, null));
t('weight դաշտի անհամապատասխանություն', () => assert.ok(parseSize('Tic Tac 16 г', 1.508).weightFlag));

// Տեսակ
t('Кетчупа ≠ Чупа', () => assert.strictEqual(detectType('Чипсы Принглс Кетчупа 165 г'), 'chips'));
t('трюфель չիպս', () => assert.strictEqual(detectType('Чипсы со вкусом Черный трюфель'), 'chips'));
t('սալիկ Raffaello', () => assert.strictEqual(detectType('Шоколад плиточный Raffaello Ferrero 90г'), 'tablet'));
t('կոնֆետ Raffaello', () => assert.strictEqual(detectType('Raffaello с цельным миндальным орехом 150 гр'), 'boxed'));
t('վաֆլե կոնֆետ', () => assert.strictEqual(detectType('Конфеты вафельные Raffaello 90г'), 'boxed'));
t('Kinder Delice', () => assert.strictEqual(detectType('Киндер Delice бисквитное шоколад для детей'), 'bakery'));
t('Страйпс Chupa Chups մարմելադ', () => assert.strictEqual(detectType('Мармелад кислый Страйпс Chupa Chups'), 'marmalade'));
t('բերանի սփրեյ', () => assert.strictEqual(detectType('Спрей для полости рта Bubble Mint'), 'nonfood'));
t('օճառ', () => assert.strictEqual(detectType('Мыло мандарин, набор из 6 шт'), 'nonfood'));

// Գնման պատճառ
t('նվեր', () => assert.strictEqual(detectPurpose('Kinder сюрприз набор новогодний'), 'gift'));
t('երեխայի խաղալիք', () => assert.strictEqual(detectPurpose('Pop Up игрушка с карамелью'), 'kids_gift'));

// Դատավճիռ
const P = (name, price, extra) => ({ card: Object.assign({ name, price_rub: String(price), supplierId: extra && extra.s || '2', weight: '0' }, extra), prof: profile({ name, weight: '0', brand: '' }) });
const own = P('Жевательная резинка Orbit White Bubblemint 10шт по 13,6 г', 626, { s: '1' });
t('նույն վաճառող → own', () => assert.strictEqual(classify(own, P('Orbit 5 шт', 300, { s: '1' })).verdict, 'own'));
t('նույն ապրանք → ✅', () => assert.strictEqual(classify(own, P('Жевательная резинка Orbit White Bubblemint 10 шт по 13,6 г', 600)).verdict, 'direct'));
t('նույն բրենդ, 3× տուփ, 626 ↔ 1500 ₽ → ⚠️ (v3՝ տուփի գինը թույլատրելիից մեծ է)', () => assert.strictEqual(classify(own, P('Жевательная резинка Орбит Bubblemint 30 шт по 13,6 г', 1500)).verdict, 'disputed'));
t('նույն ապրանք, 10× տուփ → ✅ (v2)', () => assert.strictEqual(classify(own, P('Жевательная резинка Orbit White Bubblemint 100 шт по 13,6 г', 5000)).verdict, 'direct'));
t('այլ բրենդ, 10× տուփ և գին → 🟡 (v2)', () => assert.strictEqual(classify(own, P('Жевательная резинка Дирол 100 шт по 13,6 г', 5000)).verdict, 'indirect'));
t('այլ գնային սեգմենտ ≥6× → ❌ (v2)', () => assert.strictEqual(classify(own, P('Жевательная резинка Дирол 10 шт по 13,6 г', 80)).verdict, 'no'));
t('3× չափ, բայց < 100 գ տարբերություն → չի պատժվում (v2)', () => assert.strictEqual(classify(P('Жевательная резинка Дирол 1 шт 13,6 г', 60, { s: '1' }), P('Жевательная резинка Эклипс 3 шт по 13,6 г', 150)).verdict, 'direct'));
t('ուտելիք չէ → ❌ (v2)', () => assert.strictEqual(classify(own, P('Батарейки АА 12 шт', 200)).verdict, 'no'));
t('այլ ընտանիք → ❌', () => assert.strictEqual(classify(own, P('Чипсы Pringles 165 г', 300)).verdict, 'no'));
t('այլ տեսակ նույն ընտանիքից → ❌ (v2)', () => assert.strictEqual(classify(own, P('Tic Tac освежающие драже 16 г 8 шт', 600)).verdict, 'no'));
t('այլ տեսակ, նույն բրենդ → 🟡 (v3)', () => assert.strictEqual(classify(P('Шоколад плиточный Raffaello 90г', 728, { s: '1' }), P('Raffaello конфеты 150 г', 758)).verdict, 'indirect'));
t('Чоко-Пай-ը թխվածք է, ոչ կարամել (v3)', () => assert.strictEqual(detectType('Чоко-Пай Дарк Карамель 360 г 2 шт'), 'bakery'));
t('Trident շապիկը ուտելիք չէ (v3)', () => assert.strictEqual(detectType('Тридент футболка + бейсболка комплект'), 'nonfood'));
t('նվեր ↔ ինքն իրեն → ⚠️ (v2՝ մեկ թուլացնող)', () => assert.strictEqual(classify(own, P('Подарочный набор жевательная резинка 10 шт по 13,6 г', 700)).verdict, 'disputed'));

// v4
t('անհայտ տեսակ, ուտելիք չէ (կարաոկե) → ❌ (v4)', () => assert.strictEqual(classify(own, P('Компактный усилитель для караоке Silver', 2799)).verdict, 'no'));
t('անհայտ տեսակ, բայց ուտելիք (սլադկի նվեր) → 🟡', () => assert.strictEqual(classify(own, P('Детский сладкий новогодний подарок 400 грамм', 700)).verdict, 'indirect'));
t('«Резинка жевательная» → մաստակ (v4)', () => assert.strictEqual(detectType('Резинка жевательная Тутти Фрутти 15.5 г'), 'gum'));
t('Никоретте-ն ուտելիք չէ (v4)', () => assert.strictEqual(detectType('Никоретте резинка жевательная лекарственная 2 мг'), 'nonfood'));

// Տուփի գնի թույլատրելի տարբերություն (v3)
t('500 ₽ → մինչև ~2,3×', () => assert.ok(Math.abs((500 + checkAllowance(500)) / 500 - 2.34) < 0.02));
t('5000 ₽ → մինչև ~1,4×', () => assert.ok(Math.abs((5000 + checkAllowance(5000)) / 5000 - 1.42) < 0.02));
t('50000 ₽ → ոչ պակաս, քան 1,3×', () => assert.strictEqual((50000 + checkAllowance(50000)) / 50000, 1.3));

// Որոշում
const comps = [500, 520, 540].map(p => ({ verdict: 'direct', unit: { per: '100g', v: p }, flags: [], feedbacks: 10 }));
t('վնաս + շուկան ցածր → exit', () => assert.strictEqual(decide({ price: 600, cost: 700, minProfit: 50, unit: { per: '100g', v: 500 }, units: 1.2 }, comps).action, 'exit'));
t('թանկ → lower', () => assert.strictEqual(decide({ price: 900, cost: 300, minProfit: 50, unit: { per: '100g', v: 750 }, units: 1.2 }, comps).action, 'lower'));
t('էժան → raise', () => assert.strictEqual(decide({ price: 450, cost: 300, minProfit: 50, unit: { per: '100g', v: 375 }, units: 1.2 }, comps).action, 'raise'));
t('միջակայքում → hold', () => assert.strictEqual(decide({ price: 630, cost: 300, minProfit: 50, unit: { per: '100g', v: 525 }, units: 1.2 }, comps).action, 'hold'));
t('մրցակից չկա → free', () => assert.strictEqual(decide({ price: 630, cost: 300, minProfit: 50, unit: { per: '100g', v: 525 }, units: 1.2 }, []).action, 'free'));

