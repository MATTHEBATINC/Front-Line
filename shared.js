'use strict';
// Shared by server (require) and browser (<script>). Pure data + math, no THREE.
(function (X) {
  const ZN = 62, GN = ZN * 2, TW = ZN + 6, TN2 = TW * 2;

  // wx: 0 none, 1 snow, 2 rain, 3 dust. br:1 = Battle Royale mode (one life, shrinking storm, loot)
  const MP=[
{n:'Depot',sky:0x9db3c7,zn:0x4a86c8,nf:[15,115],g:0x59664f,gl:0x3d4a38,w:0x6b7078,li:1,p:[0x8a6a43,0x4f6b7a,0x7a5a5a,0x6a7a4f],k:40,a:[2,3,1.4,2.6],tr:[36,0x2f5a34],bl:[[-40,-34,20,14,9,0x7a7468,7],[38,-40,16,16,8,0x6e6a63,13],[-44,24,16,18,9,0x8a7d6a,11],[2,-26,14,12,8,0x777a80,7],[30,24,18,14,9,0x80786c,14],[-16,8,12,12,7,0x6f7378,15]]},
{n:'Dust',sky:0xe3b97e,zn:0x7aa0c8,nf:[30,150],g:0xc9a36a,gl:0xb08d57,w:0x9a7a4d,li:1,p:[0xa8794a,0x8f6a43,0xb58a55],k:26,a:[3,4,3,4],lw:1,tr:[16,0x8a7a45],wx:3,bl:[[-44,-38,18,16,8,0xb08d57,7],[44,-12,18,14,8,0xa8794a,13],[-40,34,16,14,7,0x9a7a4d,14],[14,-40,14,14,7,0xb59a62,11],[26,34,16,12,7,0xa88b58,7]]},
{n:'Midnight',sky:0x0b1020,zn:0x02040c,nf:[8,75],g:0x3a3f4a,gl:0x4a5262,w:0x4a5060,li:.85,p:[0x56688a,0x6a5880,0x3f6b6b],k:24,a:[1.5,2,1,1.2],wx:2,city:1},
{n:'Frostbite',sky:0xcfe0ee,zn:0x8fb4d6,nf:[12,85],g:0xeef3f7,gl:0xbfd0de,w:0x8fa3b5,li:.95,p:[0x7e93a8,0x5d7186,0x9db0c2,0x6d8b9a],k:56,a:[1.5,1.5,3,3],tr:[44,0xdfe9f2],wx:1,bl:[[-36,-40,16,16,7,0x9db0c2,7],[38,30,16,14,7,0x8fa3b5,14],[-40,20,14,14,7,0x9ab0c4,11],[10,-36,14,14,7,0x8da4b8,13],[-6,26,12,12,7,0xa3b6c8,7]]},
{n:'Harbor',sky:0x9ec4d4,zn:0x4a7fa8,nf:[18,130],g:0x74787c,gl:0x5c6064,w:0x555c64,li:1,p:[0xc04030,0x3060a0,0xd0a030,0x308050],k:30,a:[1.4,1.2,1.2,1],ct:26,bl:[[-40,-36,20,14,8,0x6a737a,7],[40,34,18,14,8,0x73706a,13],[-36,30,16,14,7,0x6a6f75,11],[34,-30,14,14,7,0x707880,14]]},
{n:'Ridge',sky:0x9fb4a8,zn:0x5f86a6,nf:[14,95],g:0x66784f,gl:0x4f5f3e,w:0x6c6a60,li:.95,p:[0x7a6a55,0x5a6a5a,0x86765e],k:26,a:[2,3,1.6,2.6],tr:[70,0x2a4a2c],wx:2,bl:[[-38,-34,18,14,8,0x7a7468,7],[36,30,16,14,8,0x6e6a63,13],[-8,-30,14,12,7,0x777a80,11]]},
{n:'Mesa',sky:0xf2a96e,zn:0x6d8ab8,nf:[26,135],g:0xb87a50,gl:0xa06840,w:0x8a5a3c,li:1,p:[0x9a6a48,0x80563a,0xb07850],k:30,a:[3,4,2,3.4],lw:1,tr:[10,0x8a7a45],wx:3,bl:[[-42,-36,18,16,8,0xa06840,7],[42,-10,18,14,8,0x9a6a48,13],[-38,34,16,14,7,0x8a5a3c,14],[16,-38,14,14,7,0xb07850,11]]},
{n:'Marsh',sky:0x8fa593,zn:0x5f7f6c,nf:[7,68],g:0x4b5c3b,gl:0x3b4a2f,w:0x5c5c4a,li:.85,p:[0x6a6a50,0x55604a,0x7a735a],k:34,a:[1.6,2.4,1.4,2.2],tr:[48,0x24402a],wx:2,bl:[[-40,32,16,14,7,0x6a6a58,7],[34,-36,16,14,7,0x626250,14],[2,30,12,12,7,0x70705c,11]]},
{n:'Quarry',sky:0xb9c2c9,zn:0x7f93a6,nf:[18,110],g:0x8a8a84,gl:0x70706a,w:0x6a6a66,li:.95,p:[0x7d7d78,0x66665f,0x8f8c84],k:36,a:[2.4,3,1.6,3],lw:1,tr:[8,0x4a5a3a],wx:0,bl:[[-40,-34,18,14,8,0x77776f,7],[40,28,16,14,8,0x6e6e68,13],[0,36,14,12,7,0x82827a,11]]},
{n:'Meadow',sky:0xa8d4f0,zn:0x5fa0e0,nf:[30,150],g:0x6d9a4a,gl:0x5a8a3c,w:0x9a8f7a,li:1.05,p:[0x9a8a6a,0x8a9a7a,0xa89a82],k:22,a:[1.8,2.4,1.2,2],tr:[50,0x3a7a38],wx:0,bl:[[-38,-34,18,14,7,0x9a8f7a,7],[36,30,16,14,7,0x8f8a7a,13]]},
{n:'Twilight',sky:0x4a3a6a,zn:0x1a1f3a,nf:[10,80],g:0x3e4a3a,gl:0x2e3a2e,w:0x4a4a52,li:.75,p:[0x4a4a58,0x3e4652,0x55505e],k:30,a:[2,3,1.6,2.6],tr:[56,0x1a3a2a],wx:0,bl:[[-40,-34,18,14,8,0x4a4a58,7],[38,30,16,14,8,0x3e4652,13],[-6,32,14,12,7,0x55505e,11]]},
{n:'Ashfall',sky:0x5a3a30,zn:0x2a1a1a,nf:[14,100],g:0x3a3430,gl:0x2a2420,w:0x4a3a34,li:.85,p:[0x5a4038,0x4a342e,0x6a4a3c],k:34,a:[2.4,3,1.6,3],lw:1,tr:[6,0x2a2420],wx:3,bl:[[-42,-36,18,16,8,0x4a3a34,7],[42,-12,18,14,8,0x5a4038,13],[-36,34,16,14,7,0x4a342e,14],[14,-40,14,14,7,0x6a4a3c,11]]},
{n:'Glacier',sky:0x9fc4e8,zn:0x4a78b0,nf:[10,80],g:0xdfeaf4,gl:0xb0c8de,w:0x7f97ae,li:.9,p:[0x6f88a2,0x8aa4bd,0x5d7691],k:44,a:[1.6,2.4,2.4,3],tr:[30,0xdfe9f2],wx:1,bl:[[-38,-34,16,14,7,0x8aa4bd,7],[36,30,16,14,7,0x7f97ae,13],[4,-38,14,12,7,0x6f88a2,11]]},
{n:'Battle Royale',sky:0xa8c8e0,zn:0x5f8fd0,nf:[26,140],g:0x5f8a46,gl:0x4e7a38,w:0x8a7f6c,li:1,p:[0x8a7a62,0x7a8a6a,0x9a8a72],k:30,a:[2,3,1.4,2.4],tr:[44,0x2f6a34],wx:0,br:1,bl:[[-42,-36,18,14,8,0x8a7a62,7],[44,-30,16,14,8,0x7a8a6a,13],[-40,30,16,14,7,0x9a8a72,11],[38,34,18,14,7,0x8a7f6c,14],[0,-8,14,12,7,0x7a7a72,7],[-8,40,12,12,7,0x85796a,13]]},
{ n: 'Jungle', sky: 0x7fa88a, zn: 0x3f7a58, nf: [10, 70], g: 0x3f5a34, gl: 0x2d4328, w: 0x3b4a36, li: .8, p: [0x5a4a38, 0x46603f, 0x6a5a45], k: 22, a: [2, 2.5, 1.4, 2], tr: [90, 0x2a5a2e], wx: 2, hl: 1.3, bl: [[-38, -34, 16, 14, 8, 0x5a5448, 7], [36, 30, 16, 14, 8, 0x55503f, 13], [-30, 30, 14, 14, 7, 0x4f4a3c, 11]] }
,
// ---- v62 maps (hand-placed structures use the m.st list, see genMap) ----
{n:'Neon Strip',sky:0x140a26,zn:0x05030c,nf:[9,82],g:0x25232d,gl:0x35323f,w:0x3a3350,li:.85,p:[0xff3ad0,0x3ad0ff,0xffd23a,0x7a3aff],k:14,a:[2,2.2,1.2,1.4],hl:0,
 st:[['bld',-38,-30,20,14,9,0x4a2a60,3],['bld',38,-30,20,14,9,0x2a3a68,3],['bld',-38,30,20,14,9,0x683058,3],['bld',38,30,20,14,9,0x30506a,3],['pyr',0,-4,14,5,0xd8b04a],['tw',-12,-18,1.4,8,0xff3ad0],['tw',12,18,1.4,8,0x3ad0ff],['tw',12,-18,1.4,8,0xffd23a],['tw',-12,18,1.4,8,0x7a3aff],['b',0,26,10,3,1.2,0x3ad0ff]]},
{n:'Sahara',sky:0xf0c98a,zn:0x6a9ad0,nf:[34,165],g:0xd9b878,gl:0xc4a468,w:0xb89a5a,li:1.1,p:[0xc9a46a,0xb08a50,0xd0b070],k:16,a:[2,3,1.2,2],tr:[12,0x4f7a3a],wx:3,hl:2.2,
 st:[['pyr',-26,-18,18,7,0xc9a46a],['pyr',28,16,14,6,0xb89a5a],['pyr',2,-36,10,4,0xd0b070],['tw',2,2,2.2,12,0xb89a5a],['row',-32,16,6,0,6,1.4,1.4,5,0xc9a46a],['bld',34,-26,12,10,5,0xb08a50,5]]},
{n:'Volcano',sky:0x3a1a14,zn:0x120806,nf:[12,95],g:0x2a2220,gl:0x1a1412,w:0x1a1412,li:.8,p:[0x3a2a24,0x4a2a20,0x5a3a2a],k:22,a:[2,3,1.6,3],wx:3,hl:1.8,
 st:[['pyr',0,-4,22,8,0x2a1e1a],['tw',-26,-24,3,11,0x1a1412],['tw',28,-16,3,12,0x1a1412],['tw',-30,20,3,10,0x1a1412],['tw',24,26,3,13,0x1a1412],['bld',-38,2,12,10,5,0x4a4a52,12],['bld',40,8,12,10,5,0x4a4a52,4]]},
{n:'Orbital',sky:0x01040a,zn:0x01040a,nf:[22,150],g:0x4a5260,gl:0x3a4250,w:0x6a7280,li:.95,p:[0x8a929e,0x6a7a9a,0xaab4c4],k:20,a:[2.4,3,1.4,2.6],hl:0,
 st:[['b',0,0,12,12,3,0x6a7a9a],['bld',-36,-26,16,12,6,0x8a929e,3],['bld',36,26,16,12,6,0x8a929e,3],['b',-34,6,3,24,1,0x2a4a8a],['b',34,-6,3,24,1,0x2a4a8a],['row',-16,-30,8,0,5,2,2,3,0x8a929e],['tw',0,24,3,10,0xaab4c4]]},
{n:'Foundry',sky:0x6b5a4a,zn:0x2a2520,nf:[12,92],g:0x4a4540,gl:0x35302c,w:0x5a5048,li:.9,p:[0x8a5a3a,0x5a6a74,0x7a4a3a],k:20,a:[2,2.6,1.6,2.4],hl:0,
 st:[['b',0,-8,14,14,9,0x6a4a3a],['tw',-30,-28,3,16,0x5a5048],['tw',-22,-28,3,18,0x5a5048],['tw',-14,-28,3,15,0x5a5048],['bld',-38,18,18,14,8,0x5a5048,3],['bld',38,16,18,14,8,0x6a5a4c,3],['row',-10,24,10,0,3,6,3,2.6,0x8a5a3a],['b',28,-26,16,4,1.5,0xd8602a]]},
{n:'Canyon',sky:0xe8a070,zn:0x5a78b0,nf:[28,140],g:0xb0683e,gl:0x985830,w:0x8a4e30,li:1,p:[0x9a5a38,0x7a4a2e,0xb07048],k:18,a:[3,4,2.4,3.6],tr:[10,0x7a6a3a],wx:3,hl:1.2,
 st:[['b',-34,-14,28,6,8,0x8a4e30],['b',34,14,28,6,8,0x8a4e30],['b',-40,22,14,8,6,0x9a5a38],['b',40,-22,14,8,6,0x9a5a38],['b',0,-28,10,8,7,0x7a4a2e],['b',0,28,10,8,7,0x7a4a2e],['row',-14,4,7,0,5,3,3,2.2,0x9a5a38]]},
{n:'Arctic Base',sky:0xb8d0e0,zn:0x5a88b8,nf:[10,90],g:0xe4edf4,gl:0xc4d4e2,w:0x6a7a88,li:.95,p:[0x5a6a7a,0x7a8a98,0x4a5a6a],k:24,a:[1.5,1.6,2.8,3],tr:[14,0xdfe9f2],wx:1,
 st:[['bld',-30,-24,14,12,6,0x6a7a88,3],['bld',-14,-24,12,12,6,0x7a8a98,3],['bld',30,24,14,12,6,0x6a7a88,3],['bld',14,24,12,12,6,0x7a8a98,3],['tw',0,0,2,12,0x4a5a6a],['b',-30,22,10,10,.8,0xd8b04a],['row',20,-20,0,6,4,3,3,2.4,0xc84a2a]]},
{n:'Neon City',sky:0x120a24,zn:0x04010c,nf:[8,80],g:0x2a2a38,gl:0x3a3a4e,w:0x3a3a52,li:.9,p:[0xd02a8a,0x2ad0c8,0x7a3ad0],k:22,a:[1.2,1.6,.9,1.2],wx:2,city:1},
{n:'Savanna',sky:0xf4d9a0,zn:0x7ab0d8,nf:[40,165],g:0xb59a55,gl:0x9c8444,w:0x9a7f55,li:1.1,p:[0xa8895a,0x927650,0xb89a68],k:14,a:[1.4,2,1.2,1.8],tr:[26,0x6a7a30],hl:1.3,
 st:[['b',-24,-10,10,8,4,0x8a7a5a],['b',-18,-6,6,6,6,0x8a7a5a],['b',26,12,10,8,4,0x8a7a5a],['b',20,8,6,6,5,0x8a7a5a],['tw',0,-26,3,7,0x6a5a3a],['tw',-6,22,3,7,0x6a5a3a],['bld',-40,30,12,10,3.5,0xa8895a,3],['bld',40,-28,12,10,3.5,0x927650,3]]},
{n:'Airfield',sky:0xa9cbe6,zn:0x5a90d0,nf:[30,150],g:0x6f8a56,gl:0x5f7a46,w:0x7a8088,li:1.05,p:[0x7a8088,0x6a7078,0x8a9098],k:12,a:[2,2.6,1.2,1.8],tr:[16,0x3a6a34],hl:.6,
 st:[['bld',-38,-22,22,16,8,0x7a8088,9],['bld',38,22,22,16,8,0x7a8088,6],['tw',0,0,4,14,0x8a9098],['row',-24,22,6,0,5,2.4,6,1.8,0x6a7078],['b',26,-24,8,4,1.5,0xc0c8d0],['b',-12,-2,10,2,1.2,0x9aa0a8]]},
{n:'Old Town',sky:0xbcd0e0,zn:0x6a9ad0,nf:[22,120],g:0x8a8466,gl:0x78724e,w:0x9a8a70,li:1,p:[0xb09a78,0x9a8466,0xc0a888],k:20,a:[2,2.4,1.4,2],tr:[18,0x4a6a34],hl:2.4,
 bl:[[-36,-30,14,12,6,0xb09a78,3],[-18,-34,12,10,6,0x9a8466,3],[18,-34,12,10,6,0xc0a888,3],[36,-30,14,12,6,0xb09a78,3],[-36,26,14,12,6,0xc0a888,3],[-18,30,12,10,6,0x9a8466,3],[18,30,12,10,6,0xb09a78,3],[36,26,14,12,6,0x9a8466,3],[0,0,14,12,7,0xc0a888,15]],
 st:[['tw',0,-14,3,12,0xb09a78]]},
{n:'Citadel',sky:0xa8bcd0,zn:0x5a88c0,nf:[20,120],g:0x6a8a4a,gl:0x5a7a3a,w:0x8a8a84,li:1,p:[0x8a8a84,0x7a7a74,0x9a9a94],k:12,a:[2,2.4,1.2,1.8],tr:[18,0x2f6a34],hl:.8,
 st:[['ring',0,0,40,40,2.4,7,0x8a8a84,15],['bld',0,0,12,12,10,0x7a7a74,15],['tw',-20,-20,5,11,0x8a8a84],['tw',20,-20,5,11,0x8a8a84],['tw',-20,20,5,11,0x8a8a84],['tw',20,20,5,11,0x8a8a84],['bld',-42,-30,12,10,5,0x9a9a94,3],['bld',42,30,12,10,5,0x9a9a94,3]]},
{n:'Maple Court',sky:0xc0d4e8,zn:0x6a9ad0,nf:[26,130],g:0x7a8f4c,gl:0x6a7f3c,w:0xa09a8a,li:1,p:[0xb8a890,0xa89880,0xc4b49c],k:12,a:[1.6,2,1,1.6],tr:[34,0xb85a1c],hl:.8,
 bl:[[-40,-30,12,10,5,0xb8a890,2],[-20,-30,12,10,5,0xa89880,2],[20,-30,12,10,5,0xc4b49c,2],[40,-30,12,10,5,0xb8a890,2],[-40,30,12,10,5,0xa89880,1],[-20,30,12,10,5,0xc4b49c,1],[20,30,12,10,5,0xb8a890,1],[40,30,12,10,5,0xa89880,1]],
 st:[['bld',0,0,22,16,6,0xb8a890,15]]},
{n:'Sakura Shrine',sky:0xf0d4dc,zn:0x8aaae0,nf:[24,125],g:0x8ab070,gl:0x7aa060,w:0x9a6a58,li:1.05,p:[0x9a6a58,0xb08070,0x8a5a4a],k:12,a:[1.4,1.8,1.1,1.6],tr:[30,0xf2a8c0],hl:.9,
 st:[['bld',0,-10,18,12,6,0x9a4a3a,3],['pyr',-30,8,8,3,0x9a5a4a],['row',-2.5,26,5,0,2,1,1,4,0xc0392b],['row',-2.5,36,5,0,2,1,1,4,0xc0392b],['b',24,16,8,8,1,0x7a7a74],['b',-24,-26,6,6,1.2,0x7a7a74]]},
{n:'Refinery',sky:0x8fa0a8,zn:0x4a6a88,nf:[14,100],g:0x6a6a62,gl:0x5a5a52,w:0x7a7a74,li:.9,p:[0x8a8a84,0x6a7a84,0x9a6a4a],k:16,a:[2,2.6,1.4,2.2],hl:0,
 st:[['b',-30,-26,10,10,8,0x9aa4aa],['b',-14,-26,10,10,8,0x9aa4aa],['b',14,-26,10,10,8,0x9aa4aa],['b',30,-26,10,10,8,0x9aa4aa],['b',-24,26,10,10,6,0xb0b8bc],['b',24,26,10,10,6,0xb0b8bc],['tw',0,0,2.4,18,0x9a6a4a],['b',0,-12,40,1.2,2.4,0x6a7a84],['b',0,12,40,1.2,2.4,0x6a7a84]]},
{n:'Ground Zero',sky:0x7a7268,zn:0x3a3a3c,nf:[10,85],g:0x55504a,gl:0x45403a,w:0x5a554e,li:.8,p:[0x6a645a,0x5a554e,0x7a746a],k:30,a:[1.6,2.6,.9,2],wx:3,hl:.7,
 bl:[[-34,-30,16,14,7,0x6a645a,15],[34,-30,16,14,5,0x5a554e,9],[-34,28,16,14,6,0x7a746a,10],[34,28,16,14,7,0x6a645a,6],[0,-2,14,14,5,0x5a554e,5]],
 st:[['row',-22,-10,4,2,6,3,2,1.4,0x7a746a],['b',12,18,6,6,2,0x3a3a3c]]},
{n:'Rail Yard',sky:0x6a7480,zn:0x3a4450,nf:[10,80],g:0x5a5a58,gl:0x4a4a48,w:0x5a5a5e,li:.8,p:[0x7a3a2a,0x3a5a7a,0x6a6a4a],k:10,a:[2,2.4,1.4,2],wx:2,hl:0,
 st:[['b',-22,-22,36,3,3.2,0x7a3a2a],['b',22,-22,36,3,3.2,0x3a5a7a],['b',-22,0,36,3,3.2,0x6a6a4a],['b',22,0,36,3,3.2,0x7a3a2a],['b',-22,22,36,3,3.2,0x3a5a7a],['b',22,22,36,3,3.2,0x6a6a4a],['bld',-50,-38,10,8,5,0x5a5a5e,2],['bld',50,38,10,8,5,0x5a5a5e,2]]},
{n:'Shellfield',sky:0x8a8470,zn:0x4a5a6a,nf:[10,78],g:0x6a5a3e,gl:0x5a4a2e,w:0x6a5a3e,li:.85,p:[0x7a6a4a,0x6a5a3e,0x8a7a58],k:30,a:[1.6,2,.6,.8],wx:2,hl:1.4,
 st:[['row',-36,-18,6,0,12,3,1,1.3,0x7a6a4a],['row',-33,-10,6,0,11,3,1,1.3,0x7a6a4a],['row',-36,10,6,0,12,3,1,1.3,0x7a6a4a],['row',-33,18,6,0,11,3,1,1.3,0x7a6a4a]]},
{n:'Stadium',sky:0x9ec4e8,zn:0x5a90d8,nf:[30,150],g:0x5a8a46,gl:0x4a7a38,w:0x9a9a9a,li:1.1,p:[0x9a9a9a,0x8a8a8a,0xb0b0b0],k:14,a:[1.6,2,.9,1.2],hl:0,
 st:[['stand',-36,0,14,44,5,0x8a8a92,-1],['stand',36,0,14,44,5,0x8a8a92,1],['tw',-20,-34,2,13,0x9a9a9a],['tw',20,34,2,13,0x9a9a9a],['tw',-20,34,2,13,0x9a9a9a],['tw',20,-34,2,13,0x9a9a9a],['b',0,-18,12,1.5,1.2,0xc0c0c0],['b',0,18,12,1.5,1.2,0xc0c0c0]]},
{n:'Carnival',sky:0x2a1a4a,zn:0x0a0618,nf:[12,95],g:0x3a3a30,gl:0x2a2a20,w:0x4a3a5a,li:.85,p:[0xff5a5a,0xffd23a,0x5ad0ff,0xa05aff],k:20,a:[1.6,2,1.1,1.6],hl:0,
 st:[['tw',0,0,3,16,0xffd23a],['b',-24,-14,8,8,1.2,0xff5a5a],['tw',-24,-14,1.2,5,0xffd23a],['row',-30,22,8,0,4,4,3,2.6,0xff5a5a],['row',-30,-34,8,0,4,4,3,2.6,0x5ad0ff],['ring',26,0,16,16,.8,1.2,0xa05aff,15]]}
];

  // m mag, r reserve, cd fire delay, d dmg, h headshot dmg, s spread, p pellets, x explosion radius
  const W=[
{n:'Rifle',m:30,r:120,cd:.095,d:34,h:100,s:.009,rl:1.5,z:55,k:1,v:.55,f:2600,fz:-.53,c:0x22262b,pt:[[.07,.1,.45,0,0,0],[.03,.03,.3,0,.02,-.35],[.05,.14,.07,0,-.1,.05],[.06,.1,.18,0,-.02,.3]]},
{n:'SMG',m:40,r:200,cd:.06,d:20,h:50,s:.016,rl:1.3,z:60,k:.7,v:.4,f:3200,fz:-.34,c:0x2d3140,pt:[[.07,.1,.3,0,0,0],[.03,.03,.14,0,.02,-.22],[.04,.2,.05,0,-.13,.02],[.05,.08,.12,0,-.02,.2]]},
{n:'Shotgun',m:8,r:32,cd:.75,d:16,h:40,s:.05,p:8,rl:2.2,z:65,k:5,v:.9,f:1200,fz:-.7,c:0x4a3322,pt:[[.08,.09,.35,0,0,0],[.035,.035,.55,0,.03,-.4],[.05,.06,.3,0,-.04,-.2],[.06,.1,.3,0,-.03,.3]]},
{n:'Sniper',m:5,r:25,cd:1.1,d:150,h:300,s:.002,rl:2.4,z:16,k:8,v:.8,f:1800,fz:-.9,c:0x1f2e25,pt:[[.06,.09,.55,0,0,0],[.025,.025,.6,0,.02,-.55],[.04,.05,.18,0,.09,-.05],[.06,.1,.25,0,-.03,.35]]},
{n:'Pistol',m:12,r:96,cd:.17,d:28,h:80,s:.007,rl:1,z:70,k:1.5,v:.35,f:3000,fz:-.2,c:0x30343b,pt:[[.05,.07,.24,0,.02,0],[.04,.11,.06,0,-.07,.07]]},
{n:'LMG',m:100,r:200,cd:.075,d:26,h:65,s:.02,rl:3.2,z:62,k:.8,v:.6,f:2200,fz:-.7,c:0x2f3a2c,pt:[[.09,.12,.5,0,0,0],[.035,.035,.4,0,.03,-.45],[.12,.12,.14,0,-.11,0],[.06,.1,.2,0,-.02,.35]]},
{n:'Magnum',m:6,r:36,cd:.5,d:85,h:200,s:.004,rl:2,z:50,k:5,v:.7,f:1600,fz:-.42,c:0x6b6f75,pt:[[.05,.08,.2,0,.01,0],[.03,.03,.3,0,.02,-.22],[.045,.12,.07,0,-.08,.1]]},
{n:'Rocket',m:1,r:8,cd:1.3,d:130,h:130,s:.004,x:5,rl:2.4,z:60,k:6,v:1,f:700,fz:-.55,c:0x3b4a2f,pt:[[.1,.1,.7,0,.02,0],[.14,.14,.12,0,.02,-.4],[.04,.12,.06,0,-.08,.05]]},
{n:'Minigun',m:200,r:400,cd:.04,d:15,h:40,s:.03,rl:4.5,z:65,k:.5,v:.4,f:2400,fz:-.62,c:0x3a3f44,pt:[[.1,.12,.5,0,0,0],[.1,.1,.3,0,.01,-.4],[.04,.12,.06,0,-.1,.1]]},
{n:'DMR',m:15,r:75,cd:.28,d:55,h:150,s:.004,rl:1.8,z:30,k:2.5,v:.6,f:2000,fz:-.62,c:0x2a3326,pt:[[.06,.09,.5,0,0,0],[.025,.025,.4,0,.02,-.45],[.04,.05,.2,0,.08,-.05],[.06,.1,.2,0,-.02,.33]]},
{n:'Laser',m:40,r:160,cd:.12,d:24,h:70,s:.002,rl:2.2,z:55,k:.2,v:.3,f:6500,fz:-.5,c:0x2e5a8a,pt:[[.07,.1,.4,0,0,0],[.03,.03,.25,0,.02,-.32],[.05,.13,.06,0,-.1,.04],[.06,.1,.16,0,-.02,.26]]},
{n:'Auto-shotgun',m:12,r:60,cd:.25,d:10,h:25,s:.05,p:6,rl:2.6,z:65,k:2,v:.8,f:1300,fz:-.6,c:0x5a3a2a,pt:[[.08,.1,.45,0,0,0],[.04,.04,.4,0,.03,-.4],[.05,.14,.1,0,-.1,.02],[.06,.1,.25,0,-.03,.32]]},
{n:'Carbine',m:25,r:100,cd:.075,d:28,h:85,s:.01,rl:1.3,z:58,k:.8,v:.5,f:2800,fz:-.47,c:0x3b4a3a,pt:[[.065,.1,.38,0,0,0],[.028,.028,.28,0,.02,-.32],[.05,.14,.07,0,-.1,.04],[.06,.1,.16,0,-.02,.27]]},
{n:'Railgun',m:3,r:15,cd:1.4,d:220,h:400,s:.001,rl:2.8,z:30,k:7,v:.9,f:800,fz:-.82,c:0x24344f,pt:[[.07,.11,.5,0,0,0],[.035,.035,.55,0,.025,-.5],[.04,.05,.2,0,.09,-.06],[.06,.1,.2,0,-.02,.35]]},
{n:'Machine Pistol',m:20,r:120,cd:.07,d:14,h:35,s:.02,rl:1.2,z:70,k:.6,v:.35,f:3200,fz:-.22,c:0x2a2c31,pt:[[.05,.07,.26,0,.02,0],[.04,.11,.06,0,-.07,.07]]},
{n:'Battle Rifle',m:20,r:80,cd:.14,d:46,h:130,s:.006,rl:1.7,z:50,k:1.3,v:.6,f:2300,fz:-.58,c:0x4a3f2c,pt:[[.07,.11,.5,0,0,0],[.032,.032,.34,0,.02,-.4],[.05,.15,.075,0,-.1,.04],[.065,.11,.22,0,-.02,.33]]},
{n:'PDW',m:40,r:160,cd:.06,d:18,h:50,s:.016,rl:1.2,z:62,k:.5,v:.4,f:3000,fz:-.4,c:0x39414a,pt:[[.06,.09,.3,0,0,0],[.026,.026,.2,0,.015,-.25],[.045,.15,.06,0,-.1,.02],[.05,.09,.12,0,-.02,.2]]},
{n:'Heavy Pistol',m:7,r:56,cd:.35,d:60,h:160,s:.004,rl:1.3,z:65,k:3,v:.6,f:2000,fz:-.24,c:0x3a3d44,pt:[[.055,.08,.28,0,.02,0],[.045,.12,.065,0,-.07,.08]]},
{n:'Bullpup',m:30,r:120,cd:.085,d:30,h:90,s:.008,rl:1.4,z:56,k:.8,v:.5,f:2700,fz:-.42,c:0x3d4a56,pt:[[.07,.11,.4,0,0,.05],[.028,.028,.22,0,.02,-.28],[.05,.14,.07,0,-.1,.12],[.06,.11,.15,0,-.02,.3]]},
{n:'Marksman',m:12,r:60,cd:.28,d:80,h:200,s:.003,rl:2,z:34,k:2.5,v:.7,f:2100,fz:-.7,c:0x2c3a2a,pt:[[.065,.1,.5,0,0,0],[.028,.028,.45,0,.02,-.45],[.04,.05,.18,0,.09,-.05],[.06,.1,.22,0,-.02,.33]]},
{n:'Sawed-off',m:2,r:30,cd:.45,d:14,h:25,s:.07,p:8,rl:1.8,z:70,k:3,v:.9,f:1100,fz:-.42,c:0x5a3a22,pt:[[.07,.09,.3,0,0,0],[.045,.045,.28,0,.02,-.28],[.05,.06,.18,0,-.04,-.1],[.06,.1,.14,0,-.03,.22]]},
{n:'Tactical Shotgun',m:8,r:48,cd:.55,d:12,h:30,s:.045,p:7,rl:2.4,z:68,k:2.4,v:.85,f:1300,fz:-.62,c:0x2e3138,pt:[[.075,.1,.42,0,0,0],[.04,.04,.38,0,.03,-.38],[.05,.06,.26,0,-.04,-.22],[.06,.1,.24,0,-.03,.32]]},
{n:'Squad Gun',m:60,r:240,cd:.075,d:26,h:70,s:.014,rl:3,z:60,k:.7,v:.6,f:2400,fz:-.6,c:0x3a3f2a,pt:[[.09,.12,.5,0,0,0],[.035,.035,.4,0,.02,-.45],[.12,.12,.14,0,-.11,0],[.07,.12,.25,0,-.02,.37]]},
{n:'Gauss Rifle',m:5,r:30,cd:.9,d:170,h:340,s:.001,rl:2.6,z:28,k:6,v:.9,f:900,fz:-.86,c:0x3a2a5a,pt:[[.07,.1,.55,0,0,0],[.03,.03,.6,0,.02,-.56],[.04,.05,.2,0,.09,-.06],[.06,.1,.22,0,-.02,.36]]},
{n:'Burst Pistol',m:15,r:90,cd:.12,d:22,h:55,s:.012,rl:1.1,z:70,k:.9,v:.35,f:3100,fz:-.22,c:0x3c3030,pt:[[.05,.075,.25,0,.02,0],[.04,.11,.06,0,-.07,.07]]},
{n:'Warhawk',m:30,r:120,cd:.105,d:38,h:105,s:.011,rl:1.6,z:55,k:1.2,v:.58,f:2400,fz:-.56,c:0x3a3a30,pt:[[.07,.1,.46,0,0,0],[.03,.03,.34,0,.02,-.38],[.05,.15,.075,0,-.1,.05],[.06,.1,.2,0,-.02,.32]]},
{n:'Hunter',m:6,r:30,cd:1,d:140,h:280,s:.002,rl:2.5,z:18,k:7,v:.8,f:1700,fz:-.88,c:0x4a3a28,pt:[[.06,.09,.55,0,0,0],[.025,.025,.6,0,.02,-.55],[.04,.05,.18,0,.09,-.05],[.06,.1,.25,0,-.03,.35]]},
{n:'Viper SMG',m:32,r:160,cd:.055,d:15,h:42,s:.02,rl:1.1,z:68,k:.5,v:.38,f:3200,fz:-.36,c:0x2a3a30,pt:[[.06,.09,.28,0,0,0],[.024,.024,.2,0,.015,-.24],[.045,.15,.06,0,-.1,.02],[.05,.09,.12,0,-.02,.2]]},
{n:'Tempest',m:80,r:320,cd:.07,d:24,h:65,s:.016,rl:3.2,z:62,k:.65,v:.6,f:2300,fz:-.62,c:0x30343a,pt:[[.09,.12,.5,0,0,0],[.035,.035,.42,0,.02,-.46],[.12,.12,.14,0,-.11,0],[.07,.12,.25,0,-.02,.37]]},
{n:'Longbow',m:8,r:40,cd:.55,d:95,h:230,s:.002,rl:2.2,z:22,k:3.5,v:.75,f:1900,fz:-.8,c:0x2a3a30,pt:[[.06,.09,.52,0,0,0],[.025,.025,.5,0,.02,-.5],[.04,.05,.18,0,.09,-.05],[.06,.1,.24,0,-.03,.34]]},
{n:'Breacher',m:6,r:36,cd:.7,d:16,h:40,s:.04,p:9,rl:2.6,z:66,k:3,v:.9,f:1200,fz:-.58,c:0x2c2c30,pt:[[.075,.1,.4,0,0,0],[.045,.045,.36,0,.03,-.36],[.05,.06,.26,0,-.04,-.2],[.06,.1,.22,0,-.03,.3]]},
{n:'Stinger',m:18,r:108,cd:.09,d:16,h:38,s:.016,rl:1.1,z:70,k:.6,v:.35,f:3200,fz:-.22,c:0x3a2a44,pt:[[.05,.07,.24,0,.02,0],[.04,.11,.06,0,-.07,.07]]},
    {n:'Flamethrower',m:150,r:300,cd:.05,d:7,h:7,s:.05,rl:3.5,z:70,k:.3,v:.25,f:900,fz:-.62,c:0x8a3a1a,fire:1,pt:[[.09,.11,.45,0,0,0],[.045,.045,.4,0,.02,-.4],[.12,.12,.34,0,-.14,.05],[.06,.1,.2,0,-.02,.32]]},
    {n:'Thumper',m:6,r:30,cd:.9,d:100,h:100,s:.01,rl:2.4,z:60,k:5,v:.9,f:700,fz:-.55,c:0x4a5a3a,gl:1,pt:[[.08,.11,.4,0,0,0],[.05,.05,.35,0,.02,-.38],[.05,.1,.08,0,-.1,.03],[.06,.1,.22,0,-.02,.3]]},
    {n:'Arc Gun',m:30,r:120,cd:.18,d:30,h:30,s:.01,rl:2,z:60,k:.3,v:.3,f:7000,fz:-.5,c:0x3a6a8a,arc:1,pt:[[.08,.1,.42,0,0,0],[.03,.03,.3,0,.02,-.34],[.05,.12,.08,0,-.1,.04],[.06,.1,.2,0,-.02,.28]]},
    {n:'Slug Gun',m:6,r:30,cd:.6,d:95,h:190,s:.004,rl:2.2,z:60,k:4,v:.85,f:1500,fz:-.66,c:0x3a2f22,pt:[[.08,.09,.35,0,0,0],[.035,.035,.5,0,.03,-.42],[.05,.06,.28,0,-.04,-.2],[.06,.1,.28,0,-.03,.3]]},
    {n:'Anti-Mat Rifle',m:3,r:12,cd:1.6,d:260,h:520,s:.001,rl:3.2,z:12,k:9,v:1,f:1500,fz:-1,c:0x2a2f2a,pt:[[.07,.1,.6,0,0,0],[.03,.03,.7,0,.02,-.62],[.04,.05,.2,0,.09,-.05],[.06,.1,.26,0,-.03,.4]]},
    {n:'Blooper',m:8,r:32,cd:.5,d:70,h:70,s:.01,rl:2,z:60,k:4,v:.9,f:800,fz:-.5,c:0x4a4a30,gl:1,pt:[[.08,.11,.38,0,0,0],[.055,.055,.3,0,.02,-.36],[.05,.1,.08,0,-.1,.03],[.06,.1,.2,0,-.02,.28]]},
    {n:'Hydra',m:4,r:16,cd:.55,d:85,h:85,s:.01,x:4,rl:2.8,z:60,k:5,v:1,f:900,fz:-.58,c:0x3b3f2f,pt:[[.1,.1,.6,0,.02,0],[.15,.15,.14,0,.02,-.36],[.04,.12,.06,0,-.08,.05]]},
    {n:'Ion Carbine',m:36,r:144,cd:.09,d:26,h:75,s:.003,rl:1.9,z:55,k:.2,v:.3,f:6500,fz:-.45,c:0x3a8a7a,pt:[[.065,.1,.36,0,0,0],[.028,.028,.24,0,.02,-.3],[.05,.12,.06,0,-.1,.03],[.055,.09,.15,0,-.02,.24]]},
    {n:'Arc Pistol',m:16,r:64,cd:.2,d:26,h:26,s:.008,rl:1.5,z:70,k:.3,v:.3,f:7000,fz:-.24,c:0x5a8aaa,arc:1,pt:[[.05,.07,.24,0,.02,0],[.04,.11,.06,0,-.07,.07]]},
    {n:'Micro SMG',m:50,r:200,cd:.05,d:12,h:30,s:.026,rl:1.3,z:68,k:.4,v:.36,f:3200,fz:-.26,c:0x3a3a3f,pt:[[.05,.08,.22,0,0,0],[.024,.024,.12,0,.015,-.17],[.04,.16,.05,0,-.1,.02]]},
    {n:'Ranger',m:8,r:48,cd:.42,d:62,h:150,s:.003,rl:2,z:40,k:3,v:.65,f:2000,fz:-.62,c:0x6a4a2a,pt:[[.06,.09,.46,0,0,0],[.025,.025,.4,0,.02,-.42],[.05,.06,.2,0,-.04,-.1],[.06,.1,.24,0,-.03,.32]]},
    {n:'Hellhound',m:24,r:96,cd:.12,d:30,h:80,s:.012,rl:1.9,z:56,k:1.1,v:.55,f:2600,fz:-.5,c:0x8a2a1a,pt:[[.07,.1,.42,0,0,0],[.03,.03,.28,0,.02,-.34],[.05,.14,.07,0,-.1,.04],[.06,.1,.2,0,-.02,.3]]}
  ];
  W.forEach(w => { if (w.n == 'Railgun' || w.n == 'Gauss Rifle') w.rail = 1; });

  // Weapon classes for the loadout screen (first match wins).
  const WCL = ['Assault rifles', 'Submachine guns', 'Machine guns', 'Shotguns', 'Marksman and snipers', 'Pistols', 'Special weapons'];
  const CLR = [/^(Rifle|Carbine|Battle Rifle|Warhawk|Bullpup)$/, /SMG$|^PDW$/, /^(LMG|Squad Gun|Tempest|Minigun)$/, /hotgun|^(Sawed-off|Breacher)$/, /^(Sniper|DMR|Marksman|Longbow|Hunter|Railgun|Gauss Rifle)$/, /Pistol|^(Magnum|Stinger)$/];
  W.forEach(w => { let c = CLR.findIndex(r => r.test(w.n)); w.cl = c < 0 ? 6 : c; });
  const AR0 = [16,8,6,30,9,18,14,14,14,24,22,6,16,26,8,20,9,12,16,26,6,6,18,28,9,16,30,8,18,28,6,9, 6, 18, 14, 6, 30, 16, 18, 22, 8, 8, 26, 14]; // bot engagement range per base weapon
  // v62 weapon variants: [base gun, name, stat overrides, fx]. They reuse the base model; fx are add-ons the renderer draws (mag, drum, sup, scope, bip, glow, laser, gold).
  const NEWW = [
['SMG','Vector SMG',{c:0x25272c,d:15,h:42,cd:.042,m:33,r:231,s:.014,rl:1.1,k:.5,f:3600,ar:9},['mag','sup']],
['Rifle','Kalash',{c:0x4a3524,d:48,h:130,cd:.125,m:30,r:120,s:.013,rl:1.8,k:1.6,f:1900,ar:17},['mag']],
['Rifle','Plasma Rifle',{c:0x143848,d:36,h:105,cd:.09,m:45,r:180,s:.007,rl:1.9,k:.5,v:.3,f:6500,ar:18},['glow','scope']],
['Sniper','Anti-Material Rifle',{c:0x2e3a2a,d:230,h:500,cd:1.5,m:4,r:20,s:.0015,rl:3,z:12,k:11,v:1,f:900,ar:32},['sup','bip']],
['Pistol','Hand Cannon',{c:0xc9a64a,d:80,h:240,cd:.4,m:7,r:49,s:.005,rl:1.5,k:4,v:.7,f:1500,ar:12},['gold']],
['LMG','Hellfire LMG',{c:0x3a2626,d:23,h:60,cd:.048,m:150,r:300,s:.026,rl:3.8,k:.7,f:2000,ar:15},['drum','laser']],
['Shotgun','Dragon Breath',{c:0x6a2a1a,d:13,h:30,cd:.3,m:12,r:60,p:10,s:.065,rl:2.8,k:3,f:1000,ar:7},['drum']],
['Rifle','Phantom Carbine',{c:0x20262b,d:31,h:92,cd:.08,m:32,r:160,s:.006,rl:1.6,k:.4,v:.25,f:2400,ar:17},['sup','scope']],
['Magnum','Judge Revolver',{c:0x7a7f86,d:95,h:260,cd:.45,m:6,r:36,s:.005,rl:2.1,k:5,v:.8,f:1400,ar:13},['gold']],
['Sawed-off','Coach Gun',{c:0x5a3a22,d:20,h:40,cd:.55,m:2,r:30,p:12,s:.07,rl:1.8,k:5,f:900,ar:6},[]],
['Machine Pistol','Mite SMG',{c:0x3a3a40,d:12,h:34,cd:.035,m:25,r:200,s:.02,rl:1,k:.3,f:3800,ar:7},['mag']],
['DMR','Longshot DMR',{c:0x3b4636,d:72,h:200,cd:.3,m:12,r:60,s:.003,rl:2.1,z:26,k:2.5,f:1800,ar:26},['scope','bip']],
['Flamethrower','Napalm Sprayer',{c:0xa84a14,d:11,h:11,cd:.04,m:200,r:400,ar:6},['laser']],
['Arc Gun','Storm Arc',{c:0x5a2a8a,d:42,h:42,cd:.14,m:36,r:144,f:7500,ar:12},['glow']],
['PDW','Honey Badger',{c:0x2c2f33,d:26,h:70,cd:.075,m:30,r:150,s:.009,rl:1.4,k:.5,f:2600,ar:12},['sup','mag']],
['SMG','Tommy Gun',{c:0x3a3026,d:23,h:60,cd:.078,m:50,r:200,s:.02,rl:2.2,k:.7,f:2200,ar:10},['drum']],
['Bullpup','AUG-X',{c:0x2a3a2a,d:35,h:100,cd:.095,m:30,r:150,s:.008,rl:1.7,k:.6,f:2300,ar:18},['scope','laser']],
['Sniper','Widowmaker',{c:0x20242a,d:170,h:380,cd:.8,m:6,r:30,s:.0015,rl:2.6,z:14,k:9,v:1,f:900,ar:30},['sup','bip']],
['Pistol','Boomer Pistol',{c:0xd04a2a,d:55,h:55,cd:.6,m:6,r:36,s:.006,rl:1.5,k:3,x:3.2,f:1200,ar:12},['gold']],
['Auto-shotgun','Hailstorm',{c:0x3a4a5a,d:11,h:22,cd:.14,m:20,r:80,p:9,s:.07,rl:3,k:2.2,f:1200,ar:7},['drum']],
['Rifle','Frag Rifle',{c:0x5a4a1a,d:48,h:48,cd:.22,m:20,r:80,s:.01,rl:2.2,k:1.8,x:2.6,f:1700,ar:16},['mag','scope']],
['SMG','Ghost SMG',{c:0x1b2a3a,d:17,h:46,cd:.05,m:36,r:216,s:.011,rl:1.2,k:.45,f:3000,ar:9},['mag','sup','laser']],
['Rifle','Storm Rifle',{c:0x3b4a2c,d:40,h:115,cd:.088,m:35,r:140,s:.008,rl:1.6,k:.8,f:2500,ar:16},['mag','scope']],
['Rifle','Marksman DMR',{c:0x5a5648,d:72,h:180,cd:.27,m:15,r:90,s:.003,rl:2,k:2.4,f:1700,ar:20},['scope','bip']],
['Sniper','Photon Lance',{c:0x1a3350,d:320,h:640,cd:2,m:3,r:15,s:.001,rl:3.4,z:14,k:12,v:1,f:800,ar:34},['glow','bip']],
['Pistol','Silver Magnum',{c:0xc4c8cf,d:105,h:290,cd:.5,m:6,r:36,s:.004,rl:1.7,k:4.5,v:.7,f:1400,ar:12},['gold','laser']],
['Shotgun','Auto Breacher',{c:0x3a3a2c,d:10,h:26,cd:.14,m:16,r:64,p:8,s:.06,rl:3,k:2,f:1200,ar:8},['drum']],
['LMG','Arctic LMG',{c:0xc9d4dc,d:26,h:66,cd:.055,m:120,r:240,s:.02,rl:3.4,k:.8,f:2000,ar:15},['drum','bip']],
['Rifle','Cobalt AR',{c:0x2a4a8a,d:36,h:100,cd:.075,m:30,r:180,ar:17},['mag','scope']],
['Battle Rifle','Rhino BR',{c:0x7a5a2a,d:64,h:165,cd:.17,m:20,r:100,ar:20},['scope','bip']],
['Carbine','Raptor Carbine',{c:0x4a3a6a,d:31,h:86,cd:.068,m:30,r:150,ar:16},['mag']],
['SMG','Scorpion SMG',{c:0x7a2a2a,d:13,h:36,cd:.036,m:38,r:228,ar:9},['mag','laser']],
['PDW','Mongoose PDW',{c:0x3a5a3a,d:16,h:42,cd:.046,m:40,r:200,ar:9},['mag','sup']],
['LMG','Bison LMG',{c:0x5a4a2a,d:30,h:68,cd:.055,m:120,r:240,ar:15},['drum','bip']],
['Shotgun','Boomstick',{c:0x4a2a18,d:17,h:38,cd:.6,m:6,r:36,p:14,ar:7},['drum']],
['Sniper','Eagle Eye',{c:0x1a3a2a,d:260,h:560,cd:1.1,m:5,r:25,ar:30},['sup','bip']],
['Pistol','Sidewinder',{c:0x8a8a94,d:60,h:160,cd:.2,m:12,r:84,ar:12},['laser']],
['Magnum','Peacemaker',{c:0xc8a040,d:130,h:340,cd:.6,m:6,r:36,ar:12},['gold']]

  ];
  const CAR = [];
  NEWW.forEach(([b, n, o, fx]) => { const bw = W.find(w => w.n === b), w = Object.assign({}, bw, o, { n, fx, base: b }); CAR.push(w.ar || 14); delete w.ar; W.push(w); });

  // Developer weapons: same models as their base weapon, absurd stats. Locked behind the dev passcode (enforced by the server).
  [['Minigun', 'Dev Minigun', { c: 0xff2a8a, d: 70, h: 140, cd: .025, m: 999, r: 99999 }], ['Rocket', 'Dev Rocket Launcher', { c: 0xff6a1a, d: 700, cd: .18, m: 99, r: 9999 }],
   ['Railgun', 'Dev Railgun', { c: 0x2affc8, d: 1500, h: 3000, cd: .12, m: 99, r: 9999 }], ['Arc Gun', 'Dev Arc Gun', { c: 0xc77aff, d: 400, cd: .05, m: 999, r: 99999 }],
   ['Minigun', 'Dev Gatling', { c: 0xffd400, d: 45, h: 90, cd: .012, m: 999, r: 99999 }], ['Rocket', 'Dev Nuke Launcher', { c: 0x66ff33, d: 2500, cd: .6, m: 20, r: 999 }],
   ['Railgun', 'Dev Disintegrator', { c: 0xff3a3a, d: 4000, h: 6000, cd: .35, m: 99, r: 9999 }]].forEach(([b, n, o]) => W.push(Object.assign({}, W.find(w => w.n === b), o, { n, dev: 1, base: b })));
  const PLAIN = W.map((w, i) => w.dev ? -1 : i).filter(i => i >= 0); // weapons anyone may use (bots, crates, normal loadouts)
  const AR = AR0.concat(CAR, [40, 40, 40, 40, 30, 40, 40]); // dev weapons last
  const NMS = ['Ghost', 'Viper', 'Raven', 'Bishop', 'Nova', 'Hawk', 'Rook', 'Echo', 'Titan', 'Blaze', 'Frost', 'Jinx', 'Cobra', 'Dagger', 'Onyx', 'Pike'];

  // Vehicles (dev only). VEH = stats, VW = weapons: [type b=bullet s=shell m=bomb v=4-shell volley, damage, blast radius, cooldown s, name]; a string means "shares that slot".
  const VEH = {"Tank": {"hp": 700, "spd": 9, "cam": 3.2, "cd": 13, "tt": 1, "tc": 1, "ck": [0, 3.2, 0.2]}, "Jeep": {"hp": 300, "spd": 20, "cam": 2.2, "cd": 9, "ck": [-0.4, 2.15, 0.3]}, "Attack Heli": {"hp": 400, "fly": 1, "cam": 2.8, "cd": 14, "ck": [0, 3.1, -1.7]}, "Fighter Jet": {"hp": 300, "fly": 2, "max": 110, "cam": 2.5, "cd": 16, "ck": [0, 2.9, -1.4]}, "Bomber": {"hp": 600, "fly": 2, "max": 70, "cam": 3.5, "cd": 26, "ck": [0, 3.9, -4]}, "APC": {"hp": 900, "spd": 14, "cam": 3, "cd": 12, "tt": 1, "tc": 1, "ck": [0, 3.5, 0.3]}, "Buggy": {"hp": 160, "spd": 30, "cam": 1.7, "cd": 8, "ck": [0, 1.95, 0.1]}, "Gunship": {"hp": 800, "fly": 1, "cam": 3.5, "cd": 17, "ck": [0, 4.2, -2.3]}, "Technical": {"hp": 260, "spd": 24, "cam": 2.4, "cd": 9.5, "ck": [-0.4, 2.4, -0.1]}, "Rocket Truck": {"hp": 520, "spd": 12, "cam": 3.2, "cd": 13, "tt": 1, "ck": [-0.5, 2.6, -3.2]}, "Hoverbike": {"hp": 140, "spd": 38, "cam": 1.9, "cd": 7.5, "hov": 1, "ck": [0, 1.85, 0.3]}, "Stealth Jet": {"hp": 260, "fly": 2, "max": 150, "cam": 2, "cd": 15, "ck": [0, 2.5, -1.5]}, "Mech": {"hp": 1200, "spd": 7, "cam": 6.5, "cd": 19, "tt": 1, "tc": 1, "ck": [0, 7.4, -0.4]}, "Quad": {"hp": 200, "spd": 26, "cam": 1.8, "cd": 7.5, "ck": [0, 1.8, 0.2]}, "Artillery": {"hp": 600, "spd": 8, "cam": 3, "cd": 14, "tt": 1, "tc": 1, "ck": [0, 4.1, 0.9]}, "Flak Truck": {"hp": 450, "spd": 13, "cam": 3.2, "cd": 13, "tt": 1, "ck": [-0.5, 2.6, -3]}, "Scout Drone": {"hp": 90, "fly": 1, "fs": 34, "cam": 0.8, "cd": 5, "ck": [0, 1.65, -0.55]}, "Hover Tank": {"hp": 800, "spd": 14, "cam": 3.2, "cd": 13, "tt": 1, "tc": 1, "hov": 1, "ck": [0, 3.6, 0.2]}, "Jetpack": {"hp": 60, "fly": 1, "fs": 26, "cam": 1.1, "cd": 4.5, "ck": [0, 1.8, 0]}, "Dropship": {"hp": 1500, "fly": 1, "fs": 15, "cam": 5, "cd": 24, "ck": [0, 5, -3]}, "Night Hawk": {"hp": 500, "fly": 1, "fs": 28, "cam": 2.8, "cd": 14, "ck": [0, 3.1, -1.7]}};
  const VW = {"Tank": {"f": ["s", 260, 8, 1.3, "Tank cannon"], "g": ["b", 18, 0, 0.09, "Tank MG"]}, "Jeep": {"f": ["b", 20, 0, 0.07, "Jeep gun"], "g": "f"}, "Attack Heli": {"f": ["b", 26, 0, 0.06, "Heli gun"], "g": ["s", 200, 6, 0.5, "Heli rocket"]}, "Fighter Jet": {"f": ["b", 32, 0, 0.05, "Jet cannon"], "g": ["s", 320, 9, 1.4, "Jet missile"], "u": ["m", 340, 11, 0.5, "Jet bomb"]}, "Bomber": {"f": ["m", 300, 9, 0.12, "Bomb"], "g": "f", "u": "f"}, "APC": {"f": ["b", 24, 0, 0.08, "APC gun"], "g": ["s", 200, 7, 0.9, "APC grenade"]}, "Buggy": {"f": ["b", 14, 0, 0.1, "Buggy gun"], "g": "f"}, "Gunship": {"f": ["b", 30, 0, 0.04, "Gunship minigun"], "g": ["s", 260, 7, 0.3, "Gunship rocket"]}, "Technical": {"f": ["b", 28, 0, 0.06, "Technical gun"], "g": "f"}, "Rocket Truck": {"f": ["b", 16, 0, 0.07, "Truck MG"], "g": ["v", 220, 8, 2.2, "Rocket volley"]}, "Hoverbike": {"f": ["b", 12, 0, 0.07, "Hoverbike gun"], "g": "f"}, "Stealth Jet": {"f": ["b", 32, 0, 0.05, "Jet cannon"], "g": ["s", 320, 9, 1.4, "Jet missile"], "u": ["m", 340, 11, 0.5, "Jet bomb"]}, "Mech": {"f": ["b", 22, 0, 0.045, "Mech gun"], "g": ["s", 300, 9, 1, "Mech cannon"]}, "Quad": {"f": ["b", 14, 0, 0.1, "Quad gun"], "g": "f"}, "Artillery": {"f": ["s", 420, 14, 2.2, "Artillery shell"], "g": ["b", 18, 0, 0.09, "Artillery MG"]}, "Flak Truck": {"f": ["s", 90, 8, 0.22, "Flak cannon"], "g": ["b", 30, 0, 0.06, "Flak MG"]}, "Scout Drone": {"f": ["b", 9, 0, 0.06, "Drone gun"], "g": ["s", 80, 5, 1.2, "Drone rocket"]}, "Hover Tank": {"f": ["s", 300, 9, 0.9, "Hover cannon"], "g": ["b", 20, 0, 0.07, "Hover MG"]}, "Jetpack": {"f": ["b", 16, 0, 0.08, "Jetpack rifle"], "g": ["s", 120, 6, 1.4, "Jetpack grenade"]}, "Dropship": {"f": ["b", 40, 0, 0.035, "Dropship gun"], "g": ["s", 300, 10, 0.5, "Dropship rocket"]}, "Night Hawk": {"f": ["b", 30, 0, 0.05, "Night Hawk gun"], "g": ["s", 220, 7, 0.4, "Night Hawk rocket"]}};

  // Match modifiers players vote on in the lobby. x = modifiers that cannot run together, br = not allowed on Battle Royale maps.
  const MODS = [
    { id: 'lowg', n: 'Low gravity', d: 'Floaty jumps and long falls.' },
    { id: 'bigh', n: 'Big heads', d: 'Heads are twice as big, so headshots are easier.' },
    { id: 'boom', n: 'Explosive kills', d: 'Every kill blows up and hurts whoever is close.' },
    { id: 'dbl', n: 'Double damage', d: 'Every hit does twice the damage.' },
    { id: 'rapid', n: 'Rapid fire', d: 'Guns fire 60 percent faster.', x: ['melee'] },
    { id: 'fast', n: 'Sprinters', d: 'Everyone runs 35 percent faster.' },
    { id: 'vamp', n: 'Bloodthirst', d: 'Every kill heals you for 40.' },
    { id: 'ammo', n: 'Unlimited ammo', d: 'Reloads never run out.', x: ['melee'] },
    { id: 'fog', n: 'Thick fog', d: 'Short view distance. Bots see less too.' },
    { id: 'loot', n: 'Loot rain', d: 'Power-ups keep dropping all over the map.', br: 1 },
    { id: 'gun', n: 'Gun game', d: 'Each kill upgrades your gun. Finish the ladder to win for your team.', x: ['melee'], br: 1 },
    { id: 'hs', n: 'Headhunters', d: 'Body shots do a quarter damage. Aim for the head.', x: ['melee'] },
    { id: 'melee', n: 'Knives only', d: 'Guns are switched off. Get close and stab.', x: ['rapid', 'ammo', 'gun', 'hs'], br: 1 }
  ];
  const GGL = ['Pistol', 'Machine Pistol', 'Shotgun', 'SMG', 'Carbine', 'Rifle', 'Battle Rifle', 'LMG', 'Marksman', 'Sniper', 'Thumper', 'Railgun', 'Minigun']; // gun game ladder
  // Streak vehicle drops: streak -> [vehicle, seconds before it disappears, kills before it disappears, label]
  const VDROP = { 19: ['Buggy', 70, 6, 'Buggy drop'], 21: ['Tank', 90, 8, 'Tank drop'], 22: ['Attack Heli', 80, 8, 'Heli drop'], 23: ['Rocket Truck', 90, 8, 'Rocket truck drop'], 24: ['Hoverbike', 70, 6, 'Hoverbike drop'], 26: ['Stealth Jet', 70, 8, 'Stealth jet drop'], 27: ['Gunship', 80, 10, 'Gunship drop'], 28: ['Mech', 90, 10, 'Mech drop'], 30: ['Artillery', 90, 8, 'Artillery drop'] };

  function genMap(i) {
    const m = MP[i]; let sd = 7 + i * 13; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    const boxes = [], BX = [], barrels = [], trees = [], pads = [];
    const mk = (x, z, w, h, d, c, y0) => { boxes.push({ x, z, w, h, d, c, y: y0 || 0 }); if (y0 == null) BX.push({ x, z, w: w / 2, d: d / 2, h }); };
    const tree = (x, z, s, c) => { mk(x, z, .7 * s, 3 * s, .7 * s, 0x5a3d26); trees.push({ x, z, s, c }); };
    const wl = (x, z, l, t, h, c, gap, v) => { const f = (a, b, s) => v ? mk(a, b, t, h, s, c) : mk(a, b, s, h, t, c); if (!gap) return f(x, z, l); const s = (l - 3) / 2, o = l / 4 + .75; v ? (f(x, z - o, s), f(x, z + o, s)) : (f(x - o, z, s), f(x + o, z, s)); };
    const bld = (x, z, w, d, h, c, g) => { wl(x, z - d / 2, w, .5, h, c, g & 1); wl(x, z + d / 2, w, .5, h, c, g & 2); wl(x - w / 2, z, d, .5, h, c, g & 4, 1); wl(x + w / 2, z, d, .5, h, c, g & 8, 1); if (w >= 11) { wl(x, z, w - 1, .5, h, c, 1); mk(x - w * .28, z + d * .25, 1.6, 1.2, 1.6, 0x6a5a4a); mk(x + w * .28, z - d * .25, 1.6, 1.2, 1.6, 0x5a4a3a); } mk(x, z, w + .8, .4, d + .8, c, h); mk(x, z, w - .6, .06, d - .6, 0x4a4d52, 0); };
    const sb = []; // footprints [x, z, w, d] of hand-placed structures, so random cover and trees keep away from them
    const nearBl = (x, z, k) => (m.bl && m.bl.some(b => Math.abs(x - b[0]) < b[2] / 2 + k && Math.abs(z - b[1]) < b[3] / 2 + k)) || sb.some(b => Math.abs(x - b[0]) < b[2] / 2 + k && Math.abs(z - b[1]) < b[3] / 2 + k);
    mk(0, -ZN - 1, ZN * 2 + 2, 8, 2, m.w); mk(0, ZN + 1, ZN * 2 + 2, 8, 2, m.w); mk(-ZN - 1, 0, 2, 8, ZN * 2 + 2, m.w); mk(ZN + 1, 0, 2, 8, ZN * 2 + 2, m.w);
    if (m.city) for (const s of [-30, 0, 30]) { mk(s, 0, 10, .05, ZN * 2, 0x23252a, 0); mk(0, s, ZN * 2, .05, 10, 0x23252a, 0); }
    if (m.city) for (const x of [-45, -15, 15, 45]) for (const z of [-45, -15, 15, 45]) bld(x, z, 15, 15, 9 + rn() * 7, m.p[Math.floor(rn() * 3)], 3 | (4 << (rn() * 2 | 0)));
    if (m.lw) { mk(-14, -8, 16, 2.2, 1.2, m.w); mk(14, 12, 16, 2.2, 1.2, m.w); mk(0, -24, 1.2, 2.2, 14, m.w); }
    // Structure list (m.st): ['b',x,z,w,d,h,c] block | ['bld',x,z,w,d,h,c,gaps] building | ['tw',x,z,size,h,c] tower | ['pyr',x,z,size,steps,c] stepped pyramid
    //   ['row',x,z,dx,dz,n,w,d,h,c] repeated blocks | ['ring',x,z,w,d,thick,h,c,gaps] wall ring | ['stand',x0,z,w,d,n,c,dir] rising stands
    if (m.st) for (const q of m.st) {
      const t = q[0];
      if (t === 'b') { mk(q[1], q[2], q[3], q[5], q[4], q[6]); sb.push([q[1], q[2], q[3], q[4]]); }
      else if (t === 'bld') { bld(q[1], q[2], q[3], q[4], q[5], q[6], q[7] || 0); sb.push([q[1], q[2], q[3], q[4]]); }
      else if (t === 'tw') { mk(q[1], q[2], q[3], q[4], q[3], q[5]); mk(q[1], q[2], q[3] + 1.2, .5, q[3] + 1.2, q[5], q[4]); sb.push([q[1], q[2], q[3] + 1.2, q[3] + 1.2]); }
      else if (t === 'pyr') { for (let i = 0; i < q[4]; i++) { const w = q[3] * (1 - i / q[4]); mk(q[1], q[2], w, (i + 1) * 1.1, w, q[5]); } sb.push([q[1], q[2], q[3], q[3]]); }
      else if (t === 'row') { for (let i = 0; i < q[5]; i++) { const x = q[1] + q[3] * i, z = q[2] + q[4] * i; mk(x, z, q[6], q[8], q[7], q[9]); sb.push([x, z, q[6], q[7]]); } }
      else if (t === 'ring') { const [, x, z, w, d, th, h, c, g] = q; wl(x, z - d / 2, w, th, h, c, g & 1); wl(x, z + d / 2, w, th, h, c, g & 2); wl(x - w / 2, z, d, th, h, c, g & 4, 1); wl(x + w / 2, z, d, th, h, c, g & 8, 1); sb.push([x, z - d / 2, w, th + 1], [x, z + d / 2, w, th + 1], [x - w / 2, z, th + 1, d], [x + w / 2, z, th + 1, d]); }
      else if (t === 'stand') { const [, x0, z, w, d, n, c, dir] = q; for (let i = 0; i < n; i++) mk(x0 + dir * (i + .5) * w / n, z, w / n, (i + 1) * .9, d, c); sb.push([x0 + dir * w / 2, z, w, d]); }
    }
    for (let j = 0; j < m.k; j++) { const x = m.city ? (rn() * 3 | 0) * 30 - 30 + (rn() - .5) * 5 : (rn() - .5) * ZN * 1.9, z = (rn() - .5) * ZN * 1.9, w = m.a[0] + rn() * m.a[1], h = m.a[2] + rn() * m.a[3], d = m.a[0] + rn() * m.a[1]; if (Math.hypot(x, z - 10) < 8 || nearBl(x, z, 2)) continue; mk(x, z, w, h, d, m.p[j % m.p.length]); }
    if (m.tr) for (let j = 0; j < m.tr[0]; j++) { const x = (rn() - .5) * ZN * 1.9, z = (rn() - .5) * ZN * 1.9, s = 1 + rn() * .9; if (Math.abs(z) > ZN - 14 || nearBl(x, z, 3)) continue; tree(x, z, s, m.tr[1]); }
    if (m.ct) for (let j = 0; j < m.ct; j++) { const x = (rn() - .5) * ZN * 1.8, z = (rn() - .5) * ZN * 1.8, hz = rn() < .5, st = rn() < .35; if (Math.abs(z) > ZN - 14 || nearBl(x, z, 3)) continue; mk(x, z, hz ? 12 : 2.6, 2.6, hz ? 2.6 : 12, m.p[j % 4]); if (st) mk(x, z, hz ? 12 : 2.6, 2.6, hz ? 2.6 : 12, m.p[(j + 1) % 4], 2.6); }
    if (m.bl) m.bl.forEach(b => bld(...b));
    for (let j = 0; j < 12; j++) { const x = m.city ? (rn() * 3 | 0) * 30 - 30 + (rn() - .5) * 6 : (rn() - .5) * ZN * 1.8, z = (rn() - .5) * ZN * 1.8; if (Math.abs(z) > ZN - 14 || nearBl(x, z, 2)) continue; const bx = { x, z, w: .45, d: .45, h: 1.15 }; const b = { x, z, bx, al: 1 }; bx.br = barrels.length; barrels.push(b); BX.push(bx); }
    if (!m.city) for (let j = 0; j < 7; j++) { const x = (rn() - .5) * ZN * 1.5, z = (rn() - .5) * ZN * 1.5, hz = rn() < .5; if (Math.abs(z) > ZN - 16 || Math.hypot(x, z - 10) < 9 || nearBl(x, z, 3)) continue; const c = m.n === 'Frostbite' ? 0xb8c4cc : 0xa89868; for (let s = 0; s < 3; s++) mk(hz ? x + s * 2.1 : x, hz ? z : z + s * 2.1, hz ? 2.2 : .9, .7 + (s == 1 ? .25 : 0), hz ? .9 : 2.2, c); }
    if (!(m.city || m.ct)) for (let j = 0; j < 7; j++) { const x = (rn() - .5) * ZN * 1.6, z = (rn() - .5) * ZN * 1.6, hz = rn() < .5, l = 3 + rn() * 3; if (Math.hypot(x, z) < 14 || Math.abs(z) > ZN - 16 || (m.bl && m.bl.some(b => Math.abs(x - b[0]) < b[2] / 2 + 4 && Math.abs(z - b[1]) < b[3] / 2 + 4))) continue; mk(x, z, hz ? l : .6, 1.2 + rn() * 1.6, hz ? .6 : l, m.w); mk(hz ? x + l / 2 + .9 : x, hz ? z : z + l / 2 + .9, hz ? 1.4 : .6, .7 + rn() * .5, hz ? .6 : 1.4, m.w); }
    const NG = new Uint8Array(GN * GN);
    for (let i2 = 0; i2 < GN; i2++) for (let j = 0; j < GN; j++) { const x = i2 - ZN + .5, z = j - ZN + .5; let hit = 0; for (const b of BX) if (Math.abs(x - b.x) < b.w + .55 && Math.abs(z - b.z) < b.d + .55) { hit = 1; break; } NG[j * GN + i2] = hit; }
    for (let j = 0; j < 3; j++) { const a = j * 2.09 + rn(), x = Math.cos(a) * (14 + rn() * 6), z = Math.sin(a) * (14 + rn() * 6); if (!NG[Math.floor(z + ZN) * GN + Math.floor(x + ZN)]) pads.push({ x, z }); }
    return { i, m, boxes, BX, barrels, trees, pads, NG, HT: genHT(m, BX) };
  }

  function genHT(m, BX) {
    const hl = m.hl != null ? m.hl : (m.city || m.ct ? 0 : ({ Dust: 1.5, Frostbite: 1.25, Ridge: 1.7, Mesa: 1.9, Marsh: .8, Quarry: 1.6, Meadow: 1.3, Twilight: 1.4, Ashfall: 1.8, Glacier: 1.5, 'Battle Royale': 1.3 }[m.n] || 1)), w = TN2 + 1, HT = new Float32Array(w * w);
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      const x = i - TW, z = j - TW; let h = Math.max(0, (Math.sin(x * .11 + 1) * Math.cos(z * .09) + .7 * Math.sin(x * .06 + z * .13 + 1.7) + .3 * Math.sin(x * .21 - z * .17)) * .75 + .2) * hl;
      if (h > 0) {
        const e = Math.max(Math.abs(x), Math.abs(z)); let k = Math.min(1, Math.max(0, (Math.hypot(x, z) - 24) / 12)) * Math.min(1, Math.max(0, (46 - e) / 8));
        for (const b of BX) { if (k <= 0) break; const dx = Math.max(0, Math.abs(x - b.x) - b.w), dz = Math.max(0, Math.abs(z - b.z) - b.d); k = Math.min(k, Math.max(0, (Math.sqrt(dx * dx + dz * dz) - 1.5) / 5)); }
        h *= k;
      }
      HT[j * w + i] = h;
    }
    return HT;
  }

  function hY(w, x, z) { const HT = w.HT, u = Math.max(0, Math.min(TN2 - .001, x + TW)), v = Math.max(0, Math.min(TN2 - .001, z + TW)), i = u | 0, j = v | 0, a = u - i, b = v - j, n = TN2 + 1, k = j * n + i; return (HT[k] * (1 - a) + HT[k + 1] * a) * (1 - b) + (HT[k + n] * (1 - a) + HT[k + n + 1] * a) * b; }
  // ny=true: ignore height test (used for bots, which walk on the ground)
  function col(w, p, r, ny) { for (const b of w.BX) { if (!ny && p.y >= (b.h || 99) - .05) continue; const dx = p.x - b.x, dz = p.z - b.z, ox = b.w + r - Math.abs(dx), oz = b.d + r - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) p.x += dx > 0 ? ox : -ox; else p.z += dz > 0 ? oz : -oz; } } }
  function gy(w, p) { let g = 0; for (const b of w.BX) if (b.h && b.h <= p.y + .45 && b.h > g && Math.abs(p.x - b.x) < b.w + .3 && Math.abs(p.z - b.z) < b.d + .3) g = b.h; return g; }

  // Ray (unit dir) vs solid boxes. Returns {t,b,ax,sg} or null.
  function rayBoxes(w, ox, oy, oz, dx, dy, dz, mx) {
    let bt = mx, hit = null, bn = 0, bs = 0;
    for (const b of w.BX) {
      let t0 = 0, t1 = bt, ax = -1, sg = 0, a, c, s;
      if (dx > 1e-9 || dx < -1e-9) { a = (b.x - b.w - ox) / dx; c = (b.x + b.w - ox) / dx; s = -1; if (a > c) { const q = a; a = c; c = q; s = 1; } if (a > t0) { t0 = a; ax = 0; sg = s; } if (c < t1) t1 = c; if (t0 > t1) continue; } else if (ox < b.x - b.w || ox > b.x + b.w) continue;
      if (dy > 1e-9 || dy < -1e-9) { a = (0 - oy) / dy; c = (b.h - oy) / dy; s = -1; if (a > c) { const q = a; a = c; c = q; s = 1; } if (a > t0) { t0 = a; ax = 1; sg = s; } if (c < t1) t1 = c; if (t0 > t1) continue; } else if (oy < 0 || oy > b.h) continue;
      if (dz > 1e-9 || dz < -1e-9) { a = (b.z - b.d - oz) / dz; c = (b.z + b.d - oz) / dz; s = -1; if (a > c) { const q = a; a = c; c = q; s = 1; } if (a > t0) { t0 = a; ax = 2; sg = s; } if (c < t1) t1 = c; if (t0 > t1) continue; } else if (oz < b.z - b.d || oz > b.z + b.d) continue;
      if (ax >= 0 && t0 < bt) { bt = t0; hit = b; bn = ax; bs = sg; }
    }
    return hit ? { t: bt, b: hit, ax: bn, sg: bs } : null;
  }

  function spt(w, tm) { let x, z, k = 0; do { x = (Math.random() - .5) * ZN * 1.2; z = (tm ? -1 : 1) * (ZN - 11 + Math.random() * 8); } while (w.NG[Math.floor(z + ZN) * GN + Math.floor(x + ZN)] && k++ < 60); return [x, z]; }

  X.ZN = ZN; X.GN = GN; X.TW = TW; X.TN2 = TN2; X.MP = MP; X.W = W; X.AR = AR; X.NMS = NMS;
  X.WCL = WCL; X.MODS = MODS; X.GGL = GGL; X.VDROP = VDROP; X.VEH = VEH; X.VW = VW; X.PLAIN = PLAIN; X.makeWorld = genMap; X.hY = hY; X.col = col; X.gy = gy; X.rayBoxes = rayBoxes; X.spt = spt;
})(typeof module !== 'undefined' && module.exports ? module.exports : (this.SH = {}));
