export type Rarity = "common" | "rare" | "epic" | "legendary";
export type Category = "consumable" | "weapon" | "armor" | "scroll";

export interface ShopItem {
	id: string;
	name: string;
	description: string;
	lore: string;
	price: number; // in credits
	icon: string; // emoji
	rarity: Rarity;
	category: Category;
	stats?: { label: string; value: string }[];
}

export const SHOP_ITEMS: ShopItem[] = [
	{
		id: "health-potion",
		name: "Health Potion",
		description: "Restores 50 HP in battle",
		lore: "Brewed by the ancient alchemists of the eastern hills.",
		price: 10,
		icon: "🧪",
		rarity: "common",
		category: "consumable",
		stats: [{ label: "HP Restore", value: "+50" }],
	},
	{
		id: "mana-crystal",
		name: "Mana Crystal",
		description: "Restores 30 MP instantly",
		lore: "A crystallized fragment of pure arcane energy.",
		price: 25,
		icon: "💎",
		rarity: "rare",
		category: "consumable",
		stats: [{ label: "MP Restore", value: "+30" }],
	},
	{
		id: "steel-sword",
		name: "Steel Sword",
		description: "+15 ATK for 3 battles",
		lore: "Forged in the dragon-fires of Mount Kragos.",
		price: 100,
		icon: "⚔️",
		rarity: "rare",
		category: "weapon",
		stats: [
			{ label: "ATK Bonus", value: "+15" },
			{ label: "Duration", value: "3 battles" },
		],
	},
	{
		id: "iron-shield",
		name: "Iron Shield",
		description: "+20 DEF vs next hit",
		lore: "Carried by the legendary knight Sir Brixor.",
		price: 75,
		icon: "🛡️",
		rarity: "rare",
		category: "armor",
		stats: [
			{ label: "DEF Bonus", value: "+20" },
			{ label: "Uses", value: "1 hit" },
		],
	},
	{
		id: "magic-scroll",
		name: "Magic Scroll",
		description: "Cast a random spell",
		lore: "Inscribed by the Archmage Zoltar himself.",
		price: 50,
		icon: "📜",
		rarity: "epic",
		category: "scroll",
		stats: [{ label: "Effect", value: "Random" }],
	},
	{
		id: "golden-key",
		name: "Golden Key",
		description: "Unlocks the secret dungeon",
		lore: "Said to open the vault of eternal treasures.",
		price: 200,
		icon: "🗝️",
		rarity: "legendary",
		category: "scroll",
		stats: [{ label: "Unlocks", value: "Secret Area" }],
	},
];

export const RARITY_LABELS: Record<Rarity, string> = {
	common: "COMMON",
	rare: "RARE",
	epic: "EPIC",
	legendary: "LEGENDARY",
};
