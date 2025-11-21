import { Transform } from 'class-transformer';

export class EntityDocumentHelper {
  @Transform(
    (value) => {
      if ('value' in value) {
        // https://github.com/typestack/class-transformer/issues/879
        return value.obj[value.key].toString();
      }

      return 'unknown value';
    },
    {
      toPlainOnly: true,
    },
  )
  public _id: string;
}
export const itemCategoriesList = [
  'Clothing',
  'Footwear',
  'Accessories',
  'T-shirts',
  'Dress shirts',
  'Polos',
  'Jackets',
  'Hoodies',
  'Jeans',
  'Shorts',
  'Dress Shoes',
  'Sneakers',
  'Sandals',
  'Heels',
  'Flats',
  'Hats',
  'Belts',
];
