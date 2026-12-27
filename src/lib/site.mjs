// Change the domain and name here only.
export const SITE = 'https://gridandlap.com';
export const NAME = 'Grid & Lap';
// Every page has its own share image, at the same address as the page: /drivers/x/ uses /og/drivers/x.jpg.
export const ogOf = (path) => `/og${path.replace(/\.html$/, '').replace(/\/$/, '') || '/home'}.jpg`;
