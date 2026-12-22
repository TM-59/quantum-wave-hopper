// "The Far Side": the words of the story. Scenes open where the C nights say (src/farside.c); index = FS_* in src/farside.h.
// Every number (particles per shot, the battery, the hours, Agnes's second reading, the check) lives in C;
// these lines only say what happened.
export const UI = {
  en: {
    lang: '日本語',
    langLabel: 'Switch the story to Japanese',
    storyButton: 'Play The Far Side',
    storyEyebrow: 'OR PLAY THE STORY',
    storyNote:
      'Five nights on the ridge before the power line is cut. Each night: find the barrier height that lets the share Agnes names through, and seal it.',
    mode: 'THE FAR SIDE',
    fire: 'Fire a shot',
    seal: 'Seal this setting',
    fireKey: 'Fire',
    sealKey: 'Seal',
    battery: 'BATTERY',
    hours: 'HOURS',
    failures: 'FAILURES',
    band: 'TONIGHT’S BAND',
    lastShot: 'LAST SHOT',
    pooled: 'AT THIS SETTING',
    shots: 'shots',
    h: 'h',
    through: 'through',
    nights: ['half', 'a quarter', 'seven in ten', 'one in eight', 'half, alone'],
    night: (/** @type {number} */ n, /** @type {string} */ name) => `Night ${n} of 5 · ${name}`,
    bandText: (/** @type {number} */ lo, /** @type {number} */ hi) =>
      `${lo}–${hi} % on the far side`,
    shot: (/** @type {number} */ k, /** @type {number} */ n) =>
      n ? `${k} of ${n} ${'through'}` : '—',
    pool: (/** @type {number} */ k, /** @type {number} */ n) =>
      n ? `${k} / ${n} = ${((100 * k) / n).toFixed(1)} %` : 'not read tonight',
    hint: (/** @type {number} */ v) => `Logbook, last year: V = ${v.toFixed(2)}`,
    agnesOn: 'Agnes reads every seal again',
    agnesOff: 'Nobody reads it twice',
    line: 'Line',
    lineOn: 'up',
    lineOff: 'cut',
    ruledHigh: 'Rejected tonight: too many through',
    ruledLow: 'Rejected tonight: too few through',
    banners: [
      '',
      'SEALED',
      'AGNES: “NOT YET.”',
      'THE CHECK FAILED · TOO MANY THROUGH',
      'THE CHECK FAILED · TOO FEW THROUGH',
      'BATTERY EMPTY · AN HOUR ON THE GENERATOR',
      'BATTERY EMPTY · WAITING FOR THE SUN',
    ],
    goal: 'Turn the dial to set the barrier height. FIRE sends a shot of single particles at the Wall; the counter clicks for each one found on the far side. When the share at one setting sits inside tonight’s band, SEAL it. A seal outside the band fails the check.',
    hidden: 'The solver’s share is not shown in the story: you only see what the counter counts.',
    summary: (/** @type {number} */ h, /** @type {number} */ f) =>
      `Five nights: ${h.toFixed(2)} hours, ${f} failure${f === 1 ? '' : 's'}.`,
    restart: 'Play it again',
    sealedSub: (/** @type {number} */ n, /** @type {string} */ name) =>
      `Night ${n} of 5 sealed · ${name}`,
    failedSub: (/** @type {number} */ n) => `Failure ${n} · the night goes on`,
    waitSub: 'Not a failure · it costs time',
    tally: {
      title: 'WHAT THE NIGHTS WON · WHAT THEY COST',
      nights: 'nights sealed',
      shots: 'shots fired',
      hours: 'hours on the ridge',
      red: 'shots in the red',
      failures: 'failed checks',
    },
    toObservatory: 'Back to the observatory',
    chart: 'Tonight’s shots',
    chartNote:
      'Each dot is one shot: the share the counter found on the far side, at the height written under it. The band is tonight’s.',
  },
  ja: {
    lang: 'English',
    langLabel: '物語を英語に切り替える',
    storyButton: '物語「向こう側」を遊ぶ',
    storyEyebrow: 'または物語を遊ぶ',
    storyNote:
      '送電線が切られるまでの、尾根の五つの夜。毎晩、アグネスが言う割合だけを通す障壁の高さを見つけて、封をする。',
    mode: '向こう側',
    fire: '一発撃つ',
    seal: 'この設定で封をする',
    fireKey: '撃つ',
    sealKey: '封',
    battery: '電池',
    hours: '時間',
    failures: '失敗',
    band: '今夜の幅',
    lastShot: '最後の一発',
    pooled: 'この設定の合計',
    shots: '発',
    h: '時間',
    through: '通過',
    nights: ['半分', '四分の一', '十のうち七', '八つに一つ', '半分、ひとりで'],
    night: (/** @type {number} */ n, /** @type {string} */ name) => `夜 ${n}/5 · ${name}`,
    bandText: (/** @type {number} */ lo, /** @type {number} */ hi) => `向こう側に ${lo}〜${hi} %`,
    shot: (/** @type {number} */ k, /** @type {number} */ n) =>
      n ? `${n} 個中 ${k} 個が通過` : '—',
    pool: (/** @type {number} */ k, /** @type {number} */ n) =>
      n ? `${k} / ${n} = ${((100 * k) / n).toFixed(1)} %` : '今夜はまだ読んでいない',
    hint: (/** @type {number} */ v) => `日誌・去年: V = ${v.toFixed(2)}`,
    agnesOn: 'アグネスが封をもう一度読む',
    agnesOff: '二度読む人はいない',
    line: '送電線',
    lineOn: 'あり',
    lineOff: '切断',
    ruledHigh: '今夜は却下: 通りすぎ',
    ruledLow: '今夜は却下: 通らなさすぎ',
    banners: [
      '',
      '封をした',
      'アグネス「まだだよ」',
      '検査で不合格 · 通りすぎ',
      '検査で不合格 · 通らなさすぎ',
      '電池切れ · 発電機で一時間',
      '電池切れ · 日が当たるまで待つ',
    ],
    goal: 'ダイヤルで障壁の高さを決める。「撃つ」で粒子をひとつずつ壁へ送り、向こう側で見つかるたびに計数器が鳴る。ひとつの設定の割合が今夜の幅に入ったら「封」。幅の外で封をすると検査で不合格になる。',
    hidden: '物語ではソルバの割合は見せない。見えるのは計数器が数えたものだけ。',
    summary: (/** @type {number} */ h, /** @type {number} */ f) =>
      `五つの夜: ${h.toFixed(2)} 時間、失敗 ${f} 回。`,
    restart: 'もう一度遊ぶ',
    sealedSub: (/** @type {number} */ n, /** @type {string} */ name) =>
      `夜 ${n}/5 封をした · ${name}`,
    failedSub: (/** @type {number} */ n) => `失敗 ${n} 回目 · 夜は続く`,
    waitSub: '失敗ではない · 時間がかかる',
    tally: {
      title: '夜で得たもの · 払ったもの',
      nights: '封をした夜',
      shots: '撃った回数',
      hours: '尾根で過ごした時間',
      red: '赤ゲージで撃った回数',
      failures: '確かめの失敗',
    },
    toObservatory: '観測所に戻る',
    chart: '今夜の一発ごと',
    chartNote:
      '点は一発ずつ: 計数器が向こう側で見つけた割合。下の数字はそのときの高さ。帯は今夜の幅。',
  },
};

export const NAMES = {
  en: { agnes: 'Agnes', hop: 'Hop', corvin: 'Corvin (radio)' },
  ja: { agnes: 'アグネス', hop: 'ホップ', corvin: 'コーヴィン(無線)' },
};

// who: 'agnes' | 'hop' | 'corvin' | '' (narration). Lines with `when` show only on that path: 'burned' / 'kept'.
/** @typedef {{ en: string, ja: string }} Words */
/** @typedef {'agnes' | 'hop' | 'corvin' | ''} Who */
/** @typedef {[Who, Words] | [Who, Words, 'burned' | 'kept']} Line */
/**
 * @typedef {object} Scene
 * @property {string} id
 * @property {Words} title
 * @property {boolean} [heavy]
 * @property {Line[]} [lines]
 * @property {Words[][]} [endings]
 * @property {Words[]} [options]
 * @property {Words} [note]
 */
/** @type {Scene[]} */
export const SCENES = [
  {
    id: 'dusk',
    title: { en: 'The last week of the line', ja: '送電線の最後の週' },
    lines: [
      [
        'agnes',
        {
          en: 'The line company cuts us off at dawn after the fifth night. They sent the notice with a ribbon on it.',
          ja: '五晩目の明け方に、電力会社が線を切る。知らせにリボンまでつけてきたよ。',
        },
      ],
      [
        'agnes',
        {
          en: "Five nights, five settings of the Wall. On Friday the institute decides what's worth keeping up here. I mean to give them numbers they can't argue with.",
          ja: '五晩で、壁の設定を五つ。金曜に研究所が、ここで何を残すか決める。文句のつけようのない数字を渡すつもりだ。',
        },
      ],
      [
        'agnes',
        {
          en: "Take my copper counter. It was the first thing I ever built, and it hears more than the dome's old box.",
          ja: 'わたしの銅の計数器を使いな。わたしが最初に作ったもので、ドームの古い箱より耳がいい。',
        },
      ],
      [
        'agnes',
        {
          en: "And bring me every seal. I tap the counter twice and read it again. Odds aren't promises.",
          ja: 'それから、封をする前には必ずわたしに見せること。計数器を二回叩いて、もう一度読む。確率は約束じゃないからね。',
        },
      ],
      ['hop', { en: 'Count. Then seal.', ja: '数える。それから封。' }],
    ],
    note: {
      en: 'Turn the dial. FIRE sends a shot of particles at the Wall; the counter clicks for each one found on the far side. Seal a setting whose share sits inside tonight’s band.',
      ja: 'ダイヤルを回す。「撃つ」で粒子を壁へ送り、向こう側で見つかるたびに計数器が鳴る。割合が今夜の幅に入った設定で封をする。',
    },
    options: [{ en: 'Start the first night', ja: '最初の夜を始める' }],
  },
  {
    id: 'frost',
    title: { en: 'Frost on the counter', ja: '計数器の霜' },
    lines: [
      [
        '',
        {
          en: 'By the end of the first night there is frost inside the dome, on the inside of the glass.',
          ja: '最初の夜が明けるころ、ドームの内側、ガラスの内側に霜がついている。',
        },
      ],
      [
        'agnes',
        {
          en: "Copper drifts when it's this cold. It'll miss particles all through the next two nights.",
          ja: 'この寒さだと銅がずれる。次の二晩、ずっと粒子を取りこぼすよ。',
        },
      ],
      [
        'agnes',
        {
          en: "The stove would warm it. There's nothing left to burn but the logbooks. Forty winters of settings, last year's too.",
          ja: 'ストーブを焚けば温まる。燃やせるものはもう日誌しか残ってない。四十冬ぶんの設定だ。去年のもある。',
        },
      ],
      [
        'agnes',
        {
          en: "You decide, Hop. I can't look at them and choose.",
          ja: 'ホップ、お前が決めな。わたしは見たら選べない。',
        },
      ],
    ],
    options: [
      {
        en: 'Burn the logbooks in the stove (a warm counter for two nights; an hour of stoking each)',
        ja: '日誌をストーブで燃やす(二晩のあいだ計数器が温まる。毎晩一時間の焚きつけ)',
      },
      {
        en: "Keep the logbooks (a cold counter; last year's settings stay on the shelf)",
        ja: '日誌を残す(計数器は冷えたまま。去年の設定は棚に残る)',
      },
    ],
  },
  {
    id: 'radio',
    title: { en: 'The institute on the radio', ja: '無線の研究所' },
    lines: [
      [
        'corvin',
        {
          en: 'Ridge station, Corvin at the institute. Your first two settings came through clean. Clean! The board passed them round the table.',
          ja: '尾根観測所へ、研究所のコーヴィンです。最初の二つの設定、きれいに届きました。きれいですよ! 委員会で回し読みしました。',
        },
      ],
      [
        'corvin',
        {
          en: "There's a battery on the morning truck. And between us, I think they'll keep the dome.",
          ja: '朝のトラックで電池を送ります。ここだけの話、ドームは残ると思いますよ。',
        },
      ],
      [
        'agnes',
        {
          en: 'Did you hear that, Hop? Keep the dome. Put the record on. The one with the scratch. We have earned the scratch.',
          ja: '聞いたかい、ホップ。ドームを残すって。レコードをかけな。傷のあるやつ。あの傷くらいは聞いていい夜だ。',
        },
      ],
      [
        'agnes',
        {
          en: 'And tomorrow we run the heater off the new battery. Warm copper settles quick.',
          ja: '明日の夜は新しい電池でヒーターを回そう。温まった銅は落ち着くのが早い。',
        },
      ],
      [
        'agnes',
        {
          en: 'Good thing we fed the stove. New books start on Friday.',
          ja: 'ストーブに食わせてよかったね。新しい日誌は金曜から始めりゃいい。',
        },
        'burned',
      ],
      [
        'agnes',
        {
          en: "Next year's settings go in the same book as last year's.",
          ja: '来年の設定は、去年と同じ日誌に書こう。',
        },
        'kept',
      ],
    ],
    options: [{ en: 'Fetch the battery', ja: '電池を取りに行く' }],
  },
  {
    id: 'letter',
    title: { en: 'The letter', ja: '手紙' },
    heavy: true,
    lines: [
      [
        '',
        {
          en: 'A letter comes up with the battery. Agnes reads it standing, then sits down to read it again.',
          ja: '電池と一緒に手紙が届く。アグネスは立ったまま読み、座ってもう一度読む。',
        },
      ],
      [
        'agnes',
        {
          en: 'They want the counter. My copper counter. The calibration is its paperwork. It sells better with five clean nights on it.',
          ja: '欲しいのは計数器だ。わたしの銅の計数器。較正はその添え書きさ。きれいな五晩がついていれば高く売れる。',
        },
      ],
      [
        'agnes',
        {
          en: "The dome comes down in spring. From tonight the line company charges the battery halfway, and the line hums at half voltage. The copper will crawl. And you're on their list, Hop. 'Maintenance unit. Not required.'",
          ja: 'ドームは春に取り壊し。今夜から電力会社は電池を半分しか充電しないし、線は半分の電圧でうなるだけだ。銅は這うようにしか落ち着かない。お前も一覧に載ってるよ、ホップ。「保守機。不要」。',
        },
      ],
      [
        'agnes',
        {
          en: "Thirty-one years on this ridge. Calibrate it anyway. I won't hand them a sloppy number.",
          ja: 'この尾根で三十一年だ。それでも較正しな。いい加減な数字を渡すのはごめんだよ。',
        },
      ],
    ],
    options: [{ en: 'Go on to the third night', ja: '三つ目の夜へ' }],
  },
  {
    id: 'fall',
    title: { en: 'Ice on the steps', ja: '階段の氷' },
    heavy: true,
    lines: [
      [
        '',
        {
          en: 'At the end of the fourth night Agnes goes out to read the generator. The steps are ice. You hear it from the dome.',
          ja: '四つ目の夜の終わり、アグネスが発電機を見に外へ出る。階段は凍っている。音はドームまで聞こえる。',
        },
      ],
      [
        '',
        {
          en: 'The ambulance comes up the ridge road at three in the morning. Her hip. She will not come back up; her son’s flat in the town has a lift.',
          ja: '午前三時、救急車が尾根の道を上ってくる。腰だ。もうここへは戻らない。町の息子の部屋にはエレベーターがある。',
        },
      ],
      [
        'agnes',
        {
          en: 'Finish the fifth. Read it twice yourself, you hear me? Tap it twice.',
          ja: '五つ目を終わらせな。二度は自分で読むんだよ、いいね。二回叩くんだ。',
        },
      ],
      [
        'agnes',
        {
          en: "If the battery won't last, the counter's cells will. Or keep it whole and bring it down to me. Just don't seal a lucky guess.",
          ja: '電池がもたないなら、計数器の電池を使えばいい。それとも、まるごと残して下まで持ってきておくれ。どっちでもいい。まぐれ当たりで封だけはするんじゃないよ。',
        },
      ],
    ],
    options: [
      {
        en: 'Keep the counter whole (it hears everything; the battery may not last the night)',
        ja: '計数器をまるごと残す(よく聞こえる。電池は朝までもたないかもしれない)',
      },
      {
        en: "Take the counter's cells for the battery (more charge; the counter hears less)",
        ja: '計数器の電池を抜いて使う(充電が増える。計数器の耳は落ちる)',
      },
    ],
  },
  {
    id: 'dark',
    title: { en: 'The line goes dead', ja: '線が死ぬ' },
    heavy: true,
    lines: [
      [
        '',
        {
          en: 'At dusk the line goes dead. The dome’s lamps go out one at a time, the far ones first.',
          ja: '夕暮れに線が死ぬ。ドームの灯りがひとつずつ消えていく。遠いほうから。',
        },
      ],
      [
        '',
        {
          en: 'The cold has already taken most of the battery. No heater. The copper settles slower than it ever has.',
          ja: '寒さが電池のほとんどをもう持っていった。ヒーターもない。銅はこれまでになく、ゆっくりとしか落ち着かない。',
        },
      ],
      [
        '',
        {
          en: 'There is the battery, and the counter, and nobody to read it twice.',
          ja: '残ったのは電池と計数器だけで、二度読んでくれる人はいない。',
        },
      ],
      ['hop', { en: "Odds aren't promises.", ja: '確率は約束じゃない。' }],
    ],
    options: [{ en: 'Begin the fifth night', ja: '五つ目の夜を始める' }],
  },
  {
    id: 'dawn',
    title: { en: 'Dawn', ja: '夜明け' },
    endings: [
      [
        {
          en: 'The sun comes over the ridge and onto the panels. The fifth seal is in the book.',
          ja: '日が尾根を越えて、パネルに当たる。五つ目の封は日誌に書いてある。',
        },
        {
          en: 'You carry the counter down the ridge road, whole, still warm from the night. It takes the morning.',
          ja: '計数器をまるごと抱えて、尾根の道を下りる。夜の熱がまだ残っている。午前いっぱいかかる。',
        },
        {
          en: "Agnes is at the window of her son's flat. She takes the counter in both hands, taps it twice and listens. It clicks. “Good,” she says. “Now they can have it.”",
          ja: 'アグネスは息子の部屋の窓辺にいる。計数器を両手で受け取り、二回叩いて耳を澄ます。カチリと鳴る。「よし」と彼女は言う。「これで渡せる」',
        },
      ],
      [
        {
          en: 'The sun comes over the ridge. The fifth seal is in the book, read on the counter’s own cells.',
          ja: '日が尾根を越える。五つ目の封は日誌にある。計数器自身の電池で読んだものだ。',
        },
        {
          en: 'The counter lies open on the bench, empty, its copper still bright. It will not click again.',
          ja: '計数器は作業台の上で開いたまま、空っぽで、銅だけがまだ光っている。もう鳴ることはない。',
        },
        {
          en: 'You read the five numbers into the morning radio. In the town Agnes writes them down without a word. Then: “Tap it twice for me.” You tap the empty case twice.',
          ja: '朝の無線で五つの数字を読み上げる。町でアグネスが黙って書き留める。それから「わたしの代わりに二回叩いておくれ」。空の箱を二回叩く。',
        },
      ],
    ],
  },
];
