const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const Review = require("./review.js");

const listingSchema = new Schema({
  title: {
    type: String,
    required: true,
  },

  description: {
    type: String,
    required: true,
  },

  // Legacy image field for existing listings
  image: {
    filename: String,
    url: String,
  },

  // New multiple-image support
  images: [
    {
      filename: String,
      url: String,
    },
  ],

  price: {
    type: Number,
    required: true,
    min: 0,
  },

  country: {
    type: String,
    required: true,
  },

  city: {
    type: String,
    required: true,
  },

  location: {
    type: String,
    required: true,
  },

  address: String,

  propertyType: {
    type: String,
    enum: ["House", "Apartment", "Guesthouse", "Hotel", "Villa", "Cabin"],
    default: "House",
  },

  geo: {
    lat: Number,
    lng: Number,
  },

  maxGuests: {
    type: Number,
    default: 2,
    min: 1,
  },

  reviews: [
    {
      type: Schema.Types.ObjectId,
      ref: "Review",
    },
  ],

  owner: {
    type: Schema.Types.ObjectId,
    ref: "User",
  },
});

listingSchema.post("findOneAndDelete", async (listing) => {
  if (listing) {
    await Review.deleteMany({
      _id: { $in: listing.reviews },
    });
  }
});

const Listing = mongoose.model("Listing", listingSchema);

module.exports = Listing;
