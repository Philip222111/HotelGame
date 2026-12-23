// The route is a continuous ribbon of sand-coloured stone, printed over the
// terrain. Its joins are computed from the same centres used for pawn motion.
import { width, height, path } from './layout.js'

export function paintBoard(canvas) {
  const c = canvas.getContext('2d')
  const resolution = 2
  canvas.width = width * resolution
  canvas.height = height * resolution
  c.scale(resolution, resolution)
  c.lineJoin = c.lineCap = 'round'
  const tau = Math.PI * 2
  let seed = 73
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function gradient(x, y, X, Y, ...colors) {
    const g = c.createLinearGradient(x, y, X, Y)
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
    return g
  }
  const line = (p, color, w) => {
    c.lineWidth = w
    c.strokeStyle = color
    c.stroke(typeof p === 'string' ? new Path2D(p) : p)
  }
  function fill(p, color) {
    c.fillStyle = color
    c.fill(typeof p === 'string' ? new Path2D(p) : p)
  }
  function oval(x, y, rx, ry, color, rot = 0) {
    const p = new Path2D()
    p.ellipse(x, y, rx, ry, rot, 0, tau)
    fill(p, color)
    return p
  }
  function rect(x, y, w, h, r, color) {
    const p = new Path2D()
    p.roundRect(x, y, w, h, r)
    fill(p, color)
    return p
  }
  function transform(x, y, scale, rotation, fn) {
    c.save()
    c.translate(x, y)
    c.rotate(rotation)
    c.scale(scale, scale)
    fn()
    c.restore()
  }
  const coast = new Path2D(
    'M-75 397 Q55 268 179 289 C230 296 244 157 256 94 S295 13 299 -35 L939 -26 Q941 16 1004 5 Q1118 -18 1240 50 L1260 461 C1093 524 1184 520 1234 566 L1252 717 Q1152 821 1033 806 C906 777 979 861 795 843 Q691 837 640 799 Q569 759 485 824 T239 823 Q174 800 129 829 Q-34 842 -63 745Z',
  )
  // Layered shallows, surf and beach.
  for (const [w, color] of [
    [83, '#39eeed54'],
    [57, '#68f5e991'],
    [40, '#f4ffff'],
    [31, '#d7b573'],
    [26, '#ffd892'],
    [15, '#ffeaae'],
    [3, '#c9d858'],
  ])
    line(coast, color, w)
  const lawn = gradient(0, 10, 100, 810, '#76bf42', '#b9da56', '#6ebe45', '#abe051', '#68b846')
  fill(coast, lawn)
  c.save()
  c.clip(coast)
  for (let i = 0; i < 380; i++) {
    oval(
      rand() * 1240,
      rand() * 885,
      14 + rand() * 62,
      14 + rand() * 32,
      rand() > 0.4 ? '#3086480e' : '#fff98916',
      rand() * 4,
    )
  }
  // Fine mottling gives the fields a printed surface.
  for (let i = 0; i < 13200; i++)
    oval(rand() * 1200, rand() * 900, rand() * 2.2, 0.6 + rand(), i % 2 ? '#276b271e' : '#fff9a12e')
  // Small airfield between the upper resorts.
  transform(600, 65, 0.95, 0.25, () => {
    rect(-137, -44, 272, 81, 18, '#529e35')
    rect(-130, -40, 260, 70, 11, '#efe5a7')
    rect(-125, -36, 250, 61, 9, '#60766e')
    for (let i = -111; i < 115; i += 20) {
      rect(i, -30, 12, 2, 1, '#ffe9a0')
      rect(i, 16, 12, 2, 1, '#ffe9a0')
      rect(i, -9, 9, 3, 1, '#cfd7c6')
    }
    for (let i = 0; i < 5; i++) {
      rect(83, -24 + i * 8, 27, 4, 1, '#f7fced')
      rect(-110, -24 + i * 8, 27, 4, 1, '#f7fced')
    }
  })
  // A ribbon of water winds through the gardens.
  const stream =
    'M167 880 C196 739 270 721 269 587 C267 462 406 414 501 444 C675 502 609 253 822 330 C931 367 931 445 1109 377 C1196 347 1128 252 1254 160'
  for (const [w, color] of [
    [74, '#49873f'],
    [68, '#f9dc93'],
    [60, '#f1fff2'],
    [54, '#4edfd7'],
    [38, '#25bfcd'],
    [22, '#15b0c4'],
  ])
    line(stream, color, w)
  c.setLineDash([21, 36, 10, 18])
  line(stream, '#bcffff8a', 2)
  c.setLineDash([])
  // Volcano's lava shelf.
  const rock =
    'M269 559 Q251 499 305 482 Q337 451 378 478 Q402 459 447 487 Q508 498 482 550 Q531 646 416 664 Q320 714 301 635 Z'
  line(rock, '#ce7a38', 11)
  fill(rock, gradient(310, 475, 421, 658, '#876251', '#7a4536', '#c4703d'))
  line('M374 542 L346 574 L309 576 L282 549 M399 550 L462 550 L451 572 L491 595', '#ff9a37', 9)
  line('M374 542 L346 574 L309 576 L282 549 M399 550 L462 550 L451 572 L491 595', '#ffd652', 3)
  // Palace courtyard, winter cliffs, tropical lagoon.
  const dunes =
    'M264 262 Q276 160 376 143 Q444 120 498 208 Q527 247 566 283 Q582 373 483 392 Q443 415 330 397 Q244 384 264 262Z'
  line(dunes, '#f7d47d', 7)
  fill(dunes, gradient(300, 150, 430, 378, '#e7a955', '#f9d572', '#fff0aa'))
  for (let i = 0; i < 4; i++)
    line(`M${280 + i * 12} 330 Q${308 + i * 12} 367 ${375 + i * 12} 387`, '#ffc35c', 3)
  const winter =
    'M665 263 L700 223 L717 184 L760 144 L790 159 L837 130 L889 197 L915 269 L929 304 L903 356 L834 393 L783 371 L734 388 L691 344Z'
  for (const [w, col] of [
    [19, '#3da2ae'],
    [12, '#84d4e1'],
    [7, '#c9f7ea'],
  ])
    line(winter, col, w)
  fill(winter, gradient(780, 160, 850, 367, '#fffdfa', '#cef0ff', '#e2feff'))
  for (let i = 0; i < 45; i++) oval(696 + rand() * 195, 215 + rand() * 104, 2 + rand() * 6, 2, '#fff')
  const lagoon =
    'M754 449 Q819 397 901 440 Q948 477 911 555 Q952 641 878 674 Q826 730 721 675 Q622 625 689 541 Q686 478 754 449Z'
  line(lagoon, '#ffdf9f', 22)
  line(lagoon, 'white', 5)
  fill(lagoon, gradient(688, 463, 885, 612, '#47eedf', '#139ec6', '#08bee3', '#51e8de'))
  for (let i = 0; i < 60; i++) oval(730 + rand() * 173, 469 + rand() * 164, rand() * 5, 1, '#f8ffffa0')
  // Plazas and scenic walks.
  const walks = [
    'M991 -10 Q908 105 1030 206 Q1146 296 1192 121',
    'M1090 79 Q993 59 956 -40 M1089 122 Q1224 177 1223 276',
    'M0 630 Q106 500 186 641 T5 745',
    'M939 531 Q973 436 887 396 M946 477 L1019 468 L1071 405',
    'M766 819 Q874 700 1058 757 T1222 681 M911 653 Q1168 676 1241 521',
    'M278 407 Q419 338 591 398 Q660 446 581 505 M303 279 L257 442 M559 397 L584 217',
    'M266 394 Q214 371 159 438 L248 519 M198 411 L112 381',
    'M505 68 Q535 156 653 140 Q708 143 725 19',
  ]
  for (const road of walks) {
    line(road, '#749f49', 16)
    line(road, '#fce2ab', 13)
    line(road, '#fff3d1', 5)
  }
  function fountain(x, y, scale) {
    transform(x, y, scale, 0, () => {
      for (let i = 0; i < 8; i++)
        transform(0, 0, 1, (i * tau) / 8, () => {
          oval(43, 0, 17, 9, '#266a3f')
          oval(43, -2, 17, 7, '#328c3b')
          oval(43, -3, 13, 4, '#75c839')
          oval(43, -3, 3, 3, '#ff8087')
        })
      oval(0, 2, 31, 27, '#8e8a68')
      oval(0, -1, 31, 26, '#fff2cc')
      oval(0, -1, 25, 21, '#0a9ac3')
      oval(0, 1, 21, 18, '#4cdef3')
      oval(0, -1, 7, 6, '#fff')
      line('M-13 2 Q-12 -22 0 -4 Q10 -24 14 4 M0 -4 L0 -24', '#eefeff', 3)
    })
  }
  fountain(216, 431, 0.86)
  fountain(584, 357, 1.08)
  fountain(988, 450, 0.75)
  c.restore()
  // Sandy private island offshore.
  const atol = 'M-27 70 Q55 -11 155 28 C241 39 256 161 205 206 Q103 286 2 202 Q-34 144 -27 70'
  line(atol, '#46eedc95', 46)
  line(atol, '#80f8e8', 28)
  line(atol, '#fff9d9', 11)
  fill(atol, gradient(35, 10, 173, 208, '#f4bc67', '#ffe397', '#fff4c5'))
  oval(123, 122, 101, 69, '#a5d54b', 0.11)

  function tree(x, y, size, pine = false) {
    transform(x, y, size, 0, () => {
      oval(5, 4, 15, 7, '#133d2750', 0.25)
      rect(-1.9, -16, 4, 20, 1, '#77451d')
      if (pine) {
        for (let i = 0; i < 3; i++) {
          transform(0, -i * 8, 1 - i * 0.14, 0, () => {
            fill('M-12 -5 L0 -26 13 -6 Q4 1 -12 -5', '#1d7573')
            fill('M-12 -7 L0 -26 8 -10 1 -13 -2 -10 -4 -13Z', '#efffff')
          })
        }
      } else {
        const hue = 85 + Math.floor(58 * rand())
        const tone = (l) => 'hsl(' + hue + ' 67% ' + l + '%)'
        oval(0, -10, 14, 13, tone(25))
        oval(-2, -14, 14, 12, tone(35))
        oval(-5, -18, 10, 7, tone(47), -0.3)
        oval(-8, -20, 6, 3, tone(57), -0.4)
      }
    })
  }
  function palm(x, y, size) {
    transform(x, y, size, 0, () => {
      oval(10, 3, 18, 6, '#19452752', 0.1)
      line('M0 0 Q-6 -14 -1 -25', '#834421', 6)
      line('M-2 0 Q-7 -14 -3 -25', '#d6924a', 2)
      for (let j = 0; j < 8; j++)
        transform(-2, -24, 0.8 + 0.33 * rand(), (j * tau) / 8 + 0.2, () => {
          const p = 'M0 0 Q9 -15 24 2 Q14 0 11 3 L10 1 9 4 Q1 4 0 0'
          fill(p, j % 2 ? '#098744' : '#357b28')
          fill('M0 0 Q9 -15 24 2 Q14 -3 0 0', j % 2 ? '#84ce37' : '#a3df36')
        })
      oval(-1, -23, 4, 4, '#a6dc33')
    })
  }
  // Clipped groves leave the road, water and hotel signs readable.
  const groves = [
    [32, 103, 38, 48, 8],
    [161, 53, 56, 19, 9],
    [13, 381, 39, 45, 12],
    [80, 566, 80, 36, 28],
    [58, 708, 77, 91, 28],
    [176, 771, 42, 27, 15],
    [139, 612, 50, 35, 12],
    [412, 22, 97, 25, 26],
    [327, 141, 33, 20, 9],
    [264, 332, 42, 22, 9],
    [714, 25, 40, 22, 15],
    [860, 37, 63, 21, 10],
    [975, 47, 35, 51, 14],
    [1145, 42, 66, 23, 17],
    [1111, 224, 49, 26, 15],
    [1157, 504, 52, 29, 9],
    [982, 593, 30, 19, 10],
    [1133, 747, 52, 33, 12],
    [865, 792, 65, 20, 15],
    [443, 814, 65, 13, 8],
    [418, 432, 44, 16, 7],
    [503, 487, 33, 12, 7],
    [278, 493, 48, 29, 12],
    [921, 421, 22, 17, 6],
    [1003, 381, 29, 12, 12],
    [572, 288, 43, 9, 8],
    [663, 283, 20, 33, 6],
    [592, 742, 38, 27, 8],
  ]
  for (const [x, y, rx, ry, n] of groves) {
    const trees = []
    for (let i = 0; i < n; i++)
      trees.push([x + (rand() * 2 - 1) * rx, y + (rand() * 2 - 1) * ry, 0.5 + rand() * 0.79])
    trees.sort((a, b) => a[1] - b[1]).forEach(([X, Y, S]) => tree(X, Y, S))
  }
  for (const [x, y] of [
    [704, 253],
    [730, 226],
    [861, 217],
    [892, 258],
    [881, 315],
    [708, 306],
    [760, 176],
    [846, 187],
  ])
    tree(x, y, 0.9 + rand() * 0.35, true)
  for (const [x, y] of [
    [40, 171],
    [14, 157],
    [212, 133],
    [210, 105],
    [57, 60],
    [272, 354],
    [294, 320],
    [491, 303],
    [356, 178],
    [511, 372],
    [16, 607],
    [218, 714],
    [237, 761],
    [34, 773],
    [1127, 608],
    [1183, 569],
    [1015, 642],
    [714, 503],
    [849, 459],
    [887, 482],
    [660, 743],
    [558, 761],
    [1089, 23],
    [1142, 194],
    [1196, 234],
    [154, 449],
    [98, 573],
    [964, 372],
    [321, 637],
    [502, 518],
  ])
    palm(x, y, 0.8 + rand() * 0.6)
  // Beach parasols and loungers.
  function parasol(x, y, r) {
    transform(x, y, 1, r, () => {
      rect(11, -10, 8, 23, 2, '#e59d51')
      rect(11, -11, 8, 22, 2, '#fff')
      rect(11, -9, 8, 4, 1, '#60ceff')
      oval(3, 6, 11, 9, '#77472765')
      for (let j = 0; j < 8; j++)
        transform(0, 0, 1, (j * tau) / 8, () =>
          fill('M0 0 L10 -4 Q12 0 10 4Z', j % 2 ? '#fffcee' : '#ff542a'),
        )
      oval(0, 0, 2, 2, '#ffc735')
    })
  }
  parasol(39, 196, 0.4)
  parasol(74, 217, 0.34)
  parasol(1065, 799, -0.2)
  parasol(1106, 796, -0.27)
  // Decorative garden and bronze compass in the open southern bay.
  transform(588, 649, 1, 0.17, () => {
    oval(2, 3, 50, 49, '#427537')
    oval(0, 0, 48, 48, '#f7eec5')
    oval(0, 0, 42, 42, '#247c77')
    for (let i = 0; i < 8; i++)
      transform(0, 0, i % 2 ? 0.72 : 1, (i * tau) / 8, () => {
        fill('M0 -39 L8 0 H0Z', '#e99527')
        fill('M0 -39 L-8 0 H0Z', '#ffdf70')
      })
    oval(0, 0, 6, 6, '#e8822e')
  })
  // Route drawn last so silhouettes and separators never get hidden by foliage.
  drawCourse(c, fill, line, gradient)
}

function drawCourse(c, fill, line, gradient) {
  const at = (i) => path[(i + path.length) % path.length]
  const middle = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const track = new Path2D()
  track.moveTo(...middle(at(-1), at(0)))
  for (let i = 0; i < path.length; i++) track.quadraticCurveTo(...at(i), ...middle(at(i), at(i + 1)))
  track.closePath()
  c.save()
  c.translate(2, 6)
  line(track, '#30493352', 92)
  line(track, '#715a3f', 84)
  c.restore()
  line(track, '#92673c', 86)
  line(track, '#fff5ce', 81)
  line(track, '#e7bb7c', 74)
  line(track, gradient(0, 68, 18, 750, '#fffae7', '#fff1d6', '#fff9e8', '#fff2d7'), 71)
  for (let i = 0; i < path.length; i++) {
    const prev = at(i - 1),
      next = at(i)
    const [x, y] = middle(prev, next)
    const a = Math.atan2(next[1] - prev[1], next[0] - prev[0])
    c.save()
    c.translate(x, y)
    c.rotate(a)
    if (i === 0 || i === 18) {
      const p = new Path2D()
      p.roundRect(-8, -53, 16, 106, 6)
      line(p, '#965112', 5)
      line(p, '#fff4d1', 3)
      fill(p, i === 0 ? '#f44937' : '#ffcd00')
    } else {
      line('M0 -36 Q-4 -27 0 -18 T0 0 T0 18 T0 36', '#d4af80', 2.4)
    }
    c.restore()
  }
}
