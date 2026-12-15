const mongoose = require("mongoose");
const Listing = require("../models/listing.js");
const Review = require("../models/review.js");
const User = require("../models/user.js");

const MONGO_URL = "mongodb://127.0.0.1:27017/MyNewProject";

// keywords = what the photo should show, lock = keeps the same photo every time
const img = (keywords, lock) =>
  `https://loremflickr.com/800/600/${keywords}?lock=${lock}`;

const OFFER_END = new Date("2027-02-28");

const places = [
  {
    title: "Backwater Houseboat",
    description:
      "Float through the Kerala backwaters on a private houseboat with a chef on board.",
    location: "Alleppey",
    country: "India",
    price: 3500,
    propertyType: "House",
    maxGuests: 4,
    geo: { lat: 9.4981, lng: 76.3388 },
    image: { url: img("houseboat,kerala,backwaters", 1), filename: "alleppey" },
    offer: { percentOff: 20, label: "Winter Sale", validTill: OFFER_END },
  },
  {
    title: "Himalayan Eco Cabin",
    description:
      "A wooden eco-cabin surrounded by pine forest and snowy peaks.",
    location: "Manali",
    country: "India",
    price: 2200,
    propertyType: "Cabin",
    maxGuests: 3,
    geo: { lat: 32.2396, lng: 77.1887 },
    image: { url: img("cabin,himalaya,mountains", 2), filename: "manali" },
    offer: { percentOff: 25, label: "Early Bird", validTill: OFFER_END },
  },
  {
    title: "Heritage Haveli",
    description:
      "Stay in a restored royal haveli with courtyards and rooftop views of the Pink City.",
    location: "Jaipur",
    country: "India",
    price: 4800,
    propertyType: "Hotel",
    maxGuests: 6,
    geo: { lat: 26.9124, lng: 75.7873 },
    image: { url: img("haveli,jaipur,palace", 3), filename: "jaipur" },
  },
  {
    title: "Beachfront Cottage",
    description:
      "Steps from the sand, with palm trees, hammocks and sunset views.",
    location: "Goa",
    country: "India",
    price: 3000,
    propertyType: "Villa",
    maxGuests: 5,
    geo: { lat: 15.5439, lng: 73.7553 },
    image: { url: img("goa,beach,cottage", 4), filename: "goa" },
    offer: { percentOff: 15, label: "Beach Deal", validTill: OFFER_END },
  },
  {
    title: "Riverside Ashram Stay",
    description:
      "A calm stay beside the Ganges with morning yoga and evening aarti nearby.",
    location: "Rishikesh",
    country: "India",
    price: 1500,
    propertyType: "Guesthouse",
    maxGuests: 2,
    geo: { lat: 30.0869, lng: 78.2676 },
    image: { url: img("rishikesh,ganges,river", 5), filename: "rishikesh" },
  },
  {
    title: "Lake Palace View Suite",
    description:
      "A lakeside suite with views of the City Palace and the water.",
    location: "Udaipur",
    country: "India",
    price: 5500,
    propertyType: "Hotel",
    maxGuests: 2,
    geo: { lat: 24.5854, lng: 73.7125 },
    image: { url: img("udaipur,lake,palace", 6), filename: "udaipur" },
  },
  {
    title: "Tea Estate Bungalow",
    description:
      "A colonial bungalow among rolling tea gardens, with fresh tea every morning.",
    location: "Munnar",
    country: "India",
    price: 2800,
    propertyType: "Villa",
    maxGuests: 4,
    geo: { lat: 10.0889, lng: 77.0595 },
    image: { url: img("munnar,tea,plantation", 7), filename: "munnar" },
    offer: { percentOff: 10, label: "Weekend Offer", validTill: OFFER_END },
  },
  {
    title: "Desert Camp",
    description:
      "Luxury tents among the dunes, with camel rides and folk music at night.",
    location: "Jaisalmer",
    country: "India",
    price: 3200,
    propertyType: "Cabin",
    maxGuests: 3,
    geo: { lat: 26.9157, lng: 70.9083 },
    image: { url: img("jaisalmer,desert,camp", 8), filename: "jaisalmer" },
  },
  {
    title: "Ghat-side Heritage Home",
    description:
      "A traditional home near the ghats, ideal for sunrise boat rides.",
    location: "Varanasi",
    country: "India",
    price: 1800,
    propertyType: "Guesthouse",
    maxGuests: 3,
    geo: { lat: 25.3176, lng: 82.9739 },
    image: { url: img("varanasi,ghat,ganges", 9), filename: "varanasi" },
  },
  {
    title: "Hilltop Villa",
    description:
      "A quiet villa with valley views, close to the Mall Road and cafes.",
    location: "Shimla",
    country: "India",
    price: 2600,
    propertyType: "Villa",
    maxGuests: 6,
    geo: { lat: 31.1048, lng: 77.1734 },
    image: { url: img("shimla,hills,himalaya", 10), filename: "shimla" },
  },
];

async function seed() {
  await mongoose.connect(MONGO_URL);
  console.log("Connected to DB");

  // listings need an owner: reuse a user or create one
  let owner = await User.findOne();
  if (!owner) {
    owner = await User.register(
      new User({ username: "host1", email: "host1@test.com" }),
      "password123",
    );
    console.log("Created host1 user");
  }

  // clear old data (deleteMany doesn't trigger the review-cleanup hook)
  await Review.deleteMany({});
  await Listing.deleteMany({});

  await Listing.insertMany(places.map((p) => ({ ...p, owner: owner._id })));

  console.log(
    `Seeded ${places.length} listings (${places.filter((p) => p.offer).length} with offers)`,
  );
  await mongoose.connection.close();
}

seed().catch((err) => {
  console.error("Seed error:", err);
  mongoose.connection.close();
});
