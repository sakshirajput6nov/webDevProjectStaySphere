// Centralized verified local image assets for StaySphere2
// Every path maps directly to downloaded files in frontend/public/images/

export const FALLBACK_PROPERTY_IMAGE = '/images/property-types/pg-accommodation.jpg';
export const FALLBACK_AVATAR_IMAGE = '/images/avatars/avatar-1.jpg';

export const ACCOMMODATION_SPACES = [
  { key: 'bedroom', label: 'Bedroom', image: '/images/accommodation/bedroom.jpg' },
  { key: 'living', label: 'Living Room', image: '/images/accommodation/living-room.jpg' },
  { key: 'kitchen', label: 'Kitchen', image: '/images/accommodation/kitchen.jpg' },
  { key: 'washroom', label: 'Bathroom', image: '/images/accommodation/bathroom.jpg' },
  { key: 'balcony', label: 'Balcony', image: '/images/accommodation/balcony.jpg' },
  { key: 'study', label: 'Study Area', image: '/images/accommodation/study-area.jpg' },
  { key: 'dining', label: 'Dining Area', image: '/images/accommodation/dining-area.jpg' },
  { key: 'common', label: 'Common Room', image: '/images/accommodation/common-room.jpg' },
];

export const FACILITIES_CATALOG = [
  { match: 'pool', label: 'Swimming Pool', image: '/images/facilities/swimming-pool.jpg' },
  { match: 'gym', label: 'Fitness Gym', image: '/images/facilities/gym.jpg' },
  { match: 'laundry', label: 'Laundry Room', image: '/images/facilities/laundry-room.jpg' },
  { match: 'washing', label: 'Laundry & Washing', image: '/images/facilities/laundry-room.jpg' },
  { match: 'parking', label: 'Parking', image: '/images/facilities/parking.jpg' },
  { match: 'garden', label: 'Garden & Courtyard', image: '/images/facilities/garden.jpg' },
  { match: 'cctv', label: 'CCTV & 24x7 Security', image: '/images/facilities/cctv-security.jpg' },
  { match: 'biometric', label: 'Biometric & CCTV Security', image: '/images/facilities/cctv-security.jpg' },
  { match: 'security', label: '24x7 Guard Security', image: '/images/facilities/cctv-security.jpg' },
  { match: 'reception', label: 'Reception Desk', image: '/images/facilities/reception.jpg' },
  { match: 'mess', label: 'Mess & Cafeteria', image: '/images/facilities/mess-cafeteria.jpg' },
  { match: 'food', label: 'Meals & Dining Mess', image: '/images/facilities/mess-cafeteria.jpg' },
  { match: 'wifi', label: 'High-Speed Wi-Fi & Workspace', image: '/images/facilities/wifi-workspace.jpg' },
  { match: 'study', label: 'Dedicated Study Area', image: '/images/accommodation/study-area.jpg' },
  { match: 'games', label: 'Indoor Games', image: '/images/facilities/indoor-games.jpg' },
  { match: 'sports', label: 'Outdoor Sports', image: '/images/facilities/outdoor-sports.jpg' },
  { match: 'kitchen', label: 'Modular Kitchen', image: '/images/accommodation/kitchen.jpg' },
  { match: 'housekeeping', label: 'Furnished Room & Care', image: '/images/accommodation/bedroom.jpg' },
  { match: 'air conditioning', label: 'AC Living Suites', image: '/images/accommodation/living-room.jpg' },
];

export const PROPERTY_TYPE_SHOWCASE = [
  { label: 'PG Accommodations', image: '/images/property-types/pg-accommodation.jpg', query: '/properties?type=PG' },
  { label: "Girls' Hostels", image: '/images/property-types/girls-hostel.jpg', query: '/properties?type=Hostel&gender=Girls' },
  { label: "Boys' Hostels", image: '/images/property-types/boys-hostel.jpg', query: '/properties?type=Hostel&gender=Boys' },
  { label: 'Co-Living Spaces', image: '/images/property-types/co-living.jpg', query: '/properties?gender=Unisex' },
  { label: 'Studio Apartments', image: '/images/property-types/studio-apartment.jpg', query: '/properties?type=Flat' },
  { label: '1BHK Flats', image: '/images/property-types/flat-1bhk.jpg', query: '/properties?type=Flat' },
  { label: '2BHK Flats', image: '/images/property-types/flat-2bhk.jpg', query: '/properties?type=Flat' },
  { label: '3BHK Flats', image: '/images/property-types/flat-3bhk.jpg', query: '/properties?type=Flat' },
];

export const getFacilityImageForAmenity = (amenity = '') => {
  const lower = amenity.toLowerCase();
  const hit = FACILITIES_CATALOG.find((item) => lower.includes(item.match));
  return hit ? hit.image : '/images/facilities/reception.jpg';
};

export const getPropertyFallbackImage = (property = {}) => {
  if (property.propertyType === 'Hostel') {
    return property.genderPreference === 'Girls'
      ? '/images/property-types/girls-hostel.jpg'
      : '/images/property-types/boys-hostel.jpg';
  }
  if (property.propertyType === 'Flat') {
    if (property.flatConfig === '3BHK') return '/images/property-types/flat-3bhk.jpg';
    if (property.flatConfig === '2BHK') return '/images/property-types/flat-2bhk.jpg';
    if (property.flatConfig === 'Studio') return '/images/property-types/studio-apartment.jpg';
    return '/images/property-types/flat-1bhk.jpg';
  }
  return property.genderPreference === 'Unisex'
    ? '/images/property-types/co-living.jpg'
    : FALLBACK_PROPERTY_IMAGE;
};
