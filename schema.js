const Joi = require("joi");

module.exports.listingSchema = Joi.object({
  listing: Joi.object({
    title: Joi.string().trim().required(),

    description: Joi.string().trim().required(),

    location: Joi.string().trim().required(),

    country: Joi.string().trim().required(),

    city: Joi.string().trim().required(),

    address: Joi.string().allow("", null),

    price: Joi.number().min(0).required(),

    propertyType: Joi.string()
      .valid("House", "Apartment", "Guesthouse", "Hotel", "Villa", "Cabin")
      .allow("", null),

    geo: Joi.object({
      lat: Joi.number().min(-90).max(90).required(),
      lng: Joi.number().min(-180).max(180).required(),
    }).required(),

    maxGuests: Joi.number().integer().min(1).default(2),
  }).required(),
});

// Keep your existing reviewSchema below this.
module.exports.reviewSchema = Joi.object({
  review: Joi.object({
    rating: Joi.number().required().min(1).max(5),
    comment: Joi.string().required(),
  }).required().unknown(true), // Allow unknown keys to prevent validation errors for extra fields
});
