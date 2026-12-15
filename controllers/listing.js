const Listing = require("../models/listing");
const { cloudinary } = require("../config/cloudConfig");

const PRICE_SLIDER_MAX = 20000;

const getUploadedImages = (files = []) => {
  return files.map((file) => ({
    url: file.path,
    filename: file.filename,
  }));
};

// Reads listing[geo][lat] / listing[geo][lng] safely.
// Returns { lat, lng } or null if missing/invalid (so the request never crashes).
const parseGeo = (geo) => {
  if (!geo) return null;

  const lat = Number(geo.lat);
  const lng = Number(geo.lng);

  if (
    geo.lat === "" ||
    geo.lng === "" ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng)
  ) {
    return null;
  }

  return { lat, lng };
};

module.exports.index = async (req, res) => {
  const search = (req.query.search || req.query.location || "").trim();

  const checkin = req.query.checkin || "";
  const checkout = req.query.checkout || "";

  let guests = Number(req.query.guests);
  if (!Number.isFinite(guests) || guests < 1) guests = null;

  let minPrice = Number(req.query.minPrice);
  let maxPrice = Number(req.query.maxPrice);

  if (!Number.isFinite(minPrice) || minPrice < 0) minPrice = 0;
  if (!Number.isFinite(maxPrice) || maxPrice > PRICE_SLIDER_MAX) {
    maxPrice = PRICE_SLIDER_MAX;
  }

  const filter = {};

  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");

    filter.$or = [
      { title: regex },
      { location: regex },
      { country: regex },
      { city: regex },
    ];
  }

  if (minPrice > 0 || maxPrice < PRICE_SLIDER_MAX) {
    filter.price = {};

    if (minPrice > 0) filter.price.$gte = minPrice;
    if (maxPrice < PRICE_SLIDER_MAX) filter.price.$lte = maxPrice;
  }

  if (guests) {
    filter.maxGuests = { $gte: guests };
  }

  const allListings = await Listing.find(filter);

  res.render("listings/index", {
    allListings,
    search,
    minPrice,
    maxPrice,
    sliderMax: PRICE_SLIDER_MAX,
    checkin,
    checkout,
    guests: guests || "",
  });
};

module.exports.renderNewForm = (req, res) => {
  res.render("listings/new.ejs", {
    mapboxToken: process.env.MAPBOX_PUBLIC_TOKEN,
  });
};

module.exports.createListing = async (req, res) => {
  const listingData = { ...req.body.listing };

  if (!listingData.propertyType) {
    delete listingData.propertyType;
  }

  const geo = parseGeo(listingData.geo);
  if (geo) {
    listingData.geo = geo;
  } else {
    delete listingData.geo;
  }

  const newListing = new Listing(listingData);

  newListing.owner = req.user._id;
  newListing.images = getUploadedImages(req.files);

  // Use the first uploaded photo as the legacy cover image too.
  if (newListing.images.length > 0) {
    newListing.image = newListing.images[0];
  }

  await newListing.save();

  req.flash("success", "New Listing created!");

  res.redirect(`/listings/${newListing._id}`);
};

module.exports.showListing = async (req, res) => {
  const { id } = req.params;

  const listing = await Listing.findById(id)
    .populate({
      path: "reviews",
      populate: {
        path: "author",
      },
    })
    .populate("owner");

  if (!listing) {
    req.flash("error", "Listing you requested does not exist");
    return res.redirect("/listings");
  }

  res.render("listings/show.ejs", { listing });
};

module.exports.editListing = async (req, res) => {
  const { id } = req.params;

  const listing = await Listing.findById(id);

  if (!listing) {
    req.flash("error", "Listing does not exist");
    return res.redirect("/listings");
  }

  res.render("listings/edit.ejs", {
    listing,
    mapboxToken: process.env.MAPBOX_PUBLIC_TOKEN,
  });
};

module.exports.updateListing = async (req, res) => {
  const { id } = req.params;

  const listing = await Listing.findById(id);

  if (!listing) {
    req.flash("error", "Listing does not exist");
    return res.redirect("/listings");
  }

  const listingData = { ...req.body.listing };

  if (!listingData.propertyType) {
    listingData.propertyType = "House";
  }

  const geo = parseGeo(listingData.geo);
  if (geo) {
    listingData.geo = geo;
  } else {
    delete listingData.geo; // keep the existing coordinates
  }

  Object.assign(listing, listingData);

  // Remove selected existing images.
  const removeImages = req.body.removeImages || [];
  const removeArray = Array.isArray(removeImages)
    ? removeImages
    : [removeImages];

  for (const filename of removeArray) {
    const image = listing.images.find((img) => img.filename === filename);

    if (image) {
      await cloudinary.uploader.destroy(image.filename);

      listing.images = listing.images.filter(
        (img) => img.filename !== filename,
      );
    }
  }

  // Add newly uploaded images.
  const newImages = getUploadedImages(req.files);

  listing.images.push(...newImages);

  // Keep the old image field synchronized.
  if (listing.images.length > 0) {
    listing.image = listing.images[0];
  }

  await listing.save();

  req.flash("success", "Listing updated!");

  res.redirect(`/listings/${id}`);
};

module.exports.destroyListing = async (req, res) => {
  const { id } = req.params;

  const listing = await Listing.findById(id);

  if (!listing) {
    req.flash("error", "Listing does not exist");
    return res.redirect("/listings");
  }

  // Remove photos from Cloudinary.
  for (const image of listing.images || []) {
    if (image.filename) {
      await cloudinary.uploader.destroy(image.filename);
    }
  }

  if (listing.image?.filename) {
    const isDuplicate = listing.images?.some(
      (img) => img.filename === listing.image.filename,
    );

    if (!isDuplicate) {
      await cloudinary.uploader.destroy(listing.image.filename);
    }
  }

  await Listing.findByIdAndDelete(id);

  req.flash("success", "Listing Deleted!");

  res.redirect("/listings");
};
