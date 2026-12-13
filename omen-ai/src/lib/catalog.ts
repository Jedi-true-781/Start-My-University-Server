/**
 * Curated discovery catalog. Facts here (developer, release date) are kept
 * to well-documented titles. Ratings are intentionally NOT hard-coded: they
 * are only shown when fetched live from the Steam store (Metacritic score).
 * Shared by server and client code (no secrets).
 */

export type Genre =
  | "Sandbox"
  | "Survival"
  | "Strategy"
  | "Adventure"
  | "Action"
  | "RPG"
  | "Shooter"
  | "Simulation"
  | "Party"
  | "MOBA"
  | "Horror"
  | "Roguelike"
  | "Platformer"
  | "Sports";

export type CatalogGame = {
  slug: string;
  title: string;
  description: string;
  genres: Genre[];
  developer: string;
  releaseDate: string; // ISO date of first public release
  releaseNote?: string;
  freeToPlay: boolean;
  multiplayer: boolean;
  steamAppId?: number;
  website?: string;
  serverAdapter?: string; // which server-query adapter applies
};

export const steamHeader = (appId: number) => `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/header.jpg`;
export const steamCapsule = (appId: number) =>
  `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/library_600x900.jpg`;

export const CATALOG: CatalogGame[] = [
  { slug: "minecraft", title: "Minecraft", description: "Mine, craft and build in an endless block world — alone, with friends, or on community servers with their own rules and minigames.", genres: ["Sandbox", "Survival", "Adventure"], developer: "Mojang Studios", releaseDate: "2011-11-18", freeToPlay: false, multiplayer: true, website: "https://www.minecraft.net", serverAdapter: "minecraft-java" },
  { slug: "terraria", title: "Terraria", description: "Dig, fight, explore and build in a 2D world packed with bosses, biomes and hundreds of craftable items.", genres: ["Sandbox", "Adventure", "Survival"], developer: "Re-Logic", releaseDate: "2011-05-16", freeToPlay: false, multiplayer: true, steamAppId: 105600 },
  { slug: "stardew-valley", title: "Stardew Valley", description: "Inherit a run-down farm and turn it into a thriving homestead while befriending the townsfolk of Pelican Town.", genres: ["Simulation", "RPG"], developer: "ConcernedApe", releaseDate: "2016-02-26", freeToPlay: false, multiplayer: true, steamAppId: 413150 },
  { slug: "valheim", title: "Valheim", description: "A brutal Viking survival and exploration game set in a procedurally generated purgatory, built for co-op.", genres: ["Survival", "Sandbox", "Adventure"], developer: "Iron Gate AB", releaseDate: "2021-02-02", releaseNote: "Early Access", freeToPlay: false, multiplayer: true, steamAppId: 892970, serverAdapter: "source" },
  { slug: "rust", title: "Rust", description: "Wake up naked on an island and survive by gathering, building and raiding — every other player is a threat.", genres: ["Survival", "Shooter"], developer: "Facepunch Studios", releaseDate: "2018-02-08", freeToPlay: false, multiplayer: true, steamAppId: 252490, serverAdapter: "source" },
  { slug: "fortnite", title: "Fortnite", description: "Battle royale, creative building and player-made islands in one ever-changing free-to-play game.", genres: ["Shooter", "Sandbox", "Action"], developer: "Epic Games", releaseDate: "2017-07-25", freeToPlay: true, multiplayer: true, website: "https://www.fortnite.com" },
  { slug: "counter-strike-2", title: "Counter-Strike 2", description: "The tactical team shooter, rebuilt on Source 2 with responsive smokes and sub-tick updates.", genres: ["Shooter", "Action"], developer: "Valve", releaseDate: "2023-09-27", freeToPlay: true, multiplayer: true, steamAppId: 730, serverAdapter: "source" },
  { slug: "dota-2", title: "Dota 2", description: "Two teams of five, over a hundred heroes and endless strategic depth in Valve's flagship MOBA.", genres: ["Strategy", "MOBA"], developer: "Valve", releaseDate: "2013-07-09", freeToPlay: true, multiplayer: true, steamAppId: 570 },
  { slug: "apex-legends", title: "Apex Legends", description: "A hero-based battle royale with fast movement, squad abilities and a rotating cast of Legends.", genres: ["Shooter", "Action"], developer: "Respawn Entertainment", releaseDate: "2019-02-04", freeToPlay: true, multiplayer: true, steamAppId: 1172470 },
  { slug: "team-fortress-2", title: "Team Fortress 2", description: "Nine distinct classes, chaotic objectives and a timeless art style in Valve's class-based shooter.", genres: ["Shooter", "Action"], developer: "Valve", releaseDate: "2007-10-10", freeToPlay: true, multiplayer: true, steamAppId: 440, serverAdapter: "source" },
  { slug: "factorio", title: "Factorio", description: "Crash-land on an alien planet and automate your way to a rocket launch with sprawling factories.", genres: ["Strategy", "Simulation", "Sandbox"], developer: "Wube Software", releaseDate: "2020-08-14", freeToPlay: false, multiplayer: true, steamAppId: 427520 },
  { slug: "civilization-vi", title: "Sid Meier's Civilization VI", description: "Build an empire to stand the test of time in the turn-based strategy series' sixth entry.", genres: ["Strategy"], developer: "Firaxis Games", releaseDate: "2016-10-21", freeToPlay: false, multiplayer: true, steamAppId: 289070 },
  { slug: "age-of-empires-iv", title: "Age of Empires IV", description: "Historic real-time strategy across famous battles, with distinct civilizations and asymmetric play.", genres: ["Strategy"], developer: "Relic Entertainment", releaseDate: "2021-10-28", freeToPlay: false, multiplayer: true, steamAppId: 1466860 },
  { slug: "hades", title: "Hades", description: "Defy the god of the dead in a stylish roguelike dungeon crawler with a story that unfolds every run.", genres: ["Action", "Roguelike"], developer: "Supergiant Games", releaseDate: "2020-09-17", freeToPlay: false, multiplayer: false, steamAppId: 1145360 },
  { slug: "hollow-knight", title: "Hollow Knight", description: "Explore the vast ruined kingdom of Hallownest in a hand-drawn action-adventure.", genres: ["Adventure", "Platformer", "Action"], developer: "Team Cherry", releaseDate: "2017-02-24", freeToPlay: false, multiplayer: false, steamAppId: 367520 },
  { slug: "elden-ring", title: "Elden Ring", description: "An open-world action RPG of daunting bosses and secrets in the Lands Between.", genres: ["RPG", "Action", "Adventure"], developer: "FromSoftware", releaseDate: "2022-02-25", freeToPlay: false, multiplayer: true, steamAppId: 1245620 },
  { slug: "baldurs-gate-3", title: "Baldur's Gate 3", description: "A party-based RPG set in the world of Dungeons & Dragons, playable solo or in co-op.", genres: ["RPG", "Strategy", "Adventure"], developer: "Larian Studios", releaseDate: "2023-08-03", freeToPlay: false, multiplayer: true, steamAppId: 1086940 },
  { slug: "palworld", title: "Palworld", description: "Catch creatures called Pals and put them to work, fight, farm and build in an open-world survival game.", genres: ["Survival", "Sandbox", "Adventure"], developer: "Pocketpair", releaseDate: "2024-01-19", releaseNote: "Early Access", freeToPlay: false, multiplayer: true, steamAppId: 1623730 },
  { slug: "helldivers-2", title: "Helldivers 2", description: "Four-player co-op shooter where you spread managed democracy across a galaxy at war.", genres: ["Shooter", "Action"], developer: "Arrowhead Game Studios", releaseDate: "2024-02-08", freeToPlay: false, multiplayer: true, steamAppId: 553850 },
  { slug: "subnautica", title: "Subnautica", description: "Descend into the depths of an alien ocean world to survive, build and uncover its mysteries.", genres: ["Survival", "Adventure"], developer: "Unknown Worlds Entertainment", releaseDate: "2018-01-23", freeToPlay: false, multiplayer: false, steamAppId: 264710 },
  { slug: "dont-starve-together", title: "Don't Starve Together", description: "The uncompromising wilderness survival game, rebuilt for co-op with friends.", genres: ["Survival", "Adventure"], developer: "Klei Entertainment", releaseDate: "2016-04-21", freeToPlay: false, multiplayer: true, steamAppId: 322330 },
  { slug: "satisfactory", title: "Satisfactory", description: "A first-person open-world factory building game on an alien planet, solo or in co-op.", genres: ["Sandbox", "Simulation", "Strategy"], developer: "Coffee Stain Studios", releaseDate: "2024-09-10", releaseNote: "1.0 release", freeToPlay: false, multiplayer: true, steamAppId: 526870 },
  { slug: "warframe", title: "Warframe", description: "Free-to-play co-op action as a space ninja, with fluid movement and a huge arsenal.", genres: ["Action", "Shooter"], developer: "Digital Extremes", releaseDate: "2013-03-25", freeToPlay: true, multiplayer: true, steamAppId: 230410 },
  { slug: "rocket-league", title: "Rocket League", description: "Soccer with rocket-powered cars — easy to learn, impossibly deep to master.", genres: ["Sports", "Action"], developer: "Psyonix", releaseDate: "2015-07-07", freeToPlay: true, multiplayer: true, steamAppId: 252950 },
  { slug: "among-us", title: "Among Us", description: "Crewmates complete tasks while hidden Impostors sabotage — talk, accuse and vote.", genres: ["Party"], developer: "Innersloth", releaseDate: "2018-06-15", freeToPlay: false, multiplayer: true, steamAppId: 945360 },
  { slug: "garrys-mod", title: "Garry's Mod", description: "A physics sandbox with no goals — just tools, props and a huge library of community game modes.", genres: ["Sandbox"], developer: "Facepunch Studios", releaseDate: "2006-11-29", freeToPlay: false, multiplayer: true, steamAppId: 4000, serverAdapter: "source" },
  { slug: "destiny-2", title: "Destiny 2", description: "A free-to-play action MMO shooter with raids, PvP and a long-running sci-fi saga.", genres: ["Shooter", "Action", "RPG"], developer: "Bungie", releaseDate: "2017-09-06", freeToPlay: true, multiplayer: true, steamAppId: 1085660 },
  { slug: "lethal-company", title: "Lethal Company", description: "Co-op horror about scavenging abandoned moons for scrap to meet the Company's quota.", genres: ["Horror", "Survival"], developer: "Zeekerss", releaseDate: "2023-10-23", releaseNote: "Early Access", freeToPlay: false, multiplayer: true, steamAppId: 1966720 },
  { slug: "stellaris", title: "Stellaris", description: "Explore a galaxy full of wonders in Paradox's grand strategy game of space empires.", genres: ["Strategy"], developer: "Paradox Development Studio", releaseDate: "2016-05-09", freeToPlay: false, multiplayer: true, steamAppId: 281990 },
  { slug: "black-myth-wukong", title: "Black Myth: Wukong", description: "An action RPG rooted in Chinese mythology and Journey to the West.", genres: ["Action", "RPG", "Adventure"], developer: "Game Science", releaseDate: "2024-08-20", freeToPlay: false, multiplayer: false, steamAppId: 2358720 },
  { slug: "enshrouded", title: "Enshrouded", description: "Survival action RPG with voxel building — reclaim a land swallowed by a deadly fog.", genres: ["Survival", "Sandbox", "RPG"], developer: "Keen Games", releaseDate: "2024-01-24", releaseNote: "Early Access", freeToPlay: false, multiplayer: true, steamAppId: 1203620 },
  { slug: "deep-rock-galactic", title: "Deep Rock Galactic", description: "Co-op FPS about space dwarves mining fully destructible caves full of alien threats.", genres: ["Shooter", "Action"], developer: "Ghost Ship Games", releaseDate: "2020-05-13", freeToPlay: false, multiplayer: true, steamAppId: 548430 },
  { slug: "sea-of-thieves", title: "Sea of Thieves", description: "A shared-world pirate adventure — sail, fight, explore and plunder with your crew.", genres: ["Adventure", "Action"], developer: "Rare", releaseDate: "2018-03-20", freeToPlay: false, multiplayer: true, steamAppId: 1172620 },
  { slug: "no-mans-sky", title: "No Man's Sky", description: "Explore a near-infinite procedurally generated universe of planets, alone or together.", genres: ["Survival", "Adventure", "Sandbox"], developer: "Hello Games", releaseDate: "2016-08-12", freeToPlay: false, multiplayer: true, steamAppId: 275850 },
  { slug: "project-zomboid", title: "Project Zomboid", description: "The ultimate zombie survival sandbox — how will you die?", genres: ["Survival", "Horror", "Sandbox"], developer: "The Indie Stone", releaseDate: "2013-11-08", releaseNote: "Early Access", freeToPlay: false, multiplayer: true, steamAppId: 108600, serverAdapter: "source" },
  { slug: "rimworld", title: "RimWorld", description: "A sci-fi colony sim driven by an AI storyteller that generates dramatic stories.", genres: ["Strategy", "Simulation"], developer: "Ludeon Studios", releaseDate: "2018-10-17", freeToPlay: false, multiplayer: false, steamAppId: 294100 },
  { slug: "roblox", title: "Roblox", description: "A platform of millions of user-created experiences, from obbies to roleplay worlds.", genres: ["Sandbox", "Party"], developer: "Roblox Corporation", releaseDate: "2006-09-01", freeToPlay: true, multiplayer: true, website: "https://www.roblox.com" },
  { slug: "league-of-legends", title: "League of Legends", description: "A team-based MOBA where two teams of five champions battle to destroy the enemy Nexus.", genres: ["Strategy", "MOBA"], developer: "Riot Games", releaseDate: "2009-10-27", freeToPlay: true, multiplayer: true, website: "https://www.leagueoflegends.com" },
  { slug: "path-of-exile-2", title: "Path of Exile 2", description: "A dark action RPG sequel with deep build crafting, playable solo or in co-op.", genres: ["RPG", "Action"], developer: "Grinding Gear Games", releaseDate: "2024-12-06", releaseNote: "Early Access", freeToPlay: false, multiplayer: true, steamAppId: 2694490 },
  { slug: "celeste", title: "Celeste", description: "Help Madeline survive her inner demons on her journey to the top of Celeste Mountain.", genres: ["Platformer", "Adventure"], developer: "Maddy Makes Games", releaseDate: "2018-01-25", freeToPlay: false, multiplayer: false, steamAppId: 504230 },
  { slug: "7-days-to-die", title: "7 Days to Die", description: "Open-world zombie survival with crafting, base building and blood-moon horde nights.", genres: ["Survival", "Horror", "Sandbox"], developer: "The Fun Pimps", releaseDate: "2013-12-13", releaseNote: "Early Access; 1.0 in 2024", freeToPlay: false, multiplayer: true, steamAppId: 251570, serverAdapter: "source" },
  { slug: "ark-survival-ascended", title: "ARK: Survival Ascended", description: "Tame dinosaurs, build tribes and survive on a remastered ARK island.", genres: ["Survival", "Adventure"], developer: "Studio Wildcard", releaseDate: "2023-10-25", releaseNote: "Early Access", freeToPlay: false, multiplayer: true, steamAppId: 2399830 },
  { slug: "grounded", title: "Grounded", description: "Shrunk to the size of an ant, survive the dangers of a suburban backyard with friends.", genres: ["Survival", "Adventure"], developer: "Obsidian Entertainment", releaseDate: "2022-09-27", freeToPlay: false, multiplayer: true, steamAppId: 962130 },
];

export const DISCOVER_SECTIONS: { id: string; label: string; filter: (g: CatalogGame) => boolean }[] = [
  { id: "free", label: "Free to Play", filter: (g) => g.freeToPlay },
  { id: "multiplayer", label: "Multiplayer", filter: (g) => g.multiplayer },
  { id: "sandbox", label: "Sandbox", filter: (g) => g.genres.includes("Sandbox") },
  { id: "survival", label: "Survival", filter: (g) => g.genres.includes("Survival") },
  { id: "strategy", label: "Strategy", filter: (g) => g.genres.includes("Strategy") },
  { id: "adventure", label: "Adventure", filter: (g) => g.genres.includes("Adventure") },
];

export const ALL_GENRES: Genre[] = Array.from(new Set(CATALOG.flatMap((g) => g.genres))).sort() as Genre[];

export function findCatalog(slug: string) {
  return CATALOG.find((g) => g.slug === slug);
}

export function catalogByTitle(title: string) {
  const t = title.toLowerCase().replace(/[^a-z0-9]/g, "");
  return CATALOG.find((g) => g.title.toLowerCase().replace(/[^a-z0-9]/g, "") === t);
}

export function coverFor(g: CatalogGame) {
  return g.steamAppId ? steamHeader(g.steamAppId) : "";
}
