const OBJECT_ID = /^[a-f\d]{24}$/i;

export const isObjectId = (value: string): boolean => OBJECT_ID.test(value);
