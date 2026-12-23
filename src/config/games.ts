// Public names are independent of the legacy Worker names that own existing saves.
export const GAMES = [
  { host: 'abyssallens', worker: 'abyssallens', title: 'Abyssal Lens', zh: '穹鏡深淵' },
  { host: 'aftermotion', worker: 'aftermotion', title: 'Aftermotion', zh: '餘速' },
  { host: 'alibigallery', worker: 'alibigallery', title: 'Alibi Gallery', zh: '不在場畫廊' },
  { host: 'braidstone', worker: 'weavebound', title: 'Braidstone', zh: '織命石' },
  { host: 'crosscut', worker: 'crosscut', title: 'CrossCut', zh: '斷面' },
  { host: 'foldcast', worker: 'foldcast', title: 'Foldcast', zh: '摺星匣' },
  { host: 'foldseam', worker: 'foldseam', title: 'FoldSeam', zh: '摺城裁縫' },
  { host: 'glassrime', worker: 'frostbell', title: 'Glassrime', zh: '霜鐘微境' },
  { host: 'kilnbreak', worker: 'kilnbreak', title: 'KilnBreak', zh: '窯變天平' },
  { host: 'lightlag', worker: 'lightlag', title: 'LightLag', zh: '遲影' },
  { host: 'nullmonolith', worker: 'cayleymonolith', title: 'Null Monolith', zh: '無名巨構' },
  { host: 'postmarkflux', worker: 'postmarkflux', title: 'Postmark Flux', zh: '郵路密印' },
  { host: 'sevenfold', worker: 'sevenfold-corridor', title: 'Sevenfold Corridor', zh: '迴廊七日' },
  { host: 'standoff', worker: 'standoff', title: 'Standoff', zh: '定距' },
  { host: 'timewell', worker: 'timewell', title: 'TimeWell', zh: '時井' },
  { host: 'topomosaic', worker: 'topomosaic', title: 'TopoMosaic', zh: '彩色邏輯拼圖' },
  { host: 'unwoundairlock', worker: 'unturnairlock', title: 'Unwound Airlock', zh: '逆熵艙' },
  { host: 'velvetshutter', worker: 'velvetreel', title: 'Velvet Shutter', zh: '絨幕戲院' },
] as const;

export const PREVIOUS_TOOLS = [
  { worker: 'frenchlearning', title: 'Atelier de français' },
  { worker: 'twproptax', title: 'DeedMetric' },
  { worker: 'twfinmap', title: 'FiscAtlas' },
  { worker: 'flavorlab', title: 'Olfactier' },
  { worker: 'pubfigure', title: 'PubFigure' },
  { worker: 'firstprinciples-tech', title: 'FirstPrinciples Tech' },
] as const;

export const STUDY = [
  { host: 'french', title: 'Atelier de français', zh: '法語學習室', topic: {
    zh: '從 A0 到 C2，練習詞句、文法與模擬考。', en: 'French from A0 to C2, with vocabulary, grammar and mock exams.',
    fr: 'Du niveau A0 au C2, révisez le vocabulaire et la grammaire avant un examen blanc.', ja: 'A0〜C2のフランス語。語彙、文法、模試に取り組めます。',
  }},
  { host: 'topolab', title: 'TopoLab', zh: 'TopoLab 空間與規則探索室', topic: {
    zh: '改變格子與移動規則，觀察圖形如何演化。', en: 'Change the grid and movement rules, then watch how the patterns evolve.',
    fr: 'Modifiez la grille et les règles pour observer les formes évoluer.', ja: '格子や移動のルールを変えて、模様の変化を観察します。',
  }},
  { host: 'exam', title: 'ExamPlatform', zh: '研數考場', topic: {
    zh: '逐步練習微積分與普通物理，挑戰轉學考限時模考。', en: 'Work through calculus and physics problems, then try a timed transfer exam.',
    fr: 'Résolvez des exercices de calcul et de physique, puis passez une épreuve chronométrée.', ja: '微積分と物理を一歩ずつ練習し、時間制限付きの編入試験に挑戦します。',
  }},
] as const;
