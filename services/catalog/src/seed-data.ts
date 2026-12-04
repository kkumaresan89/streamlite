import type { Rating } from '../../../packages/shared/src/index.ts';
import type { SeedData, SeedSeries, Title } from './types.ts';

interface MovieInput {
  id: string;
  name: string;
  year: number;
  rating: Rating;
  genres: string[];
  runtimeMin: number;
  popularity: number;
  addedAt: string;
  artColor: string;
  description: string;
}

function movie(input: MovieInput): Title {
  return { type: 'movie', ...input };
}

const movies: Title[] = [
  movie({ id: 'the-harbor-line', name: 'The Harbor Line', year: 2019, rating: 'PG-13', genres: ['Drama'], runtimeMin: 104, popularity: 88, addedAt: '2026-10-02', artColor: '#2b6cb0', description: 'A ferry captain has one last crossing before the route is shut down for good.' }),
  movie({ id: 'fuggetaboutit', name: 'Fuggetaboutit', year: 2021, rating: 'R', genres: ['Comedy'], runtimeMin: 97, popularity: 93, addedAt: '2026-11-20', artColor: '#c05621', description: 'Two cousins inherit a failing pizzeria and a debt nobody will explain.' }),
  movie({ id: 'paper-moons', name: 'Paper Moons', year: 2016, rating: 'PG', genres: ['Family', 'Animation'], runtimeMin: 88, popularity: 71, addedAt: '2025-03-14', artColor: '#d69e2e', description: 'A girl folds a paper moon that refuses to stay on the ceiling.' }),
  movie({ id: 'last-light-at-kessler', name: 'Last Light at Kessler', year: 2022, rating: 'R', genres: ['Thriller'], runtimeMin: 112, popularity: 84, addedAt: '2026-09-01', artColor: '#1a202c', description: 'A lighthouse keeper finds a signal that should not exist.' }),
  movie({ id: 'the-quiet-orchard', name: 'The Quiet Orchard', year: 2018, rating: 'PG', genres: ['Drama', 'Family'], runtimeMin: 101, popularity: 55, addedAt: '2024-06-30', artColor: '#38a169', description: 'Three generations, one apple harvest and a long-kept secret.' }),
  movie({ id: 'velocity-run', name: 'Velocity Run', year: 2023, rating: 'PG-13', genres: ['Action'], runtimeMin: 118, popularity: 90, addedAt: '2026-08-12', artColor: '#e53e3e', description: 'A courier has ninety minutes to cross a city that wants her stopped.' }),
  movie({ id: 'deep-signal', name: 'Deep Signal', year: 2020, rating: 'PG-13', genres: ['Sci-Fi', 'Thriller'], runtimeMin: 109, popularity: 77, addedAt: '2025-11-05', artColor: '#2c5282', description: 'An undersea research crew decodes a message from the trench below.' }),
  movie({ id: 'grandmas-garage', name: "Grandma's Garage", year: 2017, rating: 'G', genres: ['Family', 'Comedy'], runtimeMin: 84, popularity: 62, addedAt: '2024-12-19', artColor: '#ed8936', description: 'Summer at grandma\'s means fixing the oddest car in the county.' }),
  movie({ id: 'iron-meridian', name: 'Iron Meridian', year: 2024, rating: 'R', genres: ['Action'], runtimeMin: 126, popularity: 86, addedAt: '2026-11-02', artColor: '#4a5568', description: 'A retired soldier is pulled into one more job along a desert railway.' }),
  movie({ id: 'snack-attack', name: 'Snack Attack', year: 2015, rating: 'G', genres: ['Animation', 'Family'], runtimeMin: 79, popularity: 68, addedAt: '2023-05-09', artColor: '#f6ad55', description: 'The pantry comes alive the night before the big school picnic.' }),
  movie({ id: 'the-long-weekend', name: 'The Long Weekend', year: 2022, rating: 'PG-13', genres: ['Comedy'], runtimeMin: 95, popularity: 73, addedAt: '2026-05-27', artColor: '#9f7aea', description: 'Old college friends reunite for a cabin trip that goes sideways.' }),
  movie({ id: 'coldwater', name: 'Coldwater', year: 2021, rating: 'R', genres: ['Thriller', 'Drama'], runtimeMin: 115, popularity: 80, addedAt: '2026-02-10', artColor: '#2a4365', description: 'A small-town detective reopens the case that ended her father\'s career.' }),
  movie({ id: 'starfall-academy', name: 'Starfall Academy', year: 2023, rating: 'PG', genres: ['Sci-Fi', 'Family'], runtimeMin: 99, popularity: 82, addedAt: '2026-10-18', artColor: '#553c9a', description: 'First-year cadets at a space school must land a ship with no pilot.' }),
  movie({ id: 'river-of-salt', name: 'River of Salt', year: 2014, rating: 'PG-13', genres: ['Documentary'], runtimeMin: 92, popularity: 41, addedAt: '2023-01-22', artColor: '#718096', description: 'The people who still harvest salt by hand along a vanishing river.' }),
  movie({ id: 'dinner-for-nine', name: 'Dinner for Nine', year: 2020, rating: 'PG-13', genres: ['Comedy'], runtimeMin: 91, popularity: 66, addedAt: '2025-07-04', artColor: '#d53f8c', description: 'Nine guests, one table and a host who invited the wrong ex.' }),
  movie({ id: 'hollow-point', name: 'Hollow Point', year: 2019, rating: 'R', genres: ['Action', 'Thriller'], runtimeMin: 107, popularity: 75, addedAt: '2024-09-15', artColor: '#742a2a', description: 'A bodyguard and his witness are trapped in a hotel on lockdown.' }),
  movie({ id: 'the-lantern-keeper', name: 'The Lantern Keeper', year: 2016, rating: 'PG', genres: ['Animation', 'Family'], runtimeMin: 86, popularity: 64, addedAt: '2024-02-28', artColor: '#b7791f', description: 'A young fox tends the lanterns that guide lost travelers home.' }),
  movie({ id: 'midnight-circuit', name: 'Midnight Circuit', year: 2025, rating: 'PG-13', genres: ['Sci-Fi', 'Action'], runtimeMin: 121, popularity: 91, addedAt: '2026-11-28', artColor: '#00a3c4', description: 'Street racers discover their cars are being driven by something else.' }),
  movie({ id: 'small-wonders', name: 'Small Wonders', year: 2018, rating: 'G', genres: ['Documentary', 'Family'], runtimeMin: 78, popularity: 48, addedAt: '2023-08-08', artColor: '#68d391', description: 'A macro-lens tour of the tiny creatures in an ordinary backyard.' }),
  movie({ id: 'a-house-in-lisbon', name: 'A House in Lisbon', year: 2021, rating: 'PG-13', genres: ['Drama'], runtimeMin: 103, popularity: 59, addedAt: '2025-04-11', artColor: '#c53030', description: 'An architect restores her late mother\'s house and the life inside it.' }),
  movie({ id: 'static-bloom', name: 'Static Bloom', year: 2024, rating: 'R', genres: ['Sci-Fi', 'Drama'], runtimeMin: 114, popularity: 70, addedAt: '2026-06-21', artColor: '#805ad5', description: 'A botanist grows a flower that broadcasts on every radio frequency.' }),
  movie({ id: 'the-bake-off-brothers', name: 'The Bake-Off Brothers', year: 2022, rating: 'PG', genres: ['Comedy', 'Family'], runtimeMin: 89, popularity: 69, addedAt: '2025-12-01', artColor: '#f687b3', description: 'Rival brothers enter the same baking contest under fake names.' }),
  movie({ id: 'wild-horizons', name: 'Wild Horizons', year: 2017, rating: 'G', genres: ['Documentary'], runtimeMin: 94, popularity: 52, addedAt: '2023-10-30', artColor: '#2f855a', description: 'A year following migrating herds across three continents.' }),
  movie({ id: 'blue-ember', name: 'Blue Ember', year: 2023, rating: 'R', genres: ['Drama', 'Thriller'], runtimeMin: 110, popularity: 78, addedAt: '2026-07-15', artColor: '#3182ce', description: 'A firefighter suspects the fires she is fighting are being set for her.' }),
  movie({ id: 'pocket-dragons', name: 'Pocket Dragons', year: 2025, rating: 'G', genres: ['Animation'], runtimeMin: 82, popularity: 85, addedAt: '2026-11-25', artColor: '#48bb78', description: 'Dragons the size of teacups need a new home before winter.' }),
  movie({ id: 'the-understudy', name: 'The Understudy', year: 2020, rating: 'PG-13', genres: ['Comedy', 'Drama'], runtimeMin: 98, popularity: 57, addedAt: '2025-02-17', artColor: '#975a16', description: 'An understudy gets her big break on the night the theater floods.' }),
];

const series: SeedSeries[] = [
  {
    id: 'orbit-station',
    type: 'series',
    name: 'Orbit Station',
    year: 2024,
    rating: 'PG-13',
    genres: ['Sci-Fi', 'Drama'],
    description: 'Life, politics and the occasional hull breach aboard a crowded space station.',
    popularity: 95,
    addedAt: '2026-11-15',
    artColor: '#1a365d',
    episodeRuntimeMin: 42,
    seasons: [
      {
        number: 1,
        episodes: [
          'Docking Procedures', 'Night Shift', 'Pressure', 'The Garden Ring', 'Quarantine', 'Supply Run',
          'Dead Reckoning', 'Visitors', 'Static', 'The Vote', 'Blackout', 'Escape Velocity',
        ],
      },
      {
        number: 2,
        episodes: ['New Arrivals', 'Spin', 'The Inspector', 'Drift', 'Signal Lost', 'Homecoming'],
      },
    ],
  },
  {
    id: 'night-ledger',
    type: 'series',
    name: 'Night Ledger',
    year: 2022,
    rating: 'TV-MA',
    genres: ['Thriller', 'Drama'],
    description: 'A night-shift accountant keeps the books for the city\'s most dangerous family.',
    popularity: 87,
    addedAt: '2026-03-03',
    artColor: '#171923',
    episodeRuntimeMin: 50,
    seasons: [
      {
        number: 1,
        episodes: ['Opening Balance', 'Accounts Payable', 'Cooked', 'Audit', 'Write-Off', 'Collateral', 'Margin Call', 'Closing Balance'],
      },
    ],
  },
  {
    id: 'backyard-rangers',
    type: 'series',
    name: 'Backyard Rangers',
    year: 2021,
    rating: 'G',
    genres: ['Family', 'Animation'],
    description: 'Three friends patrol the neighborhood and help whoever needs it, furry or not.',
    popularity: 74,
    addedAt: '2025-09-09',
    artColor: '#9ae6b4',
    episodeRuntimeMin: 22,
    seasons: [
      { number: 1, episodes: ['The Lost Kite', 'Puddle Patrol', 'Owl Watch', 'The Big Dig', 'Squirrel Trouble', 'Campout'] },
      { number: 2, episodes: ['New Ranger', 'Storm Day', 'The Tree House', 'Firefly Night', 'Garden Thief', 'Ranger Day'] },
    ],
  },
  {
    id: 'kitchen-kings',
    type: 'series',
    name: 'Kitchen Kings',
    year: 2023,
    rating: 'PG',
    genres: ['Comedy', 'Documentary'],
    description: 'Home cooks take over restaurant kitchens for one chaotic dinner service.',
    popularity: 63,
    addedAt: '2026-01-12',
    artColor: '#dd6b20',
    episodeRuntimeMin: 30,
    seasons: [
      { number: 1, episodes: ['Tacos Under Pressure', 'Brunch Rush', 'Noodle Night', 'Sweet Endings', 'Grill Masters', 'The Finale'] },
    ],
  },
];

export const seedData: SeedData = { movies, series };
