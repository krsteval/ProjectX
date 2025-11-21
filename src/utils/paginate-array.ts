export function paginateArray(array: any[], page: number, limit: number) {
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;

  return startIndex >= array.length ? [] : array.slice(startIndex, endIndex);
}
