// @ts-nocheck
// The crystal-cat world: a helix staircase in WebGL, a sprite cat that follows the reader down it,
// project cards on an orbit, bloom. Ported from the design canvas nearly verbatim, so it stays untyped.
// The Vue side owns all text; this module only draws and reports clicks on project cards.
import * as T from 'three'

export interface CrystalProject {
  kicker: string
  title: string
  /** Screenshot URL; without one the card draws a terminal listing `lines`. */
  image?: string
  /** Phone screenshot: the card stands upright. */
  portrait?: boolean
  lines?: string[]
}

export interface CrystalOptions {
  projects: CrystalProject[]
  assetUrl: (id: string) => string
  intro: boolean
  /** Phone: the scene is a fixed backdrop behind stacked content (no text fading, no project cards, centred framing). */
  mobile?: boolean
  onSelectProject: (index: number) => void
}

export interface CrystalController {
  setActive: (index: number) => void
  setProjects: (projects: CrystalProject[]) => void
  dispose: () => void
}

/** Returns null when WebGL is unavailable; the page then keeps its static layout. */
export function mountCrystalWorld(R: HTMLElement, opts: CrystalOptions): CrystalController | null {
    const self = { props: { motion: true, intro: opts.intro, catSize: 100, bloom: true } };
    const $ = (s) => R.querySelector(s), $$ = (s) => Array.from(R.querySelectorAll(s));
    // the header lives outside the scene root (it stays fixed after the 3D part ends)
    const $doc = (s) => document.querySelector(s), $$doc = (s) => Array.from(document.querySelectorAll(s));
    const offs = [];
    const on = (el, ev, fn, o) => { if (!el) return; el.addEventListener(ev, fn, o); offs.push(() => el.removeEventListener(ev, fn, o)); };
    const stage = $('[data-stage]'), canvas = $('[data-gl]');
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const rnd = (a, b) => a + Math.random() * (b - a);
    const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const still = () => (mq && mq.matches) || self.props.motion === false;
    const BG = new T.Color('#0D090F');
    const B = (id) => opts.assetUrl(id);
    // all sprites: glass on black, drawn additively (clean edges, no cut-out fringes)
    const A = {
      arch: '910bf5479132db8e10e617ca23df047d', bubL: '0254cf0a3bf7a1f190dae927bb308007', bubS: 'af8706e63512cf563e54d9162aeb9be1', crystal: '98ef957270bf5db337c584965be8ae0a',
      cube: '4dbe25a1539d6709a92902ca227eace6', cube2: '1b2e6f6cc1c02e5e6e5bf9c256e0de9c', cube3: '6d841373f8b6e6203e9217f5157f80fe', curve: 'c835162f929f3bfec6e5c916e3203142',
      curve2: 'edcc02dd3573eccd05b04b153a5277dc', gem: 'c2d31099bd695590a5626ad1d20f6fea', lens: '99e97e46e7e57fd8b8df0beaf98bedb0', octa: '5ec8975678f838ba4bc05050f1aab87b',
      panels: '90388affd083977cbb59cd436050e17c', planet: '0964d500dd07719f03b4831dec983abf', prism: 'e8e0f406fbccf8aa18b3b92a807dc058', ribbon: 'da5056b13221dd3bf42e9afea3f32fdb',
      ring: '9123bf6bd50502120614427be62766fb', ring2: '54a010d9d7ad185692c8fab98748c5f2', ringT: '7d73361b4c640103d27fa15aa9e2aa5a', star: '5bba9b18ca5b484d0ce5b33a0adb7b21',
      swoosh: '17745b4d62c18976ccf53472e9f5bb34',
      langlib: '5d03231183ce1db3a460bf1aed8cbf6f', novel: '2d1eec1b6ca4fd400216a079205071ec', myvibe: '2f6d64d9996f2f4d1920ee453c4259f9'
    };
    // cat poses: id, height in world units, native facing (-1 left, 1 right, 0 front/back)
    const APF = ['ccc2d1096fbd7098849c188e37f35126','84d3c230b8aefa152226387a22e277b2','9d9b42b6a00bb735f120cbaf0b615996','e89da5b477b2a9a7fa7acc3e02d3ccca','362dddf6ac21afc4824bd965725e636c','1e2cbeb1c2bf4b47f6da5e48cd7641bf','c680a053c7c20e723872b8c4954fe3e3','77a0e09771ba9c889cb7d09cfa405854','8ed67d486765ef1bfee137709581e04a','01154b04c766b023a1aba1ce8699d927','8eba26debea4bcd53279038b2d89f816','06cb3bfa590a9f8c1792c2516477c43d','f96ae436bd39ce5175374f9b3b2b4a0c','bf759957cca11340f6e3ee5db7f613b8','fd29728fed2c963338011a670ae5c1a5','a94a98988a349daec5453405592bdbf3','d8cfa2c0b5fa809bbde3ad21d70a08a2','c3a450de1b42331f35c85fe7650a4891','2368449300da06b7d99d86f167bb0dfe','14a547a2f1744aa0273e4e6cc7f5f5c6'];
    const CAT = {
      fw0: ['0b43971f7a6274a55d0d2a10e0e360e2', 1.3, 0],
      fw1: ['91f0c6198b584ee947ec99ee77aa2477', 1.3, 0],
      fw2: ['829aae5b28cfb9096fe8e1b5ff6437a9', 1.3, 0],
      fw3: ['0846f20a1dd1686951b6014f7198fd14', 1.3, 0],
      fw4: ['3412e56b52798ac08f67be33a85819d9', 1.3, 0],
      fw5: ['a33960dff587db6828459f8b77f24ae9', 1.3, 0],
      fw6: ['d6ca799c0c27d8d311f4a43f77730a7e', 1.3, 0],
      fw7: ['c61b6426b8d5fe0c8c72b5715f154d80', 1.3, 0],
      k0: ['e6a1a70b0fd0cea8a837979bbf9c1955', 1.32, 1],
      k1: ['9c1ca807d2feb445ef560165cdb590fc', 1.32, 1],
      k2: ['1fb7d6afe7516bf93f1a122534fefc58', 1.32, 1],
      k3: ['8df9b07620427642af29a25b2ee4a7d9', 1.32, 1],
      k4: ['ce463d3ee86e0329e9619d9c8f973393', 1.32, 1],
      k5: ['d787dcc5c7b22ba66f6c066ba5479a6f', 1.32, 1],
      k6: ['24cafa48e356c294c786a102cd174bbb', 1.32, 1],
      k7: ['09c8e104b027d99f1687e78d0ddb0654', 1.32, 1],
      k8: ['855e18bf3a30b5eb4ed999fc18b243f0', 1.32, 1],
      k9: ['ca5ff7a556378d7d6aa5983495296516', 1.32, 1],
      k10: ['43135584a70aeae2a5d97eddb53535ee', 1.32, 1],
      k11: ['3646277677a0e1f444698ffd7a4a2cb7', 1.32, 1],
      k12: ['5336144d0f6c25582390b31662f8d597', 1.32, 1],
      k13: ['de4caf2a4ff890609ae70d795f681a9e', 1.32, 1],
      aw0: ['843621fe649b3939701f6dc422147b4f', 1.38, 0],
      aw1: ['48917f8db31ffa8c096d241ffda1e993', 1.38, 0],
      aw2: ['df62fb8238e81d7ecc571c7c45d66de4', 1.38, 0],
      aw3: ['1ab688ac64307b0f432fe6498b782202', 1.38, 0],
      aw4: ['399fd162e21047f414c1532a32cb38b2', 1.38, 0],
      aw5: ['5a4d82a343a7cb2a42c8d7491992b05c', 1.38, 0],
      aw6: ['ee87d64962ee426b37d42e19d869455c', 1.38, 0],
      aw7: ['a4913abfaf11caeed28c7a9b8c502fb1', 1.38, 0],
      aw8: ['32d7e3c63b676284d146f0d3896df4e7', 1.38, 0],
      aw9: ['6e1ca48b205db016acf44fa560bfd402', 1.38, 0],
      aw10: ['691fe7545c381168b9f33fbd33254b96', 1.38, 0],
      aw11: ['c1c59eba91b01e755e392ed40dfd7320', 1.38, 0],
      si0: ['a49ba5715648d65a6781cd2009c4ad08', 1.4, 0],
      si1: ['f93748fa46581e263da9e8c1a8569f9d', 1.4, 0],
      si2: ['e58344991b490483ea2dc0ccdaf1d0b8', 1.4, 0],
      si3: ['ef0404dd2912e966d03a45a49c12c261', 1.4, 0],
      si4: ['64d63982c78d6e532480e85fcaf89657', 1.4, 0],
      // sitting idles (cat_new): tail swish and paw wash; same framing and height as si, tail on the same side
      tl00: ['tl00', 1.365, 0],
      tl01: ['tl01', 1.365, 0],
      tl02: ['tl02', 1.365, 0],
      tl03: ['tl03', 1.365, 0],
      tl04: ['tl04', 1.365, 0],
      tl05: ['tl05', 1.365, 0],
      tl06: ['tl06', 1.365, 0],
      tl07: ['tl07', 1.365, 0],
      tl08: ['tl08', 1.365, 0],
      tl09: ['tl09', 1.365, 0],
      tl10: ['tl10', 1.365, 0],
      tl11: ['tl11', 1.365, 0],
      tl12: ['tl12', 1.365, 0],
      tl13: ['tl13', 1.365, 0],
      tl14: ['tl14', 1.365, 0],
      tl15: ['tl15', 1.365, 0],
      tl16: ['tl16', 1.365, 0],
      tl17: ['tl17', 1.365, 0],
      tl18: ['tl18', 1.365, 0],
      tl19: ['tl19', 1.365, 0],
      tl20: ['tl20', 1.365, 0],
      tl21: ['tl21', 1.365, 0],
      tl22: ['tl22', 1.365, 0],
      tl23: ['tl23', 1.365, 0],
      tl24: ['tl24', 1.365, 0],
      tl25: ['tl25', 1.365, 0],
      tl26: ['tl26', 1.365, 0],
      tl27: ['tl27', 1.365, 0],
      tl28: ['tl28', 1.365, 0],
      tl29: ['tl29', 1.365, 0],
      wa00: ['wa00', 1.375, 0],
      wa01: ['wa01', 1.375, 0],
      wa02: ['wa02', 1.375, 0],
      wa03: ['wa03', 1.375, 0],
      wa04: ['wa04', 1.375, 0],
      wa05: ['wa05', 1.375, 0],
      wa06: ['wa06', 1.375, 0],
      wa07: ['wa07', 1.375, 0],
      wa08: ['wa08', 1.375, 0],
      wa09: ['wa09', 1.375, 0],
      wa10: ['wa10', 1.375, 0],
      wa11: ['wa11', 1.375, 0],
      wa12: ['wa12', 1.375, 0],
      wa13: ['wa13', 1.375, 0],
      wa14: ['wa14', 1.375, 0],
      wa15: ['wa15', 1.375, 0],
      wa16: ['wa16', 1.375, 0],
      wa17: ['wa17', 1.375, 0],
      wa18: ['wa18', 1.375, 0],
      wa19: ['wa19', 1.375, 0],
      wa20: ['wa20', 1.375, 0],
      wa21: ['wa21', 1.375, 0],
      wa22: ['wa22', 1.375, 0],
      wa23: ['wa23', 1.375, 0],
      wa24: ['wa24', 1.375, 0],
      wa25: ['wa25', 1.375, 0],
      wa26: ['wa26', 1.375, 0],
      wa27: ['wa27', 1.375, 0],
      wa28: ['wa28', 1.375, 0],
      wa29: ['wa29', 1.375, 0],
      wa30: ['wa30', 1.375, 0],
      wa31: ['wa31', 1.375, 0],
      wa32: ['wa32', 1.375, 0],
      wa33: ['wa33', 1.375, 0],
      sx00: ['sx00', 1.519, 0],
      sx01: ['sx01', 1.519, 0],
      sx02: ['sx02', 1.519, 0],
      sx03: ['sx03', 1.519, 0],
      sx04: ['sx04', 1.519, 0],
      sx05: ['sx05', 1.519, 0],
      sx06: ['sx06', 1.519, 0],
      sx07: ['sx07', 1.519, 0],
      sx08: ['sx08', 1.519, 0],
      sx09: ['sx09', 1.519, 0],
      sx10: ['sx10', 1.519, 0],
      sx11: ['sx11', 1.519, 0],
      sx12: ['sx12', 1.519, 0],
      sx13: ['sx13', 1.519, 0],
      sx14: ['sx14', 1.519, 0],
      sx15: ['sx15', 1.519, 0],
      sx16: ['sx16', 1.519, 0],
      sx17: ['sx17', 1.519, 0],
      sx18: ['sx18', 1.519, 0],
      sx19: ['sx19', 1.519, 0],
      sx20: ['sx20', 1.519, 0],
      sx21: ['sx21', 1.519, 0],
      sx22: ['sx22', 1.519, 0],
      sx23: ['sx23', 1.519, 0],
      sx24: ['sx24', 1.519, 0],
      sx25: ['sx25', 1.519, 0],
      sx26: ['sx26', 1.519, 0],
      sx27: ['sx27', 1.519, 0],
      sx28: ['sx28', 1.519, 0],
      sx29: ['sx29', 1.519, 0],
      sx30: ['sx30', 1.519, 0],
      sx31: ['sx31', 1.519, 0],
      sx32: ['sx32', 1.519, 0],
      sx33: ['sx33', 1.519, 0],
      sx34: ['sx34', 1.519, 0],
      sx35: ['sx35', 1.519, 0],
      sx36: ['sx36', 1.519, 0],
      sx37: ['sx37', 1.519, 0],
      sx38: ['sx38', 1.519, 0],
      sx39: ['sx39', 1.519, 0],
      sx40: ['sx40', 1.519, 0],
      sx41: ['sx41', 1.519, 0],
      sx42: ['sx42', 1.519, 0],
      sx43: ['sx43', 1.519, 0],
      sx44: ['sx44', 1.519, 0],
      sx45: ['sx45', 1.519, 0],
      sx46: ['sx46', 1.519, 0],
      sx47: ['sx47', 1.519, 0],
      sx48: ['sx48', 1.519, 0],
      sx49: ['sx49', 1.519, 0],
      sx50: ['sx50', 1.519, 0],
      sx51: ['sx51', 1.519, 0],
      sx52: ['sx52', 1.519, 0],
      sx53: ['sx53', 1.519, 0],
      sx54: ['sx54', 1.519, 0],
      sx55: ['sx55', 1.519, 0],
      sx56: ['sx56', 1.519, 0],
      sx57: ['sx57', 1.519, 0],
      sx58: ['sx58', 1.519, 0],
      sx59: ['sx59', 1.519, 0],
      si5: ['0bd8b14daa276c8a9e4e704aa21ac07d', 1.4, 0],
      si6: ['807d896fd57e03952e37f4cd0db03fa7', 1.4, 0],
      si7: ['99672775023844efbae427d14ea2af1b', 1.4, 0],
      si8: ['2ad6d83ea9be410dad62d2999d662e09', 1.4, 0],
      si9: ['2f0de18b0cefcd380a0d9dfff6aed54b', 1.4, 0],
      si10: ['044b42ed3f6f467647b37adca219a227', 1.4, 0],
      si11: ['189b2d79d860efd9fd39e441235c5d36', 1.4, 0],
      st0: ['b8b76bce39c7843ed2cac7c0300cd3c1', 1.75, 1],
      st1: ['7094d7d8d700062fd95a065c3a2e0b86', 1.75, 1],
      st2: ['ef4958ef4ecf62bd7d5f2be34e547764', 1.75, 1],
      st3: ['ddb0f04d14df0864ee9dd81ae970ac89', 1.75, 1],
      st4: ['c76416b1b36c0c553d12f0582b4d9641', 1.75, 1],
      st5: ['6ef8b2b6547f4ef421deac7dba177e60', 1.75, 1],
      st6: ['af9be2d209c289a73fe2b6faea2cffd0', 1.75, 1],
      st7: ['037cfd1cc2819870dd5a405c5e2fd41a', 1.75, 1],
      st8: ['25bd026f37b8de3b9637f6c898edd184', 1.75, 1],
      st9: ['8c3c4c7893bf3d5cc2be50027946f710', 1.75, 1],
      st10: ['bbf89704186bd07dcb3205d76e8b7622', 1.75, 1],
      st11: ['869c40f33afea2f064b330885b701dcf', 1.75, 1],
      st12: ['ef05ab388c7f65927354a35b5397ac7e', 1.75, 1],
      st13: ['83204627c6724624b0d56ce8f9d157dd', 1.75, 1],
      jx0: ['4c1b96c8a63098e13ae87ad26d7b281b', 2.25, 1],
      jx1: ['e6d3908581ee56c621d7524922335bf0', 2.25, 1],
      jx2: ['0a8e9ddf8cf8669fa618c905d20ef4fe', 2.25, 1],
      jx3: ['14497b082d81218aa78be49d11235010', 2.25, 1],
      jx4: ['08225230be526ebe7dc7e0f6ce509f10', 2.25, 1],
      jx5: ['3f2d0814f6ae615ad14d5044b6cd2fb1', 2.25, 1],
      jx6: ['20f1f28c6414400a5a7ee6682b627585', 2.25, 1],
      jx7: ['40d584793e63d4ea098703f87c4c5007', 2.25, 1],
      jx8: ['b0658acbb57c8fdc950a08f819bfe7b8', 2.25, 1],
      jx9: ['82820713bd1bbb52a6e59b7ed41eef4b', 2.25, 1],
      jx10: ['296a7d479be606bb311f25d4a8bde9cb', 2.25, 1],
      jx11: ['fa99e41003f6e950e43cc23687ac006a', 2.25, 1],
      jx12: ['08be3bf65865ce6e10ce1319a679cfaa', 2.25, 1],
      jx13: ['d06e76f56767792b1815b422df4fbc53', 2.25, 1],
      jx14: ['0627736e1500a54f8713801071e0ba74', 2.25, 1],
      jx15: ['1bc12f67168ef3789601d205c71fe12f', 2.25, 1],
      jx16: ['76097b173eae1869a837934edbcf133a', 2.25, 1],
      jx17: ['c5e0223bb8636cee8f0cc8acb46445e1', 2.25, 1],
      jx18: ['3c9ea83ee48691704625b90dee64350f', 2.25, 1],
      jx19: ['69dbc8b73cf445483771279c24b8e5b9', 2.25, 1],
      jx20: ['77d312f994b7acb883dda2cabed34c34', 2.25, 1],
      jx21: ['ab87b67ace0c4c1fa2d70b99a5a1d7eb', 2.25, 1],
      jx22: ['9856adb83f62ad676f7825010b7900b2', 2.25, 1],
      jx23: ['f4e46cc7454118bbc8f2b4d208fb2a14', 2.25, 1],
      jx24: ['6acc86eb387037283c0f2bd4c4205a84', 2.25, 1],
      jx25: ['77259e773d26adb851396e2aef191857', 2.25, 1],
      rx0: ['094868554934059f832449f8d68244eb', 1.58, 1],
      rx1: ['514567d3a1af369457e422010f091809', 1.58, 1],
      rx2: ['959ba4fb9d4983c8f77c66fc6dfe2f71', 1.58, 1],
      rx3: ['f13af04a3d1e15afa9044ddf7a44854e', 1.58, 1],
      rx4: ['a5f0b826ee29626e548945e6cc488e9e', 1.58, 1],
      rx5: ['965f485aba9c29df005cf7288e399036', 1.58, 1],
      rx6: ['d9c879b49775bf4dea411f66ad6c8911', 1.58, 1],
      rx7: ['d9138b4a421de4a360713b048669bd78', 1.58, 1],
      rx8: ['f0701d893edc34179b287411222cfff4', 1.58, 1],
      rx9: ['7101aaae9c70b707e930395f91b1dd3a', 1.58, 1],
      rx10: ['9db9b5ac4e5c6411e38d2cfb34622c0b', 1.58, 1],
      rx11: ['44f148af76a5d5c1e550683fd657a684', 1.58, 1],
      rx12: ['3fd18559a735e2a41a4577e3c6212f41', 1.58, 1],
      rx13: ['823ebc43faf6cf280b7f61ed845b76f7', 1.58, 1],
      tr0: ['91e54da8dbcc9d551ec730ebced40283', 1.58, 0],
      tr1: ['3f7a04b425229db1004d21cb54a25270', 1.58, 0],
      tr2: ['94212e3ebf7d4ca54b2f50d320b1dc4d', 1.58, 0],
      tr3: ['c71736b00965b5d27b4195618af8c23b', 1.58, 0],
      tr4: ['805f0bfdb912588426275021ce80de39', 1.58, 0],
      tr5: ['074a4e1e8d1cdddc660034ab9e9c283c', 1.58, 0],
      tr6: ['940349733784fb889a816f1cf7c7ec8c', 1.58, 0],
      tr7: ['d1952e702f254f424b46b26a6bfc6d37', 1.58, 0],
      tr8: ['14e7a3af14fffce72fd037b4ca769e67', 1.58, 0],
      tr9: ['e51d79cf309a812bf83bda9af1b18faf', 1.58, 0],
      tr10: ['26df5733d34825d952a7d1af467e50ad', 1.58, 0],
      tr11: ['e48503d3fd88eb589ffd60e389771e83', 1.58, 0],
      tr12: ['2868872d678cf1aaa9414a06bc345b07', 1.58, 0],
      tr13: ['75c09d6bbf3e10b833417a1985762725', 1.58, 0],
      tr14: ['493176d73eca2ae9ba62fe173cfb2a10', 1.58, 0],
      tr15: ['93c867137ff5f6ab3c2577acc7246599', 1.58, 0],
      tr16: ['e6b955945216454d703915b89106526e', 1.58, 0],
      tr17: ['ea792cc3d3b39cddaa80098198a54ebc', 1.58, 0],
      tr18: ['0925d0270e1a4f8795faecc73a8ddf8c', 1.58, 0],
      tr19: ['b02513789f949024111eef77a3e5e31a', 1.58, 0],
      ld0: ['8fb3bf3b8217ba684fc84906558e98fb', 1.47, -1],
      ld1: ['5eebf1a3423a364dfc3ed3d712326ba3', 1.47, -1],
      ld2: ['e0a3e745d57716bb120f86bcbf152991', 1.47, -1],
      ld3: ['b09cbaa0f110ed58d78978d8b79377de', 1.47, -1],
      ld4: ['fa5d92545565f89446a518526cd5784f', 1.47, -1],
      ld5: ['559028b5d085ddb9aab95313843a810a', 1.47, -1],
      ld6: ['8c96724b281dd2a205f0983fce3f922a', 1.47, -1],
      ld7: ['5608f4f2ad2a20a7f5b738d69aed8256', 1.47, -1],
      ld8: ['b96cc776e992a84708281dbb92e37537', 1.47, -1],
      ld9: ['7b443836f0faab4a50c3d7f6d1628031', 1.47, -1],
      ld10: ['dda151cf5644ea5d8c7ed52dfbd747d3', 1.47, -1],
      ld11: ['f27eeb32a194f3edfbb31586f36e1978', 1.47, -1],
      ld12: ['9b5454088e37e04e1bde2b8d79d0f9e1', 1.47, -1],
      ld13: ['2855266d44e72f2f91d23eeb657c8dbd', 1.47, -1],
      ld14: ['ae484f67a5d9a1dc427c919346a370b2', 1.47, -1],
      ld15: ['d3fd1e3b29a358635b174bca323c3c22', 1.47, -1],
      ld16: ['ac1c28add42d18a2f8c9961898c3c6f3', 1.47, -1],
      ld17: ['b45a9d199e567e8c9cb281df81bc9c7f', 1.47, -1],
      ld18: ['1658b87a2c2d5030b14e76f235d9f534', 1.47, -1],
      ld19: ['df6b8c6174b8ca8af4f4fb96f0762323', 1.47, -1],
      ld20: ['494d2540b0f7d61888149e2b234ba613', 1.47, -1],
      ld21: ['392b112bef7295470d7ff12414182d8a', 1.47, -1],
      ld22: ['fb9c23e76dd416c7a6ac6a6b8f8c6038', 1.47, -1],
      sl0: ['c4c38efc9c5615bed0a0656fcda3b87f', 1.47, -1],
      sl1: ['f2175ebe2c34f2649e3811e72ab18881', 1.47, -1],
      sl2: ['b2552b618f7d5ec28fbbe43eda059ee6', 1.47, -1],
      sl3: ['f3c8dcc3a372d728e489247412aae0c8', 1.47, -1],
      sl4: ['d3f726b32eb243bb5d1db08656cfd305', 1.47, -1],
      sl5: ['79bf4cc22f719635d7d597ad2b561404', 1.47, -1],
      sl6: ['7a76614894d3e7d40cfaa7cadba007ec', 1.47, -1],
      sl7: ['b6e92953eaa1317814b03774dda7b4a5', 1.47, -1]
    };

    // ---------- renderer ----------
    let renderer;
    try { renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch (err) { renderer = null; }
    if (!renderer) return null;
    renderer.setClearColor(BG, 1);
    const scene = new T.Scene(); scene.background = BG;
    const cam = new T.PerspectiveCamera(40, 1.6, 0.1, 400);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    let total = 0, loaded = 0;
    const loader = new T.TextureLoader();
    const texCache = {};
    const tex = (id) => {
      if (texCache[id]) return texCache[id];
      total++;
      const t = loader.load(B(id), () => { loaded++; }, undefined, () => { loaded++; });
      t.anisotropy = Math.min(4, maxAniso); t.minFilter = T.LinearMipmapLinearFilter;
      texCache[id] = t; return t;
    };
    const aspectOf = (t) => (t.image && t.image.width) ? t.image.width / t.image.height : 1;

    // ---------- helix staircase ----------
    const SA = 0.34, RH = 3.2, SH = 0.3, SPS = 16, NST = 5;
    const helix = (s, out) => out.set(Math.cos(s * SA) * RH, -s * SH, Math.sin(s * SA) * RH);
    const landY = (i) => -i * SPS * SH;

    // ---------- shaders ----------
    const VS = 'varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vD=-mv.z; gl_Position=projectionMatrix*mv; }';
    const FS = [
      'uniform sampler2D map; uniform float uOp, uFocus, uFogN, uFogF, uDof, uHi, uRefl, uBlur; varying vec2 vUv; varying float vD;',
      'void main(){',
      ' float b = clamp(abs(vD-uFocus)*0.3-0.6, 0.0, 3.0)*uDof + uBlur;',
      ' vec3 c = texture2D(map, vUv, b).rgb;',
      ' c = max(c-0.018, 0.0)*1.02;',
      ' float fog = smoothstep(uFogN, uFogF, vD);',
      ' float k = uOp*(1.0-fog)*(1.0+uHi*0.7);',
      ' if(uRefl>0.5) k *= 0.28*pow(clamp(1.0-vUv.y,0.001,1.0), 2.4);',
      ' c *= k; if(max(c.r,max(c.g,c.b))<0.003) discard;',
      ' gl_FragColor = vec4(c, 1.0);',
      '}'
    ].join('\n');
    // the cat: glass on black JPG, its alpha worked out on the GPU (brightness = coverage), so the cat
    // covers what is behind it instead of adding light onto it
    const catFS = FS
      .replace(' c *= k; if(max(c.r,max(c.g,c.b))<0.003) discard;', ' float a = max(max(c.r, c.g), c.b); float al = a*k; if(al<0.003) discard;')
      .replace(' gl_FragColor = vec4(c, 1.0);', ' gl_FragColor = vec4(c / max(a, 0.001), al);');
    const mkMat = (t, o) => {
      o = o || {};
      return new T.ShaderMaterial({
        uniforms: { map: { value: t }, uOp: { value: o.op ?? 1 }, uFocus: { value: 10 }, uFogN: { value: o.fogN ?? 15 }, uFogF: { value: o.fogF ?? 36 }, uDof: { value: o.dof ?? 1 }, uBlur: { value: o.blur ?? 0 }, uHi: { value: 0 }, uRefl: { value: o.refl ? 1 : 0 } },
        vertexShader: VS, fragmentShader: o.cat ? catFS : FS, transparent: true, depthWrite: false, side: T.DoubleSide,
        blending: o.cat ? T.NormalBlending : T.AdditiveBlending
      });
    };
    const geoC = new T.PlaneGeometry(1, 1);
    const geoB = new T.PlaneGeometry(1, 1); geoB.translate(0, 0.5, 0);

    const glassVS = 'varying vec2 vUv; varying vec3 vN, vV, vW, vL; varying float vD; void main(){ vUv=uv; vL=position; vN=normalize(normalMatrix*normal); vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; vec4 mv=viewMatrix*w; vV=normalize(-mv.xyz); vD=-mv.z; gl_Position=projectionMatrix*mv; }';
    const stepFS = [
      'uniform vec3 uCat; uniform float uFogN, uFogF, uT; varying vec2 vUv; varying vec3 vN, vV, vW, vL; varying float vD;',
      'void main(){',
      ' float e = min(min(vUv.x,1.0-vUv.x), min(vUv.y,1.0-vUv.y));',
      ' float line = smoothstep(0.05, 0.0, e);',
      ' float fr = pow(1.0-abs(dot(vN,vV)), 2.2);',
      ' vec3 q = vW-uCat; float glow = exp(-dot(q,q)*0.9);',
      ' float sheen = smoothstep(0.08,0.0,abs(fract(vW.y*0.15+uT*0.05+vW.x*0.04)-0.5))*0.12;',
      ' vec3 col = vec3(0.93,0.6,0.76)*(0.03 + line*0.75 + fr*0.18 + sheen) + vec3(1.0,0.86,0.93)*glow*(0.12+line*0.6);',
      ' col *= 1.0-smoothstep(uFogN, uFogF, vD);',
      ' gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n');
    const discFS = [
      'uniform vec3 uCat; uniform float uFogN, uFogF, uT; varying vec2 vUv; varying vec3 vN, vV, vW, vL; varying float vD;',
      'void main(){',
      ' float r = length(vL.xz);',
      ' float lines = smoothstep(0.035,0.0,abs(r-1.52))*1.0 + smoothstep(0.02,0.0,abs(r-1.12))*0.45 + smoothstep(0.015,0.0,abs(r-0.6))*0.25;',
      ' float rim = smoothstep(0.018,0.0,0.07-abs(vL.y));',
      ' float fr = pow(1.0-abs(dot(vN,vV)), 2.0);',
      ' vec3 q = vW-uCat; float glow = exp(-dot(q,q)*0.7);',
      ' float ripple = (0.5+0.5*sin(r*14.0-uT*1.6))*0.05*(1.0-smoothstep(0.0,1.5,r));',
      ' vec3 col = vec3(0.93,0.6,0.76)*(0.018 + lines*0.5 + rim*0.32 + fr*0.06 + ripple*0.6) + vec3(1.0,0.86,0.93)*glow*0.16;',
      ' col *= 1.0-smoothstep(uFogN, uFogF, vD);',
      ' gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n');
    const glassU = () => ({ uCat: { value: new T.Vector3(0, -99, 0) }, uFogN: { value: 15 }, uFogF: { value: 36 }, uT: { value: 0 } });
    const stepMat = new T.ShaderMaterial({ uniforms: glassU(), vertexShader: glassVS, fragmentShader: stepFS, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    const discMat = new T.ShaderMaterial({ uniforms: glassU(), vertexShader: glassVS, fragmentShader: discFS, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    const stepGeo = new T.BoxGeometry(1.7, 0.1, 0.8);
    const hp = new T.Vector3();
    // phone: where a landing is hidden the stairs simply carry on, so these steps fill its place
    const gapSteps = Array.from({ length: NST }, () => []);
    for (let s = -3; s <= (NST - 1) * SPS + 8; s++) {
      let gap = -1;
      if ((s % SPS + SPS) % SPS <= 1 || (s % SPS + SPS) % SPS >= SPS - 1) { if (s >= -1 && s <= (NST - 1) * SPS + 1) { if (!opts.mobile) continue; gap = Math.round(s / SPS); } }
      const m = new T.Mesh(stepGeo, stepMat); helix(s, hp); m.position.set(hp.x, hp.y - 0.05, hp.z); m.rotation.y = -s * SA; scene.add(m);
      if (gap >= 0) { m.visible = false; gapSteps[gap].push(m); }
    }
    const discGeo = new T.CylinderGeometry(1.55, 1.55, 0.14, 80, 1);
    const landC = [];
    const landM = [];
    for (let i = 0; i < NST; i++) { const m = new T.Mesh(discGeo, discMat); landM.push(m); helix(i * SPS, hp); m.position.set(hp.x, hp.y - 0.07, hp.z); scene.add(m); landC.push(hp.clone()); }
    // central light column
    const colTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 4; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(255,225,238,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 4); return new T.CanvasTexture(c); })();
    const column = new T.Mesh(new T.PlaneGeometry(0.5, 60), new T.MeshBasicMaterial({ map: colTex, color: new T.Color('#C98AA6'), transparent: true, opacity: 0.32, blending: T.AdditiveBlending, depthWrite: false }));
    column.position.set(0, -12, 0); scene.add(column);

    // ---------- glow textures ----------
    const radial = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach((s) => g.addColorStop(s[0], s[1])); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); };
    const glowTex = radial([[0, 'rgba(255,240,248,1)'], [0.25, 'rgba(242,201,214,.55)'], [0.6, 'rgba(212,143,168,.12)'], [1, 'rgba(212,143,168,0)']]);
    const nebTex = radial([[0, 'rgba(255,255,255,.55)'], [0.4, 'rgba(255,255,255,.18)'], [1, 'rgba(255,255,255,0)']]);
    const nebs = [];
    [[0, 4, -14, 34, '#D48FA8', 0.18], [-12, -6, 6, 40, '#8E78B8', 0.16], [10, -14, -6, 40, '#D48FA8', 0.14], [-8, -22, -10, 44, '#9C84C4', 0.16], [0, -32, 0, 70, '#D48FA8', 0.2]].forEach((n) => { const m = new T.Mesh(geoC, new T.MeshBasicMaterial({ map: nebTex, color: new T.Color(n[4]), transparent: true, opacity: n[5], blending: T.AdditiveBlending, depthWrite: false })); m.position.set(n[0], n[1], n[2]); m.scale.set(n[3], n[3] * 0.7, 1); scene.add(m); nebs.push(m); });

    // ---------- decor sprites ----------
    const sprites = [];
    const deco = (key, st, da, r, dy, h, o) => {
      o = o || {};
      const t = tex(A[key]);
      // small pieces next to the arches only layered over them: the stations keep the larger shapes
      if (!o.floor && !o.orbit && (h < 0.8 || dy < 2)) return null;
      // nor at the height of another landing (a piece floating high above one platform crosses the one above it)
      if (!o.floor && !o.orbit) for (let j = 0; j < NST; j++) if (j !== st && Math.abs(landY(st) + dy - landY(j)) < 2.4) return null;
      const th = st * SPS * SA + da;
      const base = new T.Vector3(Math.cos(th) * r, landY(st) + dy, Math.sin(th) * r);
      const m = new T.Mesh(o.floor ? geoB : geoC, mkMat(t, o)); m.position.copy(base); scene.add(m);
      const s = { m, t, h, base, st, floor: !!o.floor, spin: o.spin ?? rnd(-0.12, 0.12), rot: o.rot ?? rnd(-0.3, 0.3), bob: o.bob ?? (o.floor ? 0 : rnd(0.08, 0.2)), ph: rnd(0, 6.28), pulse: 0, orbit: o.orbit || null, refl: null };
      if (o.floor) { const rm = new T.Mesh(geoB, mkMat(t, { refl: true })); scene.add(rm); s.refl = rm; }
      sprites.push(s); return s;
    };
    // 0 hero
    deco('arch', 0, 0.0, 1.95, 0, 3.0, { floor: true });
    deco('planet', 0, -1.0, 7.5, 3.4, 2.8);
    deco('ring', 0, 0.9, 7.6, 1.0, 1.3);
    deco('cube2', 0, -0.35, 5.6, 3.9, 0.7);
    deco('bubL', 0, 1.5, 9.5, 2.8, 1.5);
    deco('star', 0, 0.45, 6.2, 4.4, 0.5, { spin: 0.5 });
    deco('swoosh', 0, -1.6, 8.0, 0.3, 1.3);
    deco('gem', 0, 0.3, 4.6, 1.9, 0.32);
    deco('bubS', 0, -0.6, 4.8, 1.2, 0.28);
    deco('panels', 0, 2.2, 6.0, 2.2, 1.6);
    // 1 experience
    deco('arch', 1, 0.0, 1.95, 0, 3.2, { floor: true });
    deco('crystal', 1, 0.9, 7.5, 2.6, 0.9); deco('curve2', 1, -1.3, 8.5, 3.6, 1.3); deco('cube', 1, -0.6, 6.5, 0.6, 0.7); deco('ribbon', 1, 1.6, 9.5, 0.5, 1.4);
    // 2 skills: planet in the stairwell, gems orbit it
    const pl = deco('planet', 2, 0, 0.001, 1.9, 2.4, { spin: 0, bob: 0.05 });
    // no small pieces orbit the planet: the far background already has them, blurred
    deco('ring', 2, 1.2, 8, 3.2, 1.2); deco('swoosh', 2, -1.2, 8.5, 0.8, 1.2);
    // 3 personal projects (the cards orbit here)
    deco('prism', 3, 1.1, 7.5, 3.4, 1.4);
    deco('octa', 3, -0.9, 7, 3.8, 0.55);
    deco('curve', 3, -1.5, 8.5, 1.2, 1.3);
    deco('cube3', 3, 0.5, 9, -0.6, 0.8);
    // 5 contact
    deco('arch', 4, 0.0, 1.95, 0, 3.3, { floor: true });
    deco('ribbon', 4, -1.1, 8, 3.2, 1.5); deco('swoosh', 4, 1.1, 8, 3.8, 1.3); deco('star', 4, -0.4, 6, 4.2, 0.5, { spin: 0.4 }); deco('star', 4, 0.6, 6.5, 4.8, 0.36, { spin: -0.3 });
    deco('bubL', 4, 1.5, 9, 1.4, 0.9); deco('cube2', 4, -1.7, 8.5, 0.8, 0.7);
    // filler around the whole shaft
    const fill = ['bubS', 'gem', 'octa', 'star', 'cube', 'cube2', 'cube3', 'ringT', 'ring2', 'bubS', 'lens'];
    // the background bits stay beyond the camera's orbit, so they never pass in front of the arches
    for (let i = 0; i < 64; i++) { const st = rnd(-0.2, 5.4), th = rnd(0, 6.28), r = rnd(14, 20); const t = tex(A[fill[i % fill.length]]); const m = new T.Mesh(geoC, mkMat(t, { op: 0.3, blur: 2.6 })); const base = new T.Vector3(Math.cos(th) * r, -st * SPS * SH + rnd(-1, 5), Math.sin(th) * r); m.position.copy(base); scene.add(m); sprites.push({ m, t, h: rnd(0.22, 0.65), base, floor: false, spin: rnd(-0.15, 0.15), rot: rnd(0, 6), bob: rnd(0.08, 0.2), ph: rnd(0, 6.28), pulse: 0, orbit: null, refl: null }); }

    // ---------- particles ----------
    const DN = 1500, dp = new Float32Array(DN * 3), dph = new Float32Array(DN);
    for (let i = 0; i < DN; i++) { const th = rnd(0, 6.28), r = Math.sqrt(Math.random()) * 15; dp[i * 3] = Math.cos(th) * r; dp[i * 3 + 1] = rnd(-34, 8); dp[i * 3 + 2] = Math.sin(th) * r; dph[i] = rnd(0, 6.28); }
    const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dp, 3)); dg.setAttribute('ph', new T.BufferAttribute(dph, 1));
    const dustMat = new T.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uPx: { value: 1 } },
      vertexShader: 'attribute float ph; uniform float uT, uPx; varying float vA; void main(){ vec3 p=position; p.y += sin(uT*0.3+ph)*0.3; p.x += cos(uT*0.2+ph*1.3)*0.3; vec4 mv=modelViewMatrix*vec4(p,1.0); float d=-mv.z; vA=(0.3+0.7*abs(sin(uT*0.8+ph*3.0)))*(1.0-smoothstep(14.0,34.0,d)); gl_PointSize=uPx*(1.0+fract(ph)*2.2)*(13.0/max(d,1.0)); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying float vA; void main(){ vec2 c=gl_PointCoord-0.5; float a=smoothstep(0.5,0.0,length(c))*vA; if(a<0.01) discard; gl_FragColor=vec4(vec3(1.0,0.86,0.92)*a,a); }',
      transparent: true, depthWrite: false, blending: T.AdditiveBlending
    });
    scene.add(new T.Points(dg, dustMat));
    // the abyss: dotted waves far below
    const HX = 110, HZ = 110, hpos = new Float32Array(HX * HZ * 3);
    for (let i = 0; i < HX; i++) for (let j = 0; j < HZ; j++) { const k = (i * HZ + j) * 3; hpos[k] = (i / (HX - 1) - 0.5) * 60; hpos[k + 1] = -31; hpos[k + 2] = (j / (HZ - 1) - 0.5) * 60; }
    const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.BufferAttribute(hpos, 3));
    const hillMat = new T.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uPx: { value: 1 } },
      vertexShader: 'uniform float uT, uPx; varying float vA; void main(){ vec3 p=position; float r=length(p.xz); p.y += sin(r*0.35-uT*0.8)*1.2 + sin(p.x*0.2+uT*0.4)*0.6; vec4 mv=modelViewMatrix*vec4(p,1.0); float d=-mv.z; vA=(1.0-smoothstep(8.0,30.0,r))*(1.0-smoothstep(12.0,40.0,d))*0.9; gl_PointSize=uPx*(26.0/max(d,1.0)); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying float vA; void main(){ vec2 c=gl_PointCoord-0.5; float a=smoothstep(0.5,0.1,length(c))*vA; if(a<0.01) discard; gl_FragColor=vec4(vec3(0.97,0.78,0.88)*a,a); }',
      transparent: true, depthWrite: false, blending: T.AdditiveBlending
    });
    scene.add(new T.Points(hg, hillMat));
    // sparkles
    const SN = 500, sp = new Float32Array(SN * 3), sa = new Float32Array(SN), ssz = new Float32Array(SN), sv = new Float32Array(SN * 3), slife = new Float32Array(SN), smax = new Float32Array(SN);
    let sHead = 0;
    const sgeo = new T.BufferGeometry(); sgeo.setAttribute('position', new T.BufferAttribute(sp, 3)); sgeo.setAttribute('a', new T.BufferAttribute(sa, 1)); sgeo.setAttribute('sz', new T.BufferAttribute(ssz, 1));
    const sparkMat = new T.ShaderMaterial({
      uniforms: { uPx: { value: 1 } },
      vertexShader: 'attribute float a; attribute float sz; uniform float uPx; varying float vA; void main(){ vA=a; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=uPx*sz*(40.0/max(-mv.z,0.5)); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying float vA; void main(){ vec2 c=gl_PointCoord-0.5; float r=length(c); float star=max(0.0,1.0-abs(c.x)*14.0)*max(0.0,1.0-abs(c.y)*2.2)+max(0.0,1.0-abs(c.y)*14.0)*max(0.0,1.0-abs(c.x)*2.2); float a=(smoothstep(0.5,0.0,r)*0.5+star)*vA; if(a<0.01) discard; gl_FragColor=vec4(vec3(1.0,0.84,0.92)*a,a); }',
      transparent: true, depthWrite: false, blending: T.AdditiveBlending
    });
    const sparks = new T.Points(sgeo, sparkMat); sparks.frustumCulled = false; scene.add(sparks);
    const emit = (x, y, z, n, spd, up) => { for (let i = 0; i < n; i++) { const k = sHead; sHead = (sHead + 1) % SN; sp[k * 3] = x; sp[k * 3 + 1] = y; sp[k * 3 + 2] = z; const a = rnd(0, 6.28), e = rnd(-1, 1); sv[k * 3] = Math.cos(a) * spd * rnd(0.3, 1); sv[k * 3 + 1] = (up ?? 0.5) * spd * rnd(0.2, 1) + e * spd * 0.3; sv[k * 3 + 2] = Math.sin(a) * spd * rnd(0.3, 1); slife[k] = 0; smax[k] = rnd(0.6, 1.3); ssz[k] = rnd(0.6, 1.5); } };
    const stepSparks = (dt) => { for (let k = 0; k < SN; k++) { if (smax[k] <= 0) { sa[k] = 0; continue; } slife[k] += dt; const q = slife[k] / smax[k]; if (q >= 1) { smax[k] = 0; sa[k] = 0; continue; } sp[k * 3] += sv[k * 3] * dt; sp[k * 3 + 1] += sv[k * 3 + 1] * dt; sp[k * 3 + 2] += sv[k * 3 + 2] * dt; sv[k * 3] *= 0.96; sv[k * 3 + 1] = sv[k * 3 + 1] * 0.96 - dt * 0.6; sv[k * 3 + 2] *= 0.96; sa[k] = (1 - q) * (q < 0.1 ? q * 10 : 1); } sgeo.attributes.position.needsUpdate = true; sgeo.attributes.a.needsUpdate = true; sgeo.attributes.sz.needsUpdate = true; };
    const waves = [];
    const ringTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 40, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.75, 'rgba(255,235,245,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
    const wave = (x, y, z) => { const m = new T.Mesh(geoC, new T.MeshBasicMaterial({ map: ringTex, color: new T.Color('#F2C9D6'), transparent: true, opacity: 1, blending: T.AdditiveBlending, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.02, z); scene.add(m); waves.push({ m, t: 0 }); };

    // ---------- project cards on an orbit around the stairs ----------
    const toCards = (list) => list.map((p) => ({ k: p.kicker, t: p.title, c: p.image ? null : 'stack', i: p.image, portrait: !!p.portrait, lines: p.lines || [] }));
    let PJ = toCards(opts.projects);
    const cardPaints = [];
    const rr = (x, X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
    const drawSchematic = (x, kind, X, Y, w, h, p) => {
      x.save(); x.translate(X, Y); const sx = w / 1024, sy = h / 640; x.scale(sx, sy);
      const g = x.createLinearGradient(0, 0, 1024, 640); g.addColorStop(0, '#2A1E2C'); g.addColorStop(1, '#140E16'); x.fillStyle = g; x.fillRect(0, 0, 1024, 640);
      if (kind === 'portal') {
        x.fillStyle = 'rgba(255,236,246,.05)'; x.fillRect(0, 0, 230, 640);
        x.fillStyle = '#F4EAF0'; x.font = '600 30px "Inter Tight", sans-serif'; x.fillText('Portal', 36, 70);
        ['Requests', 'SMS', 'Reports', 'Units', 'Exports', 'Audit log', 'Settings'].forEach((s, i) => { x.fillStyle = i === 0 ? '#F2C9D6' : '#9E929B'; x.font = '400 24px "Inter Tight", sans-serif'; x.fillText((i === 0 ? '●  ' : '○  ') + s, 36, 140 + i * 56); });
        const pts = [0.75, 0.68, 0.45, 0.52, 0.3, 0.38, 0.62, 0.42, 0.2, 0.28, 0.14, 0.18], gx = 270, gy = 80, gw = 710, gh = 300;
        const ag = x.createLinearGradient(0, gy, 0, gy + gh); ag.addColorStop(0, 'rgba(212,143,168,.45)'); ag.addColorStop(1, 'rgba(212,143,168,0)');
        x.beginPath(); x.moveTo(gx, gy + gh); pts.forEach((p, i) => x.lineTo(gx + i * gw / (pts.length - 1), gy + p * gh)); x.lineTo(gx + gw, gy + gh); x.fillStyle = ag; x.fill();
        x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo : x.moveTo).call(x, gx + i * gw / (pts.length - 1), gy + p * gh)); x.strokeStyle = '#F2C9D6'; x.lineWidth = 5; x.stroke();
        [['REQUESTS / DAY', '200+'], ['AUTH', 'AD'], ['QUEUE', 'RabbitMQ']].forEach((k, i) => { const bx = 270 + i * 240; x.fillStyle = 'rgba(255,236,246,.07)'; x.fillRect(bx, 430, 220, 150); x.fillStyle = '#9E929B'; x.font = '500 18px "JetBrains Mono", monospace'; x.fillText(k[0], bx + 20, 472); x.fillStyle = '#F4EAF0'; x.font = '300 50px "Inter Tight", sans-serif'; x.fillText(k[1], bx + 20, 545); });
      } else if (kind === 'stack') {
        const slug = (p.t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project';
        x.fillStyle = '#9E929B'; x.font = '500 24px "JetBrains Mono", monospace'; x.fillText('~/' + slug + ' $', 50, 70);
        x.font = '500 30px "JetBrains Mono", monospace';
        x.fillStyle = '#F2C9D6'; x.fillText('$ docker compose up', 50, 140);
        (p.lines || []).slice(0, 6).forEach((l, i) => { x.fillStyle = '#E6DAE2'; x.fillText('> ' + l, 50, 206 + i * 66); x.fillStyle = '#E8CFA8'; x.fillText('ok', 900, 206 + i * 66); });
      } else if (kind === 'term') {
        x.fillStyle = '#9E929B'; x.font = '500 24px "JetBrains Mono", monospace'; x.fillText('~/parser $', 50, 70);
        ['$ POST /upload-sdr-file  cdr.csv', '> stream 64KB chunks + readline', '> batch 1000 rows, params < 65,535', '> INSERT ... COMMIT every 20 batches', '> new column? ALTER via information_schema', '> error? ROLLBACK, file to failed/', '> done. file moved to history/'].forEach((l, i) => { x.fillStyle = l[0] === '$' ? '#F2C9D6' : (i === 6 ? '#E8CFA8' : '#E6DAE2'); x.font = '500 30px "JetBrains Mono", monospace'; x.fillText(l, 50, 140 + i * 66); });
      } else {
        x.fillStyle = '#F2C9D6'; x.beginPath(); x.arc(64, 70, 10, 0, 6.28); x.fill(); x.fillStyle = '#F4EAF0'; x.font = '500 34px "Inter Tight", sans-serif'; x.fillText('Live campaigns', 92, 82); x.fillStyle = '#9E929B'; x.font = '500 22px "JetBrains Mono", monospace'; x.fillText('WebSocket', 830, 80);
        [['Campaign A', 'sending', 0.86], ['Campaign B', 'sending', 0.64], ['Campaign C', 'queued', 0.38], ['Campaign D', 'done', 1]].forEach((r, i) => { const y = 175 + i * 115; x.fillStyle = '#B9A9B5'; x.font = '500 24px "JetBrains Mono", monospace'; x.fillText(r[0], 50, y); x.fillText(r[1], 850, y); x.fillStyle = 'rgba(255,236,246,.08)'; x.fillRect(50, y + 24, 924, 18); const bg = x.createLinearGradient(50, 0, 974, 0); bg.addColorStop(0, '#B9A3D6'); bg.addColorStop(0.5, '#D48FA8'); bg.addColorStop(1, '#F2C9D6'); x.fillStyle = bg; x.fillRect(50, y + 24, 924 * r[2], 18); });
      }
      x.restore();
    };
    // Screenshots differ a lot in brightness: scale each so a white app does not bloom into a white card.
    const gainOf = (im) => {
      try {
        const c = document.createElement('canvas'); c.width = c.height = 24; const x = c.getContext('2d');
        x.drawImage(im, 0, 0, 24, 24); const d = x.getImageData(0, 0, 24, 24).data; let s = 0;
        for (let k = 0; k < d.length; k += 4) s += (0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]) / 255;
        return clamp(0.4 / Math.max(0.05, s / (d.length / 4)), 0.45, 1.1);
      } catch (e) { return 0.8; }
    };
    const fitFont = (x, text, max, weight, size, fam) => {
      let fs = size; x.font = weight + ' ' + fs + 'px ' + fam;
      while (fs > 20 && x.measureText(text).width > max) { fs -= 2; x.font = weight + ' ' + fs + 'px ' + fam; }
    };
    const makeCard = (p0, i) => {
      const P = p0.portrait, CW = P ? 760 : 1024, CH = P ? 1024 : 760;
      const c = document.createElement('canvas'); c.width = CW; c.height = CH; const x = c.getContext('2d');
      const t = new T.CanvasTexture(c); t.anisotropy = Math.min(4, maxAniso);
      let img = null, gain = 1;
      const paint = () => {
        const p = PJ[i], im = img;
        x.clearRect(0, 0, CW, CH);
        const g = x.createLinearGradient(0, 0, 0, CH); g.addColorStop(0, '#2B1F2D'); g.addColorStop(1, '#161018'); x.fillStyle = g; rr(x, 0, 0, CW, CH, 44); x.fill();
        const IX = 34, IY = 34, IW = CW - 68, IH = P ? 780 : 540;
        x.save(); rr(x, IX, IY, IW, IH, 26); x.clip();
        if (im) {
          x.fillStyle = '#1A131C'; x.fillRect(IX, IY, IW, IH);
          const sc = Math.max(IW / im.width, IH / im.height); x.save(); x.filter = 'blur(22px) brightness(' + (gain * 0.5).toFixed(2) + ')'; x.drawImage(im, IX + (IW - im.width * sc) / 2, IY + (IH - im.height * sc) / 2, im.width * sc, im.height * sc); x.restore();
          const sf = Math.min(IW / im.width, IH / im.height); x.save(); x.filter = 'brightness(' + gain.toFixed(2) + ') contrast(1.05)'; x.drawImage(im, IX + (IW - im.width * sf) / 2, IY + (IH - im.height * sf) / 2, im.width * sf, im.height * sf); x.restore();
        } else if (p.c) drawSchematic(x, p.c, IX, IY, IW, IH, p);
        x.restore();
        x.strokeStyle = 'rgba(242,201,214,.35)'; x.lineWidth = 2; rr(x, IX, IY, IW, IH, 26); x.stroke();
        const ty = IY + IH, kick = String(i + 1).padStart(2, '0') + '  ·  ' + p.k;
        x.fillStyle = '#E2C29E'; fitFont(x, kick, CW - 88, 500, 24, '"JetBrains Mono", monospace'); x.fillText(kick, 44, ty + 56);
        x.fillStyle = '#F4EAF0'; fitFont(x, p.t, CW - 84, 400, 52, '"Inter Tight", sans-serif'); x.fillText(p.t, 42, ty + 128);
        t.needsUpdate = true;
      };
      if (p0.i) { const im = new Image(); im.onload = () => { gain = gainOf(im); img = im; paint(); }; im.src = p0.i; }
      paint(); cardPaints.push(paint);
      return t;
    };
    const cardFS = [
      'uniform sampler2D map; uniform float uOp, uFocus, uHi, uT, uAsp; varying vec2 vUv; varying float vD;',
      'float rbox(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.0))+min(max(q.x,q.y),0.0)-r; }',
      'void main(){',
      ' vec2 p=(vUv-0.5)*vec2(uAsp,1.0); float d=rbox(p, vec2(0.5*uAsp,0.5)-0.003, 0.058);',
      ' float b = clamp(abs(vD-uFocus)*0.25-0.5,0.0,2.5);',
      ' vec4 tc = texture2D(map, vUv, b);',
      ' vec3 c = tc.rgb*(0.8+0.35*uHi);',
      ' float edge = smoothstep(0.012,0.0,abs(d+0.004));',
      ' float sweep = smoothstep(0.1,0.0,abs(fract(uT*0.1+vUv.x*0.4-vUv.y*0.3)-0.5))*0.12;',
      ' c += vec3(1.0,0.82,0.9)*(edge*(0.5+0.8*uHi)+sweep*tc.a);',
      ' float a = clamp(tc.a + edge, 0.0, 1.0)*uOp*(1.0-smoothstep(18.0,36.0,vD));',
      ' if(a<0.004) discard; gl_FragColor=vec4(c,a);',
      '}'
    ].join('\n');
    const cards = PJ.map((p, i) => {
      const m = new T.Mesh(p.portrait ? new T.PlaneGeometry(1.5, 2.02) : new T.PlaneGeometry(2.2, 1.63), new T.ShaderMaterial({ uniforms: { map: { value: makeCard(p, i) }, uOp: { value: 1 }, uFocus: { value: 10 }, uHi: { value: 0 }, uT: { value: 0 }, uAsp: { value: p.portrait ? 760 / 1024 : 1024 / 760 } }, vertexShader: VS, fragmentShader: cardFS, transparent: true, depthWrite: false, side: T.DoubleSide }));
      scene.add(m); return { m, hi: 0, ph: i * 1.1, tall: !!p.portrait };
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => cardPaints.forEach((paint) => paint()));
    let activePj = 0, orbitBase = 0;

    const openPj = (i) => { activePj = i; };
    const setPj = (i) => { if (i === activePj) return; openPj(i); opts.onSelectProject(i); };

    // ---------- cat ----------
    // at start only sitting, side walk and jump (they count towards the loading ring); the rest
    // follows in the background once the first frame of the scene is on screen
    const CAT_START = /^(si|k|jx)\d/;
    const catTex = {}; Object.keys(CAT).forEach((k) => { if (CAT_START.test(k)) catTex[k] = tex(CAT[k][0]); });
    let catRestQueued = false;
    const loadCatRest = () => {
      catRestQueued = true;
      Object.keys(CAT).forEach((k) => {
        if (catTex[k]) return;
        const t = loader.load(B(CAT[k][0])); t.anisotropy = Math.min(4, maxAniso); t.minFilter = T.LinearMipmapLinearFilter; catTex[k] = t;
      });
    };
    const catMat = mkMat(catTex.si0, { fogN: 30, fogF: 60, dof: 0.4, cat: true });
    const catRMat = mkMat(catTex.si0, { refl: true, fogN: 30, fogF: 60, dof: 0.4, cat: true });
    const catM = new T.Mesh(geoB, catMat), catR = new T.Mesh(geoB, catRMat);
    scene.add(catM); scene.add(catR);
    // a second cat sprite, only for cross-fading between two poses (the old one fades out under/over the new one)
    const catXMat = mkMat(catTex.si0, { fogN: 30, fogF: 60, dof: 0.4, cat: true }), catX = new T.Mesh(geoB, catXMat);
    catX.visible = false; scene.add(catX);
    const opOf = (k) => (/^(w|fw|jx|j|k|aw|rn|rx|tr|ld|sl|si|st|tl|wa|sx)\d/.test(k) ? 1 : 0.72);
    const pool = new T.Mesh(geoC, new T.MeshBasicMaterial({ map: glowTex, color: new T.Color('#E7A9C2'), transparent: true, opacity: 0.4, blending: T.AdditiveBlending, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; scene.add(pool);
    const orb = new T.Mesh(geoC, new T.MeshBasicMaterial({ map: glowTex, color: new T.Color('#FFE6F0'), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); scene.add(orb);
    const cat = { s: 0, ox: 0.2, oz: 0, tx: 0.2, tz: 0, y: 0, vy: 0, air: false, face: -1, pose: 'si0', cls: 'idle', clsT: 0, want: 'idle', frame: 0, frameT: 0, lastStep: 0, act: 'sit', actUntil: 0, idleT: 0, landT: 0, emitT: 0, catchCd: 0, hopCd: 0, vx: 0, vz: 0, prev: new T.Vector3(), init: false, dist: 0, jumpT: -1, jl: false, turnT: -1, turnFrom: 1, trI: 9.5, flipT: -9, sideS: 0, fwdS: 0, baseOp: 1, fade: 1, tp: null, v: 0, run: false, xfFrom: '', xfK: 0, xfT: 9, xfFlip: 1, lastAnim: '', clsSwitchT: -9, xfDur: 0.2, xfA0: 1, clipT0: 0, runHold: 0, view: 'side', viewT: -9, lookEnd: -9, looking: false, stepOut: 0, sxT: -99 };
    // idle animations played forward then back (ping-pong), so each ends in the pose it began with;
    // [name of frame i, frame count, seconds per frame, hold on the last frame]
    const pad2 = (i) => String(i).padStart(2, '0');
    const ANIM = {
      // sx: sit → stretch lying → sit again, played once forward (it starts and ends sitting)
      stretch: [(i) => 'sx' + pad2(i), 60, 0.083, 0.1, true],
      tail: [(i) => 'tl' + pad2(i), 30, 0.1, 0.1],
      wash: [(i) => 'wa' + pad2(i), 34, 0.09, 0.1],
    };
    const animT = (a) => (ANIM[a][4] ? ANIM[a][1] : 2 * (ANIM[a][1] - 1)) * ANIM[a][2] + ANIM[a][3];
    const sitF = (t) => { const n = Math.floor(t / 0.16) % 8; return 'si' + (n < 5 ? n : 8 - n); };
    // sitting runs on its own clock: it always starts at si0 instead of a random frame of the page clock
    const sitPose = (t) => (groupOf(cat.pose) === 'si' ? sitF(t - cat.clipT0) : 'si0');
    // which animation a frame belongs to ('si3' -> 'si', 'tl07' -> 'tl')
    const groupOf = (k) => k.replace(/\d+$/, '');
    // Every sprite is lowered by its animation's empty margin under the paws, so all of them stand on the
    // same point (measured on the frames; the walk 'k' has the least margin and is the reference).
    const FEET = { si: 0.064, tl: 0.068, wa: 0.069, sx: 0.068, st: 0.044, tr: 0.053, aw: 0.05, fw: 0.028, ld: 0.066, sl: 0.089, rx: 0.016, jx: 0.019, k: 0 };
    const feetOf = (k) => FEET[groupOf(k)] ?? 0;
    // cross-fade between two animations: the old frame fades out while the new one already plays.
    // 0.2 s; 0.12 for the jump (it must stay sharp), 0.15 into / out of the stretch, 0.25 for the slow ones
    const xfDur = (a, b) => {
      const g = [groupOf(a), groupOf(b)];
      if (g.includes('jx')) return 0.12;
      if (g.includes('sx')) return 0.15;
      if (g.some((x) => x === 'st' || x === 'ld' || x === 'sl' || x === 'tr')) return 0.25;
      return 0.2;
    };
    const flipOf = (k, face) => { const c = CAT[k]; return !c || c[2] === 0 ? 1 : (c[2] === face ? 1 : -1); };
    // start a cross-fade from what is on screen now. If a fade is still running, the layer that shows more stays
    // as the one fading out (with its current strength): the other one, barely visible, is dropped
    const startXf = (from, flip, dur) => {
      if (cat.xfT < cat.xfDur && cat.xfFrom) {
        const q = xfIn(), oldA = cat.xfA0 * (1 - q);
        if (oldA >= q) { cat.xfT = 0; cat.xfDur = dur; cat.xfA0 = oldA; return; }
        cat.xfA0 = q;
      } else cat.xfA0 = 1;
      cat.xfFrom = from; cat.xfFlip = flip; cat.xfT = 0; cat.xfDur = dur;
    };
    const ss01 = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const xfIn = () => ss01(cat.xfT / cat.xfDur);
    const setPose = (k) => {
      if (cat.pose === k || !catTex[k] || !catTex[k].image) return; // not loaded yet: keep the last pose
      if (groupOf(k) !== groupOf(cat.pose) && catTex[cat.pose] && catTex[cat.pose].image) {
        // no hold here: the minimum time in a pose is kept by the movement classes (clsSwitchT); a hold on the
        // sprite froze the frame while the cat moved (it slid sitting or stopped mid-step)
        cat.clipT0 = tNow; // every clip starts on its own clock
        startXf(cat.pose, flipOf(cat.pose, cat.face), xfDur(cat.pose, k));
      }
      cat.pose = k; catMat.uniforms.map.value = catTex[k]; catRMat.uniforms.map.value = catTex[k]; cat.baseOp = opOf(k);
    };

    // ---------- intro: the cat sits in a loading ring. When everything is loaded the veil fades while it crouches,
    // then the same sprite leaps along an arc to the spot on screen where the first landing is, growing or shrinking
    // to the 3D cat's size, and the 3D cat takes over in the same pose to land and turn. One unbroken move. ----------
    const intro = $('[data-intro]'), pct = $('[data-pct]'), icat = $('[data-icat]'), iport = $('[data-iport]'), iring = $('[data-iring]');
    const fades = intro ? Array.from(intro.querySelectorAll('[data-ifade]')) : [];
    const introOn = self.props.intro !== false && !still();
    let introT = 0, introDone = !introOn, introGone = !introOn, iShown = 0, jumpAt = -1;
    if (!introOn && intro) intro.style.display = 'none';
    if (!introOn && icat) icat.style.display = 'none';
    const leap = { on: introOn, t: -1, landed: false, face: 1, hidden: introOn, s0: 0 };
    // The cat lands on the landing the camera is at: after a reload the browser may restore the scroll
    // to any section, so the target is that station's landing, not always the first one.
    const LEAP_UP = 2.2; // a skipped intro: the cat hops down from the step this far above the landing
    let lastU = 0; // the camera's station parameter, updated every frame
    let goal = -1, goalT = 0, camS = 0;
    let camRate = 3, catEdge = 0, expAdj = 0, expZone = null, expZoneT = -9;
    // the middle of the free gap between two panels, in NDC x (-1..1), or null when they are not on screen
    const gapBetween = (a, b) => {
      const A = R.querySelector(a), Bx = R.querySelector(b); if (!A || !Bx) return null;
      const ra = A.getBoundingClientRect(), rb = Bx.getBoundingClientRect(), W0 = window.innerWidth;
      if (!ra.width || !rb.width || rb.left <= ra.right) return null;
      return ((ra.right + rb.left) / 2) / W0 * 2 - 1;
    }; // the cat's target landing, when it last changed, the camera's position on the stairs
    // the section that takes up most of the screen; if none fills half of it, keep the current one
    const currentSection = () => {
      const vh = window.innerHeight; let best = goal < 0 ? 0 : goal, bestV = 0;
      secs.forEach((el, k) => { const r = el.getBoundingClientRect(); const v = Math.min(r.bottom, vh) - Math.max(r.top, 0); if (v > bestV) { bestV = v; best = k; } });
      return bestV > vh * 0.5 || goal < 0 ? clamp(best, 0, NST - 1) : goal;
    };
    const leapBase = () => clamp(Math.round(lastU), 0, NST - 1) * SPS;
    // The sprites are glass-on-black JPGs; the 2D cat hides the black with mix-blend-mode: screen.
    const sprite = (id) => ({ src: B(id) });
    const sImgs = [], jImgs = [], rImgs = {};
    if (introOn) {
      for (let i = 0; i < 30; i += 2) sImgs.push(sprite(CAT['tl' + pad2(i)][0])); // tl00, tl02 … tl28
      for (let i = 0; i <= 10; i++) jImgs.push(sprite(CAT['jx' + i][0]));
      for (const i of [5, 6, 7, 8]) rImgs[i] = sprite(CAT['rx' + i][0]);
      // the 2D leap frames are plain <img> sources: warm the cache so the leap never shows an empty frame
      [...jImgs, ...[5, 6, 7, 8].map((i) => rImgs[i])].forEach((x) => { const im = new Image(); im.src = x.src; }); // rx5–8: the stretched leap from the run cycle
    }
    const endIntro = () => { introDone = true; introGone = true; if (intro) intro.style.display = 'none'; };
    const finishIntro = () => { // SKIP
      if (introDone) return; introDone = true; leap.hidden = false; leap.t = -0.2;
      if (icat) { icat.style.transition = 'opacity .6s'; icat.style.opacity = '0'; }
      if (intro) { intro.classList.add('out'); setTimeout(() => { intro.style.display = 'none'; introGone = true; }, 700); }
    };
    on($('[data-skip]'), 'click', finishIntro);
    const setI = (im, h, face, tilt = 0) => {
      if (!im || !im.src) return;
      if (icat.dataset.src !== im.src) { icat.src = im.src; icat.dataset.src = im.src; }
      icat.style.height = h.toFixed(1) + 'px';
      icat.style.transform = 'translate(-50%, -100%) rotate(' + (face * tilt).toFixed(2) + 'deg) scaleX(' + face + ')';
    };
    const foot = new T.Vector3(), head = new T.Vector3();
    // where the landed cat's feet are on screen, and how tall it is there, in stage pixels
    const landingOnScreen = (w, h) => {
      helix(leap.s0, foot); head.copy(foot); head.y = foot.y + CAT.jx18[1] * clamp((self.props.catSize || 100) / 100, 0.6, 1.6);
      foot.project(cam); head.project(cam);
      return { x: (foot.x + 1) / 2 * w, y: (1 - foot.y) / 2 * h, h: (foot.y - head.y) / 2 * h * -1 };
    };
    let jumpFrom = null, iPos = 0, iDir = 1; // tail frame position in the ring (0…14) and its direction
    const stepIntro = (dt) => {
      if (introGone || !intro || introDone) return;
      introT += dt;
      const prog = total ? loaded / total : 1;
      const ready = prog >= 0.98 || introT > 6;
      const vw = intro.clientWidth || 1440, vh = intro.clientHeight || 900, D = Math.min(vh * 0.46, 420), H0 = D * 0.5, footY = vh * 0.52 + D * 0.33;
      if (jumpAt < 0) {
        iShown = Math.min(Math.min(prog, 1), introT / 1.8, iShown + dt * 0.9);
        pct.textContent = String(Math.floor(iShown * 100)).padStart(2, '0');
        iring.style.strokeDashoffset = (307.9 * (1 - ss(0, 1, iShown))).toFixed(2);
        // tail swish, forward and back: tl00 → tl28 → tl00, 0.2 s a frame (every second frame of the set).
        // Once loading is done the tail goes straight back to tl00 (quickly, the short way) instead of
        // finishing its cycle, so the cat leaves the ring right after 100.
        const done = iShown >= 0.999 && ready && introT > 1.9;
        if (done) iPos = Math.max(0, iPos - dt / 0.06);
        else { iPos += dt / 0.2 * iDir; if (iPos >= 14) { iPos = 14; iDir = -1; } else if (iPos <= 0) { iPos = 0; iDir = 1; } }
        const a = 1, fi = Math.round(iPos); // already on screen from the HTML: no fade-in
        setI(sImgs[fi], H0 * CAT.tl00[1] / CAT.si0[1], 1);
        icat.style.left = (vw / 2).toFixed(1) + 'px'; icat.style.top = footY.toFixed(1) + 'px';
        icat.style.opacity = a.toFixed(3); iport.style.opacity = a.toFixed(3);
        // leave the ring only once the tail is back at tl00, so the crouch follows without a jump
        if (done && iPos <= 0) { jumpAt = introT; intro.style.pointerEvents = 'none'; }
        return;
      }
      const q = introT - jumpAt, veil = 1 - ss(0, 0.5, q);
      // the black veil, ring and labels fade; the cat stays
      intro.style.backgroundColor = 'rgba(0,0,0,' + veil.toFixed(3) + ')';
      iport.style.opacity = veil.toFixed(3); pct.style.opacity = veil.toFixed(3); fades.forEach((el) => (el.style.opacity = veil.toFixed(3)));
      const land = landingOnScreen(vw, vh);
      const face = land.x >= vw / 2 ? 1 : -1; leap.face = face;
      const h0 = H0 * 2.25 / 1.4; // the jump sprites are framed taller than the sitting ones
      const CROUCH = 0.5, FLIGHT = 0.75;
      if (q < CROUCH) { setI(jImgs[Math.min(10, Math.floor(q / 0.05))], h0, face); return; }
      const f = Math.min(1, (q - CROUCH) / FLIGHT);
      if (!jumpFrom) jumpFrom = { x: vw / 2, y: footY };
      // a level leap down and to the side, like taking the stairs in one bound: no tilt
      const lift = vh * 0.03;
      const x = lerp(jumpFrom.x, land.x, f);
      const y = lerp(jumpFrom.y, land.y, Math.pow(f, 1.5)) - Math.sin(f * Math.PI) * lift;
      const rH = CAT.rx6[1], hFrom = H0 * rH / CAT.si0[1], hTo = land.h * rH / CAT.jx18[1];
      setI(rImgs[f < 0.12 ? 5 : f < 0.68 ? 6 : f < 0.86 ? 7 : 8], lerp(hFrom, hTo, f), face);
      icat.style.left = x.toFixed(1) + 'px'; icat.style.top = y.toFixed(1) + 'px';
      if (f >= 1) { // hand over to the 3D cat, same pose, same place
        icat.style.opacity = '0';
        leap.hidden = false; leap.t = 1.15; leap.landed = false;
        endIntro();
      }
    };

    // ---------- scroll ----------
    const secs = $$('[data-sec]'), ins = $$('[data-in]'), dots = $$('[data-dot]');
    let secIdx = 0, secLocal = 0;
    const readScroll = () => {
      const rb = R.getBoundingClientRect(), vh = stage.getBoundingClientRect().height || 900;
      const y = -rb.top;
      let i = 0; for (let j = 0; j < secs.length; j++) if (secs[j].offsetTop <= y + 1) i = j;
      const top = secs[i].offsetTop, nextTop = i < secs.length - 1 ? secs[i + 1].offsetTop : top + secs[i].offsetHeight;
      secIdx = i; secLocal = clamp((y - top) / Math.max(1, nextTop - top - (i === secs.length - 1 ? vh : 0)), 0, 1);
    };
    // Text, dots and cat all follow one "active section" (goal). Every frame the text eases towards its
    // end state for the current goal, so a fast fling can never leave a section half-shown.
    const insOp = ins.map(() => -1);
    const showSections = (dt, instant) => {
      if (!opts.mobile) ins.forEach((el, j) => {
        const want = j === goal ? 1 : 0;
        insOp[j] = insOp[j] < 0 || instant ? want : insOp[j] + (want - insOp[j]) * Math.min(1, dt * 7);
        if (Math.abs(insOp[j] - want) < 0.005) insOp[j] = want;
        const op = insOp[j];
        el.style.opacity = op.toFixed(3);
        el.style.transform = 'translateY(' + ((1 - op) * 30).toFixed(1) + 'px)';
        el.style.visibility = op < 0.02 ? 'hidden' : 'visible';
      });
      dots.forEach((d, j) => { d.style.color = j === goal ? '#F2C9D6' : '#8E7F8A'; d.style.transform = j === goal ? 'translateX(-8px)' : ''; });
    };
    // when the scroll comes to rest (scrollend, or 150 ms without scroll events) the active section is
    // settled at once, without the 0.4 s anti-jitter wait
    let lastScrollAt = 0, scrollEnded = false;
    const onScrollTick = () => { lastScrollAt = performance.now(); };
    const onScrollEnd = () => { scrollEnded = true; };
    window.addEventListener('scroll', onScrollTick, { passive: true });
    window.addEventListener('scrollend', onScrollEnd);
    $$doc('[data-go]').forEach((a) => on(a, 'click', (e) => { e.preventDefault(); const s = secs[+a.dataset.go]; const rb = R.getBoundingClientRect(); window.scrollTo({ top: window.scrollY + rb.top + s.offsetTop + 2, behavior: 'smooth' }); }));
    on($doc('[data-top]'), 'click', (e) => { e.preventDefault(); const rb = R.getBoundingClientRect(); window.scrollTo({ top: window.scrollY + rb.top, behavior: 'smooth' }); });

    // ---------- pointer ----------
    const M = { nx: 0, ny: 0, sx: 0, sy: 0, in: false, moved: -1e9, x: 0, y: 0, rx: 0, ry: 0 };
    const ray = new T.Raycaster(), ndc = new T.Vector2(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0), hitP = new T.Vector3();
    let tNow = 0, laser = false, caught = 0;
    const cur = $('[data-cur]');
    const onMove = (e) => {
      const r = stage.getBoundingClientRect();
      M.x = e.clientX - r.left; M.y = e.clientY - r.top;
      M.nx = (M.x / r.width) * 2 - 1; M.ny = -(M.y / r.height) * 2 + 1; M.in = M.y >= 0 && M.y <= r.height;
      if (Math.hypot(M.x - M.rx, M.y - M.ry) > 6) { M.moved = tNow; M.rx = M.x; M.ry = M.y; }
      cur.style.transform = 'translate3d(' + M.x + 'px,' + M.y + 'px,0)'; if (!laser) cur.style.opacity = '1';
    };
    const pickPlane = (y) => { ndc.set(M.nx, M.ny); ray.setFromCamera(ndc, cam); plane.constant = -y; return ray.ray.intersectPlane(plane, hitP) ? hitP : null; };
    const scoreEl = $('[data-score]');
    const onClick = (e) => {
      if (e.target.closest && e.target.closest('a,button,canvas,input')) return;
      if (!introDone || leap.on) return;
      ndc.set(M.nx, M.ny); ray.setFromCamera(ndc, cam);
      const hits = ray.intersectObjects([catM, ...cards.map((c) => c.m), ...sprites.map((s) => s.m)], false);
      if (hits.length) {
        const o = hits[0].object;
        if (o === catM) { if (laser) { if (!cat.air) { cat.air = true; cat.vy = 4.6; } } else if (cat.jumpT < 0 && !cat.air) cat.jumpT = 0; emit(catM.position.x, catM.position.y + 0.8, catM.position.z, 30, 2, 0.8); return; }
        const ci = cards.findIndex((c) => c.m === o); if (ci >= 0) { setPj(ci); return; }
        const s = sprites.find((q) => q.m === o); if (s) { s.pulse = 1; emit(o.position.x, o.position.y, o.position.z, 26, 2.2, 0.3); return; }
      }
      const L = landC[nearLand()], p = pickPlane(L.y);
      if (p && Math.hypot(p.x - L.x, p.z - L.z) < 1.6) { wave(p.x, L.y, p.z); emit(p.x, L.y + 0.1, p.z, 14, 1.4, 0.9); }
    };
    const nearLand = () => clamp(Math.round(cat.s / SPS), 0, NST - 1);

    // ---------- post: bloom + chroma + grain ----------
    let W = 2, H = 2, PR = 1;
    const rtOpts = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, type: T.HalfFloatType };
    const rtScene = new T.WebGLRenderTarget(2, 2, Object.assign({ samples: 4 }, rtOpts));
    const rtA = new T.WebGLRenderTarget(2, 2, rtOpts), rtB = new T.WebGLRenderTarget(2, 2, rtOpts);
    const fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsScene = new T.Scene();
    const fsVS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }';
    const brightM = new T.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: fsVS, fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ vec3 c=texture2D(t,vUv).rgb; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(0.38,0.9,l),1.0); }' });
    const blurM = new T.ShaderMaterial({ uniforms: { t: { value: null }, dir: { value: new T.Vector2() } }, vertexShader: fsVS, fragmentShader: 'uniform sampler2D t; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 c=texture2D(t,vUv).rgb*0.227; c+=texture2D(t,vUv+dir*1.384).rgb*0.316; c+=texture2D(t,vUv-dir*1.384).rgb*0.316; c+=texture2D(t,vUv+dir*3.230).rgb*0.070; c+=texture2D(t,vUv-dir*3.230).rgb*0.070; gl_FragColor=vec4(c,1.0); }' });
    const compM = new T.ShaderMaterial({
      uniforms: { tS: { value: null }, tB: { value: null }, uBloom: { value: 1.15 }, uCA: { value: 0 }, uT: { value: 0 }, uRes: { value: new T.Vector2() } },
      vertexShader: fsVS,
      fragmentShader: [
        'uniform sampler2D tS, tB; uniform float uBloom, uCA, uT; uniform vec2 uRes; varying vec2 vUv;',
        'void main(){ vec2 d=vUv-0.5; float r=length(d); vec2 o=d*(0.003+uCA)*r*2.2;',
        ' vec3 c=vec3(texture2D(tS,vUv+o).r, texture2D(tS,vUv).g, texture2D(tS,vUv-o).b);',
        ' c += texture2D(tB,vUv).rgb*uBloom;',
        ' c *= 1.0-smoothstep(0.45,0.98,r)*0.55;',
        ' float n=fract(sin(dot(vUv*uRes+fract(uT)*91.7,vec2(12.9898,78.233)))*43758.5453); c += (n-0.5)*0.025;',
        ' c = c/(1.0+c*0.15);',
        ' gl_FragColor=vec4(c,1.0); }'
      ].join('\n')
    });
    const fsQuad = new T.Mesh(new T.PlaneGeometry(2, 2), compM); fsScene.add(fsQuad);
    const pass = (m, target) => { fsQuad.material = m; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); };
    const resize = () => {
      const r = stage.getBoundingClientRect();
      // phone: the address bar showing or hiding changes only the height a little; keep the scene as it is
      if (opts.mobile && W > 2 && Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 150) return;
      W = Math.max(2, r.width); H = Math.max(2, r.height); PR = Math.min(opts.mobile ? 1.25 : 1.5, window.devicePixelRatio || 1);
      renderer.setPixelRatio(PR); renderer.setSize(W, H, false);
      cam.aspect = W / H; cam.updateProjectionMatrix();
      rtScene.setSize(Math.round(W * PR), Math.round(H * PR));
      const bw = Math.max(2, Math.round(W * PR / 4)), bh = Math.max(2, Math.round(H * PR / 4)); rtA.setSize(bw, bh); rtB.setSize(bw, bh);
      compM.uniforms.uRes.value.set(W * PR, H * PR);
      [hillMat, dustMat, sparkMat].forEach((m) => { m.uniforms.uPx.value = PR * (H / 900); });
    };
    let fxOn = true;
    const fxBtn = $doc('[data-fx]'), knob = $doc('[data-knob]');
    on(fxBtn, 'click', () => { fxOn = !fxOn; fxBtn.setAttribute('aria-pressed', String(fxOn)); knob.style.left = fxOn ? '18px' : '2px'; });

    // ---------- camera framing per station: [shift left in view, shift up] ----------
    const FR = opts.mobile ? [[0, -3.2], [0, -3.2], [0, -3.0], [0, -3.2], [0, -2.9]] /* phone: landing in the top ~third */ : [[2.7, 0.3], [-0.2, 0.1], [0, 0.6], [0.3, 0.4], [0, 1.0]];
    const camPos = new T.Vector3(), camLook = new T.Vector3(), cp = new T.Vector3(), ct = new T.Vector3(), up = new T.Vector3(0, 1, 0), rv = new T.Vector3(), dv = new T.Vector3(), tmp = new T.Vector3(), cpos = new T.Vector3();
    let last = performance.now(), raf = 0, camInit = false;

    const frame = (ts) => {
      const now = ts || performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
      const frozen = still();
      if (!frozen) tNow += dt;
      const t = tNow;
      stepIntro(dt);
      readScroll();

      // The cat's goal is the landing of the section that fills most of the screen (over half of it).
      // It changes at most every 0.4 s, so a trembling finger can't make the cat dither.
      const cand = currentSection();
      if (goal < 0) { // first frame: start right there, also after a reload deep in the page
        goal = cand; goalT = t; cat.s = goal * SPS; cat.y = landY(goal); camS = cat.s;
      } else if (cand !== goal) {
        const settled = scrollEnded || now - lastScrollAt > 150;
        if (settled || t - goalT >= 0.4) { goal = cand; goalT = t; }
      }
      scrollEnded = false;
      showSections(dt, frozen);
      // the camera follows the cat (not the scroll), smoothly
      // the camera follows the cat; when the cat nears the edge of the frame it catches up faster
      camS += (cat.s - camS) * Math.min(1, dt * camRate);
      const u = clamp(camS / SPS, 0, NST - 1);
      const i = Math.min(Math.floor(u), NST - 1), j = Math.min(i + 1, NST - 1);
      const e = u - i, travel = Math.sin(e * Math.PI) * (j > i ? 1 : 0);
      lastU = u;
      // phone: only the current section's landing (and its arch) is shown, never the ones above or below it
      if (opts.mobile) {
        landM.forEach((m, k) => { const v = Math.abs(k - u) < 0.6; m.visible = v; gapSteps[k].forEach((st) => { st.visible = !v; }); });
        // arches only at the current landing, and no mirror image: below the platform it ran into the text
        for (const sp of sprites) if (sp.floor) { sp.m.visible = Math.abs(sp.st - u) < 0.6; if (sp.refl) sp.refl.visible = false; }
      }
      const sCam = u * SPS;

      // camera on an orbit outside the staircase, looking at the cat's spot
      const introK = 0; // the camera starts on the first landing's own framing
      const th = sCam * SA + 0.55 - travel * 0.25, cr = RH + 8.0 + travel * 1.5 + introK * 6 + (opts.mobile ? 7 : 0);
      cp.set(Math.cos(th) * cr, -sCam * SH + 2.5 + travel * 1.2 + introK * 4, Math.sin(th) * cr);
      helix(sCam, ct); ct.y += 0.7;
      const fa = FR[i], fb = FR[j];
      // desktop Experience: the framing is trimmed live so its landing sits in the gap between the text and the card
      const fx1 = (k) => FR[k][0] + (k === 1 ? expAdj : 0);
      const shX = lerp(fx1(i), fx1(j), e), shY = lerp(fa[1], fb[1], e);
      dv.subVectors(ct, cp).normalize(); rv.crossVectors(dv, up).normalize();
      ct.addScaledVector(rv, -shX); ct.y += shY;
      if (!camInit) { camPos.copy(cp); camLook.copy(ct); camInit = true; }
      const cl = frozen ? 1 : 1 - Math.exp(-dt * 4.5);
      camPos.lerp(cp, cl); camLook.lerp(ct, cl);
      M.sx += (M.nx - M.sx) * 0.05; M.sy += (M.ny - M.sy) * 0.05;
      cam.position.copy(camPos).addScaledVector(rv, M.sx * 0.5); cam.position.y += M.sy * 0.3;
      cam.fov = 40 + travel * 8 + introK * 10 + (opts.mobile ? 8 : 0); cam.updateProjectionMatrix();
      // keep the cat in the middle 70% of the frame: past that, the camera looks towards it
      if (!opts.mobile && catEdge > 0.7) camLook.lerp(catM.position, Math.min(0.25, (catEdge - 0.7) * dt * 10));
      cam.lookAt(camLook);
      const focus = cam.position.distanceTo(camLook);
      if (!opts.mobile) {
        const w1 = 1 - Math.min(1, Math.abs(u - 1));
        if (w1 > 0.5) {
          if (t - expZoneT > 0.5) { expZoneT = t; expZone = gapBetween('.exp-left', '.exp-card'); }
          if (expZone != null) {
            tmp.copy(landC[1]).project(cam);
            expAdj = clamp(expAdj + (expZone - tmp.x) * dt * 4 * w1, -6, 6);
          }
        }
      }

      // sprites
      for (const s of sprites) {
        const asp = aspectOf(s.t);
        let x = s.base.x, y = s.base.y, z = s.base.z;
        if (s.orbit) { const o = s.orbit, a = t * o.sp + o.ph; x = o.c.x + Math.cos(a) * o.r; z = o.c.z + Math.sin(a) * o.r; y = o.c.y + Math.sin(a) * o.r * o.tilt; }
        if (!s.floor) y += Math.sin(t * 0.8 + s.ph) * s.bob;
        s.pulse *= 0.93;
        const sc = s.h * (1 + s.pulse * 0.35);
        s.m.position.set(x, y, z); s.m.scale.set(sc * asp, sc, 1);
        if (s.floor) s.m.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), 0);
        else { s.m.quaternion.copy(cam.quaternion); s.m.rotateZ(s.rot + t * s.spin * 0.3 + s.pulse * 2); }
        const uu = s.m.material.uniforms; uu.uFocus.value = focus; uu.uHi.value = s.pulse;
        if (s.refl) { s.refl.position.set(x, y - 0.001, z); s.refl.scale.set(sc * asp, -sc * 0.9, 1); s.refl.rotation.copy(s.m.rotation); s.refl.material.uniforms.uFocus.value = focus; }
      }

      // project cards orbit the stairwell at the work landing
      const L1 = landC[3], vis = opts.mobile ? 0 : 1 - ss(0.55, 1.1, Math.abs(u - 3));
      const camAng = Math.atan2(cam.position.z, cam.position.x);
      if (!frozen) orbitBase += dt * 0.08;
      ndc.set(M.nx, M.ny); ray.setFromCamera(ndc, cam);
      let hov = -1;
      if (vis > 0.3 && introDone) { const hs = ray.intersectObjects(cards.filter((c, k) => k !== activePj).map((c) => c.m), false); if (hs.length) hov = cards.findIndex((c) => c.m === hs[0].object); }
      cards.forEach((c, k) => {
        const a = orbitBase + k * (Math.PI * 2 / PJ.length) + Math.sin(t * 0.15) * 0.05;
        c.hi += ((k === hov ? 0.6 : 0) - c.hi) * 0.1;
        const r = 5.6 - c.hi * 0.6;
        c.m.position.set(Math.cos(a) * r, L1.y + 2.1 + c.hi * 0.2 + Math.sin(t * 0.6 + c.ph) * 0.18 + (k % 2 ? 0.45 : -0.25) - (c.tall ? 0.35 : 0), Math.sin(a) * r);
        c.m.lookAt(cam.position);
        c.m.scale.setScalar(1 + c.hi * 0.05);
        c.m.visible = vis > 0.01 && k !== activePj;
        const uu = c.m.material.uniforms; uu.uFocus.value = focus; uu.uHi.value = c.hi; uu.uT.value = t; uu.uOp.value = vis * (0.16 + c.hi * 0.5);
      });
      const hoverCat = introDone && ray.intersectObject(catM, false).length > 0;
      cur.classList.toggle('big', hoverCat || hov >= 0);

      // ---------- cat ----------
      const k = clamp((self.props.catSize || 100) / 100, 0.6, 1.6);
      const targetS = goal * SPS;
      let diff = targetS - cat.s, ad = Math.abs(diff);
      // more than one landing away (a menu jump, a fling): no sprint, the cat vanishes in sparks and reappears there
      if (!cat.tp && ad > SPS + 0.5 && !leap.on && introDone) {
        cat.tp = { t: 0, to: targetS, moved: false }; emit(cpos.x, cat.y + 0.5, cpos.z, 26, 1.6, 0.6);
      }
      if (cat.tp) {
        cat.tp.t += dt;
        if (!cat.tp.moved && cat.tp.t >= 0.3) {
          cat.tp.moved = true;
          Object.assign(cat, { s: cat.tp.to, y: landY(Math.round(cat.tp.to / SPS)), ox: 0, oz: 0, tx: 0, tz: 0, vx: 0, vz: 0, air: false, vy: 0, init: false, cls: 'idle', want: 'idle', act: 'sit', actT0: t, actUntil: t + 5, v: 0, run: false });
          helix(cat.s, tmp); emit(tmp.x, cat.y + 0.5, tmp.z, 26, 1.6, 0.6); wave(tmp.x, cat.y, tmp.z);
        }
        cat.fade = cat.tp.t < 0.3 ? 1 - cat.tp.t / 0.3 : Math.min(1, (cat.tp.t - 0.3) / 0.3);
        if (cat.tp.t >= 0.6) { cat.tp = null; cat.fade = 1; }
        diff = targetS - cat.s; ad = Math.abs(diff);
      }
      const onLanding = ad < 0.02 && Math.abs(targetS / SPS - Math.round(targetS / SPS)) < 0.001 && (!opts.mobile || landM[clamp(Math.round(targetS / SPS), 0, NST - 1)].visible);
      // Walking pace, independent of the scroll: a 3 steps/s walk; a run (at most 6 steps/s, twice the walk)
      // only when the goal is over 10 steps away, back to a walk 4 steps before it. Speed changes take 0.4 s,
      // starting and stopping ease in and out over ~0.5 s.
      if (ad > 0.0001 && !cat.tp && !frozen) {
        const dir = Math.sign(diff);
        cat.run = ad > 10 || (cat.run && ad > 4);
        const vt = dir * Math.max(0.25, Math.min(cat.run ? 6 : 3, Math.sqrt(2 * 6 * ad))); // brake to a stop at the goal
        const acc = Math.abs(cat.v) < 3 ? 6 : 7.5; // 0↔3 in 0.5 s, 3↔6 in 0.4 s
        cat.v += clamp(vt - cat.v, -acc * dt, acc * dt);
        cat.s += cat.v * dt;
        if (Math.sign(targetS - cat.s) !== dir) { cat.s = targetS; cat.v = 0; cat.run = false; }
      } else if (ad <= 0.0001) { cat.v = 0; cat.run = false; }
      const li = clamp(Math.round(cat.s / SPS), 0, NST - 1), L = landC[li];
      // phone: a hidden landing is just stairs, so the cat must not treat it as a platform
      const nearL = Math.abs(cat.s - li * SPS) <= 1.05 && (!opts.mobile || landM[li].visible);
      // mouse rest → walk there (only on a landing)
      const animBusy = !!ANIM[cat.act] && t < cat.actUntil && cat.cls === 'idle';
      const resting = M.in && introDone && (t - M.moved) > 0.45 && !animBusy;
      if (onLanding && !laser && resting) {
        const p = pickPlane(L.y);
        if (p) { let ox = p.x - L.x, oz = p.z - L.z; const r = Math.hypot(ox, oz); if (r < 2.4) { if (r > 1.25) { ox *= 1.25 / r; oz *= 1.25 / r; } cat.tx = ox; cat.tz = oz; } }
      }
      if (laser && onLanding) { const p = pickPlane(L.y); if (p) { let ox = p.x - L.x, oz = p.z - L.z; const r = Math.hypot(ox, oz); if (r > 1.3) { ox *= 1.3 / r; oz *= 1.3 / r; } cat.tx = ox; cat.tz = oz; } }
      if (!onLanding) { cat.tx = 0; cat.tz = 0; }
      if (cat.introJump && onLanding && !cat.air) { cat.introJump = false; cat.jumpT = 0; }
      if (cat.jumpT >= 0) { cat.tx = cat.ox; cat.tz = cat.oz; }
      const odx = cat.tx - cat.ox, odz = cat.tz - cat.oz, od = Math.hypot(odx, odz);
      const ospd = laser ? 2.6 : 0.95;
      if (od > 0.02 && !frozen) { const st = Math.min(od, ospd * dt); cat.ox += odx / od * st; cat.oz += odz / od * st; }
      helix(cat.s, cpos); cpos.x += cat.ox; cpos.z += cat.oz;
      // stair height: step down one tread at a time
      const tread = nearL ? -li * SPS * SH : -Math.round(cat.s) * SH;
      if (cat.air) { cat.vy -= 13 * dt; cat.y += cat.vy * dt; if (cat.y <= tread) { cat.y = tread; cat.air = false; cat.landT = 0.3; if (cat.introLand) { cat.introLand = false; cat.landT = 0; cat.jumpT = 18 * 0.08; } emit(cpos.x, tread + 0.1, cpos.z, 22, 2, 0.6); wave(cpos.x, tread, cpos.z); } }
      else cat.y += (tread - cat.y) * Math.min(1, dt * 16);
      cpos.y = cat.y;
      // velocity in camera space
      tmp.subVectors(cpos, cat.prev); if (!cat.init) { tmp.set(0, 0, 0); cat.init = true; }
      cat.prev.copy(cpos);
      const ivx = tmp.x / dt, ivz = tmp.z / dt;
      cat.vx += (ivx - cat.vx) * Math.min(1, dt * 8); cat.vz += (ivz - cat.vz) * Math.min(1, dt * 8);
      const speed = Math.hypot(cat.vx, cat.vz);
      if (!frozen) cat.dist += speed * dt;
      const wf = 'k' + (Math.floor(cat.dist / (1.09 / 14)) % 14); // one walk cycle per step
      // heading is judged from where the camera would stand for the cat's own step, not from the real camera:
      // the real one runs ahead on the helix when the cat lags, which swung the cat left and right on every flight
      const thv = cat.s * SA + 0.55, crv = RH + 8 + (opts.mobile ? 7 : 0);
      const fx = Math.cos(cat.s * SA) * RH - Math.cos(thv) * crv, fz = Math.sin(cat.s * SA) * RH - Math.sin(thv) * crv, fl = Math.hypot(fx, fz) || 1;
      const side = (cat.vx * (-fz) + cat.vz * fx) / fl, fwd = (cat.vx * fx + cat.vz * fz) / fl;
      // the helix keeps swinging the cat's heading relative to the camera: smooth it before deciding anything
      const sm = Math.min(1, dt * 4);
      cat.sideS += (side - cat.sideS) * sm; cat.fwdS += (fwd - cat.fwdS) * sm;
      // choose the movement class with hysteresis so the sprite doesn't flicker
      let want2 = 'idle';
      // run only once the speed has stayed high for 0.3 s
      cat.runHold = Math.abs(cat.v) > 4.5 ? cat.runHold + dt : 0;
      // walk view (side / towards / away from the camera) with a dead zone: side → front/back past 55° off the
      // side axis, back to side under 35°, at least 1 s in one view. Phone: side walk only
      const ang = Math.atan2(Math.abs(cat.fwdS), Math.abs(cat.sideS)) * 57.3;
      if (opts.mobile) cat.view = 'side';
      else if (t - cat.viewT >= 1 && speed > 0.15) {
        const nv = cat.view === 'side' ? (ang > 55 ? (cat.fwdS < 0 ? 'front' : 'back') : 'side') : (ang < 35 ? 'side' : (cat.fwdS < 0 ? 'front' : 'back'));
        if (nv !== cat.view) { cat.view = nv; cat.viewT = t; }
      }
      const walking = cat.cls === 'side' || cat.cls === 'front' || cat.cls === 'back' || cat.cls === 'run';
      if (cat.air) want2 = 'air'; else if (cat.landT > 0) want2 = 'land';
      else if (cat.runHold > 0.3 || (cat.cls === 'run' && Math.abs(cat.v) > 4)) want2 = 'run';
      // two thresholds, so a cat slowing down near one of them doesn't flicker sit-walk-sit
      // starting off is judged on the raw speed too: the smoothed one lags, and the cat slid a frame or two sitting
      else if ((walking ? speed : Math.max(speed, Math.hypot(ivx, ivz))) > (walking ? 0.15 : 0.3)) want2 = cat.view;
      // stopping: only with a paw planted (k0/k7, fw0/fw4, aw0/aw6); until then it finishes the step in place
      const planted = /^(k0|k7|fw0|fw4|aw0|aw6)$/.test(cat.pose);
      if (want2 === 'idle' && walking && cat.cls !== 'run' && !planted && cat.stepOut < 0.6 && !frozen) {
        want2 = cat.cls; cat.stepOut += dt; cat.dist += 1.2 * dt; // the nearest planted frame is ≤ 6 frames away
      } else if (want2 !== 'idle' || planted) cat.stepOut = 0;
      if (want2 !== cat.want) { cat.want = want2; cat.clsT = 0; } else cat.clsT += dt;
      const instant = want2 === 'air' || want2 === 'land' || (cat.cls === 'idle' && want2 !== 'idle') || want2 === 'run';
      const urgent = cat.want === 'air' || cat.want === 'land' || (cat.cls === 'idle' && cat.want !== 'idle');
      if (cat.want !== cat.cls && (instant || cat.clsT > 0.3) && (urgent || t - cat.clsSwitchT >= 0.6)) {
        cat.clsSwitchT = t;
        // walking off cuts an idle animation short; it starts over from sitting next time
        if (cat.cls === 'idle' && ANIM[cat.act]) { cat.act = 'sit'; cat.actT0 = t; cat.actUntil = t + 4; }
        // arriving at a landing: sit down first (4–6 s) before any idle animation
        if (cat.want === 'idle' && cat.cls !== 'idle') { cat.act = 'sit'; cat.actT0 = t; cat.actUntil = t + 4 + Math.random() * 2; }
        cat.cls = cat.want; cat.frameT = 0; if (cat.cls !== 'idle') cat.idleT = 0;
      }
      // facing: smoothed heading, a dead zone and at least a second between flips; on the move it is a plain
      // mirror of the sprite (the tr turn frames are only for a cat standing or sitting on a landing)
      if (Math.abs(cat.sideS) > 0.6 && t - cat.flipT >= 1) {
        const f = cat.sideS > 0 ? 1 : -1;
        if (f !== cat.face && (cat.cls === 'side' || cat.cls === 'run' || cat.cls === 'air')) {
          if (flipOf(cat.pose, f) !== flipOf(cat.pose, cat.face)) startXf(cat.pose, flipOf(cat.pose, cat.face), cat.air ? 0.12 : 0.2);
          cat.face = f; cat.flipT = t; cat.turnT = -1;
        }
      }
      const stepIdx = Math.round(cat.s);
      if (stepIdx !== cat.lastStep) { cat.lastStep = stepIdx; if (cat.cls !== 'run') cat.frame ^= 1; }
      cat.frameT += dt;
      if (cat.landT > 0) cat.landT -= dt;
      let hop = 0; cat.xfT += dt;
      // far goal: the cat takes off (crouch and leap frames) into sparks and lands on the goal landing
      if (cat.tp) setPose(cat.tp.moved ? 'jx' + Math.min(25, 18 + Math.floor((cat.tp.t - 0.3) / 0.05)) : 'jx' + Math.min(10, Math.floor(cat.tp.t / 0.03)));
      else if (cat.jumpT >= 0) {
        cat.jumpT += dt; const jf = Math.min(25, Math.floor(cat.jumpT / 0.08)); setPose('jx' + jf);
        if (jf >= 19 && !cat.jl) { cat.jl = true; emit(cpos.x, cpos.y + 0.1, cpos.z, 22, 1.8, 0.6); wave(cpos.x, cpos.y, cpos.z); }
        if (cat.jumpT > 26 * 0.08 + 0.4) { cat.jumpT = -1; cat.jl = false; cat.act = 'sit'; cat.actUntil = t + 4; cat.actT0 = t; cat.idleT = 1; cat.cls = 'idle'; cat.want = 'idle'; }
      }
      else if (cat.cls === 'air') setPose('jx15');
      else if (cat.cls === 'land') setPose('jx4');
      else if (cat.turnT >= 0) { cat.turnT += dt; const tp = ss01(cat.turnT / 0.6); setPose('tr' + Math.round(cat.turnFrom === 1 ? tp * 19 : (1 - tp) * 19)); if (cat.turnT >= 0.6) cat.turnT = -1; }
      else if (cat.cls === 'run') { setPose('rx' + (Math.floor(cat.dist / (1.09 * 1.75 / 14)) % 14)); /* one run cycle per 1.75 steps */ cat.emitT -= dt; if (cat.emitT <= 0 && fxOn) { cat.emitT = 0.06; emit(cpos.x, cpos.y + 0.2, cpos.z, 2, 0.5, 0.5); } }
      else if (cat.cls === 'side' || cat.cls === 'front' || cat.cls === 'back') {
        if (nearL || onLanding) { if (cat.frameT > 0.32) { cat.frameT = 0; cat.frame ^= 1; } }
        if (cat.cls === 'side') setPose(wf);
        else if (cat.cls === 'front') setPose('fw' + (Math.floor(cat.dist / 0.07) % 8));
        else setPose('aw' + (Math.floor(cat.dist / 0.07) % 12));
        hop = cat.cls === 'back' && cat.frame ? 0.015 : 0;
      } else {
        cat.idleT += dt;
        const lookNow = !laser && !opts.mobile && M.in && introDone && (t - M.moved) < 2.5 && !animBusy && (cat.looking || t - cat.lookEnd > 1);
        if (cat.looking && !lookNow) cat.lookEnd = t;
        cat.looking = lookNow;
        if (laser) setPose(sitPose(t));
        else if (lookNow) {
          // the cursor is moving: just watch it
          const sp2 = tmp.copy(cpos).setY(cpos.y + 0.7).project(cam); const ddx = M.nx - sp2.x, ddy = M.ny - sp2.y;
          cat.trI += (clamp(9.5 - ddx * 22, 0, 19) - cat.trI) * Math.min(1, dt * 6); setPose('tr' + Math.round(cat.trI));
          if (cat.act === 'sleep') { cat.act = 'sit'; cat.actUntil = t + 3; }
        } else {
          if (cat.act !== 'sleep' && !(ANIM[cat.act] && t < cat.actUntil) && (t - M.moved) > 30 && cat.idleT > 8) { cat.act = 'sleep'; cat.actT0 = t; cat.actUntil = t + 1e6; }
          if (t > cat.actUntil) {
            // sit 4–6 s, then one idle animation (tail, wash, stretch; on desktop also a short wander), then sit again;
            // never the same animation twice in a row. Phone: no wandering (it caused walks towards / away from the camera)
            let a;
            if (cat.act !== 'sit') a = ['sit', 4 + Math.random() * 2];
            else {
              // the stretch at most once every 30 s
              const pool = (opts.mobile ? ['tail', 'wash', 'stretch'] : ['tail', 'wash', 'stretch', 'wander']).filter((x) => x !== cat.lastAnim && (x !== 'stretch' || t - cat.sxT > 30));
              const pick = pool[(Math.random() * pool.length) | 0];
              if (pick === 'stretch') cat.sxT = t;
              cat.lastAnim = pick; a = [pick, pick === 'wander' ? 1 : animT(pick)];
            }
            cat.act = a[0]; cat.actUntil = t + a[1]; cat.actT0 = t; // no random mirror of a sitting cat: it was an instant jump
            if (a[0] === 'wander' && onLanding && !laser) { const rr2 = 0.35 + Math.random() * 0.8, an = Math.random() * 6.283; cat.tx = Math.cos(an) * rr2; cat.tz = Math.sin(an) * rr2; }
          }
          const at = t - (cat.actT0 || 0);
          if (cat.act === 'sleep') { if (at < 2.3) setPose('ld' + Math.min(22, Math.floor(at / 0.1))); else { const n = Math.floor((at - 2.3) / 0.28) % 14; setPose('sl' + (n < 8 ? n : 14 - n)); } cat.emitT -= dt; if (at > 3 && cat.emitT <= 0) { cat.emitT = 1.6; emit(cpos.x - 0.2, cpos.y + 0.6, cpos.z, 1, 0.25, 1.4); } }
          else if (ANIM[cat.act]) {
            // frame 0 … last … 0, then a short hold on frame 0 (the sitting pose); the fades in and out come from setPose
            // ping-pong clips: 0 … last … 0; one-way clips (the stretch): 0 … last, which is sitting again
            const [name, N, F, , once] = ANIM[cat.act], n = Math.floor(at / F);
            if (once) setPose(name(Math.min(N - 1, n)));
            else { const L = 2 * (N - 1); setPose(name(n < L ? (n <= N - 1 ? n : L - n) : 0)); }
          } else setPose(sitPose(t));
        }
      }
      // laser orb + catching
      if (laser && introDone && onLanding) {
        const lx = L.x + cat.tx, lz = L.z + cat.tz;
        orb.material.opacity = 0.95; orb.position.set(lx, L.y + 0.3 + Math.sin(t * 6) * 0.08, lz); orb.scale.setScalar(0.7 + Math.sin(t * 9) * 0.08); orb.quaternion.copy(cam.quaternion);
        if (!cat.air && od > 0.35 && od < 1.2 && t > cat.hopCd) { cat.air = true; cat.vy = 3.6; cat.hopCd = t + 1.1; }
        if (od < 0.22 && t > cat.catchCd && (t - M.moved) < 1.5) { caught++; cat.catchCd = t + 1.2; if (scoreEl) scoreEl.textContent = caught; emit(lx, L.y + 0.3, lz, 36, 2.4, 0.9); wave(lx, L.y, lz); }
      } else orb.material.opacity = 0;
      let leapFloor = null;
      if (leap.on) {
        if (leap.hidden || leap.t < 0) leap.s0 = leapBase(); // follow the camera until the cat is in the air
        const S0 = leap.s0, Y0 = -S0 * SH, SA0 = S0 - LEAP_UP, YA0 = -SA0 * SH;
        let s = SA0, y = YA0;
        if (leap.hidden) { s = S0; y = Y0; setPose('jx18'); leapFloor = Y0; }
        else if (leap.t < 0) {
          if (introDone) leap.t += dt;
          setPose('jx0');
          // face the way the leap goes on screen
          helix(SA0, tmp); const ax = tmp.project(cam).x; helix(S0, tmp); const bx = tmp.project(cam).x;
          leap.face = bx >= ax ? 1 : -1;
          leapFloor = YA0;
        } else {
          leap.t += dt;
          const lt = leap.t;
          if (lt < 0.55) { setPose('jx' + Math.min(10, Math.floor(lt / 0.05))); leapFloor = YA0; }
          else if (lt < 1.15) {
            const q = (lt - 0.55) / 0.6;
            s = lerp(SA0, S0, q);
            y = lerp(YA0, Y0, q) + Math.sin(q * Math.PI) * 1.1;
            setPose('jx' + (11 + Math.min(6, Math.floor(q * 7)))); leapFloor = q < 0.5 ? YA0 : Y0;
          } else {
            s = S0; y = Y0; leapFloor = Y0;
            if (!leap.landed) { leap.landed = true; helix(S0, tmp); emit(tmp.x, Y0 + 0.1, tmp.z, 30, 2.2, 0.7); wave(tmp.x, Y0, tmp.z); }
            if (lt < 1.45) setPose('jx' + Math.min(20, 18 + Math.floor((lt - 1.15) / 0.1)));
            else if (lt < 2.05) { const q = (lt - 1.45) / 0.6; setPose('tr' + Math.round(leap.face === 1 ? q * 10 : 19 - q * 9)); }
            else {
              leap.on = false; setPose('tr10');
              Object.assign(cat, { s: S0, y: Y0, ox: 0, oz: 0, tx: 0, tz: 0, air: false, vy: 0, vx: 0, vz: 0, cls: 'idle', want: 'idle', act: 'sit', actUntil: t + 4, actT0: t, idleT: 1, jumpT: -1, turnT: -1, trI: 9.5, landT: 0, sideS: 0, fwdS: 0 });
            }
          }
        }
        if (leap.on) { cat.s = s; cat.y = y; cat.ox = 0; cat.oz = 0; cat.face = leap.face; }
        const hidden = leap.on && leap.hidden;
        catM.visible = catR.visible = pool.visible = !hidden;
        helix(cat.s, cpos); cpos.y = cat.y; cat.prev.copy(cpos);
        hop = 0;
      }
      const pose = CAT[cat.pose], ptex = catTex[cat.pose], pasp = aspectOf(ptex);
      const flip = pose[2] === 0 ? 1 : (pose[2] === cat.face ? 1 : -1);
      const ch = pose[1] * k, cy = cpos.y + hop - feetOf(cat.pose) * k;
      catM.position.set(cpos.x, cy, cpos.z); catM.scale.set(ch * pasp * flip, ch, 1);
      // where the cat is in the frame (its middle), for the camera next frame: 0 centre, 1 the edge
      tmp.set(cpos.x, cy + ch * 0.5, cpos.z).project(cam); catEdge = Math.max(Math.abs(tmp.x), Math.abs(tmp.y));
      camRate = 3 + 9 * clamp((catEdge - 0.55) / 0.15, 0, 1);
      catM.rotation.set(0, Math.atan2(cam.position.x - cpos.x, cam.position.z - cpos.z), 0);
      catMat.uniforms.uFocus.value = focus; catMat.uniforms.uHi.value = hoverCat ? 0.3 : 0;
      const floorY = leapFloor ?? (cat.air ? tread : cpos.y);
      catR.position.set(cpos.x, floorY - (cy - floorY), cpos.z); // mirrored frame: its paws land on the mirror of the real paws
      catR.scale.set(ch * pasp * flip, -ch, 1); catR.rotation.copy(catM.rotation);
      catRMat.uniforms.uFocus.value = focus; catRMat.uniforms.uOp.value = (nearL ? 1 : 0.4) * clamp(1 - (cy - floorY) * 0.6, 0, 1) * cat.fade;
      // plain cross-fade: old = xfA0·(1−q), new = q (q = smoothstep of the progress), so the two never add up past full
      const xu = xfIn();
      cat.xfK = cat.xfFrom && catTex[cat.xfFrom] && cat.xfT < cat.xfDur ? cat.xfA0 * (1 - xu) : 0;
      catMat.uniforms.uOp.value = cat.baseOp * cat.fade * (cat.xfK > 0 ? xu : 1);
      const xf = cat.xfK > 0.001 && catTex[cat.xfFrom] && catTex[cat.xfFrom].image;
      catX.visible = !!xf && catM.visible;
      if (xf) {
        const xp = CAT[cat.xfFrom], xasp = aspectOf(catTex[cat.xfFrom]), xh = xp[1] * k;
        catXMat.uniforms.map.value = catTex[cat.xfFrom];
        catX.position.set(cpos.x, cpos.y + hop - feetOf(cat.xfFrom) * k, cpos.z); catX.rotation.copy(catM.rotation); catX.scale.set(xh * xasp * cat.xfFlip, xh, 1);
        catXMat.uniforms.uOp.value = opOf(cat.xfFrom) * cat.fade * cat.xfK; catXMat.uniforms.uFocus.value = focus;
      }
      pool.position.set(cpos.x, floorY + 0.01, cpos.z); pool.scale.setScalar(1.9 * k);
      tmp.set(cpos.x, floorY, cpos.z);
      stepMat.uniforms.uCat.value.copy(tmp); discMat.uniforms.uCat.value.copy(tmp);
      stepMat.uniforms.uT.value = t; discMat.uniforms.uT.value = t;

      for (let w = waves.length - 1; w >= 0; w--) { const q = waves[w]; q.t += dt; const p = q.t / 0.9; if (p >= 1) { scene.remove(q.m); q.m.material.dispose(); waves.splice(w, 1); continue; } q.m.scale.setScalar(0.3 + p * 3.6); q.m.material.opacity = (1 - p) * 0.9; }
      hillMat.uniforms.uT.value = t; dustMat.uniforms.uT.value = t;
      column.rotation.y = Math.atan2(cam.position.x, cam.position.z);
      nebs.forEach((n) => n.quaternion.copy(cam.quaternion));
      stepSparks(frozen ? 0 : dt);

      if (self.props.bloom !== false && fxOn) {
        renderer.setRenderTarget(rtScene); renderer.render(scene, cam);
        brightM.uniforms.t.value = rtScene.texture; pass(brightM, rtA);
        const bw = rtA.width, bh = rtA.height;
        for (let n = 0; n < 2; n++) {
          blurM.uniforms.t.value = rtA.texture; blurM.uniforms.dir.value.set((1 + n * 1.5) / bw, 0); pass(blurM, rtB);
          blurM.uniforms.t.value = rtB.texture; blurM.uniforms.dir.value.set(0, (1 + n * 1.5) / bh); pass(blurM, rtA);
        }
        compM.uniforms.tS.value = rtScene.texture; compM.uniforms.tB.value = rtA.texture;
        compM.uniforms.uCA.value = travel * 0.01 + introK * 0.02; compM.uniforms.uT.value = now * 0.001;
        pass(compM, null);
      } else { renderer.setRenderTarget(null); renderer.render(scene, cam); }
      if (!catRestQueued) { catRestQueued = true; setTimeout(loadCatRest, 0); } // first frame is out: fetch the other poses
      raf = requestAnimationFrame(frame);
    };
    const ro = new ResizeObserver(resize); ro.observe(stage);
    window.addEventListener('pointermove', onMove, { passive: true });
    R.addEventListener('click', onClick);
    resize();
    raf = requestAnimationFrame(frame);
    return {
      setActive: (i) => { if (i !== activePj) openPj(i); },
      setProjects: (list) => { PJ = toCards(list); cardPaints.forEach((paint) => paint()); },
      dispose: () => {
        cancelAnimationFrame(raf); ro.disconnect();
        window.removeEventListener('pointermove', onMove); R.removeEventListener('click', onClick);
        window.removeEventListener('scroll', onScrollTick); window.removeEventListener('scrollend', onScrollEnd);
        offs.forEach((off) => off());
        renderer.dispose(); rtScene.dispose(); rtA.dispose(); rtB.dispose();
      }
    };
}
