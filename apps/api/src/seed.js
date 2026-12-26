import mongoose from 'mongoose';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import User from './models/User.js';
import Trail from './models/Trail.js';
import Review from './models/Review.js';
import TrailReport from './models/TrailReport.js';
import Place from './models/Place.js';
import { haversineKm } from '@trail-atlas/shared';
import { recalculateTrailRating } from './services/trail.service.js';

const image = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1600&q=80`;

const AUTHOR_EMAIL = 'demo@trailatlas.app';
const AUTHOR_PASSWORD = 'demo12345';

const TRAILS = [
  {
    name: 'Everest Base Camp Trek',
    slug: 'everest-base-camp-trek',
    summary: 'The classic Khumbu journey to the foot of the world’s highest peak through Sherpa villages and glacier valleys.',
    region: 'Khumbu',
    difficulty: 'hard',
    distanceKm: 130,
    elevationGainM: 4200,
    maxAltitudeM: 5644,
    estimatedDurationMinutes: 12 * 24 * 60,
    routeType: 'out-and-back',
    bestSeason: 'March–May, October–November',
    permits: 'Sagarmatha National Park permit and Khumbu Pasanglhamu rural municipality fee.',
    gettingThere: 'Fly to Lukla from Kathmandu, then trek north through Phakding and Namche Bazaar.',
    safetyNotes: 'Acclimatise properly at Namche and Dingboche. Carry cash, water purification, and insurance covering high-altitude evacuation.',
    highlights: ['Namche Bazaar', 'Tengboche Monastery', 'Kala Patthar sunrise', 'Khumbu Glacier'],
    tags: ['everest', 'teahouse', 'high-altitude', 'classic'],
    featured: true,
    photos: [image('photo-1506905925346-21bda4d32df4'), image('photo-1464822759023-fed622ff2c3b')],
    coordinates: [
      { latitude: 27.6875, longitude: 86.7313, elevation: 2840 },
      { latitude: 27.8063, longitude: 86.7141, elevation: 3440 },
      { latitude: 27.8358, longitude: 86.7647, elevation: 3867 },
      { latitude: 27.9944, longitude: 86.8299, elevation: 5364 },
    ],
  },
  {
    name: 'Annapurna Base Camp Trek',
    slug: 'annapurna-base-camp-trek',
    summary: 'Walk into the Annapurna Sanctuary through rhododendron forests, terraced villages, and a dramatic mountain amphitheatre.',
    region: 'Annapurna',
    difficulty: 'moderate',
    distanceKm: 103,
    elevationGainM: 3100,
    maxAltitudeM: 4130,
    estimatedDurationMinutes: 10 * 24 * 60,
    routeType: 'out-and-back',
    bestSeason: 'February–May, September–December',
    permits: 'Annapurna Conservation Area permit and TIMS card.',
    gettingThere: 'Drive or fly to Pokhara, then take a jeep to Nayapul or Jhinu Danda.',
    safetyNotes: 'Stone staircases are steep and slippery after rain. Book teahouses in advance during peak season.',
    highlights: ['Poon Hill extension', 'Jhinu hot springs', 'Machapuchare views', 'Annapurna Sanctuary'],
    tags: ['annapurna', 'teahouse', 'sunrise', 'family'],
    featured: true,
    photos: [image('photo-1501785888041-af3ef285b470'), image('photo-1469474968028-56623f02e42e')],
    coordinates: [
      { latitude: 28.3767, longitude: 83.8074, elevation: 1940 },
      { latitude: 28.4180, longitude: 83.8200, elevation: 2170 },
      { latitude: 28.4700, longitude: 83.8650, elevation: 2670 },
      { latitude: 28.5300, longitude: 83.8780, elevation: 4130 },
    ],
  },
  {
    name: 'Langtang Valley Trek',
    slug: 'langtang-valley-trek',
    summary: 'A rewarding valley trek close to Kathmandu with glaciers, yak pastures, and warm Tamang hospitality.',
    region: 'Langtang',
    difficulty: 'moderate',
    distanceKm: 77,
    elevationGainM: 2400,
    maxAltitudeM: 3870,
    estimatedDurationMinutes: 7 * 24 * 60,
    routeType: 'out-and-back',
    bestSeason: 'March–May, October–December',
    permits: 'Langtang National Park permit and TIMS card.',
    gettingThere: 'Drive from Kathmandu to Syabrubesi, then trek up the valley to Kyanjin Gompa.',
    safetyNotes: 'Check road conditions after monsoon. Roads beyond Syabrubesi can be rough.',
    highlights: ['Kyanjin Gompa', 'Langtang Lirung views', 'Cheese factory', 'Tamang villages'],
    tags: ['langtang', 'glacier', 'culture', 'teahouse'],
    featured: true,
    photos: [image('photo-1470071459604-3b5ec3a7fe05'), image('photo-1441974231531-c6227db76b6e')],
    coordinates: [
      { latitude: 28.1667, longitude: 85.3333, elevation: 1550 },
      { latitude: 28.2130, longitude: 85.6170, elevation: 3430 },
      { latitude: 28.2400, longitude: 85.6700, elevation: 3870 },
    ],
  },
  {
    name: 'Ghorepani Poon Hill Trek',
    slug: 'ghorepani-poon-hill-trek',
    summary: 'A short, scenic loop with one of the most famous sunrise panoramas in the Himalayas.',
    region: 'Annapurna',
    difficulty: 'easy',
    distanceKm: 39,
    elevationGainM: 1600,
    maxAltitudeM: 3210,
    estimatedDurationMinutes: 4 * 24 * 60,
    routeType: 'loop',
    bestSeason: 'All year, best October–April',
    permits: 'Annapurna Conservation Area permit and TIMS card.',
    gettingThere: 'Take a jeep from Pokhara to Nayapul or Birethanti to begin the loop.',
    safetyNotes: 'Popular and busy in autumn. Start the Poon Hill climb before dawn and carry a headlamp.',
    highlights: ['Poon Hill sunrise', 'Rhododendron forests', 'Gurung villages', 'Dhaulagiri panorama'],
    tags: ['poonhill', 'sunrise', 'short-trek', 'family'],
    featured: true,
    photos: [image('photo-1454496522488-7a8e488e8606'), image('photo-1519681393784-d120267933ba')],
    coordinates: [
      { latitude: 28.3500, longitude: 83.8000, elevation: 1070 },
      { latitude: 28.4000, longitude: 83.7000, elevation: 2870 },
      { latitude: 28.4118, longitude: 83.6877, elevation: 3210 },
      { latitude: 28.3800, longitude: 83.7900, elevation: 1780 },
    ],
  },
  {
    name: 'Mardi Himal Trek',
    slug: 'mardi-himal-trek',
    summary: 'A quieter ridge walk with close-up views of Machapuchare, Mardi Himal, and the Annapurna range.',
    region: 'Annapurna',
    difficulty: 'moderate',
    distanceKm: 45,
    elevationGainM: 2300,
    maxAltitudeM: 4500,
    estimatedDurationMinutes: 5 * 24 * 60,
    routeType: 'out-and-back',
    bestSeason: 'March–May, October–December',
    permits: 'Annapurna Conservation Area permit and TIMS card.',
    gettingThere: 'Drive to Kande from Pokhara and climb through Australian Camp and Forest Camp.',
    safetyNotes: 'The upper ridge is exposed to wind and sudden weather changes. Bring warm layers.',
    highlights: ['Mardi Himal Base Camp', 'Machapuchare close-up', 'Forest Camp', 'Low Camp ridge'],
    tags: ['mardi', 'ridge', 'short-trek', 'views'],
    featured: false,
    photos: [image('photo-1483728642387-6c3bdd6c93e5'), image('photo-1551632811-561732d1e306')],
    coordinates: [
      { latitude: 28.3833, longitude: 83.8167, elevation: 1770 },
      { latitude: 28.4300, longitude: 83.8500, elevation: 3050 },
      { latitude: 28.4667, longitude: 83.8667, elevation: 3580 },
      { latitude: 28.4900, longitude: 83.8800, elevation: 4500 },
    ],
  },
  {
    name: 'Manaslu Circuit Trek',
    slug: 'manaslu-circuit-trek',
    summary: 'A remote and dramatic circuit around the world’s eighth-highest mountain, crossing the high Larkya La pass.',
    region: 'Manaslu',
    difficulty: 'hard',
    distanceKm: 177,
    elevationGainM: 5600,
    maxAltitudeM: 5106,
    estimatedDurationMinutes: 14 * 24 * 60,
    routeType: 'loop',
    bestSeason: 'March–May, September–November',
    permits: 'Restricted area permit, Manaslu Conservation Area permit, and TIMS card.',
    gettingThere: 'Drive to Soti Khola via Arughat from Kathmandu or Pokhara.',
    safetyNotes: 'Restricted-area trekking requires a licensed guide and a minimum of two trekkers. Expect snow at Larkya La.',
    highlights: ['Larkya La pass', 'Birendra Lake', 'Tsum Valley detour', 'Remote villages'],
    tags: ['manaslu', 'circuit', 'restricted', 'pass'],
    featured: true,
    photos: [image('photo-1533240332313-0db49b459ad6'), image('photo-1521295121783-8a321d551ad2')],
    coordinates: [
      { latitude: 27.9000, longitude: 84.8000, elevation: 700 },
      { latitude: 28.5500, longitude: 84.5500, elevation: 3590 },
      { latitude: 28.6500, longitude: 84.4000, elevation: 5106 },
      { latitude: 28.3800, longitude: 84.1200, elevation: 1400 },
    ],
  },
  {
    name: 'Upper Mustang Trek',
    slug: 'upper-mustang-trek',
    summary: 'Travel into the trans-Himalayan kingdom of Lo, with ochre cliffs, cave monasteries, and Tibetan-influenced culture.',
    region: 'Mustang',
    difficulty: 'hard',
    distanceKm: 140,
    elevationGainM: 3400,
    maxAltitudeM: 3840,
    estimatedDurationMinutes: 12 * 24 * 60,
    routeType: 'point-to-point',
    bestSeason: 'May–October',
    permits: 'Restricted area permit for Upper Mustang and Annapurna Conservation Area permit.',
    gettingThere: 'Fly or drive to Jomsom, then continue by jeep or on foot toward Kagbeni and Lo Manthang.',
    safetyNotes: 'High winds in the afternoon are common. Restricted-area rules require a registered guide.',
    highlights: ['Lo Manthang', 'Chhoser caves', 'Kagbeni', 'Tiji festival timing'],
    tags: ['mustang', 'desert', 'restricted', 'culture'],
    featured: false,
    photos: [image('photo-1544735716-392fe2489ffa'), image('photo-1506905925346-21bda4d32df4')],
    coordinates: [
      { latitude: 28.7800, longitude: 83.7300, elevation: 2720 },
      { latitude: 29.0000, longitude: 83.8500, elevation: 3050 },
      { latitude: 29.1833, longitude: 83.9667, elevation: 3840 },
    ],
  },
  {
    name: 'Gokyo Lakes Trek',
    slug: 'gokyo-lakes-trek',
    summary: 'A spectacular alternative to Everest Base Camp featuring turquoise glacial lakes and the Gokyo Ri viewpoint.',
    region: 'Khumbu',
    difficulty: 'hard',
    distanceKm: 92,
    elevationGainM: 3600,
    maxAltitudeM: 5357,
    estimatedDurationMinutes: 9 * 24 * 60,
    routeType: 'out-and-back',
    bestSeason: 'March–May, October–November',
    permits: 'Sagarmatha National Park permit and Khumbu Pasanglhamu rural municipality fee.',
    gettingThere: 'Fly to Lukla, trek to Namche Bazaar, then branch west along the Dudh Koshi valley.',
    safetyNotes: 'The Cho La pass connection to EBC requires previous trekking experience.',
    highlights: ['Gokyo Ri sunrise', 'Gokyo lakes', 'Ngozumpa Glacier', 'Cho La pass'],
    tags: ['gokyo', 'glacier', 'lakes', 'high-altitude'],
    featured: false,
    photos: [image('photo-1464278533981-50106e6176b1'), image('photo-1464822759023-fed622ff2c3b')],
    coordinates: [
      { latitude: 27.6875, longitude: 86.7313, elevation: 2840 },
      { latitude: 27.8063, longitude: 86.7141, elevation: 3440 },
      { latitude: 27.9100, longitude: 86.7000, elevation: 4750 },
      { latitude: 27.9530, longitude: 86.6940, elevation: 4790 },
    ],
  },
  {
    name: 'Helambu Trek',
    slug: 'helambu-trek',
    summary: 'A gentle, less-crowded trek through Sherpa and Hyolmo villages just north of Kathmandu.',
    region: 'Helambu',
    difficulty: 'easy',
    distanceKm: 72,
    elevationGainM: 2100,
    maxAltitudeM: 3650,
    estimatedDurationMinutes: 6 * 24 * 60,
    routeType: 'point-to-point',
    bestSeason: 'September–May',
    permits: 'Langtang National Park permit and TIMS card.',
    gettingThere: 'Drive from Kathmandu to Sundarijal and trek north toward Chisapani and Melamchi.',
    safetyNotes: 'Some sections are easy to lose after snowfall. Ask locally about trail conditions.',
    highlights: ['Chisapani ridge', 'Tharepati', 'Hyolmo culture', 'Melamchi valley'],
    tags: ['helambu', 'easy', 'culture', 'village'],
    featured: false,
    photos: [image('photo-1441974231531-c6227db76b6e'), image('photo-1470071459604-3b5ec3a7fe05')],
    coordinates: [
      { latitude: 27.7800, longitude: 85.4300, elevation: 1400 },
      { latitude: 27.9000, longitude: 85.4800, elevation: 2215 },
      { latitude: 28.0000, longitude: 85.5000, elevation: 3590 },
    ],
  },
  {
    name: 'Chisapani Nagarkot Hike',
    slug: 'chisapani-nagarkot-hike',
    summary: 'A relaxed weekend ridge walk through forests and terraced hills with Himalayan sunrise views from Nagarkot.',
    region: 'Kathmandu Valley',
    difficulty: 'easy',
    distanceKm: 22,
    elevationGainM: 900,
    maxAltitudeM: 2175,
    estimatedDurationMinutes: 2 * 24 * 60,
    routeType: 'point-to-point',
    bestSeason: 'All year',
    permits: 'Shivapuri Nagarjun National Park entry fee.',
    gettingThere: 'Take a taxi to Sundarijal, hike to Chisapani, then continue to Nagarkot.',
    safetyNotes: 'Carry a light jacket for the evening. Trails are well marked but muddy in monsoon.',
    highlights: ['Nagarkot sunrise', 'Sundarijal waterfall', 'Chisapani village', 'Forest ridge'],
    tags: ['weekend', 'sunrise', 'easy', 'kathmandu'],
    featured: false,
    photos: [image('photo-1470071459604-3b5ec3a7fe05'), image('photo-1441974231531-c6227db76b6e')],
    coordinates: [
      { latitude: 27.7667, longitude: 85.4167, elevation: 1380 },
      { latitude: 27.8500, longitude: 85.4500, elevation: 2165 },
      { latitude: 27.7154, longitude: 85.5200, elevation: 2175 },
    ],
  },
  {
    name: 'Chandragiri Hill Hike',
    slug: 'chandragiri-hill-hike',
    summary: 'A short forest climb southwest of Kathmandu rewarded with valley views and a temple at the summit.',
    region: 'Kathmandu Valley',
    difficulty: 'easy',
    distanceKm: 8.5,
    elevationGainM: 650,
    maxAltitudeM: 2551,
    estimatedDurationMinutes: 4 * 60,
    routeType: 'out-and-back',
    bestSeason: 'All year, clearest in autumn and winter',
    permits: 'No permit required.',
    gettingThere: 'Take a bus or taxi to Thankot, then walk or use the cable car to the summit.',
    safetyNotes: 'The stone staircase is steep in places. Start early to avoid the afternoon haze.',
    highlights: ['Bhaleshwor Mahadev temple', 'Kathmandu Valley views', 'Cable car option', 'Sunset'],
    tags: ['day-hike', 'easy', 'kathmandu', 'temple'],
    featured: false,
    photos: [image('photo-1551632811-561732d1e306'), image('photo-1501785888041-af3ef285b470')],
    coordinates: [
      { latitude: 27.6667, longitude: 85.2333, elevation: 1500 },
      { latitude: 27.6800, longitude: 85.2800, elevation: 2551 },
    ],
  },
  {
    name: 'Shivapuri Peak Hike',
    slug: 'shivapuri-peak-hike',
    summary: 'A lush half-day hike to the second-highest hill in the Kathmandu Valley through protected forest.',
    region: 'Kathmandu Valley',
    difficulty: 'moderate',
    distanceKm: 14,
    elevationGainM: 1100,
    maxAltitudeM: 2732,
    estimatedDurationMinutes: 7 * 60,
    routeType: 'out-and-back',
    bestSeason: 'September–May',
    permits: 'Shivapuri Nagarjun National Park entry fee.',
    gettingThere: 'Take a bus to Budhanilkantha and walk to the park gate.',
    safetyNotes: 'Leeches are common during monsoon. Stay on marked trails and carry water.',
    highlights: ['Shivapuri peak', 'Baghdwar springs', 'Dense forest', 'Kathmandu skyline'],
    tags: ['day-hike', 'forest', 'kathmandu', 'nature'],
    featured: true,
    photos: [image('photo-1441974231531-c6227db76b6e'), image('photo-1521295121783-8a321d551ad2')],
    coordinates: [
      { latitude: 27.7833, longitude: 85.3667, elevation: 1500 },
      { latitude: 27.8000, longitude: 85.3500, elevation: 2100 },
      { latitude: 27.8150, longitude: 85.3400, elevation: 2732 },
    ],
  },
  {
    name: 'Phulchowki Hill Hike',
    slug: 'phulchowki-hill-hike',
    summary: 'Climb the highest hill on the Kathmandu Valley rim through cloud forest, past rhododendrons and prayer flags to a birdwatcher’s paradise.',
    region: 'Kathmandu Valley',
    difficulty: 'hard',
    distanceKm: 14,
    elevationGainM: 1100,
    maxAltitudeM: 2782,
    estimatedDurationMinutes: 7 * 60,
    routeType: 'out-and-back',
    bestSeason: 'March–May, September–November',
    permits: 'No permit found; the army post at the summit records visitor details.',
    gettingThere: 'Take a local bus or taxi from Lagankhel to Godawari, then walk past the botanical garden gate to the trailhead.',
    safetyNotes: 'The trail follows a steady jeep track shared with occasional vehicles. Start early, carry water and rain layers, and expect leeches in monsoon.',
    highlights: ['Phulchowki Mai temple', 'Rhododendron forest', 'Himalayan birdwatching', 'Valley-wide summit views'],
    tags: ['day-hike', 'kathmandu', 'birding', 'forest', 'challenge'],
    featured: false,
    photos: [image('photo-1441974231531-c6227db76b6e'), image('photo-1464822759023-fed622ff2c3b')],
    coordinates: [
      { latitude: 27.5895, longitude: 85.3830, elevation: 1510 },
      { latitude: 27.5840, longitude: 85.3900, elevation: 2050 },
      { latitude: 27.5770, longitude: 85.3970, elevation: 2782 },
    ],
  },
  {
    name: 'Champadevi Hill Hike',
    slug: 'champadevi-hill-hike',
    summary: 'A punchy forest climb from Pharping or Hattiban to a prayer-flag summit with sweeping views over Kathmandu, Lalitpur, and the Himalaya.',
    region: 'Kathmandu Valley',
    difficulty: 'moderate',
    distanceKm: 10,
    elevationGainM: 600,
    maxAltitudeM: 2285,
    estimatedDurationMinutes: 5 * 60,
    routeType: 'out-and-back',
    bestSeason: 'All year, best on clear autumn and winter mornings',
    permits: 'No permit required.',
    gettingThere: 'Take a bus toward Dakshinkali and get off at Hattiban or Pharping, then follow the signed trail uphill.',
    safetyNotes: 'The final section is steep and rocky. Carry water, wear grippy shoes, and avoid the exposed ridge in thunderstorms.',
    highlights: ['Champadevi summit', 'Prayer flag ridge', 'Pharping monasteries', 'Valley and Himalayan panorama'],
    tags: ['day-hike', 'kathmandu', 'sunrise', 'forest', 'viewpoint'],
    featured: false,
    photos: [image('photo-1469474968028-56623f02e42e'), image('photo-1501785888041-af3ef285b470')],
    coordinates: [
      { latitude: 27.5880, longitude: 85.2710, elevation: 1600 },
      { latitude: 27.5780, longitude: 85.2520, elevation: 1740 },
      { latitude: 27.5610, longitude: 85.2350, elevation: 2285 },
    ],
  },
  {
    name: 'Jamacho Gumba Hike',
    slug: 'jamacho-gumba-hike',
    summary: 'A shady half-day climb through Nagarjun Forest Reserve to a hilltop stupa, monastery, and one of the closest big views to Kathmandu city.',
    region: 'Kathmandu Valley',
    difficulty: 'easy',
    distanceKm: 9,
    elevationGainM: 600,
    maxAltitudeM: 2128,
    estimatedDurationMinutes: 5 * 60,
    routeType: 'out-and-back',
    bestSeason: 'All year',
    permits: 'Shivapuri Nagarjun National Park entry fee at the Phulbari gate.',
    gettingThere: 'Take a taxi or bus to Phulbari gate on the Balaju–Kakani road and register at the park counter.',
    safetyNotes: 'Stay on the marked stone path, keep food secured from monkeys, and carry water for the steady climb.',
    highlights: ['Jamacho stupa', 'Nagarjun forest', 'Deer and birdlife', 'Kathmandu skyline'],
    tags: ['half-day', 'kathmandu', 'forest', 'family', 'stupa'],
    featured: false,
    photos: [image('photo-1470071459604-3b5ec3a7fe05'), image('photo-1521295121783-8a321d551ad2')],
    coordinates: [
      { latitude: 27.7390, longitude: 85.3020, elevation: 1520 },
      { latitude: 27.7460, longitude: 85.2940, elevation: 1820 },
      { latitude: 27.7530, longitude: 85.2860, elevation: 2128 },
    ],
  },
  {
    name: 'Nagarkot to Changunarayan Hike',
    slug: 'nagarkot-changunarayan-hike',
    summary: 'The classic ridge walk from Nagarkot’s sunrise hilltown down through pine woods, terraced farms, and villages to UNESCO-listed Changunarayan temple.',
    region: 'Kathmandu Valley',
    difficulty: 'easy',
    distanceKm: 10,
    elevationGainM: 180,
    maxAltitudeM: 2175,
    estimatedDurationMinutes: 4 * 60 + 30,
    routeType: 'point-to-point',
    bestSeason: 'October–April',
    permits: 'Changunarayan temple entry fee applies at the temple gate.',
    gettingThere: 'Take a bus to Nagarkot for sunrise, walk downhill to Changunarayan, then catch a local bus from Changunarayan to Bhaktapur or Kathmandu.',
    safetyNotes: 'Mostly downhill on uneven stone steps. Start early for clear Himalayan views and carry cash for village tea stops.',
    highlights: ['Nagarkot sunrise', 'Changunarayan temple', 'Terraced farmland', 'Village tea stops'],
    tags: ['half-day', 'kathmandu', 'heritage', 'sunrise', 'village'],
    featured: true,
    photos: [image('photo-1501785888041-af3ef285b470'), image('photo-1469474968028-56623f02e42e')],
    coordinates: [
      { latitude: 27.7154, longitude: 85.5208, elevation: 2175 },
      { latitude: 27.7160, longitude: 85.4780, elevation: 1900 },
      { latitude: 27.7165, longitude: 85.4275, elevation: 1541 },
    ],
  },
  {
    name: 'Dhulikhel to Namobuddha Hike',
    slug: 'dhulikhel-namobuddha-hike',
    summary: 'A gentle ridge-and-village walk between Dhulikhel and the hilltop Namobuddha monastery, with wide views, farmland, and peaceful stupas.',
    region: 'Kathmandu Valley',
    difficulty: 'easy',
    distanceKm: 10,
    elevationGainM: 320,
    maxAltitudeM: 1750,
    estimatedDurationMinutes: 4 * 60,
    routeType: 'point-to-point',
    bestSeason: 'All year',
    permits: 'No permit required.',
    gettingThere: 'Take a bus from Kathmandu to Dhulikhel, walk through the old town and terraced hills to Namobuddha, then return by local bus or taxi.',
    safetyNotes: 'Some sections follow quiet roads and village paths. Carry sun protection and confirm the last bus back from Namobuddha.',
    highlights: ['Namobuddha stupa', 'Dhulikhel old town', 'Terraced hillsides', 'Mountain views'],
    tags: ['half-day', 'kathmandu', 'pilgrimage', 'village', 'gentle'],
    featured: false,
    photos: [image('photo-1521295121783-8a321d551ad2'), image('photo-1470071459604-3b5ec3a7fe05')],
    coordinates: [
      { latitude: 27.6250, longitude: 85.5450, elevation: 1550 },
      { latitude: 27.6170, longitude: 85.5750, elevation: 1660 },
      { latitude: 27.6130, longitude: 85.6060, elevation: 1750 },
    ],
  },
  {
    name: 'Nagi Gumba Hike',
    slug: 'nagi-gumba-hike',
    summary: 'A short, soulful climb from Budhanilkantha to the quiet Nagi Gumba nunnery tucked into the forest above the valley.',
    region: 'Kathmandu Valley',
    difficulty: 'easy',
    distanceKm: 7,
    elevationGainM: 430,
    maxAltitudeM: 1800,
    estimatedDurationMinutes: 3 * 60 + 30,
    routeType: 'out-and-back',
    bestSeason: 'All year',
    permits: 'Shivapuri Nagarjun National Park entry fee may apply near the trailhead.',
    gettingThere: 'Take a bus or taxi to Budhanilkantha, then follow the road and forest trail uphill past the army checkpoint.',
    safetyNotes: 'Dress modestly at the nunnery and keep noise low. The climb is steady but short; carry a little water and cash for tea.',
    highlights: ['Nagi Gumba nunnery', 'Forest prayer flags', 'Valley viewpoints', 'Quiet half-day escape'],
    tags: ['half-day', 'kathmandu', 'monastery', 'forest', 'peaceful'],
    featured: false,
    photos: [image('photo-1441974231531-c6227db76b6e'), image('photo-1470071459604-3b5ec3a7fe05')],
    coordinates: [
      { latitude: 27.7710, longitude: 85.3620, elevation: 1400 },
      { latitude: 27.7790, longitude: 85.3690, elevation: 1680 },
      { latitude: 27.7840, longitude: 85.3730, elevation: 1800 },
    ],
  },
  {
    name: 'Tarebhir Viewpoint Hike',
    slug: 'tarebhir-viewpoint-hike',
    summary: 'A quick city-escape climb above Gokarna to a cliff-edge viewpoint and tiny monastery — perfect for a spontaneous afternoon adventure.',
    region: 'Kathmandu Valley',
    difficulty: 'easy',
    distanceKm: 5,
    elevationGainM: 280,
    maxAltitudeM: 1500,
    estimatedDurationMinutes: 2 * 60 + 30,
    routeType: 'out-and-back',
    bestSeason: 'All year',
    permits: 'No permit required.',
    gettingThere: 'Take a taxi or bus to Gokarna, then walk toward the forest and follow the trail signs uphill to Tarebhir.',
    safetyNotes: 'Watch your step near the cliff edge and avoid the viewpoint during lightning or high wind. Carry water as there are few shops.',
    highlights: ['Tarebhir viewpoint', 'Cliff-edge prayer flags', 'Small hilltop monastery', 'Short forest escape'],
    tags: ['short', 'kathmandu', 'viewpoint', 'forest', 'afternoon'],
    featured: false,
    photos: [image('photo-1501785888041-af3ef285b470'), image('photo-1469474968028-56623f02e42e')],
    coordinates: [
      { latitude: 27.7310, longitude: 85.3890, elevation: 1350 },
      { latitude: 27.7290, longitude: 85.3960, elevation: 1440 },
      { latitude: 27.7280, longitude: 85.4020, elevation: 1500 },
    ],
  },
  {
    name: 'Nagarkot to Dhulikhel Ridge Walk',
    slug: 'nagarkot-dhulikhel-hike',
    summary: 'A full-day ridge traverse linking two hill towns through forests, farmlands, and traditional villages with Himalayan views almost the whole way.',
    region: 'Kathmandu Valley',
    difficulty: 'moderate',
    distanceKm: 16,
    elevationGainM: 320,
    maxAltitudeM: 2175,
    estimatedDurationMinutes: 6 * 60,
    routeType: 'point-to-point',
    bestSeason: 'October–April',
    permits: 'No permit required.',
    gettingThere: 'Take a bus to Nagarkot, walk the ridge trail via Nala to Dhulikhel, and return to Kathmandu by bus from Dhulikhel.',
    safetyNotes: 'Long day with several road crossings and exposed sections. Start early, carry two litres of water, and keep a headlamp for delays.',
    highlights: ['Nagarkot ridge', 'Nala village', 'Dhulikhel views', 'Terraced hillsides'],
    tags: ['full-day', 'kathmandu', 'ridge', 'village', 'hike'],
    featured: false,
    photos: [image('photo-1464822759023-fed622ff2c3b'), image('photo-1469474968028-56623f02e42e')],
    coordinates: [
      { latitude: 27.7154, longitude: 85.5208, elevation: 2175 },
      { latitude: 27.6800, longitude: 85.5600, elevation: 1800 },
      { latitude: 27.6250, longitude: 85.5450, elevation: 1550 },
    ],
  },
];

const SEED_FEATURES = {
  'everest-base-camp-trek': ['teahouses', 'viewpoints', 'camping'],
  'annapurna-base-camp-trek': ['teahouses', 'viewpoints', 'forests', 'camping'],
  'langtang-valley-trek': ['teahouses', 'viewpoints', 'camping'],
  'ghorepani-poon-hill-trek': ['teahouses', 'viewpoints', 'forests', 'kid-friendly'],
  'mardi-himal-trek': ['teahouses', 'viewpoints', 'forests', 'camping'],
  'manaslu-circuit-trek': ['teahouses', 'viewpoints', 'camping', 'rivers'],
  'upper-mustang-trek': ['historic', 'viewpoints', 'teahouses', 'camping'],
  'gokyo-lakes-trek': ['lakes', 'viewpoints', 'teahouses', 'camping'],
  'helambu-trek': ['teahouses', 'forests', 'historic', 'viewpoints'],
  'chisapani-nagarkot-hike': ['forests', 'viewpoints', 'kid-friendly', 'dog-friendly'],
  'chandragiri-hill-hike': ['historic', 'viewpoints', 'forests', 'kid-friendly', 'dog-friendly'],
  'shivapuri-peak-hike': ['forests', 'wildlife', 'viewpoints', 'dog-friendly'],
  'phulchowki-hill-hike': ['viewpoints', 'forests', 'wildlife', 'historic'],
  'champadevi-hill-hike': ['viewpoints', 'forests', 'historic', 'wildlife'],
  'jamacho-gumba-hike': ['viewpoints', 'forests', 'wildlife', 'historic', 'kid-friendly'],
  'nagarkot-changunarayan-hike': ['viewpoints', 'historic', 'teahouses', 'kid-friendly', 'dog-friendly'],
  'dhulikhel-namobuddha-hike': ['viewpoints', 'historic', 'teahouses', 'kid-friendly'],
  'nagi-gumba-hike': ['viewpoints', 'forests', 'historic', 'wildlife'],
  'tarebhir-viewpoint-hike': ['viewpoints', 'forests', 'kid-friendly', 'dog-friendly'],
  'nagarkot-dhulikhel-hike': ['viewpoints', 'teahouses', 'forests', 'historic'],
};

function detectWaypointType(label = '') {
  const text = label.toLowerCase();
  if (text.includes('pass')) return 'pass';
  if (text.includes('base camp')) return 'camp';
  if (text.includes('gokyo') || text.includes('kyanjin') || text.includes('lo manthang') || text.includes('ngor')) return 'village';
  if (text.includes('sanctuary') || text.includes('glacier') || text.includes('cave') || text.includes('factory')) return 'landmark';
  if (text.includes('monastery') || text.includes('temple') || text.includes('culture')) return 'landmark';
  if (text.includes('hot spring') || text.includes('waterfall') || text.includes('spring')) return 'water';
  if (text.includes('lake')) return 'water';
  if (text.includes('village')) return 'village';
  if (text.includes('sunrise') || text.includes('view') || text.includes('panorama') || text.includes('close-up') || text.includes('ridge')) return 'viewpoint';
  if (text.includes('peak') || text.includes('ri')) return 'summit';
  return 'landmark';
}

function buildWaypoints(trail) {
  const highlights = trail.highlights || [];
  return trail.coordinates.map((point, index) => {
    if (index === 0) {
      return {
        name: `${trail.region || 'Trail'} trailhead`,
        type: 'parking',
        description: `Starting point for the ${trail.name}.`,
        latitude: point.latitude,
        longitude: point.longitude,
        elevation: point.elevation ?? null,
      };
    }
    const label = highlights[(index - 1) % highlights.length] || `Waypoint ${index}`;
    return {
      name: label,
      type: detectWaypointType(label),
      description: `Waypoint along the ${trail.name}.`,
      latitude: point.latitude,
      longitude: point.longitude,
      elevation: point.elevation ?? null,
    };
  });
}

function buildElevationProfile(trail) {
  const coordinates = trail.coordinates || [];
  if (coordinates.length < 2) {
    const base = coordinates[0]?.elevation ?? 1000;
    const peak = Math.max(trail.maxAltitudeM || base, base + (trail.elevationGainM || 0));
    return [
      { distanceKm: 0, elevationM: Math.round(base) },
      { distanceKm: Math.round(trail.distanceKm * 0.5 * 10) / 10, elevationM: Math.round(peak) },
      { distanceKm: trail.distanceKm, elevationM: Math.round(base) },
    ];
  }

  const distances = [0];
  for (let index = 1; index < coordinates.length; index += 1) {
    const previous = coordinates[index - 1];
    const current = coordinates[index];
    const segment = haversineKm(previous.latitude, previous.longitude, current.latitude, current.longitude) || 1;
    distances.push(distances[index - 1] + segment);
  }
  const totalPath = distances[distances.length - 1] || 1;
  const positions = distances.map((value) => (value / totalPath) * trail.distanceKm);

  const elevations = [];
  for (const point of coordinates) {
    const previous = elevations[elevations.length - 1];
    elevations.push(Number.isFinite(point.elevation) ? point.elevation : previous ?? 1000);
  }

  const sampleCount = 24;
  const profile = [];
  let segment = 0;
  for (let step = 0; step <= sampleCount; step += 1) {
    const distance = (trail.distanceKm * step) / sampleCount;
    while (segment < positions.length - 2 && distance > positions[segment + 1]) segment += 1;
    const startPosition = positions[segment];
    const endPosition = positions[segment + 1];
    const span = endPosition - startPosition || 1;
    const ratio = Math.min(Math.max((distance - startPosition) / span, 0), 1);
    const startElevation = elevations[segment] ?? elevations[0] ?? 1000;
    const endElevation = elevations[segment + 1] ?? startElevation;
    const wiggle = Math.sin(step * 1.7 + segment) * Math.min(25, (trail.elevationGainM || 100) * 0.015);
    const elevationM = Math.max(0, Math.round(startElevation + (endElevation - startElevation) * ratio + wiggle));
    profile.push({ distanceKm: Math.round(distance * 10) / 10, elevationM });
  }
  return profile;
}

const CONDITION_SAMPLES = [
  { condition: 'clear', note: 'Trail is in great shape. Water sources are running well.' },
  { condition: 'muddy', note: 'A few boggy sections near the forest. Waterproof boots recommended.' },
  { condition: 'snowy', note: 'Light snow above 3,500 m. Crampons helpful early in the morning.' },
  { condition: 'clear', note: 'Well marked and dry. Carry layers for the afternoon wind.' },
  { condition: 'overgrown', note: 'Some overgrown brush on the ridge section; long trousers help.' },
];

const REVIEWS = [
  { rating: 5, title: 'Unforgettable', comment: 'Every step felt worth it. The views at sunrise were unreal.' },
  { rating: 4, title: 'Well worth the effort', comment: 'Excellent trail notes and the teahouses were comfortable. Bring warm layers.' },
  { rating: 5, title: 'A must-do', comment: 'One of the best weeks of my life. Acclimatisation days made a huge difference.' },
  { rating: 4, title: 'Beautiful but busy', comment: 'Start early to avoid crowds. The route itself is stunning.' },
  { rating: 5, title: 'Local knowledge matters', comment: 'Glad we had a guide. The trail is clear but the weather changes fast.' },
];


const PLACES = [
  {
    name: 'Nagarkot Farmhouse Resort',
    slug: 'nagarkot-farmhouse-resort',
    type: 'stay',
    region: 'Kathmandu Valley',
    trailSlugs: ['nagarkot-dhulikhel-hike', 'nagarkot-changunarayan-hike', 'chisapani-nagarkot-hike'],
    summary: 'Family-run hilltop retreat with big sunrise views, a kitchen garden and cosy rooms.',
    description: 'Wake up to the Himalaya from your bed, then fuel up with a slow breakfast before hitting the ridge. Staff can arrange local guides and packed lunches.',
    rating: 4.8,
    reviewCount: 214,
    priceRange: '$$',
    distanceFromTrailheadKm: 1.4,
    tags: ['sunrise views', 'family-run', 'breakfast included'],
    contactPhone: '+977-1-6680088',
    mapQuery: 'Nagarkot Farmhouse Resort, Nagarkot, Nepal',
    imageUrl: image('photo-1519681393784-d120267933ba'),
  },
  {
    name: 'Dhulikhel Lodge Resort',
    slug: 'dhulikhel-lodge-resort',
    type: 'stay',
    region: 'Kathmandu Valley',
    trailSlugs: ['dhulikhel-namobuddha-hike', 'nagarkot-dhulikhel-hike'],
    summary: 'Garden resort with panoramic terraces, a sauna and easy access to the old bazaar.',
    description: 'A reliable base on the ridge with spacious rooms, a sunny lawn and hearty breakfasts. Ask for a mountain-facing room.',
    rating: 4.7,
    reviewCount: 186,
    priceRange: '$$',
    distanceFromTrailheadKm: 0.9,
    tags: ['mountain view', 'garden', 'restaurant'],
    contactPhone: '+977-11-490048',
    mapQuery: 'Dhulikhel Lodge Resort, Dhulikhel, Nepal',
    imageUrl: image('photo-1501785888041-af3ef285b470'),
  },
  {
    name: 'Shivapuri Heights Cottages',
    slug: 'shivapuri-heights-cottages',
    type: 'stay',
    region: 'Kathmandu Valley',
    trailSlugs: ['shivapuri-peak-hike', 'nagi-gumba-hike'],
    summary: 'Quiet eco cottages on the forest edge with home-cooked meals and bird song.',
    description: 'Just above Budhanilkantha, this peaceful cluster of cottages is ideal before an early Shivapuri start. Dinner is served family-style.',
    rating: 4.6,
    reviewCount: 132,
    priceRange: '$$',
    distanceFromTrailheadKm: 2.6,
    tags: ['eco lodge', 'forest edge', 'quiet'],
    contactPhone: '+977-1-4370058',
    mapQuery: 'Shivapuri Heights Cottages, Budhanilkantha, Nepal',
    imageUrl: image('photo-1441974231531-c6227db76b6e'),
  },
  {
    name: 'Bhaktapur Heritage Homestay',
    slug: 'bhaktapur-heritage-homestay',
    type: 'stay',
    region: 'Kathmandu Valley',
    trailSlugs: ['nagarkot-changunarayan-hike'],
    summary: 'Restored Newari townhouse with a rooftop terrace and courtyard breakfast.',
    description: 'Stay inside the old town, walk to Durbar Square at dawn and come home to homemade curd and fresh bread.',
    rating: 4.7,
    reviewCount: 98,
    priceRange: '$',
    distanceFromTrailheadKm: 0.5,
    tags: ['heritage', 'rooftop', 'homemade breakfast'],
    contactPhone: '+977-1-6610120',
    mapQuery: 'Bhaktapur Durbar Square, Bhaktapur, Nepal',
    imageUrl: image('photo-1544735716-392fe2489ffa'),
  },
  {
    name: 'Community Newari Kitchen',
    slug: 'community-newari-kitchen',
    type: 'food',
    region: 'Kathmandu Valley',
    trailSlugs: ['nagarkot-changunarayan-hike'],
    summary: 'Women-led kitchen serving bara, chatamari and juju dhau the old way.',
    description: 'A small neighbourhood dining room near the pottery square. Vegetarian-friendly, generous portions and a rotating daily thali.',
    rating: 4.9,
    reviewCount: 310,
    priceRange: '$',
    distanceFromTrailheadKm: 0.4,
    tags: ['newari', 'vegetarian', 'local favourite'],
    contactPhone: '+977-1-6612334',
    mapQuery: 'Bhaktapur Durbar Square, Bhaktapur, Nepal',
    imageUrl: image('photo-1464278533981-50106e6176b1'),
  },
  {
    name: 'Nagarkot Sunset Cafe',
    slug: 'nagarkot-sunset-cafe',
    type: 'food',
    region: 'Kathmandu Valley',
    trailSlugs: ['nagarkot-dhulikhel-hike', 'chisapani-nagarkot-hike'],
    summary: 'Momo, ginger lemon tea and a front-row seat for the evening glow.',
    description: 'A relaxed roadside cafe on the ridge with steaming bowls of thukpa and fresh mint tea. Best around golden hour.',
    rating: 4.6,
    reviewCount: 154,
    priceRange: '$',
    distanceFromTrailheadKm: 0.7,
    tags: ['momo', 'coffee', 'sunset'],
    contactPhone: '+977-1-6680123',
    mapQuery: 'Nagarkot View Tower, Nagarkot, Nepal',
    imageUrl: image('photo-1464822759023-fed622ff2c3b'),
  },
  {
    name: 'Dhulikhel Farm-to-Table',
    slug: 'dhulikhel-farm-to-table',
    type: 'food',
    region: 'Kathmandu Valley',
    trailSlugs: ['dhulikhel-namobuddha-hike', 'nagarkot-dhulikhel-hike'],
    summary: 'Seasonal mountain lunch plates built from nearby farms and kitchen gardens.',
    description: 'Try the millet roti, mustard greens and black-lentil soup after the descent. The terrace looks straight at the Langtang range.',
    rating: 4.7,
    reviewCount: 121,
    priceRange: '$$',
    distanceFromTrailheadKm: 1.2,
    tags: ['organic', 'dal bhat', 'terrace'],
    contactPhone: '+977-11-490077',
    mapQuery: 'Dhulikhel, Nepal',
    imageUrl: image('photo-1454496522488-7a8e488e8606'),
  },
  {
    name: 'Nagarkot Sunrise & Village Walk',
    slug: 'nagarkot-sunrise-village-walk',
    type: 'activity',
    region: 'Kathmandu Valley',
    trailSlugs: ['nagarkot-dhulikhel-hike', 'nagarkot-changunarayan-hike', 'chisapani-nagarkot-hike'],
    summary: 'Easy guided dawn walk through pine forest to a viewpoint and a Tamang village.',
    description: 'A local guide picks you up before first light, times the sunrise at a quiet viewpoint and finishes with breakfast in a village home.',
    rating: 4.8,
    reviewCount: 276,
    priceRange: '$',
    distanceFromTrailheadKm: 0.2,
    tags: ['guided', 'sunrise', 'easy'],
    contactPhone: '+977-9851000001',
    mapQuery: 'Nagarkot, Nepal',
    imageUrl: image('photo-1506905925346-21bda4d32df4'),
  },
  {
    name: 'Bhaktapur Pottery Workshop',
    slug: 'bhaktapur-pottery-workshop',
    type: 'activity',
    region: 'Kathmandu Valley',
    trailSlugs: ['nagarkot-changunarayan-hike'],
    summary: 'Hands-on wheel-throwing session with a fifth-generation potter.',
    description: 'Shape your own little clay bowl in the Pottery Square workshop, then glaze and fire it for pickup or shipping.',
    rating: 4.7,
    reviewCount: 143,
    priceRange: '$',
    distanceFromTrailheadKm: 0.3,
    tags: ['craft', 'family-friendly', '2 hours'],
    contactPhone: '+977-9851000002',
    mapQuery: 'Pottery Square, Bhaktapur, Nepal',
    imageUrl: image('photo-1469474968028-56623f02e42e'),
  },
  {
    name: 'Namobuddha Monastery & Peace Walk',
    slug: 'namobuddha-monastery-peace-walk',
    type: 'activity',
    region: 'Kathmandu Valley',
    trailSlugs: ['dhulikhel-namobuddha-hike'],
    summary: 'Gentle loop through terraced fields to the hilltop monastery and stupa.',
    description: 'Join morning prayers, walk the kora around the stupa and take tea with the monks. Dress modestly and remove shoes inside the shrine.',
    rating: 4.9,
    reviewCount: 208,
    priceRange: '$',
    distanceFromTrailheadKm: 1.0,
    tags: ['monastery', 'culture', 'peaceful'],
    contactPhone: '+977-11-491000',
    mapQuery: 'Namobuddha Monastery, Nepal',
    imageUrl: image('photo-1544735716-392fe2489ffa'),
  },
  {
    name: 'Shivapuri Birdwatching Morning',
    slug: 'shivapuri-birdwatching-morning',
    type: 'activity',
    region: 'Kathmandu Valley',
    trailSlugs: ['shivapuri-peak-hike', 'nagi-gumba-hike'],
    summary: 'Guided slow walk with binoculars to spot laughingthrushes and woodpeckers.',
    description: 'An ornithologist leads a quiet 3-hour walk along the park edge. Binoculars and a bird checklist are provided.',
    rating: 4.6,
    reviewCount: 87,
    priceRange: '$',
    distanceFromTrailheadKm: 0.6,
    tags: ['birding', 'guided', 'forest'],
    contactPhone: '+977-9851000003',
    mapQuery: 'Shivapuri Nagarjun National Park, Nepal',
    imageUrl: image('photo-1441974231531-c6227db76b6e'),
  },
  {
    name: 'Hotel Everest View',
    slug: 'hotel-everest-view',
    type: 'stay',
    region: 'Khumbu',
    trailSlugs: ['everest-base-camp-trek', 'gokyo-lakes-trek'],
    summary: 'Iconic high-altitude lodge with Everest on the horizon from breakfast.',
    description: 'A splurge night at 3,880 m in Syangboche. Rooms are simple but the terrace and sunrise are unforgettable.',
    rating: 4.6,
    reviewCount: 240,
    priceRange: '$$$',
    distanceFromTrailheadKm: 2.0,
    tags: ['everest views', 'high altitude', 'terrace'],
    contactPhone: '+977-1-4410000',
    mapQuery: 'Hotel Everest View, Syangboche, Nepal',
    imageUrl: image('photo-1464822759023-fed622ff2c3b'),
  },
  {
    name: 'Tengboche Bakery',
    slug: 'tengboche-bakery',
    type: 'food',
    region: 'Khumbu',
    trailSlugs: ['everest-base-camp-trek'],
    summary: 'Warm cinnamon rolls, apple pie and masala tea beside the monastery.',
    description: 'A welcome sugar stop after the climb from Phunki Tenga. Arrive early — the apple pie sells out by mid-afternoon.',
    rating: 4.7,
    reviewCount: 198,
    priceRange: '$',
    distanceFromTrailheadKm: 0.2,
    tags: ['bakery', 'apple pie', 'tea'],
    contactPhone: '+977-9851000004',
    mapQuery: 'Tengboche Monastery, Nepal',
    imageUrl: image('photo-1506905925346-21bda4d32df4'),
  },
  {
    name: 'Kala Patthar Sunrise Watch',
    slug: 'kala-patthar-sunrise-watch',
    type: 'activity',
    region: 'Khumbu',
    trailSlugs: ['everest-base-camp-trek', 'gokyo-lakes-trek'],
    summary: 'Pre-dawn climb from Gorak Shep for the classic Everest panorama.',
    description: 'Start with a headlamp around 4:30 am, climb slowly and watch the first light hit Everest from 5,545 m.',
    rating: 4.9,
    reviewCount: 342,
    priceRange: '$',
    distanceFromTrailheadKm: 0.5,
    tags: ['sunrise', 'viewpoint', 'challenging'],
    contactPhone: '+977-9851000005',
    mapQuery: 'Kala Patthar, Nepal',
    imageUrl: image('photo-1506905925346-21bda4d32df4'),
  },
  {
    name: 'Namche Saturday Market',
    slug: 'namche-saturday-market',
    type: 'food',
    region: 'Khumbu',
    trailSlugs: ['everest-base-camp-trek', 'gokyo-lakes-trek'],
    summary: 'Colourful weekly market with Tibetan bread, dried yak cheese and fresh produce.',
    description: 'Villagers from across the valley gather every Saturday morning. Great for picnic supplies and people-watching.',
    rating: 4.6,
    reviewCount: 112,
    priceRange: '$',
    distanceFromTrailheadKm: 0.3,
    tags: ['market', 'local produce', 'saturday'],
    contactPhone: '',
    mapQuery: 'Namche Bazaar, Nepal',
    imageUrl: image('photo-1464278533981-50106e6176b1'),
  },
  {
    name: 'Sunny Hotel Ghorepani',
    slug: 'sunny-hotel-ghorepani',
    type: 'stay',
    region: 'Annapurna',
    trailSlugs: ['ghorepani-poon-hill-trek', 'annapurna-base-camp-trek'],
    summary: 'Warm, friendly teahouse with a wood stove and early breakfast for Poon Hill.',
    description: 'They open the kitchen before dawn so you can climb Poon Hill with a full stomach. Rooms are clean with blankets provided.',
    rating: 4.7,
    reviewCount: 188,
    priceRange: '$',
    distanceFromTrailheadKm: 0.1,
    tags: ['teahouse', 'early breakfast', 'wood stove'],
    contactPhone: '+977-9851000006',
    mapQuery: 'Ghorepani, Nepal',
    imageUrl: image('photo-1483728642387-6c3bdd6c93e5'),
  },
  {
    name: 'Jhinu Danda Hot Springs',
    slug: 'jhinu-danda-hot-springs',
    type: 'activity',
    region: 'Annapurna',
    trailSlugs: ['annapurna-base-camp-trek', 'mardi-himal-trek'],
    summary: 'Soak tired legs in natural riverside pools after the descent.',
    description: 'A short 20-minute walk downhill from Jhinu Danda village leads to three riverside pools. Bring a towel and small change for lockers.',
    rating: 4.8,
    reviewCount: 265,
    priceRange: '$',
    distanceFromTrailheadKm: 0.8,
    tags: ['hot springs', 'recovery', 'riverside'],
    contactPhone: '',
    mapQuery: 'Jhinu Danda Hot Spring, Nepal',
    imageUrl: image('photo-1551632811-561732d1e306'),
  },
  {
    name: 'Australian Camp Sunset',
    slug: 'australian-camp-sunset',
    type: 'activity',
    region: 'Annapurna',
    trailSlugs: ['mardi-himal-trek', 'ghorepani-poon-hill-trek'],
    summary: 'Easy ridge viewpoint with Annapurna South and Machapuchare on display.',
    description: 'A pleasant climb through rhododendron from Kande. Settle on the grassy ridge for sunset, then descend to Dhampus if time allows.',
    rating: 4.7,
    reviewCount: 231,
    priceRange: '$',
    distanceFromTrailheadKm: 0.3,
    tags: ['sunset', 'viewpoint', 'short walk'],
    contactPhone: '',
    mapQuery: 'Australian Camp, Kaski, Nepal',
    imageUrl: image('photo-1501785888041-af3ef285b470'),
  },
  {
    name: 'Ghandruk Gurung Kitchen',
    slug: 'ghandruk-gurung-kitchen',
    type: 'food',
    region: 'Annapurna',
    trailSlugs: ['annapurna-base-camp-trek', 'ghorepani-poon-hill-trek', 'mardi-himal-trek'],
    summary: 'Home-style Gurung thali with gundruk, seasonal greens and millet pancakes.',
    description: 'A family kitchen near the museum. Vegetarian thali is generous, and the ginger honey tea is perfect after a long descent.',
    rating: 4.8,
    reviewCount: 176,
    priceRange: '$',
    distanceFromTrailheadKm: 0.4,
    tags: ['gurung', 'thali', 'vegetarian'],
    contactPhone: '+977-9851000007',
    mapQuery: 'Ghandruk, Nepal',
    imageUrl: image('photo-1464278533981-50106e6176b1'),
  },
  {
    name: 'Kyanjin Gompa Guesthouse',
    slug: 'kyanjin-gompa-guesthouse',
    type: 'stay',
    region: 'Langtang',
    trailSlugs: ['langtang-valley-trek'],
    summary: 'Simple stone guesthouse with mountain views and a cosy dining hall.',
    description: 'A great base for Kyanjin Ri and Tserko Ri. Ask the owner about the weather window before heading up.',
    rating: 4.7,
    reviewCount: 164,
    priceRange: '$',
    distanceFromTrailheadKm: 0.2,
    tags: ['mountain views', 'teahouse', 'dining hall'],
    contactPhone: '+977-9851000008',
    mapQuery: 'Kyanjin Gompa, Nepal',
    imageUrl: image('photo-1470071459604-3b5ec3a7fe05'),
  },
  {
    name: 'Kyanjin Cheese Factory Tour',
    slug: 'kyanjin-cheese-factory-tour',
    type: 'activity',
    region: 'Langtang',
    trailSlugs: ['langtang-valley-trek'],
    summary: 'See yak cheese being made and taste a wedge straight from the Himalayan hills.',
    description: 'The small factory behind the gompa welcomes visitors in the morning. Buy a piece of cheese for the trail — it is a local classic.',
    rating: 4.6,
    reviewCount: 109,
    priceRange: '$',
    distanceFromTrailheadKm: 0.3,
    tags: ['local food', 'factory', 'morning'],
    contactPhone: '',
    mapQuery: 'Kyanjin Gompa Cheese Factory, Nepal',
    imageUrl: image('photo-1441974231531-c6227db76b6e'),
  },
  {
    name: 'Lama Hotel Dal Bhat',
    slug: 'lama-hotel-dal-bhat',
    type: 'food',
    region: 'Langtang',
    trailSlugs: ['langtang-valley-trek'],
    summary: 'Hearty refillable dal bhat and warm lemon tea in the forest.',
    description: 'A mid-way fuel stop between Syabrubesi and Langtang village. The kitchen keeps refilling until you are full.',
    rating: 4.5,
    reviewCount: 96,
    priceRange: '$',
    distanceFromTrailheadKm: 0.1,
    tags: ['dal bhat', 'refill', 'forest'],
    contactPhone: '',
    mapQuery: 'Lama Hotel, Langtang, Nepal',
    imageUrl: image('photo-1454496522488-7a8e488e8606'),
  },
  {
    name: 'Samagaun Tea House',
    slug: 'samagaun-teahouse',
    type: 'stay',
    region: 'Manaslu',
    trailSlugs: ['manaslu-circuit-trek'],
    summary: 'Friendly village lodge with a warm common room near Birendra Lake.',
    description: 'Rest here before the side trip to Birendra Lake or the climb to Manaslu Base Camp. Hot showers and ample blankets.',
    rating: 4.6,
    reviewCount: 128,
    priceRange: '$',
    distanceFromTrailheadKm: 0.4,
    tags: ['village lodge', 'common room', 'hot shower'],
    contactPhone: '+977-9851000009',
    mapQuery: 'Samagaun, Nepal',
    imageUrl: image('photo-1519681393784-d120267933ba'),
  },
  {
    name: 'Birendra Lake Viewpoint Walk',
    slug: 'birendra-lake-viewpoint-walk',
    type: 'activity',
    region: 'Manaslu',
    trailSlugs: ['manaslu-circuit-trek'],
    summary: 'Half-day side trip to a glacial lake under Manaslu’s south face.',
    description: 'A gentle walk from Samagaun with huge mountain reflections. Start early so clouds do not hide the peak.',
    rating: 4.8,
    reviewCount: 141,
    priceRange: '$',
    distanceFromTrailheadKm: 0.5,
    tags: ['glacial lake', 'side trip', 'views'],
    contactPhone: '',
    mapQuery: 'Birendra Lake, Samagaun, Nepal',
    imageUrl: image('photo-1501785888041-af3ef285b470'),
  },
  {
    name: 'Lho Village Kitchen',
    slug: 'lho-village-kitchen',
    type: 'food',
    region: 'Manaslu',
    trailSlugs: ['manaslu-circuit-trek'],
    summary: 'Tibetan-style noodles and butter tea near the monastery.',
    description: 'A simple family kitchen serving freshly made thukpa and momos. Perfect after visiting Ribung Gompa.',
    rating: 4.5,
    reviewCount: 74,
    priceRange: '$',
    distanceFromTrailheadKm: 0.2,
    tags: ['thukpa', 'butter tea', 'family-run'],
    contactPhone: '',
    mapQuery: 'Lho, Nepal',
    imageUrl: image('photo-1464278533981-50106e6176b1'),
  },
  {
    name: 'Lo Manthang Heritage Inn',
    slug: 'lo-manthang-heritage-inn',
    type: 'stay',
    region: 'Mustang',
    trailSlugs: ['upper-mustang-trek'],
    summary: 'Traditional stone-and-mud house inside the walled city.',
    description: 'A warm family guesthouse a short walk from the royal palace. Excellent local apple juice and home-baked bread.',
    rating: 4.7,
    reviewCount: 156,
    priceRange: '$$',
    distanceFromTrailheadKm: 0.2,
    tags: ['heritage', 'walled city', 'family-run'],
    contactPhone: '+977-9851000010',
    mapQuery: 'Lo Manthang, Nepal',
    imageUrl: image('photo-1544735716-392fe2489ffa'),
  },
  {
    name: 'Chhoser Cave Monastery Tour',
    slug: 'chhoser-cave-monastery-tour',
    type: 'activity',
    region: 'Mustang',
    trailSlugs: ['upper-mustang-trek'],
    summary: 'Explore ancient cliffside caves and monasteries with a local guide.',
    description: 'A half-day excursion from Lo Manthang through dramatic desert cliffs. Bring sun protection and water.',
    rating: 4.8,
    reviewCount: 133,
    priceRange: '$$',
    distanceFromTrailheadKm: 0.3,
    tags: ['caves', 'monastery', 'guided'],
    contactPhone: '+977-9851000011',
    mapQuery: 'Chhoser, Mustang, Nepal',
    imageUrl: image('photo-1483728642387-6c3bdd6c93e5'),
  },
  {
    name: 'Mustang Apple Orchard Cafe',
    slug: 'mustang-apple-orchard-cafe',
    type: 'food',
    region: 'Mustang',
    trailSlugs: ['upper-mustang-trek'],
    summary: 'Fresh apple juice, buckwheat bread and local coffee under the trees.',
    description: 'A refreshing stop on the dusty trail. Try the apple crumble and take a bottle of juice for the road.',
    rating: 4.6,
    reviewCount: 102,
    priceRange: '$',
    distanceFromTrailheadKm: 0.4,
    tags: ['apple juice', 'cafe', 'orchard'],
    contactPhone: '',
    mapQuery: 'Mustang, Nepal',
    imageUrl: image('photo-1454496522488-7a8e488e8606'),
  },
  {
    name: 'Tarkeghyang Homestay',
    slug: 'tarkeghyang-homestay',
    type: 'stay',
    region: 'Helambu',
    trailSlugs: ['helambu-trek'],
    summary: 'Welcoming Sherpa family home with a garden and home-cooked dinners.',
    description: 'A quiet stay in a village monastery town. Join the family for dinner and learn about local life.',
    rating: 4.8,
    reviewCount: 118,
    priceRange: '$',
    distanceFromTrailheadKm: 0.3,
    tags: ['homestay', 'garden', 'dinner included'],
    contactPhone: '+977-9851000012',
    mapQuery: 'Tarkeghyang, Nepal',
    imageUrl: image('photo-1519681393784-d120267933ba'),
  },
  {
    name: 'Sherpa Heritage Trail Walk',
    slug: 'sherpa-heritage-trail-walk',
    type: 'activity',
    region: 'Helambu',
    trailSlugs: ['helambu-trek'],
    summary: 'Half-day walk through old monasteries, mani walls and rhododendron forest.',
    description: 'A local guide shares stories of the Helambu valley and takes you to a viewpoint above the village.',
    rating: 4.7,
    reviewCount: 91,
    priceRange: '$',
    distanceFromTrailheadKm: 0.5,
    tags: ['culture', 'guided', 'rhododendron'],
    contactPhone: '+977-9851000013',
    mapQuery: 'Tarkeghyang, Nepal',
    imageUrl: image('photo-1470071459604-3b5ec3a7fe05'),
  },
  {
    name: 'Tarkeghyang Kitchen',
    slug: 'tarkeghyang-kitchen',
    type: 'food',
    region: 'Helambu',
    trailSlugs: ['helambu-trek'],
    summary: 'Warm Sherpa stew and fresh buckwheat pancakes after a day on the trail.',
    description: 'A tiny family kitchen with a big stove. The sherpa stew is packed with vegetables and dumplings.',
    rating: 4.6,
    reviewCount: 67,
    priceRange: '$',
    distanceFromTrailheadKm: 0.2,
    tags: ['sherpa stew', 'pancakes', 'family-run'],
    contactPhone: '',
    mapQuery: 'Tarkeghyang, Nepal',
    imageUrl: image('photo-1464278533981-50106e6176b1'),
  },
];

async function upsertUser({ name, email, password, bio, location, role = 'user', avatarUrl }) {
  let user = await User.findOne({ email });
  if (!user) {
    user = new User({ name, email, bio, location, role, avatarUrl });
    await user.setPassword(password);
    await user.save();
  }
  return user;
}

async function seed() {
  if (!env.mongoUri) {
    console.error('MONGODB_URI is required to seed the database. Copy .env.example to .env first.');
    process.exit(1);
  }

  await connectDatabase(env.mongoUri);

  const author = await upsertUser({
    name: 'Aakash Sharma',
    email: AUTHOR_EMAIL,
    password: AUTHOR_PASSWORD,
    bio: 'Trail curator and weekend wanderer mapping Nepal one ridge at a time.',
    location: 'Kathmandu, Nepal',
    role: 'admin',
    avatarUrl: '',
  });

  const reviewers = await Promise.all([
    upsertUser({
      name: 'Maya Gurung',
      email: 'maya@trailatlas.app',
      password: 'maya12345',
      bio: 'Trekking guide and sunrise chaser.',
      location: 'Pokhara, Nepal',
    }),
    upsertUser({
      name: 'Tenzing Sherpa',
      email: 'tenzing@trailatlas.app',
      password: 'tenzing12345',
      bio: 'High-altitude logistics and mountain safety.',
      location: 'Namche Bazaar, Nepal',
    }),
  ]);

  const savedTrails = [];
  for (const [index, trail] of TRAILS.entries()) {
    const coordinates = trail.coordinates.map((point) => ({
      latitude: point.latitude,
      longitude: point.longitude,
      elevation: point.elevation ?? null,
    }));

    const payload = {
      ...trail,
      coordinates,
      country: 'Nepal',
      coverImageUrl: trail.photos?.[0] || '',
      published: true,
      features: SEED_FEATURES[trail.slug] || [],
      waypoints: buildWaypoints(trail),
      elevationProfile: buildElevationProfile(trail),
      createdBy: author._id,
      startLocation: {
        type: 'Point',
        coordinates: [coordinates[0].longitude, coordinates[0].latitude],
      },
    };

    const saved = await Trail.findOneAndUpdate(
      { slug: trail.slug },
      { $set: payload },
      { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
    savedTrails.push({ trail: saved, index });
  }

  let reviewCount = 0;
  for (const { trail, index } of savedTrails) {
    const count = (index % 3) + 1;
    for (let i = 0; i < count; i += 1) {
      const reviewer = reviewers[i % reviewers.length];
      const template = REVIEWS[(index + i) % REVIEWS.length];
      await Review.findOneAndUpdate(
        { user: reviewer._id, trail: trail._id },
        { $set: { ...template, user: reviewer._id, trail: trail._id } },
        { upsert: true, runValidators: true, setDefaultsOnInsert: true },
      );
      reviewCount += 1;
    }
    await recalculateTrailRating(trail._id);
  }

  let reportCount = 0;
  for (const { trail, index } of savedTrails) {
    const existingReports = await TrailReport.countDocuments({ trail: trail._id });
    if (existingReports > 0) {
      reportCount += existingReports;
      continue;
    }
    const reportTotal = (index % 2) + 1;
    for (let i = 0; i < reportTotal; i += 1) {
      const reporter = reviewers[(index + i) % reviewers.length];
      const sample = CONDITION_SAMPLES[(index + i * 2) % CONDITION_SAMPLES.length];
      const condition = trail.difficulty === 'hard' && i === 0 && index % 2 === 0 ? 'snowy' : sample.condition;
      await TrailReport.create({
        user: reporter._id,
        trail: trail._id,
        condition,
        note: sample.note,
      });
      reportCount += 1;
    }
  }

  let placeCount = 0;
  for (const place of PLACES) {
    await Place.findOneAndUpdate(
      { slug: place.slug },
      { $set: place },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
    placeCount += 1;
  }

  console.log(`Seeded ${savedTrails.length} trails, ${reviewCount} reviews, ${reportCount} trail reports, and ${placeCount} local guide places.`);
  console.log(`Demo user: ${AUTHOR_EMAIL} / ${AUTHOR_PASSWORD}`);
  await disconnectDatabase();
  await mongoose.connection.close().catch(() => {});
}

seed().catch(async (error) => {
  console.error('Seed failed:', error);
  await disconnectDatabase().catch(() => {});
  process.exit(1);
});
