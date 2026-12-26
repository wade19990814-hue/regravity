// Shared by the setup preview and the desktop preload. Hotspots are in 32px CSS coordinates.
function regravityCursors() {
    const smooth = t => Math.min(1, t) ** 2 * (3 - 2 * Math.min(1, t));

    // Reveal the ellipse in its own coordinate system, before rotating the cursor.
    function orbit(dark, t = 1, fade = 0) {
        const phase = 2 * Math.PI * t - .26 * Math.sin(2 * Math.PI * t);
        const theta = phase + .145 * Math.sin(2 * phase);
        const c = Math.cos(theta), s = Math.sin(theta);
        const behind = t < .5;
        const alpha = t ? 1 - smooth(fade) : 0;
        const sector = 'M256 276 L' + (behind ? 636 : -124) + ' 276 A380 94 0 0 0 ' +
            (256 + 380 * c).toFixed(3) + ' ' + (276 - 94 * s).toFixed(3) + ' Z';
        const clip = 'clip-path="url(#sector)"';
        const rear = 'opacity="' + alpha + '" ' + (behind ? clip : '');
        const front = 'opacity="' + (behind ? 0 : alpha) + '" ' + (!behind && t < 1 ? clip : '');
        const scale = (.93 - .17 * s + .07 * c) * (.65 + .35 * smooth(t / .115));
        const x = 256 + 167.2 * c, y = 276 - .88 * (47 * s + 3 * s * s);
        const star = `<g opacity="${alpha * smooth(t / .09)}" transform="translate(${x} ${y}) scale(${scale}) rotate(14)">
      <circle r="40" fill="url(#halo)" opacity="${dark ? .89 : .4361}"/>
      <path d="M0 -27 C2.3 -6.2 4.7 -3.2 22.41 0 C4.7 3.2 2.3 6.2 0 27 C-2.3 6.2 -4.7 3.2 -22.41 0 C-4.7 -3.2 -2.3 -6.2 0 -27Z" fill="url(#fire)"/>
      <path d="M0 -27 C2.3 -6.2 4.7 -3.2 22.41 0 C4.7 3.2 2.3 6.2 0 27 C-2.3 6.2 -4.7 3.2 -22.41 0 C-4.7 -3.2 -2.3 -6.2 0 -27Z" fill="#FFFFFF" transform="scale(${dark ? .72 : .49})" opacity="${dark ? 1 : .98}"/>
    </g>`;
        return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 512 512">
  <defs>
    <path id="arch" d="M 256 86 C 291 86, 314.7143 134, 334 206 C 349 262, 360 324, 405 370 C 414 379, 411 391, 398 392 C 386 393, 373 384, 358 365 C 325 325, 305 261, 256 261 C 207 261, 187 325, 154 365 C 139 384, 126 393, 114 392 C 101 391, 98 379, 107 370 C 152 324, 163 262, 178 206 C 197.2857 134, 221 86, 256 86 Z" transform="translate(256 244) scale(.8) translate(-256 -250)"/>
    <path id="orbit" d="M 58 276 A 198 54 0 1 0 454 276 A 198 54 0 1 0 58 276 Z M 74 270 A 182 40 0 1 0 438 270 A 182 40 0 1 0 74 270 Z" fill-rule="evenodd"/>
    <radialGradient id="body" cx=".36" cy=".21" r=".88">${dark ? `
      <stop offset="0" stop-color="#FFFFFF"/>
      <stop offset="0.33" stop-color="#F7FBFF"/>
      <stop offset="0.66" stop-color="#E1ECFD"/>
      <stop offset="0.88" stop-color="#BBCDE9"/>
      <stop offset="1" stop-color="#E1ECFF"/>
    ` : `
      <stop offset="0" stop-color="#425982"/>
      <stop offset="0.33" stop-color="#25395E"/>
      <stop offset="0.68" stop-color="#101D37"/>
      <stop offset="0.87" stop-color="#0C1426"/>
      <stop offset="1" stop-color="#22355A"/>
    `}</radialGradient>
    <linearGradient id="rim" x1="0" x2="1" y1="0" y2="0">${dark ? `
      <stop offset="0" stop-color="#9AC4FE" stop-opacity="0.57"/>
      <stop offset="0.27" stop-color="#FFFFFF" stop-opacity="0.05"/>
      <stop offset="0.62" stop-color="#B6DAFF" stop-opacity="0"/>
      <stop offset="0.91" stop-color="#80ACF2" stop-opacity="0.12"/>
      <stop offset="1" stop-color="#678DCF" stop-opacity="0.65"/>
    ` : `
      <stop offset="0" stop-color="#8CBFFF" stop-opacity="0.51"/>
      <stop offset="0.23" stop-color="#9EC4FF" stop-opacity="0"/>
      <stop offset="0.74" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="0.98" stop-color="#5077BD" stop-opacity="0.38"/>
    `}</linearGradient>
    <linearGradient id="rear" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#347BFF"/>
      <stop offset="0.28" stop-color="#496CC8" stop-opacity="0.74"/>
      <stop offset="0.5" stop-color="#7564AC" stop-opacity="0.48"/>
      <stop offset="0.77" stop-color="#E85D42" stop-opacity="0.79"/>
      <stop offset=".95" stop-color="#FF6341"/>
      <stop offset="1" stop-color="#FF6341" stop-opacity="${.08 + .92 * smooth(Math.max(0, (t - .85) / .15))}"/>
    </linearGradient>
    <linearGradient id="spectrum" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#347BFF"/>
      <stop offset="0.15" stop-color="#389FFF"/>
      <stop offset="0.31" stop-color="#23C6BD"/>
      <stop offset="0.435" stop-color="#3CD077"/>
      <stop offset="0.64" stop-color="#FFD024"/>
      <stop offset="0.8" stop-color="#FF9225"/>
      <stop offset="0.94" stop-color="#FF5538"/>
      <stop offset="1" stop-color="#FF7548"/>
    </linearGradient>
    <linearGradient id="sheen" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.13"/>
      <stop offset="0.16" stop-color="#E2FAFF" stop-opacity="0.53"/>
      <stop offset="0.31" stop-color="#FBFFFF" stop-opacity="0.24"/>
      <stop offset="0.62" stop-color="#FFFFED" stop-opacity="0.52"/>
      <stop offset="0.83" stop-color="#FFF3D2" stop-opacity="0.23"/>
      <stop offset="1" stop-color="#FFE4C2" stop-opacity="0.77"/>
    </linearGradient>
    <linearGradient id="shadow" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#132D8E" stop-opacity="0.46"/>
      <stop offset="0.3" stop-color="#0558A9" stop-opacity="0.32"/>
      <stop offset="0.58" stop-color="#8A4C10" stop-opacity="0.32"/>
      <stop offset="1" stop-color="#B22337" stop-opacity="0.6"/>
    </linearGradient>
    <radialGradient id="contact" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(256 276) scale(330 90)">
      <stop offset="0" stop-color="#25365C" stop-opacity="0"/>
      <stop offset="0.39" stop-color="#25365C" stop-opacity="0"/>
      <stop offset="0.51" stop-color="#1B3159" stop-opacity="0.44"/>
      <stop offset="0.595" stop-color="#162B58" stop-opacity="0.53"/>
      <stop offset="0.655" stop-color="#1A355E" stop-opacity="0.33"/>
      <stop offset="0.78" stop-color="#223F72" stop-opacity="0.07"/>
      <stop offset="0.96" stop-color="#294E7C" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="glint" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#F2FFFF" stop-opacity="0.06"/>
      <stop offset="0.11" stop-color="#F1FFFF" stop-opacity="0.57"/>
      <stop offset="0.25" stop-color="#FBFFFF" stop-opacity="0.08"/>
      <stop offset="0.48" stop-color="#EFFFFF" stop-opacity="0"/>
      <stop offset="0.7" stop-color="#FFFEF7" stop-opacity="0.3"/>
      <stop offset="0.8" stop-color="#FFFFFF" stop-opacity="0.02"/>
      <stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="border" x1=".35" y1="0" x2=".55" y2="1">
      <stop offset="0" stop-color="#D5E4FF" stop-opacity="0.75"/>
      <stop offset="0.28" stop-color="#D9EAFF" stop-opacity="0.06"/>
      <stop offset="0.67" stop-color="#5787D5" stop-opacity="0.17"/>
      <stop offset="1" stop-color="#BFE3FF" stop-opacity="0.53"/>
    </linearGradient>
    <linearGradient id="edgeFade" gradientUnits="userSpaceOnUse" x1="58" y1="0" x2="454" y2="0">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="0.056" stop-color="#FFFFFF"/>
      <stop offset="0.946" stop-color="#FFFFFF"/>
      <stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <mask id="taper" maskUnits="userSpaceOnUse" x="50" y="260" width="412" height="90"><rect x="50" y="260" width="412" height="90" fill="url(#edgeFade)"/></mask>
    <radialGradient id="halo" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#FFFFDB"/>
      <stop offset="0.19" stop-color="#FFE181" stop-opacity="0.8"/>
      <stop offset="0.37" stop-color="#FFAB4A" stop-opacity="0.41"/>
      <stop offset="0.62" stop-color="#FF863B" stop-opacity="0.09"/>
      <stop offset="1" stop-color="#FF603A" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="fire" cx=".5" cy=".5" r=".49">${dark ? `
      <stop offset="0" stop-color="#FFFFFF"/>
      <stop offset="0.42" stop-color="#FFFEF1"/>
      <stop offset="0.8" stop-color="#FFE797"/>
      <stop offset="1" stop-color="#FFC477"/>
    ` : `
      <stop offset="0" stop-color="#FFFAD9"/>
      <stop offset="0.16" stop-color="#FFD771"/>
      <stop offset="0.43" stop-color="#FF9224"/>
      <stop offset="0.72" stop-color="#FF6524"/>
      <stop offset="1" stop-color="#DC3D16"/>
    `}</radialGradient>
    <clipPath id="edge"><use href="#arch"/></clipPath>
    <clipPath id="lower"><rect x="0" y="275" width="512" height="128"/></clipPath>
    <clipPath id="upper"><rect width="512" height="276"/></clipPath>
    <clipPath id="sector"><path d="${sector}"/></clipPath>
  </defs>
  <g transform="translate(246 221) scale(1.24) rotate(-22.5) translate(-256 -250)">
    <g ${rear} transform="translate(256 276) scale(0.88) translate(-256 -276)">
      <use href="#orbit" fill="url(#rear)" clip-path="url(#upper)"/>
    </g>
    ${behind ? star : ''}
    <use href="#arch" fill="url(#body)"/>
    <g clip-path="url(#edge)">
      <use href="#arch" fill="url(#rim)"/>
      <use href="#arch" fill="none" stroke="url(#border)" stroke-width="${dark ? 4 : 4.4}" opacity="0.84"/>
      <g ${front} transform="translate(256 276) scale(0.88) translate(-256 -276)">
        <path d="M60 276H450V450H60Z" fill="url(#contact)" opacity="0.84"/>
      </g>
    </g>
    <g ${front} transform="translate(256 276) scale(0.88) translate(-256 -276)">
      <use href="#orbit" fill="url(#spectrum)" clip-path="url(#lower)"/>
      <g mask="url(#taper)">
      <path d="M58 276 A198 54 0 0 0 454 276 L450.8 276 A194.8 50 0 0 1 61.2 276 Z" fill="url(#shadow)" opacity="0.84"/>
      <path d="M69 272 A187 43 0 0 0 443 272 L438 270 A182 40 0 0 1 74 270 Z" fill="url(#sheen)" opacity="0.84"/>
      <path d="M66 274 A190 44 0 0 0 446 274 L443 272 A187 43 0 0 1 69 272 Z" fill="url(#glint)" opacity="0.84"/>
      </g>
    </g>
    ${behind ? '' : star}
  </g>
</svg>`;
    }

    function spectrum(prism) {
        return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <defs>
    <radialGradient id="coral" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="2.75" gradientTransform="${prism ? 'matrix(9.34523 -3.87092 -4.24986 14.18015 3.05066 9.81931)' : 'matrix(9.43362 -2.52773 -5.43467 14.60816 6.57740 7.43499)'}">
      <stop offset="0.00000" stop-color="#FF453E" stop-opacity="1.0000"/>
      <stop offset="0.08000" stop-color="#FF453E" stop-opacity="0.9983"/>
      <stop offset="0.13636" stop-color="#FF4640" stop-opacity="0.9860"/>
      <stop offset="0.18182" stop-color="#FF4846" stop-opacity="0.9568"/>
      <stop offset="0.21818" stop-color="#FF4C4E" stop-opacity="0.9130"/>
      <stop offset="0.25455" stop-color="#FF515A" stop-opacity="0.8454"/>
      <stop offset="0.29091" stop-color="#FF586A" stop-opacity="0.7516"/>
      <stop offset="0.32727" stop-color="#FF6180" stop-opacity="0.6338"/>
      <stop offset="0.36364" stop-color="#FF6C98" stop-opacity="0.5000"/>
      <stop offset="0.40000" stop-color="#FF76B0" stop-opacity="0.3634"/>
      <stop offset="0.43636" stop-color="#FF80C6" stop-opacity="0.2392"/>
      <stop offset="0.47273" stop-color="#FF87D8" stop-opacity="0.1400"/>
      <stop offset="0.50909" stop-color="#FF8DE4" stop-opacity="0.0714"/>
      <stop offset="0.54545" stop-color="#FF90EB" stop-opacity="0.0310"/>
      <stop offset="0.60000" stop-color="#FF92F0" stop-opacity="0.0063"/>
      <stop offset="0.65455" stop-color="#FF92F1" stop-opacity="0.0008"/>
      <stop offset="0.72727" stop-color="#FF92F1" stop-opacity="0.0000"/>
    </radialGradient>
    <radialGradient id="leaf" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="2.75" gradientTransform="${prism ? 'matrix(7.19453 -2.98007 7.39101 7.24021 10.51920 27.71906)' : 'matrix(9.62110 -2.57797 8.21029 10.58831 11.94464 28.23737)'}">
      <stop offset="0.00000" stop-color="#16BC65" stop-opacity="1.0000"/>
      <stop offset="0.08000" stop-color="#16BC65" stop-opacity="0.9980"/>
      <stop offset="0.13636" stop-color="#16BC66" stop-opacity="0.9847"/>
      <stop offset="0.18182" stop-color="#15BD67" stop-opacity="0.9539"/>
      <stop offset="0.21818" stop-color="#15BD68" stop-opacity="0.9088"/>
      <stop offset="0.25455" stop-color="#13BE6B" stop-opacity="0.8404"/>
      <stop offset="0.29091" stop-color="#12BF6E" stop-opacity="0.7470"/>
      <stop offset="0.32727" stop-color="#10C173" stop-opacity="0.6309"/>
      <stop offset="0.36364" stop-color="#0EC278" stop-opacity="0.5000"/>
      <stop offset="0.40000" stop-color="#0CC47C" stop-opacity="0.3667"/>
      <stop offset="0.43636" stop-color="#0AC681" stop-opacity="0.2452"/>
      <stop offset="0.47273" stop-color="#08C785" stop-opacity="0.1470"/>
      <stop offset="0.50909" stop-color="#07C887" stop-opacity="0.0776"/>
      <stop offset="0.54545" stop-color="#07C989" stop-opacity="0.0354"/>
      <stop offset="0.60000" stop-color="#06C98A" stop-opacity="0.0080"/>
      <stop offset="0.65455" stop-color="#06C98A" stop-opacity="0.0011"/>
      <stop offset="0.72727" stop-color="#06C98A" stop-opacity="0.0000"/>
    </radialGradient>
    <radialGradient id="sun" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="2.75" gradientTransform="${prism ? 'matrix(4.11588 -1.70485 4.08407 8.06068 3.19555 23.98106)' : 'matrix(5.47197 -1.46621 3.02363 7.90167 2.53714 19.14820)'}">
      <stop offset="0.00000" stop-color="#FFC805" stop-opacity="1.0000"/>
      <stop offset="0.08000" stop-color="#FFC805" stop-opacity="0.9866"/>
      <stop offset="0.13636" stop-color="#FFC905" stop-opacity="0.9473"/>
      <stop offset="0.18182" stop-color="#FFCB04" stop-opacity="0.8920"/>
      <stop offset="0.21818" stop-color="#FFCD04" stop-opacity="0.8322"/>
      <stop offset="0.25455" stop-color="#FFCF04" stop-opacity="0.7602"/>
      <stop offset="0.29091" stop-color="#FFD103" stop-opacity="0.6784"/>
      <stop offset="0.32727" stop-color="#FFD303" stop-opacity="0.5903"/>
      <stop offset="0.36364" stop-color="#FFD602" stop-opacity="0.5000"/>
      <stop offset="0.40000" stop-color="#FFD802" stop-opacity="0.4114"/>
      <stop offset="0.43636" stop-color="#FFDB02" stop-opacity="0.3284"/>
      <stop offset="0.47273" stop-color="#FFDD01" stop-opacity="0.2538"/>
      <stop offset="0.50909" stop-color="#FFDF01" stop-opacity="0.1897"/>
      <stop offset="0.54545" stop-color="#FFE001" stop-opacity="0.1368"/>
      <stop offset="0.60000" stop-color="#FFE200" stop-opacity="0.0782"/>
      <stop offset="0.65455" stop-color="#FFE300" stop-opacity="0.0409"/>
      <stop offset="0.72727" stop-color="#FFE400" stop-opacity="0.0150"/>
      <stop offset="0.81818" stop-color="#FFE400" stop-opacity="0.0033"/>
      <stop offset="0.90909" stop-color="#FFE400" stop-opacity="0.0005"/>
      <stop offset="1.00000" stop-color="#FFE400" stop-opacity="0.0001"/>
    </radialGradient>
    <radialGradient id="ember" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="2.75" gradientTransform="${prism ? 'matrix(3.69875 -1.53207 1.40484 3.66865 1.71207 16.43159)' : 'matrix(4.09456 -1.09713 1.18695 4.86352 3.58180 11.47900)'}">
      <stop offset="0.00000" stop-color="#FB422A" stop-opacity="1.0000"/>
      <stop offset="0.08000" stop-color="#FB422A" stop-opacity="0.9931"/>
      <stop offset="0.13636" stop-color="#FB422A" stop-opacity="0.9657"/>
      <stop offset="0.18182" stop-color="#FB4329" stop-opacity="0.9195"/>
      <stop offset="0.21818" stop-color="#FC4329" stop-opacity="0.8639"/>
      <stop offset="0.25455" stop-color="#FC4428" stop-opacity="0.7915"/>
      <stop offset="0.29091" stop-color="#FC4528" stop-opacity="0.7038"/>
      <stop offset="0.32727" stop-color="#FD4627" stop-opacity="0.6048"/>
      <stop offset="0.36364" stop-color="#FD4726" stop-opacity="0.5000"/>
      <stop offset="0.40000" stop-color="#FD4825" stop-opacity="0.3959"/>
      <stop offset="0.43636" stop-color="#FE4924" stop-opacity="0.2988"/>
      <stop offset="0.47273" stop-color="#FE4A24" stop-opacity="0.2141"/>
      <stop offset="0.50909" stop-color="#FE4B23" stop-opacity="0.1449"/>
      <stop offset="0.54545" stop-color="#FF4B23" stop-opacity="0.0922"/>
      <stop offset="0.60000" stop-color="#FF4C22" stop-opacity="0.0413"/>
      <stop offset="0.65455" stop-color="#FF4C22" stop-opacity="0.0157"/>
      <stop offset="0.72727" stop-color="#FF4C22" stop-opacity="0.0033"/>
      <stop offset="0.81818" stop-color="#FF4C22" stop-opacity="0.0003"/>
      <stop offset="0.90909" stop-color="#FF4C22" stop-opacity="0.0000"/>
    </radialGradient>
    <path id="silhouette" d="${prism ? 'M4.2552 2.0675 C9.6758 7.6803 15.4187 12.9216 20.68 16.7388 C21.6562 17.4493 21.4073 18.3641 20.1603 18.4369 C12.8671 18.8601 12.6154 18.1742 15.6807 25.5745 C16.5838 27.7548 13.3133 29.1095 12.4102 26.9292 C9.3449 19.5289 9.652 20.1919 4.1956 25.0497 C3.2623 25.88 2.4395 25.4091 2.6274 24.2164 C3.6485 17.797 4.0032 10.03 3.8672 2.2282 C3.8624 1.9527 4.0638 1.8692 4.2552 2.0675Z' : 'M8.2552 2.0675 C15.1911 9.1958 17.2018 10.3654 23.9475 10.5803 C25.7143 10.6386 26.1123 11.5995 24.9042 12.89 C20.7703 17.3083 19.3998 20.5062 19.0762 25.5001 C18.9888 26.8569 17.8062 27.3467 16.785 26.4492 C13.025 23.1467 9.7946 21.8546 3.7473 21.6535 C1.9805 21.5951 1.5825 20.6343 2.7906 19.3438 C7.4086 14.4219 8.0033 12.1731 7.8672 2.2282 C7.8635 1.9552 8.0649 1.8718 8.2552 2.0675Z'}"/>
  </defs>
  <use href="#silhouette" fill="#3186FE"/>
  <use href="#silhouette" fill="url(#coral)"/>
  <use href="#silhouette" fill="url(#leaf)"/>
  <use href="#silhouette" fill="url(#sun)"/>
  <use href="#silhouette" fill="url(#ember)"/>
</svg>`;
    }

    return [
        { id: 'arc', name: 'Arc', zh: '星弧', x: 6, y: 2, svg: dark => `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <defs>
    <linearGradient id="evening" gradientUnits="userSpaceOnUse" x1="6" y1="2" x2="16" y2="26">
      <stop offset="0" stop-color="${dark ? '#70E7FF' : '#228FD6'}"/>
      <stop offset="0.25" stop-color="${dark ? '#669BFF' : '#395CDA'}"/>
      <stop offset="0.5" stop-color="${dark ? '#9D8FFF' : '#7658EB'}"/>
      <stop offset="0.75" stop-color="${dark ? '#D99DF4' : '#AF65D9'}"/>
      <stop offset="1" stop-color="${dark ? '#FFB398' : '#F9857B'}"/>
    </linearGradient>
  </defs>
  <path d="M6.2552 2.0675 C12.9375 9.1061 15.8408 11.9083 22.535 13.2269 C23.5961 13.4368 23.6212 13.9677 22.6894 14.4619 C16.6003 17.6876 16.0141 18.8071 16.1617 25.1213 C16.1801 25.8713 15.6812 26.078 15.1639 25.5346 C10.8034 20.9655 9.5973 20.5883 3.0107 22.613 C2.0024 22.9225 1.6447 22.5294 2.2466 21.6307 C6.0477 15.9647 6.1192 11.9303 5.8672 2.2282 C5.8599 1.9466 6.0613 1.8632 6.2552 2.0675Z" fill="url(#evening)"/>
</svg>` },
        { id: 'leaf', name: 'Leaf', zh: '新叶', x: 2, y: 2, svg: dark => `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <defs>
    <linearGradient id="leaf" gradientUnits="userSpaceOnUse" x1="3" y1="4" x2="21" y2="24">
      <stop offset="0" stop-color="${dark ? '#52F3D8' : '#094B4E'}"/>
      <stop offset="0.5" stop-color="${dark ? '#26CBB8' : '#107A6C'}"/>
      <stop offset="1" stop-color="${dark ? '#12AB99' : '#2DA980'}"/>
    </linearGradient>
    <linearGradient id="blade" gradientUnits="userSpaceOnUse" x1="5" y1="10" x2="23" y2="18">
      <stop offset="0" stop-color="${dark ? '#24B8A5' : '#056C68'}"/>
      <stop offset="0.5" stop-color="${dark ? '#5EDB9A' : '#10AD89'}"/>
      <stop offset="1" stop-color="${dark ? '#C0F09B' : '#8ACF68'}"/>
    </linearGradient>
  </defs>
  <path d="M2 2 C8.6 8.46 22.06 5.08 22.06 20.21 C22.06 22.37 21.8 24.07 21.22 25.36 C17.36 17.65 11.15 12.16 6.26 7.06 C11 12.61 16.83 19.66 19.71 26.11 C5.14 25.53 6.16 15.28 2 2Z" fill="url(#blade)"/>
  <path d="M2 2 C9.03 13.63 9.52 22.65 19.71 26.11 C5.14 25.53 6.16 15.28 2 2Z" fill="url(#leaf)"/>
</svg>` },
        { id: 'dusk', name: 'Dusk', zh: '夜航', x: 2, y: 2, svg: dark => `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <defs>
    <linearGradient id="dusk" gradientUnits="userSpaceOnUse" x1="6" y1="3" x2="16" y2="26">
      <stop offset="0" stop-color="${dark ? '#D4EFFF' : '#121B32'}"/>
      <stop offset="0.5" stop-color="${dark ? '#AECDFF' : '#263B66'}"/>
      <stop offset="1" stop-color="${dark ? '#85B3FF' : '#435D9E'}"/>
    </linearGradient>
    <radialGradient id="halo" gradientUnits="userSpaceOnUse" cx="13" cy="22" r="11">
      <stop offset="0" stop-color="${dark ? '#FFF2D7' : '#FFC774'}"/>
      <stop offset="0.5" stop-color="${dark ? '#FDE9CE' : '#F39E6F'}" stop-opacity="${dark ? '.78' : '.55'}"/>
      <stop offset="1" stop-color="${dark ? '#FCE7ED' : '#CD82CC'}" stop-opacity="0"/>
    </radialGradient>
    <path id="silhouette" d="M2 2 C9 7.42 18.17 8.02 22.3 13.7 A8.32 8.32 0 0 1 8.84 23.48 C4.71 17.8 6.22 11.54 2 2Z"/>
    <clipPath id="horizon"><use href="#silhouette"/></clipPath>
  </defs>
  <use href="#silhouette" fill="url(#dusk)"/>
  <use href="#silhouette" fill="url(#halo)"/>
  <path d="M13.8 10.39 C14.49 13.4 15.45 14.32 18.34 14.97 C15.45 15.62 14.49 16.54 13.8 19.55 C13.11 16.54 12.15 15.62 9.26 14.97 C12.15 14.32 13.11 13.4 13.8 10.39Z" fill="${dark ? '#172447' : '#FFFAE7'}"/>
  <path d="M4 27 Q15.68 17.8 29 21.8 V32H4Z" fill="${dark ? '#6388D2' : '#192D58'}" clip-path="url(#horizon)"/>
</svg>` },
        { id: 'sail', name: 'Sail', zh: '飞帆', x: 2, y: 2, svg: dark => `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <defs>
    <linearGradient id="wing" gradientUnits="userSpaceOnUse" x1="5" y1="3" x2="18" y2="24">
      <stop offset="0" stop-color="${dark ? '#60CBFF' : '#2954C9'}"/>
      <stop offset="0.5" stop-color="${dark ? '#4A90FF' : '#3367E7'}"/>
      <stop offset="1" stop-color="${dark ? '#7B65F8' : '#432BAB'}"/>
    </linearGradient>
    <linearGradient id="sail" gradientUnits="userSpaceOnUse" x1="8" y1="7" x2="23" y2="18">
      <stop offset="0" stop-color="${dark ? '#287FF9' : '#2144AD'}"/>
      <stop offset="0.5" stop-color="${dark ? '#29BFEF' : '#008DE3'}"/>
      <stop offset="1" stop-color="${dark ? '#56EFD3' : '#00B997'}"/>
    </linearGradient>
  </defs>
  <path d="M2 2 C12.21 7.94 20.28 7.54 26.73 17.18 C27.23 17.92 26.97 18.39 26.11 18.27 C13.99 16.59 12.55 16.82 6.98 27.32 C6.49 28.24 5.96 28.11 5.76 27.1 C4.03 18.42 5.8 11.9 2 2Z" fill="url(#wing)"/>
  <path d="M2 2 C12.21 7.94 20.28 7.54 26.73 17.18 C27.23 17.92 26.97 18.39 26.11 18.27 C17 15.45 9.41 10.35 2 2Z" fill="url(#sail)"/>
  <path d="M2 2 C9.01 12.91 9.06 17.09 5.76 27.1 C4.03 18.42 5.8 11.9 2 2Z" fill="${dark ? '#A7E2FF' : '#569CFF'}"/>
</svg>` },
        { id: 'flare', name: 'Flare', zh: '焰尾', x: 2, y: 2, svg: dark => `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <defs>
    <linearGradient id="flame" gradientUnits="userSpaceOnUse" x1="8" y1="3" x2="15.5" y2="27">
      <stop offset="0" stop-color="${dark ? '#FFDD8D' : '#E43752'}"/>
      <stop offset="0.3333" stop-color="${dark ? '#FFB654' : '#FF522B'}"/>
      <stop offset="0.6667" stop-color="${dark ? '#FF6653' : '#FE852E'}"/>
      <stop offset="1" stop-color="${dark ? '#FB5487' : '#FFBD37'}"/>
    </linearGradient>
  </defs>
  <path d="M2 2 C8.43 6.59 23.48 6.17 24.86 18.46 C20.45 14.77 17.57 13.72 13.56 13.8 C22.5 16.1 16.04 24.34 23 27.31 C13.63 26.93 8.03 21.01 7.75 15.07 C6.82 16.47 6.46 18.36 6.46 19.91 C3.29 14.73 4.23 8.87 2 2Z" fill="url(#flame)"/>
</svg>` },
        { id: 'pearl', name: 'Pearl', zh: '月白', x: 2, y: 2, svg: dark => `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <defs>
    <linearGradient id="pearl" gradientUnits="userSpaceOnUse" x1="4" y1="18" x2="23" y2="9">
      <stop offset="0" stop-color="${dark ? '#92C8FF' : '#19294E'}"/>
      <stop offset="0.3333" stop-color="${dark ? '#DCE7FF' : '#2D4A83'}"/>
      <stop offset="0.6667" stop-color="${dark ? '#E6DBFF' : '#696CB9'}"/>
      <stop offset="1" stop-color="${dark ? '#FCF4EC' : '#8C7FBD'}"/>
    </linearGradient>
    <linearGradient id="silk" gradientUnits="userSpaceOnUse" x1="7" y1="8" x2="22" y2="17">
      <stop offset="0" stop-color="${dark ? '#FFFFFF' : '#526DAB'}"/>
      <stop offset="0.5" stop-color="${dark ? '#FFFAFE' : '#9098D3'}"/>
      <stop offset="1" stop-color="${dark ? '#FFCFA0' : '#DE9FA0'}"/>
    </linearGradient>
  </defs>
  <path d="M2 2 C9.71 9.56 26.42 4.89 26.42 19.78 C17.37 11.78 10.12 14.95 7.12 27.7 C2.27 21.2 7.3 14.21 2 2Z" fill="url(#pearl)"/>
  <path d="M2 2 C9.71 9.56 26.42 4.89 26.42 19.78 C20.75 10.76 13.99 16.9 2 2Z" fill="url(#silk)"/>
</svg>` },
        { id: 'wisp', name: 'Wisp', zh: '流云', x: 2, y: 2, svg: dark => `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <defs>
    <linearGradient id="cloud" gradientUnits="userSpaceOnUse" x1="8" y1="3" x2="13" y2="28">
      <stop offset="0" stop-color="${dark ? '#8BAFFF' : '#5945C6'}"/>
      <stop offset="0.25" stop-color="${dark ? '#B485FF' : '#A054ED'}"/>
      <stop offset="0.5" stop-color="${dark ? '#EA91DB' : '#DC53B3'}"/>
      <stop offset="0.75" stop-color="${dark ? '#FFA4A2' : '#FF7D68'}"/>
      <stop offset="1" stop-color="${dark ? '#FFD17E' : '#F0A530'}"/>
    </linearGradient>
  </defs>
  <path d="M2 2 C9.3 7.23 22.54 8.23 22.54 15.86 C22.54 22.48 11.79 21.38 11.79 25.01 C11.79 26.5 13.67 27.52 17.63 26.59 C11.75 31.25 3.86 26.52 9.13 21.18 C10.85 19.44 13.96 18.75 14.76 18.19 C4.87 20.81 6.45 12.25 2 2Z" fill="url(#cloud)"/>
</svg>` },
        { id: 'prism', name: 'Prism', zh: '棱光', x: 4, y: 2, svg: () => spectrum(true) },
        { id: 'gemini', name: 'Gemini', zh: '斜星', x: 8, y: 2, svg: () => spectrum(false) },
        { id: 'orbit', name: 'Orbit', zh: '星轨', x: 11, y: 4, svg: orbit },
    ];
}
