// The words of the first-time walk-through (#71 B1, #72 B2, #73 B3), English and Japanese.
// Which step is done is decided in app.mjs from the C values; this file only holds what each step says.

/** @typedef {Record<'en' | 'ja', string>} Words */

/** @type {Record<'observe' | 'story', Words[]>} */
export const LESSONS = {
  // B1 (#71): the observatory. Energies and lengths in units where ħ = m = 1; Hop is decoration, not a measurement.
  observe: [
    {
      en: 'Set the barrier: drag Barrier height V (or press W / S). Energies and lengths are in units where ħ = m = 1.',
      ja: '障壁を決める。「Barrier height V」を動かす(または W / S)。エネルギーと長さは ħ = m = 1 の単位。',
    },
    {
      en: 'Press Launch (or Space). The C solver moves the wave packet toward the barrier; this page only draws it.',
      ja: '「Launch」を押す(または Space)。C のソルバが波束を障壁へ進め、この画面は描くだけ。',
    },
    {
      en: 'Press Pause (or P) to hold the wave and look at the density |ψ|² on both sides of the barrier.',
      ja: '「Pause」(または P)で波を止め、障壁の両側の密度 |ψ|² を見る。',
    },
    {
      en: 'Press Resume and wait for the split. Hop rides the highest density only as decoration: it is not where a particle is measured.',
      ja: '「Resume」で再開し、分かれるのを待つ。Hop は密度の一番高い所に乗る飾りで、粒子を測った位置ではない。',
    },
    {
      en: 'Read Transmitted next to Theory T, the exact barrier formula. Then press Exactly half to start again from a preset.',
      ja: '「Transmitted」を、障壁の厳密な式「Theory T」と見比べる。次に「Exactly half」で、決まった条件からやり直す。',
    },
  ],
  // B2 (#72): one night of The Far Side. The counter's draws stay in C; the solver's share is never shown.
  story: [
    {
      en: 'Read the scene and pick an answer. The night waits for you.',
      ja: '場面を読んで、答えを選ぶ。夜はあなたを待っている。',
    },
    {
      en: 'Turn the dial (Barrier height V, or W / S) to choose tonight’s setting.',
      ja: 'ダイヤル(「Barrier height V」、または W / S)を回して、今夜の設定を選ぶ。',
    },
    {
      en: 'Fire a shot. The counter clicks for each particle found on the far side: you see the count, not the solver’s share.',
      ja: '「撃つ」。向こう側で見つかった粒子ごとに計数器が鳴る。見えるのは数えた数で、ソルバの割合ではない。',
    },
    {
      en: 'When the share at this setting sits inside tonight’s band, press Seal (E).',
      ja: 'この設定の割合が今夜の幅に入ったら、「封」(E)を押す。',
    },
  ],
};

/** Short notes the first time something new happens in the story (#73). @type {Record<string, Words>} */
export const FIRSTS = {
  red: {
    en: 'The battery is in the red: a shot fired now counts as fired in the red.',
    ja: '電池が赤: いま撃つと「赤で撃った」に数えられる。',
  },
  notYet: {
    en: 'Agnes reads every seal again. “Not yet” means more shots at this setting. It is not a failure.',
    ja: 'アグネスは封を読み直す。「まだだよ」は、この設定でもっと撃つこと。失敗ではない。',
  },
  empty: {
    en: 'The battery is empty: the night waits and the hours grow. It is not a failure.',
    ja: '電池切れ: 夜は待ち、時間が増える。失敗ではない。',
  },
  failed: {
    en: 'A seal outside the band fails the check. It counts as a failure, but the night goes on.',
    ja: '幅の外の封は検査で不合格。失敗に数えられるが、夜は続く。',
  },
};
