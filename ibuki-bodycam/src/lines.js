import { lang } from './i18n.js';

// Subtitles for every voice line. Ibuki speaks Japanese (official JP voice), Reed and dispatch speak English.
const WHO = { ibuki: 'Ибуки', reed: 'Рид (вы)', radio: 'Диспетчер', unknown: '??? (снизу)' };

const SUBS = {
  // Ibuki
  i_title: ['Blue Archive! Эхе-хе!', 'ブルーアーカイブ！えへへ！'],
  i_giggle: ['Эхе-хе…', 'えへへ…'],
  i_newyear: ['С Новым годом, сэнсэй!', '明けましておめでとう、先生！'],
  i_relationship_up_2: ['Хе-хе, эхехе… Ибуки так рада! Ибуки будет вести себя ещё лучше!', 'へへ、えへへっ……嬉しい！イブキ、もっといい子になるね！'],
  i_login_1: ['А! Это сэнсэй! С возвращением!', 'あ！先生だ！おかえりなさーい！'],
  i_login_2: ['Ибуки тихонечко ждала! Похвалишь?', 'イブキ、おとなしく待ってたよ！ほめてほめて？'],
  i_lobby_3: ['Эхе-хе, ты хочешь что-то сказать Ибуки?', 'えへへっ、イブキにお話があるの～？'],
  i_cafe_monolog_1: ['Семью один… семь… Семью два… четырнадцать…', 'しちいちが…しち…しちに…じゅうし…'],
  i_cafe_monolog_2: ['Что это за место? Ибуки можно тут всё разведать?', 'なあにここ？イブキ、探検してもいい～？'],
  i_cafe_monolog_3: ['Во что бы поиграть с сэнсэем?..', '先生と何して遊ぼっかなあ……'],
  i_cafe_monolog_4: ['Взрослым такое нравится?.. Хм, непонятно…', '大人ってこういうのが好きなの……？'],
  i_cafe_monolog_5: ['Ибуки скучно одной…', 'イブキ、一人はつまんな～い……'],
  i_battle_retire: ['У-у… я споткнулась.', 'うぅ…、転んじゃった。'],
  i_eventshop_login_1: ['Добро пожаловать, сэнсэй~! Эхе-хе!', 'いらっしゃいませ、先生～！'],
  i_eventshop_login_2: ['Что-то ищешь? Ибуки поможет!', 'なんか探し物～？イブキも手伝ってあげる！'],
  i_eventshop_buy_1: ['Спасибо, что заглянули~! Приходи ещё, сэнсэй!', 'ご利用、ありがとうございました～！また来てね！'],
  i_eventshop_buy_2: ['Это в подарок?.. Неужели… для Ибуки?', 'プレゼント用……？もしかして……イブキに？'],
  i_eventshop_buy_3: ['О! Ибуки тоже такое любит!', 'それ！イブキも好き！'],
  i_exskill_level_1: ['Это Ибуки нарисовала!', 'これ、イブキが描いたんだ！'],
  i_exskill_1: ['Всего-всего, что я люблю~', '好きなもの、い～っぱい～'],
  i_exskill_2: ['Вот так, вот так… та-дам!', 'これを、こうして……じゃーん！'],
  i_season_xmas: ['Ибуки хорошо себя вела… Хочу подарок от Санты…', 'イブキ、ちゃんといい子にしてたよ……！サンタさんからプレゼント、ほしいなあ……'],
  i_lobby_1_2: ['А может, сначала перекусим?.. Да! Ибуки только за!', 'その前に、おやつタイムにしよう……？うん！'],
  i_growup_4: ['Спасибо, сэнсэй! Вот, в благодарность — пудинг Ибуки!', 'はい！お礼にイブキのプリン、あげる！'],
  i_battle_buffed_1: ['Эхе-хе, спасибо~!', 'えへへ、ありがとう～！'],
  i_tactic_defeat_2: ['Это потому, что Ибуки… плохая девочка?', 'イブキが、…悪い子だから？'],
  i_tactic_defeat_1: ['М-м, прости. Ибуки проиграла.', 'うーん、ゴメンね。イブキ負けちゃった。'],
  i_battle_covered_1: ['Тс-с! Я прячусь!', 'しーっ！隠れるね！'],
  i_formation_select: ['Ва! Ты поиграешь с Ибуки?', 'わあ！イブキと遊んでくれるの？'],
  i_tactic_in_1: ['Ну всё, Ибуки начина-ает!', 'イブキ、いっきま～す！'],
  i_battle_in_2: ['Ибуки идё-ёт~!', 'イブキが通るよ～！'],
  i_battle_in_1: ['Вот закончим — и поиграем с сэнсэем!', '終わったら先生と遊ぼーっと！'],
  i_battle_tacticalaction_1: ['Сюда-а~', 'こっち～'],
  i_tactic_victory_2: ['А теперь уже можно поиграть с сэнсэем?', 'もう先生と遊んでいい？'],
  i_tactic_victory_1: ['Смотри-смотри! Ибуки победила~!', 'みてみて！イブキ、勝ったよ～！'],
  i_exweapon_get: [['Ва-а… вааа! Это Ибуки? Правда?', 0], ['…Потому что это Ибуки?..', 7], ['Вау! Сэнсэй! Как здорово! Ибуки будет очень беречь!', 11]],
  i_growup_1: ['Сэнсэй, сэнсэй! Кажется, Ибуки подросла!', '先生、先生！イブキ、背が伸びた気がする！'],

  // Officer Reed (you)
  o_scene: ['Седьмой принял. Отметьте, что я на месте.'],
  o_knock: ['Полиция! Есть кто дома?'],
  o_sensei: ['Сэнсэй? Нет, малышка. Я офицер Рид. Полиция.'],
  o_grownup: ['Дома есть кто-нибудь из взрослых?'],
  o_glass: ['Соседи слышали, как что-то разбилось. Ты не поранилась?'],
  o_inside: ['Можно я зайду? Просто проверю, что все целы.'],
  o_drawing: ['Это коп. С моим номером жетона.'],
  o_santa: ['И что же ты попросила у Санты?'],
  o_nothanks: ['Нет, спасибо, солнышко. Я на службе.'],
  o_onebite: ['Ладно. Только один кусочек.'],
  o_hear: ['Слышишь? Это снизу.'],
  o_backup: ['Диспетчер, седьмой. Свет вырубило. У меня тут ребёнок один, и кто-то зовёт из подвала. Пришлите ещё наряд.'],
  o_locked: ['Заперто.'],
  o_hell: ['Какого чёрта…'],
  o_coming: ['Полиция! Я спускаюсь. Я вас слышу.'],
  o_stay: ['Эй. Держись. Давай снимем эту ленту.'],
  o_badge: ['Твой жетон… Это мой номер.'],
  o_onemore: ['Ладно. Ещё одна игра.'],
  o_haveto: ['Прости, малышка. Мне пора.'],
  o_seniors: ['Диспетчер, найдите мне номер. Её старших. Общество «Пандемониум».'],

  // Victim
  v_help: ['Помогите… кто-нибудь… помогите…'],
  v_counting: ['Не… не дай ей досчитать.'],
  v_pudding: ['Я больше не могу есть пудинг. Она попросила у Санты друга… а ты всё возвращаешься.'],
  v_hide: ['Прячься. Быстро!'],

  // Dispatch
  d_call: ['Седьмой, жалоба на шум: Геенна-лейн, четыреста четырнадцать. Соседи сообщают о детском смехе и звоне стекла. Учтите: взрослых по этому адресу не зарегистрировано.'],
  d_loop: ['Седьмой… по этому адресу у нас уже числится седьмой. Он отмечен на месте с двадцать второго декабря. Прошлого года.'],
  d_year: ['Седьмой? Это ты? Тебя не было в эфире триста шестьдесят пять дней.'],
  d_patch: ['Принято, седьмой. Соединяю.'],
  d_home: ['Седьмой, твой второй наряд только что отзвонился. Говорит, едет домой.'],
};

// English. Ibuki's lines are translations; the rest follow the recorded audio.
const WHO_EN = { ibuki: 'Ibuki', reed: 'Reed (you)', radio: 'Dispatch', unknown: '??? (below)' };

const SUBS_EN = {
  i_title: 'Blue Archive! Ehehe!',
  i_giggle: 'Ehehe…',
  i_newyear: 'Happy New Year, Sensei!',
  i_relationship_up_2: 'Hehe, ehehe… Ibuki’s so happy! Ibuki’s going to be an even better girl!',
  i_login_1: 'Ah! It’s Sensei! Welcome back!',
  i_login_2: 'Ibuki waited nice and quiet! Will you praise me?',
  i_lobby_3: 'Ehehe, do you want to tell Ibuki something?',
  i_cafe_monolog_1: 'Seven ones are… seven… Seven twos are… fourteen…',
  i_cafe_monolog_2: 'What is this place? Can Ibuki go exploring?',
  i_cafe_monolog_3: 'What should I play with Sensei?..',
  i_cafe_monolog_4: 'Do grown-ups really like this kind of thing?..',
  i_cafe_monolog_5: 'It’s boring being all alone…',
  i_battle_retire: 'Ow… I fell down.',
  i_eventshop_login_1: 'Welcome, Sensei~! Ehehe!',
  i_eventshop_login_2: 'Looking for something? Ibuki will help!',
  i_eventshop_buy_1: 'Thank you for stopping by~! Come again!',
  i_eventshop_buy_2: 'Is it a present?.. Could it be… for Ibuki?',
  i_eventshop_buy_3: 'Oh! Ibuki likes that too!',
  i_exskill_level_1: 'Ibuki drew this!',
  i_exskill_1: 'Lots and lots of things I love~',
  i_exskill_2: 'Like this, and like this… ta-da!',
  i_season_xmas: 'Ibuki’s been good… I want a present from Santa…',
  i_lobby_1_2: 'Snack time first?.. Yeah!',
  i_growup_4: 'Here! Ibuki’s pudding, as a thank-you!',
  i_battle_buffed_1: 'Ehehe, thank you~!',
  i_tactic_defeat_2: 'Is it because Ibuki… is a bad girl?',
  i_tactic_defeat_1: 'Mm, sorry. Ibuki lost.',
  i_battle_covered_1: 'Shh! I’m hiding!',
  i_formation_select: 'Wow! You’ll play with Ibuki?',
  i_tactic_in_1: 'Here comes Ibuki!',
  i_battle_in_2: 'Ibuki’s coming through~!',
  i_battle_in_1: 'When this is over, I’ll play with Sensei!',
  i_battle_tacticalaction_1: 'Over here~',
  i_tactic_victory_2: 'Can I play with Sensei now?',
  i_tactic_victory_1: 'Look, look! Ibuki won~!',
  i_exweapon_get: ['Wa… waaah! Is this Ibuki? Really?', '…Because it’s Ibuki?..', 'Wow! Sensei! It’s amazing! Ibuki will treasure it!'],
  i_growup_1: 'Sensei, Sensei! I think Ibuki got taller!',

  o_scene: 'Seven, copy. Show me on scene.',
  o_knock: 'Police Department! Anybody home?',
  o_sensei: 'Sensei? No, kid. I’m Officer Reed. Police.',
  o_grownup: 'Is there a grown-up home with you?',
  o_glass: 'Your neighbors heard something break. Are you hurt?',
  o_inside: 'Mind if I step inside? I just want to make sure nobody’s hurt.',
  o_drawing: 'That’s a cop with my badge number on him.',
  o_santa: 'And what did you ask Santa for?',
  o_nothanks: 'No thanks, sweetheart. I’m on duty.',
  o_onebite: 'Alright, just one bite.',
  o_hear: 'You hear that? That came from downstairs.',
  o_backup: 'Dispatch, Seven. Power’s out. I’ve got a kid alone in here and somebody calling from downstairs. Send me another unit.',
  o_locked: 'It’s locked.',
  o_hell: 'What the hell?',
  o_coming: 'Police! I’m coming down. I hear you.',
  o_stay: 'Hey, stay with me. Let’s get this ribbon off.',
  o_badge: 'Your badge… That’s my number.',
  o_onemore: 'Okay, one more game.',
  o_haveto: 'I’m sorry, kid. I have to go.',
  o_seniors: 'Dispatch, get me a number. Her seniors. The Pandemonium Society.',

  v_help: 'Help… somebody… help me…',
  v_counting: 'Don’t… don’t let her finish counting.',
  v_pudding: 'I can’t eat any more pudding. She asked Santa for a friend… and you just keep coming back.',
  v_hide: 'Hide. Now.',

  d_call: 'Unit 7, respond to a noise complaint at 414 Gehenna Lane. Neighbors report a child laughing and glass breaking. Be advised, we have no adults on record at that address.',
  d_loop: 'Seven… we’re already showing a Unit 7 at that address. He’s been logged on scene since December 22nd of last year.',
  d_year: 'Seven? Is that you? You’ve been off the air for 365 days.',
  d_patch: 'Copy, Seven. Patching you through.',
  d_home: 'Seven, your other unit just checked in. Says he’s going home.',
};

export function whoName(who) {
  return (lang === 'en' ? WHO_EN : WHO)[who] || who;
}

// Same shape as SUBS: [text, japanese] or [[text, atSecond], …].
export function subsFor(id) {
  const base = SUBS[id];
  const en = lang === 'en' && SUBS_EN[id];
  if (!en) return base;
  return Array.isArray(en) ? en.map((t, i) => [t, base[i][1]]) : [en, base[1]];
}

export function speakerOf(id) {
  return { i: 'ibuki', o: 'reed', d: 'radio', v: 'unknown' }[id[0]];
}
