// Hadron animation skills: short recipes with complete, validated example scenes. The agents receive these as a
// searchable document for animation requests and adapt the closest example instead of starting from nothing.
const heading = (from, to) => Math.round(Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / Math.PI);
const base = (title, seconds, extra) => ({version: 1, title, dimension: '3d', width: 960, height: 540, fps: 30, seconds, background: '#bcd4e6', ...extra});
const ground = (texture, size = 80, extra = {}) => ({id: 'ground', kind: 'plane', width: size, texture, ...extra});

export const SKILLS = [
  {
    id: 'cinematic-camera', title: 'Cinematic camera: establishing shot, push-in and reveal',
    use: 'Any scene that should feel like a film opening, a reveal of a place, or a journey toward something.',
    tips: [
      'Plan 3-5 camera keys with "ease":"smooth". Start high and wide (y 12-20, far back), then descend to eye level (y 1.6-2.5) near the subject.',
      'Keep each key\'s target on what matters at that moment; move position and target together so the view never swings wildly.',
      'Between keys the camera travels in a straight line: check it never passes through buildings or trees on the way.',
      'Let the subject move too (a path) so the shot has life; time the final key to land as the subject arrives.',
      'fov 35-45 looks cinematic; under 30 flattens, over 60 distorts.'
    ],
    scene: base('Arrival at the castle', 10, {
      lighting: {preset: 'day', shadows: true, fog: true}, look: {sky: true, clouds: 4, bloom: .4, ao: true},
      camera: {position: [0, 14, 30], target: [0, 4, -18], fov: 40, keys: [
        {at: 0, position: [0, 14, 30], target: [0, 4, -18]},
        {at: 4, position: [7, 4.5, 16], target: [0, 2, -4], ease: 'smooth'},
        {at: 7.5, position: [-4, 2.2, 6], target: [0, 1.5, -4], ease: 'smooth'},
        {at: 10, position: [-2.5, 1.8, -1], target: [0, 7, -18], ease: 'smooth'}
      ]},
      nodes: [
        ground('grass'),
        {id: 'road', kind: 'plane', x: 0, y: .02, z: -4, width: 3.2, depth: 24, texture: 'stone'},
        {id: 'castle', kind: 'model', model: 'castle', z: -20},
        {id: 'pine-left', kind: 'model', model: 'pine-tree', x: -11, z: -7}, {id: 'pine-far', kind: 'model', model: 'pine-tree', x: -15, z: 3, scale: .8},
        {id: 'pine-right', kind: 'model', model: 'pine-tree', x: 13, z: -9, scale: 1.1}, {id: 'oak', kind: 'model', model: 'oak-tree', x: 8, z: 3},
        {id: 'rocks', kind: 'model', model: 'rocks', x: 3, z: 5},
        {id: 'traveller', kind: 'model', model: 'adventurer', path: {points: [[0, 7], [0, -7]], start: 0, end: 10}, action: 'walk'}
      ]
    })
  },
  {
    id: 'characters-acting', title: 'Characters acting: walk up, greet, sit and react',
    use: 'Stories with people: meetings, conversations, someone arriving, celebrating or reacting.',
    tips: [
      'Give every person a timeline in "actions" and a resting "action" (idle). Actions blend automatically over 0.25 s.',
      'Walking speed is about 1.4 m/s: a path of 7 m needs about 5 s with action walk for the same time; running about 4 m/s.',
      'Make people face each other: rotation = atan2(dx, dz) in degrees from the person to the other (0 faces +Z). A path\'s last segment sets the facing when the walk ends.',
      'Leave 0.3-0.5 s between actions so gestures read clearly; one gesture at a time per person.',
      'Sitting: "sit" is a chair pose (man, woman, casual-woman, robot); it plays once and holds. Give the person "attachTo" a bench with "anchor":"seat" so they sit on it and face the same way; without a seat they would hover. A seated person can still stand_up, wave or clap while attached.',
      'Frame two people with the camera at eye level slightly to one side so both faces are visible.'
    ],
    scene: base('Meeting in the park', 10, {
      lighting: {preset: 'day', shadows: true, fog: true}, look: {sky: true, clouds: 5, bloom: .3, ao: true},
      camera: {position: [5.5, 2.2, 8], target: [0.5, 1, 0.5], fov: 40, keys: [
        {at: 0, position: [7, 2.6, 10], target: [-1, 1, 1]},
        {at: 10, position: [4.5, 1.9, 6.5], target: [0.8, 1, 0.5], ease: 'smooth'}
      ]},
      nodes: [
        ground('grass'),
        {id: 'path', kind: 'plane', x: -3, y: .02, z: 3, width: 2, depth: 16, texture: 'dirt', rotation: 60},
        {id: 'bench', kind: 'model', model: 'bench', x: 1.5, z: 0},
        {id: 'oak', kind: 'model', model: 'oak-tree', x: 4, z: -4}, {id: 'bush', kind: 'model', model: 'bush', x: -2, z: -2}, {id: 'flowers', kind: 'model', model: 'flowers', x: 3.2, z: .8},
        {id: 'lamp', kind: 'model', model: 'street-light', x: -1, z: -1},
        {id: 'mia', kind: 'model', model: 'casual-woman', attachTo: 'bench', anchor: 'seat', action: 'sit', actions: [{type: 'stand_up', start: 5.6, end: 6.9}, {type: 'clap', start: 7.4, end: 9.6}]},
        {id: 'sam', kind: 'model', model: 'casual-man', action: 'idle', path: {points: [[-8, 7], [-4, 4.5], [-0.2, 2]], start: 0, end: 5.2}, actions: [{type: 'walk', start: 0, end: 5.2}, {type: 'wave', start: 5.4, end: 7.4}]},
        {id: 'dog', kind: 'model', model: 'dog', action: 'walk', circle: {center: [-2.5, 0, 3.5], radius: 1.6, start: 0, end: 10, turns: 1.4}}
      ]
    })
  },
  {
    id: 'creature-flight', title: 'Creatures in flight: circling dragon with fire breath',
    use: 'Dragons, bats or anything that flies, swoops, circles or attacks from the air.',
    tips: [
      'Use circle for orbiting flight (radius 6-12, 0.5-1.5 turns) or path with [x,y,z] points for swoops; add a y track for gentle bobbing.',
      'Flying models: dragon and bat (fly, attack, hit, die). Birds have no flying clip.',
      'Fire breath: an effect with "attachTo" the dragon and "anchor":"mouth", direction [0,-0.25,1], speed 5-7, count 250-350. Its start/end must match an "attack" action.',
      'For several bursts use several effect nodes, each with its own start and end.',
      'Shoot from below (camera y 1-2 looking up) to make the creature feel big; keep the circle in front of the camera so it never leaves frame.',
      'Add a person reacting on the ground (run, roll) to give scale.'
    ],
    scene: base('The dragon over the tower', 10, {
      lighting: {preset: 'sunset', shadows: true, fog: true}, look: {sky: true, clouds: 3, bloom: .8, ao: true},
      camera: {position: [-3, 1.6, 15], target: [0, 6, -4], fov: 45, keys: [
        {at: 0, position: [-3, 1.6, 15], target: [0, 6, -4]},
        {at: 10, position: [3, 1.4, 13], target: [0, 6.5, -4], ease: 'smooth'}
      ]},
      nodes: [
        ground('grass'),
        {id: 'tower', kind: 'model', model: 'tower', x: 0, z: -6},
        {id: 'range', kind: 'model', model: 'mountains', z: -60},
        {id: 'pine', kind: 'model', model: 'pine-tree', x: -8, z: -3}, {id: 'pine-2', kind: 'model', model: 'pine-tree', x: 9, z: -2, scale: .9},
        {id: 'dragon', kind: 'model', model: 'dragon', action: 'fly', circle: {center: [0, 8, -5], radius: 7.5, start: 0, end: 10, turns: 1.1, startAngle: -60},
          tracks: {y: [{at: 0, value: 8}, {at: 2.5, value: 9, ease: 'smooth'}, {at: 5, value: 7.5, ease: 'smooth'}, {at: 7.5, value: 9, ease: 'smooth'}, {at: 10, value: 8, ease: 'smooth'}]},
          actions: [{type: 'attack', start: 3, end: 4.6}, {type: 'attack', start: 7.2, end: 8.8}]},
        {id: 'breath-1', kind: 'effect', effect: 'fire', attachTo: 'dragon', anchor: 'mouth', direction: [0, -.25, 1], speed: 6, count: 300, start: 3.1, end: 4.4, width: .3},
        {id: 'breath-2', kind: 'effect', effect: 'fire', attachTo: 'dragon', anchor: 'mouth', direction: [0, -.25, 1], speed: 6, count: 300, start: 7.3, end: 8.6, width: .3},
        {id: 'knight', kind: 'model', model: 'king', x: 2.5, z: 4, rotation: 200, action: 'idle', actions: [{type: 'idle_sword', start: 2, end: 6}, {type: 'roll', start: 7.4, end: 8.6}]}
      ]
    })
  },
  {
    id: 'animals-in-motion', title: 'Animals in motion: galloping herd and a tracking camera',
    use: 'Horses, wolves, deer, dogs, cats or farm animals walking, galloping, grazing or playing.',
    tips: [
      'Gallop speed about 8 m/s for horses, 5-6 for wolves, dogs and deer; walk about 1.5 m/s. Match path length to time so hooves do not slide.',
      'Stagger a herd: same direction, different z lanes, start times 0.3-0.6 s apart, slightly different scales (0.9-1.1).',
      'Grazing: action "graze"; a startled animal can switch to "gallop" along a path that starts when it flees.',
      'A tracking shot: camera "follow" the lead animal with position offset to the side (e.g. [7,3,10]) and target [0,1,0].',
      'Animals face +Z at rotation 0; on paths and circles they turn automatically.'
    ],
    scene: base('Wild horses', 8, {
      lighting: {preset: 'day', shadows: true, fog: true}, look: {sky: true, clouds: 6, bloom: .3, ao: true},
      camera: {position: [6, 3, 11], target: [0, 1, 0], fov: 45, follow: 'lead'},
      nodes: [
        ground('grass', 160),
        {id: 'lead', kind: 'model', model: 'horse', path: {points: [[-30, 0], [30, 0]], start: 0, end: 7.5}, actions: [{type: 'gallop', start: 0, end: 7.5}]},
        {id: 'horse-2', kind: 'model', model: 'horse', scale: .95, path: {points: [[-33, -3], [27, -3]], start: .4, end: 7.9}, actions: [{type: 'gallop', start: 0, end: 7.9}]},
        {id: 'horse-3', kind: 'model', model: 'horse', scale: 1.05, path: {points: [[-35, 2.5], [25, 2.5]], start: .7, end: 8}, actions: [{type: 'gallop', start: 0, end: 8}]},
        {id: 'deer', kind: 'model', model: 'deer', action: 'graze', rotation: 120, path: {points: [[-4, -10], [-14, -24]], start: 3.2, end: 5.8}, actions: [{type: 'gallop', start: 3.2, end: 5.8}]},
        ...[-20, -8, 6, 18].map((x, i) => ({id: 'tree-' + i, kind: 'model', model: i % 2 ? 'oak-tree' : 'pine-tree', x, z: -14 - (i % 2) * 6})),
        ...[-14, 2, 14].map((x, i) => ({id: 'rock-' + i, kind: 'model', model: 'rocks', x, z: 7 + i}))
      ]
    })
  },
  {
    id: 'rainy-night', title: 'Weather: rainy night street with glowing lamps',
    use: 'Rain, storms, moody city or village streets, anything wet, dark and atmospheric.',
    tips: [
      'lighting preset "night" with fog; look sky true, clouds 10 (overcast hides the stars), bloom 1-1.4 so lamps glow.',
      'Each street lamp: the street-light model plus a "light" object with "attachTo" that lamp and "anchor":"lamp" (width 0.12, warm colour, intensity 5-8); it sits under the lamp head however the lamp is turned. The lamp head reaches 0.5 m toward the way the lamp faces (rotation), so turn lamps to face the street.',
      'Wet ground: a stone or tiles texture with finish "shiny" reflects the lamps.',
      'Rain: an effect "rain" with width covering the visible area (25-40) and height 12-16; count 1200-2000 for heavy rain.',
      'Keep someone moving through the light pools so the eye has a path to follow.'
    ],
    scene: base('Rain on the old street', 8, {
      lighting: {preset: 'night', shadows: true, fog: true}, look: {sky: true, clouds: 10, bloom: 1.2, ao: true},
      camera: {position: [2.5, 2, 12], target: [0, 1.6, -2], fov: 45, keys: [
        {at: 0, position: [2.5, 2, 12], target: [0, 1.6, -2]},
        {at: 8, position: [1.5, 1.8, 8], target: [0, 1.6, -4], ease: 'smooth'}
      ]},
      nodes: [
        ground('stone', 60, {finish: 'shiny'}),
        {id: 'house-left', kind: 'model', model: 'town-house', x: -7, z: -4, rotation: 90}, {id: 'house-left-2', kind: 'model', model: 'town-house', x: -7, z: -14, rotation: 90},
        {id: 'house-right', kind: 'model', model: 'fantasy-house', x: 7, z: -6, rotation: -90}, {id: 'house-right-2', kind: 'model', model: 'house', x: 7.5, z: -16, rotation: -90},
        ...[[-3, 2], [3, -4], [-3, -10]].flatMap(([x, z], i) => [
          {id: 'street-light-' + i, kind: 'model', model: 'street-light', x, z, rotation: x < 0 ? 90 : -90},
          {id: 'lamp-' + i, kind: 'light', attachTo: 'street-light-' + i, anchor: 'lamp', width: .12, color: '#ffcf8a', intensity: 7}
        ]),
        {id: 'walker', kind: 'model', model: 'hoodie', action: 'walk', path: {points: [[0.5, -14], [0, 4]], start: 0, end: 8}},
        {id: 'rain', kind: 'effect', effect: 'rain', z: -4, width: 34, height: 14, count: 1600}
      ]
    })
  },
  {
    id: 'winter-forest', title: 'Weather: snowy forest',
    use: 'Snow, winter, cold or quiet nature scenes; also a template for any forest.',
    tips: [
      'Ground texture "snow"; the snow effect covers the area (width 30-50) and falls slowly.',
      'Day preset with clouds 9-12 gives a grey winter sky; fog makes distant trees fade softly.',
      'Forests read best with 8-15 trees at varied scale (0.7-1.3) and spacing, leaving an open lane for the action.',
      'A small animal crossing the frame (fox, wolf, deer walking) brings the stillness to life.'
    ],
    scene: base('First snow', 8, {
      lighting: {preset: 'day', shadows: true, fog: true}, look: {sky: true, clouds: 11, bloom: .3, ao: true},
      camera: {position: [0, 2.4, 13], target: [0, 1.2, 0], fov: 42, keys: [
        {at: 0, position: [0, 2.4, 13], target: [0, 1.2, 0]},
        {at: 8, position: [-2, 1.8, 9], target: [1, 1, -1], ease: 'smooth'}
      ]},
      nodes: [
        ground('snow'),
        ...[[-6, -4, 1.2], [-9, 2, 1], [-4, -12, 1.3], [5, -3, 1.1], [9, 1, .9], [7, -11, 1.2], [-12, -8, .8], [12, -7, 1], [0, -16, 1.3], [-2, -8, .7], [3, -20, 1]]
          .map(([x, z, scale], i) => ({id: 'pine-' + i, kind: 'model', model: 'pine-tree', x, z, scale})),
        {id: 'rock', kind: 'model', model: 'big-rock', x: 3, z: 2, scale: .4},
        {id: 'fox', kind: 'model', model: 'fox', action: 'walk', path: {points: [[-10, 3], [-3, 1.5], [4, 4], [10, 2]], start: 0, end: 8}},
        {id: 'snowfall', kind: 'effect', effect: 'snow', z: 0, width: 40, height: 14, count: 1200}
      ]
    })
  },
  {
    id: 'sunset-sea', title: 'Water: sunset by the sea with boats and dolphins',
    use: 'Seas, lakes, beaches, rivers, boats and anything that swims.',
    tips: [
      'A large plane with texture "water" (60-150 m) is the sea; a sand plane slightly higher (y 0.03) along the near edge is the beach.',
      'Boats drift on a slow path (1-3 m/s) with a small rotationZ track (±3 degrees) for rocking.',
      'Swimmers (dolphin, shark, whale, fish) use action "swim"; a circle or path with a y track between -0.6 and 0.4 makes them surface and dive.',
      'Sunset preset with sky true, low clouds 2-4 and bloom 0.8 gives a warm glow on the water.',
      'Keep the camera low over the beach looking out to sea; the horizon around a third from the top.'
    ],
    scene: base('Evening sail', 10, {
      lighting: {preset: 'sunset', shadows: true, fog: true}, look: {sky: true, clouds: 3, bloom: .8, ao: true},
      camera: {position: [0, 2.2, 14], target: [0, 1, -6], fov: 45, keys: [
        {at: 0, position: [-2, 2.2, 14], target: [0, 1, -6]},
        {at: 10, position: [2, 2, 13], target: [0, 1, -8], ease: 'smooth'}
      ]},
      nodes: [
        {id: 'sea', kind: 'plane', width: 150, depth: 150, z: -60, texture: 'water'},
        {id: 'beach', kind: 'plane', y: .03, z: 12, width: 60, depth: 14, texture: 'sand'},
        {id: 'palms', kind: 'model', model: 'palm-trees', x: -8, z: 10}, {id: 'palms-2', kind: 'model', model: 'palm-trees', x: 9, z: 11, rotation: 140, scale: .9},
        {id: 'rowboat', kind: 'model', model: 'rowboat', x: 4, y: .05, z: 7, rotation: 30},
        {id: 'sailboat', kind: 'model', model: 'sailboat', y: .1, path: {points: [[-25, -18], [25, -22]], start: 0, end: 10},
          tracks: {rotationZ: [{at: 0, value: -3}, {at: 2.5, value: 3, ease: 'smooth'}, {at: 5, value: -3, ease: 'smooth'}, {at: 7.5, value: 3, ease: 'smooth'}, {at: 10, value: -3, ease: 'smooth'}]}},
        ...[0, 1].map(i => ({id: 'dolphin-' + i, kind: 'model', model: 'dolphin', action: 'swim', circle: {center: [-2 + i * 3, 0, 0], radius: 3, start: 0, end: 10, turns: 1.2, startAngle: i * 140},
          tracks: {y: Array.from({length: 11}, (_, s) => ({at: s, value: (s + i) % 2 ? .35 : -.7, ease: 'smooth'}))}}))
      ]
    })
  },
  {
    id: 'campfire-night', title: 'Night: campfire under the stars',
    use: 'Night scenes, camping, stories around a fire, cosy or mysterious moods.',
    tips: [
      'Campfire = bonfire model + fire effect at y 0.2 + smoke effect at y 1.2. Fire lights the scene by itself.',
      'Night preset, sky true, clouds 0-3 so the stars show, bloom 0.6-0.9 (more turns the fire into a white blob).',
      'Seat people in a ring: benches on a circle facing the fire (rotation = atan2(fire.x - x, fire.z - z) in degrees) and each person attachTo a bench with anchor "seat".',
      'A slow camera orbit (orbit 40-90 degrees over the whole clip) around the fire feels intimate.',
      'Add one moving element (a bat circling, a dog walking) so the scene is not static.'
    ],
    scene: base('Stories by the fire', 10, {
      lighting: {preset: 'night', shadows: true, fog: true}, look: {sky: true, clouds: 1, bloom: .7, ao: true},
      camera: {position: [0, 2.6, 8], target: [0, .8, 0], fov: 45, orbit: {start: 0, end: 10, degrees: 70}},
      nodes: [
        ground('grass'),
        {id: 'logs', kind: 'model', model: 'bonfire'},
        {id: 'flames', kind: 'effect', effect: 'fire', y: .2, width: .5},
        {id: 'smoke', kind: 'effect', effect: 'smoke', y: 1.2, width: .4},
        {id: 'tent', kind: 'model', model: 'tent', x: -4, z: -4, rotation: 40},
        ...[[2.6, 1.2], [-2.4, 1.6]].flatMap(([x, z], i) => [
          {id: 'bench-' + i, kind: 'model', model: 'bench', x, z, rotation: heading([x, z], [0, 0])},
          {id: 'camper-' + i, kind: 'model', model: ['man', 'casual-woman'][i], attachTo: 'bench-' + i, anchor: 'seat', action: 'sit', actions: [{type: i ? 'clap' : 'stand_up', start: 5 + i, end: 6.5 + i}]}
        ]),
        {id: 'robot', kind: 'model', model: 'robot', x: .4, z: -2.6, rotation: heading([.4, -2.6], [0, 0]), action: 'idle', actions: [{type: 'wave', start: 2, end: 4}, {type: 'dance', start: 6, end: 9.5}]},
        ...[[-8, -9], [7, -8], [10, 2], [-10, 3], [0, -12]].map(([x, z], i) => ({id: 'pine-' + i, kind: 'model', model: 'pine-tree', x, z, scale: .9 + (i % 3) * .15})),
        {id: 'bat', kind: 'model', model: 'bat', action: 'fly', circle: {center: [0, 5, -2], radius: 4, start: 0, end: 10, turns: 2}}
      ]
    })
  },
  {
    id: 'cartoon-style', title: 'Cartoon style: bright and playful',
    use: 'Children\'s stories, playful or funny scenes, mascots, anything that should look like a cartoon.',
    tips: [
      'look style "toon" gives flat stepped shading; pair it with bright day light, sky true, clouds 3-5 and bloom 0.4.',
      'Use saturated colours and expressive actions: dance, jump, clap, thumbs_up, yes, no.',
      'Sparkles (effect "sparkles", optional color) mark magic or celebration moments.',
      'Bouncy motion: a y track that rises and falls with "ease":"smooth" every 0.4-0.6 s.'
    ],
    scene: base('Party at the cottage', 8, {
      lighting: {preset: 'day', shadows: true, fog: true}, look: {sky: true, clouds: 4, bloom: .4, ao: true, style: 'toon'},
      camera: {position: [-2, 2.2, 8], target: [0, .8, 0], fov: 42, keys: [
        {at: 0, position: [-2.5, 2.4, 8.5], target: [0, .8, 0]},
        {at: 8, position: [2.5, 2, 7], target: [0, .8, 0], ease: 'smooth'}
      ]},
      nodes: [
        ground('grass'),
        {id: 'cottage', kind: 'model', model: 'fantasy-house', z: -7},
        {id: 'flowers', kind: 'model', model: 'flowers', x: -2.5, z: 2}, {id: 'flowers-2', kind: 'model', model: 'flowers', x: 3, z: 2.5}, {id: 'bush', kind: 'model', model: 'bush', x: -4.5, z: -3},
        {id: 'robot', kind: 'model', model: 'robot', x: -1.5, z: 0, rotation: 15, action: 'dance', actions: [{type: 'thumbs_up', start: 5.5, end: 7}]},
        {id: 'chicken', kind: 'model', model: 'chicken', x: 1.5, z: 1, rotation: -20, action: 'dance'},
        {id: 'cat', kind: 'model', model: 'cat', x: 3.5, z: -.5, rotation: -40, action: 'idle', tracks: {y: Array.from({length: 17}, (_, s) => ({at: s * .5, value: s % 2 ? .6 : 0, ease: 'smooth'}))}},
        {id: 'pigeon', kind: 'model', model: 'pigeon', x: -3.5, z: 2, rotation: 30, action: 'peck'},
        {id: 'sparkles', kind: 'effect', effect: 'sparkles', y: 2, z: 0, width: 3.5, count: 320, color: '#ffd84a', start: 3, end: 8}
      ]
    })
  },
  {
    id: 'explainer-2d', title: '2D explainer: title, steps and a moving highlight',
    use: 'Diagrams, how-it-works explanations, steps, timelines, simple infographics (2D).',
    tips: [
      'Use dimension "2d". Layout: title top-left (text height 34-40), supporting line beneath, content in the middle third, footnote at the bottom.',
      'Reveal items in sequence with opacity tracks (0 to 1 over 0.4 s) staggered 0.5-0.8 s apart; slide them a little with x or y tracks at the same time.',
      'A moving highlight (circle) travelling along a connecting line guides the eye; ease "smooth".',
      'Keep 3-5 colours: one background, one ink, one accent, one muted.'
    ],
    scene: {version: 1, title: 'How an idea becomes a film', dimension: '2d', width: 960, height: 540, fps: 30, seconds: 8, background: '#f5f1e8', nodes: [
      {id: 'eyebrow', kind: 'text', x: 70, y: 70, height: 16, label: 'HADRON  /  HOW IT WORKS', color: '#7a8b8f', tracks: {opacity: [{at: 0, value: 0}, {at: .5, value: 1}]}},
      {id: 'title', kind: 'text', x: 70, y: 122, height: 38, label: 'From idea to animation', color: '#1f3a40', tracks: {opacity: [{at: 0, value: 0}, {at: .3, value: 0}, {at: .9, value: 1}], y: [{at: .3, value: 140}, {at: .9, value: 122, ease: 'smooth'}]}},
      {id: 'line', kind: 'rect', x: 180, y: 318, width: 600, height: 4, color: '#cdd8d6', tracks: {opacity: [{at: 0, value: 0}, {at: 1, value: 0}, {at: 1.5, value: 1}]}},
      ...['Describe', 'Preview', 'Refine', 'Export'].flatMap((label, i) => {
        const x = 180 + i * 200, at = 1.4 + i * .6;
        return [
          {id: `card-${i}`, kind: 'rect', x: x - 80, y: 250, width: 160, height: 140, color: '#ffffff', tracks: {opacity: [{at: 0, value: 0}, {at, value: 0}, {at: at + .4, value: 1}], y: [{at, value: 270}, {at: at + .4, value: 250, ease: 'smooth'}]}},
          {id: `num-${i}`, kind: 'text', x: x - 62, y: 284, height: 15, label: `0${i + 1}`, color: '#93a3a4', tracks: {opacity: [{at: 0, value: 0}, {at: at + .2, value: 0}, {at: at + .5, value: 1}]}},
          {id: `label-${i}`, kind: 'text', x: x - 62, y: 366, height: 22, label, color: '#1f3a40', tracks: {opacity: [{at: 0, value: 0}, {at: at + .2, value: 0}, {at: at + .5, value: 1}]}}
        ];
      }),
      {id: 'highlight', kind: 'circle', x: 180, y: 320, width: 30, color: '#e2774f', tracks: {opacity: [{at: 0, value: 0}, {at: 3.6, value: 0}, {at: 3.9, value: 1}], x: [{at: 3.9, value: 180}, {at: 7.4, value: 780, ease: 'smooth'}]}},
      {id: 'footnote', kind: 'text', x: 70, y: 480, height: 15, label: 'Every version is saved. Change anything by asking.', color: '#7a8b8f', tracks: {opacity: [{at: 0, value: 0}, {at: 6, value: 0}, {at: 6.6, value: 1}]}}
    ]}
  }
];

/** Scene JSON with one object per line: compact, but each line is a readable unit for document_read. */
function sceneText(scene) {
  const {nodes, ...rest} = scene;
  const head = Object.entries(rest).map(([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)},`);
  return ['{', ...head, '  "nodes": [', nodes.map(node => '    ' + JSON.stringify(node)).join(',\n'), '  ]', '}'].join('\n');
}
/** The searchable cookbook attached to animation requests. */
export function skillsDocument() {
  const lines = ['# Hadron animation skills', '',
    'Recipes for good-looking animations. Each skill has when to use it, how to do it well, and a complete example scene that is validated and renders well. For a new animation or a big change: read the index, read the one or two closest skills with document_read, then adapt the example (keep what works, change subjects, places, colours and timing to the request). Combine ideas from several skills when needed. Model and action names in the examples are exact.', '',
    '## Index'];
  SKILLS.forEach((skill, i) => lines.push(`${i + 1}. ${skill.id}: ${skill.title}. Use for: ${skill.use}`));
  SKILLS.forEach((skill, i) => {
    lines.push('', `## Skill ${i + 1}: ${skill.title} (${skill.id})`, `Use for: ${skill.use}`, 'How:', ...skill.tips.map(tip => '- ' + tip), 'Example scene:', '```json', sceneText(skill.scene), '```');
  });
  return lines.join('\n') + '\n';
}
