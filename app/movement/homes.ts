/** Sample homes for the preview, written here. This page never asks the database, so no real home can come along. */
export const homes = [
  { name: "Tegeta House", area: "Tegeta", size: "3 bedrooms, 2 bathrooms", rent: "500,000", photo: "/photos/tegeta-house-wide.jpg" },
  { name: "Goba House", area: "Goba", size: "3 bedrooms, 2 bathrooms", rent: "450,000", photo: "/photos/goba-house.jpg" },
  { name: "Mbezi House", area: "Mbezi Beach", size: "4 bedrooms, 3 bathrooms", rent: "600,000", photo: "/photos/mbezi-house.jpg" },
  { name: "Kijitonyama Apartment", area: "Kijitonyama", size: "2 bedrooms, 1 bathroom", rent: "650,000", photo: "/photos/kijitonyama-apartment.jpg" },
  { name: "Sinza Rooms", area: "Sinza", size: "3 rooms", rent: "150,000", photo: "/photos/sinza-rooms.jpg" },
  { name: "Temeke Rooms", area: "Temeke", size: "3 rooms", rent: "100,000", photo: "/photos/temeke-rooms.jpg" },
];

export type SampleHome = (typeof homes)[number];
