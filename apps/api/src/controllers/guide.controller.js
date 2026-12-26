import Place from '../models/Place.js';
import { validated } from '../middleware/validate.js';
import { getAccessibleTrail } from '../utils/trailAccess.js';
import { EMERGENCY_CONTACTS } from '@trail-atlas/shared';

const REGION_TIPS = {
  'Kathmandu Valley': [
    { title: 'Start early', body: 'Catch the first bus or jeep to beat heat, traffic and afternoon haze.' },
    { title: 'Eat like a local', body: 'Try Newari bara, chatamari or a warm dal bhat before the climb.' },
    { title: 'Respect the trail', body: 'Carry your waste back, keep voices low at monasteries and stick to marked paths.' },
  ],
  Khumbu: [
    { title: 'Climb slow', body: 'Add a rest day in Namche and drink plenty of water to help your body acclimatise.' },
    { title: 'Carry cash', body: 'ATMs are unreliable above Namche and many teahouses prefer cash.' },
    { title: 'Trek insurance', body: 'Choose a policy that covers helicopter evacuation above 4,000 m.' },
  ],
  Annapurna: [
    { title: 'Book ahead', body: 'Teahouses fill up fast in October and April, especially in Ghorepani and Chhomrong.' },
    { title: 'Watch the stairs', body: 'Stone staircases get slippery in monsoon rain — trekking poles help.' },
    { title: 'Fuel up', body: 'Dal bhat is the classic energy meal; refills are often included.' },
  ],
  Langtang: [
    { title: 'Check the road', body: 'Road conditions beyond Syabrubesi can change quickly after monsoon.' },
    { title: 'Warm nights', body: 'Even in spring, nights above 3,000 m are cold — pack a warm layer.' },
    { title: 'Buy local', body: 'Kyanjin cheese and local bakeries support families rebuilding the valley.' },
  ],
  Manaslu: [
    { title: 'Permits first', body: 'This is a restricted-area trek: arrange permits and a registered guide in advance.' },
    { title: 'Cash only', body: 'There are no ATMs along the circuit; budget enough rupees for the full loop.' },
    { title: 'Bridge crossings', body: 'Cross narrow suspension bridges one at a time and in calm wind.' },
  ],
  Mustang: [
    { title: 'Wind and dust', body: 'Bring sunglasses, a buff and lip balm — afternoon winds are strong.' },
    { title: 'Checkpoints', body: 'Carry your permits and passport copies for checkpoints along the route.' },
    { title: 'Local flavours', body: 'Try Mustang apple products and buckwheat bread made by local families.' },
  ],
  Helambu: [
    { title: 'Weekend friendly', body: 'Helambu is close to Kathmandu and easy to split into a short 2–4 day escape.' },
    { title: 'Homestays', body: 'Village homestays are a lovely way to learn about Tamang and Sherpa culture.' },
    { title: 'Monsoon leeches', body: 'In the wet season wear long socks and check boots at each rest stop.' },
  ],
};

const DEFAULT_TIPS = [
  { title: 'Share your plan', body: 'Tell someone where you are going and when you expect to be back.' },
  { title: 'Pack out waste', body: 'Leave every viewpoint and campsite cleaner than you found it.' },
  { title: 'Watch the weather', body: 'Mountain weather changes fast — carry a shell and check the forecast before leaving.' },
];

export async function trailGuide(req, res) {
  const { idOrSlug } = validated(req, 'params');
  const trail = await getAccessibleTrail(idOrSlug, req);

  const places = await Place.find({
    $or: [{ trailSlugs: trail.slug }, { region: trail.region }],
  })
    .sort({ rating: -1, reviewCount: -1, name: 1 })
    .lean();

  const stays = places.filter((place) => place.type === 'stay');
  const food = places.filter((place) => place.type === 'food');
  const activities = places.filter((place) => place.type === 'activity');

  const startPoint = trail.startLocation?.coordinates?.length === 2
    ? { latitude: trail.startLocation.coordinates[1], longitude: trail.startLocation.coordinates[0] }
    : trail.coordinates?.[0]
      ? { latitude: trail.coordinates[0].latitude, longitude: trail.coordinates[0].longitude }
      : null;

  res.json({
    success: true,
    item: {
      region: trail.region || 'Nepal',
      stays,
      food,
      activities,
      tips: REGION_TIPS[trail.region] || DEFAULT_TIPS,
      emergency: EMERGENCY_CONTACTS,
      safetyNotes: trail.safetyNotes || '',
      bestSeason: trail.bestSeason || '',
      trailhead: startPoint,
    },
  });
}
