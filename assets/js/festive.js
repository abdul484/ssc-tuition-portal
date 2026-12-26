/**
 * ============================================================================
 * SSC Students Study Circle — Site-Wide Christmas & New Year 2027 Festive UI
 * ============================================================================
 * Reference-matched festive decor across all public & admin views:
 *   1. Top header left/right pine garlands with swaying baubles, pinecones,
 *      holly berries, and blinking warm-white fairy lights.
 *   2. Centered cream & champagne-gold "Merry Christmas & Happy New Year" ribbon.
 *   3. Crisp Santa hat + holly sprig perched on the header "Enroll Now ->" pill.
 *   4. Home-only corner pine garlands around the hero book-stack card.
 *   5. Non-interactive DPR canvas rendering soft snowfall/bokeh, warm festive
 *      fireworks (crackers) with glowing trails & burst flashes, and illustrated
 *      falling gift boxes with realistic damped bounce physics & ground shadows.
 *   6. Web Audio API celesta/music-box Christmas melody + subtle cracker pops
 *      (muted by default) via the bottom-right dark-espresso & gold Sound pill.
 *   7. Admin-only master ON/OFF control via Admin Dashboard -> Settings
 *      (persisted in localStorage 'ssc_festive_enabled' + graceful Supabase sync).
 */
(function () {
  'use strict';

  // Master static kill-switch if the seasonal theme is ever retired in code.
  const SSC_FESTIVE_MODE = true;

  // Admin-persisted preference key managed via Admin Dashboard -> Settings.
  const STORAGE_KEY_ENABLED = 'ssc_festive_enabled';

  // Warm SSC palette for fireworks/crackers (vivid on Home, petite gold on inner screens).
  const GRAND_CRACKER_PALETTE = [
    { hex: '#FFD700', rgb: '255, 215, 0', halo: '245, 210, 138' },   // Champagne Gold
    { hex: '#FF9E2C', rgb: '255, 158, 44', halo: '255, 196, 120' },  // Warm Amber
    { hex: '#FFF7E6', rgb: '255, 247, 230', halo: '255, 224, 163' }, // Soft Ivory
    { hex: '#E63946', rgb: '230, 57, 70', halo: '255, 145, 154' }    // Ruby Sparkle
  ];

  const SUBTLE_CRACKER_PALETTE = [
    { hex: '#FFD700', rgb: '255, 215, 0', halo: '245, 210, 138' },   // Champagne Gold
    { hex: '#FFF7E6', rgb: '255, 247, 230', halo: '255, 224, 163' }  // Soft Ivory
  ];

  // Wrapping color themes for falling illustrated festive gifts.
  const GIFT_THEMES = [
    { wrapTop: '#B52B31', wrapBot: '#871B20', lid: '#C9383E', ribbon: '#E5C158', bowLight: '#FFF2B2', bowDark: '#B38728' },
    { wrapTop: '#D9B145', wrapBot: '#AA8422', lid: '#E6C25A', lidShadow: '#936E19', ribbon: '#9E2228', bowLight: '#E04D53', bowDark: '#781419' },
    { wrapTop: '#2E5E40', wrapBot: '#1E422C', lid: '#3B7450', ribbon: '#E5C158', bowLight: '#FFF2B2', bowDark: '#B38728' },
    { wrapTop: '#F4EBD9', wrapBot: '#D8C7AE', lid: '#FFF7E8', ribbon: '#A8282E', bowLight: '#DC4C52', bowDark: '#7A161B' }
  ];

  const reducedMotionQuery = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  let canvas = null;
  let ctx = null;
  let soundToggleBtn = null;
  let garlandBarEl = null;

  let rafId = null;
  let lastFrameTime = 0;
  let vw = 0;
  let vh = 0;
  let dpr = 1;
  let isMobile = false;

  // Active mode: 'off' | 'subtle' (inner/admin screens) | 'grand' (Home)
  let activeMode = 'off';

  const snowflakes = [];
  const rockets = [];
  const sparks = [];
  const trailEmbers = [];
  const burstFlashes = [];
  const gifts = [];
  let nextFireworkAt = 0;
  let initialBurstQueued = false;
  let nextGiftAt = 0;

  // Web Audio API celesta/music-box & soft cracker synthesis (muted by default)
  let audioCtx = null;
  let masterMusicGain = null;
  let noiseBuffer = null;
  let soundEnabled = false;
  let musicSchedulerTimer = null;
  let nextMusicStepTime = 0;
  let musicStepIdx = 0;

  function randomRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function isReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  function isAdminFestiveEnabled() {
    if (!SSC_FESTIVE_MODE) return false;
    try {
      const stored = localStorage.getItem(STORAGE_KEY_ENABLED);
      if (stored === 'false') return false;
      if (stored === 'true') return true;
    } catch (e) {
      // Fall back to default ON if storage is blocked
    }
    return true;
  }

  function isHomeScreenActive() {
    const hash = (window.location.hash || '').toLowerCase();
    const pathname = (window.location.pathname || '').toLowerCase();

    if (
      pathname.endsWith('/about.html') ||
      pathname.endsWith('/books.html') ||
      pathname.endsWith('/students.html') ||
      pathname.endsWith('/classes.html') ||
      pathname.endsWith('/enrollment.html') ||
      pathname.endsWith('/admin.html')
    ) {
      return false;
    }

    const homeEl = document.getElementById('home');
    if (!homeEl) return false;
    if (document.body.classList.contains('view-admin')) return false;
    if (hash && hash !== '#home' && hash !== '#about' && hash !== '#') {
      return false;
    }
    return homeEl.style.display !== 'none';
  }

  function determineScreenMode() {
    if (!isAdminFestiveEnabled()) return 'off';
    return isHomeScreenActive() ? 'grand' : 'subtle';
  }

  function syncBodyClasses(mode) {
    const enabled = mode !== 'off';
    document.body.classList.toggle('ssc-festive-active', enabled);
    document.body.classList.toggle('ssc-inner-page', mode === 'subtle');
    const scrolled = (window.scrollY || window.pageYOffset || 0) > 64;
    document.body.classList.toggle('ssc-festive-scrolled', scrolled);
  }

  // ==========================================================================
  // SVG ARTWORK GENERATORS (Top Garlands, Gold Ribbon, Santa Hat, Hero Card)
  // ==========================================================================

  function svgPineCluster(cx, cy, radius, angleDeg) {
    const x0 = Number(cx);
    const y0 = Number(cy);
    const needles = [];
    const tones = ['#1D3922', '#284C2E', '#36633B', '#487A4B'];
    for (let i = -3; i <= 3; i++) {
      const a = ((angleDeg + i * 24) * Math.PI) / 180;
      const len = radius * (i % 2 === 0 ? 1.0 : 0.84);
      const tx = (x0 + Math.cos(a) * len).toFixed(1);
      const ty = (y0 + Math.sin(a) * len).toFixed(1);
      const tone = tones[(i + 3) % tones.length];
      needles.push(`<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${tx}" y2="${ty}" stroke="${tone}" stroke-width="2.1" stroke-linecap="round"/>`);
    }
    return `<g opacity="0.96">${needles.join('')}</g>`;
  }

  function svgPinecone(cx, cy, angleDeg, scale) {
    const s = scale || 1;
    return `
      <g transform="translate(${cx},${cy}) rotate(${angleDeg}) scale(${s})">
        <ellipse cx="0" cy="0" rx="6.5" ry="9.5" fill="#5A3925"/>
        <path d="M-5,-4 Q0,-7 5,-4 M-6,0 Q0,-3 6,0 M-5,4 Q0,1 5,4" stroke="#8C6041" stroke-width="1.4" fill="none" stroke-linecap="round"/>
        <circle cx="-2" cy="-5" r="1.1" fill="#E8D8C3" opacity="0.7"/>
        <circle cx="2.5" cy="-1" r="1.1" fill="#E8D8C3" opacity="0.65"/>
        <circle cx="-1.5" cy="3.5" r="1.1" fill="#E8D8C3" opacity="0.6"/>
      </g>
    `;
  }

  function svgBerryCluster(cx, cy) {
    return `
      <g>
        <circle cx="${cx - 3.2}" cy="${cy + 1.4}" r="2.7" fill="#A4161A"/>
        <circle cx="${cx + 2.8}" cy="${cy + 2.2}" r="2.6" fill="#B91C1C"/>
        <circle cx="${cx}" cy="${cy - 2.3}" r="2.8" fill="#D62828"/>
        <circle cx="${cx - 0.8}" cy="${cy - 3.1}" r="0.85" fill="#FFE5E5" opacity="0.85"/>
        <circle cx="${cx - 4}" cy="${cy + 0.6}" r="0.75" fill="#FFE5E5" opacity="0.8"/>
      </g>
    `;
  }

  function svgFairyLight(cx, cy, durSec, delaySec, prefix) {
    return `
      <g class="ssc-fairy-light" style="--twinkle-dur:${durSec}s; --twinkle-delay:${delaySec}s;">
        <circle cx="${cx}" cy="${cy}" r="6.5" fill="url(#${prefix}-halo)"/>
        <circle cx="${cx}" cy="${cy}" r="2.1" fill="#FFFDF0"/>
      </g>
    `;
  }

  function svgHangingBauble(cx, topY, dropLen, radius, variant, durSec, delaySec, prefix) {
    const gradId = variant === 'red' ? `${prefix}-red` : `${prefix}-gold`;
    const cy = topY + dropLen + radius;
    return `
      <g class="ssc-sway-bauble" style="--sway-dur:${durSec}s; --sway-delay:${delaySec}s;">
        <line x1="${cx}" y1="${topY}" x2="${cx}" y2="${cy - radius}" stroke="#C9A24E" stroke-width="1"/>
        <rect x="${(cx - 2.4).toFixed(1)}" y="${(cy - radius - 2.5).toFixed(1)}" width="4.8" height="3.2" rx="1" fill="#D4AF37"/>
        <circle cx="${cx}" cy="${cy}" r="${radius}" fill="url(#${gradId})"/>
        <ellipse cx="${(cx - radius * 0.34).toFixed(1)}" cy="${(cy - radius * 0.34).toFixed(1)}" rx="${(radius * 0.24).toFixed(1)}" ry="${(radius * 0.16).toFixed(1)}" transform="rotate(-25 ${cx} ${cy})" fill="#FFFFFF" opacity="0.65"/>
      </g>
    `;
  }

  function svgHangingStar(cx, topY, dropLen, scale, durSec, delaySec, prefix) {
    const cy = topY + dropLen + 7;
    return `
      <g class="ssc-sway-bauble" style="--sway-dur:${durSec}s; --sway-delay:${delaySec}s;">
        <line x1="${cx}" y1="${topY}" x2="${cx}" y2="${cy - 6}" stroke="#C9A24E" stroke-width="0.9"/>
        <polygon transform="translate(${cx},${cy}) scale(${scale})" points="0,-9 2.4,-2.8 9,-2.8 3.6,1.4 5.6,8 0,4.2 -5.6,8 -3.6,1.4 -9,-2.8 -2.4,-2.8" fill="url(#${prefix}-gold)" stroke="#9A721E" stroke-width="0.6"/>
      </g>
    `;
  }

  function svgHangingSnowflake(cx, topY, dropLen, durSec, delaySec) {
    const cy = topY + dropLen + 8;
    return `
      <g class="ssc-sway-bauble" style="--sway-dur:${durSec}s; --sway-delay:${delaySec}s;">
        <line x1="${cx}" y1="${topY}" x2="${cx}" y2="${cy - 7}" stroke="#C9A24E" stroke-width="0.9"/>
        <g transform="translate(${cx},${cy})" stroke="#D4B26A" stroke-width="1.3" stroke-linecap="round">
          <line x1="-7" y1="0" x2="7" y2="0"/>
          <line x1="-3.5" y1="-6.1" x2="3.5" y2="6.1"/>
          <line x1="-3.5" y1="6.1" x2="3.5" y2="-6.1"/>
          <circle cx="0" cy="0" r="1.6" fill="#FAF0D7" stroke="none"/>
        </g>
      </g>
    `;
  }

  function sharedGarlandDefs(prefix) {
    return `
      <defs>
        <radialGradient id="${prefix}-red" cx="35%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#FF7B7B"/>
          <stop offset="38%" stop-color="#C1121F"/>
          <stop offset="100%" stop-color="#69070E"/>
        </radialGradient>
        <radialGradient id="${prefix}-gold" cx="35%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#FFF5C4"/>
          <stop offset="45%" stop-color="#D9AE42"/>
          <stop offset="100%" stop-color="#8A6314"/>
        </radialGradient>
        <radialGradient id="${prefix}-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFF8D2" stop-opacity="0.95"/>
          <stop offset="45%" stop-color="#FFE082" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#FFD54F" stop-opacity="0"/>
        </radialGradient>
      </defs>
    `;
  }

  function buildWingGarlandSvg(side) {
    const isRight = side === 'right';
    const prefix = isRight ? 'ssc-wg-r' : 'ssc-wg-l';
    const spineY = (x) => 12 + Math.sin((x / 560) * Math.PI * 3.1 + (isRight ? 0.8 : 0)) * 11;

    const boughs = [];
    for (let x = -8; x <= 568; x += 14) {
      const y = spineY(x);
      boughs.push(svgPineCluster(x, y, 16 + (Math.abs(x) % 3) * 2, isRight ? -105 : 95));
      boughs.push(svgPineCluster(x + 6, y + 6, 13, 118));
      boughs.push(svgPineCluster(x - 4, y - 5, 12, 62));
    }

    const ornamentMarkup = isRight
      ? [
          svgPinecone(84, spineY(84) + 8, 22, 0.92),
          svgPinecone(215, spineY(215) + 9, -18, 1.0),
          svgPinecone(362, spineY(362) + 8, 24, 0.98),
          svgPinecone(492, spineY(492) + 7, -20, 0.92),
          svgBerryCluster(42, spineY(42) + 6),
          svgBerryCluster(146, spineY(146) + 4),
          svgBerryCluster(292, spineY(292) + 5),
          svgBerryCluster(432, spineY(432) + 4),
          svgBerryCluster(530, spineY(530) + 5),
          svgHangingBauble(66, spineY(66) + 8, 10, 8.2, 'red', 4.6, -0.7, prefix),
          svgHangingBauble(168, spineY(168) + 9, 12, 7.2, 'gold', 5.1, -2.2, prefix),
          svgHangingBauble(262, spineY(262) + 8, 15, 8.8, 'red', 4.3, -1.4, prefix),
          svgHangingBauble(340, spineY(340) + 9, 11, 7.5, 'gold', 4.9, -3.1, prefix),
          svgHangingBauble(452, spineY(452) + 9, 18, 9.2, 'gold', 4.4, -0.4, prefix),
          svgHangingBauble(482, spineY(482) + 9, 25, 8.5, 'red', 5.3, -2.5, prefix),
          svgHangingStar(522, spineY(522) + 9, 20, 1.05, 4.7, -1.8, prefix)
        ]
      : [
          svgPinecone(74, spineY(74) + 7, -22, 0.94),
          svgPinecone(196, spineY(196) + 9, 20, 1.0),
          svgPinecone(344, spineY(344) + 8, -24, 0.98),
          svgPinecone(476, spineY(476) + 7, 18, 0.92),
          svgBerryCluster(30, spineY(30) + 5),
          svgBerryCluster(128, spineY(128) + 4),
          svgBerryCluster(264, spineY(264) + 5),
          svgBerryCluster(412, spineY(412) + 4),
          svgBerryCluster(516, spineY(516) + 5),
          svgHangingStar(26, spineY(26) + 10, 18, 1.0, 4.5, -1.1, prefix),
          svgHangingSnowflake(54, spineY(54) + 9, 24, 5.2, -2.6),
          svgHangingBauble(82, spineY(82) + 9, 19, 9.0, 'red', 4.4, -0.5, prefix),
          svgHangingBauble(142, spineY(142) + 8, 13, 7.6, 'gold', 4.9, -2.1, prefix),
          svgHangingBauble(238, spineY(238) + 9, 11, 7.4, 'gold', 5.0, -3.4, prefix),
          svgHangingBauble(308, spineY(308) + 8, 15, 8.6, 'red', 4.3, -1.6, prefix),
          svgHangingBauble(418, spineY(418) + 8, 11, 7.4, 'gold', 4.8, -0.9, prefix),
          svgHangingBauble(496, spineY(496) + 7, 10, 7.8, 'red', 5.2, -2.9, prefix)
        ];

    const lights = [];
    for (let i = 0; i < 14; i++) {
      const x = 18 + i * 38;
      const y = spineY(x) + (i % 2 === 0 ? 4 : -2);
      const dur = (2.1 + (i % 4) * 0.45).toFixed(2);
      const delay = (-(i * 0.47) % 3.2).toFixed(2);
      lights.push(svgFairyLight(x, y.toFixed(1), dur, delay, prefix));
    }

    const wirePts = [];
    for (let x = 0; x <= 560; x += 28) {
      wirePts.push(`${x === 0 ? 'M' : 'L'} ${x},${(spineY(x) + 3).toFixed(1)}`);
    }

    return `
      <svg viewBox="0 0 560 92" preserveAspectRatio="${isRight ? 'xMaxYMin slice' : 'xMinYMin slice'}" aria-hidden="true">
        ${sharedGarlandDefs(prefix)}
        <g class="ssc-garland-breeze">
          <path d="M-8,12 Q140,36 280,18 T568,14" stroke="#1E3A22" stroke-width="6" stroke-linecap="round" fill="none" opacity="0.5"/>
          ${boughs.join('')}
          <path d="${wirePts.join(' ')}" stroke="#D4AF37" stroke-width="1.15" fill="none" opacity="0.72"/>
          ${ornamentMarkup.join('')}
          ${lights.join('')}
        </g>
      </svg>
    `;
  }

  function buildCenterRibbonBannerEl() {
    const wrap = document.createElement('div');
    wrap.className = 'ssc-ribbon-banner-wrap';
    wrap.innerHTML = `
      <div class="ssc-ribbon-banner-box">
        <svg class="ssc-ribbon-svg" viewBox="0 0 420 52" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="ssc-ribbon-cream" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#E6C980"/>
              <stop offset="12%" stop-color="#F8ECCB"/>
              <stop offset="50%" stop-color="#FDF6E2"/>
              <stop offset="88%" stop-color="#F8ECCB"/>
              <stop offset="100%" stop-color="#E6C980"/>
            </linearGradient>
            <linearGradient id="ssc-ribbon-tail" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#E6C574"/>
              <stop offset="100%" stop-color="#B88E38"/>
            </linearGradient>
          </defs>
          <!-- Folded Ribbon Swallowtails -->
          <polygon points="4,13 38,13 38,44 4,44 15,28" fill="url(#ssc-ribbon-tail)" stroke="#A77F32" stroke-width="0.9"/>
          <polygon points="416,13 382,13 382,44 416,44 405,28" fill="url(#ssc-ribbon-tail)" stroke="#A77F32" stroke-width="0.9"/>
          <!-- Dark Fold Crease Triangles -->
          <polygon points="24,38 38,38 38,44" fill="#7D5C1E"/>
          <polygon points="396,38 382,38 382,44" fill="#7D5C1E"/>
          <!-- Main Gently Arched Satin Ribbon -->
          <path d="M 24,7 Q 210,14 396,7 L 396,38 Q 210,45 24,38 Z" fill="url(#ssc-ribbon-cream)" stroke="#B89040" stroke-width="1.2"/>
          <!-- Inner Filigree Gold Border -->
          <path d="M 30,11 Q 210,18 390,11 M 30,34 Q 210,41 390,34" stroke="#D1A648" stroke-width="0.8" fill="none" opacity="0.8"/>
        </svg>
        <span class="ssc-ribbon-label">
          <svg class="ssc-ribbon-sparkle" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6Z"/>
          </svg>
          <span>Merry Christmas &amp; Happy New Year</span>
          <svg class="ssc-ribbon-sparkle" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="animation-delay:-1.4s">
            <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6Z"/>
          </svg>
        </span>
      </div>
    `;
    return wrap;
  }

  function buildSantaHatEl() {
    const hat = document.createElement('span');
    hat.className = 'ssc-enroll-santa-hat';
    hat.setAttribute('aria-hidden', 'true');
    hat.innerHTML = `
      <svg viewBox="0 0 64 68" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="ssc-hat-red" x1="15%" y1="10%" x2="85%" y2="85%">
            <stop offset="0%" stop-color="#E53935"/>
            <stop offset="55%" stop-color="#B71C1C"/>
            <stop offset="100%" stop-color="#7F1010"/>
          </linearGradient>
          <linearGradient id="ssc-hat-fur" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="100%" stop-color="#EFE7DC"/>
          </linearGradient>
        </defs>
        <!-- Tiny Holly Sprig at Bottom-Right Rim -->
        <g transform="translate(40,42) rotate(16)">
          <path d="M0,0 C4,-5 11,-5 14,0 C9,2 5,3 0,0 Z" fill="#234E2E"/>
          <path d="M2,1 C7,2 12,7 10,12 C6,9 3,6 2,1 Z" fill="#2F6A3E"/>
          <circle cx="3" cy="2" r="2.1" fill="#C1121F"/>
          <circle cx="7" cy="4.2" r="1.9" fill="#E63946"/>
          <circle cx="4.5" cy="-0.6" r="1.7" fill="#D62828"/>
        </g>
        <!-- Curved Red Felt Cone -->
        <path d="M 10,27 C 13,9 33,2 47,12 C 55,17 57,26 55,34 C 50,27 42,24 37,26 C 28,27 17,28 10,27 Z" fill="url(#ssc-hat-red)"/>
        <!-- Soft Highlight Fold -->
        <path d="M 17,21 C 21,11 33,8 42,13" stroke="#FF8A80" stroke-width="2" stroke-linecap="round" opacity="0.45"/>
        <!-- White Pom-Pom -->
        <circle cx="55.5" cy="34.5" r="5.6" fill="url(#ssc-hat-fur)" stroke="#E3D8C8" stroke-width="0.8"/>
        <!-- Fluffy Faux-Fur Brim -->
        <path d="M 6,27 C 6,22 14,20 26,22 C 38,24 46,30 45,35 C 44,40 34,37 22,34 C 12,32 6,31 6,27 Z" fill="url(#ssc-hat-fur)" stroke="#E5DACB" stroke-width="0.9"/>
      </svg>
    `;
    return hat;
  }

  function buildHeroCornerGarlandSvg(position) {
    const isBottom = position === 'bl';
    const prefix = isBottom ? 'ssc-hero-bl' : 'ssc-hero-tl';
    if (!isBottom) {
      // Top-Left corner pine branch hugging the rounded corner + 2 hanging baubles
      const sprigs = [
        svgPineCluster(18, 128, 16, 175),
        svgPineCluster(22, 102, 17, 160),
        svgPineCluster(25, 74, 18, 145),
        svgPineCluster(30, 48, 19, 130),
        svgPineCluster(46, 30, 19, 110),
        svgPineCluster(74, 24, 18, 85),
        svgPineCluster(104, 22, 17, 75),
        svgPineCluster(134, 21, 15, 65)
      ];
      return `
        <svg viewBox="0 0 185 205" aria-hidden="true">
          ${sharedGarlandDefs(prefix)}
          <g>
            <path d="M22,138 Q22,30 144,20" stroke="#1E3A22" stroke-width="5.5" stroke-linecap="round" fill="none" opacity="0.5"/>
            ${sprigs.join('')}
            ${svgPinecone(32, 42, -32, 0.92)}
            ${svgPinecone(86, 26, 25, 0.85)}
            ${svgBerryCluster(24, 88)}
            ${svgBerryCluster(56, 29)}
            ${svgBerryCluster(118, 22)}
            ${svgFairyLight(23, 116, 2.5, -0.3, prefix)}
            ${svgFairyLight(29, 62, 2.9, -1.2, prefix)}
            ${svgFairyLight(66, 26, 2.3, -2.0, prefix)}
            ${svgFairyLight(102, 24, 3.1, -0.8, prefix)}
            ${svgFairyLight(136, 22, 2.6, -1.6, prefix)}
            ${svgHangingBauble(54, 42, 34, 8.8, 'red', 4.4, -0.6, prefix)}
            ${svgHangingBauble(74, 34, 18, 7.2, 'gold', 5.1, -2.3, prefix)}
          </g>
        </svg>
      `;
    }

    // Bottom-Left L-shaped pine branch corner matching reference image
    const blSprigs = [
      svgPineCluster(22, 34, 16, 175),
      svgPineCluster(24, 64, 18, 160),
      svgPineCluster(27, 94, 19, 145),
      svgPineCluster(36, 122, 20, 125),
      svgPineCluster(62, 134, 19, 95),
      svgPineCluster(94, 138, 18, 82),
      svgPineCluster(126, 139, 16, 70)
    ];
    return `
      <svg viewBox="0 0 175 160" aria-hidden="true">
        ${sharedGarlandDefs(prefix)}
        <g>
          <path d="M22,28 Q24,138 134,140" stroke="#1E3A22" stroke-width="5.5" stroke-linecap="round" fill="none" opacity="0.5"/>
          ${blSprigs.join('')}
          ${svgPinecone(32, 112, 35, 0.9)}
          ${svgBerryCluster(26, 78)}
          ${svgBerryCluster(78, 135)}
          ${svgBerryCluster(112, 138)}
          ${svgFairyLight(24, 46, 2.8, -0.9, prefix)}
          ${svgFairyLight(28, 96, 2.4, -1.8, prefix)}
          ${svgFairyLight(50, 130, 3.0, -0.2, prefix)}
          ${svgFairyLight(94, 136, 2.6, -1.5, prefix)}
          ${svgFairyLight(126, 139, 2.3, -2.4, prefix)}
        </g>
      </svg>
    `;
  }

  function mountHeaderDecor() {
    const header = document.querySelector('header');
    if (header && !document.getElementById('ssc-festive-garland-bar')) {
      garlandBarEl = document.createElement('div');
      garlandBarEl.id = 'ssc-festive-garland-bar';
      garlandBarEl.setAttribute('aria-hidden', 'true');

      const leftWing = document.createElement('div');
      leftWing.className = 'ssc-garland-wing ssc-garland-wing--left';
      leftWing.innerHTML = buildWingGarlandSvg('left');

      const rightWing = document.createElement('div');
      rightWing.className = 'ssc-garland-wing ssc-garland-wing--right';
      rightWing.innerHTML = buildWingGarlandSvg('right');

      garlandBarEl.appendChild(leftWing);
      garlandBarEl.appendChild(buildCenterRibbonBannerEl());
      garlandBarEl.appendChild(rightWing);
      header.appendChild(garlandBarEl);
    }

    // Santa Hat on header Enroll Now pill buttons
    const enrollBtns = document.querySelectorAll('header > div:first-child a[href*="enrollment"], #header-enroll-btn');
    enrollBtns.forEach((btn) => {
      if (!btn.querySelector('.ssc-enroll-santa-hat')) {
        btn.appendChild(buildSantaHatEl());
      }
    });

    // Home hero Learn/Practice/Improve/Grow card corner garlands (strictly Home page)
    const heroCard = document.querySelector('#home .hero-book-card');
    if (heroCard) {
      if (!heroCard.querySelector('.ssc-hero-garland-tl')) {
        const tl = document.createElement('div');
        tl.className = 'ssc-hero-garland-corner ssc-hero-garland-tl';
        tl.setAttribute('aria-hidden', 'true');
        tl.innerHTML = buildHeroCornerGarlandSvg('tl');
        heroCard.appendChild(tl);
      }
      if (!heroCard.querySelector('.ssc-hero-garland-bl')) {
        const bl = document.createElement('div');
        bl.className = 'ssc-hero-garland-corner ssc-hero-garland-bl';
        bl.setAttribute('aria-hidden', 'true');
        bl.innerHTML = buildHeroCornerGarlandSvg('bl');
        heroCard.appendChild(bl);
      }
    }
  }

  // ==========================================================================
  // WEB AUDIO API: WARM MUSIC-BOX / CELESTA CHRISTMAS MELODY (MUTED DEFAULT)
  // ==========================================================================
  // Soft C-Major arrangement: Jingle Bells chorus + gentle warm Christmas coda
  const NOTE_FREQ = {
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0
  };

  // [melodyNoteOrNull, bassNoteOrNull, beatsInEighths]
  const MUSIC_BOX_SEQUENCE = [
    // "Jingle bells, jingle bells, jingle all the way"
    ['E5', 'C4', 1], ['E5', null, 1], ['E5', null, 2],
    ['E5', 'G4', 1], ['E5', null, 1], ['E5', null, 2],
    ['E5', 'C4', 1], ['G5', null, 1], ['C5', null, 1.5], ['D5', null, 0.5],
    ['E5', 'C4', 4],

    // "Oh what fun it is to ride in a one-horse open sleigh"
    ['F5', 'F4', 1], ['F5', null, 1], ['F5', null, 1.5], ['F5', null, 0.5],
    ['F5', 'C4', 1], ['E5', null, 1], ['E5', null, 1], ['E5', null, 0.5], ['E5', null, 0.5],
    ['E5', 'D4', 1], ['D5', null, 1], ['D5', null, 1], ['E5', null, 1],
    ['D5', 'G4', 2], ['G5', 'G4', 2],

    // Repeat cadence: "Dashing / Jingle all the way"
    ['E5', 'C4', 1], ['E5', null, 1], ['E5', null, 2],
    ['E5', 'G4', 1], ['E5', null, 1], ['E5', null, 2],
    ['E5', 'C4', 1], ['G5', null, 1], ['C5', null, 1.5], ['D5', null, 0.5],
    ['E5', 'C4', 4],

    ['F5', 'F4', 1], ['F5', null, 1], ['F5', null, 1.5], ['F5', null, 0.5],
    ['F5', 'C4', 1], ['E5', null, 1], ['E5', null, 1], ['E5', null, 1],
    ['G5', 'G4', 1], ['G5', null, 1], ['F5', null, 1], ['D5', null, 1],
    ['C5', 'C4', 4],

    // Warm peaceful "We Wish You a Merry Christmas" bridge
    ['G4', 'C4', 2], ['C5', null, 2], ['C5', null, 1], ['D5', null, 1], ['C5', null, 1], ['B4', null, 1],
    ['A4', 'F4', 2], ['A4', null, 2], ['A4', null, 2],
    ['D5', 'G4', 2], ['D5', null, 1], ['E5', null, 1], ['D5', null, 1], ['C5', null, 1],
    ['B4', 'G4', 2], ['G4', null, 2], [null, null, 2]
  ];

  const EIGHTH_BEAT_SEC = 0.25; // Relaxed 120 eighth-notes/min gentle music box tempo

  function ensureAudioGraph() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtx) {
      try {
        audioCtx = new AudioCtx();
        masterMusicGain = audioCtx.createGain();
        masterMusicGain.gain.setValueAtTime(soundEnabled ? 0.65 : 0, audioCtx.currentTime);

        // Warm lowpass softens high digital edges into a soothing music box / celesta
        const warmFilter = audioCtx.createBiquadFilter();
        warmFilter.type = 'lowpass';
        warmFilter.frequency.setValueAtTime(2400, audioCtx.currentTime);
        warmFilter.Q.setValueAtTime(0.7, audioCtx.currentTime);

        // Gentle echo tail
        const delay = audioCtx.createDelay();
        delay.delayTime.setValueAtTime(0.28, audioCtx.currentTime);
        const feedback = audioCtx.createGain();
        feedback.gain.setValueAtTime(0.2, audioCtx.currentTime);
        const delayWet = audioCtx.createGain();
        delayWet.gain.setValueAtTime(0.24, audioCtx.currentTime);

        masterMusicGain.connect(warmFilter);
        warmFilter.connect(audioCtx.destination);
        warmFilter.connect(delay);
        delay.connect(feedback);
        feedback.connect(delay);
        delay.connect(delayWet);
        delayWet.connect(audioCtx.destination);
      } catch (e) {
        return null;
      }
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function triggerMusicBoxTone(freq, when, durationSec, peakVol, isBass) {
    if (!audioCtx || !masterMusicGain) return;
    try {
      const osc = audioCtx.createOscillator();
      const overtone = audioCtx.createOscillator();
      const noteGain = audioCtx.createGain();
      const overtoneGain = audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, when);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * (isBass ? 2 : 3), when);

      const safePeak = Math.max(0.002, peakVol);
      const decayEnd = when + Math.max(0.45, durationSec * (isBass ? 1.9 : 1.55));

      noteGain.gain.setValueAtTime(0.0001, when);
      noteGain.gain.exponentialRampToValueAtTime(safePeak, when + 0.015);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, decayEnd);

      overtoneGain.gain.setValueAtTime(0.0001, when);
      overtoneGain.gain.exponentialRampToValueAtTime(safePeak * (isBass ? 0.14 : 0.18), when + 0.008);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.16);

      osc.connect(noteGain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(noteGain);
      noteGain.connect(masterMusicGain);

      osc.start(when);
      overtone.start(when);
      osc.stop(decayEnd + 0.03);
      overtone.stop(when + 0.2);
    } catch (e) {
      // Ignore transient Web Audio scheduling issues
    }
  }

  function scheduleMusicNotes() {
    if (!soundEnabled || !isAdminFestiveEnabled() || document.hidden) return;
    const ctxAudio = ensureAudioGraph();
    if (!ctxAudio || ctxAudio.state !== 'running') return;

    const horizon = ctxAudio.currentTime + 0.32;
    if (nextMusicStepTime < ctxAudio.currentTime) {
      nextMusicStepTime = ctxAudio.currentTime + 0.04;
    }

    while (nextMusicStepTime < horizon) {
      const [melodyKey, bassKey, beats] = MUSIC_BOX_SEQUENCE[musicStepIdx];
      const stepSec = beats * EIGHTH_BEAT_SEC;

      if (melodyKey && NOTE_FREQ[melodyKey]) {
        triggerMusicBoxTone(NOTE_FREQ[melodyKey], nextMusicStepTime, stepSec, 0.045, false);
      }
      if (bassKey && NOTE_FREQ[bassKey]) {
        triggerMusicBoxTone(NOTE_FREQ[bassKey], nextMusicStepTime, stepSec * 1.4, 0.022, true);
      }

      nextMusicStepTime += stepSec;
      musicStepIdx = (musicStepIdx + 1) % MUSIC_BOX_SEQUENCE.length;
    }
  }

  function startMusicLoop() {
    const ctxAudio = ensureAudioGraph();
    if (!ctxAudio) return;
    if (masterMusicGain) {
      const now = ctxAudio.currentTime;
      masterMusicGain.gain.cancelScheduledValues(now);
      masterMusicGain.gain.setTargetAtTime(0.65, now, 0.08);
    }
    nextMusicStepTime = ctxAudio.currentTime + 0.05;
    if (!musicSchedulerTimer) {
      musicSchedulerTimer = window.setInterval(scheduleMusicNotes, 110);
    }
    scheduleMusicNotes();
  }

  function stopMusicLoop() {
    if (musicSchedulerTimer) {
      window.clearInterval(musicSchedulerTimer);
      musicSchedulerTimer = null;
    }
    if (audioCtx && masterMusicGain) {
      try {
        const now = audioCtx.currentTime;
        masterMusicGain.gain.cancelScheduledValues(now);
        masterMusicGain.gain.setTargetAtTime(0, now, 0.04);
      } catch (e) {}
    }
  }

  function getNoiseBuffer(ctxAudio) {
    if (noiseBuffer) return noiseBuffer;
    const len = Math.floor(ctxAudio.sampleRate * 0.45);
    const buffer = ctxAudio.createBuffer(1, len, ctxAudio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = buffer;
    return buffer;
  }

  function playSoftLaunchWhoosh(scale = 1) {
    if (!soundEnabled || document.hidden || !isAdminFestiveEnabled()) return;
    const ctxAudio = ensureAudioGraph();
    if (!ctxAudio || ctxAudio.state !== 'running') return;
    try {
      const now = ctxAudio.currentTime;
      const src = ctxAudio.createBufferSource();
      src.buffer = getNoiseBuffer(ctxAudio);

      const filter = ctxAudio.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(2.6, now);
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(1320, now + 0.22);

      const gain = ctxAudio.createGain();
      const peak = Math.max(0.005, 0.026 * scale);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctxAudio.destination);
      src.start(now);
      src.stop(now + 0.26);
    } catch (e) {}
  }

  function playSoftCrackerPop(scale = 1) {
    if (!soundEnabled || document.hidden || !isAdminFestiveEnabled()) return;
    const ctxAudio = ensureAudioGraph();
    if (!ctxAudio || ctxAudio.state !== 'running') return;
    try {
      const now = ctxAudio.currentTime;

      // 1. Soft warm low thump
      const osc = ctxAudio.createOscillator();
      const oscGain = ctxAudio.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);

      const thumpPeak = Math.max(0.01, 0.065 * scale);
      oscGain.gain.setValueAtTime(thumpPeak, now);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(oscGain);
      oscGain.connect(ctxAudio.destination);
      osc.start(now);
      osc.stop(now + 0.18);

      // 2. Gentle filtered sparkle crackle
      const src = ctxAudio.createBufferSource();
      src.buffer = getNoiseBuffer(ctxAudio);

      const lp = ctxAudio.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1900, now);
      lp.frequency.exponentialRampToValueAtTime(480, now + 0.28);

      const noiseGain = ctxAudio.createGain();
      const burstPeak = Math.max(0.008, 0.045 * scale);
      noiseGain.gain.setValueAtTime(burstPeak, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

      src.connect(lp);
      lp.connect(noiseGain);
      noiseGain.connect(ctxAudio.destination);
      src.start(now);
      src.stop(now + 0.32);
    } catch (e) {}
  }

  // ==========================================================================
  // CANVAS: SNOWFALL / BOKEH + FIREWORKS (CRACKERS) + BOUNCING GIFTS
  // ==========================================================================

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    vw = window.innerWidth;
    vh = window.innerHeight;
    isMobile = vw < 768;

    canvas.width = Math.floor(vw * dpr);
    canvas.height = Math.floor(vh * dpr);
    canvas.style.width = `${vw}px`;
    canvas.style.height = `${vh}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createSnowflake(startY) {
    const subtle = activeMode === 'subtle';
    const isBokeh = Math.random() < (subtle ? 0.25 : 0.34);
    return {
      x: randomRange(0, vw),
      y: typeof startY === 'number' ? startY : randomRange(-15, vh),
      r: isBokeh
        ? randomRange(subtle ? 2.1 : 2.6, subtle ? 4.4 : 5.8)
        : randomRange(1.2, subtle ? 2.4 : 3.2),
      vy: randomRange(0.24, subtle ? 0.56 : 0.78),
      driftAmp: randomRange(0.16, 0.48),
      driftFreq: randomRange(0.012, 0.025),
      phase: randomRange(0, Math.PI * 2),
      alpha: isBokeh
        ? randomRange(subtle ? 0.07 : 0.12, subtle ? 0.16 : 0.28)
        : randomRange(subtle ? 0.28 : 0.42, subtle ? 0.46 : 0.72),
      isBokeh
    };
  }

  function pickGiftSpawnX(subtle) {
    if (!subtle || vw < 640) {
      return randomRange(Math.max(44, vw * 0.08), Math.min(vw - 44, vw * 0.92));
    }
    // Keep inner table/admin views clean by favoring gentle side margins
    return Math.random() < 0.5
      ? randomRange(32, Math.max(48, vw * 0.14))
      : randomRange(Math.min(vw - 48, vw * 0.86), vw - 32);
  }

  function spawnGift() {
    const subtle = activeMode === 'subtle';
    const theme = GIFT_THEMES[Math.floor(Math.random() * GIFT_THEMES.length)];
    const w = isMobile ? randomRange(20, 26) : randomRange(24, 32);
    const h = w * randomRange(0.86, 0.98);

    gifts.push({
      x: pickGiftSpawnX(subtle),
      y: -h - randomRange(10, 28),
      w,
      h,
      theme,
      vy: randomRange(0.95, 1.45),
      driftPhase: randomRange(0, Math.PI * 2),
      angle: randomRange(-0.14, 0.14),
      spinVel: randomRange(-0.008, 0.008),
      groundY: vh - randomRange(isMobile ? 22 : 26, isMobile ? 42 : 52),
      phase: 'falling', // 'falling' | 'bouncing' | 'resting' | 'fading'
      bounces: 0,
      maxBounces: 3,
      squashX: 1,
      squashY: 1,
      restTimer: 0,
      alpha: subtle ? 0.86 : 0.98,
      baseAlpha: subtle ? 0.86 : 0.98
    });
  }

  function drawIllustratedGift(g) {
    const w = g.w;
    const h = g.h;
    const theme = g.theme;

    // 1. Dynamic Ground Shadow anchored directly underneath at groundY
    const heightAboveFloor = Math.max(0, g.groundY - g.y);
    const shadowRange = 360;
    if (heightAboveFloor < shadowRange) {
      const proximity = 1 - heightAboveFloor / shadowRange;
      const easedProx = proximity * proximity;
      const shadowRx = w * (0.38 + 0.34 * easedProx) * g.squashX;
      const shadowRy = Math.max(2.2, w * (0.09 + 0.1 * easedProx));
      const shadowY = g.groundY + h * 0.52;
      const shadowAlpha = (0.05 + 0.32 * easedProx) * (g.alpha / Math.max(0.01, g.baseAlpha));

      const shadowGrad = ctx.createRadialGradient(g.x, shadowY, shadowRy * 0.2, g.x, shadowY, shadowRx);
      shadowGrad.addColorStop(0, `rgba(38, 21, 10, ${shadowAlpha.toFixed(3)})`);
      shadowGrad.addColorStop(0.65, `rgba(38, 21, 10, ${(shadowAlpha * 0.45).toFixed(3)})`);
      shadowGrad.addColorStop(1, 'rgba(38, 21, 10, 0)');

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(g.x, shadowY, shadowRx, shadowRy, 0, 0, Math.PI * 2);
      ctx.fillStyle = shadowGrad;
      ctx.fill();
      ctx.restore();
    }

    // 2. Illustrated Gift Box Body, Lid, Ribbon & Bow
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, g.alpha));
    ctx.translate(g.x, g.y);
    ctx.rotate(g.angle);
    ctx.scale(g.squashX, g.squashY);

    const bw = w;
    const bh = h * 0.78;
    const lidW = bw * 1.1;
    const lidH = h * 0.26;
    const boxTop = -h * 0.28;

    // Box gradient body
    const bodyGrad = ctx.createLinearGradient(-bw * 0.5, boxTop, bw * 0.5, boxTop + bh);
    bodyGrad.addColorStop(0, theme.wrapTop);
    bodyGrad.addColorStop(1, theme.wrapBot);

    function traceRoundRect(x, y, rw, rh, rad) {
      if (typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(x, y, rw, rh, rad);
      } else {
        ctx.beginPath();
        ctx.rect(x, y, rw, rh);
      }
    }

    ctx.fillStyle = bodyGrad;
    traceRoundRect(-bw / 2, boxTop, bw, bh, 3);
    ctx.fill();

    // Subtle lid drop shadow over box body
    ctx.fillStyle = 'rgba(20, 10, 4, 0.22)';
    ctx.fillRect(-bw / 2, boxTop, bw, 3.2);

    // Vertical satin ribbon across box body
    const ribW = Math.max(4.5, bw * 0.2);
    ctx.fillStyle = theme.ribbon;
    ctx.fillRect(-ribW / 2, boxTop, ribW, bh);

    // Box Lid overlapping slightly wider
    ctx.fillStyle = theme.lid;
    traceRoundRect(-lidW / 2, boxTop - lidH * 0.85, lidW, lidH, 3);
    ctx.fill();

    // Ribbon across the lid + soft sheen highlight
    ctx.fillStyle = theme.ribbon;
    ctx.fillRect(-ribW / 2, boxTop - lidH * 0.85, ribW, lidH);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.fillRect(-lidW / 2 + 1.5, boxTop - lidH * 0.85 + 1, lidW - 3, 1.8);

    // Crisp Double-Loop Ribbon Bow on Top
    const bowY = boxTop - lidH * 0.85;
    ctx.fillStyle = theme.bowDark;
    ctx.beginPath();
    ctx.ellipse(-ribW * 0.95, bowY - 3, ribW * 0.9, ribW * 0.48, -0.45, 0, Math.PI * 2);
    ctx.ellipse(ribW * 0.95, bowY - 3, ribW * 0.9, ribW * 0.48, 0.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = theme.bowLight;
    ctx.beginPath();
    ctx.ellipse(-ribW * 0.85, bowY - 3.6, ribW * 0.56, ribW * 0.26, -0.45, 0, Math.PI * 2);
    ctx.ellipse(ribW * 0.85, bowY - 3.6, ribW * 0.56, ribW * 0.26, 0.45, 0, Math.PI * 2);
    ctx.fill();

    // Center bow knot
    ctx.fillStyle = theme.ribbon;
    ctx.beginPath();
    ctx.arc(0, bowY - 2.2, Math.max(2.3, ribW * 0.45), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function seedParticlesForMode(mode) {
    const subtle = mode === 'subtle';
    const targetSnow = isMobile ? (subtle ? 12 : 22) : (subtle ? 20 : 38);

    while (snowflakes.length < targetSnow) snowflakes.push(createSnowflake());
    if (snowflakes.length > targetSnow) snowflakes.length = targetSnow;
  }

  function pickCrackerTargetX(subtle) {
    if (!subtle || vw < 768) {
      return randomRange(vw * 0.14, vw * 0.86);
    }
    // Favor left/right sky margins on inner pages so tables stay clean & crisp
    return Math.random() < 0.5
      ? randomRange(vw * 0.06, vw * 0.22)
      : randomRange(vw * 0.78, vw * 0.94);
  }

  function spawnCrackerRocket(targetX, targetY, subtle) {
    const paletteSet = subtle ? SUBTLE_CRACKER_PALETTE : GRAND_CRACKER_PALETTE;
    const tx = typeof targetX === 'number' ? targetX : pickCrackerTargetX(subtle);
    const ty = typeof targetY === 'number'
      ? targetY
      : randomRange(vh * (subtle ? 0.13 : 0.15), vh * (subtle ? 0.24 : 0.38));
    const startX = tx + randomRange(-50, 50);
    const startY = vh + 8;
    const travelFrames = subtle ? randomRange(26, 36) : randomRange(32, 46);
    const palette = paletteSet[Math.floor(Math.random() * paletteSet.length)];

    rockets.push({
      x: startX,
      y: startY,
      vx: (tx - startX) / travelFrames,
      vy: (ty - startY) / travelFrames,
      targetY: ty,
      palette,
      subtle,
      trail: []
    });

    playSoftLaunchWhoosh(subtle ? 0.42 : 0.9);
  }

  function burstCrackerRocket(r) {
    const subtle = Boolean(r.subtle);
    const paletteSet = subtle ? SUBTLE_CRACKER_PALETTE : GRAND_CRACKER_PALETTE;

    // 1. Soft expanding ambient burst flash
    burstFlashes.push({
      x: r.x,
      y: r.y,
      radius: subtle ? (isMobile ? 28 : 42) : (isMobile ? 54 : 88),
      life: 0,
      maxLife: subtle ? 18 : 26,
      alphaPeak: subtle ? 0.12 : 0.26,
      rgb: r.palette.halo
    });

    // 2. Multi-layered warm firework sparkles
    const secondary = subtle
      ? SUBTLE_CRACKER_PALETTE[(SUBTLE_CRACKER_PALETTE.indexOf(r.palette) + 1) % SUBTLE_CRACKER_PALETTE.length]
      : GRAND_CRACKER_PALETTE[(GRAND_CRACKER_PALETTE.indexOf(r.palette) + 1 + Math.floor(Math.random() * 2)) % GRAND_CRACKER_PALETTE.length];

    const outerCount = subtle ? (isMobile ? 10 : 14) : (isMobile ? 22 : 36);
    const innerCount = subtle ? (isMobile ? 4 : 6) : (isMobile ? 10 : 18);

    for (let i = 0; i < outerCount; i++) {
      const angle = (Math.PI * 2 * i) / outerCount + randomRange(-0.08, 0.08);
      const speed = subtle ? randomRange(1.0, 2.2) : randomRange(1.8, isMobile ? 3.5 : 4.8);
      sparks.push({
        x: r.x,
        y: r.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: subtle ? 0.945 : 0.96,
        gravity: subtle ? 0.022 : 0.032,
        life: 0,
        maxLife: subtle ? randomRange(28, 42) : randomRange(44, 68),
        size: subtle ? randomRange(1.1, 1.8) : randomRange(1.5, 2.5),
        maxAlpha: subtle ? 0.68 : 0.96,
        palette: i % 3 === 0 ? secondary : r.palette,
        trail: [],
        maxTrail: subtle ? 3 : 5
      });
    }

    for (let i = 0; i < innerCount; i++) {
      const angle = randomRange(0, Math.PI * 2);
      const speed = subtle ? randomRange(0.5, 1.1) : randomRange(0.8, 2.0);
      sparks.push({
        x: r.x,
        y: r.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: 0.952,
        gravity: subtle ? 0.02 : 0.028,
        life: 0,
        maxLife: subtle ? randomRange(24, 36) : randomRange(34, 52),
        size: subtle ? randomRange(0.9, 1.4) : randomRange(1.1, 1.8),
        maxAlpha: subtle ? 0.62 : 0.9,
        palette: paletteSet[i % paletteSet.length],
        trail: [],
        maxTrail: subtle ? 2 : 3
      });
    }

    playSoftCrackerPop(subtle ? 0.42 : 0.95);
  }

  function updateAndDrawFireworks(now, dt, subtle) {
    const maxRockets = subtle ? 1 : (isMobile ? 2 : 3);
    if (now >= nextFireworkAt && rockets.length < maxRockets) {
      spawnCrackerRocket(undefined, undefined, subtle);
      if (!subtle && !isMobile && Math.random() < 0.36 && rockets.length < maxRockets) {
        setTimeout(() => {
          if (activeMode === 'grand' && !isReducedMotion() && !document.hidden) {
            spawnCrackerRocket(undefined, undefined, false);
          }
        }, 260);
      }
      const gap = subtle ? randomRange(5200, 8200) : randomRange(2100, 3600);
      nextFireworkAt = now + (isMobile ? gap * 1.25 : gap);
    }

    // Expanding soft burst flashes
    for (let i = burstFlashes.length - 1; i >= 0; i--) {
      const fl = burstFlashes[i];
      fl.life += dt;
      const p = fl.life / fl.maxLife;
      if (p >= 1) {
        burstFlashes.splice(i, 1);
        continue;
      }
      const alpha = (1 - p) * fl.alphaPeak;
      const rNow = fl.radius * (0.45 + p * 0.75);
      const grad = ctx.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, rNow);
      grad.addColorStop(0, `rgba(${fl.rgb}, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(${fl.rgb}, ${(alpha * 0.35).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${fl.rgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, rNow, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rising rockets & glowing trails
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 7) r.trail.shift();

      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.vy *= Math.pow(0.992, dt);

      if (Math.random() < (r.subtle ? 0.35 : 0.65)) {
        trailEmbers.push({
          x: r.x + randomRange(-1.4, 1.4),
          y: r.y + randomRange(0, 2.5),
          vx: randomRange(-0.22, 0.22),
          vy: randomRange(0.18, 0.65),
          life: 0,
          maxLife: randomRange(10, 18),
          rgb: r.palette.rgb,
          alphaPeak: r.subtle ? 0.45 : 0.72
        });
      }

      if (r.trail.length > 1) {
        for (let t = 1; t < r.trail.length; t++) {
          const prev = r.trail[t - 1];
          const curr = r.trail[t];
          const ratio = t / r.trail.length;
          const tailScale = r.subtle ? 0.65 : 1.0;

          ctx.strokeStyle = `rgba(${r.palette.halo}, ${(ratio * 0.42 * tailScale).toFixed(3)})`;
          ctx.lineWidth = 3.0 * ratio * tailScale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();

          ctx.strokeStyle = `rgba(${r.palette.rgb}, ${(ratio * 0.85 * tailScale).toFixed(3)})`;
          ctx.lineWidth = 1.5 * ratio * tailScale;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();
        }
      }

      const headRad = r.subtle ? 4.8 : 6.8;
      const headGrad = ctx.createRadialGradient(r.x, r.y, 0, r.x, r.y, headRad);
      headGrad.addColorStop(0, `rgba(255, 247, 230, ${r.subtle ? 0.75 : 0.96})`);
      headGrad.addColorStop(0.5, `rgba(${r.palette.rgb}, ${r.subtle ? 0.42 : 0.65})`);
      headGrad.addColorStop(1, `rgba(${r.palette.halo}, 0)`);
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.arc(r.x, r.y, headRad, 0, Math.PI * 2);
      ctx.fill();

      if (r.y <= r.targetY || r.vy > -1.35) {
        burstCrackerRocket(r);
        rockets.splice(i, 1);
      }
    }

    // Shedding rocket embers
    for (let i = trailEmbers.length - 1; i >= 0; i--) {
      const em = trailEmbers[i];
      em.x += em.vx * dt;
      em.y += em.vy * dt;
      em.life += dt;
      const p = em.life / em.maxLife;
      if (p >= 1) {
        trailEmbers.splice(i, 1);
        continue;
      }
      ctx.fillStyle = `rgba(${em.rgb}, ${((1 - p) * em.alphaPeak).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(em.x, em.y, 1.05, 0, Math.PI * 2);
      ctx.fill();
    }

    // Burst sparkles
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.trail.push({ x: s.x, y: s.y });
      if (s.trail.length > s.maxTrail) s.trail.shift();

      s.vx *= Math.pow(s.drag, dt);
      s.vy *= Math.pow(s.drag, dt);
      s.vy += s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life += dt;

      const progress = s.life / s.maxLife;
      if (progress >= 1) {
        sparks.splice(i, 1);
        continue;
      }

      const fade = 1 - Math.pow(progress, 1.3);
      const twinkle = progress > 0.42 ? (0.6 + 0.4 * Math.sin(s.life * 0.65)) : 1;
      const alpha = Math.max(0, fade * twinkle * s.maxAlpha);

      if (s.trail.length > 1) {
        const tailStart = s.trail[0];
        ctx.strokeStyle = `rgba(${s.palette.halo}, ${(alpha * 0.5).toFixed(3)})`;
        ctx.lineWidth = s.size * 0.85;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tailStart.x, tailStart.y);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
      }

      ctx.fillStyle = `rgba(${s.palette.halo}, ${(alpha * 0.34).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(${s.palette.rgb}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function clearTransientBursts() {
    rockets.length = 0;
    sparks.length = 0;
    trailEmbers.length = 0;
    burstFlashes.length = 0;
  }

  function drawFrame(now) {
    if (activeMode === 'off' || isReducedMotion() || document.hidden || !ctx || !canvas) {
      rafId = null;
      return;
    }

    if (!lastFrameTime) lastFrameTime = now;
    const dtMs = Math.min(38, now - lastFrameTime);
    const dt = dtMs / 16.6667;
    lastFrameTime = now;

    ctx.clearRect(0, 0, vw, vh);

    const subtle = activeMode === 'subtle';

    // 1. Soft Snowfall & Warm Golden Bokeh
    for (let i = 0; i < snowflakes.length; i++) {
      const f = snowflakes[i];
      f.phase += f.driftFreq * dt;
      f.x += Math.sin(f.phase) * f.driftAmp * dt;
      f.y += f.vy * dt;

      if (f.y > vh + 12) {
        snowflakes[i] = createSnowflake(-10);
      } else if (f.x < -12) {
        f.x = vw + 10;
      } else if (f.x > vw + 12) {
        f.x = -10;
      }

      if (f.isBokeh) {
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 2.2);
        grad.addColorStop(0, `rgba(255, 244, 214, ${f.alpha})`);
        grad.addColorStop(0.55, `rgba(232, 185, 92, ${f.alpha * 0.45})`);
        grad.addColorStop(1, 'rgba(212, 175, 55, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = `rgba(255, 250, 240, ${f.alpha})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Layered Fireworks (Crackers) Blasts — Vivid on Home, Subtle Golden Sparkles on Inner Views
    updateAndDrawFireworks(now, dt, subtle);

    // 3. Periodically Spawn Falling Gift Boxes
    const maxGifts = subtle ? (isMobile ? 1 : 2) : (isMobile ? 3 : 5);
    if (now >= nextGiftAt && gifts.length < maxGifts) {
      spawnGift();
      const gap = subtle ? randomRange(4200, 6800) : randomRange(2200, 3800);
      nextGiftAt = now + (isMobile ? gap * 1.25 : gap);
    }

    // 4. Update & Render Gifts with Damped Bounce + Dynamic Ground Shadows
    for (let i = gifts.length - 1; i >= 0; i--) {
      const g = gifts[i];

      // Smoothly ease squash-and-stretch back to natural proportions
      g.squashX += (1 - g.squashX) * Math.min(1, 0.22 * dt);
      g.squashY += (1 - g.squashY) * Math.min(1, 0.22 * dt);

      if (g.phase === 'falling') {
        const distLeft = g.groundY - g.y;
        // Slow graceful descent up high, accelerating gently toward impact
        const grav = distLeft > 140 ? 0.014 : 0.14;
        const maxVy = distLeft > 140 ? 2.15 : 5.4;
        g.vy = Math.min(maxVy, g.vy + grav * dt);
        g.y += g.vy * dt;

        g.driftPhase += 0.028 * dt;
        g.x += Math.sin(g.driftPhase) * 0.35 * dt;
        g.angle += g.spinVel * dt;
        if (Math.abs(g.angle) > 0.22) g.spinVel = -g.spinVel;

        if (g.y >= g.groundY) {
          g.y = g.groundY;
          g.bounces = 1;
          g.phase = 'bouncing';
          g.vy = -Math.max(3.1, Math.min(4.4, g.vy * 0.72));
          g.squashX = 1.18;
          g.squashY = 0.82;
          g.angle *= 0.4;
        }
      } else if (g.phase === 'bouncing') {
        g.vy += 0.21 * dt;
        g.y += g.vy * dt;
        g.angle *= Math.pow(0.86, dt);

        if (g.y >= g.groundY) {
          g.y = g.groundY;
          if (g.bounces < g.maxBounces) {
            g.bounces += 1;
            const bounceRatio = g.bounces === 2 ? 0.56 : 0.48;
            g.vy = -Math.max(1.35, Math.abs(g.vy) * bounceRatio);
            g.squashX = g.bounces === 2 ? 1.12 : 1.06;
            g.squashY = g.bounces === 2 ? 0.89 : 0.94;
          } else {
            g.vy = 0;
            g.angle = 0;
            g.phase = 'resting';
            g.restTimer = 0;
          }
        }
      } else if (g.phase === 'resting') {
        g.restTimer += dt;
        if (g.restTimer >= 115) {
          g.phase = 'fading';
        }
      } else if (g.phase === 'fading') {
        g.alpha -= 0.022 * dt;
        if (g.alpha <= 0) {
          gifts.splice(i, 1);
          continue;
        }
      }

      drawIllustratedGift(g);
    }

    rafId = window.requestAnimationFrame(drawFrame);
  }

  function stopAnimation(clearSurface = true) {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    clearTransientBursts();
    gifts.length = 0;
    if (clearSurface && ctx && canvas) {
      ctx.clearRect(0, 0, vw, vh);
      canvas.style.display = 'none';
    }
  }

  function startAnimation(mode, triggerImmediateBurst = false) {
    if (!canvas || !ctx || mode === 'off' || isReducedMotion() || document.hidden) {
      stopAnimation(true);
      return;
    }

    canvas.style.display = 'block';
    seedParticlesForMode(mode);

    if (mode === 'grand') {
      if (triggerImmediateBurst) {
        spawnCrackerRocket(vw * 0.72, vh * 0.24, false);
        if (!isMobile) {
          setTimeout(() => {
            if (activeMode === 'grand' && !isReducedMotion() && !document.hidden) {
              spawnCrackerRocket(vw * 0.28, vh * 0.28, false);
            }
          }, 260);
        }
        nextFireworkAt = performance.now() + 2200;
      } else if (!initialBurstQueued) {
        initialBurstQueued = true;
        nextFireworkAt = performance.now() + 420;
      }
    } else if (!initialBurstQueued || nextFireworkAt <= performance.now()) {
      initialBurstQueued = true;
      nextFireworkAt = performance.now() + 2200;
    }

    if (gifts.length === 0) {
      nextGiftAt = performance.now() + (mode === 'grand' ? 650 : 1800);
    }

    if (!rafId) {
      lastFrameTime = 0;
      rafId = window.requestAnimationFrame(drawFrame);
    }
  }

  // ==========================================================================
  // CONTROLS & STATE SYNCHRONIZATION
  // ==========================================================================

  function hollyCornerMarkup() {
    return `
      <svg class="ssc-sound-holly" viewBox="0 0 28 24" aria-hidden="true">
        <path d="M12,11 C8,5 2,4 0,8 C4,10 8,12 12,11 Z" fill="#255430"/>
        <path d="M14,11 C19,5 25,6 27,10 C22,12 18,12 14,11 Z" fill="#306A3E"/>
        <circle cx="13" cy="11.5" r="2.6" fill="#C1121F"/>
        <circle cx="16.5" cy="13.2" r="2.2" fill="#E63946"/>
        <circle cx="10.2" cy="13.2" r="2.2" fill="#D62828"/>
      </svg>
    `;
  }

  function updateSoundButtonUI() {
    if (!soundToggleBtn) return;
    const festiveOn = isAdminFestiveEnabled();
    soundToggleBtn.style.display = festiveOn ? 'inline-flex' : 'none';
    soundToggleBtn.setAttribute('aria-pressed', soundEnabled ? 'true' : 'false');
    soundToggleBtn.classList.toggle('is-unmuted', soundEnabled);
    soundToggleBtn.classList.toggle('is-muted', !soundEnabled);
    soundToggleBtn.title = soundEnabled ? 'Mute Christmas background music' : 'Play soft Christmas melody';
    soundToggleBtn.setAttribute('aria-label', soundEnabled ? 'Mute Christmas background music' : 'Play soft Christmas melody');

    const iconWrap = soundToggleBtn.querySelector('.ssc-festive-sound-icon-wrap');
    const labelEl = soundToggleBtn.querySelector('.ssc-festive-sound-label');
    if (iconWrap) {
      iconWrap.innerHTML = soundEnabled
        ? '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>'
        : '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/></svg>';
    }
    if (labelEl) {
      labelEl.textContent = soundEnabled ? 'Sound On' : 'Sound Off';
    }
  }

  function syncFestiveState() {
    const nextMode = determineScreenMode();
    const prevMode = activeMode;
    activeMode = nextMode;

    syncBodyClasses(nextMode);

    if (nextMode !== 'off') {
      mountHeaderDecor();
    } else {
      soundEnabled = false;
      stopMusicLoop();
    }

    updateSoundButtonUI();

    if (nextMode === 'off' || isReducedMotion() || document.hidden) {
      stopAnimation(true);
      if (document.hidden && soundEnabled) {
        stopMusicLoop();
      }
      return;
    }

    if (soundEnabled && !document.hidden) {
      startMusicLoop();
    }

    if (prevMode !== nextMode || !rafId) {
      clearTransientBursts();
      gifts.length = 0;
      if (nextMode === 'grand') initialBurstQueued = false;
      startAnimation(nextMode, nextMode === 'grand' && prevMode === 'off');
    }
  }

  function createOverlayControls() {
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'ssc-festive-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas);
      ctx = canvas.getContext('2d');
      resizeCanvas();
    }

    if (!soundToggleBtn) {
      soundToggleBtn = document.createElement('button');
      soundToggleBtn.id = 'ssc-festive-sound-toggle';
      soundToggleBtn.type = 'button';
      soundToggleBtn.className = 'ssc-festive-sound-toggle is-muted';
      soundToggleBtn.innerHTML = `
        <span class="ssc-festive-sound-icon-wrap inline-flex items-center justify-center shrink-0"></span>
        <span class="ssc-festive-sound-label">Sound Off</span>
        ${hollyCornerMarkup()}
      `;
      soundToggleBtn.addEventListener('click', () => {
        if (!isAdminFestiveEnabled()) return;
        soundEnabled = !soundEnabled;
        if (soundEnabled) {
          startMusicLoop();
          if (activeMode === 'grand' && rockets.length === 0) {
            spawnCrackerRocket(vw * 0.68, vh * 0.24, false);
          }
        } else {
          stopMusicLoop();
        }
        updateSoundButtonUI();
      });
      document.body.appendChild(soundToggleBtn);
      updateSoundButtonUI();
    }
  }

  function setupListeners() {
    createOverlayControls();

    if (isAdminFestiveEnabled()) {
      mountHeaderDecor();
    }

    window.addEventListener('resize', resizeCanvas, { passive: true });
    window.addEventListener('scroll', () => {
      const scrolled = (window.scrollY || window.pageYOffset || 0) > 64;
      document.body.classList.toggle('ssc-festive-scrolled', scrolled);
    }, { passive: true });

    window.addEventListener('hashchange', syncFestiveState);
    window.addEventListener('popstate', syncFestiveState);
    document.addEventListener('visibilitychange', syncFestiveState);
    window.addEventListener('sscFestiveModeChanged', syncFestiveState);
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY_ENABLED) {
        syncFestiveState();
      }
    });

    document.addEventListener('click', (e) => {
      if (e.target && e.target.closest('a[href^="#"]')) {
        setTimeout(syncFestiveState, 25);
      }
    }, true);

    if (typeof MutationObserver !== 'undefined') {
      const homeEl = document.getElementById('home');
      if (homeEl) {
        const homeObs = new MutationObserver(syncFestiveState);
        homeObs.observe(homeEl, { attributes: true, attributeFilter: ['style', 'class'] });
      }
      const bodyObs = new MutationObserver(() => {
        const nextMode = determineScreenMode();
        if (nextMode !== activeMode) {
          syncFestiveState();
        }
      });
      bodyObs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }

    if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === 'function') {
      reducedMotionQuery.addEventListener('change', syncFestiveState);
    }

    setTimeout(syncFestiveState, 0);
  }

  window.SSCFestive = {
    isEnabled: isAdminFestiveEnabled,
    setEnabled(enabled) {
      try {
        localStorage.setItem(STORAGE_KEY_ENABLED, enabled ? 'true' : 'false');
      } catch (e) {}
      if (!enabled) {
        soundEnabled = false;
        stopMusicLoop();
      }
      syncFestiveState();
    },
    sync: syncFestiveState
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupListeners);
  } else {
    setupListeners();
  }
})();
