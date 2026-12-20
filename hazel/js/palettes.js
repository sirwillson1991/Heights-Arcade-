/* palettes.js: the colour script. Every painted thing reads its colours from here,
   so a new time of day or season is one more entry, not new art. */
'use strict';
(function (W) {
  W.MOODS = {
    golden: {
      name: 'Golden evening',
      sky: ['#5d5c95', '#8f78a9', '#d39aa2', '#f3b98e', '#ffdca6'],
      sun: { x: .64, y: .33, r: 30, core: '#fff4d6', glow: '#ffc98a', glowA: .55 },
      stars: 0, moon: null,
      haze: '#f1c3a6',
      cloud: { light: '#ffe0bf', mid: '#e5a9ac', dark: '#9c80a8', a: .9 },
      far: { base: '#a796c2', light: '#f6cdbf', shadow: '#8c7fb2', snow: '#fbe5da', snowShade: '#cdb6d4' },
      mid: { base: '#8c7caa', light: '#eab6a8', shadow: '#6e6396', snow: '#f6d9cf', snowShade: '#b79fc4' },
      ruin: { base: '#9e8fb9', light: '#f3cdb9', window: '#6f6598' },
      forestFar: { base: '#6c6b99', light: '#a493b6' },
      valley: { base: '#7b7f8c', meadow: '#a7a273', light: '#e4bf8e', water: '#f7d6b4', waterDark: '#a39cc0', cabin: '#7b5a52', roof: '#5a4152', glow: '#ffd28a' },
      forestNear: { base: '#465e5b', light: '#93986d', dark: '#33464a', trunk: '#4b3b3e' },
      aspen: { leaf: '#c4ad58', light: '#f1d27c', dark: '#7f7f4a', bark: '#e9dfd0', barkDark: '#6d5a55' },
      pine: { base: '#3d554a', light: '#8a9a62', dark: '#273a38', trunk: '#4e3a35' },
      ground: {
        grass: '#6f8748', grassLight: '#c3b86a', grassDark: '#44603d', deep: '#34463a',
        trail: '#d3ab83', trailLight: '#f0cf9f', trailDark: '#a37f63',
        rock: '#a39190', rockLight: '#eec9ad', rockDark: '#6b5d6b', moss: '#869a52',
        flowers: ['#f2a6b6', '#b49ae0', '#ffe08a', '#fff4ea', '#f08c6a']
      },
      stone: { light: '#f0d9cc', base: '#bba9b3', dark: '#857891', deep: '#5e5577', moss: '#8a9b5a' },
      water: { top: '#f3cfb2', mid: '#a7a3c6', deep: '#6d6c9c', glint: '#fff3dc' },
      fg: '#2d3436', fgLight: '#4f5547',
      rim: '#ffd59a', lightDir: 1,
      shadow: 'rgba(58,36,70,0.30)',
      mist: '#f6d6c6', mistA: .6,
      rays: '#ffdca0', raysA: .10,
      particles: 'pollen',
      grade: { color: '#ff9a5a', a: .16 },
      charTint: { color: '#ffb07a', a: .06 },
      fireGlow: .5,
      iso: { top: '#f1e3e3', left: '#cdb7c9', right: '#a898b8', edge: '#fff4e6', void: '#5b4f80', voidDeep: '#231d3a', glow: '#ffe4b0', accent: '#9fcdbb', wall: '#c3b0c8', wallDark: '#9a8ab0' }
    },

    morning: {
      name: 'Misty morning',
      sky: ['#87a8cf', '#a9c2db', '#d6e0e4', '#f2e6d2', '#fbeedc'],
      sun: { x: .24, y: .4, r: 30, core: '#fffbef', glow: '#fff0cf', glowA: .5 },
      stars: 0, moon: null,
      haze: '#e7ece9',
      cloud: { light: '#ffffff', mid: '#dfe6ee', dark: '#a8b6cc', a: .85 },
      far: { base: '#a9b8d2', light: '#eef0ef', shadow: '#8fa0c4', snow: '#ffffff', snowShade: '#cbd6e6' },
      mid: { base: '#8ea2c0', light: '#dfe3df', shadow: '#7186ad', snow: '#fbfbf8', snowShade: '#b5c3da' },
      ruin: { base: '#9fb0cb', light: '#eef0ea', window: '#7487aa' },
      forestFar: { base: '#7489a5', light: '#a5b6c5' },
      valley: { base: '#7d8f93', meadow: '#9cb27a', light: '#e5e6c5', water: '#eef3f2', waterDark: '#9fb3c9', cabin: '#7a5e54', roof: '#4f4f5e', glow: '#ffe1a4' },
      forestNear: { base: '#466457', light: '#9fb48a', dark: '#2f4a44', trunk: '#4c3e3a' },
      aspen: { leaf: '#8fae62', light: '#cfe09a', dark: '#5b7a4a', bark: '#eef0e6', barkDark: '#64605c' },
      pine: { base: '#3c5a4b', light: '#8fac7a', dark: '#28403a', trunk: '#4e3d36' },
      ground: {
        grass: '#6f9050', grassLight: '#b9cf86', grassDark: '#466946', deep: '#334a3d',
        trail: '#c7ad8c', trailLight: '#e8d6b8', trailDark: '#9a8167',
        rock: '#9a9a9c', rockLight: '#e2e4dd', rockDark: '#66687a', moss: '#7fa055',
        flowers: ['#f6b9c9', '#9fb0ef', '#fff1a0', '#ffffff', '#c7a7e8']
      },
      stone: { light: '#eef0ea', base: '#b5bccb', dark: '#8390a8', deep: '#5e6983', moss: '#86a35e' },
      water: { top: '#eef4f2', mid: '#a6bccd', deep: '#6f86a3', glint: '#ffffff' },
      fg: '#26363a', fgLight: '#4b5c55',
      rim: '#fff4dc', lightDir: -1,
      shadow: 'rgba(40,52,78,0.24)',
      mist: '#f4f6f3', mistA: .7,
      rays: '#fff6dc', raysA: .12,
      particles: 'dew',
      grade: { color: '#bcd6ff', a: .10 },
      charTint: { color: '#dfe8ff', a: .05 },
      fireGlow: .35,
      iso: { top: '#eef0ee', left: '#c4ccd8', right: '#a3afc3', edge: '#ffffff', void: '#596c8e', voidDeep: '#1f2a40', glow: '#fff6dc', accent: '#a6d4c0', wall: '#bfc8d6', wallDark: '#95a2b8' }
    },

    autumn: {
      name: 'Autumn afternoon',
      sky: ['#6f94bd', '#9bb6cc', '#d9d4c2', '#f1cf9c', '#f8deb0'],
      sun: { x: .7, y: .36, r: 30, core: '#fff6dc', glow: '#ffdca0', glowA: .45 },
      stars: 0, moon: null,
      haze: '#efd9b9',
      cloud: { light: '#fff6e6', mid: '#ecd6c0', dark: '#a9a3b4', a: .85 },
      far: { base: '#9fa9c6', light: '#f2e3cf', shadow: '#8590b5', snow: '#fff8ee', snowShade: '#c7cadd' },
      mid: { base: '#8a8ea9', light: '#ead1b4', shadow: '#6d7196', snow: '#fbf1e4', snowShade: '#b8b6cc' },
      ruin: { base: '#9b9ab5', light: '#f2dcc0', window: '#6d6d94' },
      forestFar: { base: '#7d7590', light: '#c09a7f' },
      valley: { base: '#8a8270', meadow: '#c2a560', light: '#f0d39a', water: '#f2e2c6', waterDark: '#9fa6c0', cabin: '#7a5446', roof: '#5a3f44', glow: '#ffd08a' },
      forestNear: { base: '#5b5a45', light: '#c8964f', dark: '#3e4038', trunk: '#4b3a33' },
      aspen: { leaf: '#e8a338', light: '#ffd56e', dark: '#b8642c', bark: '#ece2d2', barkDark: '#6a5550' },
      pine: { base: '#435646', light: '#9a9a62', dark: '#2c3d36', trunk: '#4e3a33' },
      ground: {
        grass: '#a08c4c', grassLight: '#e0c070', grassDark: '#6c6a3c', deep: '#4a4432',
        trail: '#cfa47a', trailLight: '#efcd9c', trailDark: '#9c7658',
        rock: '#a39088', rockLight: '#f0d3b2', rockDark: '#6c5c62', moss: '#9a9650',
        flowers: ['#e8743c', '#f3b23e', '#c9422f', '#fff0d8', '#b07ad0']
      },
      stone: { light: '#f2e0cc', base: '#bcaeae', dark: '#857c8e', deep: '#5d5670', moss: '#a39a52' },
      water: { top: '#f4e2c4', mid: '#a9b0c4', deep: '#6e7698', glint: '#fff6e0' },
      fg: '#352f2c', fgLight: '#5c4c3c',
      rim: '#ffe0a8', lightDir: 1,
      shadow: 'rgba(70,46,50,0.28)',
      mist: '#f6e6cc', mistA: .4,
      rays: '#ffe2a6', raysA: .09,
      particles: 'leaves',
      grade: { color: '#ffb060', a: .14 },
      charTint: { color: '#ffc890', a: .05 },
      fireGlow: .45,
      iso: { top: '#f3e7dc', left: '#d3bfb6', right: '#ad9ea8', edge: '#fff6e8', void: '#6b5a7a', voidDeep: '#261d32', glow: '#ffe2a6', accent: '#e8b45a', wall: '#cbb8b4', wallDark: '#a3929e' }
    },

    night: {
      name: 'Blue night',
      sky: ['#121634', '#1e2450', '#2f3568', '#4c4c80', '#76688f'],
      sun: null,
      moon: { x: .7, y: .22, r: 20, core: '#fff8e6', glow: '#b8c4ff', glowA: .35 },
      stars: 170,
      haze: '#5a5880',
      cloud: { light: '#6e6f9e', mid: '#4a4b7a', dark: '#2c2d55', a: .7 },
      far: { base: '#4d5185', light: '#7f86b8', shadow: '#3f4272', snow: '#c7cdf0', snowShade: '#8088bc' },
      mid: { base: '#3d4275', light: '#6a72a8', shadow: '#30345f', snow: '#aeb6e2', snowShade: '#6d75a8' },
      ruin: { base: '#45497c', light: '#7a80b6', window: '#ffcf80' },
      forestFar: { base: '#2e3360', light: '#4b5288' },
      valley: { base: '#34395f', meadow: '#3f4c62', light: '#6a76a0', water: '#8f9ad0', waterDark: '#3b4170', cabin: '#3a3148', roof: '#2c2740', glow: '#ffc66e' },
      forestNear: { base: '#222a45', light: '#3e4f6c', dark: '#181d35', trunk: '#241f30' },
      aspen: { leaf: '#2f4458', light: '#55708a', dark: '#1e2c40', bark: '#a9adc4', barkDark: '#3d3d55' },
      pine: { base: '#1f2d40', light: '#3f5a72', dark: '#141c2e', trunk: '#231d2a' },
      ground: {
        grass: '#2e4150', grassLight: '#557089', grassDark: '#1f2e3e', deep: '#161f2c',
        trail: '#6c6a86', trailLight: '#9796b4', trailDark: '#4c4a64',
        rock: '#55587a', rockLight: '#9ba3cf', rockDark: '#33344f', moss: '#3d5560',
        flowers: ['#c9c0ff', '#9fb6ff', '#fff2c0', '#ffffff', '#e0a8d8']
      },
      stone: { light: '#a8b0dc', base: '#6c7099', dark: '#474b72', deep: '#2f3152', moss: '#465e66' },
      water: { top: '#8f9ad0', mid: '#4d5588', deep: '#2b2f58', glint: '#e8ecff' },
      fg: '#0f1424', fgLight: '#232c40',
      rim: '#aebfff', lightDir: 1,
      shadow: 'rgba(8,10,30,0.4)',
      mist: '#5d628f', mistA: .45,
      rays: '#b8c6ff', raysA: .05,
      particles: 'fireflies',
      grade: { color: '#3a4cff', a: .14 },
      charTint: { color: '#4a5aa8', a: .34 },
      fireGlow: 1,
      iso: { top: '#9aa0cf', left: '#6e72a3', right: '#545889', edge: '#c8d0ff', void: '#2c2f5a', voidDeep: '#0b0d1e', glow: '#ffd890', accent: '#88c8b8', wall: '#62669a', wallDark: '#474b7a' }
    }
  };

  /* The wanderer: an illustrated take on Chris. Jacket colour is swappable in the Studio. */
  W.OUTFITS = {
    rust: { name: 'Trail hoodie', jacket: '#7d3b2d', jacketLight: '#a6573d', jacketDark: '#56271f' },
    pine: { name: 'Pine jacket', jacket: '#3f5c48', jacketLight: '#5f7f5c', jacketDark: '#2a3f33' },
    blue: { name: 'Blue flannel', jacket: '#4b5d7e', jacketLight: '#6b7fa0', jacketDark: '#33405a', check: true }
  };
  W.MAN = {
    skin: '#eab48e', skinShade: '#c98a6c', blush: '#e5877a',
    beard: '#b5532c', beardLight: '#dd8045', beardDark: '#843a20',
    beanie: '#363b4a', beanieLight: '#535a6c', beanieDark: '#262a36',
    pants: '#595851', pantsLight: '#77756b', pantsDark: '#403f3b',
    boot: '#714a2d', bootLight: '#9a6a42', bootDark: '#45301f', sole: '#2e2420',
    pack: '#cf3e2e', packLight: '#ee6b4d', packDark: '#922a20', strap: '#a7845c', bottle: '#8ea0a4',
    eye: '#2a1f1c', mug: '#e8ddc8'
  };
  W.DOGC = {
    coat: '#d8a25c', light: '#f2cc8a', shade: '#b27c40', dark: '#8c5c30',
    nose: '#3a2a24', eye: '#2a1d17', tongue: '#e27a78', mouth: '#5a3328',
    collar: '#2f4c43', tag: '#e2b74e'
  };

  /* Tint a character colour set toward the scene light */
  W.tintSet = function (set, tint) {
    const out = {};
    for (const k in set) out[k] = typeof set[k] === 'string' && set[k][0] === '#' ? W.mix(set[k], tint.color, tint.a) : set[k];
    return out;
  };
})(WW);
