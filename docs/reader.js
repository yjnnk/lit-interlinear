import { describeMorphology } from './grammar.js';
import { grammarForms, morphologyOverrides, grammarEntries } from './grammar-data.js';
import { bookFourEntries, bookThreeEntries, bookTwoEntries, opening, openingEntries, readingDictionaryForms, readingPassages, translations, wordGlosses } from './glosses.js';

const app = document.querySelector('#app');
const themePicker = document.querySelector('#theme');
themePicker.value = document.documentElement.dataset.theme ?? 'dark';
themePicker.addEventListener('change', () => {
  document.documentElement.dataset.theme = themePicker.value;
  try {
    localStorage.setItem('reader-theme', themePicker.value);
  } catch {
    // The selected theme remains usable when browser storage is unavailable.
  }
});
const labels = ['I', 'II', 'III', 'IV'];
const authors = [
  { name: 'Virgílio', works: [{ title: 'Geórgicas', id: 'georgicas' }] },
  { name: 'Natsume Sōseki', works: [{ title: '吾輩は猫である', id: 'soseki', lang: 'ja' }] },
];
const sosekiSource = 'https://www.aozora.gr.jp/cards/000148/files/789_14547.html';
const sosekiChapters = { 1: 'soseki.json', 2: 'soseki-2.json', 3: 'soseki-3.json', 4: 'soseki-4.json', 5: 'soseki-5.json' };
const dictionary = 'https://logeion.uchicago.edu/';
let books;
let showReadingTranslations = false;
let dictionaryForms = {};

function dictionaryKey(lemma) {
  return lemma.toLowerCase().normalize('NFD')
    .replace(/[^a-z]/g, '').replaceAll('v', 'u').replaceAll('j', 'i');
}
const lexicalBooks = new Map();
let renderId = 0;

async function loadLexicon(book) {
  if (!lexicalBooks.has(book)) {
    const response = await fetch(new URL(`./lexico-${book}.json`, import.meta.url));
    if (!response.ok) throw new Error(response.status);
    lexicalBooks.set(book, await response.json());
  }
  return lexicalBooks.get(book);
}

function link(id, book) {
  return '#' + [id, book].join('/');
}

function bookLinks(work, current) {
  return labels.map((label, index) => {
    const book = index + 1;
    return `<a href="${link(work.id, book)}" ${book === current ? 'aria-current="page"' : ''}>Livro ${label}</a>`;
  }).join('');
}

function catalog() {
  return `<h1>Catálogo</h1><div class="catalog">${authors.map(author =>
    `<details open><summary>${author.name}</summary>${author.works.map(work =>
      work.id === 'soseki'
        ? `<article><h2 lang="${work.lang}"><a href="#${work.id}">${work.title}</a></h2></article>`
        : `<article><h2>${work.title}</h2><nav class="books" aria-label="Livros">${bookLinks(work)}</nav></article>`
    ).join('')}</details>`
  ).join('')}</div>`;
}

function sosekiChapterLinks(work, current) {
  return `<nav class="books" aria-label="Capítulos">${Object.keys(sosekiChapters).map(chapter =>
    `<a href="${link(work.id, chapter)}" aria-label="Capítulo ${chapter}"${Number(chapter) === current ? ' aria-current="page"' : ''}>${chapter}</a>`
  ).join('')}</nav>`;
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

const wordClasses = {
  ADJ: 'adjetivo', ADP: 'preposição', ADV: 'advérbio', AUX: 'verbo auxiliar',
  CCONJ: 'conjunção coordenativa', DET: 'determinante', INTJ: 'interjeição',
  NOUN: 'substantivo', NUM: 'numeral', PART: 'partícula', PRON: 'pronome',
  PROPN: 'nome próprio', SCONJ: 'conjunção subordinativa', VERB: 'verbo',
};

function dictionaryEntry(target, form, gloss, book, verse, parts, entries, contextual, position) {
  target.replaceChildren();
  const analysis = morphologyOverrides[book]?.[verse]?.[position] ?? parts;
  const editorialEntries = [openingEntries, bookTwoEntries, bookThreeEntries, bookFourEntries][book - 1];
  const formKey = form.toLowerCase().replace(/[^a-z]/g, '');
  const editorialEntry = grammarEntries[book]?.[verse]?.[formKey] ?? editorialEntries?.[verse]?.[formKey];
  const edited = editorialEntry ?? gloss?.[1];
  if (edited) {
    const [heading, ...details] = edited.split(' · ');
    const title = element('h4', heading, 'headword');
    title.lang = 'la';
    target.append(title, element('p', details.join(' · ')));
  }
  const dictionaryParts = parts?.length ? parts : analysis;
  for (const [lemma, pos, , key] of edited ? [] : dictionaryParts ?? []) {
    const entry = entries[key];
    const keyForForms = dictionaryKey(lemma);
    const expanded = ['NOUN', 'ADJ', 'VERB', 'AUX', 'PROPN'].includes(pos)
      ? grammarForms[keyForForms] ?? readingDictionaryForms[keyForForms]
      : lemma;
    const title = element('h4', expanded ?? dictionaryForms[keyForForms] ?? entry?.[0] ?? lemma, 'headword');
    title.lang = 'la';
    target.append(title, element('p', [wordClasses[pos] ?? pos, entry?.[1]].filter(Boolean).join(' · '), 'muted'));
    if (entry) {
      const definitions = element('ul', '');
      for (const definition of entry[2]) definitions.append(element('li', definition));
      target.append(definitions, element('p', entry[3], 'muted'));
    }
  }
  for (const [lemma, , morphology] of analysis ?? []) {
    const traits = describeMorphology(morphology)
      .filter(([label, value]) => !(label === 'Grau' && value === 'positivo')
        && !(label === 'Forma verbal' && value === 'verbo finito'))
      .map(([, value]) => value);
    if (traits.length) {
      const prefix = analysis.length > 1 ? lemma + ' · ' : '';
      target.append(element('p', prefix + traits.join(' · '), 'muted'));
    }
  }

  if (!edited && (!parts?.length || parts.some(part => !entries[part[3]]))) {
    const lookup = element('a', 'Consultar no Logeion');
    const key = form.toLowerCase().replace(/[^a-z]/g, '');
    lookup.href = dictionary + encodeURIComponent(key);
    target.append(element('p', 'Uma ou mais acepções em português ainda estão indisponíveis.'), lookup);
    if (key.includes('u')) {
      const alternate = element('a', 'Consultar com grafia v');
      alternate.href = dictionary + encodeURIComponent(key.replace(/u(?=[aeiouy])/g, 'v'));
      if (alternate.href !== lookup.href) target.append(element('br',''), alternate);
    }
  }
}

async function renderSoseki(work, chapter, revision) {
  document.title = `${work.title} · Natsume Sōseki`;
  app.innerHTML = `
    <a href="#">Catálogo</a>
    <h1 lang="ja">${work.title}</h1>
    <h2>Natsume Sōseki</h2>
    ${sosekiChapterLinks(work, chapter)}
    <div class="interlinear" aria-label="Leitura interlinear"><p>Carregando o texto…</p></div>
    <p class="note"><a href="${sosekiSource}">Texto japonês · Aozora Bunko</a></p>`;
  const passage = app.querySelector('.interlinear');
  try {
    const response = await fetch(new URL(sosekiChapters[chapter], import.meta.url));
    if (!response.ok) throw new Error(response.status);
    const pairs = await response.json();
    if (revision !== renderId) return;
    passage.replaceChildren(...pairs.map(([original, translation]) => {
      const block = element('div', '', 'interlinear-pair');
      const japanese = element('p', original);
      japanese.lang = 'ja';
      block.append(japanese, element('p', translation, 'muted'));
      return block;
    }));
  } catch {
    if (revision === renderId) passage.textContent = 'O texto não pôde ser carregado. Recarregue a página para tentar novamente.';
  }
}

async function render() {
  const revision = ++renderId;
  const [id, rawBook] = location.hash.slice(1).split('/');
  const work = authors.flatMap(author => author.works).find(item => item.id === id);
  const book = Number(rawBook ?? (id === 'soseki' ? 1 : 0));
  const isSoseki = work?.id === 'soseki';
  const hasSosekiChapter = isSoseki && Object.hasOwn(sosekiChapters, book);
  document.querySelector('footer').hidden = hasSosekiChapter;
  if (hasSosekiChapter) return renderSoseki(work, book, revision);
  if (!work || isSoseki || !Number.isInteger(book) || !books[book - 1]) {
    app.innerHTML = catalog();
    document.title = 'Catálogo · Leitor interlinear';
    return;
  }
  const lines = books[book - 1];
  const [annotations, entries] = await loadLexicon(book).catch(() => [[], {}]);
  if (revision !== renderId) return;
  document.title = `Geórgicas · Livro ${labels[book - 1]}`;
  app.innerHTML = `
    <a href="#">Catálogo</a>
    <h1>${work.title}</h1>
    <div class="reading-heading">
      <h2>Virgílio · Livro ${labels[book - 1]}</h2>
      <label class="controls"><input id="reading-translations" type="checkbox" role="switch"${showReadingTranslations ? ' checked' : ''}> Tradução corrida</label>
    </div>
    <nav class="books" aria-label="Livros">${bookLinks(work, book)}</nav>
    <p class="note muted">Selecione uma palavra para consultar o vocabulário.</p>
    ${translations[book] ? `<p class="note muted">Livro I · glosas palavra por palavra nos versos 1–${(wordGlosses[book]?.length ?? 0) + 6} e tradução alinhada nos versos 7–${translations[book].length + 6}.</p>` : ''}
    <div class="layout">
      <section class="verses" aria-label="Texto latino"></section>
      <aside class="sidebar"><section class="panel"><h2>Vocabulário</h2><div id="entry" aria-live="polite">Selecione uma palavra.</div></section></aside>
    </div>
    <p class="note muted">Lemas e análise do <a href="https://github.com/CIRCSE/LASLA">LASLA via LiLa</a>. Verbetes de <a href="https://doi.org/10.5281/zenodo.13989172">Fonseca, Cardoso e Velez, edição digital de Lucas Consolin Dezotti</a>. Formas latinas de <a href="https://github.com/PerseusDL/lexica">Lewis &amp; Short, edição digital do Perseus</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>). Dados de LiLa adaptados sob <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>.</p>
    <dialog aria-label="Consulta de vocabulário"><form method="dialog"><button class="control">Fechar</button></form><div id="mobile-entry"></div></dialog>`;
  const dialog = app.querySelector('dialog');
  let pointerStartedOutside = false;
  const outsideDialog = event => {
    const bounds = dialog.getBoundingClientRect();
    return event.clientX < bounds.left || event.clientX > bounds.right
      || event.clientY < bounds.top || event.clientY > bounds.bottom;
  };
  dialog.addEventListener('pointerdown', event => {
    pointerStartedOutside = outsideDialog(event);
  });
  dialog.addEventListener('click', event => {
    if (pointerStartedOutside && outsideDialog(event)) dialog.close();
    pointerStartedOutside = false;
  });
  const verses = app.querySelector('.verses');
  const translationToggle = app.querySelector('#reading-translations');
  translationToggle.addEventListener('change', () => {
    showReadingTranslations = translationToggle.checked;
    for (const paragraph of verses.querySelectorAll('.translation')) {
      paragraph.hidden = !showReadingTranslations;
    }
  });
  const mobile = matchMedia('(max-width: 760px)');
  let selected;
  const passagesByEnd = new Map(Object.entries(readingPassages[book] ?? {})
    .map(([start, [end, prose]]) => [end, [start, prose]]));
  lines.forEach((line, index) => {
    const verse = index + 1;
    const row = element('div', '', 'verse');
    row.append(element('span', String(verse), 'number'));
    const tokens = element('div', '', 'tokens');
    line.split(/\s+/).forEach((form, position) => {
      const gloss = opening[book]?.[verse - 1]?.[position];
      const word = element('button', '', 'word');
      word.type = 'button';
      word.setAttribute('aria-pressed', 'false');
      const latin = element('span', form);
      latin.lang = 'la';
      word.append(latin);
      const parts = annotations[index]?.[position];
      const definition = entries[parts?.[0]?.[3]]?.[2][0];
      const shortDefinition = definition?.split(/[,.;]/)[0]?.trim();
      const translation = gloss?.[0] ?? wordGlosses[book]?.[verse - (book === 1 ? 7 : 1)]?.[position];
      if (translation || shortDefinition) word.append(element('small', translation ?? shortDefinition));
      word.addEventListener('click', () => {
        selected?.setAttribute('aria-pressed', 'false');
        word.setAttribute('aria-pressed', 'true');
        selected = word;
        for (const selector of ['#entry', '#mobile-entry']) {
          dictionaryEntry(app.querySelector(selector), form, gloss, book, verse, parts, entries, translation, position);
        }
        if (mobile.matches) dialog.showModal();
      });
      tokens.append(word);
    });
    const content = element('div', '', 'verse-content');
    content.append(tokens);
    const translation = translations[book]?.[verse - 7];
    if (translation) {
      const paragraph = element('div', translation, 'translation');
      paragraph.hidden = !showReadingTranslations;
      content.append(paragraph);
    }
    row.append(content);
    verses.append(row);
    const passage = passagesByEnd.get(verse);
    if (passage) {
      const [firstVerse, prose] = passage;
      const paragraph = element('p', prose, 'translation');
      paragraph.hidden = !showReadingTranslations;
      paragraph.prepend(element('strong', `${firstVerse}–${verse} · `));
      verses.append(paragraph);
    }
  });
}

try {
  const response = await fetch(new URL('./georgicas.json', import.meta.url));
  if (!response.ok) throw new Error(response.status);
  books = await response.json();
  try {
    const forms = await fetch(new URL('./formas-dicionario.json', import.meta.url));
    if (forms.ok) dictionaryForms = await forms.json();
  } catch {
    // The Portuguese entries can still be used without the additional forms.
  }
  await render();
  addEventListener('hashchange', async () => {
    await render();
    scrollTo(0, 0);
  });
} catch {
  app.textContent = 'O catálogo não pôde ser carregado. Recarregue a página para tentar novamente.';
}
