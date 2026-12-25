Scroll.score = (() => {
  'use strict'
  const cues = Scroll.cues
  // Landscape shots use normalized distance along a rail. The character
  // scenes use the recital clock so gestures and ink survive arbitrary seeks.
  const shots = [
    [0, 9],
    [1, 1, 0, 0.47],
    [5, 11],
    [6, 1, 0.47, 0.61],
    [8, 9],
    [16, 2, 0, 0.94],
    [19, 11],
    [20, 2, 0.94, 1],
    [21, 8, 0.12, 0.33],
    [24, 3, 0.14, 0.68],
    [25, 10],
    [26, 1, 0.34, 0.6],
    [28, 4, 0, 1],
    [30, 5, 0, 0.58],
    [32, 9],
    [34, 11],
    [36, 8, 0.33, 0.58],
    [38, 6, 0, 0.43],
    [39, 10],
    [41, 6, 0.43, 0.58],
    [43, 9],
    [44, 7, 0.04, 0.62],
    [47, 11],
    [50, 10],
    [51, 6, 0.58, 0.76],
    [53, 11],
    [54, 6, 0.76, 1],
    [56, 11],
    [58, 9],
    [59, 11],
    [64, 9],
    [65, 11],
    [67, 8, 0.59, 1],
    [68, 3, 0.04, 0.82],
    [69, 11],
    [70, 9],
    [74, 11],
    [75, 8, 0.36, 0.67],
    [77, 7, 0.12, 1],
  ]
  const headings = {
    0: '洪州秋宴　·　王勃',
    8: '饯宴之主　·　阎都督',
    9: '新州刺史　·　宇文公',
    10: '滕阁秋宴　·　胜友如云',
    11: '滕阁秋宴　·　高朋满座',
    12: '词宗　·　孟学士',
    13: '武库　·　王将军',
    14: '省亲途中　·　王勃',
    15: '躬逢胜饯　·　王勃',
    25: '登阁远眺　·　王勃',
    32: '宴中听乐　·　王勃',
    33: '席间奏乐　·　排箫',
    39: '兴尽悲来　·　王勃',
    40: '遥望长安　·　王勃',
    43: '他乡之客　·　王勃',
    50: '知命自勉　·　王勃',
    58: '一介书生　·　王勃',
    64: '捧袂致意　·　王勃',
    70: '临别赠言　·　王勃',
    71: '登高作赋　·　王勃',
    72: '挥毫作序　·　王勃',
    73: '四韵俱成　·　王勃',
  }
  // Index in the painted silk atlas, followed by the story's title.
  const stories = {
    5: [[0, 1], '陈蕃礼贤'],
    19: [[2], '滕王故阁'],
    34: [[26, 15], '睢园与彭泽'],
    35: [[16, 17], '邺水文才'],
    47: [[3, 4], '功名难遂'],
    48: [[5], '贾谊谪居'],
    49: [[6], '梁鸿避世'],
    56: [[7], '合浦还珠'],
    57: [[8], '穷途之哭'],
    59: [[9], '终军请缨'],
    60: [[10, 11], '投笔乘风'],
    53: [[29], '酌饮贪泉'],
    61: [[23], '遥念家君'],
    62: [[24, 25], '宝树芳邻'],
    63: [[21, 22], '过庭之训'],
    65: [[12, 13], '杨得意荐才'],
    66: [[20, 14], '高山流水'],
    69: [[27, 28], '兰亭与梓泽'],
    74: [[18, 19], '潘江陆海'],
  }
  for (const [cue, [, title]] of Object.entries(stories)) headings[cue] = '典故　·　' + title
  headings[61] = '家君　·　王福畤'
  function passage(t) {
    const i = Math.max(
      0,
      cues.findLastIndex((c) => c.start <= t),
    )
    const progress = (first, last = first + 1) =>
      Math.max(
        0,
        Math.min(
          1,
          (t - cues[first].start) / ((cues[last]?.start ?? cues.at(-1).end + 3) - cues[first].start),
        ),
      )
    return { i, f: progress(i), progress }
  }
  function atTime(t) {
    const n = Math.max(
      0,
      shots.findLastIndex((s) => cues[s[0]].start <= t),
    )
    const [first, id, a, b] = shots[n]
    if (id >= 9) return { id, seconds: t }
    const f = passage(t).progress(first, shots[n + 1]?.[0] ?? cues.length)
    return { id, seconds: 20 * (a + (b - a) * f) }
  }

  return { shots, headings, stories, passage, atTime }
})()
