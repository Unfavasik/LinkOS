"use client";

import * as React from "react";
import { createPortal } from "react-dom";

export type GarmentKind = "tee" | "knit" | "hoodie" | "shirt" | "jacket" | "coat";

export interface RailGarment {
  id: string;
  /** Accessible name, caption and detail title. */
  name: string;
  description?: string;
  /** Built-in illustration, used when no image is supplied. */
  kind?: GarmentKind;
  /** Fabric colour of the illustration (any CSS colour). */
  color?: string;
  /** Trim colour for ribs, cords and buttons. */
  trim?: string;
  /** Front photo. Best as a transparent cut-out on a 200 × 310 portrait canvas. Front, back and side photos of one piece must share the same canvas and scale, or the piece changes size as it turns. */
  image?: string;
  /** Back photo; the front photo is reused when omitted. */
  backImage?: string;
  /** Side-on photo shown while the piece rests on the rail; omit to show the front photo turned away. */
  sideImage?: string;
  /** Short hang-tag text such as a price or a size. */
  tag?: string;
  /** Short facts listed in the detail view. */
  details?: string[];
}

export interface ClothingRailHeroLabels {
  front: string;
  back: string;
  close: string;
  show: string;
}

export interface ClothingRailHeroProps extends React.ComponentProps<"section"> {
  items: RailGarment[];
  eyebrow?: string;
  heading?: string;
  /** Shown under the rail while nothing is turned to the front. */
  caption?: string;
  /** Call to action rendered under the caption. */
  action?: React.ReactNode;
  /** Optional custom CTA rendered inside the garment detail modal. */
  renderDetailAction?: (item: RailGarment, index: number, close: () => void) => React.ReactNode;
  /** Turns the pieces to the front one by one until the visitor interacts. */
  autoplay?: boolean;
  /** Milliseconds each piece faces the front during autoplay. */
  interval?: number;
  /** Drawn hanger. Use "none" when your photos already include a hanger with its hook at the top. */
  hanger?: "wood" | "matte" | "none";
  labels?: ClothingRailHeroLabels;
  onOpenChange?: (index: number | null) => void;
}

const VB_W = 200;
const VB_H = 310;
const ASPECT = VB_W / VB_H;
const HOOK_TOP = 4;
const RAIL_R = 4.6;
const REST = -70;
const PERSPECTIVE = 1100;
const GAP = 0.035;
const MAX_H = 400;
const MIN_WIDE_H = 200;
const CAROUSEL_H = 340;
const DEFAULT_LABELS: ClothingRailHeroLabels = {
  front: "Front",
  back: "Back",
  close: "Close",
  show: "Show",
};

type Tone = { d: string; t: number };
type Art = {
  body: string;
  sleeves: string[];
  under?: string;
  hood?: string;
  ribs: string[];
  panels: Tone[];
  seams: string[];
  stitches: string[];
  folds: string[];
  cords?: string[];
  buttons?: number[][];
};

const CREW = "M80,34 C88,45 112,45 120,34";

const ART = {
  tee: {
    front: {
      body: `${CREW} C132,36 146,40 156,45 C160,48 163,52 164,57 C158,72 152,88 152,102 L153,236 C128,241 72,241 47,236 L48,102 C48,88 42,72 36,57 C37,52 40,48 44,45 C54,40 68,36 80,34 Z`,
      sleeves: [
        "M44,45 C38,47 33,50 31,55 C24,64 17,76 13,92 C18,100 24,106 30,110 C35,106 42,102 48,102 C47,84 45,62 44,45 Z",
        "M156,45 C162,47 167,50 169,55 C176,64 183,76 187,92 C182,100 176,106 170,110 C165,106 158,102 152,102 C153,84 155,62 156,45 Z",
      ],
      under: "M80,34 C90,30 110,30 120,34 C112,45 88,45 80,34 Z",
      ribs: ["M80,34 C88,45 112,45 120,34 L124,36 C114,50 86,50 76,36 Z"],
      panels: [],
      seams: [
        "M80,34 C68,36 54,40 44,45",
        "M120,34 C132,36 146,40 156,45",
        "M48,102 C47,84 45,62 44,45",
        "M152,102 C153,84 155,62 156,45",
      ],
      stitches: [
        "M14,93 C19,101 25,106 30,109",
        "M186,93 C181,101 175,106 170,109",
        "M50,229 C74,233 126,233 150,229",
      ],
      folds: [
        "M40,56 C58,76 76,94 90,120",
        "M160,56 C142,76 124,94 110,120",
        "M70,126 C66,164 72,204 66,234",
        "M131,128 C135,164 129,204 134,234",
        "M100,112 C98,160 103,204 100,236",
        "M31,62 C27,74 23,84 21,96",
        "M169,62 C173,74 177,84 179,96",
        "M78,50 C88,58 112,58 122,50",
      ],
    },
    back: {
      body: "M80,34 C90,31 110,31 120,34 C132,36 146,40 156,45 C160,48 163,52 164,57 C158,72 152,88 152,102 L153,236 C128,241 72,241 47,236 L48,102 C48,88 42,72 36,57 C37,52 40,48 44,45 C54,40 68,36 80,34 Z",
      sleeves: [
        "M44,45 C38,47 33,50 31,55 C24,64 17,76 13,92 C18,100 24,106 30,110 C35,106 42,102 48,102 C47,84 45,62 44,45 Z",
        "M156,45 C162,47 167,50 169,55 C176,64 183,76 187,92 C182,100 176,106 170,110 C165,106 158,102 152,102 C153,84 155,62 156,45 Z",
      ],
      ribs: ["M80,34 C90,31 110,31 120,34 L121,38 C110,35 90,35 79,38 Z"],
      panels: [],
      seams: ["M80,34 C68,36 54,40 44,45", "M120,34 C132,36 146,40 156,45"],
      stitches: [
        "M14,93 C19,101 25,106 30,109",
        "M186,93 C181,101 175,106 170,109",
        "M50,229 C74,233 126,233 150,229",
      ],
      folds: [
        "M40,56 C60,74 80,88 96,104",
        "M160,56 C140,74 120,88 104,104",
        "M72,120 C68,164 74,204 68,234",
        "M128,122 C132,164 126,204 132,234",
        "M100,60 C98,150 102,200 100,236",
        "M31,62 C27,74 23,84 21,96",
        "M169,62 C173,74 177,84 179,96",
      ],
    },
  },
  knit: {
    front: {
      body: "M80,34 C88,46 112,46 120,34 L158,46 C162,52 163,60 163,70 L163,226 C140,231 60,231 37,226 L37,70 C37,60 38,52 42,46 Z",
      sleeves: [
        "M42,46 C32,52 27,62 26,76 L20,216 C26,221 36,222 44,219 L47,98 C46,80 45,62 42,46 Z",
        "M158,46 C168,52 173,62 174,76 L180,216 C174,221 164,222 156,219 L153,98 C154,80 155,62 158,46 Z",
      ],
      under: "M80,34 C90,30 110,30 120,34 C112,46 88,46 80,34 Z",
      ribs: [
        "M37,211 L163,211 L163,226 C140,231 60,231 37,226 Z",
        "M21,203 L45,206 L44,219 C36,222 26,221 20,216 Z",
        "M179,203 L155,206 L156,219 C164,222 174,221 180,216 Z",
        "M80,34 C88,46 112,46 120,34 L125,37 C115,53 85,53 75,37 Z",
      ],
      panels: [],
      seams: ["M47,98 C46,80 45,62 42,46", "M153,98 C154,80 155,62 158,46"],
      stitches: [],
      folds: [
        "M66,60 C62,110 70,160 64,210",
        "M134,62 C138,112 130,162 136,210",
        "M100,56 C98,110 102,160 100,210",
        "M33,80 C31,130 33,170 30,204",
        "M167,80 C169,130 167,170 170,204",
      ],
    },
    back: {
      body: "M80,34 C90,31 110,31 120,34 L158,46 C162,52 163,60 163,70 L163,226 C140,231 60,231 37,226 L37,70 C37,60 38,52 42,46 Z",
      sleeves: [
        "M42,46 C32,52 27,62 26,76 L20,216 C26,221 36,222 44,219 L47,98 C46,80 45,62 42,46 Z",
        "M158,46 C168,52 173,62 174,76 L180,216 C174,221 164,222 156,219 L153,98 C154,80 155,62 158,46 Z",
      ],
      ribs: [
        "M37,211 L163,211 L163,226 C140,231 60,231 37,226 Z",
        "M21,203 L45,206 L44,219 C36,222 26,221 20,216 Z",
        "M179,203 L155,206 L156,219 C164,222 174,221 180,216 Z",
        "M80,34 C90,31 110,31 120,34 L122,39 C110,35 90,35 78,39 Z",
      ],
      panels: [],
      seams: ["M47,98 C46,80 45,62 42,46", "M153,98 C154,80 155,62 158,46"],
      stitches: [],
      folds: [
        "M68,60 C64,110 70,160 66,210",
        "M132,62 C136,112 130,162 134,210",
        "M100,50 C99,110 101,160 100,210",
      ],
    },
  },
  hoodie: {
    front: {
      body: "M80,36 C88,47 112,47 120,36 L160,48 C164,54 165,62 165,72 L165,228 C141,233 59,233 35,228 L35,72 C35,62 36,54 40,48 Z",
      sleeves: [
        "M40,48 C30,54 25,64 24,80 L18,218 C24,223 35,224 43,221 L46,100 C45,82 43,64 40,48 Z",
        "M160,48 C170,54 175,64 176,80 L182,218 C176,223 165,224 157,221 L154,100 C155,82 157,64 160,48 Z",
      ],
      hood: "M72,42 C64,28 68,12 86,8 L114,8 C132,12 136,28 128,42 C116,30 84,30 72,42 Z",
      under: "M78,38 C88,31 112,31 122,38 C112,48 88,48 78,38 Z",
      ribs: [
        "M35,213 L165,213 L165,228 C141,233 59,233 35,228 Z",
        "M19,205 L45,208 L43,221 C35,224 24,223 18,218 Z",
        "M181,205 L155,208 L157,221 C165,224 176,223 182,218 Z",
      ],
      panels: [
        { d: "M62,148 L138,148 L150,196 L50,196 Z", t: 0.035 },
        { d: "M80,36 C76,46 80,56 92,60 L96,55 C88,52 84,45 85,38 Z", t: -0.12 },
        { d: "M120,36 C124,46 120,56 108,60 L104,55 C112,52 116,45 115,38 Z", t: -0.12 },
      ],
      seams: [
        "M62,148 L52,186",
        "M138,148 L148,186",
        "M46,100 C45,82 43,64 40,48",
        "M154,100 C155,82 157,64 160,48",
      ],
      stitches: ["M64,151 L136,151", "M51,193 L149,193"],
      folds: [
        "M68,64 C64,110 70,140 66,148",
        "M132,66 C136,110 130,140 134,148",
        "M100,62 C98,100 102,130 100,148",
        "M31,84 C29,130 31,170 28,206",
        "M169,84 C171,130 169,170 172,206",
        "M76,198 C74,204 76,208 74,212",
        "M124,198 C126,204 124,208 126,212",
      ],
      cords: ["M92,50 C91,72 89,88 90,104", "M108,50 C109,72 111,88 110,104"],
    },
    back: {
      body: "M80,36 C90,32 110,32 120,36 L160,48 C164,54 165,62 165,72 L165,228 C141,233 59,233 35,228 L35,72 C35,62 36,54 40,48 Z",
      sleeves: [
        "M40,48 C30,54 25,64 24,80 L18,218 C24,223 35,224 43,221 L46,100 C45,82 43,64 40,48 Z",
        "M160,48 C170,54 175,64 176,80 L182,218 C176,223 165,224 157,221 L154,100 C155,82 157,64 160,48 Z",
      ],
      ribs: [
        "M35,213 L165,213 L165,228 C141,233 59,233 35,228 Z",
        "M19,205 L45,208 L43,221 C35,224 24,223 18,218 Z",
        "M181,205 L155,208 L157,221 C165,224 176,223 182,218 Z",
      ],
      panels: [
        { d: "M76,36 C66,50 64,82 80,110 C88,120 112,120 120,110 C136,82 134,50 124,36 C112,30 88,30 76,36 Z", t: -0.06 },
      ],
      seams: [
        "M100,32 L100,118",
        "M46,100 C45,82 43,64 40,48",
        "M154,100 C155,82 157,64 160,48",
      ],
      stitches: ["M80,108 C90,116 110,116 120,108"],
      folds: [
        "M70,120 C66,160 72,190 68,212",
        "M130,120 C134,160 128,190 132,212",
        "M31,84 C29,130 31,170 28,206",
        "M169,84 C171,130 169,170 172,206",
      ],
    },
  },
  shirt: {
    front: {
      body: "M80,34 C88,40 112,40 120,34 L160,47 C164,53 165,60 165,70 L163,232 C150,244 124,242 100,238 C76,242 50,244 37,232 L35,70 C35,60 36,53 40,47 Z",
      sleeves: [
        "M40,47 C30,53 26,63 25,78 L21,204 L45,206 L47,98 C46,80 44,63 40,47 Z",
        "M160,47 C170,53 174,63 175,78 L179,204 L155,206 L153,98 C154,80 156,63 160,47 Z",
      ],
      under: "M80,34 C90,29 110,29 120,34 L120,39 C110,34 90,34 80,39 Z",
      ribs: [],
      panels: [
        { d: "M21,204 L45,206 L45,218 C37,220 28,220 21,217 Z", t: -0.05 },
        { d: "M179,204 L155,206 L155,218 C163,220 172,220 179,217 Z", t: -0.05 },
        { d: "M96,46 L104,46 L104,238 L96,238 Z", t: -0.03 },
        { d: "M55,84 L87,84 L87,118 L71,124 L55,118 Z", t: 0.02 },
        { d: "M113,84 L145,84 L145,118 L129,124 L113,118 Z", t: 0.02 },
        { d: "M54,81 L88,81 L88,92 L71,96 L54,92 Z", t: -0.06 },
        { d: "M112,81 L146,81 L146,92 L129,96 L112,92 Z", t: -0.06 },
        { d: "M100,48 L80,34 C78,42 74,52 69,62 L90,64 Z", t: 0.04 },
        { d: "M100,48 L120,34 C122,42 126,52 131,62 L110,64 Z", t: 0.04 },
      ],
      seams: [
        "M96,64 L96,238",
        "M104,64 L104,238",
        "M47,98 C46,80 44,63 40,47",
        "M153,98 C154,80 156,63 160,47",
      ],
      stitches: [
        "M57,116 L71,121 L85,116",
        "M115,116 L129,121 L143,116",
        "M39,230 C54,239 76,238 100,234 C124,238 146,239 161,230",
      ],
      folds: [
        "M66,128 C62,170 68,200 62,234",
        "M134,128 C138,170 132,200 138,234",
        "M31,90 C29,130 31,170 28,200",
        "M169,90 C171,130 169,170 172,200",
      ],
      buttons: [
        [100, 72],
        [100, 102],
        [100, 132],
        [100, 162],
        [100, 192],
        [100, 222],
        [71, 92],
        [129, 92],
      ],
    },
    back: {
      body: "M80,34 C90,30 110,30 120,34 L160,47 C164,53 165,60 165,70 L163,232 C150,244 124,242 100,238 C76,242 50,244 37,232 L35,70 C35,60 36,53 40,47 Z",
      sleeves: [
        "M40,47 C30,53 26,63 25,78 L21,204 L45,206 L47,98 C46,80 44,63 40,47 Z",
        "M160,47 C170,53 174,63 175,78 L179,204 L155,206 L153,98 C154,80 156,63 160,47 Z",
      ],
      ribs: [],
      panels: [
        { d: "M21,204 L45,206 L45,218 C37,220 28,220 21,217 Z", t: -0.05 },
        { d: "M179,204 L155,206 L155,218 C163,220 172,220 179,217 Z", t: -0.05 },
        { d: "M80,34 C90,30 110,30 120,34 L122,41 C110,36 90,36 78,41 Z", t: 0.03 },
        {
          d: "M40,47 L80,34 C90,30 110,30 120,34 L160,47 C162,56 163,62 164,68 C130,74 70,74 36,68 C37,62 38,56 40,47 Z",
          t: 0.025,
        },
      ],
      seams: ["M36,68 C70,74 130,74 164,68", "M97,72 L97,238", "M103,72 L103,238"],
      stitches: ["M39,230 C54,239 76,238 100,234 C124,238 146,239 161,230"],
      folds: [
        "M70,90 C66,150 72,200 66,234",
        "M130,90 C134,150 128,200 134,234",
        "M31,90 C29,130 31,170 28,200",
        "M169,90 C171,130 169,170 172,200",
      ],
    },
  },
  jacket: {
    front: {
      body: "M80,34 C88,40 112,40 120,34 L162,48 C166,54 167,61 167,72 L166,230 L34,230 L33,72 C33,61 34,54 38,48 Z",
      sleeves: [
        "M38,48 C28,54 24,64 23,80 L19,218 C26,222 37,222 44,219 L46,100 C45,82 42,64 38,48 Z",
        "M162,48 C172,54 176,64 177,80 L181,218 C174,222 163,222 156,219 L154,100 C155,82 158,64 162,48 Z",
      ],
      under: "M80,34 C90,30 110,30 120,34 L122,40 C110,35 90,35 78,40 Z",
      ribs: [],
      panels: [
        { d: "M100,58 L106,58 L106,230 L100,230 Z", t: -0.07 },
        { d: "M112,86 L142,86 L142,118 L112,118 Z", t: 0.025 },
        { d: "M46,152 L88,152 L88,198 L46,198 Z", t: 0.025 },
        { d: "M112,152 L154,152 L154,198 L112,198 Z", t: 0.025 },
        { d: "M100,58 L80,34 C72,40 64,50 58,64 L90,72 Z", t: -0.04 },
        { d: "M100,58 L120,34 C128,40 136,50 142,64 L110,72 Z", t: -0.04 },
      ],
      seams: [
        "M100,58 L100,230",
        "M46,100 C45,82 42,64 38,48",
        "M154,100 C155,82 158,64 162,48",
      ],
      stitches: [
        "M114,88 L140,88 L140,116 L114,116 Z",
        "M48,154 L86,154 L86,196 L48,196 Z",
        "M114,154 L152,154 L152,196 L114,196 Z",
        "M35,224 L165,224",
        "M22,208 L44,210",
        "M178,208 L156,210",
      ],
      folds: [
        "M70,74 C66,110 72,130 68,150",
        "M130,122 C134,136 130,146 132,150",
        "M68,200 C66,212 70,220 66,228",
        "M30,92 C28,140 30,180 27,214",
        "M170,92 C172,140 170,180 173,214",
      ],
      buttons: [
        [106, 84],
        [106, 118],
        [106, 152],
        [106, 186],
        [106, 218],
      ],
    },
    back: {
      body: "M80,34 C90,30 110,30 120,34 L162,48 C166,54 167,61 167,72 L166,230 L34,230 L33,72 C33,61 34,54 38,48 Z",
      sleeves: [
        "M38,48 C28,54 24,64 23,80 L19,218 C26,222 37,222 44,219 L46,100 C45,82 42,64 38,48 Z",
        "M162,48 C172,54 176,64 177,80 L181,218 C174,222 163,222 156,219 L154,100 C155,82 158,64 162,48 Z",
      ],
      ribs: [],
      panels: [{ d: "M80,34 C90,30 110,30 120,34 L126,46 C110,39 90,39 74,46 Z", t: -0.04 }],
      seams: [
        "M36,76 C70,82 130,82 164,76",
        "M46,100 C45,82 42,64 38,48",
        "M154,100 C155,82 158,64 162,48",
      ],
      stitches: ["M35,224 L165,224", "M36,80 C70,86 130,86 164,80"],
      folds: [
        "M70,90 C66,150 72,196 68,228",
        "M130,90 C134,150 128,196 132,228",
        "M30,92 C28,140 30,180 27,214",
        "M170,92 C172,140 170,180 173,214",
      ],
    },
  },
  coat: {
    front: {
      body: "M80,34 C88,40 112,40 120,34 L164,50 C168,56 169,63 169,74 L174,294 L26,294 L31,74 C31,63 32,56 36,50 Z",
      sleeves: [
        "M36,50 C26,56 22,66 21,82 L16,240 C23,244 34,244 42,241 L45,104 C44,86 40,66 36,50 Z",
        "M164,50 C174,56 178,66 179,82 L184,240 C177,244 166,244 158,241 L155,104 C156,86 160,66 164,50 Z",
      ],
      under: "M80,34 C90,28 110,28 120,34 L118,42 C110,37 90,37 82,42 Z",
      ribs: [],
      panels: [
        { d: "M100,128 L106,128 L106,294 L100,294 Z", t: -0.06 },
        { d: "M100,128 L80,34 C74,44 70,56 66,72 L76,78 L70,90 Z", t: 0.045 },
        { d: "M100,128 L120,34 C126,44 130,56 134,72 L124,78 L130,90 Z", t: 0.045 },
        { d: "M42,206 L84,206 L84,217 L42,217 Z", t: -0.05 },
        { d: "M116,206 L158,206 L158,217 L116,217 Z", t: -0.05 },
      ],
      seams: [
        "M100,128 L100,294",
        "M45,104 C44,86 40,66 36,50",
        "M155,104 C156,86 160,66 164,50",
        "M42,217 L84,217",
        "M116,217 L158,217",
      ],
      stitches: ["M28,288 L172,288"],
      folds: [
        "M60,96 C56,170 64,230 54,292",
        "M140,96 C144,170 136,230 146,292",
        "M84,140 C82,200 86,250 82,292",
        "M28,96 C26,150 28,200 24,236",
        "M172,96 C174,150 172,200 176,236",
      ],
      buttons: [
        [112, 146],
        [112, 180],
        [112, 214],
      ],
    },
    back: {
      body: "M80,34 C90,30 110,30 120,34 L164,50 C168,56 169,63 169,74 L174,294 L26,294 L31,74 C31,63 32,56 36,50 Z",
      sleeves: [
        "M36,50 C26,56 22,66 21,82 L16,240 C23,244 34,244 42,241 L45,104 C44,86 40,66 36,50 Z",
        "M164,50 C174,56 178,66 179,82 L184,240 C177,244 166,244 158,241 L155,104 C156,86 160,66 164,50 Z",
      ],
      ribs: [],
      panels: [
        { d: "M80,34 C90,30 110,30 120,34 L124,48 C110,41 90,41 76,48 Z", t: 0.04 },
        { d: "M100,232 L106,232 L106,294 L100,294 Z", t: -0.07 },
      ],
      seams: [
        "M100,44 L100,294",
        "M45,104 C44,86 40,66 36,50",
        "M155,104 C156,86 160,66 164,50",
      ],
      stitches: ["M28,288 L172,288"],
      folds: [
        "M62,96 C58,170 66,230 56,292",
        "M138,96 C142,170 134,230 144,292",
        "M28,96 C26,150 28,200 24,236",
        "M172,96 C174,150 172,200 176,236",
      ],
    },
  },
} as const;

const KINDS = ["tee", "knit", "hoodie", "shirt", "jacket", "coat"] as const;

const SIDE = {
  tee: { hem: 240, long: false, hood: false, width: 0.23 },
  knit: { hem: 232, long: true, hood: false, width: 0.25 },
  hoodie: { hem: 234, long: true, hood: true, width: 0.33 },
  shirt: { hem: 244, long: true, hood: false, width: 0.25 },
  jacket: { hem: 234, long: true, hood: false, width: 0.27 },
  coat: { hem: 296, long: true, hood: false, width: 0.27 },
} as const;

function sideShapes(kind: GarmentKind) {
  const side = SIDE[kind];
  const hem = side.hem;
  const cuff = side.long ? hem - 24 : 104;
  const body = `M86,60 C85,96 88,132 85,168 C83,196 84,${hem - 18} 85,${hem} C92,${hem + 5} 109,${hem + 5} 116,${hem} C117,${hem - 18} 118,196 116,168 C113,132 116,96 114,60 Z`;
  const sleeve = `M84,56 C84,47 90,43 100,43 C110,43 116,47 116,56 C117,${Math.round(cuff * 0.62)} 119,${cuff - 14} 119,${cuff - 2} C119,${cuff + 4} 116,${cuff + 7} 111,${cuff + 7} C100,${cuff + 8} 90,${cuff + 6} 83,${cuff + 2} C80,${cuff - 1} 80,${cuff - 6} 81,${cuff - 10} C83,${cuff - 24} 83,70 84,56 Z`;
  const hood = side.hood
    ? "M110,46 C128,36 138,54 134,76 C130,90 118,94 113,86 C113,74 112,60 110,46 Z"
    : null;
  return { body, sleeve, hood, cuff };
}

function artFor(kind: GarmentKind, side: "front" | "back"): Art {
  const entry = ART[kind] as unknown as { front: Art; back: Art };
  return side === "front" ? entry.front : entry.back;
}

function silhouettePaths(art: Art) {
  return [art.body, ...art.sleeves, ...(art.hood ? [art.hood] : [])];
}

const maskCache = new Map<string, string>();
function silhouetteMask(kind: GarmentKind, side: "front" | "back") {
  const key = `${kind}:${side}`;
  const cached = maskCache.get(key);
  if (cached) return cached;
  const paths = silhouettePaths(artFor(kind, side))
    .map((d) => `<path d='${d}'/>`)
    .join("");
  const url = `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${VB_W} ${VB_H}' preserveAspectRatio='xMidYMin meet'>${paths}</svg>`
  )}")`;
  maskCache.set(key, url);
  return url;
}

function mix(color: string, amount: number) {
  if (amount === 0) return color;
  const keep = Math.round((1 - Math.min(1, Math.abs(amount))) * 1000) / 10;
  return `color-mix(in oklab, ${color} ${keep}%, ${amount > 0 ? "white" : "black"})`;
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function lambert(angle: number) {
  const r = (angle * Math.PI) / 180;
  const diffuse = Math.max(0, Math.sin(r) * 0.42 + Math.cos(r) * 0.91);
  return 0.66 + 0.34 * diffuse;
}

function Defs({ uid }: { uid: string }) {
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute" focusable="false">
      <defs>
        {KINDS.map((kind) =>
          (["front", "back"] as const).map((side) => (
            <clipPath key={`${kind}-${side}`} id={`${uid}-clip-${kind}-${side}`}>
              {silhouettePaths(artFor(kind, side)).map((d) => (
                <path key={d} d={d} />
              ))}
            </clipPath>
          ))
        )}
        <linearGradient id={`${uid}-volume`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="black" stopOpacity="0.34" />
          <stop offset="0.16" stopColor="black" stopOpacity="0.1" />
          <stop offset="0.42" stopColor="white" stopOpacity="0.07" />
          <stop offset="0.58" stopColor="white" stopOpacity="0.04" />
          <stop offset="0.84" stopColor="black" stopOpacity="0.12" />
          <stop offset="1" stopColor="black" stopOpacity="0.38" />
        </linearGradient>
        <linearGradient id={`${uid}-drape`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="white" stopOpacity="0.16" />
          <stop offset="0.22" stopColor="white" stopOpacity="0" />
          <stop offset="0.75" stopColor="black" stopOpacity="0.04" />
          <stop offset="1" stopColor="black" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id={`${uid}-sidevol`} gradientUnits="userSpaceOnUse" x1="80" x2="120" y1="0" y2="0">
          <stop offset="0" stopColor="white" stopOpacity="0.14" />
          <stop offset="0.45" stopColor="black" stopOpacity="0.04" />
          <stop offset="1" stopColor="black" stopOpacity="0.28" />
        </linearGradient>
        <linearGradient id={`${uid}-wood`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#E6C394" />
          <stop offset="0.55" stopColor="#B88754" />
          <stop offset="1" stopColor="#865B31" />
        </linearGradient>
        <linearGradient id={`${uid}-matte`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#4A4A4F" />
          <stop offset="0.5" stopColor="#242427" />
          <stop offset="1" stopColor="#111113" />
        </linearGradient>
        <linearGradient id={`${uid}-chrome`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#9CA3AF" />
          <stop offset="0.5" stopColor="#F3F4F6" />
          <stop offset="1" stopColor="#6B7280" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function HangerSvg({ uid, hanger }: { uid: string; hanger: "wood" | "matte" | "none" }) {
  if (hanger === "none") return null;
  const barFill = hanger === "wood" ? `url(#${uid}-wood)` : `url(#${uid}-matte)`;
  return (
    <g aria-hidden="true">
      {/* Steel hook wrapping around the overhead rail bar */}
      <path
        d={`M100,24 L100,15 C100,8.5 93,${HOOK_TOP} 97.5,${HOOK_TOP} C103,${HOOK_TOP} 106,8.5 103.5,12`}
        fill="none"
        stroke={`url(#${uid}-chrome)`}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="100" cy="24" r="2.2" fill="#9CA3AF" />
      {/* Contoured hanger shoulders */}
      <path
        d="M44,45 L97,24 C99,23 101,23 103,24 L156,45 C159,46.5 159.5,50 156,51.5 L102,32 C100.7,31.4 99.3,31.4 98,32 L44,51.5 C40.5,50 41,46.5 44,45 Z"
        fill={barFill}
      />
    </g>
  );
}

function VectorGarmentSvg({
  item,
  uid,
  side,
  hanger,
  resting,
  className = "h-full w-full",
}: {
  item: RailGarment;
  uid: string;
  side: "front" | "back";
  hanger: "wood" | "matte" | "none";
  resting?: boolean;
  className?: string;
}) {
  const kind: GarmentKind = item.kind || "tee";
  const color = item.color || "#3B4D6B";
  const trim = item.trim || mix(color, -0.18);
  const art = artFor(kind, side);

  if (resting) {
    const s = sideShapes(kind);
    return (
      <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className={className} aria-hidden="true">
        <HangerSvg uid={uid} hanger={hanger} />
        <path d={s.body} fill={mix(color, -0.08)} />
        {s.hood && <path d={s.hood} fill={mix(color, -0.12)} />}
        <path d={s.sleeve} fill={color} />
        <path d={s.sleeve} fill={`url(#${uid}-sidevol)`} />
      </svg>
    );
  }

  return (
    <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className={className} aria-hidden="true">
      <HangerSvg uid={uid} hanger={hanger} />
      {art.under && <path d={art.under} fill={mix(color, -0.32)} />}
      <g clipPath={`url(#${uid}-clip-${kind}-${side})`}>
        <path d={art.body} fill={color} />
        {art.hood && <path d={art.hood} fill={mix(color, -0.1)} />}
        {art.sleeves.map((d) => (
          <path key={d} d={d} fill={color} />
        ))}
        {art.panels.map((p, i) => (
          <path key={i} d={p.d} fill={mix(color, p.t)} />
        ))}
        {art.ribs.map((d, i) => (
          <path key={i} d={d} fill={trim} />
        ))}
        <rect x="0" y="0" width={VB_W} height={VB_H} fill={`url(#${uid}-volume)`} />
        <rect x="0" y="0" width={VB_W} height={VB_H} fill={`url(#${uid}-drape)`} />
        {art.seams.map((d, i) => (
          <path
            key={`s-${i}`}
            d={d}
            fill="none"
            stroke="rgba(0,0,0,0.22)"
            strokeWidth="0.9"
          />
        ))}
        {art.stitches.map((d, i) => (
          <path
            key={`st-${i}`}
            d={d}
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeDasharray="2 2"
            strokeWidth="0.8"
          />
        ))}
        {art.folds.map((d, i) => (
          <path
            key={`f-${i}`}
            d={d}
            fill="none"
            stroke="rgba(0,0,0,0.12)"
            strokeLinecap="round"
            strokeWidth="1.2"
          />
        ))}
        {art.cords?.map((d, i) => (
          <path
            key={`c-${i}`}
            d={d}
            fill="none"
            stroke={trim}
            strokeLinecap="round"
            strokeWidth="2.1"
          />
        ))}
        {art.buttons?.map(([cx, cy], i) => (
          <circle
            key={`b-${i}`}
            cx={cx}
            cy={cy}
            r="2.1"
            fill={trim}
            stroke="rgba(0,0,0,0.28)"
            strokeWidth="0.5"
          />
        ))}
      </g>
    </svg>
  );
}

function GarmentStage({
  item,
  uid,
  side,
  hanger,
  resting,
  angle,
}: {
  item: RailGarment;
  uid: string;
  side: "front" | "back";
  hanger: "wood" | "matte" | "none";
  resting: boolean;
  angle: number;
}) {
  const kind: GarmentKind = item.kind || "tee";
  const hasPhoto = Boolean(item.image?.trim());
  const activePhoto =
    resting && item.sideImage?.trim()
      ? item.sideImage.trim()
      : side === "back" && item.backImage?.trim()
        ? item.backImage.trim()
        : item.image?.trim();

  const maskUrl = hasPhoto ? undefined : silhouetteMask(kind, side);
  const brightness = lambert(angle);

  if (hasPhoto && activePhoto) {
    return (
      <div
        className="relative h-full w-full select-none"
        style={{
          filter: `brightness(${brightness.toFixed(3)})`,
        }}
      >
        {/* Overhead hanger */}
        {hanger !== "none" && (
          <svg
            viewBox={`0 0 ${VB_W} ${VB_H}`}
            className="pointer-events-none absolute inset-0 z-10 h-full w-full"
            aria-hidden="true"
          >
            <HangerSvg uid={uid} hanger={hanger} />
          </svg>
        )}

        {/* Hanging garment photo clipped inside tailored canvas beneath the hanger bar */}
        <div
          className="absolute inset-x-[12%] top-[13%] bottom-[8%] overflow-hidden rounded-[16px] border border-black/10 bg-white shadow-[0_14px_28px_-14px_rgba(15,23,42,0.35)]"
          style={
            resting && !item.sideImage
              ? { transform: "scaleX(0.76)", opacity: 0.94 }
              : undefined
          }
        >
          <img
            src={activePhoto}
            alt={item.name}
            draggable={false}
            className="h-full w-full object-cover"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, rgba(0,0,0,0.14) 0%, transparent 18%, transparent 82%, rgba(0,0,0,0.16) 100%)",
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative h-full w-full select-none"
      style={{
        filter: `brightness(${brightness.toFixed(3)}) drop-shadow(0 16px 22px rgba(15,23,42,0.18))`,
        WebkitMaskImage: resting ? undefined : maskUrl,
      }}
    >
      <VectorGarmentSvg item={item} uid={uid} side={side} hanger={hanger} resting={resting} />
    </div>
  );
}

export function GarmentThumbnail({
  item,
  hanger = "wood",
  className = "",
}: {
  item: Pick<RailGarment, "name" | "kind" | "color" | "trim" | "image">;
  hanger?: "wood" | "matte" | "none";
  className?: string;
}) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  if (item.image?.trim()) {
    return (
      <img
        src={item.image.trim()}
        alt={item.name}
        loading="lazy"
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }
  return (
    <div
      className={`relative flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_50%_20%,#FFFFFF_0%,#F2F2F7_72%,#E5E5EA_100%)] p-2 ${className}`}
    >
      <Defs uid={uid} />
      <div className="h-full w-full max-w-[155px] drop-shadow-[0_12px_18px_rgba(15,23,42,0.15)]">
        <VectorGarmentSvg
          item={{ id: uid, ...item }}
          uid={uid}
          side="front"
          hanger={hanger}
          resting={false}
        />
      </div>
    </div>
  );
}

export const ClothingRailHero = React.forwardRef<HTMLElement, ClothingRailHeroProps>(
  function ClothingRailHero(
    {
      items,
      eyebrow,
      heading,
      caption,
      action,
      renderDetailAction,
      autoplay = false,
      interval = 3200,
      hanger = "wood",
      labels: rawLabels,
      onOpenChange,
      className = "",
      ...rest
    },
    ref
  ) {
    const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
    const labels = { ...DEFAULT_LABELS, ...rawLabels };
    const stageRef = React.useRef<HTMLDivElement>(null);
    const trackRef = React.useRef<HTMLDivElement>(null);
    const [stageW, setStageW] = React.useState(680);
    const [activeIdx, setActiveIdx] = React.useState<number | null>(null);
    const [backSide, setBackSide] = React.useState<Record<string, boolean>>({});
    const [detailIdx, setDetailIdx] = React.useState<number | null>(null);
    const [userInteracted, setUserInteracted] = React.useState(false);

    React.useEffect(() => {
      const el = stageRef.current;
      if (!el || typeof ResizeObserver === "undefined") return;
      const update = () => {
        if (el.clientWidth > 0) setStageW(el.clientWidth);
      };
      update();
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }, []);

    React.useEffect(() => {
      if (!autoplay || userInteracted || items.length === 0) return;
      if (
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }
      setActiveIdx((prev) => (prev === null ? 0 : prev));
      const timer = window.setInterval(() => {
        setActiveIdx((prev) => {
          if (prev === null) return 0;
          return (prev + 1) % items.length;
        });
      }, interval);
      return () => window.clearInterval(timer);
    }, [autoplay, interval, items.length, userInteracted]);

    const openDetail = React.useCallback(
      (idx: number | null) => {
        setDetailIdx(idx);
        onOpenChange?.(idx);
      },
      [onOpenChange]
    );

    React.useEffect(() => {
      if (detailIdx === null) return;
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") openDetail(null);
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }, [detailIdx, openDetail]);

    const count = Math.max(1, items.length);
    const isNarrow = stageW < 520;
    const effectiveActiveIdx = activeIdx ?? (isNarrow && items.length > 0 ? 0 : null);
    const itemH = isNarrow
      ? CAROUSEL_H
      : clamp(Math.round((stageW * 0.92) / (count * ASPECT * 0.68)), MIN_WIDE_H, MAX_H);
    const itemW = Math.round(itemH * ASPECT);
    const railTopPx = Math.round((HOOK_TOP / VB_H) * itemH + (RAIL_R / VB_H) * itemH * 0.6);

    React.useEffect(() => {
      if (!isNarrow || effectiveActiveIdx === null) return;
      const track = trackRef.current;
      if (!track) return;
      const child = track.children[effectiveActiveIdx] as HTMLElement | undefined;
      if (!child) return;
      const targetLeft = Math.max(0, child.offsetLeft - (track.clientWidth - child.clientWidth) / 2);
      track.scrollTo({ left: targetLeft, behavior: "smooth" });
    }, [isNarrow, effectiveActiveIdx, itemW]);

    const activeItem = effectiveActiveIdx !== null ? items[effectiveActiveIdx] ?? null : null;
    const detailItem = detailIdx !== null ? items[detailIdx] ?? null : null;

    const handleSelectGarment = (idx: number) => {
      setUserInteracted(true);
      if (effectiveActiveIdx === idx) {
        openDetail(idx);
      } else {
        setActiveIdx(idx);
      }
    };

    const stepGarment = (delta: number) => {
      if (items.length === 0) return;
      setUserInteracted(true);
      const base = effectiveActiveIdx ?? 0;
      const next = (base + delta + items.length) % items.length;
      setActiveIdx(next);
    };

    const toggleSide = (item: RailGarment) => {
      setUserInteracted(true);
      setBackSide((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
    };

    return (
      <section
        ref={ref}
        className={`relative w-full ${className}`.trim()}
        {...rest}
      >
        <Defs uid={uid} />

        {(eyebrow || heading) && (
          <div className="mb-3 text-center">
            {eyebrow && (
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6B7280]">
                {eyebrow}
              </p>
            )}
            {heading && (
              <h2 className="mt-1 text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] leading-[1.16] text-[#111827]">
                {heading}
              </h2>
            )}
          </div>
        )}

        {/* Interactive 3D Clothing Rail */}
        <div
          ref={stageRef}
          className="relative w-full overflow-hidden rounded-[22px] border border-[#E5E5EA] bg-[#F7F7FA] px-2 pt-4 pb-5"
        >
          {/* Ambient studio floor shadow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 bottom-3 h-8 rounded-full opacity-40 blur-xl"
            style={{ background: "radial-gradient(ellipse at center, rgba(15,23,42,0.28), transparent 70%)" }}
          />

          {/* Metallic brushed rail bar */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-4 left-4 z-10 h-[7px] rounded-full border border-black/15 shadow-xs"
            style={{
              top: railTopPx + 14,
              background:
                "linear-gradient(180deg, #F9FAFB 0%, #D1D5DB 48%, #6B7280 100%)",
            }}
          />

          {/* Rail wall end-caps */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-3 z-10 h-3.5 w-3.5 -translate-y-1/2 rounded-full border border-black/20 bg-zinc-400 shadow-xs"
            style={{ top: railTopPx + 17.5 }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-3 z-10 h-3.5 w-3.5 -translate-y-1/2 rounded-full border border-black/20 bg-zinc-400 shadow-xs"
            style={{ top: railTopPx + 17.5 }}
          />

          {/* Narrow mobile stepper buttons */}
          {isNarrow && items.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => stepGarment(-1)}
                aria-label="Previous garment"
                className="absolute top-1/2 left-2.5 z-30 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#E5E5EA] bg-white/95 text-[15px] font-bold text-[#111827] shadow-sm hover:bg-white"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => stepGarment(1)}
                aria-label="Next garment"
                className="absolute top-1/2 right-2.5 z-30 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[#E5E5EA] bg-white/95 text-[15px] font-bold text-[#111827] shadow-sm hover:bg-white"
              >
                ›
              </button>
            </>
          )}

          <div
            ref={trackRef}
            className={`relative flex items-start ${
              isNarrow
                ? "overflow-x-auto snap-x snap-mandatory gap-4 px-12 [scrollbar-width:none]"
                : "justify-center"
            }`}
            style={{
              height: itemH + 16,
              perspective: `${PERSPECTIVE}px`,
            }}
          >
            {items.map((item, idx) => {
              const isSelected = effectiveActiveIdx === idx;
              const isBack = Boolean(backSide[item.id]);
              const resting = !isSelected;
              const angle = resting ? REST : isBack ? 180 : 0;
              const overlapMargin =
                !isNarrow && idx > 0 ? -Math.round(itemW * (0.28 - GAP)) : 0;

              return (
                <div
                  key={item.id}
                  className={`relative shrink-0 snap-center transition-[transform,z-index] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isSelected ? "z-20" : "z-10 hover:z-15"
                  }`}
                  style={{
                    width: itemW,
                    height: itemH,
                    marginLeft: overlapMargin,
                    transformStyle: "preserve-3d",
                    transformOrigin: "50% 4%",
                    transform: isSelected
                      ? `rotateY(${isBack ? 180 : 0}deg) scale(1.02)`
                      : `rotateY(${REST}deg) scale(0.95)`,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectGarment(idx)}
                    aria-label={`${item.name}${item.tag ? ` (${item.tag})` : ""}`}
                    aria-pressed={isSelected}
                    className="group relative block h-full w-full cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                    style={{
                      transform: isBack && isSelected ? "scaleX(-1)" : undefined,
                    }}
                  >
                    <GarmentStage
                      item={item}
                      uid={uid}
                      side={isSelected && isBack ? "back" : "front"}
                      hanger={hanger}
                      resting={resting}
                      angle={angle}
                    />

                    {/* Crisp hang-tag pill on selected garment */}
                    {item.tag && isSelected && (
                      <span className="pointer-events-none absolute right-2 bottom-2 z-20 inline-flex items-center rounded-full bg-[#111827] px-2.5 py-0.5 text-[11px] font-bold tracking-[-0.01em] text-white shadow-sm tabular-nums">
                        {item.tag}
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Interactive Caption & Controls Bar */}
        <div className="mt-3.5 flex flex-col items-center gap-2.5 text-center">
          {activeItem ? (
            <div className="w-full rounded-2xl border border-[#E5E5EA] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
              <div className="min-w-0 text-left">
                <div className="flex items-center gap-2">
                  <p className="truncate text-[15px] font-semibold tracking-[-0.01em] text-[#111827]">
                    {activeItem.name}
                  </p>
                  {activeItem.tag && (
                    <span className="shrink-0 rounded-full bg-[#007AFF]/10 px-2 py-0.5 text-[12px] font-semibold text-[#007AFF] tabular-nums">
                      {activeItem.tag}
                    </span>
                  )}
                </div>
                {activeItem.description && (
                  <p className="mt-0.5 line-clamp-1 text-[13px] text-[#6B7280]">
                    {activeItem.description}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleSide(activeItem)}
                  className="h-8 rounded-lg border border-[#E5E5EA] bg-[#F2F2F7] px-2.5 text-[12px] font-semibold text-[#1C1C1E] hover:bg-[#E5E5EA] transition-colors"
                >
                  {backSide[activeItem.id] ? labels.front : labels.back}
                </button>
                <button
                  type="button"
                  onClick={() => openDetail(effectiveActiveIdx)}
                  className="h-8 rounded-lg bg-[#007AFF] px-3 text-[12px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
                >
                  {labels.show}
                </button>
              </div>
            </div>
          ) : (
            caption && (
              <p className="max-w-md text-[13px] leading-[1.45] text-[#6B7280]">{caption}</p>
            )
          )}

          {action && <div className="mt-1">{action}</div>}
        </div>

        {/* Portal Detail Drawer / Modal */}
        {detailItem &&
          detailIdx !== null &&
          typeof document !== "undefined" &&
          createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label={detailItem.name}
              onClick={() => openDetail(null)}
              className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4 backdrop-blur-xs"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-lg overflow-hidden rounded-t-[24px] sm:rounded-[24px] border border-[#E5E5EA] bg-white shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-[#E5E5EA] px-5 py-3.5">
                  <div className="min-w-0">
                    <h3 className="truncate text-[17px] font-semibold tracking-[-0.01em] text-[#111827]">
                      {detailItem.name}
                    </h3>
                    {detailItem.tag && (
                      <p className="text-[13px] font-semibold text-[#007AFF] tabular-nums">
                        {detailItem.tag}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleSide(detailItem)}
                      className="h-8 rounded-lg border border-[#E5E5EA] bg-[#F2F2F7] px-3 text-[12px] font-semibold text-[#1C1C1E]"
                    >
                      {backSide[detailItem.id] ? labels.front : labels.back}
                    </button>
                    <button
                      type="button"
                      onClick={() => openDetail(null)}
                      className="h-8 rounded-lg border border-[#E5E5EA] bg-white px-3 text-[12px] font-semibold text-[#3C3C43]"
                    >
                      {labels.close}
                    </button>
                  </div>
                </div>

                <div className="grid sm:grid-cols-12 gap-4 p-5 items-center">
                  <div className="sm:col-span-5 mx-auto w-[170px] h-[250px] rounded-2xl bg-[#F2F2F7] p-2">
                    <GarmentStage
                      item={detailItem}
                      uid={uid}
                      side={backSide[detailItem.id] ? "back" : "front"}
                      hanger={hanger}
                      resting={false}
                      angle={0}
                    />
                  </div>
                  <div className="sm:col-span-7 space-y-3 text-left">
                    {detailItem.description && (
                      <p className="text-[14px] leading-[1.45] text-[#3C3C43]">
                        {detailItem.description}
                      </p>
                    )}
                    {detailItem.details && detailItem.details.length > 0 && (
                      <ul className="space-y-1.5 border-t border-[#E5E5EA] pt-3 text-[13px] text-[#3C3C43]">
                        {detailItem.details.map((fact, idx) => (
                          <li key={idx} className="flex items-center gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#007AFF] shrink-0" />
                            <span>{fact}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {renderDetailAction && (
                      <div className="pt-2">
                        {renderDetailAction(detailItem, detailIdx, () => openDetail(null))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>,
            document.body
          )}
      </section>
    );
  }
);
export default ClothingRailHero;
