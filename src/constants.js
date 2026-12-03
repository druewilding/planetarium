// Sizes and distances shared by the astronomy, the eclipse geometry and the
// drawing, kept in one place so they can't drift apart.

export const AU_KM = 149597870.7;
export const SUN_RADIUS_KM = 695700;
export const MOON_RADIUS_KM = 1737.4;
export const EARTH_RADIUS_KM = 6371; // mean
export const MERCURY_RADIUS_KM = 2439.7; // mean
export const VENUS_RADIUS_KM = 6051.8; // mean, to the ground (its clouds are 50 to 70 km above that)
export const MARS_RADIUS_KM = 3389.5; // mean

// How long a day lasts, sunrise to sunrise, in Earth days.
export const MOON_DAY_DAYS = 29.530589; // (a month: new Moon to new Moon)
export const MERCURY_DAY_DAYS = 175.94; // (two of its years)
export const VENUS_DAY_DAYS = 116.75; // (it turns backwards, slowly: the Sun rises in the west)
export const MARS_DAY_DAYS = 1.0274912; // (a sol: 24 hours 39 minutes)
