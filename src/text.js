Scroll.text = (() => {
  'use strict'
  const scenes = [
    // Chapter label, screen heading, first cue, landscape index.
    ['序章', '滕王阁序', null, 0],
    ['洪都', '洪都新府', 0, 1],
    ['秋山', '烟光暮紫', 16, 2],
    ['飞阁', '飞阁流丹', 20, 3],
    ['落霞', '水天一色', 28, 4],
    ['渔舟', '渔舟唱晚', 30, 5],
    ['星河', '天高地迥', 38, 6],
    ['饯别', '临别赠言', 58, 8],
    ['月夜', '滕王阁诗', 75, 7],
  ]
  // 朗读、原文赏读和纸卷共用 cues.js 的正文。第 75 条是附诗篇名。
  const groupStarts = [1, 16, 24, 32, 45, 58, 67, 76]
  const lines = Scroll.cues.map(cue => cue.text)
  const original = groupStarts.slice(0, -1).map((start, i) =>
    lines.slice(start, Math.min(75, groupStarts[i + 1])).join('')
  )
  const poem = lines.slice(76)
  return { scenes, original, poem, groupStarts }
})()
