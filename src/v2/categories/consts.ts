import { Category } from './types';

const PARENT_CATEGORIES = {
  footwear: { id: 'footwear', name: 'Footwear', parent: null },
  clothing: { id: 'clothing', name: 'Clothing', parent: null },
  accessories: { id: 'accessories', name: 'Accessories', parent: null },
};

// Contains all categories and subcategories to be used in the API
export const CATEGORIES: Record<string, Category> = {
  ...PARENT_CATEGORIES,

  // Footwear Subcategories
  footwear_shoes: {
    id: 'footwear_shoes',
    name: 'Shoes',
    parent: PARENT_CATEGORIES.footwear,
  },
  footwear_dressShoes: {
    id: 'footwear_dressShoes',
    name: 'Dress Shoes',
    parent: PARENT_CATEGORIES.footwear,
  },
  footwear_sneakers: {
    id: 'footwear_sneakers',
    name: 'Sneakers',
    parent: PARENT_CATEGORIES.footwear,
  },
  footwear_sandals: {
    id: 'footwear_sandals',
    name: 'Sandals',
    parent: PARENT_CATEGORIES.footwear,
  },
  footwear_heels: {
    id: 'footwear_heels',
    name: 'Heels',
    parent: PARENT_CATEGORIES.footwear,
  },
  footwear_flats: {
    id: 'footwear_flats',
    name: 'Flats',
    parent: PARENT_CATEGORIES.footwear,
  },

  // Clothing Subcategories
  clothing_tShirts: {
    id: 'clothing_tShirts',
    name: 'T-shirts',
    parent: PARENT_CATEGORIES.clothing,
  },
  clothing_dressShirts: {
    id: 'clothing_dressShirts',
    name: 'Dress Shirts',
    parent: PARENT_CATEGORIES.clothing,
  },
  clothing_polos: {
    id: 'clothing_polos',
    name: 'Polos',
    parent: PARENT_CATEGORIES.clothing,
  },
  clothing_jackets: {
    id: 'clothing_jackets',
    name: 'Jackets',
    parent: PARENT_CATEGORIES.clothing,
  },
  clothing_hoodies: {
    id: 'clothing_hoodies',
    name: 'Hoodies',
    parent: PARENT_CATEGORIES.clothing,
  },

  // Accessories Subcategories
  accessories_hats: {
    id: 'accessories_hats',
    name: 'Hats',
    parent: PARENT_CATEGORIES.accessories,
  },
  accessories_belts: {
    id: 'accessories_belts',
    name: 'Belts',
    parent: PARENT_CATEGORIES.accessories,
  },
  accessories_bags: {
    id: 'accessories_bags',
    name: 'Bags',
    parent: PARENT_CATEGORIES.accessories,
  },
} as const;
