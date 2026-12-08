// Curated model rows manually extracted from the raw Wikipedia pages saved in
// vehicle-db/raw/wikipedia/ (fetched via the MediaWiki action API, unmodified).
//
// License of the source text: Wikipedia EN/FR, Creative Commons Attribution-ShareAlike 4.0
// (https://en.wikipedia.org/wiki/Wikipedia:Copyrights — CC BY-SA 4.0;
//  https://fr.wikipedia.org/wiki/Wikipédia:Copyrights).
// Extraction = human/agent reading of the model lists in those pages; row content is limited to
// short factual model names + production year ranges (facts are not copyrightable per se, but
// the origin and license are credited here and in the README regardless).
//
// Each row: { make, model, years, source: 'wikipedia', page }

'use strict';

const PAGES = {
  soueast: 'https://en.wikipedia.org/wiki/Soueast',
  lifan: 'https://en.wikipedia.org/wiki/Lifan_Group',
  kaiyi: 'https://en.wikipedia.org/wiki/Kaiyi_Auto',
  higer: 'https://en.wikipedia.org/wiki/Higer_Bus',
  snvi: 'https://fr.wikipedia.org/wiki/Soci%C3%A9t%C3%A9_nationale_des_v%C3%A9hicules_industriels',
  gonow: 'https://en.wikipedia.org/wiki/Gonow'
};

const R = [];
const add = (make, model, years, page) => R.push({ make, model, years, source: 'wikipedia', page });

// --- Soueast (EN) -------------------------------------------------------
add('Soueast', 'S05', '2025', PAGES.soueast);
add('Soueast', 'S06', '2025', PAGES.soueast);
add('Soueast', 'S07', '2024', PAGES.soueast);
add('Soueast', 'S08', '', PAGES.soueast);
add('Soueast', 'S09', '2024', PAGES.soueast);
add('Soueast', 'Veryca', '2008-2011', PAGES.soueast);
add('Soueast', 'C1', '2011-2020', PAGES.soueast);
add('Soueast', 'Delica', '1996-2013', PAGES.soueast);
add('Soueast', 'Freeca', '2001-2007', PAGES.soueast);
add('Soueast', 'Sovereign', '2004-2007', PAGES.soueast);
add('Soueast', 'Lioncel', '2003-2005', PAGES.soueast);
add('Soueast', 'V3', '2008-2019', PAGES.soueast);
add('Soueast', 'V5', '2012-2020', PAGES.soueast);
add('Soueast', 'V6', '2013-2020', PAGES.soueast);
add('Soueast', 'A5', '2019-2023', PAGES.soueast);
add('Soueast', 'DX3', '2016-2023', PAGES.soueast);
add('Soueast', 'DX5', '2019-2023', PAGES.soueast);
add('Soueast', 'DX7', '2015-2023', PAGES.soueast);
add('Soueast', 'DX8', '2018-2023', PAGES.soueast);
add('Soueast', 'DX9', '2020', PAGES.soueast);
add('Soueast', 'EV500', '2018-2023', PAGES.soueast);

// --- Lifan (EN) — automobiles only, motorcycles excluded ----------------
add('Lifan', 'LF6361', '2005-2010', PAGES.lifan);
add('Lifan', 'LF1010', '2005-2010', PAGES.lifan);
add('Lifan', '330', '2013-2018', PAGES.lifan);
add('Lifan', '520', '', PAGES.lifan);
add('Lifan', '520i', '', PAGES.lifan);
add('Lifan', '530', '2013-2018', PAGES.lifan);
add('Lifan', '620', '2008-2015', PAGES.lifan);
add('Lifan', '630', '2014-2016', PAGES.lifan);
add('Lifan', '650', '2016-2020', PAGES.lifan);
add('Lifan', '720', '2012-2017', PAGES.lifan);
add('Lifan', '820', '2015-2020', PAGES.lifan);
add('Lifan', 'Lotto', '2014-2018', PAGES.lifan);
add('Lifan', 'Xuanlang', '2017-2020', PAGES.lifan);
add('Lifan', 'X50', '2014-2020', PAGES.lifan);
add('Lifan', 'X60', '2011-2018', PAGES.lifan);
add('Lifan', 'Maiwei', '2016-2020', PAGES.lifan);
add('Lifan', 'X70', '2018-2020', PAGES.lifan);
add('Lifan', 'X80', '2017-2020', PAGES.lifan);
add('Lifan', 'Foison', '2011-2021', PAGES.lifan);
add('Lifan', 'Xingshun', '2011-2022', PAGES.lifan);

// --- Kaiyi (EN) — incl. Cowin-era models --------------------------------
add('Kaiyi', 'Porpoise', '2025', PAGES.kaiyi);
add('Kaiyi', 'Shiyue', '2023', PAGES.kaiyi);
add('Kaiyi', 'Shiyue Mate', '', PAGES.kaiyi);
add('Kaiyi', 'X7 Kunlun', '2022', PAGES.kaiyi);
add('Kaiyi', 'E5', '2020', PAGES.kaiyi);
add('Kaiyi', 'X3', '2020', PAGES.kaiyi);
add('Kaiyi', 'C3', '2014-2020', PAGES.kaiyi);
add('Kaiyi', 'E3', '2013-2015', PAGES.kaiyi);
add('Kaiyi', 'E5 EV', '2019-2020', PAGES.kaiyi);
add('Kaiyi', 'X5', '2017-2019', PAGES.kaiyi);
add('Kaiyi', 'V3', '2016-2017', PAGES.kaiyi);
add('Kaiyi', 'V7', '2022-2024', PAGES.kaiyi);

// --- Higer (EN) — named models + main codes -----------------------------
['A30', 'A50', 'A80', 'A90', 'A95', 'A98', 'V8', 'V9', 'V11', 'V12', 'V90', 'V91', 'V92',
 'H91', 'H92', 'H94', 'B7H', 'B8H', 'B90H', 'B90V', 'B92H', 'B94H', 'B98H',
 'Dreamscape', 'H4E', 'H5V', 'H5C', 'H6C', 'H7V', 'Yujun', 'Paradise', 'Longwei']
  .forEach(m => add('Higer', m, '', PAGES.higer));
['KLQ6116X', 'KLQ6106X', 'KLQ6127K', 'KLQ6896X', 'KLQ6806X', 'KLQ6756X', 'KLQ6606X', 'KLQ6590X',
 'KLQ6181G', 'KLQ6119GS', 'KLQ6903G', 'KLQ6129GHEV', 'KLQ6109GHEV', 'KLQ6129GQH2',
 'KLQ6129GC', 'KLQ6119GC', 'KLQ6108GC']
  .forEach(m => add('Higer', m, '', PAGES.higer));

// --- SNVI (FR) — camions & bus Rouiba ----------------------------------
['K 66', 'K 120', 'C 260', 'B 260', 'B 400', 'TB 400', 'TC 260', 'M 120', 'M 230', 'M 260', 'M 350',
 'Atakor', 'Numidia Lux', 'Fennec', 'Safir', '25 L4', 'Salama', '100 L6', '100 V8',
 '18 L4', '27 L4', '38 L6', '70 L6']
  .forEach(m => add('SNVI', m, '', PAGES.snvi));

// --- Gonow (EN) ---------------------------------------------------------
add('Gonow', 'Starry', '2013-2016', PAGES.gonow);
add('Gonow', 'GX6', '2014-2016', PAGES.gonow);
add('Gonow', 'Troy 500', '2009-2016', PAGES.gonow);
add('Gonow', 'GP150', '2015-2016', PAGES.gonow);
add('Gonow', 'Way', '2010-2017', PAGES.gonow);
add('Gonow', 'Way L', '2012-2016', PAGES.gonow);
add('Gonow', 'Way CL', '2012-2016', PAGES.gonow);
add('Gonow', 'Alter', '2003', PAGES.gonow);
add('Gonow', 'Dual Luck', '2003', PAGES.gonow);
add('Gonow', 'Troy 200', '2005', PAGES.gonow);
add('Gonow', 'FAN', '2005', PAGES.gonow);
add('Gonow', 'Finite', '2010', PAGES.gonow);
add('Gonow', 'GA6530', '2010', PAGES.gonow);
add('Gonow', 'GS-1', '2010-2015', PAGES.gonow);
add('Gonow', 'GS-2', '2010-2015', PAGES.gonow);
add('Gonow', 'GS50', '2005', PAGES.gonow);
add('Gonow', 'Minivan', '2008-2010', PAGES.gonow);
add('Gonow', 'Saboo', '2010', PAGES.gonow);
add('Gonow', 'Jetstar', '2003', PAGES.gonow);
add('Gonow', 'Lightweight', '2010', PAGES.gonow);
add('Gonow', 'E Mei', '2014', PAGES.gonow);
add('Gonow', 'Troy 300', '2007-2009', PAGES.gonow);
add('Gonow', 'Katay Troy', '2006', PAGES.gonow);
add('Gonow', 'Katay Victor', '2006', PAGES.gonow);
add('Gonow', 'Katay Victory', '2006', PAGES.gonow);

module.exports = { rows: R, pages: PAGES, license: 'Wikipedia EN/FR — CC BY-SA 4.0' };
