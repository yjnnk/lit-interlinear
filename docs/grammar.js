const features = {
  Case: ['Caso', { Nom: 'nominativo', Gen: 'genitivo', Dat: 'dativo', Acc: 'acusativo', Abl: 'ablativo', Voc: 'vocativo', Loc: 'locativo' }],
  Number: ['Número', { Sing: 'singular', Plur: 'plural', Plural: 'plural', Dual: 'dual' }],
  Gender: ['Gênero', { Masc: 'masculino', Fem: 'feminino', Neut: 'neutro' }],
  Mood: ['Modo', { Ind: 'indicativo', Sub: 'subjuntivo', Imp: 'imperativo', Cnd: 'condicional' }],
  Tense: ['Tempo', { Pres: 'presente', Past: 'passado', Imp: 'imperfeito', Perf: 'perfeito', Pqp: 'mais-que-perfeito', Fut: 'futuro' }],
  Voice: ['Voz', { Act: 'ativa', Pass: 'passiva', Mid: 'média' }],
  Person: ['Pessoa', { 1: '1ª pessoa', 2: '2ª pessoa', 3: '3ª pessoa' }],
  VerbForm: ['Forma verbal', { Fin: 'verbo finito', Inf: 'infinitivo', Part: 'particípio', Ger: 'gerúndio', Gdv: 'gerundivo', Sup: 'supino' }],
  Degree: ['Grau', { Pos: 'positivo', Cmp: 'comparativo', Sup: 'superlativo', Abs: 'superlativo absoluto' }],
};

export function describeMorphology(annotation = '') {
  return annotation.split('|').filter(Boolean).map(feature => {
    const [key, values] = feature.split('=');
    const [label, translations] = features[key] ?? [key, {}];
    const alternatives = (values ?? '').split(',').map(value => translations[value] ?? value);
    return [label, alternatives.join(' ou ')];
  });
}
